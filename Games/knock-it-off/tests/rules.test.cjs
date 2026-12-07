"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { parseLevel, initialState, applyMove, Run, WALL, VOID } = require("../rules.js");
const { solve, replay, possiblePushes, makeEstimate } = require("../solver.cjs");
const { buildWinningIndex, evaluatePushes, analyzeRoute } = require("../difficulty.cjs");
const { arrange, surfaces } = require("../interiors.js");
const { createRoomProjection } = require("../projection.js");
const Progress = require("../progress.js");
const { levels, all } = require("../levels.js");

const board = (heights, objects, options) => parseLevel({ name: "Test board", heights, objects }, options);

test("parser accepts padded voids, either wall syntax, and compound symbols", () => {
  const b = board(["110# ", "1"], ["+*#..", "$.."]);
  assert.equal(b.width, 5);
  assert.deepEqual(b.tiles, [1, 1, WALL, WALL, VOID, 1, VOID, VOID, VOID, VOID]);
  assert.deepEqual(b.targets, [0, 1]);
  assert.deepEqual(b.items, [1, 5]);
});

test("malformed maps identify the problem and the offending square", () => {
  for (const [h, o, message] of [
    [["111"], ["@@x"], /second cat at \(1,0\)/],
    [["11#"], ["@$x"], /on wall or void at \(2,0\)/],
    [["1?1"], ["@$x"], /unknown height.*\(1,0\)/],
    [["111"], ["@!x"], /unknown object.*\(1,0\)/],
    [["111"], [".$x"], /missing cat/],
    [["111"], ["@.$"], /missing paw print/],
    [["111"], ["@xx"], /fewer items/],
    [["111"], ["@$x", "..."], /row counts/],
  ]) assert.throws(() => board(h, o), message);
  assert.throws(() => parseLevel({ heights:["111"], objects:["@$x"], expected:["3,0"] }), /invalid expected target/);
});

test("walks can jump any height, push rules give distinct reasons, and edges never wrap", () => {
  const jump = board(["0300"], ["@.$x"]);
  assert.equal(applyMove(jump, initialState(jump), "R").rise, 3);
  for (const [h, o, dir, why] of [
    ["011", "@$x", "R", "height"], ["112", "@$x", "R", "uphill"],
    ["1111", "@$$x", "R", "occupied"], ["111", "x@$", "R", "edge"], ["111", "@$x", "L", "wall"],
  ]) {
    const b = board([h], [o]), state = initialState(b), result = applyMove(b, state, dir);
    assert.equal(result.reason, why); assert.equal(result.state, state);
  }
  const relaxed = board(["011"], ["@$x"], {sameHeight:false});
  assert.ok(applyMove(relaxed, initialState(relaxed), "R").state.won);
});

test("pushing to a lower tile and undoing restore the complete previous position", () => {
  const b = board(["33300"], [".@$.x"]), run = new Run(b), before = run.state;
  const push = run.move("R");
  assert.equal(push.drop, 3);
  assert.deepEqual(run.state.items, [3]); assert.equal(run.state.pushes, 1);
  assert.deepEqual(before.items, [2]); assert.ok(run.undo()); assert.equal(run.state, before);
  assert.ok(!run.undo());
});

test("filled targets, surplus items, blocked terminal moves, and both solver metrics", () => {
  const b = board(["11111","11111"], ["@.$x.", "$...."]), run = new Run(b);
  run.move("R"); run.move("R");
  assert.ok(run.state.won); assert.equal(run.move("L").reason, "cleared");
  assert.ok(!run.undo()); assert.equal(run.history.length, 2);
  assert.equal(solve(b, "moves").cost, 2); assert.equal(solve(b, "pushes").cost, 1);
  assert.ok(replay(b, solve(b).route).won);
  const done = board(["111"], ["@*."]);
  assert.equal(solve(done).cost, 0);
  const trap = board(["111","111"], ["$@x","..."]);
  assert.equal(solve(trap), null);
});

test("progress follows IDs after reordering and preserves the best score across writers", () => {
  let value = "{bad", store = {getItem: () => value, setItem: (_, v) => { value = v; }};
  const a = new Progress(all, store), b = new Progress(all, store);
  a.record("first-steps", 7); a.earned.add("goodKitty"); a.write();
  b.record("first-steps", 1); b.write({ last: "top-shelf", heights: true });
  const read = new Progress([...all].reverse(), store);
  assert.equal(read.last, "top-shelf"); assert.equal(read.best["first-steps"], 1); assert.ok(read.earned.has("goodKitty"));
  a.write({sfx: false});
  assert.equal(JSON.parse(value).best["first-steps"], 1);
  assert.equal(JSON.parse(value).last, "top-shelf");
  assert.equal(JSON.parse(value).heights, true);
  const privateRun = new Progress(levels, {getItem() { throw Error(); }, setItem() { throw Error(); }});
  privateRun.record("first-steps", 1); privateRun.write(); assert.equal(privateRun.best["first-steps"], 1);
});

test("Tea for Two requires setting a piece aside before finishing the other", () => {
  const b = parseLevel(levels.find(l => l.id === "tea-for-two"));
  // Restrict each search to a single turn per piece. A complete solution under
  // either ordering would let the player bypass the lesson.
  for (const first of [0, 1]) {
    const queue = [{ state: initialState(b), switched: false }], seen = new Set();
    for (let i = 0; i < queue.length; i++) {
      const { state, switched } = queue[i];
      assert.equal(state.won, false, "A sequential solution bypassed temporary parking");
      const key = [state.cat, ...state.items, switched].join(",");
      if (seen.has(key)) continue;
      seen.add(key);
      if (!switched && b.targetSet.has(state.items[first])) queue.push({state, switched: true});
      const allowed = switched ? 1 - first : first;
      for (const dir of ["L", "R", "U", "D"]) {
        const result = applyMove(b, state, dir);
        if (result.kind === "walk" || (result.kind === "push" && result.item === allowed)) {
          queue.push({state: result.state, switched});
        }
      }
    }
  }
  assert.ok(replay(b, require("./solutions.json")["tea-for-two"]).won);
});

test("reverse push distances agree with forward searches across cat regions, including spare objects", () => {
  for (const [heights, objects, opts] of [
    [["11000"], ["@.$.x"]],
    [["00000"], ["@.$.x"]],
    [["0010","0010","0000"], ["..$.","@..x",".$.."], { sameHeight:false }],
  ]) {
    const b = board(heights, objects, opts), index = buildWinningIndex(b);
    for (const [i, held] of b.items.entries()) for (const [pos, tile] of b.tiles.entries()) {
      if (tile < 0 || b.items.some((item, j) => j !== i && item === pos)) continue;
      const items = b.items.map(item => item === held ? pos : item);
      for (const [cat, height] of b.tiles.entries()) {
        if (height < 0 || items.includes(cat)) continue;
        const forward = solve({ ...b, start: cat, items }, "pushes");
        assert.equal(index.distance(cat, items), forward?.cost ?? Infinity);
      }
    }
  }
});

test("the third puzzle has a plausible losing opening and Undo restores its winning choice", () => {
  const b = parseLevel(levels[2]), index = buildWinningIndex(b), estimate = makeEstimate(b);
  const start = initialState(b), opening = evaluatePushes(b, start, index, estimate);
  assert.equal(opening.legal - opening.dead, 1);
  assert.ok(opening.dead >= 3 && opening.tempting >= 1);
  const trap = possiblePushes(b, start.cat, start.items).find(push =>
    estimate(push.items) <= estimate(start.items) && !Number.isFinite(index.distance(push.cat, push.items)));
  const run = new Run(b);
  for (const direction of trap.segment) run.move(direction);
  // Verify the dead end by exploring ordinary player moves independently of the push index.
  const queue = [run.state], seen = new Set();
  for (let head = 0; head < queue.length; head++) {
    const s = queue[head], key = [s.cat, ...s.items].join(",");
    if (seen.has(key)) continue;
    seen.add(key);
    assert.equal(s.won, false);
    for (const dir of ["L","U","R","D"]) {
      const move = applyMove(b, s, dir);
      if (move.kind !== "blocked") queue.push(move.state);
    }
  }
  assert.ok(run.undo());
  assert.ok(Number.isFinite(index.distance(run.state.cat, run.state.items)));
  const last = levels.at(-1);
  const finale = analyzeRoute(parseLevel(last), require("./solutions.json")[last.id]);
  assert.ok(last.par >= 120 && finale.deceptiveForks >= 20);
});

test("walkable furniture covers exactly the raised squares, including disconnected pieces", () => {
  for (const def of all) {
    const b = parseLevel(def), layout = arrange(b, def);
    for (const [p, height] of b.tiles.entries()) {
      const group = layout.owners[p];
      assert.equal(Boolean(group), height > layout.base, def.id);
      if (group) assert.ok(surfaces[group.kind] && group.h === height && group.cells.includes(p));
    }
  }
  const def = { room:"living", heights:["11011"], objects:["@.$.x"], furniture:["sofa"] };
  const b = parseLevel(def), layout = arrange(b, def);
  assert.equal(layout.groups.length, 2);
  assert.notEqual(layout.owners[0], layout.owners[4]);
  assert.throws(() => arrange(b, { ...def, floorHeight:1 }), /floor height/);
  assert.throws(() => arrange(b, { ...def, furniture:["unknown"] }), /furniture/);
});

test("signature furniture puzzles in each room require a drop", () => {
  for (const id of ["sink-or-swim", "the-mantelpiece", "under-the-quilt", "book-return", "under-the-eaves"]) {
    const def = levels.find(l => l.id === id);
    const b = parseLevel(def);
    assert.equal(b.items.length, b.targets.length);
    const totalHeight = cells => cells.reduce((sum, p) => sum + b.tiles[p], 0);
    assert.ok(totalHeight(b.items) > totalHeight(b.targets), def.name);
  }
});

test("the shallow camera keeps every landing visible behind higher furniture", () => {
  for (const def of all) {
    const b = parseLevel(def), camera = createRoomProjection(b, arrange(b, def));
    for (const [p, h] of b.tiles.entries()) {
      if (h < 0) continue;
      const x = p % b.width, y = Math.floor(p / b.width), foot = camera.anchor(x, y, h);
      const back = camera.project(x + .5, y, h), forward = b.tiles[p + b.width];
      const edge = camera.project(x + .5, y + 1, Math.max(h, forward ?? h));
      assert.ok(foot.y > back.y && foot.y < edge.y, def.name + " concealed a landing");
      assert.ok(foot.space >= 12 * foot.scale, def.name + " left too little visible floor");
      assert.ok(foot.x > 0 && foot.x < camera.width && foot.y > 0 && foot.y < camera.height);
      assert.ok(foot.y >= (camera.tile * .9 + 11) * foot.scale, def.name + " clips a jumping cat");
    }
  }
  const tutorial = parseLevel(levels[0]), camera = createRoomProjection(tutorial, arrange(tutorial, levels[0]));
  const back = camera.project(1, 0, 1), near = camera.project(1, 1, 1);
  const side = camera.project(2, 1, 1), floor = camera.project(1, 1, 0);
  assert.ok(near.y - back.y < (side.x - near.x) * .4, "The tabletop reads as a steep plane");
  assert.equal(near.x, floor.x, "A table leg must stand vertically");
  assert.ok(floor.y > near.y);
});
