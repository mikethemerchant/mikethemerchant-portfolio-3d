"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";

// Bolt Rush: an original maze chase set on a factory floor. You drive an AGV robot
// and collect every bolt while four rogue drones hunt you. A power cell trips their
// kill switch for a few seconds, and then you can knock them back to the charging bay.

// # wall · bolt  o power cell  - bay gate  P start  (space) open floor
const MAP = [
  "###################",
  "#o.......#.......o#",
  "#.##.###.#.###.##.#",
  "#.................#",
  "#.##.#.#####.#.##.#",
  "#....#...#...#....#",
  "####.### # ###.####",
  "####.#       #.####",
  "####.# ##-## #.####",
  "    .  #   #  .    ",
  "####.# ##### #.####",
  "####.#       #.####",
  "####.# ##### #.####",
  "#........#........#",
  "#.##.###.#.###.##.#",
  "#o.#.....P.....#.o#",
  "##.#.#.#####.#.#.##",
  "#....#...#...#....#",
  "#.######.#.######.#",
  "#.................#",
  "###################",
];
const W = MAP[0].length;
const H = MAP.length;
const GATE = { x: 9, y: 8 };
const DOOR = { x: 9, y: 7 }; // first tile outside the gate
const BAY = { x: 9, y: 9 };

const C = {
  bg: "#123845",
  wall: "#1f7a80",
  wallEdge: "#38e1d8",
  bolt: "#f6c453",
  cell: "#f2603f",
  agv: "#f6c453",
  navy: "#0f2a36",
  cream: "#fdf3dc",
  fright: "#2b4c9b",
};
const DRONES = [
  { name: "Spark", color: "#f2603f", corner: { x: W - 2, y: 0 } },
  { name: "Glitch", color: "#ff8fc7", corner: { x: 1, y: 0 } },
  { name: "Static", color: "#38e1d8", corner: { x: W - 2, y: H - 1 } },
  { name: "Rust", color: "#f9a35a", corner: { x: 1, y: H - 1 } },
];
const DIRS = { up: [0, -1], down: [0, 1], left: [-1, 0], right: [1, 0] };
const DIR_LIST = [[0, -1], [-1, 0], [0, 1], [1, 0]];

const tileAt = (x, y) => {
  if (y < 0 || y >= H) return "#";
  const wx = ((x % W) + W) % W;
  return MAP[y][wx];
};
const open = (x, y, gateOk) => {
  const t = tileAt(x, y);
  if (t === "#") return false;
  if (t === "-") return !!gateOk;
  return true;
};

// ---------- sound ----------
let actx = null;
function beep(freq, dur = 0.06, type = "square", vol = 0.04, slide = 0) {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    const t = actx.currentTime;
    const o = actx.createOscillator();
    const g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(40, freq + slide), t + dur);
    g.gain.setValueAtTime(vol, t);
    g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    o.connect(g).connect(actx.destination);
    o.start(t);
    o.stop(t + dur + 0.02);
  } catch {}
}

// ---------- game state ----------
function freshBoard() {
  const bolts = new Set();
  const cells = new Set();
  let start = { x: 9, y: 15 };
  MAP.forEach((row, y) =>
    [...row].forEach((ch, x) => {
      if (ch === ".") bolts.add(`${x},${y}`);
      if (ch === "o") cells.add(`${x},${y}`);
      if (ch === "P") start = { x, y };
    })
  );
  return { bolts, cells, start };
}

function placeActors(g) {
  g.agv = { x: g.start.x, y: g.start.y, dir: [0, 0], next: [-1, 0], face: [-1, 0] };
  const homes = [DOOR, { x: 8, y: 9 }, BAY, { x: 10, y: 9 }];
  g.drones = DRONES.map((d, i) => ({
    ...d,
    x: homes[i].x,
    y: homes[i].y,
    dir: i === 0 ? [-1, 0] : [0, 0],
    state: i === 0 ? "active" : "bay",
    release: [0, 1.5, 4.5, 7.5][i] * Math.max(0.45, 1 - (g.level - 1) * 0.12),
  }));
  g.frightT = 0;
  g.combo = 0;
  g.modeT = 0;
  g.clock = 0;
  g.readyT = 1.6;
}

function newGame(level = 1, score = 0, lives = 3) {
  const g = { ...freshBoard(), level, score, lives, phase: "ready", popups: [], deathT: 0 };
  placeActors(g);
  return g;
}

const speeds = (g) => {
  const L = Math.min(g.level, 8);
  return {
    agv: 6.6 + L * 0.25,
    drone: 5.6 + L * 0.35,
    fright: 3.6,
    eaten: 13,
    bay: 3.2,
    frightTime: Math.max(2.2, 7.5 - L * 0.7),
  };
};

// Scatter / chase rhythm: scatter 6s, chase 18s, repeating.
const chasing = (g) => g.clock % 24 >= 6;

function droneTarget(g, d, i) {
  const a = g.agv;
  if (d.state === "eaten") return BAY;
  if (d.state === "exit") return DOOR;
  if (!chasing(g)) return d.corner;
  const fx = a.face[0], fy = a.face[1];
  if (i === 0) return { x: a.x, y: a.y }; // Spark: straight at you
  if (i === 1) return { x: a.x + fx * 4, y: a.y + fy * 4 }; // Glitch: cuts you off
  if (i === 2) {
    // Static: flanks, mirroring Spark through a point ahead of you
    const s = g.drones[0];
    const px = a.x + fx * 2, py = a.y + fy * 2;
    return { x: px * 2 - s.x, y: py * 2 - s.y };
  }
  // Rust: hunts when far, retreats to its corner when close
  return Math.hypot(d.x - a.x, d.y - a.y) > 7 ? { x: a.x, y: a.y } : d.corner;
}

function chooseDir(g, d, i, cx, cy) {
  const gateOk = d.state === "exit" || d.state === "eaten";
  const back = [-d.dir[0], -d.dir[1]];
  let opts = DIR_LIST.filter(([dx, dy]) => open(cx + dx, cy + dy, gateOk));
  const noBack = opts.filter(([dx, dy]) => !(dx === back[0] && dy === back[1]));
  if (noBack.length && d.state !== "exit") opts = noBack;
  if (!opts.length) return [0, 0];
  if (d.state === "fright") return opts[Math.floor(Math.random() * opts.length)];
  const t = droneTarget(g, d, i);
  let best = opts[0], bd = Infinity;
  for (const o of opts) {
    const dd = (cx + o[0] - t.x) ** 2 + (cy + o[1] - t.y) ** 2;
    if (dd < bd) { bd = dd; best = o; }
  }
  return best;
}

// Move an actor along the grid, deciding turns at tile centers.
function advance(e, step, decide) {
  let guard = 0;
  while (step > 1e-6 && guard++ < 4) {
    const cx = Math.round(e.x), cy = Math.round(e.y);
    if (e.dir[0] === 0 && e.dir[1] === 0) {
      e.x = cx; e.y = cy;
      const nd = decide(cx, cy);
      if (!nd || (nd[0] === 0 && nd[1] === 0)) return;
      e.dir = nd;
      continue;
    }
    const ahead = (cx - e.x) * e.dir[0] + (cy - e.y) * e.dir[1];
    if (ahead >= 0 && ahead <= step) {
      e.x = cx; e.y = cy;
      step -= ahead;
      const nd = decide(cx, cy);
      e.dir = nd || [0, 0];
      if (ahead === 0 && e.dir[0] === 0 && e.dir[1] === 0) return;
      if (step <= 1e-6) return;
      // leave the centre this frame
      const mv = Math.min(step, 0.999);
      e.x += e.dir[0] * mv; e.y += e.dir[1] * mv;
      step -= mv;
    } else {
      const mv = ahead > 0 ? Math.min(step, ahead) : step;
      e.x += e.dir[0] * mv; e.y += e.dir[1] * mv;
      step -= mv;
    }
    if (e.x < -0.5) e.x += W;
    if (e.x > W - 0.5) e.x -= W;
  }
}

function tick(g, dt, sfx) {
  for (const p of g.popups) p.t -= dt;
  g.popups = g.popups.filter((p) => p.t > 0);

  if (g.phase === "ready") {
    g.readyT -= dt;
    if (g.readyT <= 0) g.phase = "play";
    return;
  }
  if (g.phase === "dying") {
    g.deathT -= dt;
    if (g.deathT <= 0) {
      if (g.lives <= 0) { g.phase = "over"; return; }
      placeActors(g);
      g.phase = "ready";
    }
    return;
  }
  if (g.phase === "cleared") {
    g.deathT -= dt;
    if (g.deathT <= 0) {
      const next = newGame(g.level + 1, g.score, g.lives);
      Object.assign(g, next);
    }
    return;
  }
  if (g.phase !== "play") return;

  const sp = speeds(g);
  if (g.frightT > 0) {
    g.frightT -= dt;
    if (g.frightT <= 0) {
      g.drones.forEach((d) => { if (d.state === "fright") d.state = "active"; });
      g.combo = 0;
    }
  } else {
    g.clock += dt;
  }

  // the AGV
  const a = g.agv;
  advance(a, sp.agv * dt, (cx, cy) => {
    const key = `${cx},${cy}`;
    if (g.bolts.delete(key)) { g.score += 10; sfx(g.bolts.size % 2 ? 660 : 520, 0.04, "square", 0.025); }
    if (g.cells.delete(key)) {
      g.score += 50;
      g.frightT = sp.frightTime;
      g.combo = 0;
      g.drones.forEach((d) => {
        if (d.state === "active") { d.state = "fright"; d.dir = [-d.dir[0], -d.dir[1]]; }
      });
      sfx(220, 0.35, "sawtooth", 0.05, 500);
    }
    if (open(cx + a.next[0], cy + a.next[1])) { a.face = a.next; return a.next; }
    if (open(cx + a.dir[0], cy + a.dir[1])) return a.dir;
    return [0, 0];
  });
  // instant reversal between tiles feels right in a maze game
  if (a.next[0] === -a.dir[0] && a.next[1] === -a.dir[1] && (a.dir[0] || a.dir[1])) {
    a.dir = a.next; a.face = a.next;
  }

  // the drones
  g.drones.forEach((d, i) => {
    if (d.state === "bay") {
      d.release -= dt;
      d.bob = (d.bob || 0) + dt * 5;
      if (d.release <= 0) { d.state = "exit"; d.dir = [0, 0]; }
      return;
    }
    const speed = d.state === "eaten" ? sp.eaten : d.state === "fright" ? sp.fright : d.state === "exit" ? sp.bay : Math.abs(d.y - 9) < 0.6 && (d.x < 3.5 || d.x > W - 4.5) ? sp.drone * 0.55 : sp.drone;
    advance(d, speed * dt, (cx, cy) => {
      if (d.state === "exit" && cx === DOOR.x && cy === DOOR.y) d.state = "active";
      if (d.state === "eaten" && cx === BAY.x && cy === BAY.y) { d.state = "exit"; }
      return chooseDir(g, d, i, cx, cy);
    });
  });

  // collisions
  for (const d of g.drones) {
    if (d.state === "bay" || d.state === "eaten" || d.state === "exit") continue;
    if (Math.hypot(d.x - a.x, d.y - a.y) < 0.62) {
      if (d.state === "fright") {
        d.state = "eaten";
        g.combo += 1;
        const pts = 200 * 2 ** (g.combo - 1);
        g.score += pts;
        g.popups.push({ x: d.x, y: d.y, text: String(pts), t: 1 });
        sfx(880, 0.18, "triangle", 0.06, 600);
      } else {
        g.lives -= 1;
        g.phase = "dying";
        g.deathT = 1.6;
        sfx(440, 0.9, "sawtooth", 0.06, -380);
        return;
      }
    }
  }

  if (g.bolts.size === 0 && g.cells.size === 0) {
    g.phase = "cleared";
    g.deathT = 2;
    g.score += 500 * g.level;
    sfx(523, 0.12, "square", 0.05);
    setTimeout(() => sfx(659, 0.12, "square", 0.05), 130);
    setTimeout(() => sfx(784, 0.25, "square", 0.05), 260);
  }
}

// ---------- drawing ----------
let FONT = "sans-serif"; // resolved from the page's display font at start
function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawBoard(ctx, T, g, time) {
  ctx.fillStyle = C.bg;
  ctx.fillRect(0, 0, W * T, H * T);
  // faint floor grid
  ctx.strokeStyle = "rgba(255,255,255,0.035)";
  ctx.lineWidth = 1;
  for (let x = 0; x <= W; x++) { ctx.beginPath(); ctx.moveTo(x * T, 0); ctx.lineTo(x * T, H * T); ctx.stroke(); }
  for (let y = 0; y <= H; y++) { ctx.beginPath(); ctx.moveTo(0, y * T); ctx.lineTo(W * T, y * T); ctx.stroke(); }

  // walls: flat teal blocks, merged with neighbours
  const pad = T * 0.14;
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (MAP[y][x] !== "#") continue;
      const l = x > 0 && MAP[y][x - 1] === "#";
      const r = x < W - 1 && MAP[y][x + 1] === "#";
      const u = y > 0 && MAP[y - 1][x] === "#";
      const d = y < H - 1 && MAP[y + 1][x] === "#";
      const x0 = x * T + (l ? 0 : pad), x1 = (x + 1) * T - (r ? 0 : pad);
      const y0 = y * T + (u ? 0 : pad), y1 = (y + 1) * T - (d ? 0 : pad);
      ctx.fillStyle = C.wall;
      ctx.fillRect(x0, y0, x1 - x0, y1 - y0);
    }
  }
  // a crisp aqua edge on the open side of each wall
  ctx.fillStyle = C.wallEdge;
  const e = Math.max(1.5, T * 0.07);
  for (let y = 0; y < H; y++) {
    for (let x = 0; x < W; x++) {
      if (MAP[y][x] !== "#") continue;
      if (y < H - 1 && MAP[y + 1][x] !== "#") ctx.fillRect(x * T + pad, (y + 1) * T - pad - e, T - 2 * pad, e);
    }
  }
  // gate
  ctx.fillStyle = C.cell;
  ctx.fillRect(GATE.x * T + 2, GATE.y * T + T * 0.45, T - 4, T * 0.12);

  // bolts: little hex nuts
  ctx.fillStyle = C.bolt;
  for (const k of g.bolts) {
    const [x, y] = k.split(",").map(Number);
    const cx = (x + 0.5) * T, cy = (y + 0.5) * T, r = T * 0.12;
    ctx.beginPath();
    for (let i = 0; i < 6; i++) {
      const a = (Math.PI / 3) * i;
      ctx[i ? "lineTo" : "moveTo"](cx + r * Math.cos(a), cy + r * Math.sin(a));
    }
    ctx.fill();
  }
  // power cells: pulsing batteries
  const pulse = 0.85 + Math.sin(time * 8) * 0.15;
  for (const k of g.cells) {
    const [x, y] = k.split(",").map(Number);
    const w = T * 0.42 * pulse, h = T * 0.62 * pulse;
    const cx = (x + 0.5) * T, cy = (y + 0.5) * T;
    ctx.fillStyle = C.cell;
    rr(ctx, cx - w / 2, cy - h / 2 + T * 0.06, w, h, T * 0.08);
    ctx.fill();
    ctx.fillRect(cx - w * 0.22, cy - h / 2 - T * 0.02, w * 0.44, T * 0.1);
    ctx.fillStyle = C.cream;
    ctx.fillRect(cx - w * 0.28, cy - T * 0.02, w * 0.56, T * 0.08);
    ctx.fillRect(cx - T * 0.04, cy - w * 0.26, T * 0.08, w * 0.52);
  }
}

function drawAgv(ctx, T, a, time, dying, deathT) {
  const cx = (a.x + 0.5) * T, cy = (a.y + 0.5) * T;
  const s = T * 0.78 * (dying ? Math.max(0, deathT / 1.6) : 1);
  if (s <= 0) return;
  ctx.save();
  ctx.translate(cx, cy);
  if (dying) ctx.rotate((1.6 - deathT) * 8);
  const [fx, fy] = a.face;
  const ang = Math.atan2(fy, fx);
  ctx.rotate(ang);
  // wheels
  ctx.fillStyle = C.navy;
  const wob = Math.sin(time * 30) * (a.dir[0] || a.dir[1] ? T * 0.03 : 0);
  rr(ctx, -s * 0.42 + wob, -s * 0.58, s * 0.34, s * 0.16, s * 0.06); ctx.fill();
  rr(ctx, s * 0.08 - wob, -s * 0.58, s * 0.34, s * 0.16, s * 0.06); ctx.fill();
  rr(ctx, -s * 0.42 + wob, s * 0.42, s * 0.34, s * 0.16, s * 0.06); ctx.fill();
  rr(ctx, s * 0.08 - wob, s * 0.42, s * 0.34, s * 0.16, s * 0.06); ctx.fill();
  // body
  ctx.fillStyle = C.agv;
  rr(ctx, -s / 2, -s / 2, s, s, s * 0.2);
  ctx.fill();
  // stripe
  ctx.fillStyle = "#e9a92b";
  ctx.fillRect(-s * 0.5, s * 0.18, s, s * 0.1);
  // visor on the front edge
  ctx.fillStyle = C.navy;
  rr(ctx, s * 0.12, -s * 0.3, s * 0.26, s * 0.6, s * 0.1);
  ctx.fill();
  ctx.fillStyle = "#38e1d8";
  const blink = Math.sin(time * 3) > 0.96 ? 0.2 : 1;
  ctx.fillRect(s * 0.2, -s * 0.2, s * 0.1, s * 0.12 * blink);
  ctx.fillRect(s * 0.2, s * 0.08, s * 0.1, s * 0.12 * blink);
  // beacon
  ctx.fillStyle = Math.sin(time * 10) > 0 ? C.cell : "#ffb08f";
  ctx.beginPath(); ctx.arc(-s * 0.2, 0, s * 0.1, 0, Math.PI * 2); ctx.fill();
  ctx.restore();
}

function drawDrone(ctx, T, d, g, time) {
  const bob = d.state === "bay" ? Math.sin(d.bob || 0) * 0.15 : 0;
  const cx = (d.x + 0.5) * T, cy = (d.y + 0.5 + bob) * T;
  const r = T * 0.36;
  const eatenOnly = d.state === "eaten";
  const fright = d.state === "fright";
  const ending = fright && g.frightT < 2 && Math.floor(time * 6) % 2 === 0;
  if (!eatenOnly) {
    // rotors
    const spin = time * 40;
    ctx.fillStyle = fright ? (ending ? C.cream : "#5d7bd1") : "rgba(255,255,255,0.75)";
    for (const [ox, oy] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) {
      ctx.save();
      ctx.translate(cx + ox * r * 0.95, cy + oy * r * 0.95);
      ctx.rotate(spin * (ox * oy));
      ctx.fillRect(-r * 0.5, -r * 0.08, r, r * 0.16);
      ctx.restore();
    }
    ctx.strokeStyle = fright ? C.fright : d.color;
    ctx.lineWidth = r * 0.22;
    ctx.beginPath();
    ctx.moveTo(cx - r * 0.95, cy - r * 0.95); ctx.lineTo(cx + r * 0.95, cy + r * 0.95);
    ctx.moveTo(cx + r * 0.95, cy - r * 0.95); ctx.lineTo(cx - r * 0.95, cy + r * 0.95);
    ctx.stroke();
    ctx.fillStyle = fright ? (ending ? C.cream : C.fright) : d.color;
    ctx.beginPath(); ctx.arc(cx, cy, r * 0.78, 0, Math.PI * 2); ctx.fill();
  }
  // eyes (a camera pair) look where it's going
  const lx = d.dir[0] * r * 0.18, ly = d.dir[1] * r * 0.18;
  if (fright) {
    ctx.fillStyle = ending ? C.fright : C.cream;
    ctx.fillRect(cx - r * 0.38, cy - r * 0.12, r * 0.24, r * 0.12);
    ctx.fillRect(cx + r * 0.14, cy - r * 0.12, r * 0.24, r * 0.12);
    ctx.fillRect(cx - r * 0.3, cy + r * 0.28, r * 0.6, r * 0.1);
  } else {
    for (const sx of [-1, 1]) {
      ctx.fillStyle = C.cream;
      ctx.beginPath(); ctx.arc(cx + sx * r * 0.3, cy - r * 0.08, r * 0.24, 0, Math.PI * 2); ctx.fill();
      ctx.fillStyle = C.navy;
      ctx.beginPath(); ctx.arc(cx + sx * r * 0.3 + lx, cy - r * 0.08 + ly, r * 0.12, 0, Math.PI * 2); ctx.fill();
    }
  }
}

function draw(ctx, T, g, time) {
  drawBoard(ctx, T, g, time);
  g.drones.forEach((d) => {
    if (g.phase === "dying" && g.deathT < 1.3) return;
    drawDrone(ctx, T, d, g, time);
  });
  if (g.phase !== "over") drawAgv(ctx, T, g.agv, time, g.phase === "dying", g.deathT);
  ctx.font = `700 ${T * 0.6}px ${FONT}`;
  ctx.textAlign = "center";
  for (const p of g.popups) {
    ctx.fillStyle = C.bolt;
    ctx.globalAlpha = Math.min(1, p.t * 2);
    ctx.fillText(p.text, (p.x + 0.5) * T, (p.y + 0.3 - (1 - p.t) * 0.8) * T);
    ctx.globalAlpha = 1;
  }
  if (g.phase === "ready") {
    ctx.fillStyle = C.bolt;
    ctx.font = `700 ${T * 0.9}px ${FONT}`;
    ctx.fillText(g.level > 1 ? `SHIFT ${g.level}` : "READY!", (W / 2) * T, 11.85 * T);
  }
}

// ---------- the component ----------
export default function BoltRushApp() {
  const canvasRef = useRef(null);
  const boxRef = useRef(null);
  const gameRef = useRef(null);
  const soundRef = useRef(true);
  const [hud, setHud] = useState({ score: 0, lives: 3, level: 1, phase: "title", best: 0 });
  const [sound, setSound] = useState(true);
  const [paused, setPaused] = useState(false);
  const pausedRef = useRef(false);

  const sfx = useCallback((...args) => { if (soundRef.current) beep(...args); }, []);

  const start = useCallback(() => {
    gameRef.current = newGame();
    pausedRef.current = false;
    setPaused(false);
    sfx(392, 0.1, "square", 0.05);
    setTimeout(() => sfx(523, 0.1, "square", 0.05), 120);
    setTimeout(() => sfx(659, 0.18, "square", 0.05), 240);
  }, [sfx]);

  const steer = useCallback((name) => {
    const g = gameRef.current;
    if (!g || g.phase === "over") { start(); return; }
    const d = DIRS[name];
    if (d) g.agv.next = d;
  }, [start]);

  const togglePause = useCallback(() => {
    if (!gameRef.current || gameRef.current.phase === "over") return;
    pausedRef.current = !pausedRef.current;
    setPaused(pausedRef.current);
  }, []);

  // keyboard
  useEffect(() => {
    const map = { ArrowUp: "up", ArrowDown: "down", ArrowLeft: "left", ArrowRight: "right", w: "up", s: "down", a: "left", d: "right", W: "up", S: "down", A: "left", D: "right" };
    const onKey = (e) => {
      if (map[e.key]) { e.preventDefault(); steer(map[e.key]); }
      else if (e.key === " " || e.key === "Enter") {
        e.preventDefault();
        if (!gameRef.current || gameRef.current.phase === "over") start(); else togglePause();
      } else if (e.key === "p" || e.key === "P" || e.key === "Escape") togglePause();
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [steer, start, togglePause]);

  // swipe
  useEffect(() => {
    const el = canvasRef.current;
    let sx = 0, sy = 0;
    const down = (e) => { const t = e.touches[0]; sx = t.clientX; sy = t.clientY; };
    const move = (e) => {
      const t = e.touches[0];
      const dx = t.clientX - sx, dy = t.clientY - sy;
      if (Math.hypot(dx, dy) < 18) return;
      steer(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "right" : "left") : dy > 0 ? "down" : "up");
      sx = t.clientX; sy = t.clientY;
      e.preventDefault();
    };
    el.addEventListener("touchstart", down, { passive: true });
    el.addEventListener("touchmove", move, { passive: false });
    return () => { el.removeEventListener("touchstart", down); el.removeEventListener("touchmove", move); };
  }, [steer]);

  // best score
  useEffect(() => {
    const b = Number(localStorage.getItem("boltrush-best") || 0);
    setHud((h) => ({ ...h, best: b }));
  }, []);

  // main loop
  useEffect(() => {
    const canvas = canvasRef.current;
    const ctx = canvas.getContext("2d");
    let raf = 0, last = performance.now(), T = 24, lastHud = "";
    const fam = getComputedStyle(document.documentElement).getPropertyValue("--font-barlow").trim();
    if (fam) FONT = `${fam}, sans-serif`;
    const idle = newGame();
    idle.phase = "title";

    const resize = () => {
      const box = boxRef.current.getBoundingClientRect();
      const maxH = window.innerHeight - 210;
      T = Math.max(12, Math.floor(Math.min(box.width / W, maxH / H)));
      const dpr = window.devicePixelRatio || 1;
      canvas.width = W * T * dpr;
      canvas.height = H * T * dpr;
      canvas.style.width = `${W * T}px`;
      canvas.style.height = `${H * T}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resize();
    window.addEventListener("resize", resize);

    const loop = (now) => {
      const dt = Math.min(0.05, (now - last) / 1000);
      last = now;
      const g = gameRef.current;
      const time = now / 1000;
      if (g && !pausedRef.current) tick(g, dt, sfx);
      draw(ctx, T, g || idle, time);
      const view = g || idle;
      const key = `${view.score}|${view.lives}|${view.level}|${view.phase}`;
      if (key !== lastHud) {
        lastHud = key;
        setHud((h) => {
          let best = h.best;
          if (view.score > best) { best = view.score; try { localStorage.setItem("boltrush-best", String(best)); } catch {} }
          return { score: view.score, lives: view.lives, level: view.level, phase: view.phase, best };
        });
      }
      raf = requestAnimationFrame(loop);
    };
    raf = requestAnimationFrame(loop);
    return () => { cancelAnimationFrame(raf); window.removeEventListener("resize", resize); };
  }, [sfx]);

  const overlay = hud.phase === "title" || hud.phase === "over" || paused;

  return (
    <div className="min-h-screen bg-[#a9cbdc] text-[#0f2a36]">
      <header className="flex items-center justify-between bg-[#145561] px-4 py-3 text-[#fdf3dc] sm:px-6">
        <Link href="/" className="rounded-full bg-[#fdf3dc] px-4 py-1.5 text-sm font-bold text-[#145561] hover:bg-white">
          ← MikeTheMerchant
        </Link>
        <h1 className="display text-3xl text-[#f6c453]">Bolt Rush</h1>
        <button
          type="button"
          onClick={() => { soundRef.current = !soundRef.current; setSound(soundRef.current); }}
          className="rounded-full bg-[#0f2a36] px-4 py-1.5 text-sm font-bold"
          aria-pressed={sound}
        >
          Sound {sound ? "on" : "off"}
        </button>
      </header>

      <main className="mx-auto flex max-w-3xl flex-col items-center px-3 pt-4 pb-8">
        <div className="mb-3 flex w-full max-w-[560px] items-center justify-between gap-2 text-sm font-bold">
          <span className="rounded-full bg-[#f6c453] px-4 py-1.5">Score {hud.score}</span>
          <span className="rounded-full bg-[#fdf3dc] px-4 py-1.5">Best {hud.best}</span>
          <span className="rounded-full bg-[#38e1d8] px-4 py-1.5">Shift {hud.level}</span>
          <span className="rounded-full bg-[#f2603f] px-4 py-1.5 text-[#fdf3dc]" aria-label={`${hud.lives} lives`}>
            {"■ ".repeat(Math.max(0, hud.lives)).trim() || "—"}
          </span>
        </div>

        <div ref={boxRef} className="relative flex w-full justify-center">
          <canvas ref={canvasRef} className="touch-none rounded-2xl" aria-label="Bolt Rush game board" />
          {overlay && (
            <div className="absolute inset-0 flex items-center justify-center p-4">
              <div className="max-w-sm rounded-3xl bg-[#fdf3dc] p-7 text-center shadow-[0_10px_0_#0f2a36]">
                {paused ? (
                  <>
                    <p className="display text-5xl text-[#145561]">Paused</p>
                    <button type="button" onClick={togglePause} className="mt-5 rounded-full bg-[#38e1d8] px-7 py-3 font-bold">Resume</button>
                  </>
                ) : (
                  <>
                    <p className="display text-5xl text-[#145561]">{hud.phase === "over" ? "Shift over" : "Bolt Rush"}</p>
                    {hud.phase === "over" ? (
                      <p className="mt-3 text-lg font-semibold">You scored {hud.score}.</p>
                    ) : (
                      <p className="mt-3 leading-relaxed">
                        Drive the AGV and collect every <b className="text-[#c98a10]">bolt</b>. Four rogue drones are loose on the floor. Grab a{" "}
                        <b className="text-[#f2603f]">power cell</b> to trip their kill switch, then send them back to the bay.
                      </p>
                    )}
                    <button type="button" onClick={start} className="mt-5 rounded-full bg-[#f2603f] px-8 py-3 text-lg font-bold text-[#fdf3dc] hover:brightness-110">
                      {hud.phase === "over" ? "Play again" : "Start shift"}
                    </button>
                    <p className="mt-4 text-xs text-[#145561]">Arrow keys or WASD · swipe on a phone · P to pause</p>
                  </>
                )}
              </div>
            </div>
          )}
        </div>

        {/* touch d-pad */}
        <div className="mt-5 grid grid-cols-3 gap-2 md:hidden" aria-label="Direction pad">
          <span />
          <PadButton label="Up" onPress={() => steer("up")}>▲</PadButton>
          <span />
          <PadButton label="Left" onPress={() => steer("left")}>◀</PadButton>
          <button type="button" onClick={togglePause} className="h-16 w-16 rounded-full bg-[#0f2a36] text-sm font-bold text-[#fdf3dc]">II</button>
          <PadButton label="Right" onPress={() => steer("right")}>▶</PadButton>
          <span />
          <PadButton label="Down" onPress={() => steer("down")}>▼</PadButton>
          <span />
        </div>
      </main>
    </div>
  );
}

function PadButton({ label, onPress, children }) {
  return (
    <button
      type="button"
      aria-label={label}
      onPointerDown={(e) => { e.preventDefault(); onPress(); }}
      className="h-16 w-16 rounded-2xl bg-[#f6c453] text-2xl text-[#0f2a36] shadow-[0_5px_0_#c98a10] active:translate-y-1 active:shadow-none"
    >
      {children}
    </button>
  );
}
