// Difficulty, by belt. depth = max plies, time = ms budget, noise = random cp
// added to each root move, blunder = chance of a random legal move.
export const LEVELS = [
  { belt: "White", color: "#e8e6e1", blurb: "Learning the basics. Hangs pieces.", depth: 1, time: 300, noise: 90, blunder: 0.15, quiesce: false },
  { belt: "Blue", color: "#3b82f6", blurb: "Knows the moves. Misses tactics.", depth: 2, time: 600, noise: 40, blunder: 0.05, quiesce: false },
  { belt: "Purple", color: "#a855f7", blurb: "Solid club player. Punishes free pieces.", depth: 3, time: 1200, noise: 15, blunder: 0, quiesce: true },
  { belt: "Brown", color: "#a16207", blurb: "Sees combinations a few moves deep.", depth: 5, time: 2500, noise: 0, blunder: 0, quiesce: true },
  { belt: "Black", color: "#111111", blurb: "Full strength. Bring your A game.", depth: 64, time: 5000, noise: 0, blunder: 0, quiesce: true },
];

export const HINT_LEVEL = { depth: 64, time: 1500, noise: 0, blunder: 0, quiesce: true };
