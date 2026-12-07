import { Money } from "@/components/Money";

export function TrendChart({
  days,
  currency,
}: {
  days: { key: string; label: string; total: number }[];
  currency: string;
}) {
  if (days.length < 2) return null;
  if (days.every((d) => d.total === 0)) return null;

  const width = 346;
  const height = 110;
  const pad = 5;
  const max = Math.max(...days.map((d) => d.total), 1);
  const step = (width - pad * 2) / (days.length - 1);

  const points = days.map((d, i) => ({
    x: pad + i * step,
    y: height - pad - (d.total / max) * (height - pad * 2),
    total: d.total,
    label: d.label,
  }));

  let line = `M ${points[0].x.toFixed(1)} ${points[0].y.toFixed(1)}`;
  for (let i = 1; i < points.length; i++) {
    const prev = points[i - 1];
    const cur = points[i];
    const mid = (prev.x + cur.x) / 2;
    line += ` C ${mid.toFixed(1)} ${prev.y.toFixed(1)}, ${mid.toFixed(1)} ${cur.y.toFixed(1)}, ${cur.x.toFixed(1)} ${cur.y.toFixed(1)}`;
  }
  const area = `${line} L ${points[points.length - 1].x.toFixed(1)} ${height} L ${points[0].x.toFixed(1)} ${height} Z`;

  const peak = points.reduce((best, p) => (p.total > best.total ? p : best), points[0]);

  return (
    <figure className={`chart ${currency === "THB" ? "thb" : ""}`}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-label={`Daily ${currency} spending trend`}>
        <defs>
          <linearGradient id={`expenso-fade-${currency}`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" className="area-stop" stopOpacity="0.16" />
            <stop offset="1" className="area-stop" stopOpacity="0" />
          </linearGradient>
        </defs>
        <path d={area} fill={`url(#expenso-fade-${currency})`} />
        <path className="line" d={line} />
        <circle className="dot-ring" cx={peak.x} cy={peak.y} r="8" fill="none" strokeOpacity="0.28" />
        <circle className="dot-fill" cx={peak.x} cy={peak.y} r="3.2" />
      </svg>
      <figcaption>
        <span className="eyebrow">Peak · day {peak.label}</span>
        <Money minor={peak.total} currency={currency} />
      </figcaption>
    </figure>
  );
}
