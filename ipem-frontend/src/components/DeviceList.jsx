import { useMemo, useState } from "react";
import { api } from "../api";
import { KIND_FILTERS, deviceKind, overallState, problemText, timeAgo } from "../deviceInfo";
import { useNow } from "../hooks";
import StatusDot from "./StatusDot";

const STATE_ORDER = { red: 0, yellow: 1, green: 2, offline: 3, unknown: 4 };

export default function DeviceList({ devices, statuses, statusLoaded, limits, favorites, onToggleFavorite, onOpen, onChanged }) {
  const [showForm, setShowForm] = useState(false);
  const [query, setQuery] = useState("");
  const [filter, setFilter] = useState("all");
  const now = useNow(5000);

  // Everything the filters and cards need, worked out once per device.
  const rows = useMemo(
    () =>
      devices.map((device) => {
        const status = statuses[device.id];
        return {
          device,
          status,
          state: statusLoaded ? overallState(status) : "unknown",
          kind: deviceKind(device.mac),
          favorite: favorites.includes(device.id),
        };
      }),
    [devices, statuses, statusLoaded, favorites],
  );

  const counts = useMemo(() => {
    const c = { all: rows.length, attention: 0, offline: 0, favorites: 0, emu: 0, plug: 0, other: 0 };
    for (const r of rows) {
      if (r.state === "red" || r.state === "yellow") c.attention += 1;
      if (r.state === "offline") c.offline += 1;
      if (r.favorite) c.favorites += 1;
      c[r.kind.kind] += 1;
    }
    return c;
  }, [rows]);

  const filters = [
    { id: "all", label: "All" },
    { id: "attention", label: "Needs attention" },
    { id: "offline", label: "Offline" },
    { id: "favorites", label: "Favorites" },
    ...KIND_FILTERS.map((k) => ({ id: k.kind, label: k.label })),
  ].filter((f) => f.id === "all" || f.id === filter || counts[f.id] > 0);

  const search = query.trim().toLowerCase();
  const shown = rows
    .filter((r) => {
      if (filter === "attention") return r.state === "red" || r.state === "yellow";
      if (filter === "offline") return r.state === "offline";
      if (filter === "favorites") return r.favorite;
      if (filter !== "all") return r.kind.kind === filter;
      return true;
    })
    .filter((r) => {
      if (!search) return true;
      const text = `${r.device.name} ${r.device.mac} ${r.device.id} ${r.kind.label}`.toLowerCase();
      return text.includes(search);
    })
    // Favorites first, then devices that need attention, then the rest in list order.
    .sort((a, b) => Number(b.favorite) - Number(a.favorite) || STATE_ORDER[a.state] - STATE_ORDER[b.state]);

  const online = rows.length - counts.offline;

  return (
    <>
      <header className="page-header">
        <div>
          <h1>Devices</h1>
          <p className="muted">
            {statusLoaded
              ? `${rows.length} devices · ${online} online · ${counts.attention} ${counts.attention === 1 ? "needs" : "need"} attention · ${counts.offline} offline`
              : `${rows.length} devices · checking status…`}
          </p>
        </div>
        <button onClick={() => setShowForm((s) => !s)} aria-expanded={showForm}>
          {showForm ? "Cancel" : "+ Add device"}
        </button>
      </header>

      {showForm && (
        <AddDeviceForm
          onAdded={() => {
            setShowForm(false);
            onChanged();
          }}
        />
      )}

      <div className="list-toolbar">
        <label className="search-box">
          <span className="visually-hidden">Search devices</span>
          <input
            id="device-search"
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder="Search by name or MAC, e.g. d8:90 or plug"
            autoComplete="off"
            spellCheck={false}
          />
        </label>
        <div className="filter-chips" role="group" aria-label="Filter devices">
          {filters.map((f) => (
            <button
              key={f.id}
              type="button"
              className={`chip ${filter === f.id ? "chip-on" : ""}`}
              aria-pressed={filter === f.id}
              onClick={() => setFilter(f.id)}
            >
              {f.label} <span className="chip-count">{counts[f.id]}</span>
            </button>
          ))}
        </div>
      </div>

      <section className="grid" aria-label="Devices">
        {devices.length === 0 && <p className="muted">No devices yet. Add one with its MAC address.</p>}
        {devices.length > 0 && shown.length === 0 && (
          <div className="empty-state">
            <p>No devices match{search ? ` “${query.trim()}”` : " this filter"}.</p>
            <button
              type="button"
              onClick={() => {
                setQuery("");
                setFilter("all");
              }}
            >
              Show all devices
            </button>
          </div>
        )}
        {shown.map(({ device, status, state, kind, favorite }) => {
          const problem = problemText(status, limits);
          return (
            <article key={device.id} className={`device-card state-${state}`}>
              <div className="device-card-top">
                <StatusDot state={state} />
                <h2>
                  <button type="button" className="device-open" onClick={() => onOpen(device.id)}>
                    {device.name}
                  </button>
                </h2>
                <button
                  type="button"
                  className={`star ${favorite ? "star-on" : ""}`}
                  aria-pressed={favorite}
                  aria-label={favorite ? `Remove ${device.name} from favorites` : `Add ${device.name} to favorites`}
                  onClick={() => onToggleFavorite(device.id)}
                >
                  {favorite ? "★" : "☆"}
                </button>
              </div>
              <p className="device-meta">
                {kind.label} · {device.mac}
              </p>
              <p className={`device-state text-${state}`}>
                {state === "offline"
                  ? "Offline: no data in the last 5 minutes"
                  : state === "unknown"
                    ? "Checking…"
                    : problem || "All readings normal"}
              </p>
              <p className="device-updated">{status?.time ? `Updated ${timeAgo(status.time, now)}` : " "}</p>
              <span className="device-cta" aria-hidden="true">
                View readings →
              </span>
            </article>
          );
        })}
      </section>
    </>
  );
}

function AddDeviceForm({ onAdded }) {
  const [name, setName] = useState("");
  const [mac, setMac] = useState("");
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState("");

  async function submit(event) {
    event.preventDefault();
    setSaving(true);
    setError("");
    try {
      await api.addDevice(name.trim(), mac.trim());
      onAdded();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  }

  return (
    <form className="add-device" onSubmit={submit}>
      <h2>Add a device</h2>
      <label>
        Device name
        <input id="add-device-name" value={name} onChange={(e) => setName(e.target.value)} placeholder="Room 214 - Bench 3" required maxLength={60} />
      </label>
      <label>
        MAC address
        <input
          id="add-device-mac"
          value={mac}
          onChange={(e) => setMac(e.target.value)}
          placeholder="10:20:ba:51:dd:84"
          required
          spellCheck={false}
          autoCapitalize="none"
        />
      </label>
      {error && <p className="error" role="alert">{error}</p>}
      <button type="submit" disabled={saving}>{saving ? "Saving…" : "Save device"}</button>
    </form>
  );
}
