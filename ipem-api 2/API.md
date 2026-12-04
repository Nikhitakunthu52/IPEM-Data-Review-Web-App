# IPEM Lab Data API (v0.3)

## Run it locally

### Windows (PowerShell)

```powershell
cd "ipem-api 2"
py -m venv .venv                                     # once
.venv\Scripts\python -m pip install -r requirements.txt   # once
.venv\Scripts\python -m uvicorn main:app --reload
```

To test from PowerShell, use `curl.exe` (not `curl`) and quote URLs that contain `?`, e.g. `curl.exe -H "X-API-Key: dev-key" "http://localhost:8000/devices/dev-01/history?range=1h"`.

### macOS

```bash
cd "ipem-api 2"
/Library/Frameworks/Python.framework/Versions/3.13/bin/python3.13 -m venv .venv   # once
.venv/bin/python -m pip install -r requirements.txt                               # once
.venv/bin/python -m uvicorn main:app --reload
```

The API needs Python 3.10 or newer. It runs in mock mode with the key `dev-key` until you create a `.env` file (see `.env.example`).

Interactive docs are at http://localhost:8000/docs. Every endpoint except `/health` requires the header `X-API-Key`.

## Endpoints

| Method | Path | What it does |
| --- | --- | --- |
| GET | `/health` | `{ "status": "ok", "mode": "mock" \| "influx" }` |
| GET | `/limits` | Green / yellow / red limits for each measurement (from `limits.json`) |
| GET | `/devices` | List of devices: `[{ "id", "name", "mac" }]` |
| POST | `/devices` | Add a device. Body: `{ "name": "EMU bench 1", "mac": "10:20:ba:51:dd:84" }` |
| GET | `/devices/status` | Every device at once: online or offline, last reading time, voltage/current/temperature and their zones. Used by the device list and alerts |
| PATCH | `/devices/{id}` | Rename a device. Body: `{ "name": "Room 214 - Bench 3" }` |
| DELETE | `/devices/{id}` | Remove a device |
| GET | `/devices/{id}/latest` | Most recent reading (nine metrics), its zone colours and units |
| GET | `/devices/{id}/history?range=1d` | Averaged readings (nine metrics) for a chart, plus units. `range` is how far back the chart goes |

### Time ranges

`range` is how far back the chart goes. Send a whole number plus a unit: `m` (minutes), `h` (hours) or `d` (days). Presets: `5m`, `15m`, `30m`, `1h`, `3h`, `6h`, `12h`, `1d`, `3d`, `7d` (1 week), `30d` (1 month). Users can also type their own, such as `90m`, `2h` or `10d`, from `1m` up to `30d`. Anything else returns `422` with a message.

Raw data arrives at about 15 samples per second, so each point is an average over a window. When `window` is left out, the API picks the smallest window that keeps the chart to 360 points or fewer:

| `range` | Default window | Points |
| --- | --- | --- |
| `5m` | 1 s | 300 |
| `15m` | 5 s | 180 |
| `30m` | 5 s | 360 |
| `1h` | 10 s | 360 |
| `3h` | 30 s | 360 |
| `6h` | 1 m | 360 |
| `12h` | 2 m | 360 |
| `1d` | 5 m | 288 |
| `3d` | 15 m | 288 |
| `7d` | 30 m | 336 |
| `30d` | 2 h | 360 |

`window` can be one of `1s`, `5s`, `10s`, `30s`, `1m`, `2m`, `5m`, `15m`, `30m`, `1h`, `2h`, `6h`. A range and window that would give more than 2000 points return `400`.

### Device status

`/devices/status` answers for every device with 3 InfluxDB queries in total (one each for voltage, current and temperature, grouped by MAC address), instead of one request per device. A device that sent nothing in the last 5 minutes comes back as `"online": false`.

```json
[{ "id": "dev-02", "online": true, "time": "2026-12-02T15:00:03Z",
   "values": { "voltage": 123.1, "current": 0.0, "temperature": 44.9 },
   "zones": { "voltage": "red", "current": "green", "temperature": "green" } },
 { "id": "dev-01", "online": false, "time": null, "values": {}, "zones": {} }]
```

### Adding a device

The MAC address can be typed as `10:20:BA:51:DD:84`, `10-20-ba-51-dd-84` or `1020ba51dd84`. The API stores it as `10:20:ba:51:dd:84`, lowercase and with colons, because that is how the lab tags data in InfluxDB (`location` tag). It then gives the device the next free id (e.g. `dev-06`). Devices are saved in `devices.json`. Adding a MAC that already exists returns `409`.

### Metrics

Every reading and history point has the same nine numbers, already converted to display units, so the frontend never applies divisors. Any value can be `null` when a device did not report it. Responses also carry `units` and `decimals` objects with the same keys. Conversions follow the lab's units README, copied in [`EMU_UNITS.md`](EMU_UNITS.md).

| Field | Source | Stored as | Conversion | Unit |
| --- | --- | --- | --- | --- |
| `voltage` | `Features_v2.VF_RMS` | V | none | V |
| `current` | `Features_v2.IF_RMS` | A | none | A |
| `temperature` | `waveform.temperature` | tenths of °C | ÷ 10 | °C |
| `power` | `waveform.Power` | mW | ÷ 1000 | W |
| `apparent_power` | `waveform.Apparent_Power` | mVA | ÷ 1000 | VA |
| `reactive_power` | `waveform.Reactive_Power` | mvar | ÷ 1000 | var |
| `power_factor` | `waveform.Power_Factor` | ratio × 1000 | ÷ 1000 | none (0–1) |
| `thd` | `waveform.Volt_THD` | ratio × 1000 | ÷ 10 | % |
| `energy` | `waveform.Power_Energy_Acc` | Wh | none | Wh |

- **Power factor:** the EMU sends a raw `-1000` or `1000` when nothing is drawing power. The API returns `null` for those, and leaves them out of history averages. Note that a raw `1000` is also what a perfect power factor of exactly 1.000 would look like, so such readings are hidden too.
- **Energy** is a running total. Use the later value minus the earlier value for consumption between two times. History returns the last value in each window.

Zones (`zones`) are only returned for measurements that have an entry in `limits.json` (voltage, current, temperature).

### Example: `/devices/dev-01/latest`

```json
{ "device_id": "dev-01", "time": "2026-10-17T23:50:00Z",
  "voltage": 120.9, "current": 0.17, "thd": 22.0, "temperature": 47.7,
  "power": 0.0, "apparent_power": 116.0, "reactive_power": -116.0,
  "power_factor": 46.0, "energy": 13755.0,
  "zones": { "voltage": "yellow", "current": "green", "temperature": "green" },
  "units": { "voltage": "V", "current": "A", "thd": "", "temperature": "\u00b0C",
             "power": "", "apparent_power": "", "reactive_power": "",
             "power_factor": "", "energy": "" } }
```

### Example: `/devices/dev-01/history?range=1d`

```json
{ "device_id": "dev-01", "range": "1d", "window": "5m",
  "units": { "voltage": "V", "...": "..." },
  "points": [ { "time": "...", "voltage": 120.9, "current": 0.17, "thd": 22.0,
                "temperature": 47.7, "power": 0.0, "apparent_power": 116.0,
                "reactive_power": -116.0, "power_factor": 46.0, "energy": 13755.0 } ] }
```

## Zone limits (`limits.json`)

| Measurement | Green | Yellow | Red |
| --- | --- | --- | --- |
| Voltage (120 V nominal) | 114–126 V | 108–114 V and 126–130 V | below 108 V or above 130 V |
| Current (10 A) | below 9 A | 9–11 A | above 11 A |
| Temperature | up to 60 °C | 60–70 °C | above 70 °C |

Edit `limits.json` to change a limit. There is no need to touch the code. `green_min` and `red_below` handle low values, `green_max` and `red_above` handle high ones. Yellow is whatever lies between a green limit and its red limit.

## Switching to real data (InfluxDB 1.8)

Copy `.env.example` to `.env`, set `DATA_MODE=influx`, and fill in `INFLUX_URL`, `INFLUX_USER` and `INFLUX_PASSWORD`. Never commit `.env`.

| Setting | Value | Meaning |
| --- | --- | --- |
| `INFLUX_DB` / `INFLUX_MEASUREMENT` | `SP_Features` / `Features_v2` | Where voltage and current live |
| `FIELD_VOLTAGE` / `FIELD_CURRENT` | `VF_RMS` / `IF_RMS` | RMS voltage and current fields |
| `INFLUX_WAVEFORM_DB` | `waveform` | Everything else lives here, in field `value` |
| `INFLUX_MAC_TAG` | `location` | Tag that holds the device MAC |

The waveform measurements and their divisors come from the lab's SmartPP Measurement and SmartPlug_Features dashboard queries. They are defined in the `METRICS` table at the top of `data.py`:

| Metric | Measurement | Divisor |
| --- | --- | --- |
| `thd` | `Volt_THD` | none |
| `temperature` | `temperature` | ÷10 |
| `power` | `Power` | ÷10 |
| `apparent_power` | `Apparent_Power` | ÷10 |
| `reactive_power` | `Reactive_Power` | ÷10 |
| `power_factor` | `Power_Factor` | none |
| `energy` | `Power_Energy_Acc` | none |

Each request runs one query per measurement (eight in total), in parallel. If one fails, only that metric comes back `null`.

Queries use InfluxQL, for example:
```sql
SELECT mean("VF_RMS") AS "voltage", mean("IF_RMS") AS "current" FROM "Features_v2"
WHERE "location" = '10:20:ba:51:dd:84' AND time > now() - 1d GROUP BY time(5m) fill(none)
```