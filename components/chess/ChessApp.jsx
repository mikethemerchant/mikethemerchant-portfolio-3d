"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { Chess } from "chess.js";
import { LEVELS, HINT_LEVEL } from "@/lib/chess/levels";
import { parseMove, detectCommand, describeMove, PIECE_NAMES } from "@/lib/chess/voice";
import { MATE_SCORE } from "@/lib/chess/engine";

const SAVE_KEY = "mtm-chess-current";
const HISTORY_KEY = "mtm-chess-history";

const store = {
  get(k, fallback) {
    try {
      const v = localStorage.getItem(k);
      return v ? JSON.parse(v) : fallback;
    } catch {
      return fallback;
    }
  },
  set(k, v) {
    try {
      localStorage.setItem(k, JSON.stringify(v));
    } catch {}
  },
};

const pick = (arr) => arr[Math.floor(Math.random() * arr.length)];
const movesOnly = (pgn) => pgn.replace(/\[[^\]]*\]\s*/g, "").trim();

function pickVoice() {
  const voices = speechSynthesis.getVoices();
  for (const name of ["Google UK English Female", "Samantha", "Microsoft Aria", "Microsoft Jenny", "Google US English"]) {
    const v = voices.find((x) => x.name.includes(name));
    if (v) return v;
  }
  return voices.find((v) => v.lang?.startsWith("en"));
}

function setHeaders(g, pc, lv) {
  const d = new Date();
  const ai = `Claude (${LEVELS[lv].belt} belt)`;
  g.setHeader("Event", "Chess vs Claude");
  g.setHeader("Site", "mikethemerchant.com/chess");
  g.setHeader("Date", `${d.getFullYear()}.${String(d.getMonth() + 1).padStart(2, "0")}.${String(d.getDate()).padStart(2, "0")}`);
  g.setHeader("White", pc === "w" ? "Mike" : ai);
  g.setHeader("Black", pc === "w" ? ai : "Mike");
}

function fmtEval(cp) {
  if (Math.abs(cp) > MATE_SCORE - 1000) return "Mate";
  return (Math.abs(cp) / 100).toFixed(1);
}

function Belt({ level, className = "" }) {
  const l = LEVELS[level];
  return (
    <span className={`inline-flex items-center gap-2 ${className}`}>
      <span className="h-2.5 w-7 rounded-sm ring-1 ring-white/30" style={{ background: l.color }} />
      {l.belt} belt
    </span>
  );
}

export default function ChessApp() {
  const mountRef = useRef(null);
  const boardRef = useRef(null);
  const gameRef = useRef(new Chess());
  const workerRef = useRef(null);
  const reqRef = useRef(0);
  const pendingRef = useRef(null);
  const recRef = useRef(null);
  const speakingRef = useRef(false);
  const handsFreeRef = useRef(false);
  const evalRef = useRef(null);
  const api = useRef({});

  const [tick, setTick] = useState(0);
  const [ready, setReady] = useState(false);
  const [level, setLevel] = useState(1);
  const [playerColor, setPlayerColor] = useState("w");
  const [over, setOver] = useState(null);
  const [thinking, setThinking] = useState(false);
  const [selected, setSelected] = useState(null);
  const [hint, setHint] = useState(null);
  const [line, setLine] = useState("Board's set. Your move, Mike.");
  const [heard, setHeard] = useState("");
  const [typed, setTyped] = useState("");
  const [listening, setListening] = useState(false);
  const [handsFree, setHandsFree] = useState(false);
  const [voiceOut, setVoiceOut] = useState(true);
  const [srSupported, setSrSupported] = useState(true);
  const [history, setHistory] = useState([]);
  const [tab, setTab] = useState("moves");
  const [showNew, setShowNew] = useState(false);
  const [newColor, setNewColor] = useState("w");
  const [newLevel, setNewLevel] = useState(1);
  const [evalCp, setEvalCp] = useState(null);

  const game = gameRef.current;
  const refresh = () => setTick((t) => t + 1);

  // ---------- talking ----------
  function speak(text) {
    if (!voiceOut || typeof speechSynthesis === "undefined") return;
    speechSynthesis.cancel();
    const u = new SpeechSynthesisUtterance(text);
    const v = pickVoice();
    if (v) u.voice = v;
    u.rate = 1.02;
    u.pitch = 0.95;
    speakingRef.current = true;
    u.onend = u.onerror = () => setTimeout(() => (speakingRef.current = false), 400);
    speechSynthesis.speak(u);
  }

  function say(text, voice = true) {
    setLine(text);
    if (voice) speak(text);
  }

  // ---------- saving ----------
  function persist(pc = playerColor, lv = level, ov = over) {
    store.set(SAVE_KEY, { pgn: game.pgn(), playerColor: pc, level: lv, over: ov });
  }

  function endGame(result, text, pc = playerColor, lv = level) {
    game.setHeader("Result", result);
    const outcome = result === "1/2-1/2" ? "draw" : (result === "1-0") === (pc === "w") ? "win" : "loss";
    const entry = {
      id: Date.now(),
      date: new Date().toISOString(),
      level: lv,
      playerColor: pc,
      result,
      outcome,
      moves: Math.ceil(game.history().length / 2),
      pgn: game.pgn(),
    };
    const h = [entry, ...store.get(HISTORY_KEY, [])].slice(0, 300);
    store.set(HISTORY_KEY, h);
    setHistory(h);
    const ov = { result, text, outcome };
    setOver(ov);
    persist(pc, lv, ov);
    say(text);
  }

  function finishByRules(pc = playerColor, lv = level) {
    if (game.isCheckmate()) {
      const loser = game.turn();
      endGame(
        loser === "w" ? "0-1" : "1-0",
        loser === pc ? "Checkmate. Good game, Mike. Run it back?" : "Checkmate. You got me. Well played.",
        pc,
        lv
      );
    } else {
      const why = game.isStalemate()
        ? "Stalemate"
        : game.isThreefoldRepetition()
          ? "Threefold repetition"
          : game.isInsufficientMaterial()
            ? "Not enough material to mate"
            : "Fifty-move rule";
      endGame("1/2-1/2", `${why}. It's a draw.`, pc, lv);
    }
  }

  // ---------- engine ----------
  function requestAI(lv = level) {
    const id = ++reqRef.current;
    pendingRef.current = { id, kind: "move", started: Date.now(), level: lv };
    setThinking(true);
    setHint(null);
    workerRef.current?.postMessage({ id, fen: game.fen(), cfg: LEVELS[lv] });
  }

  function requestHint() {
    if (over || thinking || game.turn() !== playerColor) return;
    const id = ++reqRef.current;
    pendingRef.current = { id, kind: "hint", started: Date.now() };
    setThinking(true);
    workerRef.current?.postMessage({ id, fen: game.fen(), cfg: HINT_LEVEL });
  }

  function onEngine({ id, result }) {
    const p = pendingRef.current;
    if (!p || p.id !== id) return;
    pendingRef.current = null;
    if (p.kind === "hint") {
      setThinking(false);
      if (!result) return;
      const m = game.moves({ verbose: true }).find((x) => x.from === result.from && x.to === result.to);
      if (!m) return;
      setHint({ from: m.from, to: m.to });
      say(`${pick(["Position before submission.", "Look for this:", "Here's what I'd do."])} ${describeMove(m)}.`);
      return;
    }
    const wait = Math.max(0, 650 - (Date.now() - p.started));
    setTimeout(() => api.current.applyAI(id, result, p.level), wait);
  }

  function applyAI(id, result, lv) {
    if (reqRef.current !== id || !result) return;
    const m = game.move({ from: result.from, to: result.to, promotion: result.promotion });
    setThinking(false);

    let remark = "";
    const forPlayer = result.score == null ? null : -result.score;
    if (forPlayer != null) {
      if (lv >= 2 && evalRef.current != null && evalRef.current - forPlayer >= 180 && forPlayer < 400)
        remark = pick(["That one cost you.", "You left something there.", "I'll take that gift."]);
      evalRef.current = forPlayer;
      setEvalCp(forPlayer);
    }
    if (!remark && m.captured && Math.random() < 0.4) remark = `Sorry about your ${PIECE_NAMES[m.captured]}.`;

    refresh();
    if (game.isGameOver()) {
      persist();
      setLine(`${describeMove(m)}.`);
      finishByRules(playerColor, lv);
      return;
    }
    persist();
    say(`${describeMove(m)}${game.inCheck() ? ", check" : ""}. ${remark}`.trim());
  }

  // ---------- your moves ----------
  function playerMove(m) {
    if (over || thinking || game.turn() !== playerColor) return;
    game.move({ from: m.from, to: m.to, promotion: m.promotion });
    setSelected(null);
    setHint(null);
    refresh();
    persist();
    if (game.isGameOver()) return finishByRules();
    requestAI();
  }

  function onSquare(sq) {
    if (over || thinking || game.turn() !== playerColor) return;
    if (selected) {
      const ms = game.moves({ square: selected, verbose: true }).filter((x) => x.to === sq);
      if (ms.length) return playerMove(ms.find((x) => !x.promotion || x.promotion === "q"));
    }
    const piece = game.get(sq);
    setSelected(piece && piece.color === playerColor && sq !== selected ? sq : null);
  }

  function handleUtterance(alts, spoken) {
    const text = alts[0]?.trim();
    if (!text) return;
    setHeard(text);
    const cmd = detectCommand(text);
    if (cmd === "undo") return undo();
    if (cmd === "hint") return requestHint();
    if (cmd === "flip") return flip();
    if (cmd === "resign") return resign();
    if (cmd === "new") return openNew();
    if (over) return say("That game's done. Say new game to go again.", spoken);
    if (thinking || game.turn() !== playerColor) return say("Hang on, it's my move.", spoken && !handsFreeRef.current);
    const legal = game.moves({ verbose: true });
    let err = null;
    for (const a of alts) {
      const r = parseMove(a, legal);
      if (r.move) return playerMove(r.move);
      err ??= r.error;
    }
    say(err, spoken && !handsFreeRef.current);
  }

  // ---------- commands ----------
  function undo() {
    if (over) return say("That game's finished. Start a new one.");
    if (!game.history().length) return;
    reqRef.current++;
    pendingRef.current = null;
    setThinking(false);
    do game.undo();
    while (game.history().length && game.turn() !== playerColor);
    setSelected(null);
    setHint(null);
    refresh();
    persist();
    say("Taking it back.", false);
    if (game.turn() !== playerColor) requestAI();
  }

  function flip() {
    const b = boardRef.current;
    b?.setOrientation(b.orientation === "w" ? "b" : "w");
  }

  function resign() {
    if (over) return;
    reqRef.current++;
    pendingRef.current = null;
    setThinking(false);
    endGame(playerColor === "w" ? "0-1" : "1-0", "You tapped. No shame in it. Run it back?");
  }

  function openNew() {
    setNewColor(playerColor);
    setNewLevel(level);
    setShowNew(true);
  }

  function newGame(color, lv) {
    reqRef.current++;
    pendingRef.current = null;
    setThinking(false);
    const pc = color === "random" ? (Math.random() < 0.5 ? "w" : "b") : color;
    game.reset();
    setHeaders(game, pc, lv);
    setPlayerColor(pc);
    setLevel(lv);
    setOver(null);
    setSelected(null);
    setHint(null);
    setEvalCp(null);
    evalRef.current = null;
    setShowNew(false);
    boardRef.current?.setOrientation(pc);
    refresh();
    persist(pc, lv, null);
    say(
      pc === "w"
        ? `New game, ${LEVELS[lv].belt.toLowerCase()} belt. You have white, Mike. Your move.`
        : `New game, ${LEVELS[lv].belt.toLowerCase()} belt. I have white. I'll open.`
    );
    if (pc === "b") requestAI(lv);
  }

  // ---------- listening ----------
  function startListening() {
    const SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SR || recRef.current) return;
    const rec = new SR();
    rec.lang = "en-US";
    rec.interimResults = true;
    rec.maxAlternatives = 5;
    rec.continuous = handsFreeRef.current;
    rec.onresult = (e) => {
      for (let i = e.resultIndex; i < e.results.length; i++) {
        const r = e.results[i];
        if (!r.isFinal) {
          setHeard(r[0].transcript);
          continue;
        }
        if (speakingRef.current) continue; // don't hear my own voice
        api.current.handleUtterance(Array.from(r, (a) => a.transcript), true);
      }
    };
    rec.onerror = (e) => {
      if (e.error === "not-allowed" || e.error === "service-not-allowed") {
        handsFreeRef.current = false;
        setHandsFree(false);
        setLine("The mic is blocked. Allow microphone access for this site, then try again.");
      }
    };
    rec.onend = () => {
      recRef.current = null;
      setListening(false);
      if (handsFreeRef.current) setTimeout(() => api.current.startListening(), 250);
    };
    recRef.current = rec;
    try {
      rec.start();
      setListening(true);
    } catch {
      recRef.current = null;
    }
  }

  function stopListening() {
    recRef.current?.stop();
  }

  function toggleHandsFree() {
    const v = !handsFreeRef.current;
    handsFreeRef.current = v;
    setHandsFree(v);
    recRef.current?.abort();
    recRef.current = null;
    if (v) setTimeout(() => api.current.startListening(), 300);
  }

  api.current = { onSquare, onEngine, applyAI, handleUtterance, startListening, stopListening };

  // ---------- setup ----------
  useEffect(() => {
    let disposed = false;
    const g = gameRef.current;
    const saved = store.get(SAVE_KEY, null);
    let pc = "w", lv = 1, ov = null;
    if (saved && typeof saved.pgn === "string") {
      try {
        g.loadPgn(saved.pgn);
        pc = saved.playerColor === "b" ? "b" : "w";
        lv = LEVELS[saved.level] ? saved.level : 1;
        ov = saved.over || null;
      } catch {
        g.reset();
      }
    }
    if (!g.history().length) setHeaders(g, pc, lv);
    setPlayerColor(pc);
    setLevel(lv);
    setOver(ov);
    setHistory(store.get(HISTORY_KEY, []));
    if (g.history().length && !ov) setLine("Picking up where we left off.");
    setSrSupported(!!(window.SpeechRecognition || window.webkitSpeechRecognition));
    if (typeof speechSynthesis !== "undefined") speechSynthesis.getVoices();

    const worker = new Worker(new URL("../../lib/chess/engine.worker.js", import.meta.url), { type: "module" });
    worker.onmessage = (e) => api.current.onEngine(e.data);
    workerRef.current = worker;

    import("./Board3D").then(({ Board3D }) => {
      if (disposed || !mountRef.current) return;
      const board = new Board3D(mountRef.current, { onSquare: (sq) => api.current.onSquare(sq) });
      board.setOrientation(pc, false);
      board.sync(g.board(), true);
      boardRef.current = board;
      setReady(true);
      if (!ov && !g.isGameOver() && g.turn() !== pc) {
        const id = ++reqRef.current;
        pendingRef.current = { id, kind: "move", started: Date.now(), level: lv };
        setThinking(true);
        worker.postMessage({ id, fen: g.fen(), cfg: LEVELS[lv] });
      }
    });

    const isField = (t) => t && (t.tagName === "INPUT" || t.tagName === "TEXTAREA" || t.tagName === "BUTTON");
    const down = (e) => {
      if (e.code === "Space" && !e.repeat && !isField(e.target) && !handsFreeRef.current) {
        e.preventDefault();
        api.current.startListening();
      }
      if (e.key === "Escape") setSelected(null);
    };
    const up = (e) => {
      if (e.code === "Space" && !isField(e.target) && !handsFreeRef.current) api.current.stopListening();
    };
    window.addEventListener("keydown", down);
    window.addEventListener("keyup", up);

    return () => {
      disposed = true;
      window.removeEventListener("keydown", down);
      window.removeEventListener("keyup", up);
      worker.terminate();
      boardRef.current?.dispose();
      boardRef.current = null;
      handsFreeRef.current = false;
      recRef.current?.abort();
      if (typeof speechSynthesis !== "undefined") speechSynthesis.cancel();
    };
  }, []);

  useEffect(() => {
    const b = boardRef.current;
    if (!b) return;
    b.sync(game.board());
    let check = null;
    if (game.inCheck())
      for (const row of game.board()) for (const c of row) if (c && c.type === "k" && c.color === game.turn()) check = c.square;
    const targets = selected
      ? game.moves({ square: selected, verbose: true }).map((m) => ({ square: m.to, capture: !!m.captured }))
      : [];
    b.setHighlights({ selected, targets, last: game.history({ verbose: true }).at(-1), check, hint });
  }, [tick, selected, hint, ready, game]);

  // ---------- view ----------
  const sans = game.history();
  const pairs = [];
  for (let i = 0; i < sans.length; i += 2) pairs.push([i / 2 + 1, sans[i], sans[i + 1]]);
  const status = over
    ? over.outcome === "win"
      ? "You won"
      : over.outcome === "loss"
        ? "Claude won"
        : "Draw"
    : thinking
      ? game.turn() === playerColor
        ? "Reading the board…"
        : "Claude is thinking…"
      : game.turn() === playerColor
        ? game.inCheck()
          ? "You're in check"
          : "Your move"
        : "Claude to move";
  const tally = LEVELS.map((_, i) => {
    const g = history.filter((h) => h.level === i);
    return { w: g.filter((h) => h.outcome === "win").length, l: g.filter((h) => h.outcome === "loss").length, d: g.filter((h) => h.outcome === "draw").length };
  });
  const evalPct = evalCp == null ? 50 : 50 + 50 * Math.tanh(evalCp / 500);
  const btn = "rounded-md border border-line px-3 py-2 text-sm font-semibold hover:border-text disabled:opacity-40 disabled:hover:border-line";

  return (
    <div className="fixed inset-0 overflow-hidden bg-ink text-text">
      <div ref={mountRef} className="absolute inset-x-0 top-0 bottom-[46vh] md:right-[23rem] md:bottom-0" />

      <header className="pointer-events-none absolute left-0 top-0 z-10 p-4 sm:p-6">
        <Link href="/" className="pointer-events-auto display text-lg">
          Mike<span className="text-accent">The</span>Merchant
        </Link>
        <p className="kicker mt-3 hidden sm:block">Holo chess</p>
        <h1 className="display hidden text-4xl sm:block">Mike vs Claude</h1>
      </header>

      {/* Mic dock */}
      <div className="pointer-events-none absolute inset-x-0 bottom-[calc(46vh+0.75rem)] z-10 flex flex-col items-center gap-3 px-4 md:right-[23rem] md:bottom-6">
        {(heard || listening) && (
          <p className="max-w-md rounded-full border border-line bg-ink/80 px-4 py-1.5 text-center text-sm backdrop-blur">
            {listening && !heard ? <span className="text-muted">Listening…</span> : <>&ldquo;{heard}&rdquo;</>}
          </p>
        )}
        <div className="pointer-events-auto flex items-center gap-3">
          <button
            onClick={() => (listening && !handsFree ? stopListening() : startListening())}
            disabled={!srSupported || handsFree}
            aria-label="Speak a move"
            className={`relative grid h-16 w-16 place-items-center rounded-full border-2 transition ${
              listening ? "border-accent bg-accent/20 shadow-[0_0_30px_rgba(245,165,36,0.6)]" : "border-line bg-panel/90 hover:border-accent"
            } disabled:opacity-40`}
          >
            {listening && <span className="absolute inset-0 animate-ping rounded-full border border-accent/60" />}
            <svg viewBox="0 0 24 24" className="h-7 w-7 fill-none stroke-current stroke-2" strokeLinecap="round">
              <rect x="9" y="3" width="6" height="11" rx="3" />
              <path d="M5 11a7 7 0 0 0 14 0M12 18v3" />
            </svg>
          </button>
          <button
            onClick={toggleHandsFree}
            disabled={!srSupported}
            className={`rounded-full border px-3 py-1.5 text-xs font-semibold ${handsFree ? "border-accent text-accent" : "border-line text-muted hover:text-text"} bg-panel/90 disabled:opacity-40`}
          >
            Hands-free {handsFree ? "on" : "off"}
          </button>
        </div>
        <p className="hidden text-xs text-muted md:block">
          {srSupported ? "Tap the mic or hold Space. Say “bishop to b4”." : "Voice needs Chrome, Edge or Safari. Type moves in the panel."}
        </p>
      </div>

      {/* Panel */}
      <aside className="absolute inset-x-0 bottom-0 z-20 flex h-[46vh] flex-col border-t border-line bg-panel/95 backdrop-blur md:inset-y-0 md:left-auto md:right-0 md:h-auto md:w-[23rem] md:border-l md:border-t-0">
        <div className="border-b border-line p-4 sm:p-5">
          <div className="flex items-center justify-between">
            <div>
              <p className="display text-2xl">Claude</p>
              <Belt level={level} className="text-xs text-muted" />
            </div>
            <div className="text-right">
              <p className={`display text-xl ${over ? "text-accent" : ""}`}>{status}</p>
              <p className="text-xs text-muted">You play {playerColor === "w" ? "white" : "black"}</p>
            </div>
          </div>
          <p className="mt-3 min-h-[2.5rem] border-l-2 border-accent pl-3 text-sm leading-snug">
            {thinking && game.turn() !== playerColor ? (
              <span className="inline-flex gap-1 text-accent">
                <span className="animate-pulse">●</span>
                <span className="animate-pulse [animation-delay:150ms]">●</span>
                <span className="animate-pulse [animation-delay:300ms]">●</span>
              </span>
            ) : (
              line
            )}
          </p>
          <div className="mt-3">
            <div className="h-1.5 overflow-hidden rounded-full bg-[#2bd4ff]/40">
              <div className="h-full bg-accent transition-all duration-700" style={{ width: `${evalPct}%` }} />
            </div>
            <p className="mt-1 flex justify-between text-[11px] text-muted">
              <span>You {evalCp != null && evalCp > 20 ? `+${fmtEval(evalCp)}` : ""}</span>
              <span>Claude&rsquo;s read</span>
              <span>{evalCp != null && evalCp < -20 ? `+${fmtEval(evalCp)}` : ""} Claude</span>
            </p>
          </div>
        </div>

        <div className="flex border-b border-line text-sm">
          {["moves", "record"].map((t) => (
            <button key={t} onClick={() => setTab(t)} className={`flex-1 py-2.5 font-semibold capitalize ${tab === t ? "border-b-2 border-accent text-text" : "text-muted"}`}>
              {t}
            </button>
          ))}
        </div>

        <div className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
          {tab === "moves" ? (
            pairs.length ? (
              <ol className="grid grid-cols-[2rem_1fr_1fr] gap-y-1 font-mono text-sm">
                {pairs.map(([n, w, b]) => (
                  <li key={n} className="contents">
                    <span className="text-muted">{n}.</span>
                    <span>{w}</span>
                    <span>{b || ""}</span>
                  </li>
                ))}
              </ol>
            ) : (
              <p className="text-sm text-muted">
                No moves yet. Click a piece, then a square. Or just say it: &ldquo;knight to f3&rdquo;, &ldquo;e4&rdquo;, &ldquo;castle kingside&rdquo;. You can also say
                &ldquo;hint&rdquo;, &ldquo;undo&rdquo;, &ldquo;flip the board&rdquo; or &ldquo;new game&rdquo;.
              </p>
            )
          ) : (
            <div className="space-y-4 text-sm">
              <div className="grid grid-cols-[1fr_auto] gap-y-1">
                {LEVELS.map((l, i) => (
                  <div key={l.belt} className="contents">
                    <Belt level={i} />
                    <span className="font-mono">
                      <span className="text-emerald-400">{tally[i].w}W</span> <span className="text-red-400">{tally[i].l}L</span>{" "}
                      <span className="text-muted">{tally[i].d}D</span>
                    </span>
                  </div>
                ))}
              </div>
              <ul className="divide-y divide-line border-t border-line">
                {history.map((h) => (
                  <li key={h.id} className="flex items-center justify-between gap-2 py-2">
                    <span>
                      <span className={h.outcome === "win" ? "text-emerald-400" : h.outcome === "loss" ? "text-red-400" : "text-muted"}>
                        {h.outcome === "win" ? "Won" : h.outcome === "loss" ? "Lost" : "Draw"}
                      </span>{" "}
                      <span className="text-muted">
                        · {LEVELS[h.level]?.belt} · {h.playerColor === "w" ? "white" : "black"} · {h.moves} moves · {new Date(h.date).toLocaleDateString()}
                      </span>
                    </span>
                    <span className="flex shrink-0 gap-2 text-xs font-semibold">
                      <button onClick={() => navigator.clipboard?.writeText(h.pgn)} className="underline decoration-accent underline-offset-4">
                        PGN
                      </button>
                      <a
                        href={`https://lichess.org/analysis/pgn/${encodeURIComponent(movesOnly(h.pgn))}`}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="underline decoration-accent underline-offset-4"
                      >
                        Review
                      </a>
                    </span>
                  </li>
                ))}
                {!history.length && <li className="py-2 text-muted">Finished games show up here, saved in this browser.</li>}
              </ul>
            </div>
          )}
        </div>

        <div className="space-y-3 border-t border-line p-4 sm:p-5">
          <form
            onSubmit={(e) => {
              e.preventDefault();
              handleUtterance([typed], false);
              setTyped("");
            }}
          >
            <input
              value={typed}
              onChange={(e) => setTyped(e.target.value)}
              placeholder="Type a move: bishop to b4, Nf3, e4…"
              className="w-full rounded-md border border-line bg-ink px-3 py-2 text-sm outline-none placeholder:text-muted focus:border-accent"
            />
          </form>
          <div className="grid grid-cols-5 gap-2">
            <button onClick={requestHint} disabled={!!over || thinking || game.turn() !== playerColor} className={btn}>
              Hint
            </button>
            <button onClick={undo} disabled={!!over || !sans.length} className={btn}>
              Undo
            </button>
            <button onClick={flip} className={btn}>
              Flip
            </button>
            <button onClick={resign} disabled={!!over} className={btn}>
              Tap
            </button>
            <button onClick={openNew} className={`${btn} border-accent text-accent`}>
              New
            </button>
          </div>
          <label className="flex items-center gap-2 text-xs text-muted">
            <input type="checkbox" checked={voiceOut} onChange={(e) => setVoiceOut(e.target.checked)} className="accent-[#f5a524]" />
            Claude speaks its moves
          </label>
        </div>
      </aside>

      {showNew && (
        <div className="absolute inset-0 z-30 grid place-items-center bg-black/60 p-4 backdrop-blur-sm">
          <div className="w-full max-w-md rounded-lg border border-line bg-panel p-6">
            <p className="kicker">New game</p>
            <h2 className="display mt-2 text-4xl">Pick your match.</h2>
            <p className="mt-5 text-sm font-semibold">You play</p>
            <div className="mt-2 grid grid-cols-3 gap-2">
              {[
                ["w", "White"],
                ["random", "Random"],
                ["b", "Black"],
              ].map(([v, label]) => (
                <button key={v} onClick={() => setNewColor(v)} className={`${btn} ${newColor === v ? "border-accent text-accent" : ""}`}>
                  {label}
                </button>
              ))}
            </div>
            <p className="mt-5 text-sm font-semibold">Claude&rsquo;s belt</p>
            <div className="mt-2 space-y-2">
              {LEVELS.map((l, i) => (
                <button
                  key={l.belt}
                  onClick={() => setNewLevel(i)}
                  className={`flex w-full items-center justify-between rounded-md border px-3 py-2 text-left text-sm ${newLevel === i ? "border-accent" : "border-line hover:border-text"}`}
                >
                  <Belt level={i} className="font-semibold" />
                  <span className="text-xs text-muted">{l.blurb}</span>
                </button>
              ))}
            </div>
            <div className="mt-6 flex justify-end gap-3">
              <button onClick={() => setShowNew(false)} className={btn}>
                Cancel
              </button>
              <button onClick={() => newGame(newColor, newLevel)} className="rounded-md bg-accent px-5 py-2 text-sm font-semibold text-ink hover:brightness-110">
                Start
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
