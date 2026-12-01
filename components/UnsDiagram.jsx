// The hero picture: the ISA-95 layers publishing into one Unified Namespace,
// with consumers reading from it. Packets flow along the links.

const layers = [
  { level: "L4", name: "ERP", sub: "orders · inventory · cost" },
  { level: "L3", name: "MES", sub: "work orders · genealogy" },
  { level: "L2", name: "SCADA", sub: "lines · alarms" },
  { level: "L1", name: "PLC / sensors", sub: "machines · states" },
];
const consumers = ["Dashboards", "AI", "Apps"];

const BOX_Y = [24, 124, 224, 324];
const BOX_H = 72;
const BUS_X = 330;
const BUS_W = 34;

export default function UnsDiagram() {
  return (
    <svg
      viewBox="0 0 520 420"
      className="w-full h-auto"
      role="img"
      aria-label="ERP, MES, SCADA and PLC layers each publish into one Unified Namespace over MQTT, and dashboards, AI and apps read from it."
    >
      {layers.map((l, i) => {
        const y = BOX_Y[i];
        const cy = y + BOX_H / 2;
        return (
          <g key={l.name}>
            <rect x="8" y={y} width="236" height={BOX_H} rx="6" fill="var(--color-panel)" stroke="var(--color-line)" />
            <text x="24" y={y + 30} fill="var(--color-muted)" fontSize="12" fontFamily="var(--font-sans)">{l.level}</text>
            <text x="56" y={y + 32} fill="var(--color-text)" fontSize="22" fontWeight="700" fontFamily="var(--font-display)" style={{ textTransform: "uppercase" }}>{l.name}</text>
            <text x="56" y={y + 54} fill="var(--color-muted)" fontSize="12" fontFamily="var(--font-sans)">{l.sub}</text>
            <line x1="244" y1={cy} x2={BUS_X} y2={cy} stroke="var(--color-line)" strokeWidth="2" />
            <line x1="244" y1={cy} x2={BUS_X} y2={cy} stroke="var(--color-accent)" strokeWidth="2" className="flow" style={{ animationDelay: `${i * -0.4}s` }} />
          </g>
        );
      })}

      <rect x={BUS_X} y="12" width={BUS_W} height="396" rx="6" fill="rgb(245 165 36 / 0.08)" stroke="var(--color-accent)" strokeWidth="1.5" />
      <text
        x={BUS_X + BUS_W / 2}
        y="210"
        fill="var(--color-accent)"
        fontSize="15"
        fontWeight="700"
        letterSpacing="3"
        fontFamily="var(--font-display)"
        textAnchor="middle"
        dominantBaseline="middle"
        transform={`rotate(-90 ${BUS_X + BUS_W / 2} 210)`}
      >
        UNIFIED NAMESPACE · MQTT
      </text>

      {consumers.map((c, i) => {
        const y = 74 + i * 120;
        return (
          <g key={c}>
            <line x1={BUS_X + BUS_W} y1={y + 20} x2="404" y2={y + 20} stroke="var(--color-line)" strokeWidth="2" />
            <line x1={BUS_X + BUS_W} y1={y + 20} x2="404" y2={y + 20} stroke="var(--color-accent)" strokeWidth="2" className="flow" style={{ animationDelay: `${i * -0.5}s` }} />
            <rect x="404" y={y} width="108" height="40" rx="20" fill="none" stroke="var(--color-line)" />
            <text x="458" y={y + 25} fill="var(--color-text)" fontSize="13" fontFamily="var(--font-sans)" textAnchor="middle">{c}</text>
          </g>
        );
      })}
    </svg>
  );
}
