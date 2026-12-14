// Built-in alert sounds, synthesized with the Web Audio API (no audio files needed).
// Each sound is rendered once into a WAV clip and played like any audio file: a long-lived
// AudioContext can go silent in OBS when the audio device changes or restarts (e.g. Voicemeeter).
window.AlertSounds = (() => {
  let ctx;
  let noiseBuffer;
  const RATE = 48000;
  const hz = (midi) => 440 * Math.pow(2, (midi - 69) / 12); // 60 = C4, 72 = C5, 84 = C6

  function envelope(param, start, vol, attack, len) {
    param.setValueAtTime(0.0001, start);
    param.exponentialRampToValueAtTime(vol, start + attack);
    param.exponentialRampToValueAtTime(0.0001, start + len);
  }

  // f: start pitch, to: pitch to slide to, vib: vibrato depth (fraction of f)
  function tone(out, t0, { f, to, at = 0, len = 0.3, type = "sine", vol = 0.3, attack = 0.005, vib = 0, vibRate = 8 }) {
    const s = t0 + at;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(f, s);
    if (to) osc.frequency.exponentialRampToValueAtTime(to, s + len);
    if (vib) {
      const lfo = ctx.createOscillator();
      const depth = ctx.createGain();
      lfo.frequency.value = vibRate;
      depth.gain.value = f * vib;
      lfo.connect(depth).connect(osc.frequency);
      lfo.start(s);
      lfo.stop(s + len + 0.05);
    }
    envelope(gain.gain, s, vol, attack, len);
    osc.connect(gain).connect(out);
    osc.start(s);
    osc.stop(s + len + 0.05);
    return at + len;
  }

  function noise(out, t0, { at = 0, len = 0.2, vol = 0.3, filter = "bandpass", f = 2000, to, q = 1, attack = 0.003 }) {
    if (!noiseBuffer) {
      noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 2, ctx.sampleRate);
      const d = noiseBuffer.getChannelData(0);
      for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
    }
    const s = t0 + at;
    const src = ctx.createBufferSource();
    const flt = ctx.createBiquadFilter();
    const gain = ctx.createGain();
    src.buffer = noiseBuffer;
    flt.type = filter;
    flt.Q.value = q;
    flt.frequency.setValueAtTime(f, s);
    if (to) flt.frequency.exponentialRampToValueAtTime(to, s + len);
    envelope(gain.gain, s, vol, attack, len);
    src.connect(flt).connect(gain).connect(out);
    src.start(s);
    src.stop(s + len + 0.05);
    return at + len;
  }

  // Each preset schedules its notes with T (tone) / N (noise) and returns its length in seconds.
  const PRESETS = {
    // Cartoony: pop + boing, bouncy xylophone run, second boing, twinkly ending
    follow(T, N) {
      T({ f: 300, to: 1400, len: 0.08, vol: 0.5 });
      N({ len: 0.05, f: 3000, vol: 0.15, q: 0.7 });
      T({ f: 160, to: 520, at: 0.1, len: 0.45, vol: 0.45, vib: 0.12, vibRate: 14 });
      [84, 88, 91, 88, 91, 96].forEach((m, i) => {
        T({ f: hz(m), to: hz(m) * 1.03, at: 0.6 + i * 0.14, len: 0.2, type: "triangle", vol: 0.2 });
        T({ f: hz(m + 12), at: 0.6 + i * 0.14, len: 0.08, vol: 0.05 });
      });
      T({ f: 220, to: 760, at: 1.45, len: 0.4, vol: 0.35, vib: 0.1, vibRate: 16 });
      [84, 88, 91].forEach((m) => T({ f: hz(m), at: 1.85, len: 0.9, vol: 0.07, attack: 0.05 }));
      [100, 103, 105, 108].forEach((m, i) => T({ f: hz(m), at: 1.9 + i * 0.12, len: 0.35, vol: 0.06 }));
      return 2.75;
    },

    // Simple: soft pop and a gentle two-note chime
    followSoft(T) {
      T({ f: 300, to: 900, len: 0.06, vol: 0.25 });
      T({ f: hz(84), at: 0.08, len: 0.5, type: "triangle", vol: 0.16 });
      T({ f: hz(91), at: 0.24, len: 0.9, type: "triangle", vol: 0.15 });
      T({ f: hz(103), at: 0.24, len: 0.4, vol: 0.03 });
      return 1.2;
    },

    // Magical: harp glissando, warm chord, falling harp, bell, twinkles
    sub(T) {
      [72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96].forEach((m, i) => {
        T({ f: hz(m), at: i * 0.045, len: 0.9, type: "triangle", vol: 0.12 });
        T({ f: hz(m + 12), at: i * 0.045, len: 0.4, vol: 0.03 });
      });
      [72, 76, 79].forEach((m) => T({ f: hz(m), at: 0.55, len: 1.4, vol: 0.08, attack: 0.1 }));
      [100, 103, 98, 105].forEach((m, i) => T({ f: hz(m), at: 0.6 + i * 0.12, len: 0.3, vol: 0.06, vib: 0.01 }));
      [96, 93, 91, 88, 86, 84, 81, 79].forEach((m, i) => T({ f: hz(m), at: 1.15 + i * 0.05, len: 0.7, type: "triangle", vol: 0.08 }));
      T({ f: hz(91), at: 1.65, len: 1.3, vol: 0.14 });
      T({ f: hz(91) * 2.76, at: 1.65, len: 0.4, vol: 0.03 });
      [77, 81, 84].forEach((m) => T({ f: hz(m), at: 1.65, len: 1.3, vol: 0.06, attack: 0.15 }));
      [103, 107, 105, 110].forEach((m, i) => T({ f: hz(m), at: 2.05 + i * 0.13, len: 0.3, vol: 0.05, vib: 0.01 }));
      return 3.0;
    },

    // Magical, longer: glissando up and down, bell, shimmering ending
    resub(T) {
      const up = [67, 69, 72, 74, 76, 79, 81, 84, 86, 88, 91, 93, 96];
      up.forEach((m, i) => T({ f: hz(m), at: i * 0.04, len: 0.8, type: "triangle", vol: 0.11 }));
      [...up].reverse().slice(1, 7).forEach((m, i) => T({ f: hz(m), at: 0.55 + i * 0.05, len: 0.6, type: "triangle", vol: 0.08 }));
      T({ f: hz(84), at: 0.95, len: 1.6, vol: 0.2 });
      T({ f: hz(84) * 2.76, at: 0.95, len: 0.5, vol: 0.04 });
      [72, 76, 79, 84].forEach((m) => T({ f: hz(m), at: 0.95, len: 1.6, vol: 0.06, attack: 0.15 }));
      [79, 84, 88, 91, 96].forEach((m, i) => T({ f: hz(m), at: 1.9 + i * 0.07, len: 0.6, type: "triangle", vol: 0.07 }));
      [103, 108, 100, 105].forEach((m, i) => T({ f: hz(m), at: 2.1 + i * 0.14, len: 0.35, vol: 0.05, vib: 0.01 }));
      return 3.0;
    },

    // Party: box rattles, pops open, sparkles, party horn and a "ta-da"
    giftsub(T, N) {
      [0, 0.1, 0.2, 0.3].forEach((at) => {
        N({ at, len: 0.07, f: 1200, q: 2, vol: 0.35 });
        T({ f: 140, to: 80, at, len: 0.07, vol: 0.3 });
      });
      T({ f: 250, to: 1600, at: 0.45, len: 0.09, vol: 0.5 });
      N({ at: 0.45, len: 0.12, filter: "highpass", f: 4000, vol: 0.2 });
      [88, 91, 96, 100, 103].forEach((m, i) => T({ f: hz(m), at: 0.55 + i * 0.06, len: 0.45, vol: 0.12 }));
      T({ f: 330, to: 370, at: 0.95, len: 0.55, type: "sawtooth", vol: 0.05, vib: 0.03, vibRate: 9 });
      [[79, 1.2, 0.12], [84, 1.33, 0.12], [88, 1.46, 0.12], [91, 1.6, 0.7]].forEach(([m, at, len]) =>
        T({ f: hz(m), at, len, type: "triangle", vol: 0.16 }));
      [72, 76, 79].forEach((m) => T({ f: hz(m), at: 1.6, len: 1.0, vol: 0.07, attack: 0.05 }));
      [0, 0.06, 0.15, 0.22].forEach((d) => N({ at: 1.6 + d, len: 0.04, filter: "highpass", f: 5000, vol: 0.1 }));
      [100, 103, 108].forEach((m, i) => T({ f: hz(m), at: 2.1 + i * 0.12, len: 0.35, vol: 0.05 }));
      return 2.7;
    },

    // Party, bigger: firework whistle, boom, crackles, fanfare
    giftbomb(T, N) {
      T({ f: 500, to: 2200, len: 0.8, vol: 0.15, vib: 0.02, vibRate: 20 });
      N({ at: 0.85, len: 0.7, filter: "lowpass", f: 600, to: 80, q: 0.5, vol: 0.6 });
      T({ f: 90, to: 40, at: 0.85, len: 0.5, vol: 0.5 });
      [0, 0.05, 0.13, 0.17, 0.26, 0.31, 0.4, 0.47, 0.52, 0.6].forEach((d) =>
        N({ at: 1.0 + d, len: 0.04, filter: "highpass", f: 5000, vol: 0.15 }));
      [[72, 0], [76, 0.1], [79, 0.2]].forEach(([m, d]) => T({ f: hz(m), at: 1.1 + d, len: 0.12, type: "square", vol: 0.06 }));
      [72, 76, 79, 84].forEach((m) => T({ f: hz(m), at: 1.4, len: 1.3, type: "triangle", vol: 0.1 }));
      T({ f: hz(96), at: 1.45, len: 0.8, vol: 0.05, vib: 0.01 });
      [0, 0.04, 0.1, 0.17, 0.21, 0.3, 0.36].forEach((d) =>
        N({ at: 2.2 + d, len: 0.03, filter: "highpass", f: 6000, vol: 0.08 }));
      [103, 108, 105, 112].forEach((m, i) => T({ f: hz(m), at: 2.3 + i * 0.12, len: 0.35, vol: 0.04 }));
      return 3.1;
    },

    // Arcade: 8-bit "level start" fanfare with drums, power-up run and final chord
    raid(T, N) {
      [[67, 0, 0.1], [67, 0.13, 0.1], [67, 0.26, 0.1], [72, 0.39, 0.3], [76, 0.72, 0.12], [79, 0.86, 0.12], [84, 1.0, 0.8]]
        .forEach(([m, at, len]) => T({ f: hz(m), at, len, type: "square", vol: 0.09 }));
      [[43, 0, 0.3], [48, 0.39, 0.3], [48, 0.72, 0.25], [36, 1.0, 0.9]]
        .forEach(([m, at, len]) => T({ f: hz(m), at, len, type: "triangle", vol: 0.3 }));
      [0, 0.39, 0.72, 1.0].forEach((at) => T({ f: 150, to: 50, at, len: 0.12, vol: 0.5 }));
      [0.26, 0.86].forEach((at) => N({ at, len: 0.1, f: 1800, vol: 0.25 }));
      [84, 88, 91, 96, 100].forEach((m, i) => T({ f: hz(m), at: 1.05 + i * 0.05, len: 0.1, type: "square", vol: 0.04 }));
      [72, 76, 79, 84, 88, 91, 96].forEach((m, i) => T({ f: hz(m), at: 1.85 + i * 0.05, len: 0.08, type: "square", vol: 0.06 }));
      [[45, 1.85], [47, 2.0], [48, 2.25]].forEach(([m, at]) => T({ f: hz(m), at, len: 0.14, type: "triangle", vol: 0.28 }));
      [72, 76, 79, 84].forEach((m) => T({ f: hz(m), at: 2.25, len: 0.7, type: "square", vol: 0.045 }));
      T({ f: hz(36), at: 2.25, len: 0.75, type: "triangle", vol: 0.3 });
      [1.85, 2.0, 2.25].forEach((at) => T({ f: 150, to: 50, at, len: 0.12, vol: 0.45 }));
      N({ at: 2.25, len: 0.35, filter: "highpass", f: 6000, vol: 0.12 });
      return 3.0;
    },

    // Arcade: cascade of coins, "1-up" jingle, coin shower and a sparkle chime
    cheer(T) {
      for (let i = 0; i < 4; i++) {
        const at = i * 0.13;
        T({ f: hz(83 + i * 2), at, len: 0.07, type: "square", vol: 0.08 });
        T({ f: hz(88 + i * 2), at: at + 0.07, len: 0.35, type: "square", vol: 0.08 });
      }
      [76, 79, 88, 84, 86, 91].forEach((m, i) => T({ f: hz(m), at: 0.65 + i * 0.07, len: 0.09, type: "square", vol: 0.07 }));
      [0, 0.09, 0.16, 0.26, 0.33, 0.45, 0.52].forEach((d, i) => {
        const at = 1.2 + d;
        T({ f: hz(85 + (i % 3) * 2), at, len: 0.05, type: "square", vol: 0.05 });
        T({ f: hz(90 + (i % 3) * 2), at: at + 0.05, len: 0.2, type: "square", vol: 0.05 });
      });
      T({ f: hz(96), at: 1.95, len: 0.7, vol: 0.12 });
      T({ f: hz(103), at: 2.05, len: 0.6, vol: 0.09 });
      T({ f: hz(108), at: 2.15, len: 0.5, vol: 0.06, vib: 0.01 });
      return 2.65;
    },

    // Train: chugging that speeds up, then a three-note steam whistle and a bell
    hypetrain(T, N) {
      [0, 0.3, 0.55, 0.76, 0.94, 1.09, 1.22, 1.34].forEach((at, i) => {
        N({ at, len: 0.09, filter: "lowpass", f: 900, q: 0.7, vol: 0.32 + i * 0.02 });
        T({ f: 120, to: 60, at, len: 0.1, vol: 0.3 });
      });
      [69, 73, 76].forEach((m) => {
        T({ f: hz(m) * 0.92, to: hz(m), at: 1.45, len: 0.18, type: "sawtooth", vol: 0.035 });
        T({ f: hz(m), at: 1.6, len: 1.0, type: "sawtooth", vol: 0.035, attack: 0.02, vib: 0.006, vibRate: 6 });
      });
      N({ at: 1.45, len: 1.15, filter: "highpass", f: 3500, vol: 0.05, attack: 0.05 });
      [2.65, 2.85].forEach((at) => {
        T({ f: hz(96), at, len: 0.5, vol: 0.12 });
        T({ f: hz(96) * 2.76, at, len: 0.25, vol: 0.03 });
      });
      return 3.2;
    },

    // Level up: quick rising run, bright chord and a sparkle
    hypelevel(T) {
      [72, 76, 79, 84, 88, 91].forEach((m, i) => T({ f: hz(m), at: i * 0.06, len: 0.12, type: "square", vol: 0.06 }));
      [84, 88, 91, 96].forEach((m) => T({ f: hz(m), at: 0.4, len: 0.9, type: "triangle", vol: 0.1, attack: 0.01 }));
      T({ f: hz(60), at: 0.4, len: 0.8, type: "triangle", vol: 0.25 });
      [103, 108, 105, 112].forEach((m, i) => T({ f: hz(m), at: 0.55 + i * 0.1, len: 0.3, vol: 0.05 }));
      return 1.5;
    },
  };

  // 16-bit stereo WAV of the first `frames` samples
  function wav(buffer, frames) {
    const channels = buffer.numberOfChannels;
    frames = Math.min(frames, buffer.length);
    const view = new DataView(new ArrayBuffer(44 + frames * channels * 2));
    const text = (at, s) => [...s].forEach((c, i) => view.setUint8(at + i, c.charCodeAt(0)));
    text(0, "RIFF");
    view.setUint32(4, 36 + frames * channels * 2, true);
    text(8, "WAVEfmt ");
    view.setUint32(16, 16, true);
    view.setUint16(20, 1, true);
    view.setUint16(22, channels, true);
    view.setUint32(24, RATE, true);
    view.setUint32(28, RATE * channels * 2, true);
    view.setUint16(32, channels * 2, true);
    view.setUint16(34, 16, true);
    text(36, "data");
    view.setUint32(40, frames * channels * 2, true);
    const data = [...Array(channels)].map((_, c) => buffer.getChannelData(c));
    let p = 44;
    for (let i = 0; i < frames; i++) {
      for (let c = 0; c < channels; c++) {
        const v = Math.max(-1, Math.min(1, data[c][i]));
        view.setInt16(p, v < 0 ? v * 0x8000 : v * 0x7fff, true);
        p += 2;
      }
    }
    return new Blob([view], { type: "audio/wav" });
  }

  const rendered = {};

  function render(name) {
    if (!rendered[name]) {
      // Scheduling below is synchronous, so the shared ctx/noiseBuffer can't mix two renders.
      ctx = new OfflineAudioContext(2, RATE * 5, RATE);
      noiseBuffer = null;
      const out = ctx.createGain();
      out.connect(ctx.destination);
      const t0 = 0.02;
      const length = PRESETS[name]((o) => tone(out, t0, o), (o) => noise(out, t0, o));
      rendered[name] = ctx.startRendering()
        .then((buffer) => URL.createObjectURL(wav(buffer, Math.ceil((t0 + length + 0.15) * RATE))))
        .catch((e) => { delete rendered[name]; throw e; });
    }
    return rendered[name];
  }

  // Resolves true when the sound played to the end, false if it couldn't play.
  function play(name, volume = 0.6) {
    if (!PRESETS[name]) return null;
    return render(name).then((url) => new Promise((resolve) => {
      const audio = new Audio(url);
      const done = (ok) => { clearTimeout(guard); resolve(ok); };
      const guard = setTimeout(() => done(true), 10000);
      audio.volume = Math.max(0, Math.min(1, volume));
      audio.onended = () => done(true);
      audio.onerror = () => done(false);
      audio.play().catch(() => done(false));
    })).catch(() => false);
  }

  setTimeout(() => Object.keys(PRESETS).forEach((name) => render(name).catch(() => {})), 500);

  return { play, names: Object.keys(PRESETS) };
})();
