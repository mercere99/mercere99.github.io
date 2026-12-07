"use strict";

const KnockAudio = (() => {
  let audioCtx = null;
  let sfxOn = true;
  const soundBuffers = {};   // name -> AudioBuffer (custom samples)

  function ensureAudio() {
    const Audio = window.AudioContext || window.webkitAudioContext;
    if (!Audio) return false;
    if (!audioCtx) {
      try { audioCtx = new Audio(); } catch { return false; }
      loadCustomSounds();
    }
    if (audioCtx.state === "suspended") audioCtx.resume().catch(() => {});
    return true;
  }

  function loadCustomSounds() {
    for (const [name, url] of Object.entries(KnockCampaign.options.sounds)) {
      if (!url) continue;
      fetch(url)
        .then((r) => r.arrayBuffer())
        .then((b) => audioCtx.decodeAudioData(b))
        .then((buf) => { soundBuffers[name] = buf; })
        .catch(() => console.warn(`Custom sound "${name}" failed to load; using synth.`));
    }
  }

  function playBuffer(buf, gain = 0.8) {
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const g = audioCtx.createGain();
    g.gain.value = gain;
    src.connect(g).connect(audioCtx.destination);
    src.start();
  }

  // One enveloped oscillator note.
  function tone({ freq = 440, end = null, dur = 0.15, type = "sine", gain = 0.25, when = 0 }) {
    const t0 = audioCtx.currentTime + when;
    const osc = audioCtx.createOscillator();
    const g = audioCtx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(freq, t0);
    if (end) osc.frequency.exponentialRampToValueAtTime(end, t0 + dur);
    g.gain.setValueAtTime(0.0001, t0);
    g.gain.exponentialRampToValueAtTime(gain, t0 + 0.012);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    osc.connect(g).connect(audioCtx.destination);
    osc.start(t0);
    osc.stop(t0 + dur + 0.05);
  }

  // Short filtered noise burst (scrapes, thumps, crashes).
  function noise({ dur = 0.15, gain = 0.3, freq = 1200, q = 1, type = "bandpass", when = 0 }) {
    const t0 = audioCtx.currentTime + when;
    const n = Math.floor(audioCtx.sampleRate * dur);
    const buf = audioCtx.createBuffer(1, n, audioCtx.sampleRate);
    const data = buf.getChannelData(0);
    for (let i = 0; i < n; i++) data[i] = Math.random() * 2 - 1;
    const src = audioCtx.createBufferSource();
    src.buffer = buf;
    const filt = audioCtx.createBiquadFilter();
    filt.type = type;
    filt.frequency.value = freq;
    filt.Q.value = q;
    const g = audioCtx.createGain();
    g.gain.setValueAtTime(gain, t0);
    g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
    src.connect(filt).connect(g).connect(audioCtx.destination);
    src.start(t0);
  }

  const SYNTH = {
    step()    { noise({ dur: 0.05, gain: 0.10, freq: 900, type: "lowpass" }); },
    jump()    { tone({ freq: 320, end: 620, dur: 0.13, type: "triangle", gain: 0.18 }); },
    land()    { noise({ dur: 0.08, gain: 0.18, freq: 240, type: "lowpass" });
                tone({ freq: 130, end: 70, dur: 0.09, type: "sine", gain: 0.18 }); },
    push()    { noise({ dur: 0.14, gain: 0.14, freq: 1400, q: 0.7 }); },
    crash()   { noise({ dur: 0.30, gain: 0.34, freq: 2800, q: 0.5 });
                tone({ freq: 1900, end: 500, dur: 0.22, type: "square", gain: 0.10 });
                tone({ freq: 2600, end: 900, dur: 0.16, type: "triangle", gain: 0.10, when: 0.03 }); },
    ding()    { tone({ freq: 880, dur: 0.16, type: "sine", gain: 0.20 });
                tone({ freq: 1320, dur: 0.24, type: "sine", gain: 0.14, when: 0.05 }); },
    blocked() { tone({ freq: 110, end: 90, dur: 0.07, type: "square", gain: 0.10 }); },
    chirp()   { tone({ freq: 520, end: 900, dur: 0.10, type: "sine", gain: 0.16 });
                tone({ freq: 900, end: 430, dur: 0.14, type: "sine", gain: 0.16, when: 0.10 }); },
    win()     { [523, 659, 784, 1047].forEach((f, i) =>
                  tone({ freq: f, dur: 0.18, type: "triangle", gain: 0.16, when: i * 0.09 }));
                SYNTH.chirp(); },
  };

  function playSfx(name) {
    if (!sfxOn || !ensureAudio()) return;
    if (soundBuffers[name]) playBuffer(soundBuffers[name]);
    else if (SYNTH[name]) SYNTH[name]();
  }

  return { play: playSfx, setEnabled(value) { sfxOn = value; } };
})();
