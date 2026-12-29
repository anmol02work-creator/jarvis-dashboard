# JARVIS — Proactive Desktop Agent Cockpit Dashboard

Standalone, responsive, ultra-smooth HUD dashboard redesigned directly from your wireframe sketch for the [`jarvis-architecture-upgrade`](https://github.com/lakshay-manocha/JARVIS/tree/jarvis-architecture-upgrade) branch (commit `ea944a4`).

**No changes were made to GitHub.** Share `jarvis-dashboard-handoff.zip` (or this folder without `node_modules/`) with your friend to integrate later.

---

## Layout (Exact Wireframe Architecture)

| Zone | Component | Purpose |
| :--- | :--- | :--- |
| **Main Left Stage (Idle)** | `src/components/AbstractNeuralCanvas.tsx` | 60fps HTML5 Canvas volumetric 3D particle & gyro-ring orb reacting to agent state & CPU load |
| **Main Left Stage (Active Task)** | `src/components/LiveTaskStage.tsx` | Smooth transition into live desktop viewport (VS Code, File Explorer, PowerShell, Chromium) with animated Bezier cursor, click ripples, virtual hotkeys, and live typing |
| **Right Top** | `src/components/RightCommandRail.tsx` | Real-time scrolling execution step **Logs** |
| **Right Middle** | `src/components/RightCommandRail.tsx` | Persistent **Chat History** with inline command input |
| **Right Bottom** | `src/components/RightCommandRail.tsx` | Tactile **Permissions (`ALLOW` / `DENY`)** panel with `Y` / `N` shortcuts; pauses live task until approved |
| **Bottom Full-Width Bar** | `src/components/SystemConditionBar.tsx` | **System Condition**, **RAM**, **CPU**, **GPU** radial gauges + sparklines, plus Disk, Net, Latency, Battery |
| **Slide-Over `Modules` Drawer** | `src/views/*` | Full engineering panels preserved: Agent Brain DAG, Model A & B Lab, Desktop Agents, Cognitive Memory, Safety/Feature Flags & AC-01→AC-16 Audit |

---

## Quick Start (Local Preview)

```powershell
cd C:\Users\anmol\.gemini\antigravity\scratch\jarvis-dashboard
npm install
npm run dev
```

Open **http://localhost:5173** and try:
- Click **`Edit Config`**, **`Organize Files`**, **`Run Tests`**, or **`Inspect Repo`** below the orb to watch the main stage smoothly morph into a live on-screen task.
- When it hits a sensitive step, click **`ALLOW (Y)`** or **`DENY (N)`** in the bottom-right Permissions box.
- Type any custom directive into the command bar or Chat History.
- Click **`Modules`** in the top bar to inspect the full DAG, Model A/B metrics, Memory, and 8 Feature Flags.
- Press **`Ctrl+Alt+F12`** (or click **`KILL`**) to latch the Emergency Stop.

## Build Production Bundle

```powershell
npm run build
```

## Friend Integration (`jarvis_bridge_server.py`)

```powershell
pip install fastapi uvicorn psutil
python integration/jarvis_bridge_server.py
```

Click **`SIM`** in the top-right header to attach to `ws://localhost:8765/ws/telemetry`.
