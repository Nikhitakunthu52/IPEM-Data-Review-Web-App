import { useId } from "react";

// A small "?" that explains a term on hover, keyboard focus or tap.
export default function InfoTip({ label, text }) {
  const id = useId();
  if (!text) return null;
  return (
    <span className="info-tip">
      <button type="button" className="info-tip-button" aria-label={`What is ${label}?`} aria-describedby={id}>
        ?
      </button>
      <span role="tooltip" id={id} className="info-tip-text">
        {text}
      </span>
    </span>
  );
}
