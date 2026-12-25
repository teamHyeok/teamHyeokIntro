/** sound.js — every noise in the room, made with WebAudio (no files). */
let ac = null, out = null, on = true;
const boot = () => {
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); out = ac.createGain(); out.gain.value = on ? .5 : 0; const k = ac.createDynamicsCompressor(); out.connect(k); k.connect(ac.destination); }
    if (ac.state === 'suspended') ac.resume(); return ac;
};
const env = (g, t, a, peak, d) => { g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(peak, t + a); g.gain.exponentialRampToValueAtTime(0.0001, t + a + d); };
const osc = (type, f, t, a, peak, d, f2) => { const o = ac.createOscillator(), g = ac.createGain(); o.type = type; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + a + d); env(g, t, a, peak, d); o.connect(g); g.connect(out); o.start(t); o.stop(t + a + d + .05); return o; };
let nb = null;
const noise = (t, a, peak, d, type = 'bandpass', f = 1200, q = 1, f2) => {
    if (!nb) { nb = ac.createBuffer(1, ac.sampleRate * 2, ac.sampleRate); const x = nb.getChannelData(0); for (let i = 0; i < x.length; i++) x[i] = Math.random() * 2 - 1; }
    const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(); s.buffer = nb; s.loop = true; b.type = type; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + a + d); b.Q.value = q;
    env(g, t, a, peak, d); s.connect(b); b.connect(g); g.connect(out); s.start(t, Math.random()); s.stop(t + a + d + .05);
};
const pluck = (f, t, v = .5, d = 1.6) => { [1, 2, 3, 4].forEach((k, i) => osc('triangle', f * k, t, .004, v / (k * k), d / k)); noise(t, .001, v * .3, .02, 'highpass', 2500); };
const vowel = (f1, f2, t, d = .42) => { // a sung vowel: a buzz through two formants
    const o = ac.createOscillator(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(196, t); o.frequency.linearRampToValueAtTime(174, t + d);
    [[f1, 9, 1], [f2, 11, .55], [2700, 12, .16]].forEach(([f, q, v]) => { const b = ac.createBiquadFilter(), k = ac.createGain(); b.type = 'bandpass'; b.frequency.value = f; b.Q.value = q; k.gain.value = v; o.connect(b); b.connect(k); k.connect(g); });
    g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(1.1, t + .04); g.gain.setValueAtTime(1.1, t + d - .1); g.gain.linearRampToValueAtTime(0, t + d); g.connect(out); o.start(t); o.stop(t + d + .05);
};
const LIB = {
    door: t => { noise(t, .25, .35, .5, 'bandpass', 300, .8, 900); osc('sine', 90, t + .72, .005, .5, .16); },
    tick: t => noise(t, .001, .25, .03, 'bandpass', 2600, 3),
    lamp: t => { noise(t, .001, .5, .02, 'bandpass', 1900, 4); noise(t + .09, .001, .3, .02, 'bandpass', 1500, 4); },
    paint: t => { noise(t, .06, .3, .22, 'bandpass', 900, .7, 2200); noise(t + .32, .05, .22, .18, 'bandpass', 1600, .7, 700); },
    flip: t => { noise(t, .001, .6, .03, 'bandpass', 1700, 2); osc('square', 1318, t + .14, .004, .09, .09); osc('square', 1760, t + .25, .004, .09, .14); },
    siren: t => { osc('sawtooth', 420, t, .05, .16, .5, 920); osc('sawtooth', 920, t + .5, .02, .16, .5, 420); },
    card: t => { noise(t, .01, .4, .09, 'highpass', 2400); [523, 659, 784].forEach((f, i) => osc('sine', f, t + .28 + i * .07, .01, .16, .9)); },
    beep: t => [0, .16].forEach(d => osc('square', 1980, t + d, .003, .1, .07)),
    shutter: t => { noise(t, .001, .7, .03, 'bandpass', 2200, 1.4); noise(t + .1, .001, .5, .045, 'bandpass', 1300, 1.4); noise(t + .22, .12, .12, .5, 'bandpass', 700, 3, 1100); },
    cloth: t => noise(t, .16, .4, .4, 'bandpass', 400, .7, 900),
    wash: t => { noise(t, .3, .35, 2.4, 'lowpass', 500, 1); for (let i = 0; i < 6; i++) osc('sine', 62, t + i * .42, .03, .4, .2); },
    alarm: t => { for (let i = 0; i < 9; i++) osc('triangle', i % 2 ? 2100 : 1780, t + i * .055, .003, .22, .06); },
    quack: t => [0, .2].forEach(d => { const o = osc('sawtooth', 330, t + d, .01, .28, .11, 210); o.detune.value = 20; noise(t + d, .01, .2, .1, 'bandpass', 1100, 5); }),
    leaf: t => { noise(t, .1, .25, .5, 'highpass', 3000); [784, 988, 1175].forEach((f, i) => osc('sine', f, t + .1 + i * .11, .01, .13, 1.1)); },
    meow: t => { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(440, t); o.frequency.linearRampToValueAtTime(700, t + .13); o.frequency.linearRampToValueAtTime(440, t + .5); b.type = 'bandpass'; b.Q.value = 3; b.frequency.setValueAtTime(900, t); b.frequency.linearRampToValueAtTime(1900, t + .16); b.frequency.linearRampToValueAtTime(700, t + .52); env(g, t, .06, .8, .5); o.connect(b); b.connect(g); g.connect(out); o.start(t); o.stop(t + .7); pluck(110, t + .62, .5, 2); },
    type: t => { for (let i = 0; i < 12; i++) noise(t + i * .085 + Math.random() * .02, .001, .4, .025, 'bandpass', 1500 + Math.random() * 1500, 2); osc('sine', 2093, t + 1.12, .003, .2, .8); },
    squish: t => { noise(t, .02, .55, .16, 'bandpass', 500, 2, 1500); for (let i = 0; i < 9; i++) noise(t + Math.random() * .22, .001, .45, .012, 'bandpass', 2600 + Math.random() * 3000, 5); },
    film: t => { noise(t, .001, .4, .03, 'bandpass', 1800, 2); osc('sine', 660, t + .05, .01, .14, .4); },
    stamp: t => { osc('sine', 130, t, .003, .8, .12, 60); noise(t, .001, .4, .04, 'lowpass', 900); },
    vowels: t => [[800, 1200], [480, 1900], [300, 2250], [450, 800], [320, 780]].forEach(([a, b], i) => vowel(a, b, t + i * .46)),
    splash: t => { noise(t, .02, .4, .4, 'bandpass', 1400, 1, 500); [0, .16].forEach(d => osc('sine', 520, t + d, .01, .25, .1, 900)); },
    cup: t => [880, 1320, 1760, 2637].forEach((f, i) => osc('sine', f, t + i * .02, .003, .2, 1.3)),
    pots: t => { [310, 742, 1180].forEach(f => osc('triangle', f, t, .002, .25, .4)); [390, 905, 1490].forEach(f => osc('triangle', f, t + .22, .002, .22, .5)); noise(t + .1, .3, .18, 1.2, 'lowpass', 800); },
    page: t => noise(t, .05, .35, .16, 'highpass', 1800),
    neon: t => { for (let i = 0; i < 4; i++) osc('sawtooth', 120, t + i * .09, .002, .12, .05); },
    boot: t => { osc('square', 880, t, .003, .08, .1); noise(t + .15, .05, .1, .5, 'bandpass', 3000, 8); },
    steps: t => [0, .3, .62].forEach((d, i) => { osc('sine', 95, t + d, .004, .35, .07, 60); noise(t + d, .002, .12, .05, 'lowpass', 700); }),
    all: t => [523, 659, 784, 1047, 1319].forEach((f, i) => pluck(f, t + i * .12, .3, 2))
};
export const sound = {
    get on() { return on; },
    unlock: () => boot(),
    set(v) { on = v; if (ac) out.gain.value = v ? .5 : 0; },
    play(name) { if (!on || !LIB[name] || !boot()) return; LIB[name](ac.currentTime + .01); }
};
