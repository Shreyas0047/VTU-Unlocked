"""Stateless VTU Result Proxy (Phase 4).

Strictly ephemeral: holds VTU portal session cookies in memory for <= 180s
until `/api/vtu/results` completes, then discards them immediately.
Never logs or persists USN, CAPTCHA text, or student marks.
"""

from __future__ import annotations

import base64
import os
import re
import time
import uuid
from collections import defaultdict, deque
from typing import Any
from urllib.parse import urljoin

import httpx
from bs4 import BeautifulSoup
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

VTU_BASE_URL = os.environ.get("VTU_BASE_URL", "https://results.vtu.ac.in").rstrip("/")
VTU_RESULT_URL = os.environ.get("VTU_RESULT_URL", "")
SESSION_TTL_SECONDS = 180
RATE_LIMIT_MAX_REQUESTS = 20
RATE_LIMIT_WINDOW_SECONDS = 60
USN_PATTERN = re.compile(r"^[1-4][A-Z]{2}\d{2}[A-Z]{2,3}\d{3}$")

DEFAULT_HEADERS = {
    "User-Agent": (
        "Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 "
        "(KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36"
    ),
    "Accept": "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
}

app = FastAPI(title="VTU Unlocked Stateless Proxy", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_methods=["GET", "POST"],
    allow_headers=["Content-Type"],
)

# Ephemeral in-memory session map: session_id -> {created_at, cookies, token, post_url}
_EPHEMERAL_SESSIONS: dict[str, dict[str, Any]] = {}
_RATE_BUCKETS: dict[str, deque[float]] = defaultdict(deque)


class ResultsRequest(BaseModel):
    sessionId: str = Field(..., min_length=8, max_length=128)
    usn: str = Field(..., min_length=10, max_length=12)
    captchaText: str = Field(..., min_length=3, max_length=12)


def _prune_expired_sessions() -> None:
    now = time.time()
    expired = [
        sid
        for sid, data in _EPHEMERAL_SESSIONS.items()
        if now - data["created_at"] > SESSION_TTL_SECONDS
    ]
    for sid in expired:
        _EPHEMERAL_SESSIONS.pop(sid, None)


def _enforce_rate_limit(client_ip: str) -> None:
    now = time.time()
    bucket = _RATE_BUCKETS[client_ip]
    while bucket and now - bucket[0] > RATE_LIMIT_WINDOW_SECONDS:
        bucket.popleft()
    if len(bucket) >= RATE_LIMIT_MAX_REQUESTS:
        raise HTTPException(
            status_code=429,
            detail="Rate limit exceeded. Please wait before retrying.",
        )
    bucket.append(now)


def parse_vtu_result_html(html: str, expected_usn: str) -> dict[str, Any]:
    soup = BeautifulSoup(html, "html.parser")
    text = soup.get_text(" ", strip=True)

    if "Invalid captcha" in text or "Enter valid captcha" in text:
        raise HTTPException(status_code=400, detail="Invalid CAPTCHA entered.")

    sem_match = re.search(r"Semester\s*[:\-]?\s*(\d)", text, re.IGNORECASE)
    semester = int(sem_match.group(1)) if sem_match else 1

    courses: list[dict[str, Any]] = []
    for row in soup.select("tr, .divTableRow"):
        cells = [
            c.get_text(" ", strip=True)
            for c in row.select("td, th, .divTableCell")
        ]
        if len(cells) < 5:
            continue

        code = cells[0].strip().upper()
        if not re.match(r"^([0-9]{2}[A-Z]{2,4}\d{2,3}|B[A-Z]{2,4}\d{3}[A-Z]?)$", code):
            continue

        nums = [int(c) for c in cells[2:] if c.isdigit()]
        if not nums:
            continue

        cie = nums[0] if len(nums) >= 2 else None
        see = nums[1] if len(nums) >= 2 else None
        total = (
            nums[2]
            if len(nums) >= 3
            else (cie + see if cie is not None and see is not None else nums[0])
        )
        status_raw = next(
            (c.upper() for c in cells if c.upper() in {"P", "F", "A", "AB", "W"}),
            "P" if total >= 40 else "F",
        )
        status_map = {
            "P": "PASS",
            "F": "FAIL",
            "A": "ABSENT",
            "AB": "ABSENT",
            "W": "WITHHELD",
        }

        courses.append(
            {
                "subjectCode": code,
                "subjectTitle": cells[1],
                "cieMarks": cie,
                "seeMarks": see,
                "totalMarks": total,
                "status": status_map.get(status_raw, "PASS"),
            }
        )

    if not courses:
        raise HTTPException(
            status_code=404,
            detail="No result rows found for this USN/CAPTCHA.",
        )

    return {
        "usn": expected_usn,
        "semester": semester,
        "courses": courses,
    }


async def _discover_result_page(client: httpx.AsyncClient) -> tuple[str, httpx.Response]:
    """Fetch configured VTU_RESULT_URL or auto-discover active result link from portal root."""
    if VTU_RESULT_URL:
        resp = await client.get(VTU_RESULT_URL)
        resp.raise_for_status()
        return str(resp.url), resp

    root_resp = await client.get(f"{VTU_BASE_URL}/")
    root_resp.raise_for_status()
    soup = BeautifulSoup(root_resp.text, "html.parser")

    # If the root itself already has the USN form + CAPTCHA, use it directly
    if soup.find("input", {"name": "lns"}) or soup.find("input", {"name": "Token"}):
        return str(root_resp.url), root_resp

    # Otherwise look for the first semester result link (e.g., index.php)
    for link in soup.find_all("a", href=True):
        href = str(link["href"])
        if "index.php" in href or "cbcs" in href.lower() or "nep" in href.lower():
            target = urljoin(str(root_resp.url), href)
            page_resp = await client.get(target)
            if page_resp.status_code == 200:
                return str(page_resp.url), page_resp

    return str(root_resp.url), root_resp


@app.get("/api/vtu/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "persistence": "none"}


@app.get("/api/vtu/captcha")
async def get_captcha(request: Request) -> dict[str, str]:
    _prune_expired_sessions()
    _enforce_rate_limit(request.client.host if request.client else "unknown")

    last_exc: Exception | None = None
    # Try strict TLS first, then relaxed TLS if VTU's intermediate cert chain fails
    for verify_tls in (True, False):
        try:
            async with httpx.AsyncClient(
                timeout=12.0,
                follow_redirects=True,
                headers=DEFAULT_HEADERS,
                verify=verify_tls,
            ) as client:
                page_url, page_resp = await _discover_result_page(client)
                soup = BeautifulSoup(page_resp.text, "html.parser")

                token_input = soup.find("input", {"name": "Token"})
                token = str(token_input.get("value", "")) if token_input else ""

                form = soup.find("form")
                action = str(form.get("action", "resultpage.php")) if form else "resultpage.php"
                post_url = urljoin(page_url, action)

                captcha_img_tag = soup.find(
                    "img", src=re.compile(r"captcha", re.IGNORECASE)
                )
                if not captcha_img_tag or not captcha_img_tag.get("src"):
                    # Fallback: check any <img> inside the form
                    captcha_img_tag = form.find("img") if form else None

                captcha_src = (
                    str(captcha_img_tag["src"])
                    if captcha_img_tag and captcha_img_tag.get("src")
                    else "captcha/vtu_captcha.php"
                )
                captcha_url = urljoin(page_url, captcha_src)

                img_resp = await client.get(
                    captcha_url,
                    headers={"Referer": page_url, "Accept": "image/*,*/*;q=0.8"},
                )
                img_resp.raise_for_status()

                mime = img_resp.headers.get("content-type", "").split(";")[0].strip().lower()
                if not mime.startswith("image/") or len(img_resp.content) < 100:
                    raise HTTPException(
                        status_code=502,
                        detail=(
                            f"VTU CAPTCHA endpoint ({captcha_url}) did not return an image "
                            f"(got {mime or 'unknown'}, {len(img_resp.content)} bytes). "
                            "Portal may be between exam sessions — use PDF/HTML upload."
                        ),
                    )

                b64 = base64.b64encode(img_resp.content).decode("ascii")

                session_id = uuid.uuid4().hex
                _EPHEMERAL_SESSIONS[session_id] = {
                    "created_at": time.time(),
                    "cookies": dict(client.cookies),
                    "token": token,
                    "post_url": post_url,
                    "verify_tls": verify_tls,
                }
                return {
                    "sessionId": session_id,
                    "captchaImageBase64": f"data:{mime};base64,{b64}",
                }
        except httpx.ConnectError as exc:
            last_exc = exc
            continue
        except httpx.HTTPError as exc:
            raise HTTPException(
                status_code=503,
                detail=f"VTU portal error ({exc.__class__.__name__}): {exc}",
            ) from exc

    raise HTTPException(
        status_code=503,
        detail=(
            f"VTU portal unreachable ({last_exc.__class__.__name__}: {last_exc}). "
            "results.vtu.ac.in may be offline or blocked on this network — use PDF/HTML upload."
        ),
    )


@app.post("/api/vtu/results")
async def fetch_results(payload: ResultsRequest, request: Request) -> dict[str, Any]:
    _prune_expired_sessions()
    _enforce_rate_limit(request.client.host if request.client else "unknown")

    usn = payload.usn.strip().upper()
    if not USN_PATTERN.match(usn):
        raise HTTPException(status_code=422, detail="Invalid VTU USN format.")

    session = _EPHEMERAL_SESSIONS.pop(payload.sessionId, None)
    if not session:
        raise HTTPException(
            status_code=410,
            detail="CAPTCHA session expired or already used. Reload CAPTCHA.",
        )

    try:
        async with httpx.AsyncClient(
            timeout=15.0,
            cookies=session["cookies"],
            headers=DEFAULT_HEADERS,
            follow_redirects=True,
            verify=session.get("verify_tls", True),
        ) as client:
            resp = await client.post(
                session.get("post_url", f"{VTU_BASE_URL}/_Rc/resultpage.php"),
                data={
                    "Token": session["token"],
                    "lns": usn,
                    "captchacode": payload.captchaText.strip(),
                },
            )
            resp.raise_for_status()
            return parse_vtu_result_html(resp.text, usn)
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=503,
            detail=f"VTU portal request failed ({exc.__class__.__name__}): {exc}",
        ) from exc
