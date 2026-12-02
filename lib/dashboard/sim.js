// Simulated steel mill for the /dashboard OEE demo. Everything is generated from a
// fixed seed, so the numbers are stable between visits. No real plant data.
//
// OEE = Availability × Performance × Quality
//   Availability = run time / planned production time
//   Performance  = actual tons / (run time × ideal rate)
//   Quality      = good tons / actual tons

export const HOURS = 60 * 24; // 60 days of hourly history, so the 30-day view has a prior period to compare
export const TARGETS = { oee: 0.85, availability: 0.9, performance: 0.95, quality: 0.99 }; // world-class marks

// series colors follow the line everywhere (validated dark-mode slots 1–5)
export const LINES = [
  {
    id: "melt", name: "Melt Shop", asset: "EAF-1 electric arc furnace", color: "#338ced", rate: 150, unit: "t/h",
    base: { a: 0.86, p: 0.9, q: 0.985 },
    stops: [["Electrode change", 3, 18, 0], ["Refractory repair", 1, 95, 1], ["Scrap charging delay", 4, 14, 0], ["Transformer trip", 1, 55, 0], ["Ladle availability", 3, 20, 0], ["Planned maintenance", 1, 240, 1, true]],
    defects: [["Chemistry off-grade", 5], ["Temperature miss", 3], ["Inclusions", 2]],
  },
  {
    id: "caster", name: "Slab Caster", asset: "CC-1 continuous caster", color: "#e76624", rate: 140, unit: "t/h",
    base: { a: 0.9, p: 0.93, q: 0.982 },
    stops: [["Tundish change", 3, 25, 1], ["Breakout", 0.3, 180, 0], ["Mold level fault", 2, 15, 0], ["Waiting on ladle", 4, 22, 0], ["Segment change", 0.5, 120, 1], ["Planned maintenance", 1, 300, 1, true]],
    defects: [["Surface cracks", 5], ["Centerline segregation", 3], ["Oscillation marks", 2], ["Slab width out-of-tol", 1]],
  },
  {
    id: "hsm", name: "Hot Strip Mill", asset: "HSM finishing train", color: "#00a888", rate: 260, unit: "t/h",
    base: { a: 0.83, p: 0.88, q: 0.975 },
    stops: [["Work roll change", 4, 22, 1], ["Cobble", 1, 70, 0], ["Hydraulic fault", 1.5, 35, 0], ["Furnace delay", 3, 18, 0], ["Coiler jam", 2, 25, 0], ["Planned maintenance", 1, 360, 1, true]],
    defects: [["Scale pits", 5], ["Thickness out-of-tol", 4], ["Edge cracks", 3], ["Coil shape", 2]],
  },
  {
    id: "cold", name: "Cold Mill", asset: "5-stand tandem mill", color: "#d28e05", rate: 180, unit: "t/h",
    base: { a: 0.88, p: 0.91, q: 0.988 },
    stops: [["Roll change", 3, 20, 1], ["Strip break", 1, 60, 0], ["Weld failure", 2, 18, 0], ["Emulsion system", 1, 40, 0], ["Waiting on coils", 2, 30, 0], ["Planned maintenance", 1, 240, 1, true]],
    defects: [["Chatter marks", 4], ["Gauge variation", 4], ["Roll marks", 3], ["Flatness", 2]],
  },
  {
    id: "galv", name: "Galvanizing Line", asset: "Hot-dip galvanizing", color: "#e24d8b", rate: 90, unit: "t/h",
    base: { a: 0.91, p: 0.9, q: 0.972 },
    stops: [["Zinc pot dross", 2, 30, 0], ["Pot roll change", 1, 90, 1], ["Weld break", 1.5, 25, 0], ["Furnace atmosphere", 1, 45, 0], ["Product changeover", 3, 15, 1], ["Planned maintenance", 1, 240, 1, true]],
    defects: [["Coating weight", 5], ["Dross pickup", 4], ["Bare spots", 2], ["Zinc runs", 2]],
  },
];

export const SETUP_REASONS = new Set(LINES.flatMap((l) => l.stops.filter((s) => s[3]).map((s) => s[0])));
export const LINE_BY_ID = Object.fromEntries(LINES.map((l) => [l.id, l]));

function rng(seed) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// "now" is pinned to the top of the current hour so the window ends at the present
function nowHour() {
  const d = new Date();
  d.setMinutes(0, 0, 0);
  return d.getTime();
}

function simulateLine(line, idx, end) {
  const r = rng(9001 + idx * 7717);
  const start = end - HOURS * 3600e3;
  const hours = Array.from({ length: HOURS }, (_, i) => ({
    t: start + i * 3600e3, planned: 60, down: 0, plannedDown: 0, minor: 0, slow: 0, tons: 0, good: 0, defects: {}, reasons: {},
  }));
  const events = [];
  // stop events: weight = expected count per week, mean minutes, category (1 = setup/changeover, 0 = breakdown)
  for (const [reason, perWeek, mean, setup, planned] of line.stops) {
    const p = (perWeek * 2.6) / (7 * 24); // tuned so availability lands in a believable 80s–90s
    for (let h = 0; h < HOURS; h++) {
      if (planned) {
        // one planned shutdown a week on a fixed day for this line
        if (h % (7 * 24) !== (idx * 31 + 6 * 24 + 6) % (7 * 24)) continue;
      } else if (r() > p * (0.6 + 0.8 * Math.sin(h / 50 + idx) ** 2)) continue;
      const dur = Math.max(5, Math.round(mean * (0.4 + r() * 1.3)));
      const at = h * 60 + Math.floor(r() * 50);
      events.push({ line: line.id, reason, t: start + at * 60e3, dur, setup: !!setup, planned: !!planned });
      let left = dur, m = at;
      while (left > 0 && m < HOURS * 60) {
        const hi = Math.floor(m / 60), room = 60 - (m % 60), take = Math.min(room, left);
        const H = hours[hi];
        if (planned) { H.plannedDown += take; H.planned -= take; }
        else { H.down = Math.min(H.planned, H.down + take); H.reasons[reason] = (H.reasons[reason] || 0) + take; }
        left -= take; m += take;
      }
    }
  }
  // performance and quality per hour, with a slow drift and a rough night shift
  const dw = line.defects.reduce((s, d) => s + d[1], 0);
  for (let i = 0; i < HOURS; i++) {
    const H = hours[i];
    H.down = Math.min(H.down, H.planned);
    const run = Math.max(0, H.planned - H.down);
    const hod = new Date(H.t).getHours();
    const night = hod < 6 || hod >= 18 ? 1 : 0;
    const drift = Math.sin(i / 90 + idx * 2) * 0.025;
    let perf = line.base.p + drift - night * 0.015 + (r() - 0.5) * 0.06;
    perf = Math.min(0.995, Math.max(0.6, perf));
    let qual = line.base.q + drift * 0.3 - night * 0.004 + (r() - 0.5) * 0.02;
    if (r() < 0.02) qual -= 0.06 + r() * 0.08; // a bad heat or coil now and then
    qual = Math.min(0.999, Math.max(0.8, qual));
    const ideal = (run / 60) * line.rate;
    H.tons = ideal * perf;
    H.good = H.tons * qual;
    // performance loss split into minor stops and reduced speed (as minutes of run time)
    const lostMin = run * (1 - perf);
    const minorShare = 0.3 + r() * 0.3;
    H.minor = lostMin * minorShare;
    H.slow = lostMin * (1 - minorShare);
    // scrap split across defect types; a quarter of it counts as startup rejects
    const scrap = H.tons - H.good;
    for (const [name, w] of line.defects) H.defects[name] = scrap * (w / dw) * (0.6 + r() * 0.8);
    const sum = Object.values(H.defects).reduce((a, b) => a + b, 0) || 1;
    for (const k in H.defects) H.defects[k] *= scrap / sum;
    H.startup = scrap * 0.25;
  }
  // a few early hours have no planned time at all if a shutdown covered them; that's fine
  return { hours, events };
}

let cache = null;
export function getPlant() {
  const end = nowHour();
  if (cache && cache.end === end) return cache;
  const data = {};
  LINES.forEach((l, i) => (data[l.id] = simulateLine(l, i, end)));
  cache = { end, data };
  return cache;
}

export const RANGES = [
  { id: "24h", label: "Last 24 hours", short: "24h", hours: 24, bucket: 1, fmt: "hour" },
  { id: "7d", label: "Last 7 days", short: "7d", hours: 7 * 24, bucket: 12, fmt: "shift" },
  { id: "30d", label: "Last 30 days", short: "30d", hours: 30 * 24, bucket: 24, fmt: "day" },
];
export const RANGE_BY_ID = Object.fromEntries(RANGES.map((r) => [r.id, r]));

// roll a list of hours up into OEE numbers plus the loss breakdowns
export function rollup(hours, line) {
  const t = { planned: 0, down: 0, plannedDown: 0, minor: 0, slow: 0, tons: 0, good: 0, ideal: 0, startup: 0, defects: {}, reasons: {} };
  for (const lineId of line ? [line] : Object.keys(hours)) {
    const L = LINE_BY_ID[lineId];
    for (const H of hours[lineId]) {
      t.planned += H.planned; t.down += H.down; t.plannedDown += H.plannedDown;
      t.minor += H.minor; t.slow += H.slow; t.tons += H.tons; t.good += H.good; t.startup += H.startup;
      t.ideal += ((H.planned - H.down) / 60) * L.rate;
      for (const k in H.defects) t.defects[k] = (t.defects[k] || 0) + H.defects[k];
      for (const k in H.reasons) t.reasons[k] = (t.reasons[k] || 0) + H.reasons[k];
    }
  }
  const run = t.planned - t.down;
  // no planned time (a planned shutdown) means no OEE for that slice: null, drawn as a gap
  if (t.planned < 1) return { ...t, run, availability: null, performance: null, quality: null, oee: null, scrap: 0 };
  const availability = run / t.planned;
  const performance = t.ideal ? t.tons / t.ideal : null;
  const quality = t.tons ? t.good / t.tons : null;
  if (performance == null || quality == null) return { ...t, run, availability, performance, quality, oee: availability * (performance ?? 0), scrap: t.tons - t.good };
  return { ...t, run, availability, performance, quality, oee: availability * performance * quality, scrap: t.tons - t.good };
}

// slice every line to a window: offset 0 = the current window, 1 = the one before it
export function sliceHours(plant, range, offset = 0) {
  const R = RANGE_BY_ID[range];
  const out = {};
  for (const id in plant.data) {
    const hs = plant.data[id].hours;
    const endIdx = hs.length - offset * R.hours;
    out[id] = hs.slice(Math.max(0, endIdx - R.hours), Math.max(0, endIdx));
  }
  return out;
}

export function buckets(plant, range) {
  const R = RANGE_BY_ID[range];
  const cur = sliceHours(plant, range);
  const n = R.hours / R.bucket;
  const out = [];
  for (let b = 0; b < n; b++) {
    const part = {};
    for (const id in cur) part[id] = cur[id].slice(b * R.bucket, (b + 1) * R.bucket);
    const t = part[LINES[0].id][0]?.t;
    const byLine = {};
    for (const id in part) byLine[id] = rollup(part, id);
    out.push({ t, plant: rollup(part), byLine });
  }
  return out;
}

export function eventsIn(plant, range, line) {
  const R = RANGE_BY_ID[range];
  const from = plant.end - R.hours * 3600e3;
  const ids = line ? [line] : Object.keys(plant.data);
  return ids.flatMap((id) => plant.data[id].events.filter((e) => e.t >= from)).sort((a, b) => b.t - a.t);
}

export function fmtTime(t, kind) {
  const d = new Date(t);
  if (kind === "hour") return d.toLocaleTimeString([], { hour: "numeric" });
  if (kind === "shift") return `${d.toLocaleDateString([], { month: "short", day: "numeric" })} ${d.toLocaleTimeString([], { hour: "numeric" })}`;
  if (kind === "day") return d.toLocaleDateString([], { month: "short", day: "numeric" });
  return d.toLocaleString([], { month: "short", day: "numeric", hour: "numeric", minute: "2-digit" });
}
