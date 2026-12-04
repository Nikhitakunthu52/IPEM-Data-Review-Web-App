import { GLOSSARY, formatValue } from "../deviceInfo";
import { ZONE_TEXT } from "../settings";
import InfoTip from "./InfoTip";

export default function MetricCard({ metric, value, zone, limit, units, decimals }) {
  const label = limit?.label ?? metric[0].toUpperCase() + metric.slice(1);
  const unit = units?.[metric] ?? limit?.unit ?? "";

  return (
    <article className={`metric-card ${zone ? `zone-${zone}` : ""}`}>
      <div className="metric-head">
        <h2>
          {label}
          <InfoTip label={label} text={GLOSSARY[metric]} />
        </h2>
        {zone && <span className={`zone-pill zone-${zone}`}>{ZONE_TEXT[zone]}</span>}
      </div>
      <p className="metric-value">{formatValue(metric, value, units, decimals)}</p>
      {limit && (
        <p className="metric-limit">
          Normal {limit.nominal} {unit} · red above {limit.red_above} {unit}
          {limit.red_below != null && ` or below ${limit.red_below} ${unit}`}
        </p>
      )}
    </article>
  );
}
