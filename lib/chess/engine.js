// Claude's chess engine: 10x12 mailbox move generator, alpha-beta search with
// quiescence, piece-square evaluation. Runs in a Web Worker (see engine.worker.js).
// chess.js still owns the game rules in the UI; this file only picks moves.

const OFF = 7;
const MATE = 100000;
const INF = 1000000;
const TIMEOUT = "timeout";

const KNIGHT = [21, 19, 12, 8, -21, -19, -12, -8];
const KING = [1, -1, 10, -10, 11, 9, -11, -9];
const DIAG = [11, 9, -11, -9];
const ORTHO = [1, -1, 10, -10];

const VALUE = [0, 100, 320, 330, 500, 900, 0];

// Piece-square tables, a8..h8 first (white's view). Simplified evaluation function.
const PST = [
  null,
  [0, 0, 0, 0, 0, 0, 0, 0, 50, 50, 50, 50, 50, 50, 50, 50, 10, 10, 20, 30, 30, 20, 10, 10, 5, 5, 10, 25, 25, 10, 5, 5, 0, 0, 0, 20, 20, 0, 0, 0, 5, -5, -10, 0, 0, -10, -5, 5, 5, 10, 10, -20, -20, 10, 10, 5, 0, 0, 0, 0, 0, 0, 0, 0],
  [-50, -40, -30, -30, -30, -30, -40, -50, -40, -20, 0, 0, 0, 0, -20, -40, -30, 0, 10, 15, 15, 10, 0, -30, -30, 5, 15, 20, 20, 15, 5, -30, -30, 0, 15, 20, 20, 15, 0, -30, -30, 5, 10, 15, 15, 10, 5, -30, -40, -20, 0, 5, 5, 0, -20, -40, -50, -40, -30, -30, -30, -30, -40, -50],
  [-20, -10, -10, -10, -10, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 10, 10, 5, 0, -10, -10, 5, 5, 10, 10, 5, 5, -10, -10, 0, 10, 10, 10, 10, 0, -10, -10, 10, 10, 10, 10, 10, 10, -10, -10, 5, 0, 0, 0, 0, 5, -10, -20, -10, -10, -10, -10, -10, -10, -20],
  [0, 0, 0, 0, 0, 0, 0, 0, 5, 10, 10, 10, 10, 10, 10, 5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, -5, 0, 0, 0, 0, 0, 0, -5, 0, 0, 0, 5, 5, 0, 0, 0],
  [-20, -10, -10, -5, -5, -10, -10, -20, -10, 0, 0, 0, 0, 0, 0, -10, -10, 0, 5, 5, 5, 5, 0, -10, -5, 0, 5, 5, 5, 5, 0, -5, 0, 0, 5, 5, 5, 5, 0, -5, -10, 5, 5, 5, 5, 5, 0, -10, -10, 0, 5, 0, 0, 0, 0, -10, -20, -10, -10, -5, -5, -10, -10, -20],
  [-30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -30, -40, -40, -50, -50, -40, -40, -30, -20, -30, -30, -40, -40, -30, -30, -20, -10, -20, -20, -20, -20, -20, -20, -10, 20, 20, 0, 0, 0, 0, 20, 20, 20, 30, 10, 0, 0, 10, 30, 20],
];
const KING_END = [-50, -40, -30, -20, -20, -30, -40, -50, -30, -20, -10, 0, 0, -10, -20, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 30, 40, 40, 30, -10, -30, -30, -10, 20, 30, 30, 20, -10, -30, -30, -30, 0, 0, 0, 0, -30, -30, -50, -30, -30, -30, -30, -30, -30, -50];
const PHASE = [0, 0, 1, 1, 2, 4, 0];

// Castling rights lost when a piece leaves or lands on these squares.
const CASTLE_MASK = new Int8Array(120).fill(15);
CASTLE_MASK[21] = 13; CASTLE_MASK[25] = 12; CASTLE_MASK[28] = 14;
CASTLE_MASK[91] = 7; CASTLE_MASK[95] = 3; CASTLE_MASK[98] = 11;

const PIECE_CHARS = " pnbrqk";

export const toIndex = (sq) => 21 + (sq.charCodeAt(0) - 97) + 10 * (sq.charCodeAt(1) - 49);
export const toSquare = (i) => String.fromCharCode(96 + (i % 10)) + (Math.floor(i / 10) - 1);

// Move = from | to<<7 | promo<<14 | flag<<17. Flags: 1 en passant, 2 castle, 3 double push.
const encode = (from, to, promo = 0, flag = 0) => from | (to << 7) | (promo << 14) | (flag << 17);
const mFrom = (m) => m & 127;
const mTo = (m) => (m >> 7) & 127;
const mPromo = (m) => (m >> 14) & 7;
const mFlag = (m) => (m >> 17) & 3;

export class Position {
  constructor(fen) {
    this.b = new Int8Array(120).fill(OFF);
    this.kings = [0, 0];
    this.hist = [];
    const [rows, side, castle, ep] = fen.split(" ");
    rows.split("/").forEach((row, i) => {
      let f = 0;
      for (const ch of row) {
        if (ch >= "1" && ch <= "8") {
          for (let k = 0; k < +ch; k++) this.b[21 + f++ + 10 * (7 - i)] = 0;
          continue;
        }
        const t = PIECE_CHARS.indexOf(ch.toLowerCase());
        const sq = 21 + f++ + 10 * (7 - i);
        this.b[sq] = ch === ch.toLowerCase() ? -t : t;
        if (t === 6) this.kings[ch === "K" ? 0 : 1] = sq;
      }
    });
    this.side = side === "b" ? -1 : 1;
    this.castle =
      (castle.includes("K") ? 1 : 0) | (castle.includes("Q") ? 2 : 0) | (castle.includes("k") ? 4 : 0) | (castle.includes("q") ? 8 : 0);
    this.ep = ep && ep !== "-" ? toIndex(ep) : 0;
  }

  attacked(sq, by) {
    const b = this.b;
    if (b[sq - 10 * by + 1] === by || b[sq - 10 * by - 1] === by) return true;
    for (const d of KNIGHT) if (b[sq + d] === 2 * by) return true;
    for (const d of KING) if (b[sq + d] === 6 * by) return true;
    for (const d of DIAG) {
      let t = sq + d;
      while (b[t] === 0) t += d;
      if (b[t] === 3 * by || b[t] === 5 * by) return true;
    }
    for (const d of ORTHO) {
      let t = sq + d;
      while (b[t] === 0) t += d;
      if (b[t] === 4 * by || b[t] === 5 * by) return true;
    }
    return false;
  }

  inCheck() {
    return this.attacked(this.kings[this.side > 0 ? 0 : 1], -this.side);
  }

  // Pseudo-legal moves. Legality is checked after make() via leftInCheck().
  generate(capturesOnly = false) {
    const b = this.b;
    const s = this.side;
    const out = [];
    const addPawn = (from, to, flag) => {
      const r = Math.floor(to / 10);
      if (r === 9 || r === 2) {
        out.push(encode(from, to, 5, flag));
        if (!capturesOnly) for (const p of [2, 3, 4]) out.push(encode(from, to, p, flag));
      } else out.push(encode(from, to, 0, flag));
    };
    for (let sq = 21; sq <= 98; sq++) {
      const p = b[sq];
      if (p === OFF || p * s <= 0) continue;
      const t = p * s;
      if (t === 1) {
        const dir = 10 * s;
        const to = sq + dir;
        const promoRank = Math.floor(to / 10) === (s > 0 ? 9 : 2);
        if (b[to] === 0) {
          if (!capturesOnly || promoRank) addPawn(sq, to, 0);
          const startRank = Math.floor(sq / 10) === (s > 0 ? 3 : 8);
          if (!capturesOnly && startRank && b[to + dir] === 0) out.push(encode(sq, to + dir, 0, 3));
        }
        for (const d of [dir + 1, dir - 1]) {
          const c = b[sq + d];
          if (c !== OFF && c * s < 0) addPawn(sq, sq + d, 0);
          else if (sq + d === this.ep) out.push(encode(sq, sq + d, 0, 1));
        }
      } else if (t === 2 || t === 6) {
        for (const d of t === 2 ? KNIGHT : KING) {
          const c = b[sq + d];
          if (c === OFF) continue;
          if (c === 0 ? !capturesOnly : c * s < 0) out.push(encode(sq, sq + d));
        }
        if (t === 6 && !capturesOnly) this.castles(sq, out);
      } else {
        const dirs = t === 3 ? DIAG : t === 4 ? ORTHO : KING;
        for (const d of dirs) {
          let to = sq + d;
          while (b[to] === 0) {
            if (!capturesOnly) out.push(encode(sq, to));
            to += d;
          }
          if (b[to] !== OFF && b[to] * s < 0) out.push(encode(sq, to));
        }
      }
    }
    return out;
  }

  castles(sq, out) {
    const b = this.b;
    if (this.side > 0 && sq === 25) {
      if (this.castle & 1 && b[26] === 0 && b[27] === 0 && b[28] === 4 && !this.attacked(25, -1) && !this.attacked(26, -1) && !this.attacked(27, -1))
        out.push(encode(25, 27, 0, 2));
      if (this.castle & 2 && b[24] === 0 && b[23] === 0 && b[22] === 0 && b[21] === 4 && !this.attacked(25, -1) && !this.attacked(24, -1) && !this.attacked(23, -1))
        out.push(encode(25, 23, 0, 2));
    } else if (this.side < 0 && sq === 95) {
      if (this.castle & 4 && b[96] === 0 && b[97] === 0 && b[98] === -4 && !this.attacked(95, 1) && !this.attacked(96, 1) && !this.attacked(97, 1))
        out.push(encode(95, 97, 0, 2));
      if (this.castle & 8 && b[94] === 0 && b[93] === 0 && b[92] === 0 && b[91] === -4 && !this.attacked(95, 1) && !this.attacked(94, 1) && !this.attacked(93, 1))
        out.push(encode(95, 93, 0, 2));
    }
  }

  make(m) {
    const b = this.b;
    const s = this.side;
    const from = mFrom(m), to = mTo(m), promo = mPromo(m), flag = mFlag(m);
    const p = b[from];
    let cap = b[to];
    this.hist.push(cap, this.castle, this.ep);
    b[to] = promo ? promo * s : p;
    b[from] = 0;
    if (flag === 1) {
      const capSq = to - 10 * s;
      cap = b[capSq];
      b[capSq] = 0;
      this.hist[this.hist.length - 3] = cap;
    } else if (flag === 2) {
      const [rf, rt] = to === 27 ? [28, 26] : to === 23 ? [21, 24] : to === 97 ? [98, 96] : [91, 94];
      b[rt] = b[rf];
      b[rf] = 0;
    }
    if (p * s === 6) this.kings[s > 0 ? 0 : 1] = to;
    this.castle &= CASTLE_MASK[from] & CASTLE_MASK[to];
    this.ep = flag === 3 ? from + 10 * s : 0;
    this.side = -s;
  }

  undo(m) {
    const b = this.b;
    const s = (this.side = -this.side);
    const from = mFrom(m), to = mTo(m), promo = mPromo(m), flag = mFlag(m);
    this.ep = this.hist.pop();
    this.castle = this.hist.pop();
    const cap = this.hist.pop();
    b[from] = promo ? s : b[to];
    if (flag === 1) {
      b[to] = 0;
      b[to - 10 * s] = cap;
    } else b[to] = cap;
    if (flag === 2) {
      const [rf, rt] = to === 27 ? [28, 26] : to === 23 ? [21, 24] : to === 97 ? [98, 96] : [91, 94];
      b[rf] = b[rt];
      b[rt] = 0;
    }
    if (b[from] * s === 6) this.kings[s > 0 ? 0 : 1] = from;
  }

  // After make(): did the side that just moved leave its own king in check?
  leftInCheck() {
    return this.attacked(this.kings[this.side > 0 ? 1 : 0], this.side);
  }

  legalMoves() {
    return this.generate().filter((m) => {
      this.make(m);
      const bad = this.leftInCheck();
      this.undo(m);
      return !bad;
    });
  }

  // Score from the side to move's point of view, in centipawns.
  evaluate() {
    const b = this.b;
    let score = 0, phase = 0, wb = 0, bb = 0;
    for (let sq = 21; sq <= 98; sq++) {
      const p = b[sq];
      if (p === 0 || p === OFF) continue;
      const t = p > 0 ? p : -p;
      phase += PHASE[t];
      if (t === 3) p > 0 ? wb++ : bb++;
    }
    const end = phase <= 6;
    for (let sq = 21; sq <= 98; sq++) {
      const p = b[sq];
      if (p === 0 || p === OFF) continue;
      const t = p > 0 ? p : -p;
      const f = (sq % 10) - 1;
      const r = Math.floor(sq / 10) - 2;
      const idx = p > 0 ? (7 - r) * 8 + f : r * 8 + f;
      const v = VALUE[t] + (t === 6 && end ? KING_END[idx] : PST[t][idx]);
      score += p > 0 ? v : -v;
    }
    if (wb >= 2) score += 30;
    if (bb >= 2) score -= 30;
    return score * this.side;
  }

  orderScore(m) {
    const victim = mFlag(m) === 1 ? 1 : Math.abs(this.b[mTo(m)]);
    const attacker = Math.abs(this.b[mFrom(m)]);
    let s = victim ? 10000 + 10 * VALUE[victim] - VALUE[attacker] : 0;
    if (mPromo(m)) s += 9000 + VALUE[mPromo(m)];
    return s;
  }

  order(moves) {
    const scored = moves.map((m) => [this.orderScore(m), m]);
    scored.sort((a, b) => b[0] - a[0]);
    return scored.map((x) => x[1]);
  }
}

class Searcher {
  constructor(pos, cfg, deadline) {
    this.pos = pos;
    this.quiesce = cfg.quiesce;
    this.deadline = deadline;
    this.nodes = 0;
  }

  tick() {
    if ((++this.nodes & 2047) === 0 && Date.now() > this.deadline) throw TIMEOUT;
  }

  search(depth, alpha, beta, ply) {
    this.tick();
    const pos = this.pos;
    const check = pos.inCheck();
    if (check && ply < 16) depth++;
    if (depth <= 0) return this.quiesce ? this.qsearch(alpha, beta, ply) : pos.evaluate();
    let legal = 0;
    for (const m of pos.order(pos.generate())) {
      pos.make(m);
      if (pos.leftInCheck()) {
        pos.undo(m);
        continue;
      }
      legal++;
      const score = -this.search(depth - 1, -beta, -alpha, ply + 1);
      pos.undo(m);
      if (score >= beta) return score;
      if (score > alpha) alpha = score;
    }
    if (!legal) return check ? -MATE + ply : 0;
    return alpha;
  }

  qsearch(alpha, beta, ply) {
    this.tick();
    const pos = this.pos;
    const stand = pos.evaluate();
    if (stand >= beta) return stand;
    if (stand > alpha) alpha = stand;
    if (ply > 24) return alpha;
    for (const m of pos.order(pos.generate(true))) {
      pos.make(m);
      if (pos.leftInCheck()) {
        pos.undo(m);
        continue;
      }
      const score = -this.qsearch(-beta, -alpha, ply + 1);
      pos.undo(m);
      if (score >= beta) return score;
      if (score > alpha) alpha = score;
    }
    return alpha;
  }
}

const toResult = (m, score, depth, nodes) => ({
  from: toSquare(mFrom(m)),
  to: toSquare(mTo(m)),
  promotion: mPromo(m) ? PIECE_CHARS[mPromo(m)] : undefined,
  score,
  depth,
  nodes,
});

// cfg: { depth, time (ms), noise (cp), blunder (0..1), quiesce }
export function bestMove(fen, cfg) {
  const pos = new Position(fen);
  let root = pos.legalMoves();
  if (!root.length) return null;
  for (let i = root.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [root[i], root[j]] = [root[j], root[i]];
  }
  if (Math.random() < (cfg.blunder || 0)) return toResult(root[0], null, 0, 0);

  const s = new Searcher(pos, cfg, Date.now() + cfg.time);
  const noise = cfg.noise || 0;
  let scored = null, reached = 0;
  for (let d = 1; d <= cfg.depth; d++) {
    try {
      let alpha = -INF;
      const cur = [];
      for (const m of root) {
        pos.make(m);
        const score = -s.search(d - 1, -INF, noise ? INF : -alpha, 1);
        pos.undo(m);
        cur.push([m, score]);
        if (score > alpha) alpha = score;
      }
      cur.sort((a, b) => b[1] - a[1]);
      scored = cur;
      root = cur.map((x) => x[0]);
      reached = d;
      if (Math.abs(cur[0][1]) > MATE - 200) break;
    } catch (e) {
      if (e !== TIMEOUT) throw e;
      break;
    }
  }
  if (!scored) return toResult(root[0], null, 0, s.nodes);
  let pick = scored[0];
  if (noise) {
    let bestNoisy = -INF;
    for (const x of scored) {
      const v = x[1] + (Math.random() * 2 - 1) * noise;
      if (v > bestNoisy) [bestNoisy, pick] = [v, x];
    }
  }
  return toResult(pick[0], pick[1], reached, s.nodes);
}

export function perft(pos, depth) {
  if (depth === 0) return 1;
  let n = 0;
  for (const m of pos.generate()) {
    pos.make(m);
    if (!pos.leftInCheck()) n += perft(pos, depth - 1);
    pos.undo(m);
  }
  return n;
}

export const MATE_SCORE = MATE;
