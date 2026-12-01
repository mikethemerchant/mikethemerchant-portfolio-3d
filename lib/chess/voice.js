// Turns what speech recognition heard ("bishop to b4", "knight takes e5",
// "castle kingside", "e2 e4") into one legal move. Works on chess.js verbose moves.

const LETTERS = {
  a: "a", alpha: "a", ay: "a",
  b: "b", be: "b", bee: "b", bravo: "b",
  c: "c", see: "c", sea: "c", si: "c", charlie: "c",
  d: "d", dee: "d", delta: "d",
  e: "e", ee: "e", echo: "e",
  f: "f", ef: "f", eff: "f", foxtrot: "f",
  g: "g", gee: "g", golf: "g",
  h: "h", aitch: "h", hotel: "h",
};
const NUMBERS = {
  1: "1", one: "1", won: "1",
  2: "2", two: "2", to: "2", too: "2",
  3: "3", three: "3", tree: "3",
  4: "4", four: "4", for: "4", fore: "4",
  5: "5", five: "5",
  6: "6", six: "6",
  7: "7", seven: "7",
  8: "8", eight: "8", ate: "8",
};
const JOINED = { before: "b4", beefore: "b4", ceefour: "c4", seafood: "c4", d4: "d4", eat: "e8" };
const PIECES = {
  king: "k", kings: "k",
  queen: "q", queens: "q",
  rook: "r", rooks: "r", rock: "r", rocks: "r", brook: "r",
  bishop: "b", bishops: "b",
  knight: "n", knights: "n", night: "n", nights: "n", nite: "n", horse: "n",
  pawn: "p", pawns: "p", pond: "p", prawn: "p",
};
const CAPTURE = new Set(["takes", "take", "captures", "capture", "x", "by"]);
const CASTLE = new Set(["castle", "castles", "castling", "oo", "ooo"]);
const PROMOTE = new Set(["promote", "promotes", "promoting", "promotion", "equals", "becomes"]);

export const PIECE_NAMES = { k: "king", q: "queen", r: "rook", b: "bishop", n: "knight", p: "pawn" };

export function detectCommand(text) {
  const t = text.toLowerCase();
  if (/\b(undo|take ?back|go back)\b/.test(t)) return "undo";
  if (/\b(hint|help me|what should i (do|play))\b/.test(t)) return "hint";
  if (/\b(new game|start over|restart)\b/.test(t)) return "new";
  if (/\b(flip|rotate|turn) (the )?board\b/.test(t)) return "flip";
  if (/\b(i resign|resign|i give up)\b/.test(t)) return "resign";
  return null;
}

function tokenize(text) {
  return text
    .toLowerCase()
    .replace(/[-–]/g, " ")
    .replace(/[^a-z0-9 ]/g, " ")
    .split(/\s+/)
    .filter(Boolean)
    .flatMap((w) => {
      const two = w.match(/^([a-h][1-8])([a-h][1-8])([qrbn])?$/); // e2e4, e7e8q
      return two ? [two[1], two[2], ...(two[3] ? [{ q: "queen", r: "rook", b: "bishop", n: "knight" }[two[3]]] : [])] : [w];
    });
}

// legal: chess.js moves({ verbose: true }). Returns { move } or { error }.
export function parseMove(text, legal) {
  const plain = text.trim().replace(/[+#!?]/g, "").toLowerCase();
  const san = legal.filter((m) => m.san.replace(/[+#]/g, "").toLowerCase() === plain);
  if (san.length === 1) return { move: san[0] };

  const tokens = tokenize(text);
  const squares = [];
  let piece = null, captured = null, promotion = null, fromFile = null;
  let capture = false, castle = null, promoNext = false;

  for (let i = 0; i < tokens.length; i++) {
    const w = tokens[i];
    const next = tokens[i + 1];
    if (CASTLE.has(w)) {
      castle = w === "ooo" || tokens.some((t) => /^(queen|queens|queenside|long)$/.test(t)) ? "q" : "k";
      break;
    }
    if (/^[a-h][1-8]$/.test(w)) { squares.push(w); continue; }
    if (JOINED[w]) { squares.push(JOINED[w]); continue; }
    if (LETTERS[w] && next !== undefined && NUMBERS[next]) {
      squares.push(LETTERS[w] + NUMBERS[next]);
      i++;
      continue;
    }
    if (LETTERS[w] && w.length === 1 && !squares.length && !piece) { fromFile = w; continue; }
    if (CAPTURE.has(w)) { capture = true; continue; }
    if (PROMOTE.has(w)) { promoNext = true; continue; }
    if (PIECES[w]) {
      const p = PIECES[w];
      if (promoNext || (squares.length && (piece === "p" || !piece) && p !== "p" && p !== "k")) promotion = p;
      else if (!piece && !capture) piece = p;
      else captured = p;
    }
  }

  let c = legal;
  if (castle) {
    c = c.filter((m) => m.flags.includes(castle));
    return c.length ? { move: c[0] } : { error: `Can't castle ${castle === "k" ? "kingside" : "queenside"} right now.` };
  }
  if (!squares.length && !piece && !captured) return { error: `Didn't catch a move in "${text}".` };

  const to = squares.at(-1);
  const from = squares.length > 1 ? squares.at(-2) : null;
  if (to) c = c.filter((m) => m.to === to);
  if (from) c = c.filter((m) => m.from === from);
  if (piece) c = c.filter((m) => m.piece === piece);
  if (fromFile) c = c.filter((m) => m.from[0] === fromFile);
  if (captured) c = c.filter((m) => m.captured === captured);
  if (capture && c.some((m) => m.captured)) c = c.filter((m) => m.captured);
  if (c.some((m) => m.promotion)) c = c.filter((m) => m.promotion === (promotion || "q"));
  if (!piece && c.length > 1) {
    const pawns = c.filter((m) => m.piece === "p");
    if (pawns.length === 1) c = pawns;
  }

  const what = `${piece ? PIECE_NAMES[piece] + " " : ""}${to ? "to " + to : ""}`.trim() || text;
  if (c.length === 1) return { move: c[0] };
  if (!c.length) return { error: `No legal move for ${what}.` };
  return { error: `Which one? ${c.map((m) => `${PIECE_NAMES[m.piece]} on ${m.from}`).join(" or ")}.`, candidates: c };
}

export function describeMove(m) {
  if (m.flags.includes("k")) return "Castles kingside";
  if (m.flags.includes("q")) return "Castles queenside";
  let s = `${PIECE_NAMES[m.piece]} ${m.captured ? "takes" : "to"} ${m.to}`;
  if (m.promotion) s += `, promotes to ${PIECE_NAMES[m.promotion]}`;
  return s.charAt(0).toUpperCase() + s.slice(1);
}
