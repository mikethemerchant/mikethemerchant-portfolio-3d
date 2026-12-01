import { bestMove } from "./engine.js";

self.onmessage = (e) => {
  const { id, fen, cfg } = e.data;
  self.postMessage({ id, result: bestMove(fen, cfg) });
};
