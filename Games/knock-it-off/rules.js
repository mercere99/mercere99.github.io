"use strict";

// Squares are row-major indices. Item order stays stable for art and achievements.
const KnockRules = (() => {
  const WALL = -2, VOID = -1;
  const directions = { U: [0, -1], R: [1, 0], D: [0, 1], L: [-1, 0] };

  function parseLevel(def, { sameHeight = true } = {}) {
    function invalid(message) { throw new Error((def.name || def.id || "Level") + ": " + message); }
    const { heights, objects } = def;
    if (![heights, objects].every(grid => Array.isArray(grid) && grid.length && grid.every(row => typeof row === "string"))) {
      invalid("expected two nonempty arrays of text rows");
    }
    if (heights.length !== objects.length) invalid("height and object grids have different row counts");
    const width = Math.max(...heights.concat(objects).map(row => row.length));
    const height = heights.length, tiles = [], targets = [], items = [];
    let start = -1;
    for (let y = 0; y < height; y++) {
      for (let x = 0; x < width; x++) {
        const h = heights[y][x] ?? " ", o = objects[y][x] ?? ".";
        const at = "(" + x + "," + y + ")";
        if (!"0123456789# ".includes(h)) invalid("unknown height '" + h + "' at " + at);
        if (!". #@$x*+".includes(o)) invalid("unknown object '" + o + "' at " + at);
        const tile = h === "#" || o === "#" ? WALL : h === " " ? VOID : Number(h);
        const pos = tiles.length;
        tiles.push(tile);
        if (". #".includes(o)) continue;
        if (tile < 0) invalid("object '" + o + "' on wall or void at " + at);
        if (o === "@" || o === "+") {
          if (start !== -1) invalid("second cat at " + at);
          start = pos;
        }
        if (o === "$" || o === "*") items.push(pos);
        if ("x*+".includes(o)) targets.push(pos);
      }
    }
    if (start < 0) invalid("missing cat");
    if (!targets.length) invalid("missing paw print");
    if (items.length < targets.length) invalid("fewer items than paw prints");
    const targetSet = new Set(targets);
    let expected = null;
    if (def.expected !== undefined) {
      if (!Array.isArray(def.expected) || def.expected.length !== items.length) invalid("expected one target per item");
      expected = def.expected.map(coord => {
        const [x, y] = String(coord).split(",").map(Number);
        const pos = y * width + x;
        if (coord !== x + "," + y || !Number.isInteger(x) || !Number.isInteger(y) ||
            x < 0 || x >= width || !targetSet.has(pos)) invalid("invalid expected target " + coord);
        return pos;
      });
      if (new Set(expected).size !== expected.length) invalid("duplicate expected target");
    }
    const neighbors = tiles.map((_, pos) => {
      const adjacent = {};
      for (const [dir, [dx, dy]] of Object.entries(directions)) {
        const x = pos % width + dx, y = Math.floor(pos / width) + dy;
        const next = y * width + x;
        adjacent[dir] = x >= 0 && x < width && y >= 0 && y < height && tiles[next] >= 0 ? next : -1;
      }
      return adjacent;
    });
    return { width, height, tiles, neighbors, targets, targetSet, items, start, expected, sameHeight,
      maxHeight: Math.max(...tiles), walkable: tiles.filter(h => h >= 0).length };
  }

  function filledCount(board, items) { return items.filter(pos => board.targetSet.has(pos)).length; }

  function initialState(board) {
    return { cat: board.start, items: board.items.slice(), facing: 1, moves: 0, pushes: 0,
      won: filledCount(board, board.items) === board.targets.length };
  }

  // The authoring solver uses the same push rules as the browser.
  function pushBlock(board, items, stand, from, to) {
    if (board.sameHeight && board.tiles[stand] !== board.tiles[from]) return "height";
    if (to < 0) return "edge";
    if (items.includes(to)) return "occupied";
    if (board.tiles[to] > board.tiles[from]) return "uphill";
    return null;
  }

  function applyMove(board, state, dir) {
    const next = board.neighbors[state.cat][dir];
    if (next === undefined) throw new Error("Unknown direction " + dir);
    if (state.won) return { state, kind: "blocked", reason: "cleared" };
    if (next < 0) return { state, kind: "blocked", reason: "wall" };
    const item = state.items.indexOf(next);
    const facing = dir === "L" ? -1 : dir === "R" ? 1 : state.facing;
    if (item === -1) {
      return { kind: "walk", rise: board.tiles[next] - board.tiles[state.cat],
        state: { ...state, cat: next, facing, moves: state.moves + 1 } };
    }
    const to = board.neighbors[next][dir];
    const reason = pushBlock(board, state.items, state.cat, next, to);
    if (reason) return { state, kind: "blocked", reason };
    const items = state.items.slice();
    items[item] = to;
    return { kind: "push", item, to, drop: board.tiles[next] - board.tiles[to], onTarget: board.targetSet.has(to),
      state: { cat: next, items, facing, moves: state.moves + 1, pushes: state.pushes + 1,
        won: filledCount(board, items) === board.targets.length } };
  }

  class Run {
    constructor(board) {
      this.board = board;
      this.state = initialState(board);
      this.history = [];
    }
    move(dir) {
      const result = applyMove(this.board, this.state, dir);
      if (result.kind !== "blocked") {
        if (this.history.length === 500) this.history.shift();
        this.history.push(this.state);
        this.state = result.state;
      }
      return result;
    }
    get canUndo() { return !this.state.won && this.history.length > 0; }
    undo() {
      if (!this.canUndo) return false;
      this.state = this.history.pop();
      return true;
    }
  }

  return { WALL, VOID, directions, parseLevel, initialState, applyMove, pushBlock, filledCount, Run };
})();
if (typeof module !== "undefined" && module.exports) module.exports = KnockRules;
