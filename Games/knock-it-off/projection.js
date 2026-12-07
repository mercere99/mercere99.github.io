"use strict";

// Ground depth recedes toward the back wall. Elevation is a vertical distance
// at that depth, so standing pieces, furniture fronts, and drops stay upright.
function createRoomProjection(board, layout) {
  const { WALL } = typeof module !== "undefined" && module.exports ? require("./rules.js") : KnockRules;
  const tile = 64, row = 23, lens = Math.max(48, board.height * 7);
  const { base, lowest } = layout;
  const span = board.maxHeight - base;
  const firstTier = Math.max(1, lowest - base);
  const firstRise = lowest > base ? 72 : 28;
  function elevation(h) {
    const steps = Math.max(0, h - base);
    return steps <= firstTier ? firstRise * steps / firstTier : firstRise + (steps - firstTier) * 10;
  }
  const edgeHeights = board.tiles.map((h, p) => {
    if (h < 0) return h === WALL ? elevation(lowest) + (layout.perimeter[p] ? 7 : 9) : -Infinity;
    const group = layout.owners[p];
    const back = group?.backHeight && Math.floor(p / board.width) === group.minY ? group.backHeight : 0;
    return elevation(h) + back;
  });
  const distance = Array(board.height + 1);
  distance[board.height] = 0;
  for (let y = board.height - 1; y >= 0; y--) {
    const near = distance[y + 1], scale = lens / (lens + near);
    let far = near + 1;
    for (let x = 0; x < board.width && y + 1 < board.height; x++) {
      const p = y * board.width + x, behind = board.tiles[p], front = edgeHeights[p + board.width];
      if (behind < 0 || front <= elevation(behind)) continue;
      // Invert the projection to leave a visible strip behind a higher front
      // edge. Work from the foreground back so the perspective scale is known.
      const needed = (near * row + front + 14) * scale;
      far = Math.max(far, lens * (needed - elevation(behind)) / (lens * row - needed));
    }
    distance[y] = far;
  }
  const far = distance[0], backScale = lens / (lens + far);
  const floorDepth = far * row * backScale;
  const width = board.width * tile + 28;
  // Reserve the space above the back row for an upright cat sprite and its hop.
  const frontY = tile + floorDepth + elevation(base + span) * backScale;
  const height = frontY + 12;

  function project(x, y, h = base) {
    const r = Math.max(0, Math.min(board.height - 1, Math.floor(y)));
    const d = distance[r] + (y - r) * (distance[r + 1] - distance[r]);
    const scale = lens / (lens + d);
    return { x: width / 2 + (x - board.width / 2) * tile * scale,
      y: frontY - (d * row + elevation(h)) * scale, scale };
  }

  const rests = board.tiles.map((h, p) => {
    const y = Math.floor(p / board.width), z = Math.max(base, h);
    const top = project(0, y, z).y, bottom = project(0, y + 1, z).y;
    const next = edgeHeights[p + board.width] ?? -Infinity;
    const exposed = bottom - top - Math.max(0, next - elevation(z)) * project(0, y + 1, z).scale;
    return { offset: .5 * Math.min(1, Math.max(0, exposed / (bottom - top))), space: exposed };
  });
  function rest(x, y) {
    const col = Math.max(0, Math.min(board.width - 1, x));
    const r = Math.max(0, Math.min(board.height - 1, y));
    return rests[r * board.width + col];
  }
  function anchor(x, y, h) {
    // During a move interpolate the resting offsets of the adjacent squares.
    const left = Math.floor(x), back = Math.floor(y), dx = x - left, dy = y - back;
    const blend = (a, b, t) => a + (b - a) * t;
    const rear = rest(left, back), near = rest(left, back + 1);
    const offset = blend(blend(rear.offset, rest(left + 1, back).offset, dx),
      blend(near.offset, rest(left + 1, back + 1).offset, dx), dy);
    return { ...project(x + .5, y + offset, h), space: rear.space };
  }
  return { tile, width, height, floorDepth, elevation, project, anchor };
}

if (typeof module !== "undefined" && module.exports) module.exports = { createRoomProjection };
