// Small helpers shared by the device list, device page and alerts.
import { ZONE_TEXT } from "./settings";

// What kind of device a MAC address belongs to (by manufacturer prefix).
const KINDS = [
  { prefix: "10:20:ba", kind: "emu", label: "EMU" },
  { prefix: "dc:da:0c", kind: "plug", label: "Smart plug" },
];

export function deviceKind(mac = "") {
  const match = KINDS.find((k) => mac.toLowerCase().startsWith(k.prefix));
  return match ?? { kind: "other", label: "Other device" };
}

export const KIND_FILTERS = [
  { kind: "emu", label: "EMUs" },
  { kind: "plug", label: "Smart plugs" },
  { kind: "other", label: "Other" },
];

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
  thd: "Total harmonic distortion: how far the voltage wave is from a clean, smooth wave. Lower means cleaner power.",
  power: "Real power: the electricity actually being used to do work, like running a motor or charging a battery.",
  apparent_power: "The total power flowing through the circuit, including power that is not actually used.",
  reactive_power: "Power that moves back and forth in the circuit without doing useful work, common with motors and chargers.",
  power_factor: "How much of the total power is actually used. Closer to 100 means the device uses power more efficiently.",
  energy: "The total energy used so far, counted up over time.",
};

export const EXTRA_METRICS = [
  { key: "power", label: "Power" },
  { key: "apparent_power", label: "Apparent power" },
  { key: "reactive_power", label: "Reactive power" },
  { key: "power_factor", label: "Power factor" },
  { key: "thd", label: "THD" },
  { key: "energy", label: "Energy" },
];
