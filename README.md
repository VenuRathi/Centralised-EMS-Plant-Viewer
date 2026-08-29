# Centralised EMS Plant Viewer

Read-only central dashboard for viewing multiple local Energy Monitoring System (EMS) installations over an existing Plant LAN.

This project is designed for a central Windows PC. Local line PCs—such as Stratapore and OSP—continue polling their physically connected Schneider PM5000/EM6400-class meters. The central viewer requests their dashboard data over HTTP and presents it using a Line → Meter workflow.

## Architecture

```text
Meters → Local EMS PC → Plant LAN → Centralised EMS Plant Viewer
          RS485/USB       HTTP        read-only dashboard
```

The central PC does not access Modbus/RS485, does not open local COM ports, and does not connect to source PostgreSQL databases. A temporary LAN outage cannot stop local meter collection.

## User experience

- Select a line/area such as **Stratapore** or **OSP**.
- Select a meter belonging to that line.
- Use the familiar Live View for current readings, trends, energy history, data quality, and alerts.
- Central UI intentionally omits local COM-port setup, meter discovery, polling controls, reports, and email administration.

## Repository contents

| Path | Purpose |
| --- | --- |
| `main.py` | Central-mode runtime entrypoint |
| `app/services/plant_lan_client.py` | Read-only source-PC HTTP client |
| `app/api/server.py` | Central Plant LAN API routes |
| `config/plant_lan_config.json` | Line registry template; fill in local-PC URLs during deployment |
| `frontend/` | React/TypeScript/Vite central dashboard |
| `docs/central-plant-lan-phase-plan.md` | Architecture and phased delivery plan |
| `docs/central-plant-lan-deployment.md` | LAN, firewall, configuration, and operating instructions |
| `tests/` | Backend and configuration tests |

## Quick start on the central PC

Requirements: Windows, Python 3.13+, Node.js/npm, and LAN reachability to each source PC on TCP port 5000.

```powershell
cd 'D:\FFPL\Plant LAN'
py -3.13 -m venv .venv
.\.venv\Scripts\Activate.ps1
pip install -r requirements.txt
Copy-Item .env.example .env
```

Edit `.env` and keep central mode enabled:

```dotenv
PLANT_LAN_MODE=true
ENABLE_DATABASE=false
API_HOST=127.0.0.1
API_PORT=5000
```

Edit `config/plant_lan_config.json` and replace the disabled examples with the real LAN URLs of the local EMS PCs:

```json
{
  "id": "stratapore",
  "name": "Stratapore",
  "base_url": "http://<STRATAPORE_PC_IP>:5000",
  "enabled": true,
  "timeout_seconds": 5
}
```

Build and run:

```powershell
cd frontend
npm ci
npm run typecheck
npm run build
cd ..
.\.venv\Scripts\python.exe main.py
```

Open `http://127.0.0.1:5000` on the central PC.

## Source-PC prerequisites

Each local EMS PC must:

1. Keep its existing meter polling and local PostgreSQL configuration unchanged.
2. Listen on its LAN interface with `API_HOST=0.0.0.0` and `API_PORT=5000`.
3. Allow inbound TCP 5000 only from the central PC IP in Windows Firewall.
4. Keep PostgreSQL port 5432 local-only.

See the [deployment guide](docs/central-plant-lan-deployment.md) for exact commands and the [phase plan](docs/central-plant-lan-phase-plan.md) for future authentication and central persistence work.

## Safety and privacy

- Do not commit `.env`, API keys, database passwords, SMTP credentials, local databases, logs, backups, or production network inventories.
- `config/plant_lan_config.json` in Git is a disabled template; configure real source URLs only on the deployment machine.
- Keep the central dashboard bound to loopback unless a specifically scoped operator-access firewall rule is approved.
- Restrict source-PC port 5000 to the central PC IP; never expose PostgreSQL to the Plant LAN.

## Verification

```powershell
.\.venv\Scripts\python.exe -m pytest tests\test_plant_lan_loader.py -q
cd frontend
npm run typecheck
npm run build
```

## Relationship to the main EMS project

This repository is intentionally separate from the local meter-collection project. Source PCs continue using their existing EMS installation; this repository adds only the central read-only viewing layer. No source project files are required to be copied into this repository at deployment time.

## License

MIT. See [LICENSE](LICENSE).
