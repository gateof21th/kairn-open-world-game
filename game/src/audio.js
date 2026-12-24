// Sound: all WebAudio, all synthesized — chimes, wind, a tiny plucked theme. No audio files.
export function createAudio() {
  let ctx = null, master = null, musicTimer = 0, step = 0;
  const SCALE = [261.63, 293.66, 329.63, 392.0, 440.0, 523.25, 587.33, 659.25];
  const THEME = [0, 2, 4, 7, 4, 2, 1, 2, 0, 2, 4, 5, 4, 2, 1, -1];

  function ensure() {
    if (ctx) { if (ctx.state === 'suspended') ctx.resume(); return true; }
    try {
      ctx = new (window.AudioContext || window.webkitAudioContext)();
      master = ctx.createGain(); master.gain.value = 0.32; master.connect(ctx.destination);
      // Soft wind: filtered noise, breathing slowly.
      const len = ctx.sampleRate * 2, buf = ctx.createBuffer(1, len, ctx.sampleRate);
      const data = buf.getChannelData(0);
      for (let i = 0; i < len; i++) data[i] = Math.random() * 2 - 1;
      const src = ctx.createBufferSource(); src.buffer = buf; src.loop = true;
      const filt = ctx.createBiquadFilter(); filt.type = 'lowpass'; filt.frequency.value = 420;
      const windGain = ctx.createGain(); windGain.gain.value = 0.035;
      const lfo = ctx.createOscillator(); lfo.frequency.value = 0.07;
      const lfoGain = ctx.createGain(); lfoGain.gain.value = 0.02;
      lfo.connect(lfoGain); lfoGain.connect(windGain.gain);
      src.connect(filt); filt.connect(windGain); windGain.connect(master);
      src.start(); lfo.start();
      return true;
    } catch { return false; }
  }

  function tone(freq, dur = 0.35, type = 'sine', vol = 0.16, slideTo = null) {
    if (!ensure()) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator(), gain = ctx.createGain();
    osc.type = type; osc.frequency.setValueAtTime(freq, t);
    if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t + dur);
    gain.gain.setValueAtTime(vol, t);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain); gain.connect(master);
    osc.start(t); osc.stop(t + dur + 0.05);
  }

  return {
    unlock: ensure,
    shard() { tone(880, 0.25, 'sine', 0.14); setTimeout(() => tone(1318, 0.4, 'sine', 0.12), 70); },
    beacon() { [523, 659, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.9, 'triangle', 0.16), i * 130)); },
    talk() { tone(660, 0.12, 'triangle', 0.07); },
    hop() { tone(300, 0.18, 'sine', 0.08, 520); },
    cart() { tone(196, 0.3, 'triangle', 0.1, 294); },
    festival() { [392, 523, 659, 784, 1046, 784, 1046].forEach((f, i) => setTimeout(() => tone(f, 0.8, 'triangle', 0.15), i * 160)); },
    update(dt, playing) {
      if (!ctx || !playing) return;
      musicTimer -= dt;
      if (musicTimer <= 0) {
        musicTimer = 0.62;
        const note = THEME[step++ % THEME.length];
        if (note >= 0) tone(SCALE[note] / 2, 1.1, 'triangle', 0.045);
        if (step % 8 === 0) tone(SCALE[0] / 4, 2.4, 'sine', 0.05);
      }
    },
  };
}
