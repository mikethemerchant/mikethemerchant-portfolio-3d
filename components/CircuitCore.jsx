// Hero art for the Forge theme: the ISA-95 layers routed like molten circuit
// traces into one glowing Unified Namespace core, which feeds dashboards, AI and apps.

const layers = [
  { level: "L4", name: "ERP", sub: "orders · cost" },
  { level: "L3", name: "MES", sub: "work orders" },
  { level: "L2", name: "SCADA", sub: "lines · alarms" },
  { level: "L1", name: "PLC", sub: "machines" },
];
const consumers = ["Dashboards", "AI agents", "Apps"];

const CX = 330;
const CY = 230;
const R = 78;
const hexPts = (r, cx = CX, cy = CY) =>
  [0, 60, 120, 180, 240, 300]
    .map((a) => {
      const t = (a * Math.PI) / 180;
      return `${(cx + r * Math.cos(t)).toFixed(1)},${(cy + r * Math.sin(t)).toFixed(1)}`;
    })
    .join(" ");

const inY = (i) => 74 + i * 104;
const outY = (j) => 128 + j * 102;

const decor = [
  "M20 20 H120 L150 -10",
  "M200 10 V40 L230 70 H300",
  "M420 20 H470 L500 50 H600",
  "M560 120 V60",
  "M200 450 V410 L240 380 H290",
  "M380 450 L410 420 H520 L550 390",
  "M0 440 H90 L120 410",
];

export default function CircuitCore() {
  return (
    <svg
      viewBox="0 0 600 460"
      className="h-auto w-full overflow-visible"
      role="img"
      aria-label="ERP, MES, SCADA and PLC layers each publish into one Unified Namespace over MQTT, and dashboards, AI agents and apps read from it."
    >
      <defs>
        <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
          <feGaussianBlur stdDeviation="3.2" result="b" />
          <feMerge>
            <feMergeNode in="b" />
            <feMergeNode in="b" />
            <feMergeNode in="SourceGraphic" />
          </feMerge>
        </filter>
        <filter id="bigglow" x="-80%" y="-80%" width="260%" height="260%">
          <feGaussianBlur stdDeviation="18" />
        </filter>
        <linearGradient id="coreFill" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#2a1408" />
          <stop offset="1" stopColor="#0d0a09" />
        </linearGradient>
        <linearGradient id="emberStroke" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#ffb057" />
          <stop offset="1" stopColor="#ff5a1f" />
        </linearGradient>
      </defs>

      {/* faint background circuitry */}
      <g stroke="rgb(255 107 44 / 0.18)" strokeWidth="1.5" fill="none">
        {decor.map((d) => (
          <path key={d} d={d} />
        ))}
      </g>
      <g fill="rgb(255 107 44 / 0.35)">
        {[[150, -10], [300, 70], [600, 50], [560, 60], [290, 380], [550, 390], [120, 410]].map(([x, y]) => (
          <circle key={`${x}-${y}`} cx={x} cy={y} r="3" />
        ))}
      </g>

      {/* core halo */}
      <polygon points={hexPts(R + 10)} fill="#ff6b2c" opacity="0.35" filter="url(#bigglow)" className="breathe" />

      {/* input traces */}
      {layers.map((l, i) => {
        const y = inY(i);
        const ty = CY - 39 + i * 26;
        const d = `M170 ${y} H214 L${244} ${ty} H${CX - 40}`;
        return (
          <g key={l.name}>
            <path d={d} stroke="rgb(255 107 44 / 0.28)" strokeWidth="2" fill="none" />
            <path d={d} stroke="url(#emberStroke)" strokeWidth="3" fill="none" strokeLinecap="round" filter="url(#glow)" className="trace-pulse" style={{ animationDelay: `${i * -0.7}s` }} />
            <circle cx="214" cy={y} r="3.5" fill="#ff6b2c" filter="url(#glow)" />
          </g>
        );
      })}

      {/* output traces */}
      {consumers.map((c, j) => {
        const y = outY(j);
        const ty = CY - 26 + j * 26;
        const d = `M${CX + 40} ${ty} H418 L446 ${y} H474`;
        return (
          <g key={c}>
            <path d={d} stroke="rgb(255 107 44 / 0.28)" strokeWidth="2" fill="none" />
            <path d={d} stroke="url(#emberStroke)" strokeWidth="3" fill="none" strokeLinecap="round" filter="url(#glow)" className="trace-pulse" style={{ animationDelay: `${-1.4 + j * -0.6}s` }} />
          </g>
        );
      })}

      {/* the core */}
      <polygon points={hexPts(R + 18)} fill="none" stroke="rgb(255 176 87 / 0.45)" strokeWidth="1.2" strokeDasharray="3 7" className="spin-slow" />
      <polygon points={hexPts(R)} fill="url(#coreFill)" stroke="url(#emberStroke)" strokeWidth="2.5" filter="url(#glow)" />
      <polygon points={hexPts(R - 12)} fill="none" stroke="rgb(255 107 44 / 0.35)" strokeWidth="1" />
      <text x={CX} y={CY + 2} textAnchor="middle" fill="#ffd2a6" fontSize="40" fontWeight="700" letterSpacing="4" fontFamily="var(--font-tech)" filter="url(#glow)">
        UNS
      </text>
      <text x={CX} y={CY + 26} textAnchor="middle" fill="#ff8a4c" fontSize="10.5" fontWeight="600" letterSpacing="3" fontFamily="var(--font-tech)">
        MQTT · ISA-95
      </text>

      {/* layer chips */}
      {layers.map((l, i) => {
        const y = inY(i) - 30;
        return (
          <g key={l.name}>
            <rect x="0" y={y} width="170" height="60" rx="10" fill="#101215" stroke="rgb(255 255 255 / 0.1)" />
            <rect x="0" y={y + 14} width="3" height="32" rx="1.5" fill="#ff6b2c" />
            <text x="18" y={y + 27} fill="#ff8a4c" fontSize="11" fontWeight="600" letterSpacing="2" fontFamily="var(--font-tech)">{l.level}</text>
            <text x="48" y={y + 29} fill="#ece9e3" fontSize="21" fontWeight="700" letterSpacing="1" fontFamily="var(--font-tech)">{l.name}</text>
            <text x="18" y={y + 47} fill="#8d939a" fontSize="11" fontFamily="var(--font-sans)">{l.sub}</text>
          </g>
        );
      })}

      {/* consumer chips */}
      {consumers.map((c, j) => {
        const y = outY(j) - 20;
        return (
          <g key={c}>
            <rect x="474" y={y} width="122" height="40" rx="20" fill="#101215" stroke="rgb(255 107 44 / 0.45)" />
            <circle cx="494" cy={y + 20} r="4" fill="#ff6b2c" filter="url(#glow)" className="breathe" />
            <text x="506" y={y + 25} fill="#ece9e3" fontSize="13" fontWeight="600" letterSpacing="0.5" fontFamily="var(--font-tech)">{c}</text>
          </g>
        );
      })}
    </svg>
  );
}
