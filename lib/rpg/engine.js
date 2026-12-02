// Runeblade: a side-scrolling roguelike platformer. Plain canvas, no assets:
// every sprite is drawn from rectangles. The engine runs at a fixed 60 steps a
// second and talks to the React shell through a few hooks (question, level
// clear, game over).

export const T = 16; // tile size in world pixels
export const ROWS = 14;
export const VW = 400; // view size in world pixels
export const VH = ROWS * T; // 224
const SCALE = 3; // canvas pixels per world pixel

// tiles
const AIR = 0, GROUND = 1, BRICK = 2, RUNE = 3, USED = 4, DOOR = 5, SPIKE = 6;
const SOLID = new Set([GROUND, BRICK, RUNE, USED, DOOR]);

const GRAV = 0.35, MAX_FALL = 7, RUN = 1.9, JUMP = 6.9;

export const BIOMES = [
  { name: "Greenmeadow", sky: ["#6ec3f0", "#d3f1ff"], hill: "#7fc07a", hill2: "#5aa35a", top: "#4cb050", dirt: "#8b5a2b", dirt2: "#6e4520", brick: "#a8765a", foe: "#5bd16b" },
  { name: "Crystal Hollows", sky: ["#140c2b", "#3c2266"], hill: "#2c1d4a", hill2: "#3d2863", top: "#a878ff", dirt: "#3b2a4f", dirt2: "#2b1e3b", brick: "#5c4a7a", foe: "#ff6fd8" },
  { name: "Frostpeak Pass", sky: ["#8fb1d9", "#eaf3ff"], hill: "#c7d6ea", hill2: "#a9bcd6", top: "#f4f9ff", dirt: "#6b7d99", dirt2: "#55657f", brick: "#8a9ab4", foe: "#6fd6ff" },
  { name: "Ember Keep", sky: ["#2a0b0b", "#8a3b1a"], hill: "#4a1a12", hill2: "#64241a", top: "#ff8a3d", dirt: "#4a2a2a", dirt2: "#371e1e", brick: "#7a3f32", foe: "#ffb347" },
];

export const UPGRADES = [
  { id: "heart", name: "Heart Crystal", desc: "+1 max heart and heal fully", icon: "❤️", max: 4 },
  { id: "sharp", name: "Sharpened Blade", desc: "Sword hits 1 harder", icon: "🗡️", max: 3 },
  { id: "long", name: "Long Blade", desc: "Sword reaches farther", icon: "📏", max: 2 },
  { id: "well", name: "Mana Well", desc: "+2 max mana", icon: "🔮", max: 3 },
  { id: "twin", name: "Twin Flame", desc: "Fireballs fly in pairs", icon: "🔥", max: 1 },
  { id: "boots", name: "Feather Boots", desc: "Jump again in mid-air", icon: "🪶", max: 1 },
  { id: "mirror", name: "Mirror Shield", desc: "Shield bounces arrows back", icon: "🪞", max: 1 },
  { id: "magnet", name: "Coin Charm", desc: "Coins fly to you", icon: "🧲", max: 1 },
  { id: "potion", name: "Healing Draught", desc: "Heal 2 hearts now", icon: "🧪", max: 99 },
];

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

// ---------------- sound ----------------
let actx = null;
function tone(freq, dur = 0.1, type = "square", vol = 0.05, slide = 0) {
  try {
    if (!actx) actx = new (window.AudioContext || window.webkitAudioContext)();
    if (actx.state === "suspended") actx.resume();
    const t0 = actx.currentTime;
    const o = actx.createOscillator(), g = actx.createGain();
    o.type = type;
    o.frequency.setValueAtTime(freq, t0);
    if (slide) o.frequency.exponentialRampToValueAtTime(Math.max(30, freq + slide), t0 + dur);
    g.gain.setValueAtTime(vol, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    o.connect(g).connect(actx.destination);
    o.start(t0);
    o.stop(t0 + dur + 0.02);
  } catch {}
}
const SFX = {
  jump: () => tone(380, 0.12, "square", 0.04, 300),
  coin: () => { tone(988, 0.06, "square", 0.04); setTimeout(() => tone(1319, 0.1, "square", 0.04), 60); },
  swing: () => tone(220, 0.08, "sawtooth", 0.03, -120),
  hit: () => tone(140, 0.1, "square", 0.06, -60),
  hurt: () => tone(300, 0.25, "sawtooth", 0.06, -220),
  block: () => tone(1200, 0.06, "triangle", 0.06, -400),
  fire: () => tone(500, 0.18, "sawtooth", 0.035, -350),
  rune: () => { tone(660, 0.1, "triangle", 0.06); setTimeout(() => tone(880, 0.15, "triangle", 0.06), 90); },
  good: () => [523, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.12, "triangle", 0.06), i * 80)),
  bad: () => tone(200, 0.3, "triangle", 0.06, -80),
  door: () => tone(90, 0.5, "sawtooth", 0.06, 120),
  win: () => [523, 659, 784, 659, 784, 1047].forEach((f, i) => setTimeout(() => tone(f, 0.14, "square", 0.04), i * 110)),
  boss: () => tone(70, 0.6, "sawtooth", 0.08, -20),
};

// ---------------- level generation ----------------
function genLevel(level, r) {
  const boss = level % 5 === 0;
  const W = boss ? 72 : 100 + Math.min(level, 12) * 10;
  const grid = Array.from({ length: ROWS }, () => new Uint8Array(W));
  const ents = [], items = [], marks = [];
  const diff = Math.min(1, (level - 1) / 10); // 0 → 1
  const ri = (a, b) => a + Math.floor(r() * (b - a + 1));
  let g = 10; // ground top row
  const col = (x, top) => { for (let y = top; y < ROWS; y++) grid[y][x] = GROUND; };
  const coinRow = (x0, n, y) => { for (let i = 0; i < n; i++) items.push({ type: "coin", x: (x0 + i) * T + 4, y: y * T + 4 }); };
  const foe = (type, x, y) => ents.push(makeFoe(type, x * T, y * T, level));

  let x = 0;
  for (; x < 9; x++) col(x, g);
  marks.push({ type: "check", x: 2 * T, y: g * T });

  if (boss) {
    for (; x < W; x++) col(x, g);
    for (let y = 0; y < g; y++) grid[y][W - 8] = DOOR;
    grid[g - 4][16] = BRICK; grid[g - 4][17] = BRICK;
    grid[g - 4][W - 18] = BRICK; grid[g - 4][W - 17] = BRICK;
    grid[g - 3][12] = RUNE; grid[g - 3][W - 13] = RUNE;
    const b = makeFoe("troll", (W - 22) * T, (g - 2) * T - 14, level);
    ents.push(b);
    marks.push({ type: "exit", x: (W - 4) * T, y: g * T });
    return { W, grid, ents, items, marks, boss: true, gateDoorX: W - 8 };
  }

  const end = W - 12;
  let gatePlaced = false;
  const gateAt = Math.floor(W * (0.45 + r() * 0.15));
  let lastCheck = 0;
  while (x < end) {
    if (!gatePlaced && x >= gateAt) {
      // rune gate: a stone you must answer to open the door
      for (let i = 0; i < 9; i++) col(x + i, g);
      marks.push({ type: "check", x: (x + 1) * T, y: g * T });
      marks.push({ type: "stone", x: (x + 3) * T, y: g * T, solved: false, door: x + 6, cool: 0 });
      for (let y = 0; y < g; y++) grid[y][x + 6] = DOOR;
      x += 9; gatePlaced = true; lastCheck = x;
      continue;
    }
    if (x - lastCheck > 34) {
      for (let i = 0; i < 4; i++) col(x + i, g);
      marks.push({ type: "check", x: (x + 1) * T, y: g * T });
      x += 4; lastCheck = x;
      continue;
    }
    const roll = r();
    if (roll < 0.17) {
      // flat stretch, maybe a walker
      const n = ri(4, 8);
      for (let i = 0; i < n; i++) col(x + i, g);
      if (r() < 0.5 + diff * 0.4) foe(r() < 0.25 + diff * 0.5 ? "skeleton" : "slime", x + ri(2, n - 1), g - 1);
      if (r() < 0.5) coinRow(x + 1, Math.min(4, n - 2), g - 2);
      x += n;
    } else if (roll < 0.32) {
      // pit
      const n = ri(2, 2 + Math.round(diff * 2));
      for (let i = 0; i < n; i++) items.push({ type: "coin", x: (x + i) * T + 4, y: (g - 3 - (i === 0 || i === n - 1 ? 0 : 1)) * T + 4 });
      x += n;
      for (let i = 0; i < 3; i++) col(x + i, g);
      x += 3;
    } else if (roll < 0.45) {
      // step up or down
      const ng = Math.max(6, Math.min(11, g + ri(-2, 2)));
      g = ng;
      const n = ri(3, 6);
      for (let i = 0; i < n; i++) col(x + i, g);
      x += n;
    } else if (roll < 0.58) {
      // floating platform over a pit
      const pg = g;
      x += 2;
      for (let i = 0; i < 3; i++) grid[pg - 2][x + i] = BRICK;
      coinRow(x, 3, pg - 3);
      if (r() < diff) foe("bat", x + 1, pg - 5);
      x += 5;
      for (let i = 0; i < 3; i++) col(x + i - 2 + 2, g);
      x += 3;
    } else if (roll < 0.72) {
      // rune blocks: hit from below to get a question
      const n = 7;
      for (let i = 0; i < n; i++) col(x + i, g);
      grid[g - 4][x + 2] = BRICK;
      grid[g - 4][x + 3] = RUNE;
      grid[g - 4][x + 4] = BRICK;
      if (r() < 0.4) grid[g - 4][x + 5] = RUNE;
      if (r() < 0.3 + diff * 0.4) foe("slime", x + 6, g - 1);
      x += n;
    } else if (roll < 0.82) {
      // archer on a pillar
      const n = 7;
      for (let i = 0; i < n; i++) col(x + i, g);
      grid[g - 1][x + 4] = BRICK; grid[g - 2][x + 4] = BRICK;
      grid[g - 1][x + 5] = BRICK; grid[g - 2][x + 5] = BRICK;
      if (level >= 2 || r() < 0.5) foe("archer", x + 4, g - 3);
      x += n;
    } else if (roll < 0.92) {
      // spikes
      const n = 7;
      for (let i = 0; i < n; i++) col(x + i, g);
      const s = Math.min(1 + Math.round(diff * 2), 3);
      for (let i = 0; i < s; i++) grid[g - 1][x + 2 + i] = SPIKE;
      coinRow(x + 2, s, g - 4);
      x += n;
    } else {
      // bats
      const n = 7;
      for (let i = 0; i < n; i++) col(x + i, g);
      foe("bat", x + 3, g - 4);
      if (diff > 0.4) foe("bat", x + 6, g - 6);
      x += n;
    }
  }
  for (; x < W; x++) col(x, g);
  marks.push({ type: "exit", x: (W - 5) * T, y: g * T });
  return { W, grid, ents, items, marks, boss: false };
}

function makeFoe(type, x, y, level) {
  const bonus = Math.floor(level / 6);
  const base = { type, x, y, vx: 0, vy: 0, dir: -1, t: 0, flash: 0, hitBy: -1, dead: false, onGround: false };
  switch (type) {
    case "slime": return { ...base, w: 12, h: 10, y: y + 6, hp: 1 + bonus, speed: 0.45, stomp: true, dmg: 1 };
    case "skeleton": return { ...base, w: 10, h: 16, hp: 3 + bonus, speed: 0.6, stomp: true, dmg: 1 };
    case "bat": return { ...base, w: 12, h: 8, hp: 1 + bonus, speed: 0.9, stomp: true, fly: true, y0: y, dmg: 1 };
    case "archer": return { ...base, w: 10, h: 15, hp: 2 + bonus, speed: 0, stomp: true, dmg: 1, cd: 60 };
    case "troll": return { ...base, w: 28, h: 30, hp: 10 + level, maxHp: 10 + level, speed: 0.7, stomp: true, dmg: 1, boss: true, state: "walk", cd: 120 };
  }
}

// ---------------- the game ----------------
export function createGame(canvas, hooks) {
  const ctx = canvas.getContext("2d");
  canvas.width = VW * SCALE;
  canvas.height = VH * SCALE;

  const keys = { left: false, right: false, up: false, jump: false, attack: false, shield: false, magic: false };
  const taps = {}; // presses latched until the next update, so quick taps count

  const s = {
    running: false,
    paused: false,
    blocked: false, // a modal (question / upgrade) is open
    level: 1,
    seed: 0,
    lv: null,
    camX: 0,
    proj: [],
    parts: [],
    toasts: [],
    frame: 0,
    swing: 0,
    p: null,
    up: {},
    stats: { coins: 0, foes: 0, right: 0, wrong: 0 },
  };

  function newPlayer(hearts = 3) {
    return {
      x: 3 * T, y: 7 * T, w: 10, h: 14, vx: 0, vy: 0, dir: 1, onGround: false,
      hp: hearts, maxHp: hearts, mana: 3, maxMana: 3, coins: 0,
      inv: 0, atk: 0, atkCd: 0, shield: false, coyote: 0, buf: 0, air: 0, fireCd: 0, check: { x: 3 * T, y: 7 * T }, walk: 0,
    };
  }

  function startRun({ seed, hearts = 3, level = 1 } = {}) {
    s.seed = seed ?? (Math.random() * 1e9) | 0;
    s.level = Math.max(1, level | 0);
    s.up = {};
    s.stats = { coins: 0, foes: 0, right: 0, wrong: 0 };
    s.p = newPlayer(hearts);
    loadLevel();
    s.running = true;
    s.paused = false;
    s.blocked = false;
  }

  function loadLevel() {
    const r = rng(s.seed + s.level * 7919);
    s.lv = genLevel(s.level, r);
    const p = s.p;
    const c = s.lv.marks.find((m) => m.type === "check");
    p.x = c.x; p.y = c.y - p.h; p.vx = p.vy = 0;
    p.check = { x: c.x, y: c.y - p.h };
    s.proj = []; s.parts = [];
    s.camX = 0;
    if (s.lv.boss) { toast("A Bramble Troll guards the gate!", "#ff8a3d"); SFX.boss(); }
    else toast(`Realm ${s.level}: ${biome().name}`, "#f5a524");
  }

  function biome() { return BIOMES[Math.floor((s.level - 1) / 5) % BIOMES.length]; }

  function toast(text, color = "#fff") { s.toasts.push({ text, color, t: 150 }); }

  function burst(x, y, color, n = 8, sp = 2) {
    for (let i = 0; i < n; i++) {
      const a = Math.random() * Math.PI * 2, v = Math.random() * sp;
      s.parts.push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 1, t: 25 + Math.random() * 15, color });
    }
  }

  // --- tile helpers ---
  const tileAt = (tx, ty) => {
    const lv = s.lv;
    if (tx < 0 || tx >= lv.W) return GROUND;
    if (ty < 0) return lv.grid[0][tx] === DOOR ? DOOR : AIR;
    if (ty >= ROWS) return AIR;
    return lv.grid[ty][tx];
  };
  const solid = (tx, ty) => SOLID.has(tileAt(tx, ty));

  function moveX(b) {
    b.x += b.vx;
    b.wall = false;
    const top = Math.floor(b.y / T), bot = Math.floor((b.y + b.h - 0.01) / T);
    if (b.vx > 0) {
      const tx = Math.floor((b.x + b.w - 0.01) / T);
      for (let ty = top; ty <= bot; ty++) if (solid(tx, ty)) { b.x = tx * T - b.w; b.vx = 0; b.wall = true; break; }
    } else if (b.vx < 0) {
      const tx = Math.floor(b.x / T);
      for (let ty = top; ty <= bot; ty++) if (solid(tx, ty)) { b.x = (tx + 1) * T; b.vx = 0; b.wall = true; break; }
    }
  }

  function moveY(b) {
    b.y += b.vy;
    b.onGround = false;
    b.bonk = null;
    const l = Math.floor(b.x / T), rr = Math.floor((b.x + b.w - 0.01) / T);
    if (b.vy > 0) {
      const ty = Math.floor((b.y + b.h - 0.01) / T);
      for (let tx = l; tx <= rr; tx++) if (solid(tx, ty)) { b.y = ty * T - b.h; b.vy = 0; b.onGround = true; break; }
    } else if (b.vy < 0) {
      const ty = Math.floor(b.y / T);
      let best = null;
      for (let tx = l; tx <= rr; tx++) {
        if (solid(tx, ty)) {
          const d = Math.abs((tx + 0.5) * T - (b.x + b.w / 2));
          if (!best || d < best.d) best = { tx, ty, d };
        }
      }
      if (best) { b.y = (ty + 1) * T; b.vy = 0; b.bonk = best; }
    }
  }

  const overlap = (a, b) => a.x < b.x + b.w && a.x + a.w > b.x && a.y < b.y + b.h && a.y + a.h > b.y;

  // --- questions ---
  function ask(kind, onDone) {
    s.blocked = true;
    hooks.onQuestion?.(kind, (correct) => {
      s.blocked = false;
      if (correct) { s.stats.right++; SFX.good(); } else { s.stats.wrong++; SFX.bad(); }
      onDone(correct);
    });
  }

  function runeReward(correct, x, y) {
    const p = s.p;
    if (!correct) { toast("The rune fades… try the next one!", "#9ba1a8"); return; }
    p.mana = p.maxMana;
    addCoins(3);
    let msg = "Correct! Mana full, +3 coins";
    if (p.hp < p.maxHp && Math.random() < 0.5) { p.hp++; msg = "Correct! Mana full, +1 heart"; }
    toast(msg, "#8fe3ff");
    burst(x, y, "#8fe3ff", 16, 2.5);
  }

  function addCoins(n) {
    const p = s.p;
    for (let i = 0; i < n; i++) {
      p.coins++; s.stats.coins++;
      if (p.coins % 30 === 0) {
        if (p.hp < p.maxHp) { p.hp++; toast("30 coins: +1 heart!", "#ff6b6b"); }
        else { p.mana = p.maxMana; toast("30 coins: mana full!", "#8fe3ff"); }
      }
    }
  }

  // --- damage ---
  function hurtPlayer(fromX, blockable = true, proj = null) {
    const p = s.p;
    if (p.inv > 0) return false;
    const fromFront = (fromX - (p.x + p.w / 2)) * p.dir > 0;
    if (p.shield && blockable && fromFront) {
      SFX.block();
      burst(p.x + p.w / 2 + p.dir * 8, p.y + 6, "#e8f4ff", 6, 1.5);
      p.vx = -p.dir * 1.5;
      if (proj && s.up.mirror && proj.kind === "arrow") { proj.vx = -proj.vx * 1.2; proj.friendly = true; return "reflect"; }
      return "block";
    }
    p.hp--;
    p.inv = 90;
    p.vx = fromX < p.x ? 2.2 : -2.2;
    p.vy = -3.5;
    SFX.hurt();
    burst(p.x + p.w / 2, p.y + p.h / 2, "#ff6b6b", 10);
    if (p.hp <= 0) gameOver();
    return "hurt";
  }

  function hurtFoe(e, dmg, kx = 0) {
    if (e.dead) return;
    e.hp -= dmg;
    e.flash = 10;
    if (!e.boss) { e.vx = kx * 2; e.vy = e.fly ? e.vy : -2; }
    SFX.hit();
    burst(e.x + e.w / 2, e.y + e.h / 2, "#fff", 5, 1.5);
    if (e.hp <= 0) {
      e.dead = true;
      s.stats.foes++;
      burst(e.x + e.w / 2, e.y + e.h / 2, e.boss ? "#ff8a3d" : biome().foe, e.boss ? 40 : 14, e.boss ? 4 : 2.5);
      const drops = e.boss ? 15 : e.type === "skeleton" ? 3 : 1;
      for (let i = 0; i < drops; i++) s.lv.items.push({ type: "coin", x: e.x + e.w / 2 - 4 + (Math.random() - 0.5) * 20, y: e.y, vy: -2 - Math.random() * 3, vx: (Math.random() - 0.5) * 3, loose: true });
      if (e.boss) {
        SFX.win();
        toast("The troll is defeated! The gate opens.", "#f5a524");
        openDoor(s.lv.gateDoorX);
      }
    }
  }

  function openDoor(dx) {
    SFX.door();
    for (let y = 0; y < ROWS; y++) {
      if (s.lv.grid[y][dx] === DOOR) {
        s.lv.grid[y][dx] = AIR;
        burst(dx * T + 8, y * T + 8, "#b98cff", 5, 2);
      }
    }
  }

  function gameOver() {
    s.running = false;
    setTimeout(() => hooks.onGameOver?.({ level: s.level, coins: s.stats.coins, foes: s.stats.foes, right: s.stats.right, wrong: s.stats.wrong, seed: s.seed }), 700);
  }

  function levelClear() {
    s.blocked = true;
    SFX.win();
    const pool = UPGRADES.filter((u) => (s.up[u.id] || 0) < u.max && !(u.id === "potion" && s.p.hp >= s.p.maxHp));
    const r = Math.random;
    const choices = [];
    while (choices.length < 3 && pool.length) choices.push(pool.splice(Math.floor(r() * pool.length), 1)[0]);
    hooks.onLevelClear?.({ level: s.level, choices }, (id) => {
      applyUpgrade(id);
      s.level++;
      loadLevel();
      s.blocked = false;
    });
  }

  function applyUpgrade(id) {
    const p = s.p;
    s.up[id] = (s.up[id] || 0) + 1;
    if (id === "heart") { p.maxHp++; p.hp = p.maxHp; }
    if (id === "well") { p.maxMana += 2; p.mana = p.maxMana; }
    if (id === "potion") p.hp = Math.min(p.maxHp, p.hp + 2);
  }

  // --- update ---
  function update() {
    const lv = s.lv, p = s.p;
    s.frame++;
    const pressed = (k) => taps[k];

    // player input
    const speed = p.shield ? RUN * 0.45 : RUN;
    let ax = 0;
    if (keys.left) ax -= 1;
    if (keys.right) ax += 1;
    if (ax) { p.vx += ax * 0.35; if (!p.shield || !p.onGround) p.dir = ax; }
    else p.vx *= p.onGround ? 0.7 : 0.92;
    if (Math.abs(p.vx) > speed) p.vx = Math.sign(p.vx) * speed;
    if (Math.abs(p.vx) < 0.05) p.vx = 0;
    p.shield = keys.shield && p.atk <= 0;

    if (pressed("jump")) p.buf = 8;
    if (p.buf > 0) {
      if (p.onGround || p.coyote > 0) {
        p.vy = -JUMP; p.buf = 0; p.coyote = 0; p.air = 0; SFX.jump();
      } else if (s.up.boots && p.air === 0) {
        p.vy = -JUMP * 0.85; p.buf = 0; p.air = 1; SFX.jump();
        burst(p.x + p.w / 2, p.y + p.h, "#ffffff", 6, 1.2);
      }
    }
    p.buf--;
    if (!keys.jump && p.vy < -2.5) p.vy = -2.5; // short hop when released

    if (pressed("attack") && p.atkCd <= 0) { p.atk = 14; p.atkCd = 20; s.swing++; SFX.swing(); }
    if (pressed("magic") && p.fireCd <= 0) {
      if (p.mana > 0) {
        p.mana--; p.fireCd = 18; SFX.fire();
        const mk = (vy) => s.proj.push({ kind: "fire", x: p.x + p.w / 2 + p.dir * 6 - 4, y: p.y + 4, w: 8, h: 8, vx: p.dir * 4.2, vy, friendly: true, life: 80 });
        if (s.up.twin) { mk(-0.6); mk(0.6); } else mk(0);
      } else {
        p.fireCd = 30;
        toast("Out of mana! Answer a rune to refill.", "#8fe3ff");
      }
    }
    p.atk--; p.atkCd--; p.fireCd--;

    p.vy = Math.min(MAX_FALL, p.vy + GRAV);
    moveX(p);
    moveY(p);
    if (p.onGround) { p.coyote = 6; p.air = 0; } else p.coyote--;
    if (p.onGround && Math.abs(p.vx) > 0.2) p.walk += Math.abs(p.vx);
    if (p.inv > 0) p.inv--;

    // bonk rune blocks
    if (p.bonk) {
      const { tx, ty } = p.bonk;
      if (lv.grid[ty][tx] === RUNE) {
        lv.grid[ty][tx] = USED;
        SFX.rune();
        burst(tx * T + 8, ty * T, "#b98cff", 10, 2);
        ask("block", (ok) => runeReward(ok, tx * T + 8, ty * T));
      } else SFX.hit();
    }

    // spikes and pits
    const cx = Math.floor((p.x + p.w / 2) / T), fy = Math.floor((p.y + p.h - 1) / T);
    if (tileAt(cx, fy) === SPIKE && p.inv <= 0) { hurtPlayer(p.x + p.w / 2 - p.dir, false); p.vy = -5; }
    if (p.y > VH + 30) {
      p.hp--;
      SFX.hurt();
      if (p.hp <= 0) { gameOver(); return; }
      p.x = p.check.x; p.y = p.check.y; p.vx = p.vy = 0; p.inv = 90;
      toast("Ouch! Back to the last banner.", "#ff6b6b");
    }

    // marks: checkpoints, rune stones, exit
    for (const m of lv.marks) {
      const box = m.type === "stone" ? { x: m.x - 4, y: 0, w: m.door * T - m.x + 6, h: m.y } : { x: m.x - 4, y: m.y - 32, w: 24, h: 32 };
      if (!overlap(p, box)) { if (m.type === "stone" && m.cool > 0) m.cool--; continue; }
      if (m.type === "check" && p.check.x !== m.x) {
        p.check = { x: m.x, y: m.y - p.h };
        if (m.lit !== true) { m.lit = true; SFX.coin(); }
      }
      if (m.type === "stone" && !m.solved && !s.blocked) {
        if (m.cool > 0) { m.cool--; continue; }
        SFX.rune();
        ask("gate", (ok) => {
          if (ok) {
            m.solved = true;
            openDoor(m.door);
            toast("The rune door opens!", "#b98cff");
            p.mana = p.maxMana;
          } else {
            m.cool = 90;
            toast("The door stays shut. Try another rune!", "#9ba1a8");
          }
        });
      }
      if (m.type === "exit" && !s.blocked && p.onGround) levelClear();
    }

    // sword hitbox
    const reach = 14 + (s.up.long || 0) * 7;
    const sword = p.atk > 3 ? { x: p.dir > 0 ? p.x + p.w : p.x - reach, y: p.y - 2, w: reach, h: p.h + 2 } : null;
    const swordDmg = 1 + (s.up.sharp || 0);

    // foes
    for (const e of lv.ents) {
      if (e.dead) continue;
      if (Math.abs(e.x - p.x) > VW * 1.2) continue; // sleep when far away
      e.t++;
      if (e.flash > 0) e.flash--;
      updateFoe(e, p);
      if (sword && e.hitBy !== s.swing && overlap(sword, e)) {
        e.hitBy = s.swing;
        hurtFoe(e, swordDmg, p.dir);
      }
      if (e.dead) continue;
      if (overlap(p, e)) {
        const stomp = p.vy > 0.5 && p.y + p.h - e.y < 9 && e.stomp;
        if (stomp) {
          p.vy = keys.jump ? -JUMP * 0.9 : -4.5;
          p.air = 0;
          hurtFoe(e, e.boss ? 1 : 1, 0);
        } else {
          const res = hurtPlayer(e.x + e.w / 2, true);
          if (res === "block") { if (!e.boss) e.vx = p.dir * 2.5; else p.vx = -p.dir * 3; }
        }
      }
    }
    lv.ents = lv.ents.filter((e) => !e.dead);

    // projectiles
    for (const b of s.proj) {
      b.life--;
      if (b.grav) b.vy += 0.18;
      b.x += b.vx; b.y += b.vy;
      if (b.kind === "fire" && s.frame % 2 === 0) s.parts.push({ x: b.x + 4, y: b.y + 4, vx: 0, vy: -0.3, t: 12, color: "#ffb347" });
      if (solid(Math.floor((b.x + b.w / 2) / T), Math.floor((b.y + b.h / 2) / T))) {
        b.life = 0;
        burst(b.x + b.w / 2, b.y + b.h / 2, b.kind === "fire" ? "#ffb347" : "#c9b18a", 6);
      }
      if (b.friendly) {
        for (const e of lv.ents) if (!e.dead && overlap(b, e)) { hurtFoe(e, b.kind === "fire" ? 2 : 1, Math.sign(b.vx)); b.life = 0; break; }
      } else if (overlap(b, p)) {
        const res = hurtPlayer(b.x - b.vx * 5, true, b);
        if (res !== "reflect") b.life = 0;
      }
    }
    s.proj = s.proj.filter((b) => b.life > 0 && b.y < VH + 40);

    // items
    for (const it of lv.items) {
      if (it.taken) continue;
      if (it.loose) {
        it.vy = Math.min(MAX_FALL, (it.vy || 0) + GRAV);
        it.x += it.vx || 0; it.y += it.vy;
        it.vx = (it.vx || 0) * 0.97;
        if (solid(Math.floor((it.x + 4) / T), Math.floor((it.y + 8) / T))) { it.y = Math.floor((it.y + 8) / T) * T - 8; it.vy = -it.vy * 0.4; if (Math.abs(it.vy) < 0.6) it.vy = 0; }
      }
      if (s.up.magnet) {
        const dx = p.x + 5 - it.x, dy = p.y + 7 - it.y, d = Math.hypot(dx, dy);
        if (d < 64 && d > 1) { it.x += (dx / d) * 3; it.y += (dy / d) * 3; }
      }
      if (overlap(p, { x: it.x, y: it.y, w: 8, h: 8 })) { it.taken = true; addCoins(1); SFX.coin(); }
    }
    lv.items = lv.items.filter((it) => !it.taken && it.y < VH + 40);

    // particles, toasts, camera
    for (const q of s.parts) { q.x += q.vx; q.y += q.vy; q.vy += 0.12; q.t--; }
    s.parts = s.parts.filter((q) => q.t > 0);
    for (const t of s.toasts) t.t--;
    s.toasts = s.toasts.filter((t) => t.t > 0).slice(-3);
    const target = p.x + p.w / 2 - VW * 0.4 + p.dir * 20;
    s.camX += (target - s.camX) * 0.12;
    s.camX = Math.max(0, Math.min(lv.W * T - VW, s.camX));

    for (const k in taps) taps[k] = false;
  }

  function updateFoe(e, p) {
    const dxp = p.x + p.w / 2 - (e.x + e.w / 2);
    if (e.type === "bat") {
      e.dir = Math.sign(dxp) || e.dir;
      const near = Math.abs(dxp) < 140;
      e.x += near ? e.dir * e.speed : Math.sin(e.t / 40) * 0.6;
      e.y = e.y0 + Math.sin(e.t / 14) * 14 + (near ? Math.max(-20, Math.min(20, p.y - e.y0)) * 0.4 : 0);
      return;
    }
    if (e.type === "archer") {
      e.dir = Math.sign(dxp) || -1;
      e.cd--;
      if (e.cd <= 0 && Math.abs(dxp) < 210) {
        e.cd = Math.max(70, 140 - s.level * 6);
        e.shoot = 12;
        s.proj.push({ kind: "arrow", x: e.x + e.w / 2 - 5, y: e.y + 5, w: 10, h: 3, vx: e.dir * 2.6, vy: 0, friendly: false, life: 160 });
        tone(800, 0.05, "triangle", 0.03, -300);
      }
      if (e.shoot > 0) e.shoot--;
      e.vy = Math.min(MAX_FALL, e.vy + GRAV);
      moveY(e);
      return;
    }
    if (e.type === "troll") {
      e.cd--;
      e.dir = Math.sign(dxp) || e.dir;
      if (e.state === "walk") {
        e.vx = e.dir * e.speed * (e.hp < e.maxHp / 2 ? 1.5 : 1);
        if (e.cd <= 0) {
          const pick = Math.random();
          if (pick < 0.5) { e.state = "jump"; e.vy = -7.5; e.vx = Math.max(-2.5, Math.min(2.5, dxp / 40)); }
          else {
            e.state = "throw"; e.cd = 40;
            const vx = Math.max(-3.5, Math.min(3.5, dxp / 45));
            s.proj.push({ kind: "rock", x: e.x + e.w / 2 - 5, y: e.y, w: 10, h: 10, vx, vy: -5, grav: true, friendly: false, life: 200 });
            if (e.hp < e.maxHp / 2) s.proj.push({ kind: "rock", x: e.x + e.w / 2 - 5, y: e.y, w: 10, h: 10, vx: vx * 0.6, vy: -6, grav: true, friendly: false, life: 200 });
          }
        }
      } else if (e.state === "throw") {
        e.vx = 0;
        if (e.cd <= 0) { e.state = "walk"; e.cd = 90 + Math.random() * 60; }
      }
      e.vy = Math.min(MAX_FALL, e.vy + GRAV);
      moveX(e); moveY(e);
      if (e.state === "jump" && e.onGround && e.vy === 0 && e.t > 5) {
        e.state = "walk"; e.cd = 100 + Math.random() * 60;
        SFX.door();
        burst(e.x + e.w / 2, e.y + e.h, "#c9b18a", 14, 3);
        // shockwave rocks along the ground
        for (const d of [-1, 1]) s.proj.push({ kind: "wave", x: e.x + e.w / 2 - 5 + d * 12, y: e.y + e.h - 8, w: 10, h: 8, vx: d * 2.2, vy: 0, friendly: false, life: 70 });
      }
      return;
    }
    // walkers: slime, skeleton
    if (Math.abs(e.vx) > e.speed + 0.1) e.vx *= 0.85;
    else e.vx = e.dir * e.speed * (e.type === "skeleton" && Math.abs(dxp) < 100 ? 1.6 : 1);
    if (e.type === "skeleton" && Math.abs(dxp) < 100) e.dir = Math.sign(dxp) || e.dir;
    e.vy = Math.min(MAX_FALL, e.vy + GRAV);
    moveX(e);
    moveY(e);
    if (e.wall) e.dir *= -1;
    if (e.onGround) {
      // turn at ledges
      const ahead = Math.floor((e.dir > 0 ? e.x + e.w + 1 : e.x - 1) / T);
      const below = Math.floor((e.y + e.h + 1) / T);
      if (!solid(ahead, below) || tileAt(ahead, below - 1) === SPIKE) e.dir *= -1;
    }
    if (e.y > VH + 20) e.dead = true;
  }

  // ---------------- drawing ----------------
  function rect(x, y, w, h, c) { ctx.fillStyle = c; ctx.fillRect(Math.round(x), Math.round(y), w, h); }

  function drawBg() {
    const b = biome();
    const gr = ctx.createLinearGradient(0, 0, 0, VH);
    gr.addColorStop(0, b.sky[0]); gr.addColorStop(1, b.sky[1]);
    ctx.fillStyle = gr; ctx.fillRect(0, 0, VW, VH);
    // stars in dark realms
    const dark = b.name === "Crystal Hollows" || b.name === "Ember Keep";
    if (dark) for (let i = 0; i < 40; i++) {
      const sx = ((i * 97 - s.camX * 0.05) % VW + VW) % VW, sy = (i * 53) % 120;
      rect(sx, sy, 1, 1, i % 3 ? "#ffffff66" : "#ffffffcc");
    } else for (let i = 0; i < 5; i++) {
      const cxp = ((i * 130 - s.camX * 0.15) % (VW + 80) + VW + 80) % (VW + 80) - 40, cy = 20 + (i * 37) % 50;
      ctx.fillStyle = "#ffffffcc";
      ctx.fillRect(cxp, cy, 34, 8); ctx.fillRect(cxp + 6, cy - 5, 18, 6); ctx.fillRect(cxp + 20, cy - 3, 10, 4);
    }
    // far hills
    for (let layer = 0; layer < 2; layer++) {
      const par = layer ? 0.45 : 0.2, base = layer ? 170 : 140, amp = layer ? 22 : 36;
      ctx.fillStyle = layer ? b.hill2 : b.hill;
      ctx.beginPath(); ctx.moveTo(0, VH);
      for (let x = 0; x <= VW; x += 4) {
        const wx = x + s.camX * par;
        const y = base - Math.abs(Math.sin(wx / (layer ? 70 : 110))) * amp - Math.sin(wx / 23) * 4;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(VW, VH); ctx.fill();
      if (layer === 0) {
        // distant castle
        const cxp = ((600 - s.camX * par) % 900 + 900) % 900 - 100;
        ctx.fillStyle = b.hill2;
        ctx.fillRect(cxp, 92, 40, 40); ctx.fillRect(cxp - 6, 80, 12, 52); ctx.fillRect(cxp + 34, 80, 12, 52); ctx.fillRect(cxp + 14, 70, 12, 30);
        for (let i = 0; i < 3; i++) { ctx.fillRect(cxp - 6 + i * 5, 76, 3, 4); ctx.fillRect(cxp + 34 + i * 5, 76, 3, 4); }
        ctx.fillRect(cxp + 19, 58, 2, 12); rect(cxp + 21, 58, 7, 4, "#f5a524");
      }
    }
  }

  function drawTiles() {
    const b = biome(), lv = s.lv;
    const x0 = Math.floor(s.camX / T), x1 = Math.min(lv.W - 1, x0 + Math.ceil(VW / T) + 1);
    for (let ty = 0; ty < ROWS; ty++) for (let tx = x0; tx <= x1; tx++) {
      const t = lv.grid[ty][tx];
      if (!t) continue;
      const x = tx * T - Math.round(s.camX), y = ty * T;
      if (t === GROUND) {
        const top = ty === 0 || lv.grid[ty - 1][tx] === AIR || lv.grid[ty - 1][tx] === SPIKE;
        rect(x, y, T, T, b.dirt);
        rect(x + ((tx * 7 + ty * 3) % 11), y + ((tx * 5 + ty * 9) % 12) + 2, 3, 2, b.dirt2);
        rect(x + ((tx * 3 + ty * 11) % 9) + 4, y + ((tx * 13 + ty) % 10) + 3, 2, 2, b.dirt2);
        if (top) { rect(x, y, T, 4, b.top); rect(x + (tx % 3) * 4, y + 4, 3, 2, b.top); }
      } else if (t === BRICK || t === USED) {
        rect(x, y, T, T, t === USED ? "#6b6258" : b.brick);
        rect(x, y + 7, T, 1, "#00000055"); rect(x, y + 15, T, 1, "#00000055");
        rect(x + 7, y, 1, 7, "#00000055"); rect(x + 3, y + 8, 1, 7, "#00000055"); rect(x + 12, y + 8, 1, 7, "#00000055");
        rect(x, y, T, 1, "#ffffff33");
      } else if (t === RUNE) {
        const glow = 0.6 + Math.sin(s.frame / 10) * 0.4;
        rect(x, y, T, T, "#4b2b8a");
        rect(x + 1, y + 1, T - 2, T - 2, "#6a3fc4");
        ctx.globalAlpha = glow;
        rect(x + 7, y + 3, 2, 10, "#e6d4ff"); rect(x + 4, y + 5, 8, 2, "#e6d4ff"); rect(x + 5, y + 10, 6, 2, "#e6d4ff");
        ctx.globalAlpha = 1;
      } else if (t === DOOR) {
        rect(x + 2, y, 12, T, "#3a2466");
        rect(x + 3, y, 2, T, "#5c3aa0"); rect(x + 11, y, 2, T, "#5c3aa0");
        ctx.globalAlpha = 0.5 + Math.sin(s.frame / 8 + ty) * 0.3;
        rect(x + 7, y + 4, 2, 8, "#d7b8ff");
        ctx.globalAlpha = 1;
      } else if (t === SPIKE) {
        for (let i = 0; i < 4; i++) {
          ctx.fillStyle = "#cfd6de";
          ctx.beginPath(); ctx.moveTo(x + i * 4, y + T); ctx.lineTo(x + i * 4 + 2, y + 6); ctx.lineTo(x + i * 4 + 4, y + T); ctx.fill();
        }
      }
    }
  }

  function drawMarks() {
    for (const m of s.lv.marks) {
      const x = m.x - Math.round(s.camX), y = m.y;
      if (x < -40 || x > VW + 40) continue;
      if (m.type === "check") {
        rect(x + 2, y - 30, 2, 30, "#5a4636");
        const wave = Math.sin(s.frame / 8) * 1.5;
        rect(x + 4, y - 30 + wave, 12, 8, m.lit ? "#f5a524" : "#7d8590");
        rect(x + 8, y - 28 + wave, 4, 4, m.lit ? "#fff3d6" : "#a8b0ba");
      } else if (m.type === "stone") {
        rect(x - 2, y - 22, 16, 22, "#596273");
        rect(x, y - 26, 12, 4, "#596273");
        rect(x, y - 22, 12, 20, "#6e788b");
        const g = m.solved ? "#8a8f99" : `rgba(190,150,255,${0.6 + Math.sin(s.frame / 9) * 0.4})`;
        rect(x + 5, y - 19, 2, 12, g); rect(x + 2, y - 15, 8, 2, g); rect(x + 3, y - 9, 6, 2, g);
        if (!m.solved) { ctx.fillStyle = "#e6d4ff"; ctx.font = "bold 8px monospace"; ctx.fillText("?", x + 3, y - 30 + Math.sin(s.frame / 10) * 2); }
      } else if (m.type === "exit") {
        // portal arch
        rect(x - 4, y - 40, 4, 40, "#8c8c8c"); rect(x + 20, y - 40, 4, 40, "#8c8c8c"); rect(x - 4, y - 44, 28, 6, "#8c8c8c");
        for (let i = 0; i < 6; i++) {
          ctx.fillStyle = `hsla(${(s.frame * 3 + i * 40) % 360},90%,65%,0.55)`;
          ctx.fillRect(x, y - 38 + i * 6, 20, 6);
        }
      }
    }
  }

  function drawItems() {
    for (const it of s.lv.items) {
      const x = it.x - Math.round(s.camX), y = it.y + (it.loose ? 0 : Math.sin(s.frame / 12 + it.x) * 1.5);
      if (x < -10 || x > VW + 10) continue;
      const w = Math.abs(Math.cos(s.frame / 15 + it.x / 30)) * 6 + 2;
      rect(x + 4 - w / 2, y, w, 8, "#f5c542");
      rect(x + 4 - w / 2 + 1, y + 1, Math.max(1, w - 3), 2, "#fff2a8");
    }
  }

  function drawPlayer() {
    const p = s.p;
    if (p.inv > 0 && Math.floor(p.inv / 4) % 2 === 0) return;
    const x = Math.round(p.x - s.camX), y = Math.round(p.y), d = p.dir;
    const step = p.onGround && Math.abs(p.vx) > 0.2 ? Math.floor(p.walk / 6) % 2 : 0;
    // cape
    rect(d > 0 ? x - 2 : x + p.w - 1, y + 5 + (step ? 1 : 0), 3, 8, "#2f6fd6");
    // legs
    rect(x + 2, y + 11, 3, 3 - step, "#3b3f46"); rect(x + 6, y + 11, 3, 2 + step, "#3b3f46");
    // body armor
    rect(x + 1, y + 5, 9, 7, "#c7ced8"); rect(x + 1, y + 9, 9, 1, "#8d97a5");
    rect(x + 4, y + 6, 3, 3, "#2f6fd6");
    // helmet
    rect(x + 1, y, 9, 6, "#dfe5ec"); rect(d > 0 ? x + 5 : x + 1, y + 2, 5, 2, "#1a1d22");
    rect(x + 3, y - 3, 4, 3, "#e0453a"); rect(x + (d > 0 ? 1 : 6), y - 4, 4, 2, "#e0453a");
    // shield
    if (p.shield) {
      const sx = d > 0 ? x + p.w : x - 5;
      rect(sx, y + 1, 5, 13, "#8c5a2b"); rect(sx + 1, y + 2, 3, 11, "#d9a441"); rect(sx + 2, y + 4, 1, 7, "#8c5a2b");
    } else {
      rect(d > 0 ? x - 1 : x + p.w - 3, y + 6, 4, 6, "#d9a441");
    }
    // sword
    if (p.atk > 0) {
      const reach = 14 + (s.up.long || 0) * 7;
      const ph = p.atk / 14;
      ctx.globalAlpha = 0.5;
      ctx.fillStyle = "#ffffff";
      ctx.beginPath();
      const cx = d > 0 ? x + p.w : x, cy = y + 7;
      ctx.arc(cx, cy, reach, d > 0 ? -1.3 + (1 - ph) * 0.5 : Math.PI - 0.3, d > 0 ? 0.3 : Math.PI + 1.3 - (1 - ph) * 0.5);
      ctx.lineTo(cx, cy); ctx.fill();
      ctx.globalAlpha = 1;
      rect(d > 0 ? x + p.w : x - reach, y + 6, reach, 2, "#eef3f8");
      rect(d > 0 ? x + p.w - 1 : x - 1, y + 4, 2, 6, "#8c5a2b");
    } else if (!p.shield) {
      rect(d > 0 ? x + p.w - 1 : x, y + 3, 1, 9, "#eef3f8");
    }
  }

  function drawFoe(e) {
    const x = Math.round(e.x - s.camX), y = Math.round(e.y), b = biome();
    if (x < -40 || x > VW + 40) return;
    const fl = e.flash > 0 && e.flash % 4 < 2;
    if (e.type === "slime") {
      const sq = Math.sin(e.t / 6) * 1.5;
      rect(x, y + 3 - sq, e.w, e.h - 3 + sq, fl ? "#fff" : b.foe);
      rect(x + 2, y + 1 - sq, e.w - 4, 3, fl ? "#fff" : b.foe);
      rect(x + (e.dir > 0 ? 6 : 2), y + 4 - sq, 2, 2, "#1a1d22"); rect(x + (e.dir > 0 ? 9 : 5), y + 4 - sq, 2, 2, "#1a1d22");
    } else if (e.type === "skeleton") {
      const c = fl ? "#ff6b6b" : "#e9e4d6";
      rect(x + 1, y, 8, 6, c); rect(x + (e.dir > 0 ? 5 : 2), y + 2, 2, 2, "#1a1d22");
      rect(x + 3, y + 6, 4, 6, c); rect(x + 2, y + 7, 6, 1, "#9b9384"); rect(x + 2, y + 9, 6, 1, "#9b9384");
      const st = Math.floor(e.t / 8) % 2;
      rect(x + 2, y + 12, 2, 4 - st, c); rect(x + 6, y + 12, 2, 3 + st, c);
      rect(e.dir > 0 ? x + 9 : x - 4, y + 5, 5, 1, "#9aa3ad");
      rect(e.dir > 0 ? x - 2 : x + 8, y + 6, 4, 5, "#7a5230");
    } else if (e.type === "bat") {
      const f = Math.floor(e.t / 5) % 2;
      const c = fl ? "#fff" : "#5b3d7a";
      rect(x + 3, y + 1, 6, 6, c);
      rect(x - 2, y + (f ? 0 : 3), 6, 3, c); rect(x + 8, y + (f ? 0 : 3), 6, 3, c);
      rect(x + 4, y + 3, 1, 1, "#ffdf5e"); rect(x + 7, y + 3, 1, 1, "#ffdf5e");
    } else if (e.type === "archer") {
      const c = fl ? "#fff" : "#4f8a3c";
      rect(x + 1, y, 8, 6, "#6c9e4f"); rect(x + (e.dir > 0 ? 5 : 2), y + 2, 2, 2, "#ffeb3b");
      rect(x, y - 1, 10, 2, "#3e6b2e");
      rect(x + 1, y + 6, 8, 6, c);
      rect(x + 2, y + 12, 2, 3, "#3b2a1f"); rect(x + 6, y + 12, 2, 3, "#3b2a1f");
      const bx = e.dir > 0 ? x + 9 : x - 2;
      rect(bx, y + 3, 2, 10, "#8c5a2b");
      if (e.shoot > 0) rect(e.dir > 0 ? bx - 6 : bx + 2, y + 7, 6, 1, "#ddd");
    } else if (e.type === "troll") {
      const c = fl ? "#fff" : "#6d8f4e";
      rect(x + 2, y + 6, 24, 18, c);
      rect(x + 5, y, 18, 10, c);
      rect(x + 5, y - 2, 4, 3, "#3d5a2a"); rect(x + 19, y - 2, 4, 3, "#3d5a2a"); // leafy horns
      rect(x + (e.dir > 0 ? 15 : 7), y + 3, 3, 3, "#ffdf5e"); rect(x + (e.dir > 0 ? 20 : 12), y + 3, 3, 3, "#ffdf5e");
      rect(x + 9, y + 8, 10, 2, "#2c3a1e"); rect(x + 10, y + 7, 2, 2, "#fff"); rect(x + 16, y + 7, 2, 2, "#fff");
      rect(x + 4, y + 14, 20, 3, "#5a3a22");
      const st = Math.floor(e.t / 10) % 2;
      rect(x + 4, y + 24, 7, 6 - st, "#4f6b38"); rect(x + 17, y + 24, 7, 5 + st, "#4f6b38");
      rect(e.dir > 0 ? x + 24 : x - 4, y + 8, 8, 4, c);
      // health bar
      rect(VW / 2 - 80, VH - 14, 160, 6, "#00000088");
      rect(VW / 2 - 79, VH - 13, 158 * Math.max(0, e.hp / e.maxHp), 4, "#ff6b3d");
    }
  }

  function drawProj() {
    for (const b of s.proj) {
      const x = Math.round(b.x - s.camX), y = Math.round(b.y);
      if (b.kind === "fire") {
        rect(x, y, 8, 8, "#ff7a1a"); rect(x + 2, y + 2, 4, 4, "#ffe08a");
      } else if (b.kind === "arrow") {
        rect(x, y + 1, 10, 1, b.friendly ? "#8fe3ff" : "#e7d7b5");
        rect(b.vx > 0 ? x + 8 : x, y, 2, 3, "#cfd6de");
        rect(b.vx > 0 ? x : x + 8, y, 2, 3, "#e0453a");
      } else if (b.kind === "rock" || b.kind === "wave") {
        rect(x, y, b.w, b.h, "#8a7a66"); rect(x + 2, y + 2, 3, 3, "#a89880");
      }
    }
  }

  function drawHud() {
    const p = s.p;
    for (let i = 0; i < p.maxHp; i++) {
      const x = 6 + i * 12, y = 6, full = i < p.hp;
      const c = full ? "#ff4d5e" : "#3a2a2e";
      rect(x, y + 1, 4, 4, c); rect(x + 5, y + 1, 4, 4, c); rect(x + 1, y + 4, 7, 3, c); rect(x + 3, y + 7, 3, 2, c);
      if (full) rect(x + 1, y + 2, 2, 1, "#ffb3bb");
    }
    for (let i = 0; i < p.maxMana; i++) {
      const x = 6 + i * 10, y = 19, c = i < p.mana ? "#5fd0ff" : "#1d3340";
      rect(x + 3, y, 2, 8, c); rect(x + 1, y + 2, 6, 4, c);
    }
    rect(6, 32, 8, 8, "#f5c542"); rect(7, 33, 3, 2, "#fff2a8");
    ctx.fillStyle = "#fff"; ctx.font = "bold 9px monospace";
    ctx.fillText(`× ${p.coins}`, 17, 40);
    const label = s.lv.boss ? `REALM ${s.level} · BOSS` : `REALM ${s.level}`;
    ctx.textAlign = "right";
    ctx.fillStyle = "#00000066"; ctx.fillText(label, VW - 5, 15);
    ctx.fillStyle = "#fff"; ctx.fillText(label, VW - 6, 14);
    ctx.font = "8px monospace"; ctx.fillStyle = "#ffffffaa"; ctx.fillText(biome().name, VW - 6, 25);
    // progress bar
    const prog = Math.min(1, p.x / ((s.lv.W - 5) * T));
    rect(VW - 66, 30, 60, 3, "#00000066"); rect(VW - 66, 30, 60 * prog, 3, "#f5a524");
    ctx.textAlign = "center";
    s.toasts.forEach((t, i) => {
      ctx.globalAlpha = Math.min(1, t.t / 30);
      ctx.font = "bold 9px monospace";
      const w = ctx.measureText(t.text).width + 12, y = 58 + i * 15;
      rect(VW / 2 - w / 2, y - 10, w, 14, "#000000aa");
      ctx.fillStyle = t.color; ctx.fillText(t.text, VW / 2, y);
    });
    ctx.globalAlpha = 1; ctx.textAlign = "left";
    if (s.paused) {
      rect(0, 0, VW, VH, "#00000088");
      ctx.textAlign = "center"; ctx.fillStyle = "#fff"; ctx.font = "bold 16px monospace";
      ctx.fillText("PAUSED", VW / 2, VH / 2); ctx.font = "8px monospace"; ctx.fillText("press P or tap Pause to keep going", VW / 2, VH / 2 + 14);
      ctx.textAlign = "left";
    }
  }

  function draw() {
    ctx.setTransform(SCALE, 0, 0, SCALE, 0, 0);
    ctx.imageSmoothingEnabled = false;
    if (!s.lv) { rect(0, 0, VW, VH, "#0b0d10"); return; }
    drawBg();
    drawMarks();
    drawTiles();
    drawItems();
    for (const e of s.lv.ents) drawFoe(e);
    drawPlayer();
    drawProj();
    for (const q of s.parts) { ctx.globalAlpha = Math.min(1, q.t / 15); rect(q.x - s.camX, q.y, 2, 2, q.color); }
    ctx.globalAlpha = 1;
    drawHud();
  }

  // ---------------- loop & input ----------------
  let raf = 0, last = 0, acc = 0;
  function loop(t) {
    raf = requestAnimationFrame(loop);
    const dt = Math.min(100, t - (last || t));
    last = t;
    if (s.running && !s.paused && !s.blocked) {
      acc += dt;
      let n = 0;
      while (acc >= 1000 / 60 && n < 5) { update(); acc -= 1000 / 60; n++; if (!s.running || s.blocked) break; }
    } else acc = 0;
    draw();
  }
  raf = requestAnimationFrame(loop);

  const KEYMAP = {
    ArrowLeft: "left", KeyA: "left", ArrowRight: "right", KeyD: "right", ArrowUp: "jump", KeyW: "jump", Space: "jump",
    KeyJ: "attack", KeyZ: "attack", KeyK: "shield", KeyX: "shield", ArrowDown: "shield", KeyS: "shield", KeyL: "magic", KeyC: "magic",
  };
  const kd = (ev) => {
    if (ev.target && /INPUT|TEXTAREA|BUTTON/.test(ev.target.tagName) && ev.code === "Space") return;
    if ((ev.code === "KeyP" || ev.code === "Escape") && s.running && !s.blocked) { s.paused = !s.paused; ev.preventDefault(); return; }
    const k = KEYMAP[ev.code];
    if (k) { if (!ev.repeat) taps[k] = true; keys[k] = true; if (s.running) ev.preventDefault(); }
  };
  const ku = (ev) => { const k = KEYMAP[ev.code]; if (k) keys[k] = false; };
  const blur = () => { for (const k in keys) keys[k] = false; if (s.running && !s.blocked) s.paused = true; };
  window.addEventListener("keydown", kd);
  window.addEventListener("keyup", ku);
  window.addEventListener("blur", blur);

  return {
    start: startRun,
    setKey: (k, v) => { if (v && !keys[k]) taps[k] = true; keys[k] = v; },
    togglePause: () => { if (s.running && !s.blocked) s.paused = !s.paused; },
    get state() { return s; },
    destroy() {
      cancelAnimationFrame(raf);
      window.removeEventListener("keydown", kd);
      window.removeEventListener("keyup", ku);
      window.removeEventListener("blur", blur);
    },
  };
}
