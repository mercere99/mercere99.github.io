// One unit is one 32-pixel tile. Whole coordinates are tile centers, but
// moving creatures and the laser can be anywhere between them.
const COLS = 13, ROWS = 6, CAT_RADIUS = 0.28, SPACING = 0.68;
const inside = (x,y,pad=0) => x >= pad-0.5 && y >= pad-0.5 && x < COLS-0.5-pad && y < ROWS-0.5-pad;
const inRect = (x,y,[a,b,w,h],pad=0) => x >= a-0.5-pad && x < a+w-0.5+pad &&
  y >= b-0.5-pad && y < b+h-0.5+pad;
const dist = (a,b) => Math.hypot(a.x-b.x,a.y-b.y);
const at = (list,x,y,r=0.5) => list.find(p=>Math.abs(p.x-x)<=r && Math.abs(p.y-y)<=r);
const points = (positions=[]) => positions.map(([x,y])=>({x,y}));
const clamp = (n,min,max) => Math.max(min,Math.min(n,max));
const cell = n => Math.floor(n+0.5);

// Clip a sight line to the horizontal and vertical bounds of a wall.
// A corner blocks sight too, including the seam between two touching walls.
function intersects(a,b,[x,y,w,h]) {
  let near=0,far=1;
  for (const [start,end,left,size] of [[a.x,b.x,x-0.5,w],[a.y,b.y,y-0.5,h]]) {
    const d=end-start;
    if (!d) {
      if (start<left || start>left+size) return false;
    } else {
      const t1=(left-start)/d,t2=(left+size-start)/d;
      near=Math.max(near,Math.min(t1,t2));
      far=Math.min(far,Math.max(t1,t2));
      if (near>far) return false;
    }
  }
  return true;
}

// Only pushed props have a fixed destination. Cats steer on every tick.
function drawPosition(a) {
  if (a.box) return drawPosition(a.box);
  if (a.kind && a.moving) {
    const f=a.moving/a.duration;
    return {x:a.x+(a.fromX-a.x)*f,y:a.y+(a.fromY-a.y)*f,rise:0};
  }
  return {x:a.x,y:a.y,rise:a.jump ? Math.sin(Math.PI*a.jump/a.airTime)*a.lift : 0};
}

class Game {
  constructor(room,sound=()=>{},random=Math.random) {
    this.room=room;
    this.sound=sound;
    this.random=random;
    this.time=0;
    this.won=false;
    this.laser=null;
    this.cats=room.cats.map(([id,x,y,state])=>({
      radius:1,...cats[id],id,x,y,sleep:state==="sleep",dx:0,dy:1,
      active:false,chasing:false,idle:0,boxWatch:0,wait:0,flee:0,moving:false,
      mouseTime:0,mouseCooldown:0,safe:0,pouncing:0,snack:0,emoteTime:0,jump:0,
    }));
    this.things=["boxes","stools","yarn"].flatMap(kind=>points(room[kind]).map(p=>({...p,kind})));
    this.buttons=points(room.buttons);
    this.doors=points(room.doors);
    this.walls=room.walls || [];
    this.closedWalls=this.walls.concat(this.doors.map(d=>[d.x,d.y,1,1]));
    this.flaps=(room.flaps || []).map(([x,y,dir])=>({x,y,dir}));
    this.sun=points(room.sun);
    this.food=points(room.food);
    this.cucumbers=points(room.cucumbers);
    if (room.dog) this.dog={...points([room.dog])[0],bark:0};
    for (const key of ["mouse","roomba"]) {
      if (!room[key]) continue;
      const [left,right,y]=room[key];
      this[key]={left,right,y,x:left,dir:1,wait:0.3};
    }
  }

  floor(x,y) { return this.room.platforms?.find(r=>inRect(x,y,r))?.[4] || 0; }
  height(x,y) {
    const step=this.things.some(a=>a.kind==="stools" && a.x===cell(x) && a.y===cell(y));
    return this.floor(x,y)+Number(step);
  }
  get open() { return this.buttons.every(b=>b.on); }
  get barriers() { return this.open ? this.walls : this.closedWalls; }
  wall(x,y,pad=0) { return !inside(x,y,pad) || this.barriers.some(r=>inRect(x,y,r,pad)); }
  goal(x,y) { return inRect(x,y,this.room.rug); }
  home(c) { return this.goal(c.x,c.y); }
  get total() { return this.cats.filter(c=>this.home(c)).length; }
  visible(a,b) {
    return !!b && inside(b.x,b.y) && !this.barriers.some(r=>intersects(a,b,r));
  }
  pass(a,x,y,pad=0) {
    if (this.wall(x,y,pad) || (this.dog && dist(this.dog,{x,y})<0.45+pad)) return false;
    const gate=at(this.flaps,x,y) || at(this.flaps,a.x,a.y);
    if (gate && (x-a.x)*gate.dir<0) return false;
    return true;
  }
  notices(c,p) {
    return !!p && dist(c,p)<=c.radius+1e-8 && this.visible(c,p);
  }
  aim(p) {
    this.laser=p && inside(p.x,p.y) ? p : null;
    for (const c of this.cats) {
      if (!this.visible(c,this.laser)) {
        if (c.chasing) c.idle=0;
        c.chasing=false;
        c.boxWatch=0;
      } else if (this.notices(c,p) && !c.sleep && !c.flee && !c.mouseTime && !c.snack && !c.box) {
        this.follow(c);
      }
    }
  }
  emote(c,icon,time=0.55) {
    c.emote=icon;
    c.emoteTime=time;
  }
  hop(c,lift=0.46,time=0.32) {
    c.jump=c.airTime=time;
    c.lift=lift;
  }
  follow(c) {
    if (c.chasing) return;
    this.emote(c,"!");
    if (!c.active && !this.started) this.sound("meow");
    if (c.riding) this.hop(c);
    c.riding=false;
    c.stroll=null;
    this.started=true;
    c.active=c.chasing=true;
    c.wait=c.idle=0;
  }
  press(x,y) {
    const b=at(this.buttons,x,y,0.43);
    if (b && !b.on) {
      b.on=true;
      this.sound("button");
    }
  }
  push(item,dx,dy,cat) {
    if (item.moving || (!dx && !dy)) return false;
    const rider=this.cats.find(c=>c.box===item);
    if (item.kind==="stools" && this.cats.some(c=>c!==cat && cell(c.x)===item.x && cell(c.y)===item.y)) return false;
    let {x,y}=item;
    for (let n=0;n<(item.kind==="yarn"?3:1);n++) {
      const nx=x+dx,ny=y+dy;
      // Check the entire path, including cats between the two tile centers.
      const crowded=this.cats.some(c=>{
        if (c===rider || c===cat) return false;
        const f=clamp(((c.x-x)*dx+(c.y-y)*dy)/(dx*dx+dy*dy),0,1);
        return Math.hypot(c.x-x-dx*f,c.y-y-dy*f)<0.65;
      });
      if (!this.pass({x,y},nx,ny) || !this.visible({x,y},{x:nx,y:ny}) ||
          at(this.things,nx,ny) || this.floor(nx,ny)>this.floor(x,y) || crowded) break;
      x=nx; y=ny;
      if (at(this.buttons,x,y)) break;
    }
    if (x===item.x && y===item.y) return false;
    item.fromX=item.x; item.fromY=item.y;
    item.x=x; item.y=y;
    item.duration=item.moving=0.78/cat.speed;
    this.sound(item.kind==="boxes"?"box":"bump");
    return true;
  }
  settle(c,box) {
    c.box=box;
    c.x=box.x; c.y=box.y;
    c.chasing=c.moving=false;
    c.boxWatch=c.idle=0;
    this.hop(c,0.28);
    this.emote(c,"heart",1.1);
    this.sound("purr");
  }

  // Short motion segments retain continuous steering and let a cat slide
  // alongside walls. Only impacts with movable objects choose a grid direction.
  move(c,target,dt,mode="chase") {
    const d=dist(c,target);
    if (d<1e-7) return false;
    const deliberate=mode==="chase";
    const ux=(target.x-c.x)/d,uy=(target.y-c.y)/d;
    const speed=mode==="wander"?1.6:c.speed;
    const travel=Math.min(d,speed*dt);
    let dx=ux*travel,dy=uy*travel;
    const here=this.height(c.x,c.y);
    const allowed=(x,y)=>this.pass(c,x,y,CAT_RADIUS) && this.floor(x,y)<=here+1 &&
      (deliberate || this.floor(x,y)>=this.floor(c.x,c.y));
    if (!allowed(c.x+dx,c.y+dy)) {
      if (dx && allowed(c.x+dx,c.y)) dy=0;
      else if (dy && allowed(c.x,c.y+dy)) dx=0;
      else return false;
    }

    // Wake on contact, then skirt or bound past a friend. A stationary
    // group fans out around the light instead of stacking on one point.
    for (const other of this.cats) {
      if (other===c || other.box) continue;
      const sep=dist(c,other) || 0.001;
      const nx=(other.x-c.x)/sep,ny=(other.y-c.y)/sep;
      const approach=dx*nx+dy*ny;
      if (sep-approach>=SPACING || approach<=0) continue;
      if (other.sleep) {
        other.sleep=false;
        other.active=true;
        this.emote(other,"!",0.85);
        this.sound("meow");
        c.wait=0.12;
        return false;
      }
      const side=dy*nx-dx*ny;
      const beyond=d>sep+0.4;
      const tangent=(beyond && Math.abs(side)<travel*0.56)
        ? (side<0?-1:1)*travel*0.72 : side;
      const advance=Math.max(0,sep-SPACING);
      dx=nx*advance-ny*tangent;
      dy=ny*advance+nx*tangent;
      if (beyond && !c.jump && !other.moving) this.hop(c,0.55);
    }
    const x=c.x+dx,y=c.y+dy;
    if (!allowed(x,y) || Math.hypot(dx,dy)<1e-6 ||
        this.cats.some(o=>o!==c && !o.box && dist({x,y},o)<Math.min(SPACING-0.001,dist(c,o)))) return false;

    for (const item of this.things) {
      const step=item.kind==="stools";
      if (step && cell(c.x)===item.x && cell(c.y)===item.y) continue;
      if (item.moving) {
        const pos=drawPosition(item);
        if (dist(pos,{x,y})<Math.min(0.62,dist(pos,c))) return false;
      }
      const range=dist(c,item);
      const next=dist({x,y},item);
      if (next>=0.67 || next>=range) continue;
      const occupant=this.cats.find(o=>o.box===item);
      if (item.moving) return false;
      const ix=item.x-c.x,iy=item.y-c.y;
      const direct=(ix*ux+iy*uy)>range*0.52;
      if (deliberate && direct) {
        const sx=Math.abs(ux)>=Math.abs(uy)*0.72?Math.sign(ux):0;
        const sy=Math.abs(uy)>=Math.abs(ux)*0.72?Math.sign(uy):0;
        if (this.push(item,sx,sy,c)) continue;
      }
      if (step && this.floor(item.x,item.y)+1<=here+1) continue;
      if (item.kind==="boxes" && !occupant && (mode==="settle" || (deliberate && direct))) {
        if (this.cats.some(o=>o!==c && dist(o,item)<0.65)) return false;
        this.settle(c,item);
        return true;
      }
      return false;
    }
    if (here!==this.height(x,y)) this.hop(c,0.59);
    if (!c.jump && this.roomba && dist(c,this.roomba)>0.55 && dist({x,y},this.roomba)<=0.55) this.hop(c);
    c.x=x; c.y=y;
    c.dx=ux; c.dy=uy;
    c.moving=true;
    c.riding=false;
    this.press(x,y);
    return true;
  }

  patrol(key,dt) {
    const a=this[key];
    if (!a || (a.wait-=dt)>0) return;
    const vacuum=key==="roomba";
    const speed=vacuum?1.6:5.4;
    const ahead=a.x+a.dir*(speed*dt+0.42);
    if (a.x+a.dir*speed*dt<a.left || a.x+a.dir*speed*dt>a.right ||
        this.wall(ahead,a.y) || at(this.things,ahead,a.y)) a.dir*=-1;
    a.x=clamp(a.x+a.dir*speed*dt,a.left,a.right);
    if (!vacuum) return;
    const rider=this.cats.find(c=>c.riding);
    const c=rider || this.cats.find(c=>!c.sleep && !c.chasing && !c.box && !c.mouseTime && dist(c,a)<0.52);
    if (!c) return;
    if (this.cats.some(o=>o!==c && dist(a,o)<SPACING)) {
      c.riding=false;
      return;
    }
    if (!rider) {
      this.emote(c,"heart");
      this.hop(c,0.3);
    }
    c.riding=true;
    c.dx=a.dir; c.dy=0;
    c.x=a.x; c.y=a.y;
    c.idle=0;
  }

  distract(c,dt) {
    const dog=this.dog;
    const pickle=this.cucumbers.find(p=>dist(c,p)<=1 && this.visible(c,p));
    const spotted=dog && Math.max(Math.abs(c.x-dog.x),Math.abs(c.y-dog.y))<2.5 && this.visible(c,dog);
    if (!c.safe && (spotted || pickle)) {
      if (pickle) this.cucumbers.splice(this.cucumbers.indexOf(pickle),1);
      else dog.bark=0.65;
      this.sound(pickle?"meow":"bark");
      c.chasing=false;
      c.flee=(c.fear || 2)/c.speed;
      c.safe=1.45;
      c.back={x:c.x-4*c.dx,y:c.y-4*c.dy};
      this.hop(c,0.6);
      this.emote(c,"!",0.85);
    }
    if (c.flee) {
      this.move(c,c.back,dt,"scared");
      c.flee=Math.max(0,c.flee-dt);
      return true;
    }
    if (this.mouse && !c.mouseCooldown && dist(c,this.mouse)<=2 && this.visible(c,this.mouse)) {
      c.chasing=false;
      c.mouseTime=1.35;
      c.mouseCooldown=6;
      this.emote(c,"mouse",0.9);
    }
    if (c.mouseTime) {
      this.move(c,this.mouse,dt,"mouse");
      return true;
    }
    if (c.snack) return true;
    const bowl=this.food.find(p=>!p.empty && dist(c,p)<=1.1 && this.visible(c,p));
    if (bowl) {
      if (dist(c,bowl)<0.25) {
        c.snack=2;
        c.chasing=false;
        bowl.empty=true;
        this.emote(c,"heart");
        this.sound("purr");
        return true;
      }
      if (this.move(c,bowl,dt,"food")) return true;
    }
    return false;
  }

  decide(c,dt) {
    c.moving=false;
    if (c.sleep) return;
    const p=this.laser;
    const near=this.notices(c,p);
    // A passenger can pass into range of an already stationary dot.
    if (c.riding && !near) return;
    if (c.box) {
      const delay=c.boxDelay || 1.65;
      c.boxWatch=near?Math.min(delay,c.boxWatch+dt):0;
      if (c.box.moving || c.boxWatch<delay || dist(c,p)<0.22) return;
      c.box=null;
      c.boxWatch=0;
      this.hop(c);
      this.follow(c);
    }
    if (c.active && this.distract(c,dt)) return;
    if (near) this.follow(c);
    if (c.chasing && !this.visible(c,p)) c.chasing=false;
    if (c.chasing) {
      if (c.wait || c.pouncing>0.54*c.pounce) return;
      if (dist(c,p)<1e-6) {
        if (!c.pouncing) {
          c.pouncing=c.pounce;
          this.emote(c,c.reaction || "?",c.pounce);
        }
      } else {
        c.pouncing=0;
        this.move(c,p,dt);
      }
      return;
    }
    if (!c.active || c.wait) return;
    c.idle+=dt;
    const patience=at(this.sun,c.x,c.y)?30:c.patience;
    if (c.idle<patience) return;
    const boxes=this.things.filter(t=>t.kind==="boxes" && !t.moving &&
      !this.cats.some(o=>o.box===t) && dist(c,t)<=2 && this.visible(c,t));
    // Within a paw's length of a tie, prefer the box already on the rug.
    const rank=a=>dist(c,a)-(this.goal(a.x,a.y)?0.18:0);
    const box=boxes.sort((a,b)=>rank(a)-rank(b))[0];
    if (box && this.move(c,box,dt,"settle")) return;
    if (!c.stroll) {
      const angle=this.random()*2*Math.PI;
      c.stroll={x:c.x+1.15*Math.cos(angle),y:c.y+1.15*Math.sin(angle)};
    }
    if (dist(c,c.stroll)<0.04 || !this.move(c,c.stroll,dt,"wander")) {
      c.stroll=null;
      c.idle=Math.max(0,c.patience-1.55);
    } else this.wandered=true;
  }

  tick(dt) {
    // Bound the maximum travel per collision check, even on slow frames.
    while (dt>1e-9 && !this.won) {
      const slice=Math.min(dt,1/60);
      this.advance(slice);
      dt-=slice;
    }
  }
  advance(dt) {
    this.time+=dt;
    if (this.dog) this.dog.bark=Math.max(0,this.dog.bark-dt);
    for (const item of this.things) {
      if (!item.moving) continue;
      item.moving=Math.max(0,item.moving-dt);
      if (!item.moving) this.press(item.x,item.y);
      const rider=this.cats.find(c=>c.box===item);
      if (rider) {
        const pos=drawPosition(item);
        rider.x=pos.x; rider.y=pos.y;
      }
    }
    this.patrol("mouse",dt);
    this.patrol("roomba",dt);
    for (const c of this.cats) {
      for (const key of ["wait","safe","pouncing","emoteTime","mouseCooldown","mouseTime","snack","jump"]) {
        if (c[key]) c[key]=Math.max(0,c[key]-dt);
      }
      this.decide(c,dt);
      const home=this.home(c);
      if (home && !c.onRug) {
        this.emote(c,"heart");
        this.sound("home");
      }
      c.onRug=home;
    }
    if (this.total===this.cats.length) {
      this.won=true;
      this.sound("victory");
    }
  }
}
