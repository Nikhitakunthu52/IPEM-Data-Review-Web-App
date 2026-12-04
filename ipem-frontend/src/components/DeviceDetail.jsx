import { useEffect, useState } from "react";
import { api } from "../api";
import {
  RANGE_OPTIONS,
  REFRESH_OPTIONS,
  rangeToSeconds,
  rangeLabel,
} from "../settings";
import MetricCard from "./MetricCard";
import HistoryChart from "./HistoryChart";
import InfoTip from "./InfoTip";
import StatusDot from "./StatusDot";
import { EXTRA_METRICS, GLOSSARY, STATE_TEXT, formatValue, overallState, timeAgo } from "../deviceInfo";
import { useNow } from "../hooks";

const STALE_AFTER_MS = 60_000;

const NO_DATA_MESSAGE = "No data from this device";

export default function DeviceDetail({ device, limits, status, favorite, onToggleFavorite, onRenamed, onBack }) {
  const now = useNow(5000);
  const [renaming, setRenaming] = useState(false);
  const [newName, setNewName] = useState(device.name);
  const [renameError, setRenameError] = useState("");
  const [savingName, setSavingName] = useState(false);
  const [reading, setReading] = useState(null);
  const [history, setHistory] = useState(null);

  const [range, setRange] = useState("1d");
  const [rangeChoice, setRangeChoice] = useState("1d");
  const [customNumber, setCustomNumber] = useState("45");
  const [customUnit, setCustomUnit] = useState("m");
  const [rangeError, setRangeError] = useState("");

  const [refreshMs, setRefreshMs] = useState(0);
  const [tick, setTick] = useState(0);
  const [loadedKey, setLoadedKey] = useState(null);
  const [fetchedAt, setFetchedAt] = useState(0);
  const [error, setError] = useState("");

  const requestKey = `${device.id}|${range}|${tick}`;
  const loading = loadedKey !== requestKey;

  // Refresh both the latest reading and history.
  useEffect(() => {
    if (!refreshMs) return undefined;

    const id = setInterval(() => {
      setTick((value) => value + 1);
    }, refreshMs);

    return () => clearInterval(id);
  }, [refreshMs]);

  useEffect(() => {
    const controller = new AbortController();

    Promise.allSettled([
      api.latest(device.id, controller.signal),
      api.history(device.id, range, controller.signal),
    ]).then(([latest, hist]) => {
      if (controller.signal.aborted) return;

      if (latest.status === "fulfilled") {
        setReading(latest.value);
        setFetchedAt(Date.now());
      }

      if (hist.status === "fulfilled") {
        // Keep the requested range alongside the response so older
        // history cannot be displayed under a newly selected range.
        setHistory({
          deviceId: device.id,
          range,
          data: hist.value,
        });
      } else {
        setHistory(null);
      }

      const failed = [latest, hist].find(
        (result) => result.status === "rejected",
      );

      setError(
        failed
          ? failed.reason?.message ?? "Unable to load measurements."
          : "",
      );

      setLoadedKey(`${device.id}|${range}|${tick}`);
    });

    return () => controller.abort();
  }, [device.id, range, tick]);

  function changeRange(event) {
    const value = event.target.value;

    setRangeChoice(value);
    setRangeError("");

    // Opening the custom controls does not apply the unfinished input.
    if (value !== "custom") {
      setRange(value);
    }
  }

  function applyCustomRange(event) {
    event.preventDefault();

    const amount = Number(customNumber);

    if (!Number.isSafeInteger(amount) || amount <= 0) {
      setRangeError("Enter a positive whole number.");
      return;
    }

    const nextRange = `${amount}${customUnit}`;

    try {
      rangeToSeconds(nextRange);
    } catch (err) {
      setRangeError(err.message);
      return;
    }

    setRange(nextRange);
    setRangeError("");
    setTick((value) => value + 1);
  }

  const stale =
    reading &&
    fetchedAt - new Date(reading.time).getTime() > STALE_AFTER_MS;

  // "No data in the last 5 minutes" is not an error: the device is offline.
  const offline = Boolean(error && error.startsWith(NO_DATA_MESSAGE)) || status?.online === false;
  const otherError = error && !error.startsWith(NO_DATA_MESSAGE) ? error : "";
  const state = offline ? "offline" : reading ? overallState({ online: true, zones: reading.zones }) : overallState(status);
  const extras = reading ? EXTRA_METRICS.filter((m) => reading[m.key] !== undefined) : [];

  async function saveName(event) {
    event.preventDefault();
    const name = newName.trim();
    if (!name) {
      setRenameError("Enter a name.");
      return;
    }
    setSavingName(true);
    setRenameError("");
    try {
      await api.renameDevice(device.id, name);
      setRenaming(false);
      onRenamed();
    } catch (err) {
      setRenameError(err.message);
    } finally {
      setSavingName(false);
    }
  }

  const overheating =
    reading?.zones?.temperature === "red" &&
    limits?.temperature?.overheat_alert;

  const visibleHistory =
    history?.deviceId === device.id && history?.range === range
      ? history.data
      : null;

  return (
    <>
      <header className="page-header">
        <div className="detail-title">
          {renaming ? (
            <form className="rename-form" onSubmit={saveName}>
              <label className="visually-hidden" htmlFor="rename-input">Device name</label>
              <input
                id="rename-input"
                value={newName}
                onChange={(event) => setNewName(event.target.value)}
                maxLength={60}
                autoFocus
              />
              <button type="submit" disabled={savingName}>{savingName ? "Saving…" : "Save"}</button>
              <button
                type="button"
                onClick={() => {
                  setRenaming(false);
                  setNewName(device.name);
                  setRenameError("");
                }}
              >
                Cancel
              </button>
            </form>
          ) : (
            <div className="title-row">
              <StatusDot state={state} />
              <h1>{device.name}</h1>
              <button
                type="button"
                className={`star ${favorite ? "star-on" : ""}`}
                aria-pressed={favorite}
                aria-label={favorite ? "Remove from favorites" : "Add to favorites"}
                onClick={() => onToggleFavorite(device.id)}
              >
                {favorite ? "★" : "☆"}
              </button>
              <button type="button" className="link-button" onClick={() => setRenaming(true)}>
                Rename
              </button>
            </div>
          )}
          {renameError && <p className="error" role="alert">{renameError}</p>}
          <p className="muted">
            MAC {device.mac} · ID {device.id}
          </p>
        </div>

        <div className="controls">
          <button
            onClick={() => setTick((value) => value + 1)}
            disabled={loading}
          >
            {loading ? "Refreshing…" : "Refresh"}
          </button>

          <label className="select">
            Auto-refresh
            <select
              value={refreshMs}
              onChange={(event) =>
                setRefreshMs(Number(event.target.value))
              }
            >
              {REFRESH_OPTIONS.map((option) => (
                <option key={option.ms} value={option.ms}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
      </header>

      <button className="back-button" onClick={onBack}>
        ← All devices
      </button>

      {overheating && (
        <p className="alert-banner" role="alert">
          ⚠ Your device is overheating ({reading.temperature}{" "}
          {limits.temperature.unit}, limit{" "}
          {limits.temperature.red_above} {limits.temperature.unit})
        </p>
      )}

      {offline && (
        <p className="offline-note" role="status">
          <StatusDot state="offline" /> {STATE_TEXT.offline}: this device hasn’t sent data in the last 5 minutes.
          {reading && ` Showing its last reading from ${timeAgo(reading.time, now)}.`}
        </p>
      )}

      {otherError && (
        <p className="error" role="alert">
          {otherError}
        </p>
      )}

      <div className="detail-layout">
      <div className="detail-readings">
      {reading && (
        <>
          <p className="timestamp">
            Last reading: {new Date(reading.time).toLocaleString()}{" "}
            <span className="muted">({timeAgo(reading.time, now)})</span>
            {stale && (
              <span className="stale-badge">
                No new data for over a minute
              </span>
            )}
          </p>

          <section className="metric-grid" aria-label="Latest measurements">
            {["voltage", "current", "temperature"].map((key) => (
              <MetricCard
                key={key}
                metric={key}
                value={reading[key]}
                zone={reading.zones?.[key]}
                limit={limits?.[key]}
                units={reading.units}
                decimals={reading.decimals}
              />
            ))}
          </section>

          {extras.length > 0 && (
            <section className="extra-metrics" aria-label="More measurements">
              <h2 className="section-title small-title">More measurements</h2>
              <div className="extra-grid">
                {extras.map((m) => {
                  const value = reading[m.key];
                  return (
                    <div key={m.key} className="extra-metric">
                      <span className="extra-label">
                        {m.label}
                        <InfoTip label={m.label} text={GLOSSARY[m.key]} />
                      </span>
                      <span className="extra-value">
                        {formatValue(m.key, value, reading.units, reading.decimals)}
                      </span>
                    </div>
                  );
                })}
              </div>
            </section>
          )}
        </>
      )}

      </div>

      <div className="detail-history">
      <div className="section-head">
        <h2 className="section-title">Measurement history</h2>

        <label className="select">
          Time range
          <select value={rangeChoice} onChange={changeRange}>
            {RANGE_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
            <option value="custom">Custom range…</option>
          </select>
        </label>
      </div>

      {rangeChoice === "custom" && (
        <form
          className="custom-range"
          onSubmit={applyCustomRange}
          noValidate
        >
          <label className="select">
            Last
            <input
              type="number"
              min="1"
              step="1"
              value={customNumber}
              onChange={(event) =>
                setCustomNumber(event.target.value)
              }
              aria-invalid={Boolean(rangeError)}
              aria-describedby={
                rangeError
                  ? "range-help range-error"
                  : "range-help"
              }
            />
          </label>

          <label className="select">
            Unit
            <select
              value={customUnit}
              onChange={(event) =>
                setCustomUnit(event.target.value)
              }
            >
              <option value="m">Minutes</option>
              <option value="h">Hours</option>
              <option value="d">Days</option>
            </select>
          </label>

          <button type="submit" className="range-apply">
            Apply
          </button>

          <p id="range-help" className="muted range-help">
            Enter a whole number. Maximum range: 30 days.
          </p>
        </form>
      )}

      {rangeError && (
        <p id="range-error" className="error" role="alert">
          {rangeError}
        </p>
      )}

      <p className="muted small range-status" role="status">
        {loading
          ? `Loading last ${rangeLabel(range)}…`
          : visibleHistory
            ? `Showing last ${rangeLabel(range)} · Local time`
            : `No history loaded for last ${rangeLabel(range)}.`}
      </p>

      <HistoryChart
        history={visibleHistory}
        limits={limits}
        range={range}
      />
      </div>
      </div>
    </>
  );
}
