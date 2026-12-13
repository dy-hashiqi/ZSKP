// score.mjs — 只有音效，没有 BGM（用户要求）。所有触发点来自 timeline.js 的 CUES。
// 音色性格：纸、笔、金属、风——一台机器在图纸上工作。
import { DUR, CUES } from './timeline.js';
export { DUR };

const TAU = Math.PI * 2;

export default function score(S) {
  const sfx = S.bus('sfx', { gain: 0.85, reverb: 0.18 });
  S.space({ room: 0.48, damp: 0.38 });
  const SR = S.SR;

  // 缓存噪声，避免重复生成
  const noiseOf = (() => {
    const cache = new Map();
    return (sec, seed) => {
      const k = sec.toFixed(2) + ':' + seed;
      if (!cache.has(k)) cache.set(k, S.noise(sec, seed));
      return cache.get(k);
    };
  })();
  const env = (x, a = 0.01, d = 0.2, g = 1) => {
    const n = x.length, i0 = Math.max(1, Math.round(a * SR)), i1 = Math.max(i0 + 1, n - Math.round(d * SR));
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = x[i] * (i < i0 ? i / i0 : i > i1 ? Math.max(0, (n - i) / (n - i1)) : 1) * g;
    return out;
  };

  function penScratch(sec = 0.6, seed = 3) {
    const n = Math.round(sec * SR), raw = noiseOf(sec, seed), out = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      lp += 0.42 * ((raw[i] || 0) - lp);
      out[i] = (raw[i] - lp) * (0.35 + 0.65 * Math.abs(Math.sin(t * 34 + seed))) * (1 - t / sec);
    }
    return env(out, 0.015, 0.05, 1.6);
  }
  function airBreath(sec = 1.0, seed = 5, cut = 620) {
    const n = Math.round(sec * SR), raw = noiseOf(sec, seed), out = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) { lp += 0.035 * ((raw[i] || 0) - lp); out[i] = lp * Math.sin(Math.PI * i / n); }
    return env(S.biquad(out, 'bandpass', cut, 0.9), 0.08, 0.2, 6);
  }
  function thump(tone = 46, gain = 1) {
    const k = S.kick({ tone, start: 150, decay: 0.30, click: 0.35, drive: 0.22 });
    return env(k, 0.004, 0.08, gain);
  }
  function clickS(tone = 1900, sec = 0.05) {
    const n = Math.round(sec * SR), raw = noiseOf(sec, 11), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; out[i] = Math.sin(TAU * tone * t) * Math.exp(-t * 60) * 0.6 + (raw[i] || 0) * Math.exp(-t * 95) * 0.35; }
    return out;
  }
  function drip(sec = 0.2) {
    const n = Math.round(sec * SR), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; out[i] = Math.sin(TAU * (1350 - 820 * t) * t) * Math.exp(-t * 24) * 0.55; }
    return out;
  }
  function valveHiss(sec = 0.9) {
    const n = Math.round(sec * SR), raw = noiseOf(sec, 13), out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = (raw[i] || 0) * Math.exp(-(i / n) * 3.4) * 0.6;
    return S.biquad(out, 'highpass', 2500, 0.7);
  }
  function heatBed(sec = 1.8) {
    const n = Math.round(sec * SR), raw = noiseOf(sec, 17), out = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      lp += 0.022 * ((raw[i] || 0) - lp);
      const w = Math.sin(Math.PI * i / n);
      out[i] = lp * 10 * w + 0.12 * Math.sin(TAU * 94 * i / SR) * w;
    }
    return out;
  }
  function fanBed(sec = 9) {
    const n = Math.round(sec * SR), raw = noiseOf(sec, 19), out = new Float32Array(n);
    let lp = 0;
    for (let i = 0; i < n; i++) {
      const t = i / SR;
      lp += 0.07 * ((raw[i] || 0) - lp);
      out[i] = (lp * 4.2 + 0.10 * Math.sin(TAU * 98 * t) + 0.05 * Math.sin(TAU * 196 * t)) * (0.65 + 0.35 * Math.sin(TAU * 7.5 * t)) * 0.3;
    }
    return env(out, 0.5, 0.7, 1);
  }
  function stampS() {
    const k = thump(38, 1.2), n = Math.round(0.32 * SR), raw = noiseOf(0.32, 23), slap = new Float32Array(n);
    for (let i = 0; i < n; i++) slap[i] = (raw[i] || 0) * Math.exp(-(i / n) * 7) * 0.3;
    const out = new Float32Array(Math.max(k.length, n));
    for (let i = 0; i < k.length; i++) out[i] += k[i];
    for (let i = 0; i < n; i++) out[i] += slap[i];
    return out;
  }
  function blip() {
    const n = Math.round(0.13 * SR), out = new Float32Array(n);
    for (let i = 0; i < n; i++) { const t = i / SR; out[i] = Math.sin(TAU * (780 - 300 * t / 0.13) * t) * Math.exp(-t * 20) * 0.5; }
    return out;
  }

  const make = {
    pen: () => penScratch(0.6, 3),
    air: () => airBreath(1.0, 5, 620),
    swipe: () => S.whoosh(0.5),
    pop: () => clickS(320, 0.09),
    tick: () => clickS(1900, 0.05),
    drip: () => drip(0.2),
    whoosh: () => S.whoosh(0.65),
    thump: () => thump(46, 0.85),
    fan: () => fanBed(9.2),
    heat: () => heatBed(1.8),
    hiss: () => valveHiss(0.9),
    count: () => clickS(1250, 0.06),
    stamp: () => stampS(),
    reverse: () => S.reverse(S.whoosh(1.1)),
    blip: () => blip(),
  };

  const lead = { whoosh: 0.65 * 0.7, swipe: 0.5 * 0.7, reverse: 0.95, fan: 0 };
  for (const c of CUES) {
    const f = make[c.sfx];
    if (!f) continue;
    sfx.add(f(), c.t - (lead[c.sfx] || 0), { gain: c.sfx === 'fan' ? 0.42 : c.sfx === 'stamp' ? 0.9 : 1 });
  }
}
