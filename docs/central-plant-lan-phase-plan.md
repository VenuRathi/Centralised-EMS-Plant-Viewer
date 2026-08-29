# Central Plant LAN Dashboard — Phase Plan

## Objective

Create a separate, centralised and primarily read-only dashboard at `D:\FFPL\Plant LAN`. It will show meters owned by independently running local meter PCs (for example, Stratapore and OSP) over the Plant LAN. The existing `energy-monitoring-system` project remains unchanged.

## Operating principle

Each local PC remains responsible for polling its directly connected RS485/USB meters and retaining its local data. The central PC never attempts to read Modbus meters across the LAN. Instead, the central application securely obtains selected dashboard data from each local PC, stores a consolidated copy, and presents it as one dashboard.

```text
Meters → Local meter PC → authenticated Plant LAN sync → Central Plant LAN PC → central dashboard
```

## Proposed user experience

The Live View command bar will have two selectors:

1. **Line / Area** — for example `All lines`, `Stratapore`, or `OSP`.
2. **Meter** — only meters belonging to the selected line.

After a meter is selected, the existing Live View layout continues to provide health, trend, current readings, energy history, and alerts. Central users will not see local-only engineering controls such as COM port setup, meter discovery, or polling configuration.

## Phase 0 — Confirm prerequisites

- Assign a stable IP address or DHCP reservation to every local meter PC and the central PC.
- Confirm that Plant LAN/VLAN routing allows the central PC to reach each local PC.
- Restrict the local dashboard API firewall rule to the central PC only.
- Confirm the central dashboard is view-only; local PCs retain all meter-control and configuration responsibility.
- Define the line names, local-PC API URLs, and unique API keys.

**Exit condition:** central PC can reach each source PC health endpoint and no PostgreSQL port is exposed to the plant LAN.

## Phase 1 — Isolated project baseline

- Create a separate `D:\FFPL\Plant LAN` repository from the existing project code.
- Do not copy live databases, spool files, logs, virtual environments, source Git history, or secrets.
- Replace runtime configuration with an independent placeholder `.env`.
- Record architecture and rollout decisions in this project.

**Exit condition:** the new project can be developed, tested, and deployed without modifying `energy-monitoring-system`.

## Phase 2 — Central line registry and source contract

- Add a central configuration model for every line: display name, source URL, enabled state, timeout, and secure API credential reference.
- Add a restricted source-data contract for central synchronisation: source health, meters, latest readings, alerts, and incrementally changed history.
- Prefix central identities by line, e.g. `STRATAPORE:MTR-001`, to avoid meter-ID collisions.
- Add source status fields: reachable/unreachable, last successful sync, and error reason.

**Exit condition:** one source PC can be registered, authenticated, and diagnosed safely.

## Phase 3 — Resilient synchronisation and central storage

- Implement a scheduled sync worker in the central project.
- Persist all synchronised data in the central database using idempotent upserts and per-source checkpoints.
- Keep the most recently received data visible when a source is temporarily offline, with its age clearly marked.
- Add retries, timeouts, audit logs, and no-duplicate guarantees.

**Exit condition:** after a LAN interruption and recovery, the central database catches up without corrupting or duplicating readings.

## Phase 4 — Central dashboard experience

- Add the Line / Area selector before the existing Meter selector.
- Filter meter choices, KPIs, cards, alerts, trends, and reports by the selected line.
- Provide `All lines` summary and clear source-offline indications.
- Hide Meter Setup and other local-PC operational controls from the central UI.

**Exit condition:** a user can switch Stratapore → a Stratapore meter and OSP → an OSP meter without seeing unrelated data or local configuration controls.

## Phase 5 — Security, test, pilot, and release

- Use a separate strong credential for each local-PC-to-central connection and never commit it.
- Restrict firewall access to central-PC IP; keep PostgreSQL local-only.
- Add unit and integration tests using two simulated source PCs, including source outage and recovery cases.
- Run a one-line pilot with Stratapore before registering OSP and remaining lines.
- Provide installation, firewall, recovery, and operator runbook documentation.

**Exit condition:** pilot acceptance confirms stable sync, correct filtering, accurate history, and clear failure visibility.

## Explicit non-goals for the first release

- Direct Modbus/COM access from the central PC.
- Remote configuration or control of a local meter PC.
- Exposing PostgreSQL databases on the Plant LAN.
- Mixing live project data or code changes back into `energy-monitoring-system`.
