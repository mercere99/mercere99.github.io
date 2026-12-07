"use strict";

(() => {
  const $ = id => document.getElementById(id);
  const { rooms, levels, practice, all, options } = KnockCampaign;
  let storage;
  try { storage = window.localStorage; } catch { /* Storage may be unavailable when opened locally. */ }
  const progress = new KnockProgress(all, storage);
  const tracker = new KnockAchievements.Tracker(progress.earned);
  const view = createBoardView($("game"), $("stage-wrap"), options);
  const directionButtons = document.querySelectorAll(".dpad button");
  const pad = value => String(value).padStart(2, "0");
  const hasBest = id => Object.hasOwn(progress.best, id);
  const openDialog = () => document.querySelector("dialog[open]");
  const roomsById = new Map(rooms.map(room => [room.id, room]));
  const numbers = new Map(all.map((level, index) => [level.id, index]));
  const blockedText = { wall: "The cat needs an open tile.", edge: "There’s no landing there.",
    occupied: "Only one object can be pushed at a time.", height: "Stand at the same height as the object.",
    uphill: "Objects can only move level or downhill." };
  let index, level, collection, run, winTimer, idleTimer, noticeTimer, swipeStart;

  function notice(text) {
    clearTimeout(noticeTimer);
    $("feedback").textContent = text;
    $("feedback").hidden = !text;
    if (text) noticeTimer = setTimeout(() => { $("feedback").hidden = true; }, 2200);
  }
  function collectAwards() {
    const earned = tracker.collect();
    if (earned.length) {
      for (const award of earned) progress.earned.add(award.id);
      progress.write();
    }
    return earned.map(award => award.name).join(", ");
  }
  function reportAwards() {
    const names = collectAwards();
    if (names) notice("Earned · " + names);
  }
  function wake() {
    clearTimeout(idleTimer);
    if (!run || run.state.won || openDialog() || document.hidden) return;
    idleTimer = setTimeout(() => { tracker.award("catNap"); reportAwards(); }, 60000);
  }

  function updateHud() {
    const { board, state } = run;
    $("hud-moves").textContent = state.moves;
    $("hud-pushes").textContent = state.pushes;
    $("hud-goals").textContent = KnockRules.filledCount(board, state.items) + " / " + board.targets.length;
    $("btn-undo").disabled = !run.canUndo;
    for (const button of directionButtons) button.disabled = state.won;
    $("hud-surface").textContent = "On the " + view.surfaceAt(state.cat);
    const square = pos => "row " + (Math.floor(pos / board.width) + 1) + ", column " + (pos % board.width + 1) + ", " + view.surfaceAt(pos) + ", height " + board.tiles[pos];
    $("board-description").textContent = board.width + " columns by " + board.height + " rows. Cat at " + square(state.cat) +
      ". Objects include " + state.items.map((pos, i) => view.itemName(i) + " at " + square(pos)).join(". ") + ". Paw prints at " + board.targets.map(square).join(". ") + ".";
  }
  function showHint(show) {
    $("hint-text").hidden = !show;
    $("btn-hint").setAttribute("aria-expanded", String(show));
  }
  function load(i) {
    if (!all[i]) return;
    clearTimeout(winTimer);
    notice("");
    swipeStart = null;
    $("overlay").hidden = true;
    level = all[i];
    collection = i < levels.length ? levels : practice;
    index = collection.indexOf(level);
    run = new KnockRules.Run(KnockRules.parseLevel(level, options));
    tracker.start(run.board);
    view.reset(run.board, run.state, level);
    const room = roomsById.get(level.room);
    $("hud-room").textContent = (collection === practice ? "Practice" : "Room " + pad(rooms.indexOf(room) + 1)) + " · " + room.name;
    $("return-house").hidden = collection !== practice;
    $("hud-name").textContent = level.name;
    $("hud-level").textContent = pad(index + 1);
    $("hud-total").textContent = collection.length;
    $("prev-level").disabled = index === 0;
    $("next-level").disabled = index === collection.length - 1;
    $("hint-text").textContent = level.hint || "";
    $("btn-hint").hidden = !level.hint;
    showHint(collection === levels && index < 2 && Boolean(level.hint));
    if (progress.last !== level.id) progress.write({ last: level.id });
    updateHud();
    wake();
    if (run.state.won) finish();
  }
  function restart() {
    if (run.state.moves > 0) tracker.award("cleanSlate");
    load(numbers.get(level.id));
    reportAwards();
  }
  function nextUnfinished() { return levels.findIndex(def => !hasBest(def.id)); }
  function browse(delta) {
    const next = collection[index + delta];
    if (next) load(numbers.get(next.id));
  }
  function advance() {
    if (index + 1 < collection.length) browse(1);
    else if (collection === levels && nextUnfinished() >= 0) load(nextUnfinished());
    else { showLevels(); return; }
    $("game").focus({ preventScroll: true });
  }

  function finish() {
    clearTimeout(idleTimer);
    notice("");
    showHint(false);
    const firstClear = !hasBest(level.id);
    progress.record(level.id, run.state.moves);
    progress.write();
    const complete = collection === levels && nextUnfinished() < 0;
    const roomComplete = collection === levels && roomsById.get(level.room).levels.every(def => hasBest(def.id));
    tracker.clear(run.board, run.state, level.par, level === levels[0], complete);
    const names = collectAwards();
    const { moves, pushes } = run.state;
    $("overlay-title").textContent = firstClear && complete ? "House complete!" : firstClear && roomComplete ? "Room complete!" : "Puzzle clear!";
    const score = (n, word) => n + " " + word + (n === 1 ? "" : "s");
    $("overlay-sub").textContent = score(moves, "move") + " · " + score(pushes, "push") + (Number.isInteger(level.par) ? " · Par " + level.par : "");
    $("win-awards").hidden = !names;
    $("win-awards").textContent = names ? "Earned · " + names : "";
    $("btn-next").textContent = index + 1 < collection.length ? "Next puzzle →" : collection === practice || complete ? "View puzzles" : "Next unfinished →";
    const finishedRun = run;
    winTimer = setTimeout(() => {
      if (run !== finishedRun) return;
      $("overlay").hidden = false;
      if (!openDialog()) $("btn-next").focus({ preventScroll: true });
    }, window.matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 325);
  }

  function tryMove(dir) {
    if (run.state.won || openDialog()) return;
    wake();
    const result = run.move(dir);
    tracker.move(run.board, result, performance.now());
    if (result.kind === "blocked") {
      KnockAudio.play("blocked");
      const awards = collectAwards();
      notice(blockedText[result.reason] + (awards ? " · " + awards : ""));
      return;
    }
    view.update(run.state, result);
    if (result.kind === "walk") KnockAudio.play(result.rise > 0 ? "jump" : result.rise < 0 ? "land" : "step");
    else {
      KnockAudio.play("push");
      if (result.drop) KnockAudio.play("crash");
      if (result.onTarget && !run.state.won) KnockAudio.play("ding");
    }
    updateHud();
    if (run.state.won) { KnockAudio.play("win"); finish(); }
    else { notice(""); reportAwards(); }
  }
  function undo() {
    if (!run.undo()) return;
    tracker.undo();
    view.update(run.state);
    KnockAudio.play("step");
    notice(""); reportAwards(); updateHud(); wake();
  }

  function show(id) {
    openDialog()?.close();
    $(id).showModal();
    wake();
  }
  function el(tag, text, className) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (className) node.className = className;
    return node;
  }
  function showLevels() {
    progress.merge();
    const list = $("level-list");
    list.replaceChildren();
    $("clear-count").textContent = levels.filter(def => hasBest(def.id)).length + " of " + levels.length + " cleared";
    function choice(def, number) {
      const b = el("button", undefined, "level-choice");
      b.dataset.level = def.id;
      if (level.id === def.id) b.setAttribute("aria-current", "true");
      b.append(el("span", pad(number), "num"), el("span", def.name));
      if (hasBest(def.id)) b.append(el("span", "✓ Best " + progress.best[def.id], "best"));
      return b;
    }
    for (const room of rooms) {
      const group = el("section", undefined, "room-group");
      group.append(el("h3", room.name));
      for (const def of room.levels) group.append(choice(def, numbers.get(def.id) + 1));
      list.append(group);
    }
    const archive = el("details", undefined, "practice-group");
    archive.open = collection === practice;
    archive.append(el("summary", "Practice puzzles (" + practice.length + ")"), el("p", "Revisit the original boards and your best scores."));
    practice.forEach((def, i) => archive.append(choice(def, i + 1)));
    list.append(archive);
    show("level-dialog");
    list.querySelector('[aria-current="true"]')?.focus();
  }
  function showAchievements() {
    const list = $("ach-list");
    list.replaceChildren();
    for (const a of KnockAchievements.list) {
      const row = el("div", undefined, "ach"), info = el("div");
      const earned = progress.earned.has(a.id);
      row.append(el("span", earned ? a.icon : "◇"));
      info.append(el("strong", earned ? a.name : "Secret achievement"));
      if (earned) info.append(el("p", a.desc));
      row.append(info); list.append(row);
    }
    $("ach-count2").textContent = progress.earned.size + " of " + KnockAchievements.list.length + " earned";
    show("ach-modal");
  }
  function showMenu() {
    $("ach-count").textContent = progress.earned.size + " / " + KnockAchievements.list.length + " →";
    show("menu-dialog");
  }

  $("level-list").addEventListener("click", e => {
    const b = e.target.closest("button[data-level]");
    if (!b) return;
    $("level-dialog").close();
    load(numbers.get(b.dataset.level));
    $("game").focus({ preventScroll: true });
  });
  for (const dialog of document.querySelectorAll("dialog")) {
    dialog.querySelector(".close-dialog").addEventListener("click", () => dialog.close());
    dialog.addEventListener("click", e => { if (e.target === dialog) dialog.close(); });
    dialog.addEventListener("close", wake);
  }
  $("btn-levels").addEventListener("click", showLevels);
  $("btn-menu").addEventListener("click", showMenu);
  $("btn-ach").addEventListener("click", showAchievements);
  $("btn-help").addEventListener("click", () => show("help-dialog"));
  $("menu-help").addEventListener("click", () => show("help-dialog"));
  $("btn-hint").addEventListener("click", () => showHint($("hint-text").hidden));
  $("prev-level").addEventListener("click", () => browse(-1));
  $("next-level").addEventListener("click", () => browse(1));
  $("return-house").addEventListener("click", () => { load(Math.max(0, nextUnfinished())); $("game").focus({ preventScroll: true }); });
  $("btn-next").addEventListener("click", advance);
  $("btn-replay").addEventListener("click", () => { restart(); $("game").focus({ preventScroll: true }); });
  $("btn-restart").addEventListener("click", restart);
  $("btn-undo").addEventListener("click", undo);
  $("btn-sfx").checked = progress.sfx;
  KnockAudio.setEnabled(progress.sfx);
  $("btn-sfx").addEventListener("change", e => {
    progress.write({ sfx: e.target.checked });
    KnockAudio.setEnabled(progress.sfx);
    if (progress.sfx) KnockAudio.play("chirp"); else tracker.award("stealthMode");
    reportAwards();
    $("ach-count").textContent = progress.earned.size + " / " + KnockAchievements.list.length + " →";
  });
  $("show-heights").checked = progress.heights;
  view.setHeights(progress.heights);
  $("show-heights").addEventListener("change", e => {
    progress.write({ heights: e.target.checked });
    view.setHeights(progress.heights);
  });
  if (options.music) {
    const bgm = $("bgm");
    bgm.src = options.music; bgm.volume = .55;
    $("music-row").hidden = false;
    $("btn-music").addEventListener("change", async e => {
      if (!e.target.checked) { bgm.pause(); return; }
      try { await bgm.play(); } catch { $("btn-music").checked = false; }
    });
  }

  const keyDir = { arrowup: "U", w: "U", arrowright: "R", d: "R", arrowdown: "D", s: "D", arrowleft: "L", a: "L" };
  document.addEventListener("keydown", e => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || openDialog() ||
        e.target.isContentEditable || e.target.closest?.("input, select, textarea")) return;
    const k = e.key.toLowerCase();
    if (Object.hasOwn(keyDir, k)) { e.preventDefault(); tryMove(keyDir[k]); }
    else if (k === "u" || k === "z") { e.preventDefault(); undo(); }
    else if (k === "r") restart();
    else if (k === "[") browse(-1);
    else if (k === "]") browse(1);
    else if (k === "enter" && run.state.won && !e.target.closest?.("button")) { e.preventDefault(); advance(); }
  });
  for (const b of directionButtons) b.addEventListener("click", () => tryMove(b.dataset.dir));
  const canvas = $("game");
  canvas.addEventListener("pointerdown", e => {
    if (!e.isPrimary || e.button !== 0) return;
    swipeStart = { id: e.pointerId, x: e.clientX, y: e.clientY };
    canvas.setPointerCapture(e.pointerId);
  });
  canvas.addEventListener("pointerup", e => {
    if (!swipeStart || swipeStart.id !== e.pointerId) return;
    const dx = e.clientX - swipeStart.x, dy = e.clientY - swipeStart.y;
    swipeStart = null;
    if (Math.max(Math.abs(dx), Math.abs(dy)) >= 18) tryMove(Math.abs(dx) > Math.abs(dy) ? (dx > 0 ? "R" : "L") : (dy > 0 ? "D" : "U"));
  });
  canvas.addEventListener("lostpointercapture", () => { swipeStart = null; });
  document.addEventListener("visibilitychange", wake);
  $("stance-rule").hidden = !options.sameHeight;
  drawCatMark($("cat-mark"));
  load(numbers.get(progress.last) ?? 0);
})();
