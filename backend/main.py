"""Stateless VTU Result Proxy (Phase 4).

Strictly ephemeral: holds VTU portal session cookies in memory for <= 180s
until `/api/vtu/results` completes, then discards them immediately.
Never logs or persists USN, CAPTCHA text, or student marks.
"""

from __future__ import annotations

import base64
import re
import time
import uuid
from collections import defaultdict, deque
from typing import Any

import httpx
from bs4 import BeautifulSoup
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field

VTU_BASE_URL = "https://results.vtu.ac.in"
SESSION_TTL_SECONDS = 180
RATE_LIMIT_MAX_REQUESTS = 20
RATE_LIMIT_WINDOW_SECONDS = 60
USN_PATTERN = re.compile(r"^[1-4][A-Z]{2}\d{2}[A-Z]{2,3}\d{3}$")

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

# Ephemeral in-memory session map: session_id -> {created_at, cookies, token}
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
        total = nums[2] if len(nums) >= 3 else (cie + see if cie is not None and see is not None else nums[0])
        status_raw = next(
            (c.upper() for c in cells if c.upper() in {"P", "F", "A", "AB", "W"}),
            "P" if total >= 40 else "F",
        )
        status_map = {"P": "PASS", "F": "FAIL", "A": "ABSENT", "AB": "ABSENT", "W": "WITHHELD"}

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


@app.get("/api/vtu/health")
async def health() -> dict[str, str]:
    return {"status": "ok", "persistence": "none"}


@app.get("/api/vtu/captcha")
async def get_captcha(request: Request) -> dict[str, str]:
    _prune_expired_sessions()
    _enforce_rate_limit(request.client.host if request.client else "unknown")

    try:
        async with httpx.AsyncClient(timeout=10.0, follow_redirects=True) as client:
            page_resp = await client.get(f"{VTU_BASE_URL}/_Rc/index.php")
            page_resp.raise_for_status()
            soup = BeautifulSoup(page_resp.text, "html.parser")
            token_input = soup.find("input", {"name": "Token"})
            token = str(token_input.get("value", "")) if token_input else ""

            img_resp = await client.get(f"{VTU_BASE_URL}/captcha/vtu_captcha.php")
            img_resp.raise_for_status()
            b64 = base64.b64encode(img_resp.content).decode("ascii")

            session_id = uuid.uuid4().hex
            _EPHEMERAL_SESSIONS[session_id] = {
                "created_at": time.time(),
                "cookies": dict(client.cookies),
                "token": token,
            }
            return {
                "sessionId": session_id,
                "captchaImageBase64": f"data:image/png;base64,{b64}",
            }
    except httpx.HTTPError as exc:
        raise HTTPException(
            status_code=503,
            detail=f"VTU portal unreachable: {exc.__class__.__name__}",
        ) from exc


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
            timeout=12.0,
            cookies=session["cookies"],
            follow_redirects=True,
        ) as client:
            resp = await client.post(
                f"{VTU_BASE_URL}/_Rc/resultpage.php",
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
            detail=f"VTU portal request failed: {exc.__class__.__name__}",
        ) from exc
