"use strict";

const KnockFurnitureArt = (() => {
  // Measured source rectangles in the transparent, front-elevation atlas.
  const fronts = {
    table: [13, 126, 391, 220], cabinet: [443, 108, 369, 243], sofa: [843, 168, 401, 157],
    desk: [10, 527, 396, 212], bed: [417, 506, 420, 248], drawer: [853, 500, 388, 244],
    books: [8, 920, 399, 264], trunk: [442, 944, 370, 215], shelf: [836, 965, 415, 163],
  };
  const details = {
    sofaBack: [13, 119, 395, 191], headboard: [440, 96, 375, 235], ottoman: [847, 160, 394, 164],
    pillow: [18, 547, 376, 174], lamp: [527, 428, 198, 391], fern: [896, 432, 309, 394],
    crate: [45, 896, 322, 329], linens: [414, 920, 395, 296], books: [848, 944, 385, 265],
  };
  const materials = ["oak", "walnut", "marble", "velvet", "quilt", "leather", "parquet", "tile", "linen"];
  const source = document.currentScript.src;

  function load(onChange) {
    function image(name) {
      const sheet = new Image();
      sheet.onload = onChange;
      sheet.src = new URL("furniture/" + name + ".webp", source).href;
      return sheet;
    }
    return { fronts: image("fronts"), materials: image("materials"), details: image("details") };
  }
  function ready(sheet) { return sheet.complete && sheet.naturalWidth > 0; }
  function sourceRect(sheet, rect) {
    const ratio = sheet.naturalWidth / 1254;
    return rect.map(n => n * ratio);
  }

  // Map one continuous material across a projected horizontal band. Thin
  // strips follow the receding side edges, including at changes in row depth.
  function surface(ctx, art, camera, name, bounds, y, end, h) {
    if (!ready(art.materials)) return;
    const index = materials.indexOf(name), size = art.materials.naturalWidth / 3;
    const u = (index % 3) * size + 1, v = Math.floor(index / 3) * size + 1;
    const { left, right, top, bottom } = bounds;
    const strips = Math.max(1, Math.ceil((camera.project(left, end, h).y - camera.project(left, y, h).y) / 4));
    for (let i = 0; i < strips; i++) {
      const a = y + (end - y) * i / strips, b = y + (end - y) * (i + 1) / strips;
      const far = camera.project(left, a, h), near = camera.project(right, b, h);
      const mid = (a + b) / 2, x = camera.project(left, mid, h).x;
      const w = camera.project(right, mid, h).x - x;
      ctx.drawImage(art.materials, u, v + (a - top) / (bottom - top) * (size - 2),
        size - 2, (b - a) / (bottom - top) * (size - 2), x - .35, far.y, w + .7, near.y - far.y + .45);
    }
  }

  // Keep the proportions of the feet, posts, brackets, or rolled corners.
  // The middle section can span several squares.
  function stretchPanel(ctx, sheet, rect, x, y, w, h, capFraction) {
    const [sx, sy, sw, sh] = rect, cap = sw * capFraction;
    const edge = Math.min(w * capFraction, h * cap / sh * 1.15);
    ctx.drawImage(sheet, sx, sy, cap, sh, x, y, edge + .2, h);
    ctx.drawImage(sheet, sx + cap, sy, sw - 2 * cap, sh, x + edge, y, w - 2 * edge + .2, h);
    ctx.drawImage(sheet, sx + sw - cap, sy, cap, sh, x + w - edge, y, edge, h);
  }
  function detail(ctx, art, name, x, y, w, h) {
    if (!ready(art.details)) return false;
    const rect = sourceRect(art.details, details[name]);
    if (name === "headboard" || name === "sofaBack" || name === "ottoman") {
      stretchPanel(ctx, art.details, rect, x, y, w, h, .16);
    } else ctx.drawImage(art.details, ...rect, x, y, w, h);
    return true;
  }
  function front(ctx, art, form, x, y, w, h) {
    if (!ready(art.fronts) || w <= 0 || h <= 0) return false;
    const rect = sourceRect(art.fronts, fronts[form]);
    if (["cabinet", "drawer", "books"].includes(form)) {
      const count = Math.max(1, Math.round(w / (h * (form === "books" ? 2.5 : 2.9))));
      for (let i = 0; i < count; i++) ctx.drawImage(art.fronts, ...rect, x + w * i / count, y, w / count + .2, h);
    } else {
      stretchPanel(ctx, art.fronts, rect, x, y, w, h, form === "desk" ? .31 : .18);
    }
    return true;
  }
  return { load, surface, front, detail };
})();
