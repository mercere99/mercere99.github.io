"use strict";

const assert = require("node:assert/strict");
const { all, levels, rooms, options } = require("./levels.js");
const { parseLevel } = require("./rules.js");
const { solve, replay } = require("./solver.cjs");
const { analyzeRoute } = require("./difficulty.cjs");
const { arrange } = require("./interiors.js");
const solutions = require("./tests/solutions.json");

function check() {
  const [flag, id] = process.argv.slice(2);
  if (flag && !(flag === "--solve" && id) && flag !== "--difficulty") {
    throw new Error("Usage: node check.cjs [--solve level-id | --difficulty [level-id]]");
  }
  const selected = id ? all.filter(l => l.id === id) : flag === "--difficulty" ? levels : all;
  assert.ok(selected.length, "Unknown level " + id);
  assert.equal(new Set(rooms.map(r => r.id)).size, rooms.length, "Duplicate room ID");
  assert.equal(new Set(all.map(l => l.id)).size, all.length, "Duplicate level ID");
  if (flag === "--difficulty") console.log("Puzzle                 Par   Opening*   Losing*   Only safe   Misleading forks\n* Losing / legal pushes, at the opening and across the reference solution.");
  for (const def of selected) {
    assert.match(def.id, /^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    const board = parseLevel(def, options);
    arrange(board, def);
    if (flag === "--difficulty") {
      const a = analyzeRoute(board, solutions[def.id]);
      const format = (bad, legal) => (bad + "/" + legal).padStart(9);
      console.log(def.name.padEnd(21), String(def.par).padStart(3), format(a.opening?.dead ?? 0, a.opening?.legal ?? 0),
        format(a.dead, a.legal), String(a.forced).padStart(11), String(a.deceptiveForks).padStart(17));
      continue;
    }
    const moves = solve(board, "moves"), pushes = solve(board, "pushes");
    assert.ok(moves && pushes, def.name + " has no solution");
    for (const search of [moves, pushes]) assert.ok(replay(board, search.route).won, "Solver replay failed in " + def.name);
    if (!flag) {
      assert.equal(moves.cost, def.par, def.name + " has incorrect move par");
      assert.ok(Object.hasOwn(solutions, def.id), "Missing reference solution for " + def.id);
      const known = replay(board, solutions[def.id]);
      assert.ok(known.won && known.moves === def.par, def.name + " reference solution failed");
    }
    console.log(def.name.padEnd(20), String(moves.cost).padStart(3), "moves", String(pushes.cost).padStart(3), "pushes");
    if (flag) console.log(moves.route);
  }
  if (!flag) assert.equal(Object.keys(solutions).length, all.length, "Obsolete reference solution");
}
try { check(); } catch (error) { console.error(error.message); process.exitCode = 1; }
