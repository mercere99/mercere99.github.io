"use strict";
const assert = require("node:assert/strict");
const path = require("node:path");
const { pathToFileURL } = require("node:url");
const { chromium } = require("playwright");
const { levels, practice, options } = require("../levels.js");
const { parseLevel } = require("../rules.js");
const { arrange } = require("../interiors.js");
const { createRoomProjection } = require("../projection.js");
const solutions = require("./solutions.json");
const url = process.env.KNOCK_URL || pathToFileURL(path.resolve(__dirname, "../../knock_it_off.html")).href;
const arrow = { U: "ArrowUp", D: "ArrowDown", L: "ArrowLeft", R: "ArrowRight" };
const roomPictures = new Set(["sink-or-swim", "under-the-cushions", "under-the-quilt", "book-return", "moving-day"]);

async function choose(page, id) {
  await page.locator("#btn-levels").click();
  const choice = page.locator('[data-level="' + id + '"]');
  if (!await choice.isVisible()) await page.locator(".practice-group summary").click();
  await choice.click();
}
async function play(page, id) {
  for (const d of solutions[id]) await page.keyboard.press(arrow[d]);
  await page.locator("#overlay").waitFor({ state: "visible" });
}
async function picture(page, name) {
  if (!process.env.KNOCK_SHOTS) return;
  await page.evaluate(async () => {
    const image = new Image();
    image.src = getComputedStyle(document.querySelector("#stage-wrap"), "::before").backgroundImage.match(/url\(["']?(.*?)["']?\)/)[1];
    await image.decode();
    await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
  });
  await page.screenshot({path: path.join(process.env.KNOCK_SHOTS, name + ".png")});
}

async function checkVisiblePaws(page, def) {
  const board = parseLevel(def, options), camera = createRoomProjection(board, arrange(board, def));
  const spots = board.targets.map(p => {
    const a = camera.anchor(p % board.width, Math.floor(p / board.width), board.tiles[p]);
    return { x: a.x / camera.width, y: a.y / camera.height, rx: 23 * a.scale / camera.width,
      ry: Math.min(10.5 * a.scale, a.space * .43) / camera.height };
  });
  // Read the composited screenshot. A canvas with local WebP textures can be
  // displayed from file:// while the browser restricts reading its pixels.
  const shot = await page.locator("#game").screenshot();
  const coverage = await page.evaluate(async ({ src, spots }) => {
    const image = new Image(); image.src = src; await image.decode();
    const canvas = document.createElement("canvas");
    canvas.width = image.width; canvas.height = image.height;
    const ctx = canvas.getContext("2d"); ctx.drawImage(image, 0, 0);
    return spots.map(spot => {
      const w = Math.ceil(2 * spot.rx * canvas.width), h = Math.ceil(2 * spot.ry * canvas.height);
      const left = Math.floor(spot.x * canvas.width - w / 2), top = Math.floor(spot.y * canvas.height - h / 2);
      const { data } = ctx.getImageData(left, top, w, h);
      let painted = 0, inside = 0;
      for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
        const dx = (left + x + .5 - spot.x * canvas.width) / (spot.rx * canvas.width);
        const dy = (top + y + .5 - spot.y * canvas.height) / (spot.ry * canvas.height);
        if (dx * dx + dy * dy > .86) continue;
        inside++;
        const i = (y * w + x) * 4, [r, g, b] = data.subarray(i, i + 3);
        // Both the mint glaze and dark paw ink count toward the visible face.
        if (g - r > 25 && g - b > 12 && g >= 90) painted++;
      }
      return painted / inside;
    });
  }, { src: "data:image/png;base64," + shot.toString("base64"), spots });
  assert.ok(coverage.every(fraction => fraction > .86), def.name + " has an obscured paw " + coverage);
}

async function main() {
  const browser = await chromium.launch({ channel: process.env.KNOCK_CHANNEL || undefined, args: ["--mute-audio"] });
  try {
    const errors = [];
    const desktop = await browser.newPage({viewport: {width:1366, height:840}});
    desktop.on("pageerror", e => errors.push(e.message));
    await desktop.goto(url);
    assert.equal(await desktop.locator("#hud-name").textContent(), "First Steps");
    assert.equal(await desktop.locator("#hud-surface").textContent(), "On the kitchen table");
    await picture(desktop, "desktop");
    await desktop.locator("#btn-menu").click();
    await desktop.locator("#btn-ach").click();
    await desktop.keyboard.press("ArrowDown"); await desktop.keyboard.press("]");
    assert.equal(await desktop.locator("#hud-moves").textContent(), "0");
    assert.equal(await desktop.locator("#hud-name").textContent(), "First Steps");
    await desktop.keyboard.press("Escape");
    await desktop.keyboard.press("ArrowRight");
    await desktop.keyboard.press("]");
    await desktop.waitForTimeout(350);
    assert.equal(await desktop.locator("#hud-name").textContent(), "Off the Table");
    assert.ok(await desktop.locator("#overlay").isHidden(), "Stale win panel after navigation");
    await desktop.reload();
    assert.equal(await desktop.locator("#hud-name").textContent(), "Off the Table");
    await desktop.locator("#btn-levels").click();
    assert.match(await desktop.locator('[data-level="first-steps"]').textContent(), /Best 1/);
    await desktop.keyboard.press("Escape");
    await choose(desktop, "grand-buffet");
    assert.match(await desktop.locator("#hud-room").textContent(), /Practice/);
    await picture(desktop, "grand-buffet");
    await checkVisiblePaws(desktop, practice.find(p => p.id === "grand-buffet"));
    await choose(desktop, "first-steps");
    for (const [i, def] of levels.entries()) {
      assert.equal(await desktop.locator("#hud-name").textContent(), def.name);
      assert.equal(await desktop.locator("#stage-wrap").getAttribute("data-room"), def.room);
      if (roomPictures.has(def.id)) await picture(desktop, def.room);
      await play(desktop, def.id);
      assert.equal(Number(await desktop.locator("#hud-moves").textContent()), def.par);
      const [filled, total] = (await desktop.locator("#hud-goals").textContent()).split("/").map(Number);
      assert.equal(filled, total);
      if (i === levels.length - 1) assert.equal(await desktop.locator("#overlay-title").textContent(), "House complete!");
      await desktop.locator("#btn-next").click();
    }
    assert.equal(await desktop.locator("#clear-count").textContent(), levels.length + " of " + levels.length + " cleared");
    await desktop.keyboard.press("Escape");
    await desktop.reload();
    await desktop.locator("#btn-levels").click();
    assert.equal(await desktop.locator(".level-choice .best").count(), levels.length);
    await desktop.keyboard.press("Escape");
    await choose(desktop, practice[0].id);
    await desktop.keyboard.press("[");
    assert.equal(await desktop.locator("#hud-name").textContent(), practice[0].name);
    await play(desktop, practice[0].id);
    assert.equal(await desktop.locator("#overlay-title").textContent(), "Puzzle clear!");
    await desktop.locator("#btn-next").click();
    await desktop.reload();
    assert.match(await desktop.locator("#hud-room").textContent(), /Practice/);
    for (const def of practice.slice(1)) {
      assert.equal(await desktop.locator("#hud-name").textContent(), def.name);
      await play(desktop, def.id);
      assert.equal(Number(await desktop.locator("#hud-moves").textContent()), def.par);
      await desktop.locator("#btn-next").click();
    }
    assert.ok(await desktop.locator("#level-dialog").isVisible());
    assert.equal(await desktop.locator("#clear-count").textContent(), levels.length + " of " + levels.length + " cleared");
    assert.equal(await desktop.locator(".practice-group .best").count(), practice.length);
    await desktop.keyboard.press("Escape");
    await desktop.locator("#return-house").click();
    assert.equal(await desktop.locator("#hud-name").textContent(), levels[0].name);

    const mobile = await browser.newPage({viewport:{width:390,height:844}, deviceScaleFactor:2, isMobile:true, hasTouch:true, reducedMotion:"reduce"});
    mobile.on("pageerror", e => errors.push(e.message));
    await mobile.goto(url);
    await picture(mobile, "phone");
    await mobile.locator('.dpad [data-dir="R"]').tap();
    await mobile.locator("#overlay").waitFor({state:"visible"});
    assert.match(await mobile.locator("#win-awards").textContent(), /Paws On, Good Kitty, Minimalist/);
    assert.ok(await mobile.locator("#feedback").isHidden());
    await picture(mobile, "phone-clear");
    await mobile.locator("#btn-next").tap();
    await mobile.locator('.dpad [data-dir="R"]').tap();
    assert.equal(await mobile.locator("#hud-surface").textContent(), "On the kitchen table");
    await mobile.locator("#btn-undo").tap();
    assert.equal(await mobile.locator("#hud-surface").textContent(), "On the floor");
    assert.equal(await mobile.locator("#hud-moves").textContent(), "0");
    const client = await mobile.context().newCDPSession(mobile);
    const box = await mobile.locator("#game").boundingBox();
    const x = box.x + box.width / 2, y = box.y + box.height / 2;
    await client.send("Input.dispatchTouchEvent", {type:"touchStart",touchPoints:[{x,y}]});
    await client.send("Input.dispatchTouchEvent", {type:"touchMove",touchPoints:[{x:x+52,y}]});
    await client.send("Input.dispatchTouchEvent", {type:"touchEnd",touchPoints:[]});
    assert.equal(await mobile.locator("#hud-moves").textContent(), "1");
    await mobile.locator("#btn-menu").tap();
    await mobile.locator("#show-heights").check();
    await mobile.locator("#menu-dialog .close-dialog").tap();
    const lastId = levels.at(-1).id;
    await choose(mobile, lastId);
    await picture(mobile, "phone-attic");
    await play(mobile, lastId);
    assert.equal(await mobile.locator("#overlay-title").textContent(), "Puzzle clear!");
    assert.equal(await mobile.locator("#btn-next").textContent(), "Next unfinished →");
    await mobile.locator("#btn-next").tap();
    assert.equal(await mobile.locator("#hud-name").textContent(), "Off the Table");
    await choose(mobile, "porcelain-parade");
    const framingLevel = practice.find(level => level.id === "porcelain-parade");
    const framingBoard = parseLevel(framingLevel, options), layout = arrange(framingBoard, framingLevel);
    const camera = createRoomProjection(framingBoard, layout);
    const backEdge = camera.project(0, 0, layout.base).y / camera.height;
    for (const [width, height] of [[320,568], [568,320], [768,1024]]) {
      await mobile.setViewportSize({width, height});
      assert.ok(await mobile.evaluate(() => document.documentElement.scrollWidth <= innerWidth));
      const floorClearance = await mobile.evaluate(async ({ backEdge, floor }) => {
        await new Promise(resolve => requestAnimationFrame(() => requestAnimationFrame(resolve)));
        const scene = document.querySelector("#stage-wrap"), board = document.querySelector("#game").getBoundingClientRect();
        const backdropHeight = parseFloat(getComputedStyle(scene, "::before").height);
        const baseboardY = scene.getBoundingClientRect().bottom - backdropHeight * floor;
        return board.y + backEdge * board.height - baseboardY;
      }, { backEdge, floor: layout.room.backdropFloor });
      assert.ok(floorClearance >= -1, "Back row extends above the painted floor at width " + width);
      const controls = await mobile.locator(".dpad").boundingBox();
      assert.ok(controls.x >= 0 && controls.x + controls.width <= width);
      if (width > height) assert.ok(controls.y + controls.height <= height, "Landscape controls below board");
    }
    const returning = await browser.newPage();
    returning.on("pageerror", e => errors.push(e.message));
    await returning.addInitScript(() => {
      localStorage.setItem("knock-it-off.v1", JSON.stringify({last:"top-shelf", best:{"first-steps":1, "top-shelf":79}, earned:["goodKitty"]}));
    });
    await returning.goto(url);
    assert.equal(await returning.locator("#hud-name").textContent(), "Top Shelf");
    await returning.locator("#btn-levels").click();
    assert.match(await returning.locator('[data-level="top-shelf"]').textContent(), /Best 79/);
    assert.equal(await returning.locator("#clear-count").textContent(), "1 of " + levels.length + " cleared");
    await returning.keyboard.press("Escape");
    await returning.locator("#return-house").click();
    assert.equal(await returning.locator("#hud-name").textContent(), "Off the Table");
    assert.deepEqual(errors, []);
    console.log("Passed " + levels.length + " campaign and " + practice.length + " practice replays, legacy saves, visible goals, touch and keyboard.");
  } finally { await browser.close(); }
}
main().catch(e => { console.error(e); process.exitCode = 1; });
