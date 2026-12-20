// Artwork is drawn in whole art pixels. The browser only scales the finished frame.
const TILE = 32, LEFT = 10, TOP = 50;
const px = x => LEFT + Math.round((x+0.5)*TILE*2)/2;
const py = y => TOP + Math.round((y+0.5)*TILE*2)/2;

// In portrait the floor turns clockwise, but the wall, sprites and UI stay
// upright. The simulation always uses the original 13 by 6 room coordinates.
const view = {
  portrait: false,
  get cols() { return this.portrait ? ROWS : COLS; },
  get rows() { return this.portrait ? COLS : ROWS; },
  get width() { return LEFT*2 + this.cols*TILE; },
  get height() { return TOP + this.rows*TILE + 10; },
  toScreen({x,y}) { return this.portrait ? {x:ROWS-1-y,y:x} : {x,y}; },
  toWorld(x,y) { return this.portrait ? {x:y,y:ROWS-1-x} : {x,y}; },
  pixels(point) {
    const {x,y}=this.toScreen(point);
    return {x:px(x),y:py(y)};
  },
  bounds(rect) {
    if (!this.portrait) return rect;
    const [x,y,w,h,...extra]=rect;
    return [ROWS-y-h,x,h,w,...extra];
  },
};

function surface(w,h) {
  const canvas = document.createElement("canvas");
  canvas.width = w; canvas.height = h;
  const g = canvas.getContext("2d");
  g.imageSmoothingEnabled = false;
  return g;
}
function rect(g,color,x,y,w=1,h=1) {
  g.fillStyle = color;
  g.fillRect(Math.round(x),Math.round(y),w,h);
}
function frame(g,color,x,y,w,h,t=1) {
  rect(g,color,x,y,w,t); rect(g,color,x,y+h-t,w,t);
  rect(g,color,x,y,t,h); rect(g,color,x+w-t,y,t,h);
}
function stamp(g,x,y,palette,rows,k=1) {
  rows.forEach((row,j) => {
    for (let i=0; i<row.length; i++) {
      const color = palette[row[i]];
      if (color) rect(g,color,x+i*k,y+j*k,k,k);
    }
  });
}
function shadow(g,x,y,w=20) {
  rect(g,"#53304744",x-w/2+2,y-1,w-4,5);
  rect(g,"#53304744",x-w/2,y,w,3);
}
function shine(g,x,y,color="#fff6c1",s=2) {
  rect(g,color,x-s,y,2*s+1,1);
  rect(g,color,x,y-s,1,2*s+1);
  rect(g,"#fffcee",x,y);
}
function paw(g,x,y,color,k=1) {
  stamp(g,x-6*k,y-5*k,{p:color},[
    "...pp..pp...", "...pp..pp...", "...pp..pp...", ".pp......pp.",
    ".pp..pp..pp.", "....pppp....", "...pppppp...", "..pppppppp..",
    "..pppppppp..", "...pp..pp...",
  ],k);
}
function rng(seed) {
  return () => { seed = (Math.imul(1664525,seed)+1013904223) >>> 0; return seed/4294967296; };
}

const Art = {
  // See assets/custom.js to replace the procedural artwork.
  // Frames face right, use a transparent square canvas, and are mirrored to go left.
  tiles: {}, skins: {}, frames: {},
  async image(url) {
    const img = new Image();
    img.src = url;
    try { await img.decode(); } catch { throw new Error("Could not load "+url); }
    return img;
  },
  async load() {
    const [cat,sheet] = await Promise.all([
      this.image(artwork.cat), this.image(artwork.sheet),
    ]);
    const keys = ["floor","wall","endA","endB","corner","partition","box","occupied","dot","on","off","vacuum","rug"];
    keys.forEach((key,n) => {
      const g = surface(32,32);
      g.drawImage(sheet,n%4*32,Math.floor(n/4)*32,32,32,0,0,32,32);
      this.tiles[key] = g.canvas;
    });
    for (const [key,url] of Object.entries(artwork.tiles)) {
      const g = surface(32,32);
      g.drawImage(await this.image(url),0,0,32,32);
      this.tiles[key]=g.canvas;
    }
    for (const [id,c] of Object.entries(cats)) {
      this.skins[id] = {
        cat: this.coat(cat,c,38),
        box: this.coat(this.tiles.occupied,c,32),
      };
      this.frames[id] = {};
      for (const [state,frames] of Object.entries(artwork.cats[id] || {})) {
        this.frames[id][state] = await Promise.all([].concat(frames).map(url => this.image(url)));
      }
    }
  },
  coat(img,c,size) {
    const g = surface(size,size);
    g.drawImage(img,0,0,size,size);
    if (!c.coat) return g.canvas;
    const palette = {
      facddc: c.coat[0], e6acc0: c.coat[1], d4c8b2: c.coat[2], dedede: c.coat[3],
      bfb193: c.coat[1], ccc0a8: c.coat[2], b000b3: c.eyes, "5900b3": c.eyes,
    };
    try {
      const pixels = g.getImageData(0,0,size,size);
      const d = pixels.data;
      for (let i=0;i<d.length;i+=4) {
        const key = (d[i]*65536 + d[i+1]*256 + d[i+2]).toString(16).padStart(6,"0");
        const value = palette[key];
        if (!value) continue;
        const rgb = parseInt(value.slice(1),16);
        d[i] = rgb>>16; d[i+1] = rgb>>8 & 255; d[i+2] = rgb & 255;
      }
      g.putImageData(pixels,0,0);
    } catch {
      // Some browsers disallow pixel reads when opening index.html from disk.
      g.clearRect(0,0,size,size);
      g.filter = {Pepper:"brightness(40%)", Marmalade:"sepia(1) saturate(4)", Pip:"hue-rotate(250deg)",
        Biscuit:"sepia(0.75)", Socks:"grayscale(1) brightness(0.65)", Maple:"saturate(3) hue-rotate(30deg)"}[c.name] || "none";
      g.drawImage(img,0,0,size,size);
    }
    return g.canvas;
  },
};

function drawSky(canvas) {
  const w = canvas.width = Math.ceil(innerWidth/3);
  const h = canvas.height = Math.ceil(innerHeight/3);
  const g = canvas.getContext("2d");
  const rand = rng(87);
  const sky = g.createLinearGradient(0,0,0,h);
  sky.addColorStop(0,"#181636"); sky.addColorStop(0.52,"#42376e");
  sky.addColorStop(0.86,"#865782"); sky.addColorStop(1,"#e79088");
  rect(g,sky,0,0,w,h);
  for (let i=0; i<w*h/650; i++) {
    const x = Math.floor(rand()*w), y = Math.floor(rand()*h*0.84);
    if (rand()<0.11) shine(g,x,y,rand()<0.55 ? "#e7b57e" : "#9281b9",1);
    else rect(g,rand()<0.6 ? "#ada1d577" : "#eee2ffae",x,y);
  }
  // Bands of violet clouds and three layers of rooftops.
  for (let i=0;i<w/14;i++) {
    const x = Math.floor(rand()*w), y = Math.floor((0.28+rand()*0.54)*h);
    const c = rand()<0.5 ? "#b999d414" : "#ed99c510";
    for (let j=0; j<4; j++) rect(g,c,x-5*j,y+j*2,11+j*11,2);
  }
  for (let layer=0;layer<3;layer++) {
    const c = ["#513865","#332951","#201c3b"][layer];
    let x = -3;
    while (x<w) {
      const bw = 11 + Math.floor(rand()*19);
      const y = Math.round(h*(0.72+layer*0.092)-rand()*h*0.19);
      rect(g,c,x,y,bw,h-y);
      rect(g,c,x+3,y-3,bw-7,3);
      if (rand()<0.36) {
        rect(g,c,x+6,y-13,1,11);
        rect(g,c,x+3,y-11,7);
        rect(g,c,x+4,y-8,5);
      }
      for (let wy=y+3;wy<h;wy+=6) for (let wx=x+3;wx<x+bw-3;wx+=5) {
        rect(g,rand()<0.2 ? ["#c58188","#f5ab83","#b86c78"][layer] : "#150e302e",wx,wy,2,3);
      }
      x += bw+Math.floor(rand()*2);
    }
  }
}
