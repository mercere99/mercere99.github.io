"use strict";

const KnockAchievements = (() => {
  const ACHIEVEMENTS = [
    { id: "pawsOn",       icon: "🐾", name: "Paws On",             desc: "Made your very first move." },
    { id: "goodKitty",    icon: "😺", name: "Good Kitty",          desc: "Cleared a level." },
    { id: "knockover",    icon: "💥", name: "Knockover Artist",    desc: "Knocked an item off an edge." },
    { id: "nineLives",    icon: "↩️", name: "Nine Lives",          desc: "Used undo. No regrets. Well, one regret." },
    { id: "cleanSlate",   icon: "🧹", name: "Clean Slate",         desc: "Restarted a level mid-mess." },
    { id: "graduate",     icon: "🎓", name: "Graduate of Chaos",   desc: "Cleared every level." },
    { id: "floorInspector", icon: "🔎", name: "Floor Inspector",   desc: "Stepped on every single tile of a level." },
    { id: "catNap",       icon: "😴", name: "Cat Nap",             desc: "Did absolutely nothing for a full minute." },
    { id: "zoomies",      icon: "⚡", name: "The Zoomies",         desc: "Made 30 moves in 15 seconds." },
    { id: "headBonk",     icon: "🤕", name: "Head Bonk",           desc: "Bumped into things 10 times." },
    { id: "highDive",     icon: "🏊", name: "High Dive",           desc: "Knocked an item down 3+ heights in one push." },
    { id: "gravity",      icon: "🌍", name: "Gravity Enthusiast",  desc: "Accumulated 15 heights of total dropping." },
    { id: "marathon",     icon: "🏃", name: "Marathon Paws",       desc: "Made 300 moves in one sitting." },
    { id: "butterfingers", icon: "🫢", name: "Oops.",              desc: "Knocked something off somewhere it didn't belong." },
    { id: "minimalist",   icon: "✨", name: "Minimalist",          desc: "Cleared a level in the fewest possible moves." },
    { id: "noTakebacks",  icon: "🔒", name: "No Take-Backs",       desc: "Cleared a later level without a single undo." },
    { id: "scenic",       icon: "🗺️", name: "Scenic Route",        desc: "Cleared a level in 3× the necessary moves." },
    { id: "verticalLeap", icon: "🦘", name: "Vertical Leap",       desc: "Jumped up 2+ heights in a single bound." },
    { id: "serialShover", icon: "🛒", name: "Serial Shover",       desc: "Pushed the same item 12 times in one level." },
    { id: "proMover",     icon: "📦", name: "Professional Mover",  desc: "Racked up 50 total pushes." },
    { id: "stealthMode",  icon: "🤫", name: "Stealth Mode",        desc: "Turned the sound off. Sneaky." },
    { id: "switcheroo",   icon: "🔀", name: "Switcheroo!",         desc: "Swapped item locations! Nothing ended up where it belonged." },
  ];

  class Tracker {
    constructor(earned = []) {
      this.earned = new Set(earned);
      this.pending = [];
      this.totalMoves = 0;
      this.totalPushes = 0;
      this.dropHeight = 0;
      this.blocked = 0;
      this.recent = [];
    }
    start(board) {
      this.visited = new Set([board.start]);
      this.itemPushes = board.items.map(() => 0);
      this.undos = 0;
    }
    award(id) {
      if (this.earned.has(id)) return;
      const badge = ACHIEVEMENTS.find(a => a.id === id);
      if (!badge) return;
      this.earned.add(id);
      this.pending.push(badge);
    }
    collect() { return this.pending.splice(0); }
    move(board, result, now) {
      if (result.kind === "blocked") {
        if (++this.blocked >= 10) this.award("headBonk");
        return;
      }
      this.award("pawsOn");
      if (++this.totalMoves >= 300) this.award("marathon");
      this.visited.add(result.state.cat);
      if (this.visited.size === board.walkable) this.award("floorInspector");
      this.recent = this.recent.filter(t => now - t <= 15000);
      this.recent.push(now);
      if (this.recent.length >= 30) this.award("zoomies");
      if (result.kind === "walk") {
        if (result.rise >= 2) this.award("verticalLeap");
        return;
      }
      if (++this.totalPushes >= 50) this.award("proMover");
      if (++this.itemPushes[result.item] >= 12) this.award("serialShover");
      if (result.drop > 0) {
        this.dropHeight += result.drop;
        this.award("knockover");
        if (result.drop >= 3) this.award("highDive");
        if (this.dropHeight >= 15) this.award("gravity");
        if (!result.onTarget) this.award("butterfingers");
      }
    }
    undo() { this.undos++; this.award("nineLives"); }
    clear(board, state, par, first, allCleared) {
      this.award("goodKitty");
      if (allCleared) this.award("graduate");
      if (state.moves === par) this.award("minimalist");
      if (par > 1 && state.moves >= par * 3) this.award("scenic");
      if (!first && !this.undos) this.award("noTakebacks");
      if (board.expected && state.items.every((p, i) => p !== board.expected[i])) this.award("switcheroo");
    }
  }
  return { list: ACHIEVEMENTS, Tracker };
})();
