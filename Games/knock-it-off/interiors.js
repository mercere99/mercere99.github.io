"use strict";

const KnockInteriors = (() => {
  const { WALL, VOID } = typeof module !== "undefined" && module.exports ? require("./rules.js") : KnockRules;
  // floorShare sizes the puzzle. backdropFloor measures the clear floor as a
  // fraction of the original painting's height, from the baseboards down.
  const rooms = {
    kitchen: { floor: "tile", wash: "#ecca9863", seam: "#876646", floorShare: .46, backdropFloor: .36,
      furniture: ["table", "counter", "hutch"], objects: ["vase", "mug", "saucer", "jar", "plant"] },
    living: { floor: "parquet", wash: "#e6b9814d", seam: "#805c3f", floorShare: .53, backdropFloor: .48,
      furniture: ["sofa", "coffee", "mantel"], objects: ["mug", "vase", "plant", "remote", "fish"] },
    bedroom: { floor: "linen", wash: "#e5c8b1a6", seam: "#876154", floorShare: .47, backdropFloor: .385,
      furniture: ["bed", "dresser", "nightstand"], objects: ["clock", "book", "yarn", "vase", "mug"] },
    study: { floor: "parquet", wash: "#d5ac7a5c", seam: "#735538", floorShare: .48, backdropFloor: .385,
      furniture: ["desk", "bookcase", "mantel"], objects: ["book", "jar", "mug", "plant", "clock"] },
    attic: { floor: "oak", wash: "#e0b8884d", seam: "#795b3e", floorShare: .49, backdropFloor: .435,
      furniture: ["trunk", "chest", "shelf"], objects: ["jar", "book", "clock", "vase", "yarn"] },
  };
  // Each palette describes a walkable top, an exposed front, and its edge.
  const surfaces = {
    table:      { name: "kitchen table", form: "table", material: "oak", top: "#e3ac72", front: "#ab7048", ink: "#79503b" },
    coffee:     { name: "coffee table", form: "table", material: "walnut", top: "#c68f60", front: "#915a42", ink: "#694937" },
    desk:       { name: "writing desk", form: "desk", material: "walnut", top: "#bf936a", front: "#93654c", ink: "#624839" },
    counter:    { name: "kitchen counter", form: "cabinet", material: "marble", top: "#e9e0c9", front: "#77927f", ink: "#526b61" },
    hutch:      { name: "kitchen hutch", form: "cabinet", material: "oak", top: "#c3986f", front: "#829382", ink: "#596c60" },
    dresser:    { name: "dresser", form: "drawer", material: "walnut", top: "#ce9e7b", front: "#a47763", ink: "#73554c" },
    nightstand: { name: "nightstand", form: "drawer", material: "oak", top: "#e4bc95", front: "#b38a72", ink: "#876953" },
    sofa:       { name: "sofa", form: "sofa", material: "velvet", top: "#93b2a2", front: "#648578", ink: "#526f64" },
    ottoman:    { name: "ottoman", form: "ottoman", material: "linen", top: "#d7a79a", front: "#b47e72", ink: "#866659" },
    bed:        { name: "bed", form: "bed", material: "quilt", top: "#d9a2aa", front: "#a87270", ink: "#89666a" },
    mantel:     { name: "mantel", form: "shelf", material: "oak", top: "#e5c9a1", front: "#b29a78", ink: "#82725c" },
    bookcase:   { name: "bookcase", form: "books", material: "walnut", top: "#b78960", front: "#805c45", ink: "#5d473a" },
    shelf:      { name: "rafter shelf", form: "shelf", material: "oak", top: "#deb37f", front: "#a47b55", ink: "#745a46" },
    trunk:      { name: "steamer trunk", form: "trunk", material: "leather", top: "#af9471", front: "#91795d", ink: "#665543" },
    chest:      { name: "cedar chest", form: "trunk", material: "leather", top: "#bf8f72", front: "#986b55", ink: "#714f40" },
  };

  function arrange(board, level) {
    const room = rooms[level.room];
    if (!room) throw new Error("Unknown room " + level.room);
    const lowest = Math.min(...board.tiles.filter(h => h >= 0));
    const base = level.floorHeight ?? lowest;
    if (!Number.isInteger(base) || base < 0 || base > lowest) throw new Error("Invalid floor height in " + level.name);
    const palette = level.furniture || room.furniture;
    if (!Array.isArray(palette) || !palette.length || palette.some(id => !Object.hasOwn(surfaces, id))) throw new Error("Unknown furniture in " + level.name);
    const owners = Array(board.tiles.length).fill(null), groups = [];
    for (const [start, h] of board.tiles.entries()) {
      if (h <= base || owners[start]) continue;
      const kind = palette[Math.min(h - base - 1, palette.length - 1)];
      const group = { kind, h, cells: [start], minX: board.width, minY: board.height, maxX: 0, maxY: 0 };
      owners[start] = group;
      for (let i = 0; i < group.cells.length; i++) {
        const p = group.cells[i], x = p % board.width, y = Math.floor(p / board.width);
        group.minX = Math.min(group.minX, x); group.maxX = Math.max(group.maxX, x);
        group.minY = Math.min(group.minY, y); group.maxY = Math.max(group.maxY, y);
        for (const n of Object.values(board.neighbors[p])) {
          if (n < 0 || board.tiles[n] !== h || owners[n]) continue;
          owners[n] = group; group.cells.push(n);
        }
      }
      const form = surfaces[kind].form;
      if (form === "sofa" || form === "bed") {
        const openBehind = group.cells.some(p => Math.floor(p / board.width) === group.minY && board.tiles[p - board.width] >= 0);
        group.backHeight = form === "sofa" ? (openBehind ? 19 : 36) : (openBehind ? 16 : 26);
      }
      groups.push(group);
    }
    groups.sort((a, b) => a.h - b.h || a.maxY - b.maxY);
    const tileAt = (x,y) => x < 0 || x >= board.width || y < 0 || y >= board.height ? VOID : board.tiles[y*board.width+x];
    const perimeter = board.tiles.map((h,p) => {
      if (h !== WALL) return false;
      const x = p % board.width, y = Math.floor(p / board.width);
      const around = [tileAt(x-1,y), tileAt(x+1,y), tileAt(x,y-1), tileAt(x,y+1)];
      return around.includes(VOID) && around.includes(WALL);
    });
    return { room, roomId: level.room, base, lowest, owners, groups, perimeter };
  }

  function polygon(ctx, points, fill, stroke, weight = 1) {
    ctx.beginPath();
    ctx.moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) ctx.lineTo(p.x, p.y);
    ctx.closePath();
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.lineWidth = weight; ctx.strokeStyle = stroke; ctx.stroke(); }
  }
  function line(ctx, a, b, color, width = 1) {
    ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y);
    ctx.strokeStyle = color; ctx.lineWidth = width; ctx.stroke();
  }
  function rounded(ctx, x, y, w, h, radius, fill, stroke) {
    ctx.beginPath(); ctx.roundRect(x, y, w, h, radius);
    if (fill) { ctx.fillStyle = fill; ctx.fill(); }
    if (stroke) { ctx.strokeStyle = stroke; ctx.lineWidth = 1; ctx.stroke(); }
  }
  function oval(ctx, x, y, rx, ry, color, angle = 0) {
    ctx.beginPath(); ctx.ellipse(x, y, rx, ry, angle, 0, 2 * Math.PI);
    ctx.fillStyle = color; ctx.fill();
  }
  function corners(project, left, right, back, front, h) {
    return [project(left, back, h), project(right, back, h), project(right, front, h), project(left, front, h)];
  }
  function raisedSurface(camera, rise) {
    return { project(x, y, h) {
      const p = camera.project(x, y, h);
      return { ...p, y: p.y - rise * p.scale };
    } };
  }
  // Exposed edges are drawn across the full run of cells so a long counter
  // gets one continuous slab and a sofa gets a single upholstered back.
  function spans(width, includes) {
    const runs = [];
    for (let x = 0; x < width;) {
      if (!includes(x)) { x++; continue; }
      const left = x++;
      while (x < width && includes(x)) x++;
      runs.push([left, x]);
    }
    return runs;
  }
  function addPatch(path, points) {
    path.moveTo(points[0].x, points[0].y);
    for (const p of points.slice(1)) path.lineTo(p.x, p.y);
    path.closePath();
  }

  function paintFloor(ctx, board, layout, camera, art) {
    const { base, room } = layout, { project } = camera;
    if (!board.tiles.includes(base)) return;
    const present = (x, y) => x >= 0 && x < board.width && y >= 0 && y < board.height &&
      board.tiles[y * board.width + x] !== VOID;
    const shape = new Path2D();
    for (let y = 0; y < board.height; y++) {
      for (const [l, r] of spans(board.width, x => present(x, y))) {
        addPatch(shape, corners(project, l, r, y, y + 1, base));
      }
    }
    ctx.fillStyle = room.wash; ctx.fill(shape);
    ctx.save(); ctx.clip(shape);
    // The room illustration shows through the walkable floor. The shallow
    // inlay and the fine seams describe its playable footprint.
    const bounds = { left: 0, right: board.width, top: 0, bottom: board.height };
    ctx.globalAlpha = room.floor === "linen" ? .48 : room.floor === "tile" ? .15 : .19;
    for (let y = 0; y < board.height; y++) KnockFurnitureArt.surface(ctx, art, camera, room.floor, bounds, y, y + 1, base);
    ctx.restore();
    for (let y = 0; y < board.height; y++) for (let x = 0; x < board.width; x++) {
      if (!present(x, y)) continue;
      const [a,b,c,d] = corners(project, x, x + 1, y, y + 1, base);
      if (room.floor === "tile" && (x + y) % 2) polygon(ctx, [a,b,c,d], "#fcdfb63d");
      const seam = (p, q, outer) => {
        line(ctx, p, q, outer ? "#fff0ccca" : "#fff0cc7a", outer ? 3 : 1.9);
        line(ctx, p, q, outer ? room.seam : room.seam + "a8", outer ? 1.15 : .75);
      };
      seam(a, b, !present(x, y - 1)); seam(a, d, !present(x - 1, y));
      if (!present(x + 1, y)) seam(b, c, true);
      if (!present(x, y + 1)) seam(d, c, true);
    }
  }

  function paintShadows(ctx, board, layout, camera) {
    for (const group of layout.groups) {
      const path = new Path2D();
      const length = camera.elevation(group.h);
      for (const p of group.cells) {
        const x = p % board.width + .07 + length / 260, y = Math.floor(p / board.width) + .10;
        addPatch(path, corners(camera.project, x, x + 1, y, y + 1, layout.base));
      }
      ctx.save(); ctx.shadowColor = "#452c1c73"; ctx.shadowBlur = 6;
      ctx.fillStyle = "#56391f42"; ctx.fill(path); ctx.restore();
    }
  }

  function frontPanel(ctx, art, style, x, y, w, h) {
    if (h < .5) return;
    if (style.form === "ottoman" && KnockFurnitureArt.detail(ctx, art, "ottoman", x, y, w, h)) return;
    if (style.form !== "ottoman" && KnockFurnitureArt.front(ctx, art, style.form, x, y, w, h)) return;
    const shade = ctx.createLinearGradient(x, y, x, y + h);
    shade.addColorStop(0, style.top); shade.addColorStop(.26, style.front); shade.addColorStop(1, style.ink);
    if (style.form === "table" || style.form === "desk") {
      rounded(ctx, x, y, w, Math.min(8, h), 2, shade);
      for (const leg of [x + 4, x + w - 10]) rounded(ctx, leg, y, 6, h, 2, style.front, style.ink);
    } else {
      rounded(ctx, x, y, w, h, Math.min(4, h / 3), shade, style.ink);
      if (style.form === "ottoman") {
        line(ctx, {x:x+3, y:y+h*.22}, {x:x+w-3, y:y+h*.22}, "#edcdb1");
        for (const end of [x+5,x+w-10]) rounded(ctx,end,y+h-3,5,4,1,"#694e38");
      }
    }
  }

  function backrest(ctx, camera, art, style, group, l, r, y) {
    const a = camera.project(l,y,group.h), b = camera.project(r,y,group.h);
    const w = b.x - a.x, lift = group.backHeight * a.scale;
    if (KnockFurnitureArt.detail(ctx, art, style.form === "bed" ? "headboard" : "sofaBack",
        a.x - 1.5*a.scale, a.y - lift, w + 3*a.scale, lift + 3*a.scale)) return;
    ctx.beginPath(); ctx.moveTo(a.x,a.y+3); ctx.lineTo(a.x,a.y-lift*.56);
    ctx.bezierCurveTo(a.x+w*.13,a.y-lift*.60,a.x+w*.18,a.y-lift*1.35,a.x+w*.5,a.y-lift*1.35);
    ctx.bezierCurveTo(a.x+w*.82,a.y-lift*1.35,a.x+w*.87,a.y-lift*.60,b.x,a.y-lift*.56);
    ctx.lineTo(b.x,b.y+3); ctx.closePath();
    const shade = ctx.createLinearGradient(0,a.y-lift,0,a.y+2);
    shade.addColorStop(0,style.form==="bed" ? "#ba8058" : "#84905c");
    shade.addColorStop(1,style.form==="bed" ? "#805036" : "#425030");
    ctx.fillStyle=shade; ctx.fill(); ctx.strokeStyle=style.form==="bed"?"#69452f":"#485333"; ctx.lineWidth=1.4; ctx.stroke();
    if (style.form === "sofa") {
      ctx.save(); ctx.clip();
      const row = Math.max(1, Math.round(r - l));
      for (let i=0; i<row; i++) {
        const x=a.x+(i+.5)*w/row;
        oval(ctx,x,a.y-lift*.40,2.6*a.scale,1.8*a.scale,"#475438");
        oval(ctx,x-.5*a.scale,a.y-lift*.42,1.4*a.scale,.95*a.scale,"#a0a16f");
      }
      line(ctx,{x:a.x,y:a.y-2*a.scale},{x:b.x,y:b.y-2*a.scale},"#b8b48a",1.1*a.scale);
      ctx.restore();
    }
    for (const x of [a.x+2,b.x-2]) {
      if (style.form === "bed") {
        rounded(ctx,x-1.8,a.y-lift,3.6,lift+2,1,"#8c5b3e");
        oval(ctx,x,a.y-lift,2.8*a.scale,2.8*a.scale,"#b8845b");
      }
    }
  }

  function pillows(ctx, camera, art, group, l, r, y) {
    const count = r-l >= 2 ? 2 : 1;
    for (let i = 0; i < count; i++) {
      const left=l+(r-l)*(.08+.86*i/count), right=l+(r-l)*(.08+.86*(i+.85)/count);
      const a=camera.project(left,y+.04,group.h), b=camera.project(right,y+.46,group.h);
      const w=b.x-a.x, h=Math.max(11*a.scale,b.y-a.y+2);
      if (KnockFurnitureArt.detail(ctx,art,"pillow",a.x,a.y-1,w,h)) continue;
      rounded(ctx,a.x+1,a.y+1,w,h,4,"#7a574885");
      rounded(ctx,a.x,a.y-1,w,h,4,"#f1e1c5","#bba185");
      rounded(ctx,a.x+3,a.y+1,w-6,Math.max(2,h-4),3,null,"#d7c5a8");
    }
  }

  function ribbon(ctx, camera, group, y, end, a, b, fill) {
    polygon(ctx, corners(camera.project, a, b, y, end, group.h), fill);
  }
  function topDetails(ctx, camera, group, style, bounds, y) {
    const { left, right, top, bottom } = bounds, w = right - left;
    const { project } = camera;
    if (group.kind === "table" && w >= 2) {
      const a=left+w*.18, b=a+Math.min(.47,w*.16);
      ribbon(ctx,camera,group,y,y+1,a,b,"#eddec2e0");
      for (const x of [a+.055,b-.085]) ribbon(ctx,camera,group,y,y+1,x,x+.032,"#ab5142");
    } else if (style.form === "trunk") {
      for (const x of [left+w*.17,left+w*.78]) {
        ribbon(ctx,camera,group,y,y+1,x,x+.105,"#67442e");
        ribbon(ctx,camera,group,y,y+1,x+.022,x+.029,"#d1ae7f");
      }
    } else if (style.form === "desk" && w >= 2) {
      const mat = corners(project,left+w*.18,right-w*.16,top+(bottom-top)*.20,bottom-(bottom-top)*.21,group.h);
      polygon(ctx,mat,"#416456ee","#dac6a1",1.4);
    }
  }

  function paintGroupRow(ctx, board, layout, camera, art, group, y) {
    if (y < group.minY || y > group.maxY) return;
    const style = surfaces[group.kind], h = group.h, { project } = camera;
    const owner = (x,r) => x>=0 && x<board.width && r>=0 && r<board.height && layout.owners[r*board.width+x]===group;
    const at = x => owner(x,y), row = spans(board.width,at);
    if (!row.length) return;
    const backs = spans(board.width,x=>at(x) && !owner(x,y-1));
    const fronts = spans(board.width,x=>at(x) && !owner(x,y+1));
    const bounds = {left:group.minX, right:group.maxX+1, top:group.minY, bottom:group.maxY+1};
    for (const [l,r] of backs) {
      if (y === group.minY && (style.form === "sofa" || style.form === "bed")) backrest(ctx,camera,art,style,group,l,r,y);
      if (style.form === "table" || style.form === "desk") {
        const a=project(l+.08,y,h), b=project(r-.08,y,h), foot=project(l,y,layout.base);
        ctx.save(); ctx.filter="brightness(.72)";
        frontPanel(ctx,art,style,a.x,a.y,b.x-a.x,foot.y-a.y); ctx.restore();
      }
    }
    for (const [l,r] of row) {
      for (const [x, visible] of [[l,l>board.width/2],[r,r<board.width/2]]) {
        if (!visible) continue;
        const a=project(x,y,h), b=project(x,y+1,h);
        const c=project(x,y+1,layout.base), d=project(x,y,layout.base);
        if (style.form === "table" || style.form === "desk") {
          c.y=Math.min(c.y,b.y+7*b.scale); d.y=Math.min(d.y,a.y+7*a.scale);
        }
        polygon(ctx,[a,b,c,d],style.front,style.ink,.8);
        line(ctx,a,b,"#ebca98",1.4);
      }
    }
    const shape = new Path2D();
    for (const [l,r] of row) addPatch(shape,corners(project,l,r,y,y+1,h));
    ctx.fillStyle=style.top; ctx.fill(shape);
    ctx.save(); ctx.clip(shape);
    ctx.globalAlpha=style.form==="ottoman" ? .45 : .93;
    KnockFurnitureArt.surface(ctx,art,camera,style.material,bounds,y,y+1,h);
    ctx.globalAlpha=1;
    topDetails(ctx,camera,group,style,bounds,y);
    for (const [l,r] of row) {
      for (let x=l; x<r; x++) {
        const [a,b,c,d]=corners(project,x,x+1,y,y+1,h);
        if (style.form === "sofa" || style.form === "ottoman") {
          // Upholstery spans the full seat depth. Transverse stitches still
          // show where the cat can stand along a single cushion.
          let back=y, end=y+1;
          while (owner(x,back-1)) back--;
          while (owner(x,end)) end++;
          const cushion=corners(project,x+.04,x+.96,back+.065,end-.07,h);
          const light=ctx.createLinearGradient(a.x,a.y,b.x,b.y);
          light.addColorStop(0,"#372b243d"); light.addColorStop(.25,"#f5eccd40"); light.addColorStop(1,"#36271d22");
          polygon(ctx,cushion,light,style.form === "sofa" ? "#cfc6a0" : "#e6c6ab",1.35);
          if (owner(x,y-1)) line(ctx,a,b,"#dfd3ac82",1);
          if (style.form === "ottoman") {
            const p=project(x+.5,y+.52,h); oval(ctx,p.x,p.y,1.8*p.scale,1.1*p.scale,style.ink);
          }
        } else {
          if (x>l) line(ctx,a,d,"#432c2480",1.1);
          if (owner(x,y-1)) line(ctx,a,b,"#432c2480",1.1);
          if (x>l) line(ctx,{x:a.x+1,y:a.y},{x:d.x+1,y:d.y},"#fff0d485",.85);
          if (owner(x,y-1)) line(ctx,{x:a.x,y:a.y+1},{x:b.x,y:b.y+1},"#fff0d485",.85);
        }
        if (!owner(x,y-1)) line(ctx,a,b,"#f1d5a3",1.8);
        if (x===l) line(ctx,a,d,style.ink,1.5);
        if (x===r-1) line(ctx,b,c,style.ink,1.5);
      }
    }
    if (style.form === "bed" && y === group.minY) for (const [l,r] of backs) pillows(ctx,camera,art,group,l,r,y);
    ctx.restore();
    if (style.form === "sofa") for (const [l,r] of row) {
      for (const x of [l+.055,r-.055]) {
        const a=project(x,y+.04,h), b=project(x,y+.96,h);
        a.y-=3*a.scale; b.y-=2*b.scale;
        ctx.save(); ctx.lineCap="round";
        line(ctx,a,b,"#455236",9*b.scale); line(ctx,a,b,"#899568",6.4*b.scale); ctx.restore();
      }
    }
    for (const [l,r] of fronts) {
      const a=project(l,y+1,h), b=project(r,y+1,h), foot=project(l,y+1,layout.base);
      const rail = style.form === "bed" ? 6*b.scale : 0;
      frontPanel(ctx,art,style,a.x,a.y-rail-.6,b.x-a.x,foot.y-a.y+rail+1);
      if (!rail) line(ctx,a,b,"#ebd1a5",1.6*b.scale);
      if (group.kind === "table" && bounds.right-bounds.left >= 2) {
        const start=bounds.left+(bounds.right-bounds.left)*.18;
        const stop=start+Math.min(.47,(bounds.right-bounds.left)*.16);
        if (start>=l && stop<=r) {
          const A=project(start,y+1,h), B=project(stop,y+1,h), hem=6*b.scale;
          rounded(ctx,A.x,A.y-.5,B.x-A.x,hem,1,"#ead8b8");
          for (const x of [A.x+3*b.scale,B.x-3*b.scale]) line(ctx,{x,y:A.y},{x,y:A.y+hem},"#aa4e3d",1.5*b.scale);
        }
      }
    }
  }
  function fixtureDetails(ctx, art, roomId, origin, w, d, variant) {
    const s = origin.scale, x = origin.x, y = origin.y;
    if (roomId === "kitchen") {
      if (variant === 0) {
        rounded(ctx,x-w*.35,y-d*.4,w*.70,d*.8,3*s,"#788981","#f7e6c4");
        rounded(ctx,x-w*.27,y-d*.28,w*.54,d*.52,2*s,"#b2bab0");
        ctx.beginPath(); ctx.moveTo(x-w*.23,y-d*.12);
        ctx.bezierCurveTo(x-w*.23,y-11*s,x-w*.08,y-11*s,x-w*.08,y-2*s);
        ctx.strokeStyle="#6b7366"; ctx.lineWidth=2.4*s; ctx.stroke();
      } else if (variant === 1) {
        rounded(ctx,x-w*.36,y-d*.40,w*.72,d*.8,2*s,"#585a50");
        for (const side of [-1,1]) {
          oval(ctx,x+side*w*.17,y,w*.10,d*.26,"#a59b82"); oval(ctx,x+side*w*.17,y,w*.064,d*.15,"#505148");
        }
      } else {
        rounded(ctx,x-w*.27,y-d*.3,w*.54,d*.6,2*s,"#b78c62","#8f7252");
      }
    } else if (roomId === "bedroom" && variant % 2 === 0) {
      if (KnockFurnitureArt.detail(ctx,art,"linens",x-w*.25,y-8*s,w*.50,12*s)) return;
      for (const [offset,color] of [[0,"#b38478"],[-2,"#d1ab94"],[-4,"#e5cfb0"]]) {
        rounded(ctx,x-w*.27,y+(offset-1)*s,w*.54,d*.45,1.8*s,color,"#9b8070");
      }
    } else if (roomId === "study") {
      if (KnockFurnitureArt.detail(ctx,art,"books",x-w*.23,y-8*s,w*.46,12*s)) return;
      for (const [shift,color] of [[0,"#8a644a"],[-2,"#73867a"]]) {
        rounded(ctx,x-w*.24+shift*s,y+shift*s,w*.44,d*.42,1.5*s,color,"#675746");
      }
    }
  }

  function standingFixture(ctx, board, camera, art, x, y, h, variant) {
    const feet=camera.project(x+.50,y+.86,h), s=feet.scale;
    const behind=board.tiles[(y-1)*board.width+x];
    const clearance=behind>=0 ? (feet.y-camera.anchor(x,y-1,behind).y)/s-7 : 52;
    ctx.save(); ctx.translate(feet.x,feet.y); ctx.scale(s,s);
    oval(ctx,3,1,20,4.5,"#523d2752");
    const plant = variant % 2 === 0;
    if (clearance >= 32) {
      const height = Math.min(plant ? 47 : 50, clearance), width = height * (plant ? .78 : .50);
      if (KnockFurnitureArt.detail(ctx,art,plant ? "fern" : "lamp",-width/2,-height,width,height)) {
        ctx.restore(); return;
      }
    }
    // Use lower furnishings in narrow aisles so a prop cannot appear to hold
    // a movable object standing on the floor in the preceding square.
    const tall=Math.max(6,Math.min(14,clearance-7));
    frontPanel(ctx,art,plant ? surfaces.ottoman : surfaces.coffee,-20,-tall,40,tall);
    oval(ctx,0,-tall,20,4,plant ? "#ceac94" : "#b98d64");
    KnockFurnitureArt.detail(ctx,art,plant ? "linens" : "books",-10,-tall-6,20,8);
    ctx.restore();
  }

  function paintFixture(ctx, board, layout, camera, art, x, y, variant) {
    const { project } = camera, h=layout.lowest;
    const p=project(x+.5,y+.62,h), isBorder=x===0 || y===0 || x===board.width-1 || y===board.height-1;
    if (layout.roomId === "living" && !isBorder) { standingFixture(ctx,board,camera,art,x,y,h,variant); return; }
    const available=project(x,y+1,h).y-project(x,y,h).y;
    const depth=Math.min(.78, 18*p.scale/available), backY=y+.54-depth/2, frontY=backY+depth;
    const back=project(x+.055,backY,h), front=project(x+.055,frontY,h), right=project(x+.945,frontY,h);
    const width=right.x-front.x, scale=p.scale, rise=isBorder ? 13 : layout.roomId==="bedroom" ? 27 : 19;
    const surface = raisedSurface(camera, rise);
    const cap = corners(surface.project,x+.055,x+.945,backY,frontY,h);
    const tall = front.y - cap[3].y;
    oval(ctx,p.x+3*scale,front.y,width*.46,4*scale,"#553c2857");
    const style = {kitchen:surfaces.counter, living:surfaces.mantel, bedroom:surfaces.dresser,
      study:surfaces.bookcase, attic:surfaces.chest}[layout.roomId];
    polygon(ctx,[cap[0],cap[3],front,back],style.front,style.ink,.8);
    polygon(ctx,cap,style.top,style.ink,1);
    const bounds = {left:x+.055, right:x+.945, top:backY, bottom:frontY};
    const capPath = new Path2D();
    addPatch(capPath, cap);
    ctx.save(); ctx.clip(capPath); ctx.globalAlpha = .8;
    KnockFurnitureArt.surface(ctx,art,surface,layout.roomId==="attic" ? "oak" : style.material,
      bounds,backY,frontY,h);
    ctx.restore();
    if (layout.roomId === "attic") {
      if (!KnockFurnitureArt.detail(ctx,art,"crate",front.x,cap[3].y,width,tall)) {
        rounded(ctx,front.x,cap[3].y,width,tall,1,"#bb8d60","#76553d");
        const l=front.x+3*scale, r=right.x-3*scale, a=cap[3].y+2*scale, b=front.y-2*scale;
        line(ctx,{x:l,y:a},{x:r,y:b},"#966c48",4*scale); line(ctx,{x:r,y:a},{x:l,y:b},"#cda374",3*scale);
      }
      line(ctx,cap[0],cap[2],"#947052",1.5*scale);
    } else {
      frontPanel(ctx,art,style,front.x,cap[3].y,width,tall);
      const middle=surface.project(x+.5,y+.54,h);
      fixtureDetails(ctx,art,layout.roomId,middle,width,cap[3].y-cap[0].y,variant);
    }
  }

  function paintPartition(ctx, board, layout, camera, art, x, y) {
    const edge = (col,row) => col>=0 && col<board.width && row>=0 && row<board.height && layout.perimeter[row*board.width+col];
    const foot=corners(camera.project,x,x+1,y,y+1,layout.lowest);
    const surface = raisedSurface(camera, 7);
    const top=corners(surface.project,x,x+1,y,y+1,layout.lowest);
    polygon(ctx,top,"#b4a58e");
    const cap = new Path2D(); addPatch(cap,top);
    ctx.save(); ctx.clip(cap); ctx.globalAlpha = .48;
    KnockFurnitureArt.surface(ctx,art,surface,layout.roomId==="kitchen" ? "marble" : "oak",
      {left:0,right:board.width,top:0,bottom:board.height},y,y+1,layout.lowest);
    ctx.restore();
    for (const [i,j,joined] of [[0,1,edge(x,y-1)],[1,2,edge(x+1,y)],[2,3,edge(x,y+1)],[3,0,edge(x-1,y)]]) {
      if (joined) continue;
      if (i!==0) polygon(ctx,[top[i],top[j],foot[j],foot[i]],"#816b50");
      line(ctx,top[i],top[j],"#e5d3b5",2);
      line(ctx,foot[i],foot[j],"#75634b",1);
    }
  }

  function paintNumbers(ctx, board, layout, camera) {
    for (const [p,h] of board.tiles.entries()) {
      if (h === VOID) continue;
      const a=camera.anchor(p%board.width,Math.floor(p/board.width),h===WALL?layout.lowest:h);
      const s=a.scale, x=a.x-camera.tile*.32*s, y=a.y-Math.min(4*s,Math.max(0,a.space/5));
      ctx.save(); ctx.translate(x,y); ctx.scale(s,s);
      rounded(ctx,-6,-6,12,12,3,"#fff4deed");
      ctx.fillStyle="#4e3d2e"; ctx.font="bold 10px system-ui"; ctx.textAlign="center";
      ctx.fillText(h===WALL?"×":String(h),0,3.5); ctx.restore();
    }
  }

  function paint(ctx, board, layout, camera, art, numbers) {
    ctx.save(); ctx.lineCap="round"; ctx.lineJoin="round";
    paintFloor(ctx,board,layout,camera,art);
    paintShadows(ctx,board,layout,camera);
    let variant=0;
    for (let y=0; y<board.height; y++) {
      for (let x=0; x<board.width; x++) {
        const p=y*board.width+x;
        if (layout.perimeter[p]) paintPartition(ctx,board,layout,camera,art,x,y);
        else if (board.tiles[p]===WALL) paintFixture(ctx,board,layout,camera,art,x,y,variant++);
      }
      for (const group of layout.groups) paintGroupRow(ctx,board,layout,camera,art,group,y);
    }
    if (numbers) paintNumbers(ctx,board,layout,camera);
    ctx.restore();
  }
  return { rooms, surfaces, arrange, paint };
})();
if (typeof module !== "undefined" && module.exports) module.exports = KnockInteriors;
