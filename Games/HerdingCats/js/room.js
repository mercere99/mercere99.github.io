// Static room art is cached once per level. Coordinates in this file are art pixels.
const ink = "#40263b";
function flowerpot(g,x,y) {
  const colors = {d:"#343148",g:"#24635b",l:"#47a375",h:"#9dd46e",s:"#ed9769",p:"#bc5850",o:"#893d42",w:"#ffcf88"};
  stamp(g,x-8,y-17,colors,[
    ".......dd.......",
    "...dd.dhld..dd..",
    "..dhlddlld.dhgd.",
    "..dllldlgddllgd.",
    "...dglglgdllgd..",
    ".dd.ddglgdlgd...",
    "dhhld.glgdgd.dd.",
    ".dgllldglddhlgd.",
    "..ddgglgllllgd..",
    "....dddggddd....",
    "...dddddddddd...",
    "...dwwsssspodd..",
    "...dsspppppod...",
    "....dsppppod....",
    "....dsppppod....",
    "....dppooood....",
    ".....dddddd.....",
  ]);
}

function plant(g,x,y) {
  const greens = {d:"#303042",b:"#225155",g:"#288363",m:"#4fa762",l:"#99c963",h:"#c6df75"};
  const leaf = [
    ".........ddd..",
    ".......ddllld.",
    ".....ddlllmmd.",
    "....dllhlmmgd.",
    "...dllhlmmggd.",
    "..dmmllmgmgd..",
    "..dgmlmgmgd...",
    ".dggmmggdd....",
    ".dbgggdd......",
    ".dbbdd........",
    "ddd...........",
  ];
  for (const [dx,dy,dir] of [[-1,-36,-1],[1,-31,1],[-6,-26,-1],[5,-21,1],[-2,-18,-1]]) {
    const bx=x+dx, by=y+dy;
    rect(g,greens.d,bx-1,by,3,-dy-6);
    rect(g,greens.m,bx,by,1,-dy-7);
    g.save(); g.translate(bx,by); g.scale(dir,1);
    stamp(g,0,-10,greens,leaf);
    g.restore();
  }
  shadow(g,x,y-2,28);
  stamp(g,x-12,y-15,{d:ink,p:"#c3594f",l:"#ffab69",h:"#ffe498",m:"#ed8055",b:"#933e42"},[
    ".dddddddddddddddddddddd.",
    "dhllllllllllllllllllllpd",
    "dlmmllllllllllllllmmmmmd",
    "dlmpppppppppppppppppppbd",
    ".dddddddddddddddddddddd.",
    "..dlmppppppppppppppbbd..",
    "..dlmmlmlllllllllmmpbd..",
    "..dlmmmmmmmmmmpmpppbbd..",
    "...dlmmmmmmmmmmpppbbd...",
    "...dlmmpmmpppmppppbbd...",
    "...dlmmllmmlmlmlppbbd...",
    "...dmmmmmmmmmmppppbbd...",
    "....dmmppppppppppbbd....",
    "....dbbbbbbbbbbbbbbd....",
    ".....dddddddddddddd.....",
  ]);
}

function windowArt(g,x,y,seed) {
  const rand = rng(seed);
  rect(g,"#65375166",x-29,y,61,37);
  rect(g,ink,x-25,y,50,34);
  rect(g,"#cf7957",x-24,y+1,48,32);
  rect(g,"#ffd395",x-23,y+2,46,30);
  rect(g,ink,x-21,y+3,42,28);
  const sky = g.createLinearGradient(0,y,0,y+30);
  sky.addColorStop(0,"#313c83"); sky.addColorStop(1,"#9186de");
  rect(g,sky,x-20,y+4,40,26);
  for (let i=0;i<16;i++) rect(g,"#e7cfff",x+rand()*36-18,y+4+rand()*17);
  for (let i=-20;i<20;i+=5) {
    const z = 4+Math.round(rand()*7);
    rect(g,"#424682",x+i,y+30-z,5,z);
    rect(g,"#ffc485",x+i+1,y+32-z,1,2);
    rect(g,"#fdeb94",x+i+3,y+35-z,1,1);
  }
  shine(g,x-9,y+10,"#ffecaa",1);
  rect(g,"#8b4e4f",x-1,y+3,3,28);
  rect(g,"#ffcd8f",x-1,y+3,2,28);
  rect(g,"#8b4e4f",x-19,y+16,39,3);
  rect(g,"#ffd397",x-19,y+16,39,2);
  rect(g,ink,x-29,y+32,58,4);
  rect(g,"#ffdf9c",x-28,y+33,56,1);
  rect(g,"#d17a50",x-28,y+34,56,1);
  for (const dir of [-1,1]) {
    g.save(); g.translate(x,y); g.scale(dir,1);
    for (let j=0;j<31;j++) {
      const w = j<20 ? 17-Math.floor(j*0.5) : 7+Math.floor((j-20)*0.5);
      const l = 28-w;
      rect(g,ink,l-1,j,w+2,1);
      if (j && j!==30) {
        rect(g,"#315378",l,j,w,1);
        rect(g,"#4682a0",l,j,Math.round(w*0.76),1);
        rect(g,"#73bdc2",l+1,j,2,1);
        rect(g,"#579faa",l+Math.floor(w*0.65),j,2,1);
      }
    }
    rect(g,ink,19,18,11,4); rect(g,"#ffbc57",20,19,9,2); rect(g,"#fff5a1",20,19,4);
    g.restore();
  }
  rect(g,ink,x-32,y-1,64,3);
  rect(g,"#f0a968",x-31,y,62);
  for (const n of [-1,1]) {
    rect(g,ink,x+n*31-2,y-2,5,5);
    rect(g,"#ffc16f",x+n*31-1,y-1,3,3);
  }
}

function shelf(g,x,y,reverse) {
  rect(g,"#4e26375c",x-21,y+1,46,5);
  for (const dx of [-16,14]) {
    rect(g,ink,x+dx,y,4,8);
    rect(g,"#b46347",x+dx+1,y,2,7);
  }
  rect(g,ink,x-23,y,46,4);
  rect(g,"#ffd28a",x-22,y+1,44); rect(g,"#c3754d",x-22,y+2,44);
  flowerpot(g,x+14*reverse,y);
  const bindings = ["#df5f66","#f4b552","#549aa9","#6869a2","#df745a"];
  bindings.forEach((color,i) => {
    const h = [10,13,11,9,12][i], bx=x+reverse*(i*5-15)-3;
    rect(g,ink,bx,y-h,6,h);
    rect(g,color,bx+1,y-h+1,4,h-1);
    rect(g,"#ffde9d",bx+1,y-h+3,4);
    rect(g,"#66374866",bx+3,y-h+1,2,h-1);
  });
}

function backWall(g,theme) {
  const {width,cols} = view;
  // Keep the original gold plaster and cream molding visible behind the furniture.
  for (let i=0;i<cols;i++) {
    const tile=artwork.tiles.wall ? "wall" : i===0?"endB":i===cols-1?"endA":"wall";
    g.drawImage(Art.tiles[tile],LEFT+i*TILE,0,TILE,TOP);
  }
  rect(g,ink,0,0,width,2);
  rect(g,"#fff3bd",0,2,width,2);
  rect(g,"#82483055",0,4,width,2);
  const x = width/2;
  for (const dir of [-1,1]) {
    windowArt(g,x+dir*(view.portrait?62:137),8,theme+46+dir);
    if (!view.portrait) shelf(g,x+dir*74,32,dir);
  }
  rect(g,"#61304666",x-17,12,38,29);
  rect(g,ink,x-19,9,38,30);
  rect(g,"#ffd27c",x-18,10,36,28);
  rect(g,"#be6946",x-17,11,34,26);
  rect(g,"#ffeab2",x-16,12,32,24);
  rect(g,"#68749f",x-14,14,28,20);
  rect(g,"#8797c1",x-13,15,26,18);
  // Portrait of the designer's cat, sampled from the occupied box.
  g.drawImage(Art.tiles.occupied,7,7,18,13,x-12,16,25,18);
  for (const i of [-1,1]) {
    const cx=x+i*(view.portrait?27:38);
    rect(g,"#482a40",cx-1,4,2,12);
    rect(g,ink,cx-3,14,6,4);
    rect(g,ink,cx-6,17,12,3);
    rect(g,ink,cx-8,20,16,5);
    rect(g,"#ffb857",cx-2,15,4,4);
    rect(g,"#ffe98e",cx-5,18,10,3);
    rect(g,"#ffac50",cx-7,21,14,2);
    rect(g,"#fff3bd",cx-3,24,6,3);
    rect(g,"#fffcd4",cx-2,27,4,1);
    const glow = g.createRadialGradient(cx,25,1,cx,25,23);
    glow.addColorStop(0,"#ffed8d77"); glow.addColorStop(1,"#ffb45500");
    rect(g,glow,cx-23,4,46,46);
  }
}

function flooring(g) {
  const size=artwork.tiles.floor ? TILE : TILE*2;
  g.save(); g.beginPath(); g.rect(LEFT,TOP,view.cols*TILE,view.rows*TILE); g.clip();
  for (let y=TOP;y<view.height;y+=size) for (let x=LEFT;x<view.width;x+=size) {
    g.drawImage(Art.tiles.floor,x,y,size,size);
  }
  // A small shadow under the baseboards and two pools of lamplight.
  for (const [width,color] of [[11,"#683b3010"],[6,"#66304015"],[2,"#71363728"]]) {
    frame(g,color,LEFT,TOP,view.cols*TILE,view.rows*TILE,width);
  }
  for (const x of [view.width/2-38,view.width/2+38]) {
    const glow=g.createRadialGradient(x,TOP,2,x,TOP,69);
    glow.addColorStop(0,"#fff6b14a"); glow.addColorStop(1,"#fff2b000");
    rect(g,glow,x-69,TOP,138,69);
  }
  g.restore();
}

function platform(g,[x,y,w,h,level]) {
  const u=LEFT+x*TILE, v=TOP+y*TILE;
  const edge=level===1 ? "#a36143" : "#794257";
  for (let i=0;i<w;i++) for (let j=0;j<h;j++) {
    const a=u+i*TILE,b=v+j*TILE;
    rect(g,level===1?"#cf846699":"#ac6271bb",a,b,TILE,TILE);
    frame(g,"#84425455",a,b,TILE,TILE);
    for(let d=0;d<level;d++) stamp(g,a+3,b+7-d*4,{"#":"#fff1b1"},["..##..",".####.","##..##"]);
  }
  for (let i=0;i<level;i++) {
    const z = u+3*i;
    rect(g,ink,z,v,1,h*TILE);
    rect(g,edge,z+1,v,2,h*TILE);
  }
  rect(g,"#ffdc98",u+level*3,v,1,h*TILE);
  frame(g,edge,u,v,w*TILE,h*TILE);
}

function rug(g,[x,y,w,h]) {
  const a=LEFT+x*TILE, b=TOP+y*TILE, tw=w*TILE, th=h*TILE;
  if (artwork.tiles.rug) {
    g.drawImage(Art.tiles.rug,a,b,tw,th);
    return;
  }
  const rand = rng(678);
  rect(g,"#63354060",a+1,b+3,tw,th);
  for(let j=3; j<th-1; j+=4) {
    rect(g,"#9c734b",a-3,b+j+1,tw+6,2);
    rect(g,"#ffefa7",a-3,b+j,tw+6,2);
  }
  // Mirror the target corner supplied on the sheet to cover any size rug.
  for (const i of [-1,1]) for (const j of [-1,1]) {
    g.save(); g.translate(a+tw/2,b+th/2); g.scale(i,j);
    g.drawImage(Art.tiles.rug,-tw/2,-th/2,tw/2,th/2);
    g.restore();
  }
  rect(g,"#227e70df",a,b,tw,th);
  frame(g,"#224647",a,b,tw,th);
  frame(g,"#abf9bc",a+1,b+1,tw-2,th-2,2);
  rect(g,"#4fbc8b",a+5,b+5,tw-10,th-10);
  frame(g,"#ffefad",a+6,b+6,tw-12,th-12);
  for(let i=0;i<tw*th/36;i++) {
    rect(g,i%2 ? "#bafbaf58" : "#1e786d55",a+8+rand()*(tw-18),b+8+rand()*(th-17),2);
  }
  for(let j=1;j<h;j++) rect(g,"#29796945",a+7,b+j*TILE-1,tw-14);
  for(let i=1;i<w;i++) rect(g,"#29796945",a+i*TILE,b+7,1,th-14);
  for(const xx of [a+6,a+tw-7]) for(const yy of [b+6,b+th-7]) {
    rect(g,"#2c7762",xx-2,yy-2,5,5);
    shine(g,xx,yy,"#ffefb1");
  }
  const k=Math.min(w,h)===1?1:3;
  paw(g,a+tw/2,b+th/2+2,"#248070",k);
  paw(g,a+tw/2,b+th/2,"#fff2b9",k);
}

function roomEdges(g) {
  const {width,height,cols,rows}=view;
  const end=TOP+rows*TILE;
  // Turn the bottom ten pixels of the wall to face into the room.
  for (let i=0;i<cols;i++) {
    g.save(); g.translate(LEFT+i*TILE,height); g.scale(1,-1);
    g.drawImage(Art.tiles.wall,0,22,32,10,0,0,32,10);
    g.restore();
  }
  for (const dir of [-1,1]) {
    g.save(); g.translate(dir===1?0:width,0); g.scale(dir,1);
    g.drawImage(Art.tiles.corner,22,0,10,32,0,0,10,TOP);
    g.save(); g.translate(0,end); g.rotate(-Math.PI/2);
    for (let i=0;i<rows;i++) g.drawImage(Art.tiles.wall,0,22,32,10,i*TILE,0,32,10);
    g.restore();
    g.translate(0,height); g.scale(1,-1);
    g.drawImage(Art.tiles.corner,22,22,10,10,0,0,10,10);
    g.restore();
  }
  frame(g,ink,0,0,width,height);
}

function divider(g,[x,y,w,h],door=false) {
  const u=LEFT+x*TILE, v=TOP+y*TILE, a=w*TILE, b=h*TILE;
  rect(g,"#49253c45",u+3,v+3,a,b);
  for(let j=0;j<h;j++) for(let i=0;i<w;i++) {
    const l=u+i*TILE,r=v+j*TILE;
    if (door) {
      rect(g,ink,l,r,32,32);
      rect(g,"#478bc2",l+1,r+1,30,30);
      frame(g,"#73efff",l+2,r+2,28,23,2);
      rect(g,"#69353e88",l+1,r+25,30,6);
      stamp(g,l+10,r+5,{"#":ink,c:"#cafaff"},[
        ".####.","##cc##","#c##c#","######","#cccc#","#c##c#","#cccc#","######",
      ],2);
    } else {
      g.drawImage(Art.tiles.wall,l,r);
      if (artwork.tiles.wall) continue;
      // Join a mirrored pair of the original internal partition edges.
      for (const side of [l,l+26]) {
        g.drawImage(Art.tiles.partition,13,0,6,32,side,r,6,32);
      }
    }
  }
  if (!door) frame(g,"#332615",u,v,a,b,2);
}

function roomImage(game,index) {
  const g = surface(view.width,view.height);
  flooring(g);
  backWall(g,index);
  for (const r of game.room.platforms || []) platform(g,view.bounds(r));
  rug(g,view.bounds(game.room.rug));
  for (const w of game.room.walls || []) divider(g,view.bounds(w));
  for (const p of game.sun) {
    const {x,y}=view.pixels(p);
    for (let i=0; i<36; i++) rect(g,"#fffbae55",x-13+Math.floor((35-i)/3),y-21+i,27);
    rect(g,"#fffcae88",x-14,y-13,28,26);
    stamp(g,x-5,y-5,{s:"#fffbed",o:"#ffbf36"},[
      ".....s.....",".s.......s.","....ooo....","...ooooo...","..ooooooo..",
      "s.ooooooo.s","..ooooooo..","...ooooo...","....ooo....",".s.......s.",".....s.....",
    ]);
  }
  if (game.dog) {
    const {x,y}=view.toScreen(game.dog);
    for(let j=0;j<view.rows;j++) for(let i=0;i<view.cols;i++) {
      const cell=view.toWorld(i,j);
      if(Math.max(Math.abs(x-i),Math.abs(y-j))>2 || game.wall(cell.x,cell.y)) continue;
      const a=px(i)-16,b=py(j)-16;
      rect(g,"#e74e4834",a,b,32,32);
      for(let k=0;k<32;k+=8) {
        if (Math.abs(x-i)===2) rect(g,"#b64c4e",a+(i>x?30:0),b+k,2,5);
        if (Math.abs(y-j)===2) rect(g,"#b64c4e",a+k,b+(j>y?30:0),5,2);
      }
    }
  }
  for (const f of game.flaps) {
    const {x,y}=view.pixels(f);
    rect(g,"#775379",x-16,y-16,32,32);
    frame(g,ink,x-16,y-16,32,32,2);
    frame(g,"#dda6cb",x-14,y-14,28,28);
    g.save(); g.translate(x,y);
    if(view.portrait) g.rotate(Math.PI/2);
    g.scale(f.dir,1);
    stamp(g,-9,-9,{"#":"#ffe496"},[
      "....#....","....##...","....###..","########.","#########","########.","....###..","....##...","....#....",
    ],2);
    g.restore();
  }
  roomEdges(g);
  plant(g,25,TOP+8); plant(g,view.width-25,TOP+8);
  return g.canvas;
}
