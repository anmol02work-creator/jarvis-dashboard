"""
JARVIS Dashboard <-> agent_engine Live WebSocket Bridge (Integration Template)
==============================================================================
Place or run this file alongside the JARVIS repository (branch: jarvis-architecture-upgrade)
to connect the React Command Deck dashboard to live JARVIS runtime telemetry.

Install optional dependencies:
    pip install fastapi uvicorn psutil

Run:
    python integration/jarvis_bridge_server.py

Then click "SIM MODE" -> "LIVE BRIDGE" in the dashboard header (ws://localhost:8765/ws/telemetry).
"""

from __future__ import annotations

import asyncio
import json
import sys
from pathlib import Path
from typing import Any

from fastapi import FastAPI, WebSocket, WebSocketDisconnect
from fastapi.middleware.cors import CORSMiddleware

try:
    import psutil
except ImportError:
    psutil = None

# Optional: Point to JARVIS repo root so agent_engine imports resolve cleanly.
# Adjust if placed outside the JARVIS repository.
JARVIS_REPO_ROOT = Path(__file__).resolve().parents[2]
if (JARVIS_REPO_ROOT / "agent_engine").exists():
    sys.path.insert(0, str(JARVIS_REPO_ROOT))

try:
    from agent_engine.integration.feature_flags import (
        IntegrationFeatureFlags,
        get_feature_flags,
        set_feature_flags,
    )
    from agent_engine.safety.emergency_stop import emergency_stop
    LIVE_ENGINE_AVAILABLE = True
except Exception:
    LIVE_ENGINE_AVAILABLE = False

app = FastAPI(title="JARVIS Dashboard Bridge", version="1.0.0")
app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173", "http://127.0.0.1:5173", "*"],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)


def snapshot_flags() -> dict[str, bool]:
    if not LIVE_ENGINE_AVAILABLE:
        return {}
    f = get_feature_flags()
    return {
        "model_a_enabled": f.model_a_enabled,
        "model_a_logging_mode": f.model_a_logging_mode,
        "model_a_advisory_mode": f.model_a_advisory_mode,
        "model_b_enabled": f.model_b_enabled,
        "model_b_logging_mode": f.model_b_logging_mode,
        "consistency_guard_enabled": f.consistency_guard_enabled,
        "warning_mode_enabled": f.warning_mode_enabled,
        "controlled_blocking_enabled": f.controlled_blocking_enabled,
    }


@app.get("/health")
def health() -> dict[str, Any]:
    return {
        "status": "ok",
        "live_engine_available": LIVE_ENGINE_AVAILABLE,
        "emergency_stopped": emergency_stop.is_stopped if LIVE_ENGINE_AVAILABLE else False,
        "flags": snapshot_flags(),
    }


@app.websocket("/ws/telemetry")
async def telemetry_socket(ws: WebSocket) -> None:
    await ws.accept()
    await ws.send_text(
        json.dumps(
            {
                "flags": snapshot_flags(),
                "event": {
                    "severity": "INFO",
                    "source": "BridgeServer",
                    "topic": "ws.ready",
                    "message": (
                        "Attached to live agent_engine."
                        if LIVE_ENGINE_AVAILABLE
                        else "Running standalone telemetry bridge (agent_engine not on sys.path)."
                    ),
                },
            }
        )
    )

    async def reader() -> None:
        while True:
            raw = await ws.receive_text()
            msg = json.loads(raw)
            msg_type = msg.get("type")

            if msg_type == "SET_FLAGS" and LIVE_ENGINE_AVAILABLE:
                updated = IntegrationFeatureFlags(**msg.get("flags", {}))
                set_feature_flags(updated)
            elif msg_type == "EMERGENCY_STOP" and LIVE_ENGINE_AVAILABLE:
                emergency_stop.trigger(msg.get("reason", "Dashboard kill switch"))
            elif msg_type == "EMERGENCY_RESET" and LIVE_ENGINE_AVAILABLE:
                emergency_stop.reset()

    reader_task = asyncio.create_task(reader())
    try:
        while True:
            cpu = int(psutil.cpu_percent(interval=None)) if psutil else 28
            mem = int(psutil.virtual_memory().percent) if psutil else 48
            await ws.send_text(json.dumps({"cpu": cpu, "memory": mem}))
            await asyncio.sleep(2.0)
    except WebSocketDisconnect:
        pass
    finally:
        reader_task.cancel()


if __name__ == "__main__":
    import uvicorn

    uvicorn.run(app, host="127.0.0.1", port=8765)
