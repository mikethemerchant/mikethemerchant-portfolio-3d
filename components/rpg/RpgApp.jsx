"use client";

import Link from "next/link";
import { useCallback, useEffect, useRef, useState } from "react";
import { createGame } from "@/lib/rpg/engine";
import { TIERS, makeQuestion } from "@/lib/rpg/questions";

const HEARTS = { apprentice: 5, squire: 4, knight: 3 };
const BEST_KEY = "runeblade-best";

function loadBest() {
  try { return JSON.parse(localStorage.getItem(BEST_KEY)) || {}; } catch { return {}; }
}

function TouchBtn({ game, k, label, className = "" }) {
  const set = (v) => (e) => { e.preventDefault(); game.current?.setKey(k, v); };
  return (
    <button
      type="button"
      aria-label={k}
      onPointerDown={(e) => { e.currentTarget.setPointerCapture?.(e.pointerId); set(true)(e); }}
      onPointerUp={set(false)}
      onPointerCancel={set(false)}
      onLostPointerCapture={set(false)}
      onContextMenu={(e) => e.preventDefault()}
      className={`pointer-events-auto grid select-none place-items-center rounded-full border-2 border-white/40 bg-black/35 text-xl font-bold text-white backdrop-blur-sm active:bg-white/30 ${className}`}
      style={{ touchAction: "none", WebkitUserSelect: "none" }}
    >
      {label}
    </button>
  );
}

export default function RpgApp() {
  const canvasRef = useRef(null);
  const game = useRef(null);
  const [screen, setScreen] = useState("title"); // title | play | over
  const [tier, setTier] = useState("apprentice");
  const [question, setQuestion] = useState(null); // {q, kind, resolve, picked}
  const [levelUp, setLevelUp] = useState(null); // {level, choices, resolve}
  const [over, setOver] = useState(null);
  const [best, setBest] = useState({});
  const [touch, setTouch] = useState(false);
  const tierRef = useRef(tier);
  tierRef.current = tier;

  useEffect(() => {
    setBest(loadBest());
    setTouch(window.matchMedia("(pointer: coarse)").matches);
    // each engine callback may only fire once, even if a key and a click both land
    const once = (fn) => { let done = false; return (v) => { if (!done) { done = true; fn(v); } }; };
    const g = createGame(canvasRef.current, {
      onQuestion: (kind, resolve) => setQuestion({ q: makeQuestion(tierRef.current), kind, resolve: once(resolve), picked: null }),
      onLevelClear: (info, resolve) => setLevelUp({ ...info, resolve: once(resolve) }),
      onGameOver: (stats) => {
        const t = tierRef.current;
        const all = loadBest();
        const prev = all[t] || { level: 0, coins: 0 };
        const rec = stats.level > prev.level || (stats.level === prev.level && stats.coins > prev.coins);
        if (rec) { all[t] = { level: stats.level, coins: stats.coins }; try { localStorage.setItem(BEST_KEY, JSON.stringify(all)); } catch {} }
        setBest(all);
        setOver({ ...stats, record: rec });
        setScreen("over");
      },
    });
    game.current = g;
    window.__runeblade = g; // handy for testing from the console
    return () => g.destroy();
  }, []);

  const start = useCallback((t) => {
    setTier(t);
    tierRef.current = t;
    setOver(null);
    setQuestion(null);
    setLevelUp(null);
    setScreen("play");
    const realm = Number(new URLSearchParams(window.location.search).get("realm")) || 1; // ?realm=5 jumps ahead for testing
    game.current.start({ hearts: HEARTS[t], level: realm });
  }, []);

  const answer = useCallback((i) => {
    setQuestion((cur) => (cur && cur.picked === null ? { ...cur, picked: i } : cur));
  }, []);

  const closeQuestion = useCallback(() => {
    if (!question || question.picked === null) return;
    setQuestion(null);
    question.resolve(question.picked === question.q.answer);
  }, [question]);

  const chooseUpgrade = useCallback((id) => {
    if (!levelUp) return;
    setLevelUp(null);
    levelUp.resolve(id);
  }, [levelUp]);

  // keyboard shortcuts for the cards
  useEffect(() => {
    const onKey = (e) => {
      const n = Number(e.key);
      if (question) {
        if (question.picked === null && n >= 1 && n <= 4) { answer(n - 1); e.preventDefault(); }
        else if (question.picked !== null && (e.key === "Enter" || e.key === " ")) { closeQuestion(); e.preventDefault(); }
      } else if (levelUp && n >= 1 && n <= levelUp.choices.length) {
        chooseUpgrade(levelUp.choices[n - 1].id); e.preventDefault();
      } else if (screen === "over" && e.key === "Enter") start(tierRef.current);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [question, levelUp, screen, answer, closeQuestion, chooseUpgrade, start]);

  const tierInfo = TIERS.find((t) => t.id === tier);

  return (
    <div className="fixed inset-0 flex flex-col overflow-hidden bg-ink text-text" style={{ overscrollBehavior: "none" }}>
      <header className="flex items-center justify-between gap-4 px-4 py-2 sm:px-6">
        <Link href="/" className="display text-lg">
          Mike<span className="text-accent">The</span>Merchant
        </Link>
        <div className="flex items-center gap-3">
          {screen === "play" && (
            <>
              <span className="hidden text-xs text-muted sm:inline">{tierInfo.name} runes</span>
              <button type="button" onClick={() => game.current?.togglePause()} className="rounded-full border border-line bg-panel px-3 py-1 text-xs font-semibold text-muted hover:text-text">
                Pause
              </button>
              <button type="button" onClick={() => { setScreen("title"); game.current.state.running = false; }} className="rounded-full border border-line bg-panel px-3 py-1 text-xs font-semibold text-muted hover:text-text">
                Quit
              </button>
            </>
          )}
        </div>
      </header>

      <main className="flex min-h-0 flex-1 flex-col items-center justify-center px-2 pb-2">
        <div
          className="relative overflow-hidden rounded-lg border border-line shadow-2xl"
          style={{ width: "min(100%, calc((100dvh - 4.5rem) * 400 / 224))", aspectRatio: "400 / 224" }}
        >
          <canvas ref={canvasRef} className="block h-full w-full" style={{ imageRendering: "pixelated" }} />

          {/* touch controls */}
          {touch && screen === "play" && !question && !levelUp && (
            <div className="pointer-events-none absolute inset-0 flex items-end justify-between p-2 sm:p-3">
              <div className="flex gap-2">
                <TouchBtn game={game} k="left" label="◀" className="h-14 w-14" />
                <TouchBtn game={game} k="right" label="▶" className="h-14 w-14" />
              </div>
              <div className="grid grid-cols-2 gap-2">
                <TouchBtn game={game} k="magic" label="🔥" className="h-12 w-12" />
                <TouchBtn game={game} k="shield" label="🛡️" className="h-12 w-12" />
                <TouchBtn game={game} k="attack" label="⚔️" className="h-14 w-14" />
                <TouchBtn game={game} k="jump" label="⤒" className="h-14 w-14" />
              </div>
            </div>
          )}

          {/* title */}
          {screen === "title" && (
            <div className="absolute inset-0 overflow-y-auto bg-ink/90 p-4 backdrop-blur-sm sm:p-8">
              <p className="kicker">A roguelike for young knights</p>
              <h1 className="display mt-1 text-4xl sm:text-6xl">
                Rune<span className="text-accent">blade</span>
              </h1>
              <p className="mt-2 max-w-xl text-sm text-muted sm:text-base">
                Run, jump and sword-fight through realms that change every game. Hit glowing rune blocks and answer the riddle to
                refill your magic. Rune doors only open for a right answer. Every 5th realm, a boss.
              </p>
              <p className="mt-4 text-xs font-semibold uppercase tracking-widest text-muted">Pick your rank</p>
              <div className="mt-2 grid gap-2 sm:grid-cols-3">
                {TIERS.map((t) => (
                  <button
                    key={t.id}
                    type="button"
                    onClick={() => start(t.id)}
                    className="rounded-lg border border-line bg-panel p-3 text-left transition hover:border-accent"
                  >
                    <span className="display block text-2xl">{t.name}</span>
                    <span className="block text-xs text-accent">{t.ages} · {HEARTS[t.id]} hearts</span>
                    <span className="mt-1 block text-xs text-muted">{t.blurb}</span>
                    {best[t.id] && <span className="mt-1 block text-xs text-text">Best: realm {best[t.id].level}, {best[t.id].coins} coins</span>}
                  </button>
                ))}
              </div>
              <div className="mt-4 grid gap-1 text-xs text-muted sm:grid-cols-2">
                <p><b className="text-text">Move</b> ← → or A D · <b className="text-text">Jump</b> Space / ↑ / W</p>
                <p><b className="text-text">Sword</b> J or Z · <b className="text-text">Shield</b> K, X or ↓ (hold)</p>
                <p><b className="text-text">Fireball</b> L or C (uses 1 mana) · <b className="text-text">Pause</b> P</p>
                <p>On a tablet, use the buttons on screen.</p>
              </div>
            </div>
          )}

          {/* question card */}
          {question && (
            <div className="absolute inset-0 grid place-items-center bg-black/60 p-3 backdrop-blur-sm">
              <div className="w-full max-w-lg rounded-xl border-2 border-[#8b5cf6] bg-panel p-4 shadow-2xl sm:p-5">
                <p className="kicker" style={{ color: "#b98cff" }}>
                  {question.kind === "gate" ? "The rune door asks…" : "The rune stone asks…"}
                </p>
                <p className="mt-2 text-lg font-semibold leading-snug sm:text-2xl">{question.q.prompt}</p>
                <div className="mt-3 grid grid-cols-2 gap-2">
                  {question.q.choices.map((c, i) => {
                    const done = question.picked !== null;
                    const right = i === question.q.answer;
                    const mine = i === question.picked;
                    const cls = !done
                      ? "border-line bg-ink hover:border-[#b98cff]"
                      : right
                        ? "border-emerald-400 bg-emerald-500/20"
                        : mine
                          ? "border-red-400 bg-red-500/20"
                          : "border-line bg-ink opacity-50";
                    return (
                      <button key={i} type="button" disabled={done} onClick={() => answer(i)} className={`rounded-lg border-2 px-3 py-2 text-left text-base font-semibold sm:text-lg ${cls}`}>
                        <span className="mr-2 text-xs text-muted">{i + 1}</span>
                        {c}
                      </button>
                    );
                  })}
                </div>
                {question.picked !== null && (
                  <div className="mt-3 flex flex-wrap items-center justify-between gap-2">
                    <p className="text-sm sm:text-base">
                      {question.picked === question.q.answer ? (
                        <b className="text-emerald-400">Correct! </b>
                      ) : (
                        <b className="text-red-400">Not quite. </b>
                      )}
                      <span className="text-muted">{question.q.explain}</span>
                    </p>
                    <button type="button" autoFocus onClick={closeQuestion} className="rounded-full bg-accent px-4 py-1.5 text-sm font-bold text-ink">
                      Onward ⏎
                    </button>
                  </div>
                )}
              </div>
            </div>
          )}

          {/* upgrade pick */}
          {levelUp && (
            <div className="absolute inset-0 grid place-items-center bg-black/60 p-3 backdrop-blur-sm">
              <div className="w-full max-w-2xl">
                <p className="kicker text-center">Realm {levelUp.level} cleared</p>
                <h2 className="display mt-1 text-center text-3xl sm:text-4xl">Choose a blessing</h2>
                <div className="mt-3 grid gap-2 sm:grid-cols-3">
                  {levelUp.choices.map((u, i) => (
                    <button key={u.id} type="button" onClick={() => chooseUpgrade(u.id)} className="rounded-xl border-2 border-line bg-panel p-3 text-left transition hover:border-accent">
                      <span className="text-2xl">{u.icon}</span>
                      <span className="display mt-1 block text-xl">{u.name}</span>
                      <span className="block text-xs text-muted">{u.desc}</span>
                      <span className="mt-1 block text-[10px] text-muted">press {i + 1}</span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}

          {/* game over */}
          {screen === "over" && over && (
            <div className="absolute inset-0 grid place-items-center bg-black/70 p-4 backdrop-blur-sm">
              <div className="w-full max-w-md rounded-xl border border-line bg-panel p-5 text-center">
                <p className="kicker">{over.record ? "New best!" : "The run ends"}</p>
                <h2 className="display mt-1 text-4xl">Realm {over.level}</h2>
                <div className="mt-3 grid grid-cols-3 gap-2 text-sm">
                  <div><b className="block text-xl text-accent">{over.coins}</b><span className="text-muted">coins</span></div>
                  <div><b className="block text-xl text-accent">{over.foes}</b><span className="text-muted">foes</span></div>
                  <div><b className="block text-xl text-accent">{over.right}/{over.right + over.wrong}</b><span className="text-muted">runes right</span></div>
                </div>
                <p className="mt-3 text-xs text-muted">Every run is a new world. Fall, learn, go again. That's the way.</p>
                <div className="mt-4 flex justify-center gap-2">
                  <button type="button" onClick={() => start(tier)} className="rounded-full bg-accent px-5 py-2 text-sm font-bold text-ink">Play again ⏎</button>
                  <button type="button" onClick={() => setScreen("title")} className="rounded-full border border-line px-5 py-2 text-sm font-semibold text-muted hover:text-text">Change rank</button>
                </div>
              </div>
            </div>
          )}
        </div>
      </main>
    </div>
  );
}
