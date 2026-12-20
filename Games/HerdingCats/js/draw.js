function speech(g,x,y,icon) {
  x = Math.max(10,Math.min(view.width-10,x)); y=Math.max(8,y);
  rect(g,ink,x-7,y-7,14,15);
  rect(g,ink,x-9,y-5,18,11);
  rect(g,ink,x-2,y+7,5,2); rect(g,ink,x-1,y+9,3);
  rect(g,"#fff7d4",x-6,y-6,12,13);
  rect(g,"#fff7d4",x-8,y-4,16,9);
  rect(g,"#fff7d4",x-1,y+6,3,2);
  const glyph = {
    "!":["##","##","##","##","##","..","##"],
    "?":[".###.","##.##","...##","..##.","..#..",".....","..#.."],
    "heart":[".##..##.","########","########",".######.","..####..","...##..."],
    "mouse":[".#..#..",".####..","#####..","###.###",".###..."],
    "dots":["##.##.##","##.##.##"],
  }[icon];
  stamp(g,x-Math.floor(glyph[0].length/2),y-Math.floor(glyph.length/2),
    {"#":icon==="heart"?"#f06172":ink},glyph);
}

function zzz(g,x,y,t) {
  for(let j=0;j<2;j++) {
    const u=x+j*6, v=y-j*6+Math.floor(Math.sin(t*3+j));
    stamp(g,u+1,v+1,{"#":ink},["#####","...#.","..#..",".#...","#####"]);
    stamp(g,u,v,{"#":"#fff5c8"},["#####","...#.","..#..",".#...","#####"]);
  }
}

// Each idle routine uses a different part of the motion cycle. These are
// visual poses only, so a cat can interrupt a wash or a stretch immediately.
function poseFor(c,t) {
  if (c.box) return "box";
  if (c.sleep) return "sleep";
  if (c.riding) return "ride";
  if (c.pouncing) return "pounce";
  if (c.moving) return "run";
  if (c.snack) return "groom";
  if (c.chasing) return "watch";
  if (c.yawning) return "yawn";
  if (c.friend) return "nuzzle";
  if (c.look) return "watch";
  const routine=c.id==="biscuit"?["knead","stretch","knead","groom"]:
    c.id==="socks"?["groom","knead","groom","tilt"]:["tilt","groom","stretch","knead"];
  return t%4.6<2.05 ? routine[Math.floor(t/4.6)%routine.length] : "idle";
}

function face(g,c,x,y,t,angle=0,eyesShut=false) {
  const skin=Art.skins[c.id], fur=c.coat?.[0] || "#facddc";
  g.save(); g.translate(x,y);
  if (angle) g.rotate(angle);
  g.scale(1.34,1.3);
  // Use the clean ear silhouettes in the occupied box above the walking face.
  const twitch=Math.sin(t*4)>0.95 ? 1:0;
  g.drawImage(skin.box,7,8,9,6,-9,-6+twitch,9,6-twitch);
  g.drawImage(skin.box,16,8,9,6,0,-6,9,6);
  g.drawImage(skin.cat,10,26,18,6,-9,0,18,6);
  rect(g,"#313131",-6,6,12);
  for(const side of [-1,1]) {
    const eye=side*4;
    rect(g,"#e5859e",side===1?5:-6,-4+twitch,1,1);
    if (eyesShut || t%4.1>3.94) {
      rect(g,fur,eye-1,0,2,2);
      rect(g,"#372238",eye-1,1,2);
      rect(g,"#372238",eye-2,0,1);
    } else {
      rect(g,"#39243c",eye-1,0,2,2.5);
      rect(g,c.eyes || (side<0?"#ba21b9":"#6c2fab"),eye-1,0,2,1.6);
      g.fillStyle="#fffbea";g.fillRect(eye-0.8+(c.look?.x||0)*0.4,0,0.8,0.84);
    }
    rect(g,"#fc909999",eye-1,3,2,0.7);
  }
  rect(g,"#5d3143",-1,3,2,1);
  if (c.yawning) {
    rect(g,"#673547",-1,4,3,2);
    rect(g,"#ff9aa9",0,5,1);
  }
  g.restore();
}

function catSprite(g,c,x,y,t) {
  const skin=Art.skins[c.id], img=skin.cat;
  const state=poseFor(c,t), frames=Art.frames[c.id];
  const custom=frames[state] || (!c.moving && !c.box && !c.sleep && !c.riding && !c.pouncing && frames.idle) || frames.default;
  const fur=c.coat?.[0] || "#facddc";
  const hop=c.pouncing ? c.pouncing/c.pounce : 0;
  g.save(); g.translate(x,y);
  if (custom) {
    if(c.dx<0) g.scale(-1,1);
    g.drawImage(custom[Math.floor(t*8)%custom.length],-19,-19,38,38);
  } else if (state==="box") {
    g.drawImage(skin.box,-16,-16);
    if (!artwork.tiles.occupied && !c.boxWatch && t%4>1) {
      for(const dx of [-5,3]) {
        rect(g,fur,dx,-2,2,2); rect(g,"#352637",dx,-1,2);
      }
    }
    if (!artwork.tiles.occupied) {
      // Little paws hooked over the lip.
      for (const dx of [-5,2]) {
        rect(g,"#342638",dx,4,4,3); rect(g,fur,dx+1,4,2,2);
      }
    }
  } else if (state==="sleep") {
    const breath=Math.round(Math.sin(t*2.8));
    g.drawImage(img,12,14,14,11,-15,-8-breath,26,19+breath);
    face(g,c,5,3+breath,t,-0.14,true);
    rect(g,"#313131",-11,10,18,4);
    rect(g,c.coat?.[1]||"#e6acc0",-10,10,16,3);
    rect(g,"#efdfc9",2,10,4,3);
  } else if (state==="run" && Math.abs(c.dx)>0.32) {
    if(c.dx<0) g.scale(-1,1);
    const stride=Math.sin(t*(c.id==="maple"?32:24));
    const foot=Math.round(stride*3);
    const bounce=Math.abs(stride)*(c.id==="maple"?4:1.5);
    g.drawImage(img,13,31,6,6,-11+foot,5-bounce,6,8);
    g.drawImage(img,20,31,6,6,3-foot,5-bounce,6,8);
    g.save(); g.translate(-10,-bounce); g.rotate(-0.65+0.23*Math.sin(t*10));
    g.drawImage(img,15,2,9,13,-4,-14,9,15); g.restore();
    g.drawImage(img,12,14,14,11,-14,-5-bounce,23,15);
    face(g,c,8,-bounce,t,0.12*c.dy);
  } else {
    const run=state==="run";
    const stretch=state==="stretch"?Math.sin(Math.PI*(t%4.6)/2.05):0;
    const knead=state==="knead" ? Math.sin(t*13):0;
    const groom=state==="groom";
    const wiggle=hop>0.6 || state==="watch" ? 2.5*Math.sin(t*23):0;
    const swish=c.chasing?9:2.5;
    const back=state==="ride" ? 2:-Math.round(3*stretch);
    // The tail bends from its base and the hindquarters wiggle before a pounce.
    for(let j=2;j<15;j++) {
      const offset=(15-j)*0.48*Math.sin(t*swish+j*0.12);
      g.drawImage(img,12,j,14,1,-7+wiggle+offset,j-20+back,14,1);
    }
    g.drawImage(img,12,14,14,11,-8+wiggle,-6+back,16,15-back);
    for (const side of [-1,1]) {
      const stride=run?Math.sin(t*25)*2:knead*2.5;
      const foot=side*5+side*stretch*2;
      const y=12+stride*side+stretch*3;
      rect(g,"#313131",foot-2,y-5,5,10);
      rect(g,c.id==="socks"?"#fffcee":fur,foot-1,y-5,3,9);
      if (knead && stride*side>1) rect(g,"#ff97ac",foot,y+2,1,1);
    }
    const lean=c.friend?c.friend*3:c.look?.x*2 || 0;
    const angle=groom?-0.18:state==="tilt"?0.18*Math.sin(2.9*(t%4.6)):
      c.friend?c.friend*0.2:c.look?.x*0.14 || 0;
    const dip=stretch*4+(hop>0.65?2:0)+(groom?Math.sin(t*12):Math.sin(t*3)*0.6);
    face(g,c,lean,5+dip,t,angle,groom || stretch>0.25 || c.friend || c.yawning || (c.id==="marmalade" && hop>0));
    if (groom) {
      const lick=Math.sin(t*12);
      rect(g,"#ef7e96",-3,10,3,3);
      rect(g,"#313131",-8,9+lick,7,6);
      rect(g,fur,-7,10+lick,5,4);
      rect(g,"#ff91ad",-6,11+lick,2,2);
      if (lick>0.5) shine(g,-11,10,"#fff2bd",1);
    }
  }
  g.restore();
}

function drawCat(g,game,c,index,pointer) {
  const p=drawPosition(c), {x,y:base}=view.pixels(p);
  const hop=c.pouncing ? c.pouncing/c.pounce : 0;
  const ride=c.riding || (game.roomba && dist(p,drawPosition(game.roomba))<0.48);
  const step=at(game.things,c.x,c.y)?.kind==="stools";
  const lift=hop>0.35 && hop<0.84 ? Math.sin((hop-0.35)*Math.PI/0.49)*6 : 0;
  const t=game.time+index*0.61;
  const y=base-Math.round(28*p.rise+lift)-(ride?13:step?9:0);
  if (!ride && !step) shadow(g,x,base+12,c.sleep?28:20);
  const here=view.toScreen(c);
  const friend=!c.chasing && !c.moving && game.cats.find(o=>o!==c && !o.moving && !o.chasing &&
    !o.sleep && !o.box && dist(c,o)<1 && Math.abs(view.toScreen(o).y-here.y)<0.49);
  const look=pointer && dist(c,pointer)<2.5 && game.visible(c,pointer) ?
    {x:clamp(view.toScreen(pointer).x-here.x,-1,1)}:null;
  const yawning=!c.chasing && !c.moving && c.idle>c.patience-1.2 && !at(game.sun,c.x,c.y);
  const nuzzle=friend && game.time%3.6<1.6 && Math.sign(view.toScreen(friend).x-here.x);
  const facing=view.portrait ? {dx:-c.dy,dy:c.dx} : null;
  catSprite(g,{...c,...facing,look,yawning,friend:nuzzle},x,y,t);
  const bob=Math.round(Math.sin(t*3)*1.5);
  if (c.sleep) zzz(g,x+4,y-11,t);
  else if (c.boxWatch) {
    rect(g,ink,x-9,y-17,18,4);
    rect(g,"#ffcf62",x-8,y-16,Math.round(16*c.boxWatch/(c.boxDelay||1.65)),2);
  } else if (c.emoteTime && !(hop>0.46)) {
    speech(g,x,y-(c.box?20:29)+bob,c.emote);
  } else if (!game.started && !index) {
    speech(g,x,y-30+bob,"heart");
  } else if (c.box) {
    if (t%6<3) zzz(g,x+3,y-15,t);
  } else if (nuzzle===1) {
    speech(g,x+11,y-26+bob,"heart");
  } else if (yawning) {
    speech(g,x,y-28+bob,"dots");
  }
}

function drawObjects(g,game) {
  for (const d of game.doors) {
    if(!game.open) divider(g,view.bounds([d.x,d.y,1,1]),true);
    else {
      const {x,y}=view.pixels(d);
      for(const edge of [-15,14]) {
        if(view.portrait) rect(g,"#4684bf",x-16,y+edge,32,2);
        else rect(g,"#4684bf",x+edge,y-16,2,32);
      }
    }
  }
  for(const p of game.buttons) {
    const {x,y}=view.pixels(p);
    rect(g,ink,x-13,y-10,26,23);
    rect(g,"#485680",x-12,y-9,24,21);
    rect(g,"#aec2cc",x-12,y-9,24,18);
    rect(g,ink,x-10,y-9,20,17);
    rect(g,p.on?"#4ab697":"#355699",x-9,y-8,18,15);
    rect(g,p.on?"#73ffd2":"#51ceff",x-9,y-(p.on?8:11),18,13);
    frame(g,"#d5ffff",x-8,y-(p.on?7:10),16,11);
  }
  for(const p of game.cucumbers) {
    const {x,y}=view.pixels(p);
    shadow(g,x,y+8);
    stamp(g,x-10,y-8,{"#":ink,m:"#35894b",l:"#86c552"},[
      ".......##.","......#ll#","......#lm#",".....#lmm#","....#llm#.",
      "..##llmm#.",".#llmmm#..","#lmmm##...",".####.....",
    ],2);
  }
  for(const p of game.food) {
    const {x,y}=view.pixels(p);
    shadow(g,x,y+9);
    stamp(g,x-12,y-4,{"#":ink,p:"#cf5660",l:"#ff9076",w:"#ffce7c"},[
      "..########..",".#llllllll#.",".#pppppppp#.",".#pppwwppp#.","#ppppwwpppp#","############",
    ],2);
    if (!p.empty) stamp(g,x-10,y-10,{"#":ink,c:"#a45238",l:"#e3a764"},[
      "....##....","..##lc##..",".#lclccl#.","#cclclccc#",
    ],2);
  }
  for (const a of game.things) {
    if (game.cats.some(c=>c.box===a)) continue;
    const {x,y}=view.pixels(drawPosition(a));
    shadow(g,x,y+10,26);
    const tile = { boxes:"box", stools:"stool", yarn:"yarn" }[a.kind];
    if (artwork.tiles[tile]) {
      g.drawImage(Art.tiles[tile],x-16,y-16);
    } else if (a.kind === "boxes") {
      rect(g,"#734235",x-7,y-5,14,6);
      rect(g,"#f4be73",x-6,y-4,12,1);
      rect(g,"#523444",x-6,y-3,12,4);
      g.drawImage(Art.tiles.box,x-16,y-18);
      rect(g,"#ffdc8d",x-6,y+3,12,1);
      rect(g,"#a76a43",x-5,y+9,10,2);
      rect(g,"#f2c077",x-1,y+3,2,7);
    } else if (a.kind==="stools") {
      rect(g,ink,x-14,y-10,28,23);
      rect(g,"#a3573c",x-13,y-8,26,20);
      rect(g,"#f29c51",x-12,y+5,24,4);
      rect(g,ink,x-14,y-11,28,16);
      rect(g,"#f3ba67",x-13,y-10,26,14);
      frame(g,"#ffe69e",x-12,y-9,24,12);
      stamp(g,x-4,y-7,{"#":"#714036"},[".##.","####",".##.",".##."],2);
    } else {
      stamp(g,x-10,y-10,{"#":ink,p:"#da4774",l:"#ff99a8",m:"#ef6e95"},[
        "...####...","..#llml#..",".#lmllmm#.","#llmllmmm#","#mllmmplp#",
        "#llmmplpp#","#mmppmlpp#",".#ppmlpp#.","..#mppp#..","...####...",
      ],2);
      rect(g,"#db4576",x,y+10,13,2);
    }
  }
}

function drawVisitors(g,game) {
  if (game.mouse) {
    const {x,y}=view.pixels(drawPosition(game.mouse));
    shadow(g,x,y+5,16);
    g.save(); g.translate(x,y); g.scale(game.mouse.dir,1);
    if (artwork.tiles.mouse) g.drawImage(Art.tiles.mouse,-16,-16);
    else stamp(g,-12,-6,{"#":"#37263c",p:"#f3939c",g:"#8f8ca9",w:"#d6d4d7"},[
      "......##..","....##pg#.","...#wwgg#.","..#gggg#g#","p.#ggggggp",".p#######.",
    ],2);
    g.restore();
  }
  if (game.roomba) {
    const {x,y}=view.pixels(drawPosition(game.roomba));
    shadow(g,x,y+11,28);
    g.drawImage(Art.tiles.vacuum,x-16,y-16);
    if (!artwork.tiles.vacuum) {
      rect(g,"#6b6590",x-5,y-6,10,3);
      rect(g,"#6dfed0",x-2,y-5,4,1);
      rect(g,"#75efe7",x-6+Math.floor(game.time*10)%10,y+6,3,1);
    }
  }
  if (game.dog) {
    const d=game.dog,{x,y}=view.pixels(d);
    for(let i=0;i<5;i++) frame(g,"#5e4c5e",x+i*3,y+i*2,5,4,1);
    rect(g,ink,x+13,y+9,4,6);
    shadow(g,x,y+11,26);
    if (artwork.tiles.dog) g.drawImage(Art.tiles.dog,x-16,y-16);
    else stamp(g,x-14,y-12,{"#":ink,f:"#bb6841",l:"#eeac62",p:"#ff6967",w:"#ffe5a4"},[
      "..##########..",".#ffllllllff#.","#ffllllllllff#","#ffl#llll#lff#",
      "#ffl#lwwl#lff#",".##llw##wll##.","..#llwwwwll#..","...##wppw##...",
      "...#p####p#...","...#pppppp#...","...#fl##lf#...","...###..###...",
    ],2);
    if(d.bark) speech(g,x,y-23,"!");
  }
}

function celebrate(g,game,progress) {
  const [x,y,w,h]=view.bounds(game.room.rug);
  const rand=rng(31);
  for (let i=0;i<34;i++) {
    const cx=px(x-0.5+w*rand())+(rand()-0.5)*101*progress;
    const cy=py(y-0.5+h*rand())-(30+rand()*65)*progress+66*progress*progress;
    const color=["#f07689","#fffadb","#fee169","#8ff8d9","#9168c3"][i%5];
    if (i%5===0) shine(g,cx,cy,color,2);
    else rect(g,color,cx,cy,2,2+Math.round(2*Math.sin(progress*9+i)));
  }
}

function render(g,game,room,cursor) {
  g.imageSmoothingEnabled=false;
  g.drawImage(room,0,0);
  const [rx,ry,rw,rh]=view.bounds(game.room.rug);
  const t=game.time;
  if (!game.started && game.room === rooms[0]) {
    const path=[[4,3],[5,2.76],[6,2.85],[7,2.52],[8,2.6]];
    path.forEach(([col,row],i)=>{
      const {x,y}=view.pixels({x:col,y:row});
      g.save(); g.translate(x,y); g.rotate(view.portrait?Math.PI:Math.PI*0.5);
      paw(g,0,0,i===Math.floor(t*2)%8 ? "#fff4b8cd" : "#9956366b");
      g.restore();
    });
  }
  const twinkle=[[0,0],[1,0],[1,1],[0,1]];
  twinkle.forEach(([i,j],n)=>{
    const s=1+Math.round(Math.sin(t*3.4+n)*1.25+1);
    shine(g,LEFT+(rx+rw*i)*32+(i?4:-5),TOP+(ry+rh*j)*32+(j?2:-2),"#fff889",s);
  });
  drawObjects(g,game);
  drawVisitors(g,game);
  const pointer=game.laser || cursor;
  if (pointer && !game.won) {
    const {x,y}=view.pixels(pointer);
    const blocked=game.wall(pointer.x,pointer.y);
    if (game.laser && !game.cats.some(c=>c.chasing)) {
      g.save(); g.beginPath(); g.rect(LEFT,TOP,view.cols*TILE,view.rows*TILE); g.clip();
      for(let i=0;i<40;i++) {
        const a=i*Math.PI/20;
        rect(g,blocked?"#bc415eaa":"#b3475377",x+Math.cos(a)*TILE,y+Math.sin(a)*TILE,1.5,1.5);
      }
      g.restore();
    }
    if (!game.laser) {
      for(const d of [-1,1]) {
        rect(g,"#fffbea",x+5*d,y,2,1);
        rect(g,"#fffbea",x,y+5*d,1,2);
      }
    }
  }
  game.cats.map((c,i)=>({c,i,depth:view.toScreen(c).y})).sort((a,b)=>a.depth-b.depth)
    .forEach(({c,i})=>drawCat(g,game,c,i,pointer));
  if (pointer && !game.won) {
    const {x,y}=view.pixels(pointer);
    if(game.laser) {
      const glow = g.createRadialGradient(x,y,1,x,y,12);
      glow.addColorStop(0,"#ff1432ce"); glow.addColorStop(1,"#ff001100");
      rect(g,glow,x-12,y-12,24,24);
      g.drawImage(Art.tiles.dot,x-16,y-16);
      rect(g,"#fff8d8",x-1,y-1,2,2);
    }
    g.drawImage(game.laser?Art.tiles.on:Art.tiles.off,x-10,y-22);
  }
}
