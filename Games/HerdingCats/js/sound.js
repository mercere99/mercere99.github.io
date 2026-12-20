// Local files only. Nothing plays until the first user gesture.
class Sound {
  constructor() {
    this.music = new Audio(artwork.music);
    this.music.loop = true;
    this.music.volume = 0.19;
    this.samples = {};
    const levels = { click:0.38, box:0.48, purr:0.50, meow:0.38, victory:0.42 };
    for (const [key,url] of Object.entries(artwork.sounds)) {
      const a = new Audio(url);
      a.volume = levels[key] || 0.4;
      this.samples[key] = a;
    }
  }
  unlock() {
    if (!this.context && window.AudioContext) {
      try { this.context = new AudioContext(); } catch {}
    }
    if (this.context?.state === "suspended") this.context.resume().catch(()=>{});
    this.ready = true;
    this.sync();
  }
  sync() {
    if (!this.ready || !this.musicOn || this.paused || document.hidden) this.music.pause();
    else if (this.music.paused) this.music.play().catch(()=>{});
    if (!this.effectsOn || document.hidden || this.paused) {
      for (const a of Object.values(this.samples)) a.pause();
    }
  }
  play(name) {
    if (!this.effectsOn || !this.ready || document.hidden) return;
    const a = this.samples[name];
    if (a) {
      if (name === "box" && !a.paused && a.currentTime<0.18) return;
      a.currentTime = 0;
      a.play().catch(()=>{});
      return;
    }
    const ctx = this.context;
    if (!ctx) return;
    const notes = {home:[660,880], button:[440,659,988], bump:[147], bark:[160,125]};
    notes[name]?.forEach((freq,i) => {
      const o = ctx.createOscillator(), v = ctx.createGain();
      const start = ctx.currentTime+i*(name==="bark"?0.16:0.07);
      o.type = name==="bark" ? "sawtooth" : "triangle";
      o.frequency.setValueAtTime(freq,start);
      if (name==="bark" || name==="bump") o.frequency.exponentialRampToValueAtTime(freq*0.5,start+0.13);
      v.gain.setValueAtTime(0.0001,start);
      v.gain.linearRampToValueAtTime(name==="bark"?0.045:0.08,start+0.01);
      v.gain.exponentialRampToValueAtTime(0.0001,start+0.2);
      o.connect(v).connect(ctx.destination);
      o.start(start); o.stop(start+0.21);
    });
  }
}
