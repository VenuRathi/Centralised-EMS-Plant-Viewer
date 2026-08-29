# Central Plant LAN Dashboard — Deployment Guide

## What this project does

This is a separate central, read-only dashboard. It does not open a COM port, poll an RS485 meter, run a local meter database, or change a source PC. For each configured line, it requests the already available dashboard data from that line's local energy-monitoring PC over the Plant LAN.

## Before configuration

1. Give each source PC and the central PC a stable IP address or DHCP reservation.
2. Confirm the central PC can reach each source's dashboard URL, for example `http://192.168.1.51:5000/api/health`.
3. On every source PC, add a Windows Firewall inbound rule for TCP 5000 that permits **only the central PC IP**.
4. Keep the source PCs' PostgreSQL services bound to localhost. Do not open TCP 5432 on the Plant LAN.
5. The central dashboard remains bound to the central PC itself by default. It makes outbound, read-only requests to the source PCs.

## Configure lines

Edit `config/plant_lan_config.json` on the central PC. Enter each local PC's stable URL and set it to enabled:

```json
{
  "id": "stratapore",
  "name": "Stratapore",
  "base_url": "http://192.168.1.51:5000",
  "enabled": true,
  "timeout_seconds": 5
}
```

The `id` must remain unique and lowercase. Do not put a path such as `/api/dashboard` in `base_url`; the application adds the safe required API paths itself.

## Start the central application

1. Copy `.env.example` to `.env` if it does not exist.
2. Confirm these values in `.env`:

```dotenv
PLANT_LAN_MODE=true
ENABLE_DATABASE=false
API_HOST=127.0.0.1
API_PORT=5000
```

3. Install the project dependencies and build the frontend:

```powershell
cd 'D:\FFPL\Plant LAN\frontend'
npm ci
npm run build
cd ..
```

4. Start the backend from the project root:

```powershell
.\.venv\Scripts\python.exe main.py
```

5. On the central PC, open `http://127.0.0.1:5000`.

## Operator workflow

1. Select a line, such as **Stratapore** or **OSP**.
2. Select the meter shown for that line.
3. Use the normal Live View for trends, current readings, history, and alarms.

Meter setup, COM-port configuration, polling controls, reporting, and email controls are intentionally absent from the central user interface. Those remain on each source PC.

## Failure behaviour

- If a source PC is down, its line stays configured but its dashboard request shows an explicit unreachable/timeout message.
- A source network outage cannot stop local meter collection because meters continue to be polled by their local PC.
- After the source PC or LAN recovers, refresh the central dashboard; it resumes querying live source data automatically.

## Current scope

The first central release is a read-only live proxy: data is read from a source PC when the dashboard needs it. It deliberately does not centralise or expose the source PostgreSQL databases. Persisted central history, remote configuration, and remote control are excluded from this release and remain future phases in the [phase plan](central-plant-lan-phase-plan.md).
