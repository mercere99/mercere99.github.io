"use strict";

const { initialState, applyMove, pushBlock } = require("./rules.js");
const { makeEstimate, possiblePushes, opposite } = require("./solver.cjs");

// Start with every solved position and undo every geometrically legal push.
// A cat may walk anywhere in its connected region between pushes. Cells in
// different regions with identical object positions must be indexed separately.
function buildWinningIndex(board, maxPositions = Infinity) {
  const regions = new Map(), positions = [];
  const tiles = board.tiles, adjacent = board.neighbors.map(n => Object.values(n).filter(p => p >= 0));
  const floor = tiles.flatMap((h, p) => h >= 0 ? [p] : []);
  const keyFor = items => items.slice().sort((a, b) => a - b).join(",");
  function add(cat, items, depth) {
    const key = keyFor(items);
    let region = regions.get(key);
    if (!region) { region = new Uint32Array(tiles.length); regions.set(key, region); }
    if (region[cat]) return;
    if (positions.length >= maxPositions) throw new RangeError("Winning-position search limit exceeded");
    const id = positions.length + 1;
    positions.push({ cat, items, depth, region, id });
    const queue = [cat];
    region[cat] = id;
    for (let i = 0; i < queue.length; i++) {
      for (const next of adjacent[queue[i]]) {
        if (region[next] || items.includes(next)) continue;
        queue.push(next); region[next] = id;
      }
    }
  }
  // A board with spare items is solved with those items on any free squares.
  function seed(items, start) {
    if (items.length === board.items.length) {
      for (const cat of floor) if (!items.includes(cat)) add(cat, items, 0);
      return;
    }
    for (let i = start; i < floor.length; i++) {
      if (!board.targetSet.has(floor[i])) seed([...items, floor[i]], i + 1);
    }
  }
  seed(board.targets, 0);
  for (let head = 0; head < positions.length; head++) {
    const { items, depth, region, id } = positions[head];
    for (const [i, landing] of items.entries()) {
      for (const backwards of Object.values(opposite)) {
        const from = board.neighbors[landing][backwards];
        if (from < 0 || region[from] !== id) continue;
        const stand = board.neighbors[from][backwards];
        if (stand < 0 || items.includes(stand) || pushBlock(board, [], stand, from, landing)) continue;
        const earlier = items.slice();
        earlier[i] = from;
        add(stand, earlier, depth + 1);
      }
    }
  }
  function distance(cat, items) {
    const id = regions.get(keyFor(items))?.[cat];
    return id ? positions[id - 1].depth : Infinity;
  }
  return { distance, positions };
}

function evaluatePushes(board, state, index, estimate) {
  const lowerBound = estimate(state.items);
  const result = { legal: 0, dead: 0, tempting: 0 };
  for (const push of possiblePushes(board, state.cat, state.items)) {
    result.legal++;
    if (Number.isFinite(index.distance(push.cat, push.items))) continue;
    result.dead++;
    // Even with an optimal assignment of objects to individual goals, this
    // losing push looks at least as good as the position before it.
    const after = estimate(push.items);
    if (Number.isFinite(after) && after <= lowerBound) result.tempting++;
  }
  return result;
}

function analyzeRoute(board, route, index = buildWinningIndex(board), estimate = makeEstimate(board)) {
  let state = initialState(board), opening = null;
  let legal = 0, dead = 0, tempting = 0, forced = 0, forcedTempting = 0, deceptiveForks = 0;
  for (const dir of route) {
    const move = applyMove(board, state, dir);
    if (move.kind === "blocked") throw new Error("Illegal reference move " + dir);
    if (move.kind === "push") {
      const choices = evaluatePushes(board, state, index, estimate);
      opening ??= choices;
      legal += choices.legal; dead += choices.dead; tempting += choices.tempting;
      if (choices.dead && choices.legal - choices.dead === 1) {
        forced++;
        if (choices.tempting) forcedTempting++;
      }
      if (choices.tempting) deceptiveForks++;
    }
    state = move.state;
  }
  if (!state.won) throw new Error("Reference route did not solve the board");
  return { opening, legal, dead, tempting, forced, forcedTempting, deceptiveForks };
}

module.exports = { buildWinningIndex, evaluatePushes, analyzeRoute };
