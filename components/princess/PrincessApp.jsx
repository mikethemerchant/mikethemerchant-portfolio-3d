"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { ANIMALS, COLORS, STICKERS, makeQuestion } from "@/lib/princess/questions";

// Pony Princess: a gentle game for little ones. Tap where to go and the pony trots
// there. Quests alternate: drive to an animal, or drive to a sparkly star and answer a
// picture question. Nothing can be lost; every right answer earns a sticker.

const WW = 1800, WH = 1200;
const PONY_COLORS = { pink: ["#f9a8d4", "#a855f7"], purple: ["#c4b5fd", "#ec4899"], white: ["#f8fafc", "#f472b6"], blue: ["#93c5fd", "#facc15"], yellow: ["#fde68a", "#f472b6"] };
const DRESS_COLORS = ["pink", "purple", "blue", "yellow", "green"];

// ---------- speech & sound ----------
let voice = null;
function speak(text) {
  try {
    const s = window.speechSynthesis;
    if (!s) return;
    if (!voice) {
      const vs = s.getVoices().filter((v) => v.lang?.startsWith("en"));
      voice = vs.find((v) => /samantha|zira|female|aria|jenny|google us english/i.test(v.name)) || vs[0] || null;
    }
    s.cancel();
    const u = new SpeechSynthesisUtterance(text);
    if (voice) u.voice = voice;
    u.rate = 0.9;
    u.pitch = 1.2;
    s.speak(u);
  } catch {}
}
let actx = null;
function chime(notes = [784, 988, 1175], step = 0.09, type = "sine") {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    notes.forEach((f, i) => {
      const t0 = actx.currentTime + i * step;
      const o = actx.createOscillator(), g = actx.createGain();
      o.type = type; o.frequency.value = f;
      g.gain.setValueAtTime(0.08, t0); g.gain.exponentialRampToValueAtTime(0.0001, t0 + 0.35);
      o.connect(g).connect(actx.destination); o.start(t0); o.stop(t0 + 0.4);
    });
  } catch {}
}

// ---------- the meadow ----------
function seeded(seed) {
  let a = seed;
  return () => { a = (a * 1664525 + 1013904223) >>> 0; return a / 4294967296; };
}
const CASTLE = { x: 900, y: 230 }, BARN = { x: 330, y: 560 }, POND = { x: 1380, y: 760, rx: 210, ry: 110 }, RAINBOW = { x: 1520, y: 300 };
function buildWorld() {
  const r = seeded(7);
  const clear = (x, y) =>
    Math.hypot(x - CASTLE.x, y - CASTLE.y) > 230 && Math.hypot(x - BARN.x, y - BARN.y) > 170 &&
    ((x - POND.x) / (POND.rx + 70)) ** 2 + ((y - POND.y) / (POND.ry + 70)) ** 2 > 1 && Math.hypot(x - 900, y - 700) > 150;
  const trees = [];
  while (trees.length < 34) {
    const x = 40 + r() * (WW - 80), y = 60 + r() * (WH - 100);
    if (clear(x, y) && trees.every((t) => Math.hypot(t.x - x, t.y - y) > 90)) trees.push({ x, y, s: 0.8 + r() * 0.5 });
  }
  const flowers = Array.from({ length: 160 }, () => ({ x: r() * WW, y: r() * WH, c: ["#f472b6", "#facc15", "#ffffff", "#a78bfa", "#fb7185"][Math.floor(r() * 5)] }));
  const homes = [
    ["cow", 560, 820], ["cow", 640, 900], ["sheep", 260, 840], ["sheep", 330, 900], ["pig", 470, 640], ["chicken", 210, 650],
    ["chicken", 260, 690], ["horse", 700, 520], ["duck", 1250, 690], ["duck", 1460, 820], ["frog", 1560, 720], ["fish", 1380, 770],
    ["bunny", 1150, 420], ["bunny", 1240, 1020], ["cat", 1000, 960], ["dog", 820, 1050], ["butterfly", 1600, 1000], ["bee", 1050, 600], ["bird", 1700, 520],
  ];
  const animals = homes.map(([k, x, y], i) => ({ k, hx: x, hy: y, x, y, tx: x, ty: y, wait: i * 20, hop: 0, dir: 1 }));
  return { trees, flowers, animals };
}

// ---------- drawing helpers ----------
function drawPony(ctx, x, y, dir, t, moving, pony, dress, crown) {
  const [body, mane] = PONY_COLORS[pony];
  ctx.save();
  ctx.translate(x, y);
  ctx.fillStyle = "rgba(0,0,0,0.15)";
  ctx.beginPath(); ctx.ellipse(0, 2, 34, 8, 0, 0, Math.PI * 2); ctx.fill();
  ctx.scale(dir * 1.25, 1.25);
  const bob = moving ? Math.abs(Math.sin(t / 5)) * 2 : 0;
  ctx.translate(0, -bob);
  // legs
  ctx.fillStyle = body;
  ctx.strokeStyle = "rgba(0,0,0,0.12)";
  [-16, -7, 9, 18].forEach((lx, i) => {
    const sw = moving ? Math.sin(t / 5 + (i % 2) * Math.PI) * 4 : 0;
    ctx.save(); ctx.translate(lx, -18); ctx.rotate(sw * 0.06);
    ctx.fillRect(-3, 0, 6, 17 + bob); ctx.fillStyle = "#7c5c4a"; ctx.fillRect(-3, 14 + bob, 6, 4); ctx.fillStyle = body;
    ctx.restore();
  });
  // tail
  ctx.strokeStyle = mane; ctx.lineWidth = 5; ctx.lineCap = "round";
  for (let i = 0; i < 3; i++) {
    ctx.beginPath(); ctx.moveTo(-24, -32);
    ctx.quadraticCurveTo(-40, -30 + i * 6, -36 - Math.sin(t / 8 + i) * 3, -10 + i * 4); ctx.stroke();
  }
  // body, neck, head
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.ellipse(0, -28, 27, 14, 0, 0, Math.PI * 2); ctx.fill();
  ctx.beginPath(); ctx.moveTo(12, -38); ctx.lineTo(24, -62); ctx.lineTo(34, -56); ctx.lineTo(24, -26); ctx.closePath(); ctx.fill();
  ctx.beginPath(); ctx.ellipse(33, -62, 13, 9, 0.35, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fbcfe8";
  ctx.beginPath(); ctx.ellipse(42, -56, 6, 5, 0.3, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = body;
  ctx.beginPath(); ctx.moveTo(26, -68); ctx.lineTo(28, -80); ctx.lineTo(33, -69); ctx.fill();
  // eye
  ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(35, -64, 2.6, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(36, -65, 0.9, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 1; ctx.beginPath(); ctx.moveTo(33, -67); ctx.lineTo(31, -69); ctx.stroke();
  // mane
  ctx.fillStyle = mane;
  for (let i = 0; i < 5; i++) { ctx.beginPath(); ctx.arc(22 - i * 2.5 + 4, -70 + i * 8, 5, 0, Math.PI * 2); ctx.fill(); }
  // princess
  const dc = COLORS[dress];
  ctx.fillStyle = dc;
  ctx.beginPath(); ctx.moveTo(-6, -64); ctx.lineTo(6, -64); ctx.lineTo(16, -34); ctx.lineTo(-16, -34); ctx.closePath(); ctx.fill();
  ctx.fillStyle = "rgba(255,255,255,0.5)"; ctx.fillRect(-14, -38, 28, 3);
  ctx.fillStyle = "#f5d0b5";
  ctx.beginPath(); ctx.arc(0, -73, 8, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#f5d0b5"; ctx.lineWidth = 3; ctx.beginPath(); ctx.moveTo(4, -58); ctx.lineTo(16, -50); ctx.stroke(); // arm to reins
  ctx.fillStyle = "#a16207"; // hair
  ctx.beginPath(); ctx.arc(-1, -75, 8.5, Math.PI * 0.95, Math.PI * 2.05); ctx.fill();
  ctx.fillRect(-9, -76, 4, 16);
  ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(3, -73, 1.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#e11d48"; ctx.lineWidth = 1; ctx.beginPath(); ctx.arc(3, -70, 2, 0.2, Math.PI - 0.2); ctx.stroke();
  // crown
  ctx.fillStyle = crown ? "#fde047" : "#facc15";
  ctx.beginPath(); ctx.moveTo(-6, -81); ctx.lineTo(-6, -88); ctx.lineTo(-3, -84); ctx.lineTo(0, -90); ctx.lineTo(3, -84); ctx.lineTo(6, -88); ctx.lineTo(6, -81); ctx.closePath(); ctx.fill();
  if (crown) { ctx.fillStyle = "#ec4899"; ctx.beginPath(); ctx.arc(0, -84, 1.6, 0, Math.PI * 2); ctx.fill(); }
  ctx.restore();
}

function drawTree(ctx, t) {
  ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.ellipse(t.x, t.y, 26 * t.s, 8 * t.s, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#92400e"; ctx.fillRect(t.x - 5 * t.s, t.y - 26 * t.s, 10 * t.s, 26 * t.s);
  ctx.fillStyle = "#16a34a";
  for (const [dx, dy, r] of [[0, -50, 26], [-18, -36, 18], [18, -36, 18]]) { ctx.beginPath(); ctx.arc(t.x + dx * t.s, t.y + dy * t.s, r * t.s, 0, Math.PI * 2); ctx.fill(); }
  ctx.fillStyle = "#22c55e"; ctx.beginPath(); ctx.arc(t.x - 6 * t.s, t.y - 56 * t.s, 10 * t.s, 0, Math.PI * 2); ctx.fill();
}

function drawCastle(ctx, f) {
  const { x, y } = CASTLE;
  ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.ellipse(x, y + 4, 170, 24, 0, 0, Math.PI * 2); ctx.fill();
  const wall = "#fbcfe8", roof = "#a855f7";
  ctx.fillStyle = wall; ctx.fillRect(x - 110, y - 120, 220, 120);
  for (let i = 0; i < 6; i++) ctx.fillRect(x - 110 + i * 40, y - 136, 22, 18);
  for (const tx of [-130, 130, 0]) {
    const h = tx === 0 ? 210 : 170, w = tx === 0 ? 56 : 46;
    ctx.fillStyle = wall; ctx.fillRect(x + tx - w / 2, y - h, w, h);
    ctx.fillStyle = roof; ctx.beginPath(); ctx.moveTo(x + tx - w / 2 - 8, y - h); ctx.lineTo(x + tx, y - h - 60); ctx.lineTo(x + tx + w / 2 + 8, y - h); ctx.fill();
    ctx.strokeStyle = "#7c3aed"; ctx.lineWidth = 2; ctx.beginPath(); ctx.moveTo(x + tx, y - h - 60); ctx.lineTo(x + tx, y - h - 84); ctx.stroke();
    ctx.fillStyle = ["#f472b6", "#facc15", "#60a5fa"][(tx / 130 + 1) | 0];
    ctx.beginPath(); ctx.moveTo(x + tx, y - h - 84); ctx.lineTo(x + tx + 18 + Math.sin(f / 10) * 3, y - h - 78); ctx.lineTo(x + tx, y - h - 72); ctx.fill();
    ctx.fillStyle = "#7dd3fc"; ctx.beginPath(); ctx.arc(x + tx, y - h + 40, 8, Math.PI, 0); ctx.fillRect(x + tx - 8, y - h + 40, 16, 14); ctx.fill();
  }
  ctx.fillStyle = "#9d174d"; ctx.beginPath(); ctx.arc(x, y - 36, 24, Math.PI, 0); ctx.fillRect(x - 24, y - 36, 48, 36); ctx.fill();
  ctx.fillStyle = "#fde047"; ctx.beginPath(); ctx.arc(x + 12, y - 18, 3, 0, Math.PI * 2); ctx.fill();
  for (let i = 0; i < 6; i++) { ctx.fillStyle = ["#f472b6", "#facc15", "#a78bfa"][i % 3]; ctx.beginPath(); ctx.arc(x - 100 + i * 40, y - 70, 6, 0, Math.PI * 2); ctx.fill(); }
}

function drawBarn(ctx) {
  const { x, y } = BARN;
  ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.ellipse(x, y + 4, 110, 18, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#dc2626"; ctx.fillRect(x - 85, y - 100, 170, 100);
  ctx.fillStyle = "#7f1d1d"; ctx.beginPath(); ctx.moveTo(x - 100, y - 96); ctx.lineTo(x, y - 160); ctx.lineTo(x + 100, y - 96); ctx.fill();
  ctx.fillStyle = "#fff"; ctx.fillRect(x - 30, y - 70, 60, 70);
  ctx.fillStyle = "#dc2626"; ctx.fillRect(x - 26, y - 66, 52, 62);
  ctx.strokeStyle = "#fff"; ctx.lineWidth = 5;
  ctx.beginPath(); ctx.moveTo(x - 26, y - 66); ctx.lineTo(x + 26, y - 4); ctx.moveTo(x + 26, y - 66); ctx.lineTo(x - 26, y - 4); ctx.stroke();
  ctx.fillStyle = "#fff"; ctx.beginPath(); ctx.arc(x, y - 118, 12, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#facc15"; ctx.fillRect(x - 70, y - 30, 26, 26); ctx.fillRect(x + 44, y - 30, 26, 26); // hay bales
}

function drawPond(ctx, f) {
  const { x, y, rx, ry } = POND;
  ctx.fillStyle = "#93c5fd"; ctx.beginPath(); ctx.ellipse(x, y, rx + 10, ry + 10, 0, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#60a5fa"; ctx.beginPath(); ctx.ellipse(x, y, rx, ry, 0, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "rgba(255,255,255,0.6)"; ctx.lineWidth = 2;
  for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.ellipse(x - 80 + i * 55, y - 20 + (i % 2) * 40, 18 + Math.sin(f / 20 + i) * 4, 4, 0, 0, Math.PI * 2); ctx.stroke(); }
  ctx.fillStyle = "#22c55e";
  for (const [dx, dy] of [[-120, 30], [110, -30], [60, 50]]) { ctx.beginPath(); ctx.arc(x + dx, y + dy, 13, 0.3, Math.PI * 2 - 0.3); ctx.lineTo(x + dx, y + dy); ctx.fill(); }
  ctx.fillStyle = "#f9a8d4"; ctx.beginPath(); ctx.arc(x + 110, y - 32, 5, 0, Math.PI * 2); ctx.fill();
}

function drawRainbow(ctx) {
  const { x, y } = RAINBOW;
  ["#ef4444", "#fb923c", "#facc15", "#22c55e", "#3b82f6", "#a855f7"].forEach((c, i) => {
    ctx.strokeStyle = c; ctx.lineWidth = 12; ctx.beginPath(); ctx.arc(x, y, 150 - i * 12, Math.PI, 0); ctx.stroke();
  });
  ctx.fillStyle = "#fff";
  for (const dx of [-150, 150]) for (const [ox, oy, r] of [[0, 0, 22], [-20, 6, 16], [20, 6, 16]]) { ctx.beginPath(); ctx.arc(x + dx + ox, y + oy, r, 0, Math.PI * 2); ctx.fill(); }
}

function drawStar(ctx, x, y, f) {
  const s = 1 + Math.sin(f / 8) * 0.12;
  ctx.save(); ctx.translate(x, y - 30 - Math.sin(f / 12) * 6); ctx.scale(s, s); ctx.rotate(Math.sin(f / 30) * 0.2);
  ctx.fillStyle = "rgba(253,224,71,0.35)"; ctx.beginPath(); ctx.arc(0, 0, 38, 0, Math.PI * 2); ctx.fill();
  ctx.fillStyle = "#fde047"; ctx.strokeStyle = "#f59e0b"; ctx.lineWidth = 3;
  ctx.beginPath();
  for (let i = 0; i < 10; i++) { const r = i % 2 ? 11 : 26, a = (i / 10) * Math.PI * 2 - Math.PI / 2; ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r); }
  ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.fillStyle = "#1f2937"; ctx.beginPath(); ctx.arc(-6, -2, 2.2, 0, Math.PI * 2); ctx.arc(6, -2, 2.2, 0, Math.PI * 2); ctx.fill();
  ctx.strokeStyle = "#1f2937"; ctx.lineWidth = 1.6; ctx.beginPath(); ctx.arc(0, 3, 4, 0.2, Math.PI - 0.2); ctx.stroke();
  ctx.restore();
}

// ---------- component ----------
export default function PrincessApp() {
  const canvasRef = useRef(null);
  const g = useRef(null); // mutable game state
  const [screen, setScreen] = useState("start");
  const [pony, setPony] = useState("pink");
  const [dress, setDress] = useState("purple");
  const [quest, setQuest] = useState(null); // {type:'find', animal} | {type:'star'}
  const [question, setQuestion] = useState(null); // {q, wrong:[], done}
  const [stickers, setStickers] = useState([]);
  const [cheer, setCheer] = useState(null);

  const questText = (q) => (q?.type === "find" ? `Can you drive to the ${ANIMALS[q.animal].name}?` : "Drive to the sparkly star!");

  const nextQuest = useCallback(() => {
    const G = g.current;
    const lastType = G.quest?.type;
    let q;
    if (lastType !== "star" && Math.random() < 0.65) {
      // a star 350–700px away, somewhere open
      let x, y, tries = 0;
      do {
        const a = Math.random() * Math.PI * 2, d = 350 + Math.random() * 350;
        x = G.px + Math.cos(a) * d; y = G.py + Math.sin(a) * d; tries++;
      } while ((x < 80 || x > WW - 80 || y < 140 || y > WH - 60 || ((x - POND.x) / (POND.rx + 40)) ** 2 + ((y - POND.y) / (POND.ry + 40)) ** 2 < 1 || Math.hypot(x - CASTLE.x, y - CASTLE.y) < 200) && tries < 60);
      q = { type: "star", x, y };
    } else {
      const land = G.world.animals.filter((a) => a.k !== "fish" && Math.hypot(a.x - G.px, a.y - G.py) > 250);
      const a = land[Math.floor(Math.random() * land.length)];
      q = { type: "find", animal: a.k, target: a };
    }
    G.quest = q;
    setQuest(q);
    setTimeout(() => speak(questText(q)), 300);
  }, []);

  const reward = useCallback((text) => {
    const G = g.current;
    const s = STICKERS[Math.floor(Math.random() * STICKERS.length)];
    G.confetti(G.px, G.py - 60, 60);
    chime([784, 988, 1175, 1568]);
    setStickers((list) => {
      const next = [...list, s];
      if (next.length % 5 === 0) {
        G.crown = true;
        setTimeout(() => { speak(`Wow! ${next.length} stickers! You are a super princess!`); G.fireworks = 180; chime([523, 659, 784, 1047, 1319], 0.12, "triangle"); }, 2200);
      }
      return next;
    });
    setCheer({ text, sticker: s });
    setTimeout(() => setCheer(null), 2000);
    setTimeout(nextQuest, 2300);
  }, [nextQuest]);

  // engine
  useEffect(() => {
    const cv = canvasRef.current;
    const ctx = cv.getContext("2d");
    const G = {
      world: buildWorld(), px: 900, py: 520, tx: null, ty: null, dir: 1, f: 0, moving: false, keys: {},
      cam: { x: 0, y: 0 }, parts: [], trail: [], quest: null, busy: false, crown: false, fireworks: 0, w: 0, h: 0, zoom: 1, pony: "pink", dress: "purple", playing: false,
    };
    G.confetti = (x, y, n = 40) => {
      for (let i = 0; i < n; i++) {
        const a = Math.random() * Math.PI * 2, v = 2 + Math.random() * 5;
        G.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 4, t: 80 + Math.random() * 40, c: ["#f472b6", "#facc15", "#a78bfa", "#60a5fa", "#34d399", "#fb7185"][i % 6], s: 4 + Math.random() * 5 });
      }
    };
    g.current = G;
    window.__pony = G; // handy for testing from the console

    const resize = () => {
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      G.w = window.innerWidth; G.h = window.innerHeight;
      cv.width = G.w * dpr; cv.height = G.h * dpr;
      cv.style.width = `${G.w}px`; cv.style.height = `${G.h}px`;
      G.dpr = dpr;
      G.zoom = Math.min(1.2, Math.max(0.6, Math.min(G.w / 900, G.h / 650)));
    };
    resize();
    window.addEventListener("resize", resize);

    const toWorld = (e) => {
      const r = cv.getBoundingClientRect();
      return { x: (e.clientX - r.left) / G.zoom + G.cam.x, y: (e.clientY - r.top) / G.zoom + G.cam.y };
    };
    let down = false;
    const pd = (e) => { if (!G.playing || G.busy) return; down = true; const p = toWorld(e); G.tx = p.x; G.ty = p.y; G.tapAt = { ...p, t: 30 }; };
    const pm = (e) => { if (!down || G.busy) return; const p = toWorld(e); G.tx = p.x; G.ty = p.y; };
    const pu = () => { down = false; };
    cv.addEventListener("pointerdown", pd);
    cv.addEventListener("pointermove", pm);
    window.addEventListener("pointerup", pu);
    const KEYS = { ArrowLeft: "l", ArrowRight: "r", ArrowUp: "u", ArrowDown: "d", KeyA: "l", KeyD: "r", KeyW: "u", KeyS: "d" };
    const kd = (e) => { const k = KEYS[e.code]; if (k && G.playing) { G.keys[k] = true; G.tx = null; e.preventDefault(); } };
    const ku = (e) => { const k = KEYS[e.code]; if (k) G.keys[k] = false; };
    window.addEventListener("keydown", kd);
    window.addEventListener("keyup", ku);

    let raf;
    const step = () => {
      raf = requestAnimationFrame(step);
      G.f++;
      const { world } = G;
      // pony movement
      let vx = 0, vy = 0;
      if (!G.busy) {
        if (G.keys.l) vx -= 1; if (G.keys.r) vx += 1; if (G.keys.u) vy -= 1; if (G.keys.d) vy += 1;
        if (!vx && !vy && G.tx != null) {
          const dx = G.tx - G.px, dy = G.ty - G.py, d = Math.hypot(dx, dy);
          if (d > 6) { vx = dx / d; vy = dy / d; } else G.tx = null;
        }
      }
      const len = Math.hypot(vx, vy);
      G.moving = len > 0;
      if (len) {
        const sp = 3.6;
        G.px = Math.max(40, Math.min(WW - 40, G.px + (vx / len) * sp));
        G.py = Math.max(110, Math.min(WH - 20, G.py + (vy / len) * sp));
        if (Math.abs(vx) > 0.15) G.dir = vx > 0 ? 1 : -1;
        if (G.f % 4 === 0) G.trail.push({ x: G.px - G.dir * 30, y: G.py - 20, t: 50 });
      }
      for (const t of G.trail) t.t--;
      G.trail = G.trail.filter((t) => t.t > 0);

      // animals wander near home
      for (const a of world.animals) {
        if (a.hop > 0) a.hop--;
        if (a.k === "fish") { a.x = a.hx + Math.sin(G.f / 60 + a.hy) * 80; a.y = a.hy + Math.sin(G.f / 40) * 20; a.dir = Math.cos(G.f / 60 + a.hy) > 0 ? 1 : -1; continue; }
        if (a.k === "butterfly" || a.k === "bee" || a.k === "bird") { a.x = a.hx + Math.sin(G.f / 70 + a.hx) * 60; a.y = a.hy + Math.sin(G.f / 25 + a.hx) * 25; a.dir = Math.cos(G.f / 70 + a.hx) > 0 ? 1 : -1; continue; }
        if (a.wait > 0) { a.wait--; continue; }
        const dx = a.tx - a.x, dy = a.ty - a.y, d = Math.hypot(dx, dy);
        if (d < 2) { a.wait = 80 + Math.random() * 200; a.tx = a.hx + (Math.random() - 0.5) * 140; a.ty = a.hy + (Math.random() - 0.5) * 90; }
        else { a.x += (dx / d) * 0.5; a.y += (dy / d) * 0.5; a.dir = dx > 0 ? 1 : -1; }
      }

      // quest arrival
      const q = G.quest;
      if (q && !G.busy && G.playing) {
        const tx = q.type === "star" ? q.x : q.target.x, ty = q.type === "star" ? q.y : q.target.y;
        if (Math.hypot(tx - G.px, ty - G.py) < (q.type === "star" ? 55 : 70)) {
          G.busy = true; G.tx = null; G.keys = {};
          if (q.type === "star") {
            chime([660, 880]);
            G.confetti(q.x, q.y - 30, 20);
            G.onStar?.();
          } else {
            const A = ANIMALS[q.animal];
            q.target.hop = 60;
            speak(`You found the ${A.name}! ${A.sound}`);
            G.onFound?.(`You found the ${A.name}! ${A.sound}`);
          }
          G.quest = null;
        }
      }

      // camera
      const vw = G.w / G.zoom, vh = G.h / G.zoom;
      G.cam.x += (Math.max(0, Math.min(WW - vw, G.px - vw / 2)) - G.cam.x) * 0.1;
      G.cam.y += (Math.max(0, Math.min(WH - vh, G.py - vh / 2 - 30)) - G.cam.y) * 0.1;
      if (vw > WW) G.cam.x = (WW - vw) / 2;
      if (vh > WH) G.cam.y = (WH - vh) / 2;

      // ---- draw ----
      ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
      ctx.fillStyle = "#bbf7d0"; ctx.fillRect(0, 0, G.w, G.h);
      ctx.setTransform(G.dpr * G.zoom, 0, 0, G.dpr * G.zoom, -G.cam.x * G.dpr * G.zoom, -G.cam.y * G.dpr * G.zoom);
      const grd = ctx.createLinearGradient(0, 0, 0, WH);
      grd.addColorStop(0, "#a7f3d0"); grd.addColorStop(1, "#86efac");
      ctx.fillStyle = grd; ctx.fillRect(0, 0, WW, WH);
      // paths
      ctx.strokeStyle = "#fde7c4"; ctx.lineWidth = 46; ctx.lineCap = "round"; ctx.lineJoin = "round";
      ctx.beginPath(); ctx.moveTo(CASTLE.x, CASTLE.y + 10); ctx.bezierCurveTo(900, 500, 600, 520, BARN.x + 40, BARN.y + 20);
      ctx.moveTo(900, 450); ctx.bezierCurveTo(1100, 600, 1200, 600, POND.x - POND.rx, POND.y - 20);
      ctx.moveTo(900, 450); ctx.bezierCurveTo(880, 750, 820, 900, 860, 1150);
      ctx.stroke();
      for (const fl of world.flowers) {
        ctx.fillStyle = fl.c;
        for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.arc(fl.x + Math.cos(i * 1.57) * 3, fl.y + Math.sin(i * 1.57) * 3, 2.6, 0, Math.PI * 2); ctx.fill(); }
        ctx.fillStyle = "#f59e0b"; ctx.beginPath(); ctx.arc(fl.x, fl.y, 1.8, 0, Math.PI * 2); ctx.fill();
      }
      drawRainbow(ctx);
      drawPond(ctx, G.f);
      // fence around the farm
      ctx.strokeStyle = "#a16207"; ctx.lineWidth = 4;
      ctx.beginPath(); ctx.moveTo(150, 760); ctx.lineTo(720, 760); ctx.moveTo(150, 775); ctx.lineTo(720, 775); ctx.stroke();
      for (let x = 150; x <= 720; x += 38) { ctx.fillStyle = "#a16207"; ctx.fillRect(x - 3, 750, 6, 34); }

      // tap marker
      if (G.tapAt && G.tapAt.t > 0) {
        G.tapAt.t--;
        ctx.strokeStyle = `rgba(236,72,153,${G.tapAt.t / 30})`; ctx.lineWidth = 3;
        ctx.beginPath(); ctx.arc(G.tapAt.x, G.tapAt.y, 30 - G.tapAt.t * 0.6, 0, Math.PI * 2); ctx.stroke();
      }
      // trail hearts
      for (const t of G.trail) {
        ctx.globalAlpha = t.t / 50; ctx.font = "14px serif"; ctx.textAlign = "center"; ctx.fillStyle = "#000";
        ctx.fillText(G.crown ? ["💖", "⭐", "🌈"][(t.x | 0) % 3] : "💗", t.x, t.y - (50 - t.t) * 0.3);
      }
      ctx.globalAlpha = 1;

      // depth-sorted things
      const things = [
        { y: CASTLE.y, d: () => drawCastle(ctx, G.f) },
        { y: BARN.y, d: () => drawBarn(ctx) },
        ...world.trees.map((t) => ({ y: t.y, d: () => drawTree(ctx, t) })),
        ...world.animals.map((a) => ({
          y: a.y,
          d: () => {
            const hop = a.hop > 0 ? Math.abs(Math.sin(a.hop / 6)) * 24 : 0;
            const isTarget = q?.type === "find" && q.target === a;
            if (isTarget) {
              ctx.fillStyle = `rgba(253,224,71,${0.35 + Math.sin(G.f / 6) * 0.2})`;
              ctx.beginPath(); ctx.ellipse(a.x, a.y, 34, 12, 0, 0, Math.PI * 2); ctx.fill();
            } else if (a.k !== "fish") {
              ctx.fillStyle = "rgba(0,0,0,0.12)"; ctx.beginPath(); ctx.ellipse(a.x, a.y, 18, 6, 0, 0, Math.PI * 2); ctx.fill();
            }
            ctx.save(); ctx.translate(a.x, a.y - 4 - hop); ctx.scale(-a.dir, 1);
            ctx.font = `${a.k === "bee" || a.k === "butterfly" ? 30 : 42}px serif`; ctx.textAlign = "center"; ctx.textBaseline = "bottom";
            ctx.fillStyle = "#000"; // color emoji take their alpha from fillStyle
            ctx.fillText(ANIMALS[a.k].emoji, 0, 0);
            ctx.restore();
          },
        })),
        { y: G.py, d: () => drawPony(ctx, G.px, G.py, G.dir, G.f, G.moving, G.pony, G.dress, G.crown) },
      ];
      if (q?.type === "star") things.push({ y: q.y, d: () => drawStar(ctx, q.x, q.y, G.f) });
      things.sort((a, b) => a.y - b.y).forEach((t) => t.d());

      // confetti & fireworks
      if (G.fireworks > 0) {
        G.fireworks--;
        if (G.fireworks % 25 === 0) G.confetti(G.cam.x + Math.random() * vw, G.cam.y + 80 + Math.random() * vh * 0.4, 50);
      }
      for (const p of G.parts) {
        p.x += p.vx; p.y += p.vy; p.vy += 0.15; p.vx *= 0.99; p.t--;
        ctx.globalAlpha = Math.min(1, p.t / 30); ctx.fillStyle = p.c;
        ctx.fillRect(p.x, p.y, p.s, p.s * 0.6);
      }
      ctx.globalAlpha = 1;
      G.parts = G.parts.filter((p) => p.t > 0);

      // pointer arrow toward the goal when it's off screen
      ctx.setTransform(G.dpr, 0, 0, G.dpr, 0, 0);
      if (q && G.playing && !G.busy) {
        const tx = (q.type === "star" ? q.x : q.target.x), ty = (q.type === "star" ? q.y - 30 : q.target.y - 20);
        const sx = (tx - G.cam.x) * G.zoom, sy = (ty - G.cam.y) * G.zoom;
        if (sx < 30 || sx > G.w - 30 || sy < 120 || sy > G.h - 30) {
          const cx = G.w / 2, cy = G.h / 2, ang = Math.atan2(sy - cy, sx - cx);
          const m = Math.min((G.w / 2 - 50) / Math.abs(Math.cos(ang) || 1e-6), (G.h / 2 - 90) / Math.abs(Math.sin(ang) || 1e-6));
          const ax = cx + Math.cos(ang) * m, ay = cy + Math.sin(ang) * m + 30;
          const pulse = 1 + Math.sin(G.f / 6) * 0.1;
          ctx.save(); ctx.translate(ax, ay); ctx.scale(pulse, pulse);
          ctx.fillStyle = "rgba(255,255,255,0.9)"; ctx.beginPath(); ctx.arc(0, 0, 30, 0, Math.PI * 2); ctx.fill();
          ctx.font = "30px serif"; ctx.textAlign = "center"; ctx.textBaseline = "middle"; ctx.fillStyle = "#000";
          ctx.fillText(q.type === "star" ? "⭐" : ANIMALS[q.animal].emoji, 0, 1);
          ctx.rotate(ang); ctx.fillStyle = "#ec4899";
          ctx.beginPath(); ctx.moveTo(44, 0); ctx.lineTo(30, -11); ctx.lineTo(30, 11); ctx.fill();
          ctx.restore();
        }
      }
    };
    raf = requestAnimationFrame(step);
    return () => {
      cancelAnimationFrame(raf);
      window.removeEventListener("resize", resize);
      cv.removeEventListener("pointerdown", pd);
      cv.removeEventListener("pointermove", pm);
      window.removeEventListener("pointerup", pu);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
    };
  }, []);

  // wire engine callbacks to React
  useEffect(() => {
    const G = g.current;
    G.onStar = () => {
      const q = makeQuestion();
      setQuestion({ q, wrong: [], done: false });
      setTimeout(() => speak(q.prompt), 250);
    };
    G.onFound = (text) => { reward(text); setTimeout(() => { g.current.busy = false; }, 1200); };
  }, [reward]);

  useEffect(() => { if (g.current) { g.current.pony = pony; g.current.dress = dress; } }, [pony, dress]);

  const start = () => {
    speak("Let's ride! " + "Tap where you want to go.");
    chime([523, 659, 784]);
    setScreen("play");
    g.current.playing = true;
    setTimeout(nextQuest, 2200);
  };

  const answer = (c) => {
    if (!question || question.done || question.wrong.includes(c.id)) return;
    const { q } = question;
    if (c.id === q.answer) {
      setQuestion({ ...question, done: true });
      speak(q.praise);
      setTimeout(() => {
        setQuestion(null);
        g.current.busy = false;
        reward("Yay! You did it!");
      }, 1900);
    } else {
      chime([392, 330], 0.15, "triangle");
      speak(`That's ${c.say}. Try again!`);
      setQuestion({ ...question, wrong: [...question.wrong, c.id] });
    }
  };

  return (
    <div className="fixed inset-0 select-none overflow-hidden bg-[#bbf7d0]" style={{ touchAction: "none", WebkitUserSelect: "none" }}>
      <canvas ref={canvasRef} className="absolute inset-0 block" />

      {/* top bar */}
      <div className="pointer-events-none absolute inset-x-0 top-0 z-10 flex items-start justify-between gap-2 p-2 sm:p-3">
        <Link href="/" className="pointer-events-auto rounded-full bg-white/80 px-3 py-1.5 text-xs font-bold text-pink-600 shadow">
          ← Home
        </Link>
        {screen === "play" && quest && !question && (
          <button
            type="button"
            onClick={() => speak(questText(quest))}
            className="pointer-events-auto flex max-w-[70vw] items-center gap-2 rounded-full bg-white/95 px-4 py-2 text-base font-extrabold text-purple-700 shadow-lg sm:text-xl"
          >
            <span className="text-3xl leading-none">{quest.type === "star" ? "⭐" : ANIMALS[quest.animal].emoji}</span>
            <span className="truncate">{quest.type === "star" ? "Find the star!" : `Find the ${ANIMALS[quest.animal].name}!`}</span>
            <span className="text-xl" aria-label="Say it again">🔊</span>
          </button>
        )}
        <div className="pointer-events-auto flex min-h-9 max-w-[40vw] flex-wrap justify-end gap-0.5 rounded-2xl bg-white/80 px-2 py-1 text-xl shadow" aria-label={`${stickers.length} stickers`}>
          {stickers.length === 0 ? <span className="text-xs font-bold text-pink-500">stickers</span> : stickers.slice(-12).map((s, i) => <span key={i}>{s}</span>)}
          {stickers.length > 12 && <span className="self-center text-xs font-bold text-pink-600">+{stickers.length - 12}</span>}
        </div>
      </div>

      {/* start */}
      {screen === "start" && (
        <div className="absolute inset-0 z-20 grid place-items-center overflow-y-auto bg-gradient-to-b from-pink-200/90 to-purple-200/90 p-4">
          <div className="w-full max-w-xl rounded-3xl bg-white/95 p-5 text-center shadow-2xl sm:p-8">
            <h1 className="text-4xl font-black text-pink-500 sm:text-6xl" style={{ fontFamily: "ui-rounded, 'Arial Rounded MT Bold', system-ui" }}>
              Pony Princess
            </h1>
            <p className="mt-1 text-lg font-bold text-purple-500">🦄 Ride, find the animals, learn your colors 🎨</p>
            <p className="mt-5 text-base font-extrabold text-purple-700">Pick your pony</p>
            <div className="mt-2 flex justify-center gap-3">
              {Object.entries(PONY_COLORS).map(([k, [c, m]]) => (
                <button
                  key={k}
                  type="button"
                  aria-label={`${k} pony`}
                  onClick={() => { setPony(k); speak(`${k} pony!`); }}
                  className={`h-14 w-14 rounded-full border-4 shadow sm:h-16 sm:w-16 ${pony === k ? "scale-110 border-pink-500" : "border-white"}`}
                  style={{ background: `linear-gradient(135deg, ${c} 60%, ${m} 60%)` }}
                />
              ))}
            </div>
            <p className="mt-4 text-base font-extrabold text-purple-700">Pick the princess dress</p>
            <div className="mt-2 flex justify-center gap-3">
              {DRESS_COLORS.map((k) => (
                <button
                  key={k}
                  type="button"
                  aria-label={`${k} dress`}
                  onClick={() => { setDress(k); speak(`${k} dress!`); }}
                  className={`h-14 w-14 rounded-full border-4 text-2xl shadow sm:h-16 sm:w-16 ${dress === k ? "scale-110 border-pink-500" : "border-white"}`}
                  style={{ background: COLORS[k] }}
                >
                  👗
                </button>
              ))}
            </div>
            <button type="button" onClick={start} className="mt-6 rounded-full bg-pink-500 px-10 py-4 text-2xl font-black text-white shadow-lg transition hover:scale-105 active:scale-95">
              Let&apos;s ride! 🐴
            </button>
            <p className="mt-3 text-xs text-purple-400">Turn the sound on. Tap where you want to go, or use the arrow keys.</p>
          </div>
        </div>
      )}

      {/* question */}
      {question && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-purple-900/30 p-3 backdrop-blur-[2px]">
          <div className="w-full max-w-2xl rounded-3xl bg-white p-4 text-center shadow-2xl sm:p-6">
            <button type="button" onClick={() => speak(question.q.prompt)} className="mx-auto flex items-center gap-2 text-2xl font-black text-purple-700 sm:text-3xl">
              <span>{question.q.prompt}</span>
              <span className="text-2xl" aria-label="Say it again">🔊</span>
            </button>
            {question.q.show && (
              <div className="mt-3 flex items-center justify-center gap-3 text-6xl">
                {Array.isArray(question.q.show) ? (
                  <>
                    <span className="inline-block h-16 w-16 rounded-full shadow-inner" style={{ background: COLORS[question.q.show[0]] }} />
                    <span className="text-4xl font-black text-purple-400">+</span>
                    <span className="inline-block h-16 w-16 rounded-full border border-gray-200 shadow-inner" style={{ background: COLORS[question.q.show[1]] }} />
                    <span className="text-4xl font-black text-purple-400">=</span>
                    <span className="text-5xl">🎨</span>
                  </>
                ) : (
                  <span>{question.q.show}</span>
                )}
              </div>
            )}
            <div className="mt-5 grid grid-cols-3 gap-3 sm:gap-4">
              {question.q.choices.map((c) => {
                const wrong = question.wrong.includes(c.id);
                const right = question.done && c.id === question.q.answer;
                return (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => answer(c)}
                    aria-label={c.say}
                    className={`grid aspect-square place-items-center rounded-3xl border-4 bg-pink-50 shadow-md transition active:scale-95 ${right ? "scale-110 border-green-400 bg-green-50" : wrong ? "border-gray-200 opacity-30" : "border-pink-200 hover:scale-105"}`}
                    style={wrong ? { animation: "wiggle 0.4s" } : undefined}
                  >
                    {c.color ? (
                      <span className="block h-3/5 w-3/5 rounded-full border-4 border-white shadow" style={{ background: c.color }} />
                    ) : (
                      <span className="text-6xl sm:text-7xl">{c.emoji}</span>
                    )}
                  </button>
                );
              })}
            </div>
            {question.done && <p className="mt-4 text-3xl font-black text-green-500">Yay! 🎉</p>}
          </div>
        </div>
      )}

      {/* cheer */}
      {cheer && (
        <div className="pointer-events-none absolute inset-x-0 top-1/4 z-20 flex flex-col items-center">
          <div className="animate-bounce text-7xl">{cheer.sticker}</div>
          <p className="mt-2 rounded-full bg-white/95 px-5 py-2 text-xl font-black text-pink-600 shadow-lg sm:text-2xl">{cheer.text}</p>
          <p className="mt-1 text-sm font-bold text-purple-700">New sticker!</p>
        </div>
      )}

      <style>{`@keyframes wiggle{0%,100%{transform:rotate(0)}25%{transform:rotate(-8deg)}75%{transform:rotate(8deg)}}`}</style>
    </div>
  );
}
