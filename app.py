"""Brick: what a California block is worth, and how sure the model is.

Standard library server.
  GET  /                 the page
  GET  /static/<file>    css, js, the Arabic font
  GET  /api/meta         measured numbers and the block defaults
  POST /api/value        block details in, a value and an 80% band out
"""
from __future__ import annotations

import json
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlparse

import joblib
import pandas as pd

ROOT = Path(__file__).parent
STATIC = ROOT / "static"
PORT = 8095

BUNDLE = joblib.load(ROOT / "model.joblib")
MODEL, LOW, HIGH = BUNDLE["model"], BUNDLE["low"], BUNDLE["high"]
COLUMNS = BUNDLE["columns"]
RESULTS = json.loads((ROOT / "results.json").read_text(encoding="utf-8"))

OCEAN = ["<1H OCEAN", "INLAND", "ISLAND", "NEAR BAY", "NEAR OCEAN"]

# A block that looks like the middle of the file, used to explain the estimate.
TYPICAL = {
    "age": 29, "rooms_per_household": 5.4, "bedrooms_ratio": 0.21,
    "people_per_household": 3.1, "median_income": 3.9,
}


def frame_from(payload: dict) -> pd.DataFrame:
    ocean = payload.get("ocean") or "INLAND"
    row = {
        "longitude": float(payload.get("longitude", -119.6)),
        "latitude": float(payload.get("latitude", 36.5)),
        "age": float(payload.get("age", TYPICAL["age"])),
        "rooms_per_household": float(payload.get("rooms", TYPICAL["rooms_per_household"])),
        "bedrooms_ratio": TYPICAL["bedrooms_ratio"],
        "people_per_household": float(payload.get("people", TYPICAL["people_per_household"])),
        "median_income": float(payload.get("income", TYPICAL["median_income"])),
    }
    for name in OCEAN:
        row[f"ocean_{name}"] = 1.0 if name == ocean else 0.0
    return pd.DataFrame([row])[COLUMNS]


def value_of(frame: pd.DataFrame) -> dict:
    mid = float(MODEL.predict(frame)[0])
    lo = float(LOW.predict(frame)[0])
    hi = float(HIGH.predict(frame)[0])
    return {
        "value": int(round(mid)),
        "low": int(round(min(lo, mid))),
        "high": int(round(max(hi, mid))),
    }


def drivers(frame: pd.DataFrame, base: int) -> list[dict]:
    """Push one field up at a time and report what the estimate does.

    A sensitivity read, not an importance chart: each probe changes exactly one
    number, everything else stays where the page has it.
    """
    row = frame.iloc[0]
    probes = [
        ("median_income", min(15.0, float(row["median_income"]) * 1.25), "income_up"),
        ("rooms_per_household", min(10.0, float(row["rooms_per_household"]) * 1.2), "rooms_up"),
        ("people_per_household", min(6.0, float(row["people_per_household"]) * 1.2), "people_up"),
        ("age", min(52.0, float(row["age"]) + 10), "age_up"),
    ]
    out = []
    for key, value, tag in probes:
        probe = frame.copy()
        probe[key] = value
        moved = int(round(float(MODEL.predict(probe)[0])))
        out.append({"key": key, "tag": tag, "delta": int(moved - base), "moved": moved})
    out.sort(key=lambda d: -abs(d["delta"]))
    return out[:3]


class Brick(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def log_message(self, *args):
        pass

    def send(self, body, status=200, ctype="application/json; charset=utf-8"):
        if isinstance(body, (dict, list)):
            body = json.dumps(body, ensure_ascii=False)
        if isinstance(body, str):
            body = body.encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def do_GET(self):
        url = urlparse(self.path)
        if url.path in ("/", "/index.html"):
            return self.send((STATIC / "index.html").read_text(encoding="utf-8"),
                             ctype="text/html; charset=utf-8")
        if url.path.startswith("/static/"):
            name = url.path.split("/")[-1]
            target = STATIC / name
            if not target.exists():
                target = ROOT / "fonts" / name
            if not target.exists():
                return self.send({"error": "not found"}, 404)
            if target.suffix == ".ttf":
                return self.send(target.read_bytes(), ctype="font/ttf")
            kind = {"css": "text/css; charset=utf-8",
                    "js": "application/javascript; charset=utf-8"}.get(
                name.rsplit(".", 1)[-1], "text/plain; charset=utf-8")
            return self.send(target.read_text(encoding="utf-8"), ctype=kind)
        if url.path == "/api/meta":
            return self.send({"results": RESULTS, "ocean": OCEAN})
        return self.send({"error": "not found"}, 404)

    def do_POST(self):
        url = urlparse(self.path)
        if url.path != "/api/value":
            return self.send({"error": "not found"}, 404)
        length = int(self.headers.get("Content-Length") or 0)
        try:
            payload = json.loads(self.rfile.read(length) or b"{}")
        except json.JSONDecodeError:
            return self.send({"error": "bad json"}, 400)
        frame = frame_from(payload)
        out = value_of(frame)
        out["drivers"] = drivers(frame, out["value"])
        return self.send(out)


def main():
    print(f"Brick on http://127.0.0.1:{PORT}")
    ThreadingHTTPServer(("127.0.0.1", PORT), Brick).serve_forever()


if __name__ == "__main__":
    main()
