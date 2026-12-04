// Small helpers shared by the device list, device page and alerts.
import { ZONE_TEXT } from "./settings";

// Display unit and decimals for every measurement, matching the API and the
// lab's units README (ipem-api 2/EMU_UNITS.md). The API also sends these with
// every reading; these are the fallback.
export const METRIC_UNITS = {
  voltage: "V",
  current: "A",
  temperature: "°C",
  power: "W",
  apparent_power: "VA",
  reactive_power: "var",
  power_factor: "",
  thd: "%",
  energy: "Wh",
};

export const METRIC_DECIMALS = {
  voltage: 1,
  current: 3,
  temperature: 1,
  power: 1,
  apparent_power: 1,
  reactive_power: 1,
  power_factor: 3,
  thd: 1,
  energy: 0,
};

// "121.3 V", "0.950", "No data". Pass the reading's own units/decimals when known.
export function formatValue(metric, value, units, decimals) {
  if (value == null || Number.isNaN(Number(value))) return "No data";
  const d = decimals?.[metric] ?? METRIC_DECIMALS[metric] ?? 2;
  const unit = units?.[metric] ?? METRIC_UNITS[metric] ?? "";
  const number = Number(value).toLocaleString(undefined, { minimumFractionDigits: d, maximumFractionDigits: d });
  return unit ? `${number} ${unit}` : number;
}

// One overall state per device, for its coloured dot.
//   unknown: status not loaded yet   offline: nothing in the last 5 minutes
//   red / yellow / green: the worst zone among voltage, current and temperature
export function overallState(status) {
  if (!status) return "unknown";
  if (!status.online) return "offline";
  const zones = Object.values(status.zones ?? {});
  if (zones.includes("red")) return "red";
  if (zones.includes("yellow")) return "yellow";
  if (zones.includes("green")) return "green";
  return "unknown";
}

export const STATE_TEXT = {
  unknown: "Checking…",
  offline: "Offline",
  red: "Out of range",
  yellow: "Caution",
  green: "Normal",
};

// "Voltage out of range" for the worst measurement, or "" when all is well.
export function problemText(status, limits) {
  const zones = status?.zones ?? {};
  for (const wanted of ["red", "yellow"]) {
    const metric = Object.keys(zones).find((k) => zones[k] === wanted);
    if (metric) return `${limits?.[metric]?.label ?? metric} ${ZONE_TEXT[wanted].toLowerCase()}`;
  }
  return "";
}

// Plain-language time since a reading: "just now", "12 seconds ago", "3 minutes ago".
export function timeAgo(iso, now) {
  if (!iso) return "";
  const seconds = Math.max(0, Math.round((now - new Date(iso).getTime()) / 1000));
  if (seconds < 5) return "just now";
  if (seconds < 60) return `${seconds} seconds ago`;
  const minutes = Math.floor(seconds / 60);
  if (minutes < 60) return `${minutes} minute${minutes === 1 ? "" : "s"} ago`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours} hour${hours === 1 ? "" : "s"} ago`;
  const days = Math.floor(hours / 24);
  return `${days} day${days === 1 ? "" : "s"} ago`;
}

// One-sentence explanations shown in the "?" tooltips.
export const GLOSSARY = {
  voltage: "The electrical pressure at the outlet, in volts. US wall power is normally about 120 V.",
  current: "How much electricity is flowing to whatever is plugged in, in amps. 0 A means nothing is drawing power.",
  temperature: "The temperature measured inside the monitor, in °C. High values can mean the device is overheating.",
  thd: "Voltage total harmonic distortion, in percent: how far the voltage wave is from a clean, smooth wave. Lower means cleaner power.",
  power: "Active power, in watts (W): the electricity actually being used to do work, like running a motor or charging a battery.",
  apparent_power: "Apparent power, in volt-amperes (VA): the total power flowing through the circuit, including power that is not actually used.",
  reactive_power: "Reactive power, in volt-amperes reactive (var): power that moves back and forth without doing useful work, common with motors and chargers.",
  power_factor: "Active power divided by apparent power, from 0 to 1. Closer to 1 means the device uses power more efficiently.",
  energy: "Total active energy used so far, in watt-hours (Wh), counted up over time.",
};

export const EXTRA_METRICS = [
  { key: "power", label: "Power" },
  { key: "apparent_power", label: "Apparent power" },
  { key: "reactive_power", label: "Reactive power" },
  { key: "power_factor", label: "Power factor" },
  { key: "thd", label: "Voltage THD" },
  { key: "energy", label: "Energy" },
];
