"use strict";

const { directions, pushBlock, initialState, applyMove } = require("./rules.js");
const opposite = { U: "D", D: "U", L: "R", R: "L" };
const keys = Object.keys(directions);

class Frontier {
  constructor() { this.nodes = []; }
  before(a, b) { return a.score < b.score || (a.score === b.score && a.cost > b.cost); }
  add(node) {
    const heap = this.nodes;
    let i = heap.length;
    heap.push(node);
    while (i > 0) {
      const parent = (i - 1) >> 1;
      if (!this.before(node, heap[parent])) break;
      heap[i] = heap[parent];
      i = parent;
    }
    heap[i] = node;
  }
  take() {
    const heap = this.nodes, first = heap[0], last = heap.pop();
    if (heap.length) {
      let i = 0;
      while (2 * i + 1 < heap.length) {
        let child = 2 * i + 1;
        if (child + 1 < heap.length && this.before(heap[child + 1], heap[child])) child++;
        if (!this.before(heap[child], last)) break;
        heap[i] = heap[child];
        i = child;
      }
      heap[i] = last;
    }
    return first;
  }
}

// Reverse legal pushes on an empty board give a lower bound and detect dead squares.
function goalDistances(board, goal) {
  const distance = Array(board.tiles.length).fill(Infinity), queue = [goal];
  distance[goal] = 0;
  for (let i = 0; i < queue.length; i++) {
    const to = queue[i];
    for (const dir of keys) {
      const from = board.neighbors[to][opposite[dir]];
      if (from < 0 || distance[from] !== Infinity) continue;
      const stand = board.neighbors[from][opposite[dir]];
      if (stand < 0 || pushBlock(board, [], stand, from, to)) continue;
      distance[from] = distance[to] + 1;
      queue.push(from);
    }
  }
  return distance;
}

function makeEstimate(board) {
  const distances = board.targets.map(goal => goalDistances(board, goal));
  const cache = new Map();
  return function estimate(items) {
    const key = items.join(",");
    if (cache.has(key)) return cache.get(key);
    let best = Infinity;
    const reserved = new Set();
    function assign(goal, cost) {
      if (cost >= best) return;
      if (goal === distances.length) { best = cost; return; }
      for (const pos of items) {
        if (reserved.has(pos)) continue;
        reserved.add(pos);
        assign(goal + 1, cost + distances[goal][pos]);
        reserved.delete(pos);
      }
    }
    assign(0, 0);
    cache.set(key, best);
    return best;
  };
}

function walkingPaths(board, cat, items) {
  const paths = Array(board.tiles.length), queue = [cat];
  paths[cat] = "";
  for (let i = 0; i < queue.length; i++) {
    const at = queue[i];
    for (const dir of keys) {
      const next = board.neighbors[at][dir];
      if (next < 0 || paths[next] !== undefined || items.includes(next)) continue;
      paths[next] = paths[at] + dir;
      queue.push(next);
    }
  }
  return paths;
}

function possiblePushes(board, cat, items) {
  const paths = walkingPaths(board, cat, items), choices = [];
  for (const [index, from] of items.entries()) {
    for (const dir of keys) {
      const stand = board.neighbors[from][opposite[dir]], to = board.neighbors[from][dir];
      if (stand < 0 || paths[stand] === undefined || pushBlock(board, items, stand, from, to)) continue;
      const moved = items.slice();
      moved[index] = to;
      choices.push({ cat: from, items: moved, segment: paths[stand] + dir, to, dir });
    }
  }
  return choices;
}

// A* over pushes. Each edge includes the shortest walk to the pushing square.
// With metric = "pushes" walking is free. Both searches are exact.
function solve(board, metric = "moves") {
  if (!["moves", "pushes"].includes(metric)) throw new Error("Unknown metric " + metric);
  const estimate = makeEstimate(board), frontier = new Frontier(), best = new Map();
  const sorted = items => items.slice().sort((a, b) => a - b);
  function offer(cat, items, cost, previous, segment) {
    const key = cat + ":" + items.join(",");
    if (cost >= (best.get(key) ?? Infinity)) return;
    const left = estimate(items);
    if (left === Infinity) return;
    best.set(key, cost);
    frontier.add({ cat, items, cost, score: cost + left, key, previous, segment, left });
  }
  offer(board.start, sorted(board.items), 0, null, "");
  while (frontier.nodes.length) {
    const node = frontier.take();
    if (node.cost !== best.get(node.key)) continue;
    if (node.left === 0) {
      const segments = [];
      for (let n = node; n.previous; n = n.previous) segments.push(n.segment);
      return { cost: node.cost, route: segments.reverse().join("") };
    }
    for (const push of possiblePushes(board, node.cat, node.items)) {
      offer(push.cat, sorted(push.items), node.cost + (metric === "moves" ? push.segment.length : 1), node, push.segment);
    }
  }
  return null;
}

function replay(board, route) {
  let state = initialState(board);
  for (const [i, dir] of [...route].entries()) {
    const result = applyMove(board, state, dir);
    if (result.kind === "blocked") throw new Error("Blocked at move " + (i + 1) + " (" + result.reason + ")");
    state = result.state;
  }
  return state;
}
module.exports = { solve, replay, makeEstimate, possiblePushes, opposite };
