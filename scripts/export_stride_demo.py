r"""Export the Stride dashboard API for the SYNTHETIC demo athlete (never real data) to raw JSON files.

Run with Stride's own interpreter, from the Stride repo:
    .venv\Scripts\python.exe <kovrax-site>\scripts\export_stride_demo.py <out_dir>
Then `node scripts/trim-stride-demo.mjs <out_dir>` writes data/stride-demo.json.
"""
from __future__ import annotations

import json
import sys
from pathlib import Path

from starlette.testclient import TestClient

from stride.dashboard.app import build_app
from stride.dashboard.server import demo_deps
from stride.demo.synth import default_athlete
from stride.server.deps import Deps
from stride.server.workouts_adapter import default_workouts_backend
from stride.store.repository import SqliteRepository, load_synth

ENDPOINTS = [
    "/api/v1/overview",
    "/api/v1/load?from=2025-11-16&to=2026-11-15",
    "/api/v1/distribution?from=2026-09-21&to=2026-11-15",
    "/api/v1/wellness",
    "/api/v1/performance/predictions",
    "/api/v1/performance/fitness-trend",
    "/api/v1/activities?limit=40",
    "/api/v1/status",
]


def client(deps: Deps) -> TestClient:
    app = build_app(deps, token="demo-export", port=8765, demo=True)
    c = TestClient(app, base_url="http://127.0.0.1:8765")
    r = c.post("/auth/session", json={"token": "demo-export"}, headers={"origin": "http://127.0.0.1:8765"})
    r.raise_for_status()
    return c


def personal_api_only_deps(tmp: Path) -> Deps:
    """The same synthetic athlete without the optional Garmin Connect data: shows real `unavailable` reasons."""
    athlete = default_athlete(include_connect=False)
    repo = SqliteRepository(tmp / "stride-noconnect.sqlite", today_fn=lambda: athlete.end)
    load_synth(repo, athlete)
    return Deps(repo=repo, workouts=default_workouts_backend())


def main(out: Path) -> None:
    out.mkdir(parents=True, exist_ok=True)
    app = build_app(demo_deps(), token="demo-export", port=8765, demo=True)
    c = TestClient(app, base_url="http://127.0.0.1:8765")
    r = c.post("/auth/session", json={"token": "demo-export"}, headers={"origin": "http://127.0.0.1:8765"})
    r.raise_for_status()
    for ep in ENDPOINTS:
        r = c.get(ep, headers={"x-stride": "1"})
        name = ep.strip("/").replace("/", "_").replace("?", "__").replace("=", "-").replace("&", "_")
        (out / f"{name}.json").write_text(json.dumps(r.json(), indent=1), encoding="utf-8")
        print(r.status_code, ep, len(r.content))
    # the prompt-injection activity: shown on the site as harmless data
    ev = default_athlete().events
    r = c.get(f"/api/v1/activities/{ev.injection_activity_id}", headers={"x-stride": "1"})
    (out / "injection_activity.json").write_text(json.dumps(r.json(), indent=1), encoding="utf-8")
    print(r.status_code, "injection activity")
    nc = client(personal_api_only_deps(out))
    r = nc.get("/api/v1/overview", headers={"x-stride": "1"})
    (out / "overview_personal_api_only.json").write_text(json.dumps(r.json(), indent=1), encoding="utf-8")
    print(r.status_code, "overview (Personal API only)")


if __name__ == "__main__":
    main(Path(sys.argv[1]))
