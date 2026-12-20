(() => {
  const $ = id => document.getElementById(id);
  const board = $("board"), g = board.getContext("2d"), dialog = $("dialog");
  g.scale(board.width/WIDTH,board.height/HEIGHT);
  const reduceMotion = matchMedia("(prefers-reduced-motion: reduce)");
  const icons = {
    grid: "M0 0h7v7H0zM9 0h7v7H9zM0 9h7v7H0zM9 9h7v7H9z",
    music: "M5 3h4V2h4V1h2v11h-1v1h-3v-1h-1V9h3V5H9v1H7v8H6v1H2v-1H1v-3h1v-1h3z",
    sound: "M0 6h3V5h2V3h2V2h1v12H7v-1H5v-2H3v-1H0zM10 5h1v1h1v4h-1v1h-1zM12 2h2v2h1v2h1v4h-1v2h-1v2h-2v-2h1v-2h1V6h-1V4h-1z",
    help: "M4 1h8v1h2v5h-2v1h-2v2H7V7h2V6h2V4H6v2H3V2h1zM7 12h3v3H7z",
    paw: "M4 1h3v5H4zM9 1h3v5H9zM0 5h3v4H0zM13 5h3v4h-3zM6 7h4v1h1v1h1v2h1v3h-1v1H9v-1H7v1H4v-1H3v-3h1V9h1V8h1z",
    pause: "M3 2h4v12H3zM10 2h4v12h-4z",
    restart: "M2 1h2v2h1V2h2V1h5v1h2v2h1v2h1v5h-1v2h-2v1h-2v1H6v-1H4v-1H3v-2h3v1h5v-1h1v-1h1V6h-1V5h-1V4H7v1H6v1h3v2H2z",
    close: "M1 1h3v2h2v2h1v1h2V5h1V3h2V1h3v3h-2v2h-2v1h-1v2h1v1h2v2h2v3h-3v-2h-2v-2H9v-1H7v1H6v2H4v2H1v-3h2v-2h2V9h1V7H5V6H3V4H1z",
  };
  for (const el of document.querySelectorAll("[data-icon]")) {
    el.setAttribute("aria-hidden","true");
    el.innerHTML = '<svg viewBox="0 0 16 16"><path d="'+icons[el.dataset.icon]+'"/></svg>';
  }

  const audio = new Sound();
  const saveKey = "herding-cats-v1";
  const data = {index:0,done:[],music:true,effects:true};
  try {
    const old = JSON.parse(localStorage.getItem(saveKey));
    if (old && rooms[old.index] && Array.isArray(old.done)) Object.assign(data,old);
  } catch {}
  function save() { try { localStorage.setItem(saveKey,JSON.stringify(data)); } catch {} }
  function syncAudio() {
    for (const key of ["music","effects"]) {
      $(key).setAttribute("aria-pressed",data[key]);
      audio[key+"On"]=data[key];
    }
    audio.paused=dialog.open && dialog.className!=="win";
    audio.sync();
  }
  function toggle(key) {
    data[key]=!data[key];
    syncAudio(); audio.unlock();
    if(key==="effects") audio.play("click");
    save();
  }

  let game, room, cursor, held, pending, lastHint, lastCount, laserOn, winAt;
  let touch = matchMedia("(pointer: coarse)").matches;
  const keys = new Set(), steering = new Set();
  const num = n => String(n+1).padStart(2,"0");
  function load(n) {
    close();
    game = new Game(rooms[n],name=>audio.play(name));
    room = roomImage(game,n);
    $("level").dataset.number = num(n);
    $("level").textContent = "Level "+num(n);
    $("name").textContent = rooms[n].name;
    board.setAttribute("aria-description",rooms[n].hint);
    data.index = n;
    save();
    winAt = 0;
    for(const a of Object.values(audio.samples)) a.pause();
    status();
    render(g,game,room,null);
  }

  function hint() {
    const c=game.cats[0];
    if(game.won) return "Everyone’s home!";
    const hovered = !touch && !game.laser && hit(cursor);
    if (hovered) return "Click to meet <b>"+hovered.name+"</b>, or hold and drag to shine the laser.";
    if(data.index===0) {
      if (!game.started) {
        if (game.laser) return "Bring the dot within <b>one cell</b> of Mochi. The dotted circle shows its reach.";
        if (touch) return "<b>Touch and hold</b> near Mochi, then drag the dot to the paw rug. Tap her to say hello!";
        return "Hold the <b>mouse button</b> or <kbd>Shift</kbd> near Mochi, then move the dot to the <b>paw rug</b>.";
      }
      if (c.chasing) return "Lead Mochi to the <b>paw rug</b>. Let go for <b>5 seconds</b> and she’ll get bored and wander off.";
      if (game.laser) return "Mochi lost the dot. Bring it back within <b>one cell</b> to catch her eye.";
      if (game.wandered) return "Off she goes! Hold the laser near Mochi again and guide her to the <b>paw rug</b>.";
      return "Mochi will wander off after <b>5 seconds</b>. Catch her eye again before she gets bored!";
    }
    if (game.cats.some(cat=>cat.boxWatch>0)) return "Keep the dot <b>beside</b> the box until the bar fills to lure the cat back out.";
    if (data.index===2 && game.cats.some(cat=>cat.box)) return "A cozy cat stays put. Lead the other cat home, keeping the dot away from the box.";
    if (data.index===17 && c.x>=4 && c.x<=8 && game.things[0].x<4)
      return "Too steep! <b>Restart</b> and push the step off the left ledge first.";
    if (game.buttons.length && !game.open && game.buttons.some(b=>b.on))
      return "One more <b>blue button</b> will open the door.";
    return game.room.hint;
  }
  function status() {
    const line=hint(), amount=game.total+" / "+game.cats.length;
    if (line!==lastHint) $("hint").innerHTML = lastHint = line;
    if (amount!==lastCount) $("count").textContent = lastCount = amount;
    const on=!!game.laser;
    if (laserOn!==on) {
      laserOn=on;
      const a=$("pointer").getContext("2d");
      a.clearRect(0,0,32,32);
      a.drawImage(on?Art.tiles.on:Art.tiles.off,-5,4);
      if (on) a.drawImage(Art.tiles.dot,-11,10);
    }
  }

  function stopInput() {
    keys.clear(); steering.clear(); pending = held = cursor = null;
    game?.aim(null);
    board.style.cursor="default";
  }
  function close() {
    stopInput();
    if (dialog.open) dialog.close();
    syncAudio();
  }
  function show(kind,html,actions=[]) {
    stopInput();
    dialog.className=kind;
    $("content").innerHTML=html;
    if (actions.length) {
      const row=document.createElement("div");
      row.className="actions";
      for (const [label,handler,primary] of actions) {
        const button=document.createElement("button");
        button.textContent=label;
        if(primary) button.className="primary";
        button.onclick=handler;
        row.append(button);
      }
      $("content").append(row);
    }
    $("close").hidden=kind==="win";
    if (!dialog.open) dialog.showModal();
    dialog.scrollTop=0;
    (dialog.querySelector(".primary") || $("close")).focus({preventScroll:true});
    syncAudio();
  }
  const title = text => '<h2 id="dialogTitle">'+text+'</h2>';
  const restart = () => load(data.index);
  function pause() {
    if (game.won) return;
    show("pause",title("Paused")+'<small>Level '+num(data.index)+' &nbsp; '+game.room.name+'</small><p>'+game.room.hint+'</p>',
      [["Restart",restart],["Resume",close,true]]);
  }
  function help() {
    show("help",title("How to play")+
      '<ul><li>Get every cat onto the green paw rug at the same time.</li>'+
      '<li>Hold the mouse button, Shift, or a finger down. Bring the dot within one cell of an awake cat and lead it in any direction. Pepper can see it from two cells away.</li>'+
      '<li>Sweep past several cats to gather a group. A cat counts as home when its center is on the rug.</li>'+
      '<li>Walls break eye contact. When you let go, cats wait a few seconds, then explore.</li>'+
      '<li>Click or tap a cat to read its personality. The game pauses while you read.</li>'+
      '<li>Use the arrow keys to aim, Space to shine, and Enter to inspect. R restarts and P pauses.</li></ul>'+
      '<small>Level '+num(data.index)+'</small><p>'+game.room.hint+'</p>',[["Got it",close,true]]);
  }
  function inspect(c) {
    show("cat",'<canvas id="portrait" width="88" height="88"></canvas>'+title(c.name)+
      "<small>"+c.trait+" • "+c.patience+" seconds of patience</small><p>"+c.bio+"</p>"+
      "<p>Spots the laser within "+c.radius+" "+(c.radius===1?"cell":"cells")+".</p>"+
      (c.sleep?"<p>Currently asleep. Bump into her with another cat to wake her up.</p>":""),
      [["Back to the room",close,true]]);
    const portrait=$("portrait").getContext("2d");
    portrait.imageSmoothingEnabled=false;
    portrait.scale(2,2);
    catSprite(portrait,{...cats[c.id],id:c.id},22,22,0);
  }
  function levels() {
    show("levels",title("Choose a level")+'<small>'+data.done.length+' of '+rooms.length+
      ' rooms cleared</small><div class="map"></div>');
    const map=dialog.querySelector(".map");
    rooms.forEach((room,n)=>{
      const b=document.createElement("button");
      b.innerHTML="<b>"+num(n)+"</b>"+room.name;
      if(n===data.index) b.setAttribute("aria-current","step");
      if(data.done.includes(n)) {
        b.className="done";
        b.setAttribute("aria-label","Level "+(n+1)+" "+room.name+", cleared");
      }
      b.onclick=()=>load(n);
      map.append(b);
    });
    map.querySelector("[aria-current]")?.scrollIntoView({block:"nearest"});
  }
  function win() {
    const n=data.index, all=data.done.length===rooms.length;
    const next=n<rooms.length-1;
    const label=all && !next ? "All rooms cleared!" : game.cats.length===1 ? "Home sweet home!" : "All cats home!";
    const actions=[["Replay",restart], next?["Next level",()=>load(n+1),true]:["Levels",levels,true]];
    show("win",'<canvas id="cheer" width="96" height="36"></canvas>'+title(label)+
      '<p>Level '+num(n)+' &nbsp; '+rooms[n].name+'</p><small>'+data.done.length+" of "+rooms.length+" rooms cleared</small>", actions);
    const a=$("cheer").getContext("2d");
    for(const x of [12,84]) {
      shine(a,x,20,"#ffcf68",3); shine(a,x<48?24:72,9,"#ffcf68",2);
    }
    catSprite(a,{id:game.cats[0].id,box:{}},48,18,0);
  }
  function dismiss() {
    if (game.won) {
      if(dialog.className!=="win") win();
      return;
    }
    close();
  }
  dialog.addEventListener("cancel",e=>{ e.preventDefault(); dismiss(); });
  dialog.addEventListener("click",e=>{
    const r=dialog.getBoundingClientRect();
    if (e.target===dialog && (e.clientX<r.left || e.clientX>r.right || e.clientY<r.top || e.clientY>r.bottom)) dismiss();
  });

  function hit(point) {
    if (!point) return;
    let nearest, best=touch?0.57:0.49;
    for (const c of game.cats) {
      const p=drawPosition(c);
      p.y-=p.rise+(c.riding?0.4:0);
      const d=dist(p,point);
      if (d<best) { nearest=c; best=d; }
    }
    return nearest;
  }
  function boardPoint(e) {
    const r=board.getBoundingClientRect();
    const x=((e.clientX-r.left)*WIDTH/r.width-LEFT)/TILE-0.5;
    const y=((e.clientY-r.top)*HEIGHT/r.height-TOP)/TILE-0.5;
    return inside(x,y)?{x,y}:null;
  }
  function updateLaser() {
    const on=(held!==null && held!==undefined && !pending) || keys.size;
    const p=on && cursor && !dialog.open && !game.won ? cursor : null;
    if (p && !game.laser) audio.play("click");
    game.aim(p);
    board.style.cursor = cursor ? "none" : "default";
  }

  board.addEventListener("pointerdown",e=>{
    if(!game || game.won || dialog.open || !e.isPrimary || e.button!==0) return;
    e.preventDefault();
    audio.unlock();
    board.focus({preventScroll:true});
    board.setPointerCapture(e.pointerId);
    touch=e.pointerType==="touch";
    cursor=boardPoint(e);
    held=e.pointerId;
    const cat=hit(cursor);
    if (cat && !keys.size) pending={cat,point:cursor,until:performance.now()+185};
    updateLaser();
  });
  board.addEventListener("pointermove",e=>{
    if(!game || game.won || dialog.open || !e.isPrimary || (e.pointerType==="touch" && held!==e.pointerId)) return;
    cursor=boardPoint(e);
    if(pending && cursor && dist(pending.point,cursor)>0.1) {
      // A fast swipe that starts on a cat still recruits that cat before the dot moves.
      game.aim(pending.point);
      audio.play("click");
      pending=null;
    }
    updateLaser();
  });
  board.addEventListener("pointerup",e=>{
    if (held!==e.pointerId) return;
    const c=pending?.cat;
    pending=held=null;
    if (touch) cursor=null;
    updateLaser();
    if(c) inspect(c);
  });
  for(const kind of ["lostpointercapture","pointercancel"]) board.addEventListener(kind,e=>{
    if(held===e.pointerId) stopInput();
  });
  board.addEventListener("pointerleave",()=>{
    if(game && held==null) { cursor=null; updateLaser(); }
  });
  board.addEventListener("contextmenu",e=>e.preventDefault());
  window.addEventListener("blur",stopInput);
  document.addEventListener("visibilitychange",()=>{
    if(document.hidden) stopInput();
    audio.sync();
  });
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]};
  function steer(distance) {
    const x=Number(steering.has("ArrowRight"))-Number(steering.has("ArrowLeft"));
    const y=Number(steering.has("ArrowDown"))-Number(steering.has("ArrowUp"));
    if (!cursor || !(x || y)) return;
    const step=distance/Math.hypot(x,y);
    cursor={x:clamp(cursor.x+x*step,-0.45,COLS-0.55),y:clamp(cursor.y+y*step,-0.45,ROWS-0.55)};
    updateLaser();
  }
  window.addEventListener("keydown",e=>{
    if (!game || e.ctrlKey || e.altKey || e.metaKey || e.isComposing) return;
    if(dialog.open) {
      if(e.code==="KeyP" && dialog.className==="pause") close();
      return;
    }
    if(game.won) return;
    if(e.target instanceof HTMLButtonElement && ["Space","Enter"].includes(e.code)) return;
    if(e.repeat) {
      if(arrows[e.key] || e.code==="Space") e.preventDefault();
      return;
    }
    const action={KeyR:restart, KeyP:pause, Escape:pause, KeyL:levels, KeyH:help, KeyM:()=>toggle("music")}[e.code];
    if(action) { e.preventDefault(); action(); return; }
    if (arrows[e.key] || e.key==="Shift" || e.code==="Space" || e.code==="Enter") {
      e.preventDefault();
      if (e.key==="Shift" && !cursor) {
        keys.add(e.code);
        audio.unlock();
        return;
      }
      audio.unlock();
      if (!cursor) cursor={x:game.cats[0].x,y:game.cats[0].y};
      if (arrows[e.key]) {
        board.focus({preventScroll:true});
        steering.add(e.key);
        steer(0.14);
        return;
      } else if(e.code==="Enter") {
        const c=hit(cursor);
        if(c) inspect(c);
        return;
      } else keys.add(e.code);
      updateLaser();
    }
  });
  window.addEventListener("keyup",e=>{
    steering.delete(e.key);
    if (keys.delete(e.code)) updateLaser();
  });
  let previous=0;
  function loop(now) {
    const dt=Math.min((now-previous)/1000,0.1);
    previous=now;
    if(!document.hidden && !dialog.open) {
      if (pending && now>=pending.until) { pending=null; updateLaser(); }
      if(!game.won) {
        if (steering.size) steer(5.4*dt);
        game.tick(dt);
        status();
        render(g,game,room,cursor);
        if (game.won) {
          stopInput();
          status();
          if (!data.done.includes(data.index)) data.done.push(data.index);
          save();
          winAt=now+580;
        }
      } else if (winAt && now>=winAt) {
        winAt=0;
        win();
      } else if (winAt && !reduceMotion.matches) {
        render(g,game,room,null);
        celebrate(g,game,1-(winAt-now)/580);
      }
    }
    requestAnimationFrame(loop);
  }

  function sky() { drawSky($("sky")); }
  window.addEventListener("resize",sky);
  sky();
  Art.load().then(()=>{
    load(data.index);
    $("close").onclick=dismiss;
    $("restart").onclick=restart;
    $("pause").onclick=pause;
    $("music").onclick=()=>toggle("music");
    $("effects").onclick=()=>toggle("effects");
    $("levels").onclick=levels;
    $("help").onclick=help;
    requestAnimationFrame(loop);
  }).catch(err=>{
    console.error(err);
    $("hint").textContent="Couldn’t open the room. "+err.message+". Check assets/custom.js, then reload.";
  });
})();
