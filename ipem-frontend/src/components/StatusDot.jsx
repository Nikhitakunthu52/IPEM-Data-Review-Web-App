import { STATE_TEXT } from "../deviceInfo";

// Green / yellow / red / grey dot with its meaning available to screen readers.
export default function StatusDot({ state }) {
  return (
    <span className={`status-dot state-${state}`} role="img" aria-label={STATE_TEXT[state]} title={STATE_TEXT[state]} />
  );
}
