// Hero backdrop: the steel roof trusses of a plant hall, drawn in perspective,
// standing in for the mockup's architectural photo.

const W = 1440, H = 760;
const VP = { x: 930, y: 360 };

const rays = [-178, -164, -150, -136, -122, -108, -94, -80, -66, -52, -38, -24, -12, 0, 12];
const rings = [0.12, 0.2, 0.31, 0.46, 0.66, 0.92, 1.28, 1.8];

const at = (deg, len = 2400) => {
  const t = (deg * Math.PI) / 180;
  return [VP.x + Math.cos(t) * len, VP.y + Math.sin(t) * len];
};

export default function Trusses() {
  return (
    <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="xMidYMid slice" className="drift absolute inset-0 h-full w-full" aria-hidden>
      <defs>
        <linearGradient id="hall" x1="0" y1="0" x2="1" y2="0">
          <stop offset="0" stopColor="#0d0f12" />
          <stop offset="0.55" stopColor="#1c2228" />
          <stop offset="1" stopColor="#59656f" />
        </linearGradient>
        <linearGradient id="sky" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#9aa7b2" stopOpacity="0.05" />
          <stop offset="1" stopColor="#c9d3db" stopOpacity="0.55" />
        </linearGradient>
        <linearGradient id="floor" x1="0" y1="0" x2="0" y2="1">
          <stop offset="0" stopColor="#0d0f12" stopOpacity="0" />
          <stop offset="1" stopColor="#0d0f12" stopOpacity="0.95" />
        </linearGradient>
        <filter id="soft"><feGaussianBlur stdDeviation="2.2" /></filter>
      </defs>
      <rect width={W} height={H} fill="url(#hall)" />
      <g filter="url(#soft)">
        {/* skylight panes between every other pair of rays, upper right */}
        {rays.slice(6, -1).map((d, i) =>
          i % 2 === 0 ? (
            <polygon key={d} points={`${VP.x},${VP.y} ${at(d).join(",")} ${at(rays[6 + i + 1]).join(",")}`} fill="url(#sky)" />
          ) : null
        )}
        {/* rafters converging on the vanishing point */}
        {rays.map((d, i) => {
          const [x, y] = at(d);
          return <line key={d} x1={VP.x} y1={VP.y} x2={x} y2={y} stroke="#0f1215" strokeWidth={10 + (i % 3) * 8} strokeOpacity="0.9" />;
        })}
        {/* the trusses: frames receding into the hall */}
        {rings.map((s) => {
          const w = W * s * 1.5, h = H * s * 1.6;
          return (
            <rect key={s} x={VP.x - w * 0.62} y={VP.y - h / 2} width={w} height={h} fill="none" stroke="#0f1215" strokeWidth={4 + s * 34} strokeOpacity="0.92" />
          );
        })}
        {/* diagonal braces in the nearest bays */}
        {rings.slice(4).map((s, i) => {
          const w = W * s * 1.5, h = H * s * 1.6;
          const x0 = VP.x - w * 0.62, y0 = VP.y - h / 2;
          return <line key={s} x1={x0 + w * 0.15 * (i + 1)} y1={y0} x2={x0 + w} y2={y0 + h * 0.45} stroke="#14181c" strokeWidth={6 + s * 16} strokeOpacity="0.85" />;
        })}
      </g>
      <rect y={H * 0.55} width={W} height={H * 0.45} fill="url(#floor)" />
      <rect width={W} height={H} fill="#0d0f12" opacity="0.25" />
    </svg>
  );
}
