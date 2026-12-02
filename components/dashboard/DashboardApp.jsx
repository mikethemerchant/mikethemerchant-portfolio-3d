"use client";

import Link from "next/link";
import { useCallback, useEffect, useMemo, useState } from "react";
import {
  LINES, LINE_BY_ID, RANGES, RANGE_BY_ID, SETUP_REASONS, TARGETS,
  buckets, eventsIn, fmtTime, getPlant, rollup, sliceHours,
} from "@/lib/dashboard/sim";
import {
  Card, DataTable, HBars, Heatmap, INK, LineChart, Pareto, Sparkline, SplitBars, StatusChip, TooltipProvider, Waterfall,
  num, pct, statusFor, useMounted,
} from "./charts";

const METRICS = {
  oee: { key: "oee", label: "OEE", long: "Overall equipment effectiveness", target: TARGETS.oee, lo: 0.5, hi: 0.9, y: [0.4, 1], why: "Availability × Performance × Quality" },
  availability: { key: "availability", label: "Availability", long: "Run time ÷ planned time", target: TARGETS.availability, lo: 0.6, hi: 0.95, y: [0.5, 1], why: "Lost to stops: breakdowns, setups and changeovers" },
  performance: { key: "performance", label: "Performance", long: "Actual tons ÷ ideal tons", target: TARGETS.performance, lo: 0.75, hi: 0.97, y: [0.7, 1], why: "Lost to small stops and running below ideal rate" },
  quality: { key: "quality", label: "Quality", long: "Good tons ÷ total tons", target: TARGETS.quality, lo: 0.9, hi: 0.995, y: [0.85, 1], why: "Lost to scrap, downgrades and startup rejects" },
};
const UNS = "riverbend/hot-end"; // a made-up namespace root

// ---------- url state: ?range=7d&view=line&id=hsm ----------
function readUrl() {
  if (typeof window === "undefined") return { range: "24h", view: "overview", id: null };
  const q = new URLSearchParams(window.location.search);
  const range = RANGE_BY_ID[q.get("range")] ? q.get("range") : "24h";
  const view = ["overview", "metric", "line"].includes(q.get("view")) ? q.get("view") : "overview";
  let id = q.get("id");
  if (view === "metric" && !METRICS[id]) return { range, view: "overview", id: null };
  if (view === "line" && !LINE_BY_ID[id]) return { range, view: "overview", id: null };
  return { range, view, id };
}
function writeUrl(s, push) {
  const q = new URLSearchParams();
  if (s.range !== "24h") q.set("range", s.range);
  if (s.view !== "overview") { q.set("view", s.view); q.set("id", s.id); }
  const url = `${window.location.pathname}${q.toString() ? `?${q}` : ""}`;
  if (push) window.history.pushState(s, "", url);
  else window.history.replaceState(s, "", url);
}

function Delta({ cur, prev, range }) {
  if (prev == null || !isFinite(prev) || prev === 0) return null;
  const d = (cur - prev) * 100;
  const up = d >= 0;
  return (
    <span className="text-[11px] tabular-nums" style={{ color: Math.abs(d) < 0.05 ? INK.muted : up ? "#53c556" : "#eb6263" }}>
      {up ? "▲" : "▼"} {Math.abs(d).toFixed(1)} pts <span className="text-muted">vs prior {RANGE_BY_ID[range].short}</span>
    </span>
  );
}

function Tile({ label, value, target, prev, range, spark, color, onClick, hero = false, sub }) {
  const st = statusFor(value, target);
  return (
    <button
      type="button"
      onClick={onClick}
      className={`group flex min-w-0 flex-col rounded-xl border bg-panel p-3 text-left transition hover:border-accent sm:p-4 ${hero ? "border-accent/50" : "border-line"}`}
    >
      <span className="flex items-center justify-between gap-2">
        <span className="text-xs text-muted">{label}</span>
        {value != null && <StatusChip status={st} compact />}
      </span>
      <span className={`mt-1 font-semibold tabular-nums text-text ${hero ? "text-3xl sm:text-4xl" : "text-2xl sm:text-3xl"}`}>{pct(value)}</span>
      <span className="mt-0.5 flex flex-wrap items-center gap-x-2">
        <Delta cur={value} prev={prev} range={range} />
      </span>
      {sub && <span className="mt-0.5 text-[11px] text-muted">{sub}</span>}
      <span className="mt-2"><Sparkline values={spark} color={color || "#ece9e3"} /></span>
      <span className="mt-1 text-[10px] text-muted group-hover:text-accent">Target {pct(target, 0)} · details ›</span>
    </button>
  );
}

function waterfallSteps(r) {
  let breakdown = 0, setup = 0;
  for (const [k, v] of Object.entries(r.reasons)) (SETUP_REASONS.has(k) ? (setup += v) : (breakdown += v));
  const scale = r.down ? r.down / (breakdown + setup || 1) : 0;
  breakdown *= scale; setup *= scale;
  const netRun = Math.max(0, r.run - r.minor - r.slow);
  const qLoss = netRun * (1 - r.quality);
  const startup = qLoss * (r.tons ? r.startup / (r.tons - r.good || 1) : 0.25);
  return [
    { label: "Planned time", value: r.planned, kind: "total", note: "Planned maintenance is outside planned time" },
    { label: "Breakdowns", value: breakdown, kind: "loss", note: "Availability loss" },
    { label: "Setups & changeovers", value: setup, kind: "loss", note: "Availability loss" },
    { label: "Run time", value: r.run, kind: "total" },
    { label: "Small stops", value: r.minor, kind: "loss", note: "Performance loss" },
    { label: "Reduced speed", value: r.slow, kind: "loss", note: "Performance loss" },
    { label: "Net run time", value: netRun, kind: "total" },
    { label: "Defects", value: qLoss - startup, kind: "loss", note: "Quality loss" },
    { label: "Startup rejects", value: startup, kind: "loss", note: "Quality loss" },
    { label: "Fully productive", value: netRun - qLoss, kind: "total", note: "This share of planned time is OEE" },
  ];
}

function EventsTable({ events, reason, line, limit = 60 }) {
  const list = events.filter((e) => (!reason || e.reason === reason) && (!line || e.line === line)).slice(0, limit);
  return (
    <DataTable
      columns={["When", "Line", "Reason", "Minutes", "Type"]}
      rows={list.map((e) => [
        fmtTime(e.t),
        <span key="l" className="flex items-center gap-1.5"><span className="inline-block h-2 w-2 rounded-full" style={{ background: LINE_BY_ID[e.line].color }} />{LINE_BY_ID[e.line].name}</span>,
        e.reason,
        e.dur,
        e.planned ? "Planned" : e.setup ? "Setup" : "Breakdown",
      ])}
    />
  );
}

export default function DashboardApp() {
  const mounted = useMounted();
  const [nav, setNav] = useState({ range: "24h", view: "overview", id: null });
  const [reason, setReason] = useState(null);

  useEffect(() => {
    const s = readUrl();
    setNav(s);
    writeUrl(s, false);
    const pop = () => { setNav(readUrl()); setReason(null); };
    window.addEventListener("popstate", pop);
    return () => window.removeEventListener("popstate", pop);
  }, []);

  const go = useCallback((patch) => {
    setNav((cur) => {
      const next = { ...cur, ...patch };
      writeUrl(next, next.view !== cur.view || next.id !== cur.id);
      return next;
    });
    setReason(null);
    if (patch.view) window.scrollTo({ top: 0, behavior: "smooth" });
  }, []);
  const openLine = useCallback((id) => id && go({ view: "line", id }), [go]);
  const openMetric = useCallback((id) => go({ view: "metric", id }), [go]);

  const d = useMemo(() => {
    if (!mounted) return null;
    const plant = getPlant();
    const R = RANGE_BY_ID[nav.range];
    const cur = sliceHours(plant, nav.range);
    const prev = sliceHours(plant, nav.range, 1);
    const all = rollup(cur), allPrev = rollup(prev);
    const byLine = Object.fromEntries(LINES.map((l) => [l.id, rollup(cur, l.id)]));
    const byLinePrev = Object.fromEntries(LINES.map((l) => [l.id, rollup(prev, l.id)]));
    const bk = buckets(plant, nav.range);
    const labels = bk.map((b) => fmtTime(b.t, R.fmt));
    const events = eventsIn(plant, nav.range);
    return { plant, R, all, allPrev, byLine, byLinePrev, bk, labels, events };
  }, [mounted, nav.range]);

  const crumbs = nav.view === "overview" ? null : nav.view === "metric" ? METRICS[nav.id].label : LINE_BY_ID[nav.id].name;

  return (
    <TooltipProvider>
      <div className="min-h-screen bg-ink text-text">
        <header className="sticky top-0 z-30 border-b border-line bg-ink/90 backdrop-blur">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center gap-x-4 gap-y-2 px-4 py-3 sm:px-6">
            <Link href="/" className="display text-lg">Mike<span className="text-accent">The</span>Merchant</Link>
            <span className="hidden h-5 w-px bg-line sm:block" />
            <div className="min-w-0 flex-1">
              <p className="truncate text-sm font-semibold">Riverbend Steel · OEE</p>
              <p className="truncate text-[11px] text-muted">Simulated mill, 5 lines · data regenerates every hour</p>
            </div>
            <div className="flex rounded-lg border border-line bg-panel p-0.5" role="radiogroup" aria-label="Time range">
              {RANGES.map((r) => (
                <button
                  key={r.id}
                  type="button"
                  role="radio"
                  aria-checked={nav.range === r.id}
                  onClick={() => go({ range: r.id })}
                  className={`rounded-md px-3 py-1 text-xs font-semibold ${nav.range === r.id ? "bg-accent text-ink" : "text-muted hover:text-text"}`}
                >
                  {r.short}
                </button>
              ))}
            </div>
          </div>
          <nav className="mx-auto flex max-w-7xl items-center gap-2 px-4 pb-2 text-xs sm:px-6" aria-label="Breadcrumb">
            <button type="button" onClick={() => go({ view: "overview", id: null })} className={crumbs ? "text-muted hover:text-accent" : "font-semibold text-text"}>
              Plant
            </button>
            {crumbs && <><span className="text-muted">›</span><span className="font-semibold">{crumbs}</span></>}
            <span className="ml-auto text-muted">{d ? RANGE_BY_ID[nav.range].label : ""}</span>
          </nav>
        </header>

        <main className="mx-auto max-w-7xl px-3 py-4 sm:px-6 sm:py-6">
          {!d ? (
            <p className="py-20 text-center text-sm text-muted">Loading the mill…</p>
          ) : nav.view === "line" ? (
            <LineView d={d} id={nav.id} range={nav.range} openLine={openLine} openMetric={openMetric} reason={reason} setReason={setReason} />
          ) : nav.view === "metric" ? (
            <MetricView d={d} m={METRICS[nav.id]} range={nav.range} openLine={openLine} openMetric={openMetric} reason={reason} setReason={setReason} />
          ) : (
            <Overview d={d} range={nav.range} openLine={openLine} openMetric={openMetric} />
          )}
          <footer className="mt-10 border-t border-line pt-4 text-[11px] text-muted">
            OEE = Availability × Performance × Quality. Targets are the common world-class marks (A 90%, P 95%, Q 99%, OEE 85%).
            Every number here is simulated. In a real plant the same figures would come off a Unified Namespace, with each line
            publishing state, counts and rejects under one tag tree ({UNS}/&lt;line&gt;/oee).
          </footer>
        </main>
      </div>
    </TooltipProvider>
  );
}

// ---------- plant overview ----------
function Overview({ d, range, openLine, openMetric }) {
  const { all, allPrev, byLine, bk, labels } = d;
  const keys = ["oee", "availability", "performance", "quality"];
  const lineRows = (k) => LINES.map((l) => ({ id: l.id, label: l.name, value: byLine[l.id][k], color: l.color }));
  const tableFor = (k) => ({ columns: ["Line", METRICS[k].label, "Target"], rows: LINES.map((l) => [l.name, pct(byLine[l.id][k]), pct(METRICS[k].target, 0)]), onRow: (i) => openLine(LINES[i].id) });
  const reasons = {};
  for (const l of LINES) for (const [k, v] of Object.entries(byLine[l.id].reasons)) reasons[k] = { value: (reasons[k]?.value || 0) + v, line: l };
  const worst = LINES.slice().sort((a, b) => byLine[a.id].oee - byLine[b.id].oee)[0];

  return (
    <div className="space-y-4">
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {keys.map((k) => (
          <Tile
            key={k}
            hero={k === "oee"}
            label={k === "oee" ? "Plant OEE" : METRICS[k].label}
            value={all[k]}
            target={METRICS[k].target}
            prev={allPrev[k]}
            range={range}
            spark={bk.map((b) => b.plant[k])}
            onClick={() => openMetric(k)}
          />
        ))}
      </div>

      <p className="rounded-lg border border-line bg-panel px-3 py-2 text-xs text-muted">
        <b className="text-text">Biggest drag:</b> {worst.name} at {pct(byLine[worst.id].oee)} OEE.{" "}
        <button type="button" className="text-accent hover:underline" onClick={() => openLine(worst.id)}>Open it ›</button>
        <span className="hidden sm:inline"> Tap any tile, bar, line or cell to drill down.</span>
      </p>

      <div className="grid gap-3 lg:grid-cols-3">
        {["availability", "performance", "quality"].map((k) => (
          <Card key={k} title={`${METRICS[k].label} by line`} subtitle={METRICS[k].long} onTitle={() => openMetric(k)} table={tableFor(k)}>
            <HBars rows={lineRows(k)} target={METRICS[k].target} onSelect={openLine} tipExtra={() => <div className="mt-1 text-[10px] text-muted">Click to open this line</div>} />
          </Card>
        ))}
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card
          className="lg:col-span-2"
          title="OEE by line"
          subtitle={`Per ${d.R.bucket === 1 ? "hour" : d.R.bucket === 12 ? "12-hour shift" : "day"}`}
          onTitle={() => openMetric("oee")}
          table={{ columns: ["Period", ...LINES.map((l) => l.name)], rows: bk.map((b, i) => [labels[i], ...LINES.map((l) => pct(b.byLine[l.id].oee))]) }}
        >
          <LineChart
            labels={labels}
            series={LINES.map((l) => ({ id: l.id, label: l.name, color: l.color, values: bk.map((b) => b.byLine[l.id].oee) }))}
            yMin={0.3}
            yMax={1}
            target={TARGETS.oee}
            onSelect={openLine}
            height={340}
          />
        </Card>
        <Card title="Lines" subtitle="OEE this period">
          <div className="space-y-2">
            {LINES.map((l) => {
              const r = byLine[l.id];
              return (
                <button key={l.id} type="button" onClick={() => openLine(l.id)} className="w-full rounded-lg border border-line px-3 py-2 text-left transition hover:border-accent">
                  <span className="flex items-center justify-between gap-2">
                    <span className="flex min-w-0 items-center gap-2 text-sm">
                      <span className="inline-block h-2.5 w-2.5 shrink-0 rounded-full" style={{ background: l.color }} />
                      <span className="truncate">{l.name}</span>
                    </span>
                    <span className="flex items-center gap-2">
                      <b className="tabular-nums">{pct(r.oee)}</b>
                      <StatusChip status={statusFor(r.oee, TARGETS.oee)} compact />
                    </span>
                  </span>
                  <span className="mt-1.5 block h-1.5 overflow-hidden rounded-full bg-white/10">
                    <span className="block h-full rounded-full" style={{ width: `${r.oee * 100}%`, background: l.color }} />
                  </span>
                  <span className="mt-1 block text-[10px] tabular-nums text-muted">
                    A {pct(r.availability, 0)} · P {pct(r.performance, 0)} · Q {pct(r.quality, 0)} · {num(r.good)} good t
                  </span>
                </button>
              );
            })}
          </div>
        </Card>
      </div>

      <div className="grid gap-3 lg:grid-cols-3">
        <Card className="lg:col-span-2" title="OEE heatmap" subtitle="Line × period. Brighter is better; click a cell" onTitle={() => openMetric("oee")}>
          <Heatmap
            rows={LINES.map((l) => ({ id: l.id, label: l.name }))}
            cols={labels}
            value={(id, j) => bk[j].byLine[id].oee}
            lo={METRICS.oee.lo}
            hi={METRICS.oee.hi}
            onSelect={openLine}
          />
        </Card>
        <Card title="Top stop reasons" subtitle="Unplanned and setup minutes, all lines" onTitle={() => openMetric("availability")}
          table={{ columns: ["Reason", "Line", "Minutes"], rows: Object.entries(reasons).sort((a, b) => b[1].value - a[1].value).map(([k, v]) => [k, v.line.name, num(v.value)]) }}>
          <Pareto
            rows={Object.entries(reasons).map(([k, v]) => ({ label: k, value: v.value, color: v.line.color, sub: v.line.name }))}
            onSelect={(lbl) => lbl && openLine(reasons[lbl].line.id)}
            limit={7}
          />
        </Card>
      </div>

      <Card title="Where the time goes" subtitle="Planned time down to fully productive time, all lines (the six big losses)" onTitle={() => openMetric("oee")}
        table={{ columns: ["Step", "Hours", "% of planned"], rows: waterfallSteps(all).map((s) => [s.label, num(s.value / 60), pct(s.value / all.planned)]) }}>
        <Waterfall steps={waterfallSteps(all)} />
      </Card>
    </div>
  );
}

// ---------- one metric across the plant ----------
function MetricView({ d, m, range, openLine, openMetric, reason, setReason }) {
  const { all, allPrev, byLine, byLinePrev, bk, labels, events } = d;
  const k = m.key;
  const series = LINES.map((l) => ({ id: l.id, label: l.name, color: l.color, values: bk.map((b) => b.byLine[l.id][k]) }));
  const reasons = {};
  for (const l of LINES) for (const [rk, v] of Object.entries(byLine[l.id].reasons)) reasons[rk] = { value: (reasons[rk]?.value || 0) + v, line: l };
  const defects = [];
  for (const l of LINES) for (const [dk, v] of Object.entries(byLine[l.id].defects)) defects.push({ label: dk, value: v, color: l.color, sub: l.name, line: l.id });

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="kicker">Plant drill-down</p>
          <h1 className="display text-4xl sm:text-5xl">{m.label}</h1>
          <p className="mt-1 text-sm text-muted">{m.long}. {m.why}.</p>
        </div>
        <div className="flex flex-wrap gap-1.5">
          {Object.values(METRICS).map((x) => (
            <button key={x.key} type="button" onClick={() => openMetric(x.key)} className={`rounded-full border px-3 py-1 text-xs font-semibold ${x.key === k ? "border-accent text-accent" : "border-line text-muted hover:text-text"}`}>
              {x.label}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-6">
        <Tile hero label={`Plant ${m.label}`} value={all[k]} target={m.target} prev={allPrev[k]} range={range} spark={bk.map((b) => b.plant[k])} onClick={() => openMetric("oee")} />
        {LINES.map((l) => (
          <Tile key={l.id} label={l.name} value={byLine[l.id][k]} target={m.target} prev={byLinePrev[l.id][k]} range={range} spark={bk.map((b) => b.byLine[l.id][k])} color={l.color} onClick={() => openLine(l.id)} />
        ))}
      </div>

      <Card title={`${m.label} trend by line`} subtitle="Click near a line to open it"
        table={{ columns: ["Period", ...LINES.map((l) => l.name)], rows: bk.map((b, i) => [labels[i], ...LINES.map((l) => pct(b.byLine[l.id][k]))]) }}>
        <LineChart labels={labels} series={series} yMin={m.y[0]} yMax={m.y[1]} target={m.target} onSelect={openLine} height={260} />
      </Card>

      {k === "availability" && (
        <>
          <div className="grid gap-3 lg:grid-cols-2">
            <Card title="Stop reasons" subtitle="Click a reason to filter the stop log below">
              <Pareto rows={Object.entries(reasons).map(([rk, v]) => ({ label: rk, value: v.value, color: v.line.color, sub: v.line.name }))} onSelect={setReason} selected={reason} limit={10} />
            </Card>
            <Card title="Breakdowns vs setups" subtitle="Hours lost per line">
              <SplitBars
                rows={LINES.map((l) => {
                  let b = 0, s = 0;
                  for (const [rk, v] of Object.entries(byLine[l.id].reasons)) (SETUP_REASONS.has(rk) ? (s += v) : (b += v));
                  return { id: l.id, label: l.name, breakdown: b / 60, setup: s / 60 };
                })}
                parts={[{ key: "breakdown", label: "Breakdowns", color: INK.neutral }, { key: "setup", label: "Setups & changeovers", color: INK.loss }]}
                onSelect={openLine}
              />
            </Card>
          </div>
          <Card title={reason ? `Stop log: ${reason}` : "Stop log"} subtitle="Most recent first" action={reason && <button type="button" onClick={() => setReason(null)} className="text-[11px] text-accent">Clear filter</button>}>
            <EventsTable events={events} reason={reason} />
          </Card>
        </>
      )}

      {k === "performance" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card title="Small stops vs reduced speed" subtitle="Run-time hours lost per line">
            <SplitBars
              rows={LINES.map((l) => ({ id: l.id, label: l.name, minor: byLine[l.id].minor / 60, slow: byLine[l.id].slow / 60 }))}
              parts={[{ key: "minor", label: "Small stops", color: INK.neutral }, { key: "slow", label: "Reduced speed", color: INK.loss }]}
              onSelect={openLine}
            />
          </Card>
          <Card title="Throughput" subtitle="Tons made vs what the run time allowed at ideal rate">
            <DataTable
              columns={["Line", "Ideal rate", "Made", "Ideal", "Lost"]}
              rows={LINES.map((l) => [l.name, `${l.rate} t/h`, num(byLine[l.id].tons), num(byLine[l.id].ideal), num(byLine[l.id].ideal - byLine[l.id].tons)])}
              onRow={(i) => openLine(LINES[i].id)}
            />
          </Card>
        </div>
      )}

      {k === "quality" && (
        <div className="grid gap-3 lg:grid-cols-2">
          <Card title="Defects, all lines" subtitle="Scrap and downgrade tons by cause; click to open the line">
            <Pareto rows={defects} unit="t" onSelect={(lbl) => { const x = defects.find((z) => z.label === lbl); if (x) openLine(x.line); }} limit={10} />
          </Card>
          <Card title="Scrap by line" subtitle="Tons not shipped as prime"
            table={{ columns: ["Line", "Scrap t", "Total t", "First-pass yield"], rows: LINES.map((l) => [l.name, num(byLine[l.id].scrap), num(byLine[l.id].tons), pct(byLine[l.id].quality)]) }}>
            <HBars rows={LINES.map((l) => ({ id: l.id, label: l.name, value: byLine[l.id].scrap, color: l.color }))} max={Math.max(...LINES.map((l) => byLine[l.id].scrap)) * 1.15} fmt={(v) => `${num(v)} t`} onSelect={openLine} />
          </Card>
        </div>
      )}

      {k === "oee" && (
        <Card title="Where the time goes" subtitle="The six big losses, all lines">
          <Waterfall steps={waterfallSteps(all)} />
        </Card>
      )}

      <Card title={`${m.label} heatmap`} subtitle="Line × period; click a cell to open the line">
        <Heatmap rows={LINES.map((l) => ({ id: l.id, label: l.name }))} cols={labels} value={(id, j) => bk[j].byLine[id][k]} lo={m.lo} hi={m.hi} onSelect={openLine} label={m.label} />
      </Card>
    </div>
  );
}

// ---------- one line ----------
function LineView({ d, id, range, openLine, openMetric, reason, setReason }) {
  const L = LINE_BY_ID[id];
  const { byLine, byLinePrev, bk, labels, events } = d;
  const r = byLine[id], p = byLinePrev[id];
  const lineEvents = events.filter((e) => e.line === id);
  const steps = waterfallSteps(r);
  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div className="min-w-0">
          <p className="kicker">Line drill-down</p>
          <h1 className="display flex items-center gap-3 text-4xl sm:text-5xl">
            <span className="inline-block h-4 w-4 rounded-full" style={{ background: L.color }} />
            {L.name}
          </h1>
          <p className="mt-1 text-sm text-muted">
            {L.asset} · ideal {L.rate} {L.unit} · <code className="text-[11px]">{UNS}/{L.id}/oee</code>
          </p>
        </div>
        <div className="flex max-w-full gap-1.5 overflow-x-auto pb-1">
          {LINES.map((l) => (
            <button key={l.id} type="button" onClick={() => openLine(l.id)} className={`flex shrink-0 items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${l.id === id ? "border-accent text-text" : "border-line text-muted hover:text-text"}`}>
              <span className="inline-block h-2 w-2 rounded-full" style={{ background: l.color }} />
              {l.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {Object.values(METRICS).map((m) => (
          <Tile
            key={m.key}
            hero={m.key === "oee"}
            label={m.label}
            value={r[m.key]}
            target={m.target}
            prev={p[m.key]}
            range={range}
            spark={bk.map((b) => b.byLine[id][m.key])}
            color={L.color}
            onClick={() => openMetric(m.key)}
            sub={m.key === "oee" ? `${num(r.good)} good tons` : m.key === "availability" ? `${num(r.down)} min down` : m.key === "performance" ? `${num(r.ideal - r.tons)} t below ideal` : `${num(r.scrap)} t scrap`}
          />
        ))}
      </div>

      <div className="grid gap-3 md:grid-cols-3">
        {["availability", "performance", "quality"].map((k) => (
          <Card key={k} title={METRICS[k].label} subtitle={`Per ${d.R.bucket === 1 ? "hour" : d.R.bucket === 12 ? "shift" : "day"}`} onTitle={() => openMetric(k)}
            table={{ columns: ["Period", METRICS[k].label], rows: bk.map((b, i) => [labels[i], pct(b.byLine[id][k])]) }}>
            <LineChart labels={labels} series={[{ id, label: L.name, color: L.color, values: bk.map((b) => b.byLine[id][k]) }]} yMin={METRICS[k].y[0]} yMax={METRICS[k].y[1]} target={METRICS[k].target} height={160} />
          </Card>
        ))}
      </div>

      <Card title="Where the time goes" subtitle="Planned time down to fully productive time"
        table={{ columns: ["Step", "Hours", "% of planned"], rows: steps.map((s) => [s.label, num(s.value / 60), pct(s.value / (r.planned || 1))]) }}>
        <Waterfall steps={steps} totalColor={L.color} />
      </Card>

      <div className="grid gap-3 lg:grid-cols-2">
        <Card title="Stop reasons" subtitle="Click a reason to filter the stop log">
          <Pareto rows={Object.entries(r.reasons).map(([k, v]) => ({ label: k, value: v, color: L.color, sub: SETUP_REASONS.has(k) ? "Setup / changeover" : "Breakdown" }))} onSelect={setReason} selected={reason} color={L.color} />
        </Card>
        <Card title="Defects" subtitle="Scrap and downgrade tons by cause">
          <Pareto rows={Object.entries(r.defects).map(([k, v]) => ({ label: k, value: v }))} unit="t" color={L.color} />
        </Card>
      </div>

      <Card title={reason ? `Stop log: ${reason}` : "Stop log"} subtitle={`${lineEvents.length} stops in this window`} action={reason && <button type="button" onClick={() => setReason(null)} className="text-[11px] text-accent">Clear filter</button>}>
        <EventsTable events={lineEvents} reason={reason} />
      </Card>
    </div>
  );
}
