// Run with "node tests/game.cjs". No browser, packages or network required.
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const source = ["levels","game"].map(f=>fs.readFileSync(path.join(__dirname,"../js/"+f+".js"),"utf8"));
const {Game,rooms,dist,drawPosition} = vm.runInNewContext(source.join("\n")+"\n;({Game,rooms,dist,drawPosition})");

function player(level) {
  const sounds = [];
  const game = new Game(typeof level==="number" ? rooms[level-1] : level, s=>sounds.push(s),()=>0.51);
  const cats=game.cats;
  function tick() {
    game.tick(1/60);
    const cells=new Set();
    for(const c of cats) {
      assert(!game.wall(c.x,c.y), "cat inside wall");
      const key=c.x+","+c.y;
      assert(!cells.has(key), "two cats in "+key);
      cells.add(key);
      if (c.box) assert(dist(drawPosition(c.box),c)<1e-6, "missing passenger");
    }
  }
  function wait(seconds) { for(let i=0; i<seconds*60; i++) tick(); }
  function light(x,y) { game.aim({x,y}); }
  function off() { game.aim(null); }
  function wake(i,j) {
    const a=cats[i], b=cats[j];
    for(let n=0;b.sleep && n<360;n++) {
      if(!a.chasing && !a.moving) light(a.x,a.y);
      light(b.x,b.y);
      tick();
    }
    off();
    assert(!b.sleep,"didn't wake up");
  }
  function lead(i,...route) {
    const c=cats[i];
    for(const [x,y] of route) {
      // A group can arrive shoulder to shoulder, leaving a friend on the dot.
      const arrived=()=>dist(c,{x,y})<0.045 || (dist(c,{x,y})<0.76 && cats.some(o=>o!==c && !o.box && dist(o,{x,y})<0.1));
      // Recruit from the cat's square. Move the dot back close if distracted.
      for(let step=0;step<720 && !game.won;step++) {
        if (arrived()) break;
        if (!c.chasing && !c.moving && !c.sleep && !c.box) light(c.x,c.y);
        light(x,y);
        tick();
      }
      if(!game.won && !arrived()) throw new Error(
        c.name+" could not reach "+x+","+y+"; "+cats.map(c=>c.name+" at "+c.x.toFixed(2)+","+c.y.toFixed(2)+(c.box?" boxed":"")+(c.sleep?" asleep":"")).join(" / "));
    }
    off();
  }
  function gather(i,...path) {
    const c=cats[i];
    light(c.x,c.y);
    for (const [x,y,t] of path) {
      light(x,y);
      wait(t);
    }
    off();
  }
  return {game,cats,sounds,lead,light,off,wait,wake,gather};
}

// Every route uses only laser input and the normal game clock.
const solutions = [
  ({lead})=>lead(0,[11,3]),
  ({lead})=>{lead(0,[11,2]);lead(1,[10,3]);},
  ({lead,wait,cats})=>{lead(0,[9,2]);wait(5.5);assert(cats[0].box);lead(1,[10,3]);},
  ({lead})=>lead(0,[4,4],[8,4],[10,1]),
  ({lead,wait})=>{lead(0,[9,4]);wait(5.6);lead(1,[4,3.5],[10,3.5]);},
  ({lead,wait})=>{lead(0,[9,2]);wait(5.6);lead(2,[5,0],[5,3],[8,3],[9,3]);lead(1,[8,5],[9,2]);},
  ({lead})=>lead(0,[10,3]),
  ({lead})=>{lead(1,[8,4],[11,4],[11,0]);lead(0,[4,3.5],[10.5,3.5],[11,0.3]);},
  ({lead})=>lead(0,[2,4],[10,4],[10,2]),
  ({lead,wait})=>{lead(0,[3,1],[10,1],[10,4]);wait(5.6);lead(1,[11,1],[11,4]);},
  ({lead})=>{lead(0,[11,2]);lead(1,[10,3]);},
  ({lead,wake})=>{wake(0,1);lead(0,[5,4],[5,3],[11,3]);lead(1,[5,2],[10,2]);lead(2,[5,2.5],[10.5,2.5]);},
  ({lead,wait})=>{lead(0,[9,1]);wait(5.6);lead(1,[5,1],[9,1],[10,2]);},
  ({lead,wait})=>{lead(0,[4,2]);wait(4.55);lead(1,[10,3]);},
  ({lead,wake})=>{lead(0,[6,5],[5,2]);wake(0,1);lead(0,[10,2]);lead(1,[6,2],[10,2],[11,1]);lead(2,[6,2],[11,2]);},
  ({lead})=>lead(0,[4,2],[10,2]),
  ({lead})=>{lead(0,[9,3],[11,1]);lead(1,[6,3],[9,3],[10,2]);lead(2,[6,3],[9,3],[10.5,1.4]);},
  ({lead})=>lead(0,[2,4],[10,4],[10,3]),
  ({lead})=>{lead(2,[5,4],[10,4]);lead(1,[10,3]);lead(0,[11,3]);},
  ({lead,gather})=>{lead(0,[3,2],[10,2]);gather(2,[2,4,0.6],[5,4,0.7],[5,2,1],[11.5,2,2.6],[11.5,2.6,1]);},
  ({lead,gather})=>{lead(3,[12,2]);lead(2,[11,1]);gather(0,[11.4,1.6,2]);gather(1,[4,0.4,1],[11,1.3,2]);},
  ({lead,wait})=>{lead(4,[11,2]);wait(9.5);lead(0,[7,4],[9,4]);wait(5.6);lead(1,[10,3.8]);lead(2,[10,4]);lead(3,[11,3.5]);},
  ({lead,wait,wake,gather})=>{
    lead(0,[5,0],[4,3]);wake(0,1);lead(0,[4,5],[5,3],[9,3]);wait(5.6);
    lead(1,[6,2],[9,2]);wait(8.5);
    lead(3,[12,2]);lead(4,[12,3]);lead(2,[5,2],[8.5,2],[11,0.7]);gather(2,[11,1.95,0.75]);lead(5,[6,3],[8.5,3],[11,4.3],[11,3.1]);
  },
  ({lead,wait})=>{
    lead(0,[9,3]);wait(5.6);
    lead(2,[6,3],[8,3],[8,2],[9,2]);wait(8.6);
    lead(4,[11,1]);lead(5,[12,3]);lead(3,[6,3],[8,3],[9,1],[12,1]);
    lead(1,[1,3],[8,3],[9,1],[11,1]);lead(6,[6,3],[8,3],[9,4],[11.5,3.3]);
  },
];
assert.equal(solutions.length,rooms.length);
for (const [i,solution] of solutions.entries()) {
  const p=player(i+1);
  try {
    assert.equal(p.cats[0].id,"mochi","Mochi leads every cast");
    assert.equal(new Set(p.cats.map(c=>c.id)).size,p.cats.length);
    if(i>=18) assert.equal(p.cats.length,[3,4,4,5,6,7][i-18]);
    solution(p);
    assert(p.game.won,p.cats.map(c=>c.name+" "+c.x.toFixed(2)+","+c.y.toFixed(2)).join(" / "));
    console.log("OK",i+1,p.game.room.name);
  } catch (error) {
    console.error("FAIL",i+1,p.game.room.name,error.message);
    process.exitCode=1;
  }
}

// Rule checks in addition to the playthroughs.
{
  const {game,cats,light,off,wait}=player(1);
  const c=cats[0];
  light(2.81,3.61);
  assert(!c.chasing,"diagonal outside the unit circle");
  light(2.8,3.6);
  assert(c.chasing);
  light(5.73,3.81);wait(0.1);
  assert(Math.abs((c.y-3)/(c.x-2)-0.81/3.73)<1e-6,"aim along the actual vector");
  const halfway={x:c.x,y:c.y};
  assert(halfway.x>2.3 && halfway.x<2.5);
  light(2.15,1.67);wait(1/60);
  assert(c.x<halfway.x && c.y<halfway.y,"can turn immediately in mid-cell");
  off();
  const stop={x:c.x,y:c.y};
  wait(1);assert.equal(dist(c,stop),0,"releasing must not pull a cat to a tile center");
  light(c.x,c.y);light(3.245,1.768);wait(1.5);
  assert(dist(game.laser,c)<1e-6 && c.pouncing,"catch the dot at a fractional position");
  assert(!game.goal(9.499,2) && game.goal(9.501,2),"crossing the rug edge counts");
}
{
  const {cats,light}=player(2);
  light(3.201,3.4);assert(!cats[1].chasing);
  light(3.2,3.4);assert(cats[1].chasing,"Pepper sees precisely two cells away");
  assert(!cats[0].chasing);
  const blocked=player({cats:[["pepper",3.1,2.2]],rug:[9,1,2,2],walls:[[4,2,1,1]]});
  blocked.light(4.87,2.43);
  assert(!blocked.cats[0].chasing,"extra range cannot see through walls");
}
{
  const {cats,game,light,off,wait} = player(1);
  const c=cats[0];
  light(4,3);wait(1);
  assert(!c.chasing,"two tiles is too far away");
  light(3,2);
  assert(!c.chasing,"a diagonal neighbor is outside a circular radius");
  light(2.6,2.2);
  assert(c.chasing,"a cat notices the dot right at its radius");
  light(2,3);wait(0.2);
  assert(c.pouncing && c.emote==="?","Mochi pounces and looks confused");
  off();wait(4.7);
  assert(!c.moving && !game.wandered);
  wait(0.6);assert(game.wandered);
}
{
  const {cats,game,light,wait}=player({cats:[["pepper",1,1],["mochi",1,3]],rug:[10,1,2,2]});
  light(1,2);light(11,2);
  assert(cats.every(c=>c.chasing),"one laser should recruit both cats");
  wait(4);assert(game.won);
}
{
  const {game,lead,wait}=player(2);
  lead(0,[10,3]);
  assert.equal(game.total,1);
  wait(6);
  assert(!game.won && game.wandered && !game.total,"the first cat must not be locked in");
}
{
  const {game,cats,light,wait}=player(4);
  light(2,1);light(10,1);wait(1);
  assert(!cats[0].chasing && !game.visible(cats[0],{x:10,y:1}));
}
{
  const {cats,wake,light,wait}=player(11);
  light(6,2);wait(8);
  assert(cats[1].sleep && !cats[1].active);
  wake(0,1);
  assert(!cats[1].sleep);
}
{
  const {cats,lead,wait,light,off}=player({rug:[10,0,2,2],
    cats:[["mochi",4,3],["pepper",1,3]],boxes:[[5,3]]});
  light(4,3);wait(0.1);off();wait(5.6);
  assert(cats[0].box);
  lead(1,[5,3]);wait(0.2);
  assert(cats[0].box && cats[0].x===6 && !cats[1].box);
  lead(1,[3,3]);
  light(7,3);wait(1);assert(cats[0].box);
  wait(1.2);assert(!cats[0].box && Math.abs(cats[0].x-7)<0.04);
}
{
  const {cats,lead,wait,light}=player(18);
  lead(0,[5,2]); light(5,2); light(0,2);wait(3);
  assert(cats[0].x>=3.5 && cats[0].x<3.6,"the pit is inescapable without bringing the wooden step");
  light(5,2);light(11,2);wait(3);
  assert(cats[0].x>8.4 && cats[0].x<8.5,"a cat cannot climb two steps in one jump");
}
{
  const {cats,lead,light,wait}=player({rug:[11,0,2,2],cats:[["mochi",1,3],["pip",4,5]],stools:[[3,3]],walls:[[4,3,1,1]]});
  lead(0,[3,3]); light(4,5);light(3,3);wait(2);
  assert(Math.abs(cats[0].x-3)<0.04,"a step in use must stay put");
  assert.notEqual(cats[1].y,3);
}
{
  const {cats,light,wait}=player(7);
  light(1,3);light(7,2);wait(1);
  assert(cats[0].mouseCooldown,"mouse should distract a nearby cat");
}
{
  const {cats,light,wait,sounds}=player(9);
  light(1,2);light(7,2);wait(1.8);
  assert(sounds.includes("bark") && cats[0].x<4);
}
{
  const {game,lead,wait,cats}=player(14);
  lead(0,[4,2]);wait(2.5);
  assert(cats[0].riding && cats[0].x===game.roomba.x && cats[0].x>4);
  game.aim({x:9,y:2.4});
  wait(2);
  assert(cats[0].chasing && !cats[0].riding,"a passing rider notices a stationary laser");
}
{
  const {game,lead}=player(20);
  assert(!game.open);lead(0,[3,2]);
  game.tick(0.2);
  assert(game.open && game.things[0].x===6,"rolled yarn presses the switch");
}
{
  const {lead,wait,light,cats}=player(13);
  lead(1,[6,4]); light(6,4);light(8,4);wait(1);
  assert(cats[1].x<6.5,"wrong-way flap blocks the cat");
}
if (!process.exitCode) console.log("All room solutions and rule checks passed.");
