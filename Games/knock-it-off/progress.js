"use strict";

const KnockProgress = (() => {
  const key = "knock-it-off.v1";

  class Progress {
    constructor(levels, storage) {
      this.ids = new Set(levels.map(l => l.id));
      this.storage = storage;
      this.best = {};
      this.earned = new Set();
      const saved = this.merge();
      this.last = this.ids.has(saved.last) ? saved.last : levels[0].id;
      this.sfx = saved.sfx !== false;
      this.heights = saved.heights === true;
    }
    merge() {
      let saved;
      try { saved = JSON.parse(this.storage?.getItem(key) || "{}"); } catch { saved = {}; }
      if (!saved || typeof saved !== "object") saved = {};
      for (const [id, moves] of Object.entries(saved.best || {})) {
        if (this.ids.has(id) && Number.isSafeInteger(moves) && moves >= 0) this.record(id, moves);
      }
      if (Array.isArray(saved.earned)) for (const id of saved.earned) if (typeof id === "string") this.earned.add(id);
      return saved;
    }
    record(id, moves) { this.best[id] = Math.min(this.best[id] ?? Infinity, moves); }
    write(changes = {}) {
      // An achievement earned in this tab must not overwrite settings chosen in another tab.
      const saved = this.merge();
      Object.assign(this, changes);
      const data = {
        last: this.ids.has(saved.last) ? saved.last : this.last,
        sfx: typeof saved.sfx === "boolean" ? saved.sfx : this.sfx,
        heights: typeof saved.heights === "boolean" ? saved.heights : this.heights,
        ...changes, best: this.best, earned: [...this.earned],
      };
      try { this.storage?.setItem(key, JSON.stringify(data)); } catch { /* Private or full storage: keep playing in memory. */ }
    }
  }
  return Progress;
})();
if (typeof module !== "undefined" && module.exports) module.exports = KnockProgress;
