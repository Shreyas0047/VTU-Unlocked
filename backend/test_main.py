from fastapi.testclient import TestClient
from main import USN_PATTERN, app, parse_vtu_result_html

client = TestClient(app)


def test_health_reports_stateless():
    resp = client.get("/api/vtu/health")
    assert resp.status_code == 200
    assert resp.json() == {"status": "ok", "persistence": "none"}


def test_usn_validation_and_session_expiry():
    resp = client.post(
        "/api/vtu/results",
        json={"sessionId": "nonexistent-session", "usn": "INVALID", "captchaText": "1234"},
    )
    assert resp.status_code == 422

    assert USN_PATTERN.match("1RV22CS042")
    assert not USN_PATTERN.match("BADUSN")

    expired = client.post(
        "/api/vtu/results",
        json={"sessionId": "nonexistent-session", "usn": "1RV22CS042", "captchaText": "1234"},
    )
    assert expired.status_code == 410


def test_parse_vtu_result_html():
    sample_html = """
    <html><body>
      <div>Semester : 5</div>
      <table>
        <tr><td>BCS501</td><td>Software Engineering</td><td>40</td><td>38</td><td>78</td><td>P</td></tr>
        <tr><td>BCS503</td><td>Theory of Computation</td><td>22</td><td>14</td><td>36</td><td>F</td></tr>
      </table>
    </body></html>
    """
    parsed = parse_vtu_result_html(sample_html, "1RV22CS042")
    assert parsed["usn"] == "1RV22CS042"
    assert parsed["semester"] == 5
    assert len(parsed["courses"]) == 2
    assert parsed["courses"][0]["subjectCode"] == "BCS501"
    assert parsed["courses"][0]["status"] == "PASS"
    assert parsed["courses"][1]["status"] == "FAIL"
