"use client";

// Small SVG chart kit for the OEE dashboard. Dark surface only (the site is dark).
// Specs: bars <= 24px with 4px rounded data-ends, 2px lines, 8px markers with a
// 2px surface ring, hairline grid, one axis per chart, a tooltip on every mark.

import { createContext, useCallback, useContext, useEffect, useLayoutEffect, useRef, useState } from "react";

export const INK = {
  surface: "#13161b",
  text: "#ece9e3",
  muted: "#9ba1a8",
  grid: "#252a31",
  axis: "#474c54",
  neutral: "#c9ced4",
  loss: "#5b6470",
};
export const STATUS = {
  good: { color: "#0aac23", icon: "✓", label: "On target" },
  warning: { color: "#fbb315", icon: "!", label: "Watch" },
  critical: { color: "#dc3c3d", icon: "✕", label: "Below plan" },
};

export const pct = (v, d = 1) => (v == null || !isFinite(v) ? "—" : `${(v * 100).toFixed(d)}%`);
export const num = (v) => Math.round(v).toLocaleString();

export function statusFor(v, target) {
  if (v >= target) return "good";
  if (v >= target - 0.12) return "warning";
  return "critical";
}

export function StatusChip({ status, compact = false }) {
  const s = STATUS[status];
  return (
    <span className="inline-flex items-center gap-1 whitespace-nowrap rounded-full border border-line px-2 py-0.5 text-[11px] font-semibold text-text">
      <span className="grid h-3.5 w-3.5 place-items-center rounded-full text-[9px] font-black text-[#0b0b0b]" style={{ background: s.color }} aria-hidden>
        {s.icon}
      </span>
      {!compact && s.label}
    </span>
  );
}

// ---------- tooltip (one shared, fixed-position) ----------
const TipCtx = createContext(null);
export function TooltipProvider({ children }) {
  const [tip, setTip] = useState(null);
  const show = useCallback((e, content) => {
    const r = e.currentTarget?.getBoundingClientRect?.();
    const x = e.clientX ?? (r ? r.left + r.width / 2 : 0);
    const y = e.clientY ?? (r ? r.top : 0);
    setTip({ x, y, content });
  }, []);
  const hide = useCallback(() => setTip(null), []);
  return (
    <TipCtx.Provider value={{ show, hide }}>
      {children}
      {tip && (
        <div
          role="tooltip"
          className="pointer-events-none fixed z-50 max-w-[16rem] rounded-lg border border-white/10 bg-[#0b0d10]/95 px-3 py-2 text-xs shadow-xl backdrop-blur"
          style={{
            left: Math.min(tip.x + 14, (typeof window !== "undefined" ? window.innerWidth : 9999) - 270),
            top: Math.max(8, tip.y - 12),
            transform: "translateY(-100%)",
          }}
        >
          {tip.content}
        </div>
      )}
    </TipCtx.Provider>
  );
}
export const useTip = () => useContext(TipCtx);

function TipRow({ color, value, label, line = false }) {
  return (
    <div className="flex items-center gap-2">
      {color && <span className="inline-block shrink-0 rounded-full" style={{ background: color, width: line ? 12 : 8, height: line ? 2 : 8 }} />}
      <b className="tabular-nums text-text">{value}</b>
      <span className="text-muted">{label}</span>
    </div>
  );
}

// ---------- width hook ----------
function useWidth(initial = 300, min = 200) {
  const ref = useRef(null);
  const [w, setW] = useState(initial);
  useLayoutEffect(() => {
    if (!ref.current) return;
    const ro = new ResizeObserver(([e]) => setW(Math.max(min, Math.floor(e.contentRect.width))));
    ro.observe(ref.current);
    return () => ro.disconnect();
  }, []);
  return [ref, w];
}

// bar path: square at the baseline, 4px rounded data end
function hbarPath(x, y, w, h, r = 4) {
  if (w <= 0) return "";
  r = Math.min(r, w, h / 2);
  return `M${x},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h - r}Q${x + w},${y + h} ${x + w - r},${y + h}H${x}Z`;
}
function vbarPath(x, y, w, h, r = 4) {
  if (h <= 0) return "";
  r = Math.min(r, h, w / 2);
  return `M${x},${y + h}V${y + r}Q${x},${y} ${x + r},${y}H${x + w - r}Q${x + w},${y} ${x + w},${y + r}V${y + h}Z`;
}

// ---------- card with a table view ----------
export function Card({ title, subtitle, action, table, children, className = "", onTitle }) {
  const [asTable, setAsTable] = useState(false);
  return (
    <section className={`min-w-0 rounded-xl border border-line bg-panel p-4 ${className}`}>
      <header className="mb-3 flex items-start justify-between gap-3">
        <div className="min-w-0">
          {onTitle ? (
            <button type="button" onClick={onTitle} className="group text-left">
              <h3 className="text-sm font-semibold text-text group-hover:text-accent">
                {title} <span className="text-muted group-hover:text-accent">›</span>
              </h3>
            </button>
          ) : (
            <h3 className="text-sm font-semibold text-text">{title}</h3>
          )}
          {subtitle && <p className="mt-0.5 text-xs text-muted">{subtitle}</p>}
        </div>
        <div className="flex shrink-0 items-center gap-2">
          {action}
          {table && (
            <button
              type="button"
              onClick={() => setAsTable((v) => !v)}
              className="rounded-md border border-line px-2 py-0.5 text-[11px] text-muted hover:text-text"
              aria-pressed={asTable}
            >
              {asTable ? "Chart" : "Table"}
            </button>
          )}
        </div>
      </header>
      {asTable && table ? <DataTable {...table} /> : children}
    </section>
  );
}

export function DataTable({ columns, rows, onRow }) {
  return (
    <div className="max-h-80 overflow-auto">
      <table className="w-full text-left text-xs">
        <thead className="sticky top-0 bg-panel text-muted">
          <tr>{columns.map((c) => <th key={c} className="border-b border-line py-1.5 pr-3 font-medium">{c}</th>)}</tr>
        </thead>
        <tbody className="tabular-nums">
          {rows.map((r, i) => (
            <tr key={i} onClick={onRow ? () => onRow(i) : undefined} className={onRow ? "cursor-pointer hover:bg-white/5" : ""}>
              {r.map((v, j) => <td key={j} className="border-b border-line/60 py-1.5 pr-3">{v}</td>)}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

// ---------- sparkline ----------
export function Sparkline({ values: raw, color = INK.muted, height = 28 }) {
  const [ref, w] = useWidth(120, 40);
  const values = raw.filter((v) => v != null);
  if (!values.length) return <div ref={ref} style={{ height }} />;
  const min = Math.min(...values), max = Math.max(...values), span = max - min || 1;
  const pts = values.map((v, i) => [(i / (values.length - 1 || 1)) * (w - 6) + 3, height - 4 - ((v - min) / span) * (height - 8)]);
  const last = pts[pts.length - 1];
  return (
    <div ref={ref} className="w-full min-w-0 overflow-hidden">
      <svg width={w} height={height} aria-hidden>
        <polyline points={pts.map((p) => p.join(",")).join(" ")} fill="none" stroke={INK.loss} strokeWidth="1.5" strokeLinejoin="round" strokeLinecap="round" />
        <circle cx={last[0]} cy={last[1]} r="3" fill={color} stroke={INK.surface} strokeWidth="2" />
      </svg>
    </div>
  );
}

// ---------- horizontal bars (one bar per category, zero baseline) ----------
export function HBars({ rows, max = 1, target, fmt = pct, onSelect, tipExtra, labelWidth = 104 }) {
  const [ref, w] = useWidth();
  const tip = useTip();
  const rowH = 34, bar = 18;
  const plotW = Math.max(60, w - labelWidth - 56);
  const x = (v) => labelWidth + (v / max) * plotW;
  const h = rows.length * rowH + 18;
  const ticks = [0, 0.25, 0.5, 0.75, 1].map((f) => f * max);
  return (
    <div ref={ref} className="w-full min-w-0 overflow-hidden">
      <svg width={w} height={h} role="img" aria-label="Bar chart">
        {ticks.map((t) => (
          <g key={t}>
            <line x1={x(t)} x2={x(t)} y1={0} y2={h - 18} stroke={t === 0 ? INK.axis : INK.grid} />
            <text x={x(t)} y={h - 4} fill={INK.muted} fontSize="10" textAnchor="middle" className="tabular-nums">{fmt === pct ? `${Math.round(t * 100)}%` : num(t)}</text>
          </g>
        ))}
        {target != null && (
          <g>
            <line x1={x(target)} x2={x(target)} y1={0} y2={h - 18} stroke={INK.neutral} strokeWidth="1" strokeDasharray="0" opacity="0.7" />
          </g>
        )}
        {rows.map((r, i) => {
          const y = i * rowH + (rowH - bar) / 2;
          const bw = Math.max(0, x(r.value) - x(0));
          const open = (e) => tip.show(e, <><div className="mb-1 font-semibold text-text">{r.label}</div><TipRow color={r.color} value={fmt(r.value)} label={r.tipLabel || ""} />{tipExtra?.(r)}</>);
          return (
            <g
              key={r.id}
              className={onSelect ? "cursor-pointer" : ""}
              tabIndex={onSelect ? 0 : -1}
              role={onSelect ? "button" : undefined}
              aria-label={`${r.label} ${fmt(r.value)}`}
              onPointerMove={open}
              onPointerLeave={tip.hide}
              onFocus={open}
              onBlur={tip.hide}
              onClick={() => { tip.hide(); onSelect?.(r.id); }}
              onKeyDown={(e) => { if (e.key === "Enter") onSelect?.(r.id); }}
              style={{ outline: "none" }}
            >
              <rect x={0} y={i * rowH} width={w} height={rowH} fill="transparent" className="hover:fill-white/[0.04]" />
              <text x={labelWidth - 8} y={y + bar / 2 + 4} fill={INK.text} fontSize="12" textAnchor="end">{r.label}</text>
              <path d={hbarPath(x(0), y, bw, bar)} fill={r.color} />
              <text x={x(0) + bw + 6} y={y + bar / 2 + 4} fill={INK.text} fontSize="11" fontWeight="600" className="tabular-nums">{fmt(r.value)}</text>
            </g>
          );
        })}
      </svg>
      {target != null && (
        <p className="mt-1 flex items-center gap-2 text-[11px] text-muted">
          <span className="inline-block h-3 w-px bg-[#c9ced4]" /> world-class target {fmt(target)}
        </p>
      )}
    </div>
  );
}

// ---------- multi-series line chart with crosshair ----------
export function LineChart({ series, labels, yMin = 0.5, yMax = 1, fmt = pct, height = 220, onSelect, target }) {
  const [ref, w] = useWidth();
  const tip = useTip();
  const [hover, setHover] = useState(null);
  const pad = { l: 38, r: 12, t: 10, b: 22 };
  const pw = w - pad.l - pad.r, ph = height - pad.t - pad.b;
  const n = labels.length;
  const x = (i) => pad.l + (n > 1 ? (i / (n - 1)) * pw : pw / 2);
  const y = (v) => pad.t + (1 - (Math.max(yMin, Math.min(yMax, v)) - yMin) / (yMax - yMin)) * ph;
  const ticks = [];
  const step = (yMax - yMin) / 4;
  for (let i = 0; i <= 4; i++) ticks.push(yMin + i * step);
  const every = Math.ceil(n / Math.max(2, Math.floor(pw / 70)));

  const idxAt = (e) => {
    const r = e.currentTarget.getBoundingClientRect();
    const px = e.clientX - r.left;
    return Math.max(0, Math.min(n - 1, Math.round(((px - pad.l) / pw) * (n - 1))));
  };
  const nearestSeries = (e, i) => {
    const r = e.currentTarget.getBoundingClientRect();
    const py = e.clientY - r.top;
    let best = null;
    for (const s of series) { if (s.values[i] == null) continue; const d = Math.abs(y(s.values[i]) - py); if (!best || d < best.d) best = { id: s.id, d }; }
    return best?.id;
  };
  const move = (e) => {
    const i = idxAt(e);
    setHover(i);
    const rows = series.map((s) => ({ s, v: s.values[i] })).sort((a, b) => (b.v ?? -1) - (a.v ?? -1));
    tip.show(e, (
      <>
        <div className="mb-1 font-semibold text-text">{labels[i]}</div>
        {rows.map(({ s, v }) => <TipRow key={s.id} color={s.color} line value={v == null ? "Planned stop" : fmt(v)} label={s.label} />)}
        {onSelect && <div className="mt-1 text-[10px] text-muted">Click to open the nearest line</div>}
      </>
    ));
  };

  return (
    <div ref={ref} className="w-full min-w-0 overflow-hidden">
      <svg
        width={w}
        height={height}
        role="img"
        aria-label="Line chart"
        onPointerMove={move}
        onPointerLeave={() => { setHover(null); tip.hide(); }}
        onClick={onSelect ? (e) => { const i = idxAt(e); tip.hide(); onSelect(nearestSeries(e, i), i); } : undefined}
        className={onSelect ? "cursor-pointer" : ""}
        style={{ touchAction: "pan-y" }}
      >
        {ticks.map((t) => (
          <g key={t}>
            <line x1={pad.l} x2={w - pad.r} y1={y(t)} y2={y(t)} stroke={t === yMin ? INK.axis : INK.grid} />
            <text x={pad.l - 6} y={y(t) + 3} fill={INK.muted} fontSize="10" textAnchor="end" className="tabular-nums">{fmt === pct ? `${Math.round(t * 100)}%` : num(t)}</text>
          </g>
        ))}
        {target != null && target > yMin && target < yMax && (
          <g>
            <line x1={pad.l} x2={w - pad.r} y1={y(target)} y2={y(target)} stroke={INK.neutral} opacity="0.5" />
            <text x={pad.l + 4} y={y(target) - 4} fill={INK.muted} fontSize="10">target {fmt(target, 0)}</text>
          </g>
        )}
        {labels.map((l, i) => (i % every === 0 || i === n - 1) && i <= n - 1 && (i === n - 1 || n - 1 - i >= every / 2) ? (
          <text key={i} x={x(i)} y={height - 6} fill={INK.muted} fontSize="10" textAnchor={i === 0 ? "start" : i === n - 1 ? "end" : "middle"}>{l}</text>
        ) : null)}
        {hover != null && <line x1={x(hover)} x2={x(hover)} y1={pad.t} y2={pad.t + ph} stroke={INK.muted} strokeWidth="1" />}
        {series.map((s) => {
          // break the line where a value is missing (planned shutdown)
          const segs = [[]];
          s.values.forEach((v, i) => { if (v == null) { if (segs[segs.length - 1].length) segs.push([]); } else segs[segs.length - 1].push(`${x(i)},${y(v)}`); });
          return segs.filter((g) => g.length).map((g, j) => (
            g.length === 1
              ? <circle key={s.id + j} cx={g[0].split(",")[0]} cy={g[0].split(",")[1]} r="2" fill={s.color} />
              : <polyline key={s.id + j} points={g.join(" ")} fill="none" stroke={s.color} strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" />
          ));
        })}
        {series.map((s) => {
          const i = hover ?? n - 1;
          if (s.values[i] == null) return null;
          return <circle key={s.id} cx={x(i)} cy={y(s.values[i])} r="4" fill={s.color} stroke={INK.surface} strokeWidth="2" />;
        })}
      </svg>
      {series.length > 1 && (
        <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-[11px] text-muted">
          {series.map((s) => (
            <button key={s.id} type="button" onClick={onSelect ? () => onSelect(s.id) : undefined} className="flex items-center gap-1.5 hover:text-text">
              <span className="inline-block h-0.5 w-3 rounded" style={{ background: s.color }} />
              {s.label}
            </button>
          ))}
        </div>
      )}
    </div>
  );
}

// ---------- pareto (sorted horizontal bars, one hue) ----------
export function Pareto({ rows, color = INK.neutral, unit = "min", onSelect, selected, limit = 8 }) {
  const sorted = rows.filter((r) => r.value > 0.01).sort((a, b) => b.value - a.value).slice(0, limit);
  const total = rows.reduce((s, r) => s + r.value, 0) || 1;
  const max = sorted[0]?.value || 1;
  const tip = useTip();
  return (
    <div className="space-y-1.5">
      {sorted.length === 0 && <p className="text-xs text-muted">Nothing recorded in this window.</p>}
      {sorted.map((r) => {
        const open = (e) => tip.show(e, <><div className="mb-1 font-semibold text-text">{r.label}</div><TipRow color={r.color || color} value={`${num(r.value)} ${unit}`} label={`${pct(r.value / total, 0)} of total`} />{r.sub && <div className="mt-1 text-muted">{r.sub}</div>}</>);
        const on = selected === r.label;
        return (
          <button
            key={r.label}
            type="button"
            onClick={onSelect ? () => { tip.hide(); onSelect(on ? null : r.label); } : undefined}
            onPointerMove={open}
            onPointerLeave={tip.hide}
            onFocus={open}
            onBlur={tip.hide}
            className={`grid w-full grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)_4.5rem] items-center gap-2 rounded px-1 py-0.5 text-left text-xs ${onSelect ? "hover:bg-white/5" : "cursor-default"} ${on ? "bg-white/10" : ""}`}
          >
            <span className="truncate text-text">{r.label}{r.sub && <span className="text-muted"> · {r.sub}</span>}</span>
            <span className="relative h-4">
              <span className="absolute inset-y-0 left-0 rounded-r" style={{ width: `${(r.value / max) * 100}%`, background: r.color || color, opacity: selected && !on ? 0.35 : 1 }} />
            </span>
            <span className="text-right tabular-nums text-muted">{num(r.value)} {unit}</span>
          </button>
        );
      })}
    </div>
  );
}

// ---------- waterfall: planned time → OEE time (the six big losses) ----------
export function Waterfall({ steps, totalColor = INK.neutral, height = 230 }) {
  const [outer, ow] = useWidth();
  return (
    <div ref={outer} className="w-full overflow-x-auto">
      <WaterfallInner steps={steps} totalColor={totalColor} height={height} w={Math.max(ow, 620)} />
    </div>
  );
}
function WaterfallInner({ steps, totalColor, height, w }) {
  const tip = useTip();
  const pad = { l: 8, r: 8, t: 22, b: 46 };
  const n = steps.length;
  const slot = (w - pad.l - pad.r) / n;
  const bw = Math.min(24, slot * 0.6);
  const top = steps[0].value || 1;
  const y = (v) => pad.t + (1 - v / top) * (height - pad.t - pad.b);
  let level = 0;
  const bars = steps.map((s) => {
    if (s.kind === "total") { level = s.value; return { ...s, from: 0, to: s.value }; }
    const from = level - s.value, to = level;
    level = from;
    return { ...s, from, to };
  });
  return (
    <div style={{ width: w }}>
      <svg width={w} height={height} role="img" aria-label="Loss waterfall">
        <line x1={pad.l} x2={w - pad.r} y1={y(0)} y2={y(0)} stroke={INK.axis} />
        {bars.map((b, i) => {
          const cx = pad.l + slot * i + slot / 2;
          const y0 = y(b.to), hh = Math.max(1, y(b.from) - y(b.to));
          const open = (e) => tip.show(e, <><div className="mb-1 font-semibold text-text">{b.label}</div><TipRow color={b.kind === "total" ? totalColor : INK.loss} value={`${num(b.value / 60)} h`} label={`${pct(b.value / top)} of planned time`} />{b.note && <div className="mt-1 text-muted">{b.note}</div>}</>);
          return (
            <g key={b.label} onPointerMove={open} onPointerLeave={tip.hide} tabIndex={0} onFocus={open} onBlur={tip.hide} style={{ outline: "none" }}>
              <rect x={cx - slot / 2} y={pad.t - 20} width={slot} height={height - pad.t - pad.b + 20} fill="transparent" className="hover:fill-white/[0.04]" />
              {i > 0 && <line x1={cx - slot + bw / 2} x2={cx - bw / 2} y1={y(b.kind === "total" ? b.to : b.to)} y2={y(b.kind === "total" ? b.to : b.to)} stroke={INK.axis} strokeDasharray="2 2" />}
              {b.kind === "total" ? <path d={vbarPath(cx - bw / 2, y0, bw, hh)} fill={totalColor} /> : <rect x={cx - bw / 2} y={y0} width={bw} height={hh} rx="2" fill={INK.loss} />}
              <text x={cx} y={y0 - 5} fill={INK.text} fontSize="10" textAnchor="middle" fontWeight="600" className="tabular-nums">
                {b.kind === "total" ? pct(b.value / top, 0) : `−${pct(b.value / top, 1)}`}
              </text>
              <foreignObject x={cx - slot / 2} y={height - pad.b + 4} width={slot} height={pad.b - 4}>
                <div className="px-0.5 text-center text-[9.5px] leading-tight text-muted sm:text-[10px]">{b.label}</div>
              </foreignObject>
            </g>
          );
        })}
      </svg>
    </div>
  );
}

// ---------- heatmap: line × time, sequential blue (higher = brighter) ----------
const RAMP = ["#0e3d7e", "#0f4a96", "#1757ac", "#1b64be", "#2370cd", "#257de0", "#338ced", "#519ced", "#6aabf1", "#84b9f3", "#9dc8f7"];
export function Heatmap({ rows, cols, value, lo = 0.5, hi = 0.9, fmt = pct, onSelect, label = "OEE" }) {
  const tip = useTip();
  const color = (v) => v == null ? "#2a2f36" : RAMP[Math.max(0, Math.min(RAMP.length - 1, Math.round(((v - lo) / (hi - lo)) * (RAMP.length - 1))))];
  return (
    <div className="overflow-x-auto">
      <div className="grid min-w-[560px] gap-[2px]" style={{ gridTemplateColumns: `minmax(4.5rem,7rem) repeat(${cols.length}, minmax(0,1fr))` }}>
        {rows.map((r) => (
          <div key={r.id} className="contents">
            <button type="button" onClick={() => onSelect?.(r.id)} className="truncate pr-2 text-left text-[11px] text-text hover:text-accent">{r.label}</button>
            {cols.map((c, j) => {
              const v = value(r.id, j);
              const open = (e) => tip.show(e, <><div className="mb-1 font-semibold text-text">{r.label} · {c}</div><TipRow color={color(v)} value={v == null ? "Planned maintenance" : fmt(v)} label={v == null ? "" : label} /></>);
              return (
                <button
                  key={j}
                  type="button"
                  aria-label={`${r.label} ${c} ${fmt(v)}`}
                  onClick={() => { tip.hide(); onSelect?.(r.id, j); }}
                  onPointerMove={open}
                  onPointerLeave={tip.hide}
                  onFocus={open}
                  onBlur={tip.hide}
                  className="h-6 rounded-[2px] hover:outline hover:outline-1 hover:outline-white"
                  style={{ background: color(v) }}
                />
              );
            })}
          </div>
        ))}
      </div>
      <div className="mt-2 flex items-center gap-2 text-[10px] text-muted">
        <span>{fmt(lo, 0)} or less</span>
        <span className="flex h-2 w-28 overflow-hidden rounded-sm">{RAMP.map((c) => <span key={c} className="flex-1" style={{ background: c }} />)}</span>
        <span>{fmt(hi, 0)}+</span>
        <span className="ml-3 inline-block h-2 w-3 rounded-sm bg-[#2a2f36]" /> <span>planned maintenance</span>
      </div>
    </div>
  );
}

// ---------- stacked horizontal bars (two parts, legend required) ----------
export function SplitBars({ rows, parts, unit = "h", onSelect }) {
  const tip = useTip();
  const max = Math.max(...rows.map((r) => parts.reduce((s, p) => s + r[p.key], 0)), 1);
  return (
    <div>
      <div className="mb-2 flex flex-wrap gap-4 text-[11px] text-muted">
        {parts.map((p) => <span key={p.key} className="flex items-center gap-1.5"><span className="inline-block h-2.5 w-2.5 rounded-sm" style={{ background: p.color }} />{p.label}</span>)}
      </div>
      <div className="space-y-1.5">
        {rows.map((r) => {
          const total = parts.reduce((s, p) => s + r[p.key], 0);
          return (
            <button key={r.id} type="button" onClick={() => onSelect?.(r.id)} className="grid w-full grid-cols-[minmax(0,7rem)_1fr_3.5rem] items-center gap-2 rounded px-1 py-0.5 text-left text-xs hover:bg-white/5">
              <span className="truncate text-text">{r.label}</span>
              <span className="flex h-4 gap-[2px]" style={{ width: `${(total / max) * 100}%` }}>
                {parts.map((p, i) => (
                  <span
                    key={p.key}
                    onPointerMove={(e) => tip.show(e, <><div className="mb-1 font-semibold text-text">{r.label}</div><TipRow color={p.color} value={`${num(r[p.key])} ${unit}`} label={p.label} /></>)}
                    onPointerLeave={tip.hide}
                    className={i === parts.length - 1 ? "rounded-r" : ""}
                    style={{ flex: r[p.key], background: p.color }}
                  />
                ))}
              </span>
              <span className="text-right tabular-nums text-muted">{num(total)} {unit}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

export function useMounted() {
  const [m, setM] = useState(false);
  useEffect(() => setM(true), []);
  return m;
}
