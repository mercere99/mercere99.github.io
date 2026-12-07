"use strict";

function drawCatMark(canvas) {
  const c = canvas.getContext("2d");
  if (!c) return;
  c.scale(canvas.width / 48, canvas.height / 48);
  c.fillStyle = "#dce7d6";
  c.beginPath(); c.arc(24, 24, 23, 0, 2 * Math.PI); c.fill();
  c.lineWidth = 1.7; c.lineJoin = "round"; c.lineCap = "round";
  c.fillStyle = "#eaa2a7"; c.strokeStyle = "#3d4539";
  c.beginPath(); c.moveTo(9, 25); c.lineTo(10, 10); c.lineTo(19, 16);
  c.quadraticCurveTo(24, 14, 29, 16); c.lineTo(37, 9); c.lineTo(38, 24);
  c.bezierCurveTo(43, 38, 11, 42, 9, 25); c.closePath(); c.fill(); c.stroke();
  for (const x of [19, 29]) { c.beginPath(); c.arc(x, 25, 1.4, 0, 2 * Math.PI); c.fillStyle = "#393933"; c.fill(); }
  c.beginPath(); c.moveTo(22, 28); c.lineTo(26, 28); c.lineTo(24, 30); c.closePath(); c.fill();
  for (const side of [-1, 1]) for (const y of [27, 30]) {
    c.beginPath(); c.moveTo(24 + 9 * side, y); c.lineTo(24 + 17 * side, y + (y - 28)); c.stroke();
  }
}

function createBoardView(canvas, stage, options) {
  const ctx = canvas.getContext("2d");
  const terrain = document.createElement("canvas");
  const motion = window.matchMedia("(prefers-reduced-motion: reduce)");
  let board, state, layout, camera, showHeights = false, catSprite = null;
  let from = [], to = [], started = 0, duration = 150, drop = null, hop = false, particles = [], frame = 0;
  const art = KnockFurnitureArt.load(repaintTerrain);
  if (options.catSprite) {
    catSprite = new Image();
    catSprite.onload = redraw;
    catSprite.src = options.catSprite;
  }

  function roundRect(x, y, w, h, r) {
    ctx.beginPath(); ctx.moveTo(x + r, y);
    ctx.arcTo(x + w, y, x + w, y + h, r); ctx.arcTo(x + w, y + h, x, y + h, r);
    ctx.arcTo(x, y + h, x, y, r); ctx.arcTo(x, y, x + w, y, r); ctx.closePath();
  }
  function point(pos) { return { x: pos % board.width, y: Math.floor(pos / board.width), h: board.tiles[pos] }; }
  function positions(s) { return [s.cat, ...s.items].map(point); }
  function fraction(now) { return motion.matches ? 1 : Math.max(0, Math.min(1, (now - started) / duration)); }
  function sample(now) {
    const t = fraction(now), k = 1 - (1 - t) ** 3;
    return to.map((end, i) => {
      const begin = from[i];
      const falling = drop && drop.actor === i;
      const descent = falling ? Math.min(1, Math.max(0, (t - .40) / .48)) ** 2 : k;
      return { x: begin.x + (end.x - begin.x) * k, y: begin.y + (end.y - begin.y) * k,
        h: begin.h + (end.h - begin.h) * descent };
    });
  }

  function drawTarget(pos, filled) {
    const p = point(pos), c = camera.anchor(p.x, p.y, p.h);
    const radius = Math.min(10.5 * c.scale, c.space * .43);
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(c.scale, radius / 19);
    ctx.fillStyle = filled ? "#a1e4bb" : "#a9d9b6"; ctx.strokeStyle = "#38604c"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.ellipse(0, 0, 23, 19, 0, 0, Math.PI * 2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#55836a"; ctx.setLineDash(filled ? [] : [2.5, 3]);
    ctx.beginPath(); ctx.ellipse(0, 0, 19, 16, 0, 0, Math.PI * 2); ctx.stroke();
    ctx.setLineDash([]); ctx.fillStyle = "#38604c";
    ctx.beginPath(); ctx.ellipse(0, 5, 8, 6, 0, 0, Math.PI * 2); ctx.fill();
    for (const [x, y, tilt] of [[-10, -3, -.5], [-4, -9, -.2], [4, -9, .2], [10, -3, .5]]) {
      ctx.beginPath(); ctx.ellipse(x, y, 2.8, 4, tilt, 0, Math.PI * 2); ctx.fill();
    }
    ctx.restore();
  }

  function oval(x, y, rx, ry, fill, outline, tilt = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, tilt, 0, Math.PI * 2);
    ctx.fillStyle = fill; ctx.fill();
    if (outline) { ctx.strokeStyle = outline; ctx.stroke(); }
  }

  function vase() {
    const glaze = ctx.createLinearGradient(-12, 0, 13, 0);
    glaze.addColorStop(0, "#6397a8"); glaze.addColorStop(.35, "#96c8d4"); glaze.addColorStop(1, "#5892ab");
    ctx.beginPath(); ctx.moveTo(-5, -25); ctx.lineTo(5, -25);
    ctx.bezierCurveTo(4, -15, 15, -11, 12, 2); ctx.bezierCurveTo(10, 10, -10, 10, -12, 2);
    ctx.bezierCurveTo(-15, -11, -4, -15, -5, -25);
    ctx.fillStyle = glaze; ctx.fill(); ctx.strokeStyle = "#3e626e"; ctx.stroke();
    ctx.strokeStyle = "#f9e6b6"; ctx.lineWidth = 2;
    for (const y of [-6, -2]) {
      ctx.beginPath(); ctx.moveTo(-11, y); ctx.quadraticCurveTo(0, y + 4, 11, y); ctx.stroke();
    }
    oval(0, -26, 6.5, 2, "#3d6572", "#467285");
  }

  function mug() {
    ctx.strokeStyle = "#82483b"; ctx.lineWidth = 5.5;
    ctx.beginPath(); ctx.arc(11, -5, 7, -Math.PI / 2, Math.PI / 2); ctx.stroke();
    ctx.strokeStyle = "#df9b7d"; ctx.lineWidth = 2.7; ctx.stroke();
    ctx.lineWidth = 1.3; ctx.fillStyle = "#cd826d"; ctx.strokeStyle = "#844b40";
    roundRect(-11, -17, 23, 25, 5); ctx.fill(); ctx.stroke();
    oval(.5, -17, 11, 3.4, "#694535", "#f2c8a4");
    ctx.strokeStyle = "#f4d4ac"; ctx.lineWidth = 1.7;
    ctx.beginPath(); ctx.moveTo(-10, 1); ctx.quadraticCurveTo(0, 4, 11, 1); ctx.stroke();
    oval(-6.5, -7, 1.4, 3.2, "#ebae90");
  }

  function plant() {
    ctx.lineWidth = 1.4; ctx.strokeStyle = "#365746";
    ctx.beginPath(); ctx.moveTo(0, -6); ctx.quadraticCurveTo(3, -20, 1, -30); ctx.stroke();
    for (const [x, y, tilt, color] of [[-6,-17,-.95,"#71a077"], [7,-21,.92,"#629674"], [0,-28,-.25,"#87af83"]]) {
      oval(x, y, 4.3, 8, color, "#426851", tilt);
    }
    ctx.beginPath(); ctx.moveTo(-10,-8); ctx.lineTo(10,-8); ctx.lineTo(7,8); ctx.lineTo(-7,8); ctx.closePath();
    ctx.fillStyle = "#eee0b8"; ctx.fill(); ctx.strokeStyle = "#846748"; ctx.stroke();
    ctx.fillStyle = "#aa7255"; roundRect(-12,-10,24,5,2); ctx.fill(); ctx.stroke();
    ctx.strokeStyle = "#af7959";
    ctx.beginPath(); ctx.moveTo(-8, 1); ctx.quadraticCurveTo(0, 4, 8, 1); ctx.stroke();
  }

  function fish() {
    ctx.beginPath(); ctx.moveTo(-9,-20); ctx.bezierCurveTo(-22,-4,-12,9,0,9);
    ctx.bezierCurveTo(12,9,22,-4,9,-20); ctx.closePath();
    ctx.fillStyle = "#cae4df"; ctx.fill(); ctx.strokeStyle = "#52767d"; ctx.stroke();
    ctx.save(); ctx.clip(); ctx.fillStyle = "#87b9c7"; ctx.fillRect(-18,-11,36,22);
    oval(0,-11,15,2.5,"#a4cfd3"); ctx.restore();
    oval(0,-20,9.5,2.3,"#cce4db","#63858a");
    ctx.beginPath(); ctx.moveTo(-3,-4); ctx.lineTo(-9,-8); ctx.lineTo(-9,-1); ctx.closePath();
    ctx.fillStyle = "#db8b48"; ctx.fill();
    oval(1,-4,5.3,3.3,"#df914e","#ad7445"); oval(4,-5,1,1,"#434b41");
    ctx.strokeStyle = "#eef6e8"; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(-11,-13); ctx.quadraticCurveTo(-15,-7,-12,-4); ctx.stroke();
  }
  function book() {
    ctx.rotate(-.15);
    rectObject(-14,-15,28,23,3,"#7b6751","#594c40");
    rectObject(-12,-13,25,18,2,"#f0dcb6");
    rectObject(-14,-18,27,20,2,"#6c8c93","#485f67");
    rectObject(-12,-17,4,19,1,"#506e76");
    rectObject(-4,-12,12,6,1,"#dccb9f");
    ctx.fillStyle="#b86557";ctx.fillRect(6,2,3,6);
  }
  function rectObject(x,y,w,h,r,fill,edge) {
    roundRect(x,y,w,h,r); ctx.fillStyle=fill;ctx.fill();
    if(edge){ctx.strokeStyle=edge;ctx.lineWidth=1.4;ctx.stroke();}
  }
  function jar() {
    rectObject(-10,-19,20,26,4,"#a7c8bc","#587b72");
    rectObject(-9,-24,18,6,2,"#bb9861","#796a51");
    rectObject(-10,-11,20,11,1,"#f3e3bd");
    oval(0,-5,3,3,"#b56e56");
  }
  function clock() {
    ctx.lineWidth=2;
    oval(-8,-20,5.5,3,"#cdb57a","#816d53",-.5);oval(8,-20,5.5,3,"#cdb57a","#816d53",.5);
    oval(0,-6,13,14,"#c98372","#77584f");oval(0,-6,10,10.5,"#f4e8c9");
    ctx.strokeStyle="#5f554a";ctx.beginPath();ctx.moveTo(0,-14);ctx.lineTo(0,-6);ctx.lineTo(5,-3);ctx.stroke();
    for(const sign of [-1,1]) {ctx.beginPath();ctx.moveTo(sign*6,5);ctx.lineTo(sign*9,9);ctx.stroke();}
  }
  function yarn() {
    oval(-1,-5,13,13,"#c58ca1","#825e70");
    ctx.strokeStyle="#efbbcb";ctx.lineWidth=1.4;
    for(const n of [-5,0,5]) {ctx.beginPath();ctx.moveTo(-11,n-8);ctx.quadraticCurveTo(0,n+2,10,n-2);ctx.stroke();}
    ctx.strokeStyle="#a77087";ctx.beginPath();ctx.moveTo(8,3);ctx.bezierCurveTo(13,11,15,4,18,9);ctx.stroke();
  }
  function saucer() {
    oval(0,1,17,9,"#e7dbb7","#647f80");
    oval(0,-2,17,9,"#f3e8cb","#688893");
    oval(0,-2,13,6,"#c6d8ce","#7797a0");
    oval(0,-2,9,4,"#efe4c7");
  }
  function remote() {
    ctx.rotate(-.24);
    rectObject(-7,-23,14,32,4,"#52635f","#43504d");
    oval(-2,-18,1.8,1.8,"#d48a78");
    oval(0,-9,3.5,3.5,"#a8b1a0");
    for (const x of [-3,2]) for (const y of [-2,2]) rectObject(x,y,2.7,1.6,.6,"#c0c2ac");
  }
  const itemPainters = { vase, mug, plant, fish, clock, book, yarn, jar, saucer, remote };
  function itemName(index) {
    const props = layout.room.objects;
    return props[index % props.length];
  }
  function drawItem(c, size, paintItem) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(size, size);
    oval(2, 0, 14, 3.5, "#583d2957");
    ctx.translate(0, -8);
    ctx.lineWidth = 1.4; ctx.lineJoin = "round"; ctx.lineCap = "round";
    paintItem();
    ctx.restore();
  }

  function drawCat(c, size, bob) {
    ctx.save(); ctx.translate(c.x, c.y); ctx.scale(state.facing * size, size);
    oval(1, 0, 17, 4, "#583d2959"); ctx.translate(0, bob - 11);
    if (catSprite?.complete && catSprite.naturalWidth) {
      const size = camera.tile * .9;
      ctx.drawImage(catSprite, -size / 2, 11 - size, size, size);
      ctx.restore(); return;
    }
    const pink = "#f1a4ae", ink = "#865965", coral = "#bd7784";
    ctx.lineCap = "round"; ctx.lineJoin = "round";
    ctx.beginPath(); ctx.moveTo(-10,5); ctx.bezierCurveTo(-25,7,-26,-12+bob,-18,-17+bob);
    ctx.strokeStyle = ink; ctx.lineWidth = 7; ctx.stroke();
    ctx.strokeStyle = pink; ctx.lineWidth = 4.5; ctx.stroke();
    ctx.lineWidth = 1.25;
    oval(-2, 0, 14, 11.5, pink, ink, -.13);
    oval(4, 3, 6, 7, "#f8c2c0");
    ctx.strokeStyle = coral; ctx.lineWidth = 2;
    for (const x of [-10,-5]) {
      ctx.beginPath(); ctx.moveTo(x,-7); ctx.quadraticCurveTo(x+2,-4,x,-2); ctx.stroke();
    }
    ctx.lineWidth = 1.25;
    oval(-6, 8.8, 5.8, 3.3, pink, ink); oval(7, 9, 4.2, 2.8, pink, ink);
    ctx.beginPath(); ctx.moveTo(-3,-13); ctx.lineTo(-3,-29); ctx.lineTo(4,-24);
    ctx.quadraticCurveTo(8,-25,11,-24); ctx.lineTo(17,-30); ctx.lineTo(18,-16);
    ctx.bezierCurveTo(20,-2,-1,1,-3,-13); ctx.closePath();
    ctx.fillStyle = pink; ctx.fill(); ctx.strokeStyle = ink; ctx.stroke();
    ctx.fillStyle = "#d98191";
    ctx.beginPath(); ctx.moveTo(-1.5,-26); ctx.lineTo(2,-23); ctx.lineTo(-1,-22); ctx.closePath(); ctx.fill();
    ctx.beginPath(); ctx.moveTo(13,-23); ctx.lineTo(16,-27); ctx.lineTo(16,-22); ctx.closePath(); ctx.fill();
    oval(4.1,-15,1.45,1.85,"#42353d"); oval(13,-15,1.45,1.85,"#42353d");
    oval(8.8,-11.5,1.55,1.1,ink);
    ctx.strokeStyle = "#60444e"; ctx.lineWidth = 1;
    ctx.beginPath(); ctx.moveTo(8.8,-11); ctx.quadraticCurveTo(8.5,-7.2,6.3,-9);
    ctx.moveTo(8.8,-10); ctx.quadraticCurveTo(10,-7.7,11.5,-9.4); ctx.stroke();
    for (const side of [-1,1]) for (const y of [-11,-8.8]) {
      ctx.beginPath(); ctx.moveTo(8.8 + side * 6.5,y); ctx.lineTo(8.8 + side * 12,y + (y + 10)*.85); ctx.stroke();
    }
    ctx.restore();
  }

  function burst(pos, win) {
    if (motion.matches) return;
    const p = point(pos), c = camera.anchor(p.x, p.y, p.h), now = performance.now();
    const colors = win ? ["#a9dbad", "#f5c782", "#e5a0af"] : ["#f2dbc1", "#54879c"];
    for (let i = 0; i < (win ? 18 : 9); i++) {
      const angle = i * 2.4, speed = 17 + Math.random() * 29;
      particles.push({ x: c.x, y: c.y, vx: Math.cos(angle) * speed, vy: Math.sin(angle) * speed - 45,
        color: colors[i % colors.length], born: now, life: win ? 560 : 340 });
    }
  }

  const spriteHeight = { cat: 42, vase: 36, mug: 29, saucer: 19, jar: 33,
    plant: 45, remote: 33, fish: 32, clock: 33, book: 28, yarn: 27 };
  function paintActors(now) {
    const pieces = sample(now).map((p, i) => {
      const foot = camera.anchor(p.x, p.y, p.h), name = i ? itemName(i - 1) : "cat";
      return { i, name, foot, tall: spriteHeight[name] * foot.scale };
    }).sort((a, b) => a.foot.y - b.foot.y);
    const marks = board.targets.filter(p => !state.items.includes(p) && p !== state.cat).map(p => {
      const at = point(p);
      return { foot: camera.anchor(at.x, at.y, at.h), tall: 0 };
    });
    const rear = [...marks];
    for (const piece of pieces) {
      const { foot, i, name, tall } = piece;
      let fit = 1;
      // Only reduce a silhouette when it would cover the piece or unfilled
      // paw immediately behind it. The contact point stays on its square.
      for (const other of rear) {
        const gap = foot.y - other.foot.y;
        if (gap <= 0 || gap >= tall) continue;
        const aligned = Math.max(0, Math.min(1, (30 * foot.scale - Math.abs(foot.x - other.foot.x)) / (12 * foot.scale)));
        const needed = Math.max(.57, Math.min(1, (gap + other.tall * .21) / tall));
        fit = Math.min(fit, 1 - aligned * (1 - needed));
      }
      const size = fit * foot.scale;
      if (i === 0) drawCat(foot, size, -(hop ? 11 : 2) * Math.sin(fraction(now) * Math.PI));
      else drawItem(foot, size, itemPainters[name]);
      rear.push({ foot, tall: tall * fit });
    }
  }

  function paint(now) {
    frame = 0;
    if (!board || document.hidden) return;
    const { width, height } = camera;
    ctx.setTransform(canvas.width / width, 0, 0, canvas.height / height, 0, 0);
    ctx.clearRect(0, 0, width, height);
    ctx.drawImage(terrain, 0, 0, width, height);
    if (drop && !drop.landed && fraction(now) >= .87) {
      drop.landed = true;
      burst(drop.to, false);
    }
    // Marks and pieces get their own pass so a foreground wall cannot cover a goal.
    for (const pos of board.targets) drawTarget(pos, state.items.includes(pos));
    paintActors(now);
    particles = motion.matches ? [] : particles.filter(p => now - p.born < p.life);
    for (const p of particles) {
      const t = (now - p.born) / 1000;
      ctx.fillStyle = p.color; ctx.globalAlpha = 1 - (now - p.born) / p.life;
      ctx.fillRect(p.x + t * p.vx, p.y + t * p.vy + t * t * 60, 3.5, 3.5);
    }
    ctx.globalAlpha = 1;
    if (fraction(now) < 1 || particles.length) redraw();
  }
  function redraw() { if (!frame && !document.hidden) frame = requestAnimationFrame(paint); }
  function resize() {
    if (!board) return;
    const { width, height, floorDepth } = camera;
    const floorSpace = stage.clientHeight * layout.room.floorShare;
    const scale = Math.min(1.8, (stage.clientWidth - 10) / width,
      (stage.clientHeight - 24) / height, floorSpace / (floorDepth + 12));
    const floorInset = parseFloat(getComputedStyle(stage).paddingBottom);
    const usedFloor = (floorDepth + 12) * scale + floorInset;
    stage.style.setProperty("--backdrop-height", Math.ceil(usedFloor / layout.room.backdropFloor) + "px");
    const dpr = Math.min(window.devicePixelRatio || 1, 3);
    canvas.style.width = Math.max(1, width * scale) + "px";
    canvas.width = Math.max(1, Math.round(width * scale * dpr));
    canvas.height = Math.max(1, Math.round(height * scale * dpr));
    repaintTerrain();
  }
  function repaintTerrain() {
    if (!board) return;
    const { width, height } = camera;
    terrain.width = canvas.width; terrain.height = canvas.height;
    const pen = terrain.getContext("2d");
    pen.setTransform(terrain.width / width, 0, 0, terrain.height / height, 0, 0);
    KnockInteriors.paint(pen, board, layout, camera, art, showHeights);
    redraw();
  }
  function reset(nextBoard, initial, level) {
    board = nextBoard; state = initial; layout = KnockInteriors.arrange(board, level);
    camera = createRoomProjection(board, layout);
    stage.dataset.room = level.room;
    stage.style.setProperty("--phone-stage", Math.max(.76, Math.min(1.22, camera.height / camera.width + .27)));
    from = to = positions(initial); particles = []; drop = null; hop = false; started = -1000;
    resize();
  }
  function update(next, event) {
    const now = performance.now();
    from = sample(now); state = next; to = positions(next); started = now;
    drop = event?.drop ? { actor: event.item + 1, to: event.to, landed: false } : null;
    duration = drop ? 285 : 150; hop = event?.kind === "walk" && event.rise !== 0;
    if (next.won) for (const pos of board.targets) burst(pos, true);
    redraw();
  }
  if (typeof ResizeObserver !== "undefined") new ResizeObserver(resize).observe(stage);
  window.addEventListener("resize", resize);
  document.addEventListener("visibilitychange", redraw);
  motion.addEventListener("change", redraw);
  return { reset, update, itemName, setHeights(value) { showHeights = value; repaintTerrain(); },
    surfaceAt(pos) { return KnockInteriors.surfaces[layout.owners[pos]?.kind]?.name || "floor"; } };
}
