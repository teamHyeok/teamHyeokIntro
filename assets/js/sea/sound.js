/** sound.js — WebAudio mixer, procedural ambience and effects for the voyage. */
let live=null, wash=null, ashore=false;
const breakers=new Set();
let ac = null, out = null, on = true, paused = false;
const boot = () => {
    if (paused || document.hidden) return null;
    if (!ac) { const C = window.AudioContext || window.webkitAudioContext; if (!C) return null; ac = new C(); out = ac.createGain(); out.gain.value = on ? .5 : 0; const k = ac.createDynamicsCompressor(); out.connect(k); live=ac.createGain(); live.connect(k); wash=ac.createGain(); wash.connect(k); k.connect(ac.destination); levels(); }
    if (ac.state === 'suspended') ac.resume().catch(() => {});
    return ac;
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
const LIB = {
    tap: t => noise(t,.002,.11,.065,'bandpass',1350,2,610),
    ok: t => osc('sine',970,t,.005,.14,.20,1380),
    pop: t => osc('sine',324,t,.006,.26,.09,750),
    oops: t => osc('triangle',199,t,.004,.19,.135,110),
    latch: t => { noise(t,.005,.22,.093,'bandpass',1750,2.4,500);noise(t+.04,.01,.45,.16,'lowpass',480,.86,190);noise(t+.08,.1,.12,.29,'bandpass',740,9,1140); },
    step: t => { noise(t,.009,.19,.105,'lowpass',460,.6,100); noise(t+.018,.01,.031,.14,'bandpass',1700,.45,660); },
    plank: t => { noise(t,.005,.26,.19,'bandpass',230,2.4,135); noise(t+.012,.008,.065,.11,'lowpass',960); },
    water: t => {
        noise(t, .012, .10, .23, 'bandpass', 600, 1.6, 2300);
        noise(t + .052, .042, .06, .43, 'lowpass', 1800, .9, 440);
    },
    meow: t => { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'sawtooth'; o.frequency.setValueAtTime(440, t); o.frequency.linearRampToValueAtTime(700, t + .13); o.frequency.linearRampToValueAtTime(440, t + .5); b.type = 'bandpass'; b.Q.value = 3; b.frequency.setValueAtTime(900, t); b.frequency.linearRampToValueAtTime(1900, t + .16); b.frequency.linearRampToValueAtTime(700, t + .52); env(g, t, .06, .8, .5); o.connect(b); b.connect(g); g.connect(out); o.start(t); o.stop(t + .7); pluck(110, t + .62, .5, 2); },
    boot: t => { osc('square', 880, t, .003, .08, .1); noise(t + .15, .05, .1, .5, 'bandpass', 3000, 8); noise(t + 1.1, .5, .3, .5, 'bandpass', 500, 1, 4200); },
    strum: t => [82.4, 110, 146.8, 196, 246.9, 329.6].forEach((f, i) => { osc('triangle', f * 2, t + i * .045, .003, .2, 1.8); osc('sawtooth', f * 2, t + i * .045, .002, .03, .5); }),
    bell: t => [523.25, 1046.5, 1569.7, 2793].forEach((f, i) => osc('sine', f, t, .004, .22 / (i + 1), 2.2 / (i * .5 + 1))),
    chime: t => [659.3, 830.6, 987.8, 1318.5, 1661.2].forEach((f, i) => osc('sine', f, t + i * .11, .01, .13, 1.6)),
    horn: t => [110, 164.8, 220].forEach((f, i) => { osc('sawtooth', f, t, .18, .07, 1.3); osc('sine', f, t, .18, .16, 1.4); }),
    frog: t => [0, .26, .62].forEach((d, i) => { for (let k = 0; k < 7; k++) osc('sawtooth', 150 + i * 26, t + d + k * .022, .003, .17, .016, 95); }),
    gull: t => [0, .3, .52].forEach((d, i) => { const o = osc('sawtooth', 1250 - i * 120, t + d, .04, .05, .22, 780); o.detune.linearRampToValueAtTime(260, t + d + .1); }),
    roar: t => { osc('sawtooth', 62, t, .25, .3, 1.6, 38); osc('sawtooth', 67, t, .3, .24, 1.6, 41); noise(t, .22, .55, 1.5, 'bandpass', 260, 1.2, 120); noise(t + .1, .3, .2, 1.1, 'bandpass', 900, 3, 420); },
    life: t => { LIB.roar(t); [0, .24, 1, 1.24, 2, 2.24].forEach((d, i) => osc('sine', i % 2 ? 58 : 72, t + d, .008, i % 2 ? .5 : .75, .22, 34)); noise(t + .1, .02, .3, 1.1, 'bandpass', 3600, 6, 1400); osc('sawtooth', 41, t, .5, .22, 2.6, 30); },
    abyss: t => { osc('sawtooth', 48, t, 1.2, .26, 4.6, 27); osc('sawtooth', 51, t, 1.4, .2, 4.4, 28); osc('sine', 33, t, .8, .5, 5, 24); noise(t, 1.4, .5, 4.4, 'bandpass', 420, .8, 90); noise(t + .6, .8, .16, 3, 'bandpass', 1500, 4, 300); },
    whale: t => { osc('sine', 196, t, .5, .22, 1.2, 330); osc('sine', 330, t + 1.5, .3, .2, 1.6, 174); osc('sine', 392, t + .2, .5, .07, 1.4, 660); },
    // A distant report over the rooftops, well below the dedicated show.
    distantFirework: t => {
        noise(t,.028,.085,.61,'lowpass',420,.68,95);
        noise(t+.15,.063,.026,.74,'bandpass',290,.62,120);
    },
    festival: t => {
        noise(t,.008,.46,.68,'lowpass',640,.65,95);
        noise(t+.14,.055,.13,.77,'bandpass',325,.62,130);
        for(let i=0;i<8;i++)noise(t+.21+.038*i+.004*i*i,.002,.041-i*.003,.072,'highpass',1800+i*70);
    },
    cannon: t => { osc('sine', 120, t, .003, .9, .42, 34); noise(t, .002, .8, .3, 'lowpass', 900, .7, 120); },
    hit: t => { osc('sine', 84, t, .004, .8, .5, 30); noise(t, .004, .55, .7, 'bandpass', 500, .6, 140); }
};
/* the sea itself: two slow swells of noise and a few warm chords that never quite repeat */
let ambient = null, low = .5;
const CH = [[146.8, 220, 277.2, 370], [123.5, 185, 293.7, 370], [98, 196, 246.9, 370], [110, 220, 277.2, 329.6]];
function chords() {
    if (!ac || !ambient) return;
    // Audio time stops during a directory visit. Wall-clock callbacks
    // must not queue several bars at the same point on the audio clock.
    clearTimeout(ambient.timer);
    if (!on || paused || document.hidden || ac.state !== 'running') return;
    const now = ac.currentTime;
    if (now < ambient.next) {
        ambient.timer = setTimeout(chords, Math.max(16, Math.ceil((ambient.next - now) * 1000)));
        return;
    }
    ambient.next = now + 7;
    const t = now + .05, c = CH[ambient.i++ % CH.length];
    c.forEach((f, i) => { const o = ac.createOscillator(), b = ac.createBiquadFilter(), g = ac.createGain(); o.type = 'triangle'; o.frequency.value = f; o.detune.value = (i - 1.5) * 4; b.type = 'lowpass'; b.frequency.value = 760; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(.045, t + 2.6); g.gain.linearRampToValueAtTime(0, t + 8.6); o.connect(b); b.connect(g); g.connect(out); o.start(t); o.stop(t + 8.8); });
    const m = c.map(f => f * 2).concat(c[1] * 4); [0, 1.4, 2.1, 3.8, 5.2].forEach(d => { if (Math.random() < .62) osc('sine', m[Math.floor(Math.random() * m.length)], t + d, .02, .05, 2.4); });
    ambient.timer = setTimeout(chords, 7000);
}
function levels(){
    if(!ac)return;
    out.gain.setTargetAtTime(on && !ashore ? low : 0, ac.currentTime, on ? .18 : .012);
    live.gain.setTargetAtTime(on ? .68 : 0, ac.currentTime, .012);
    wash.gain.setTargetAtTime(on ? (ashore ? .64 : low) : 0, ac.currentTime, on ? .15 : .012);
}
export const sound = {
    shore(active) {
        ashore=active;
        if(!active)for(const source of breakers)source.stop();
        levels();
    },
    breaker() {
        if(!on||!boot())return;
        const start=ac.currentTime;
        for(const [delay,rise,volume,fall,freq] of [[.1,2.6,.68,1.6,280],[1.9,1,.18,1.8,1700]]){
            const source=ac.createBufferSource(), filter=ac.createBiquadFilter(), gain=ac.createGain();
            if(!nb)return;
            source.buffer=nb; source.loop=true;
            filter.type='lowpass'; filter.frequency.value=freq;
            env(gain,start+delay,rise,volume,fall);
            source.connect(filter).connect(gain).connect(wash);
            breakers.add(source);
            source.onended=()=>breakers.delete(source);
            source.start(start+delay); source.stop(start+delay+rise+fall+.02);
        }
    },
    get on() { return on; },
    unlock: () => boot(),
    voice() { return on && boot() ? {ctx:ac,bus:live} : null; },
    pause(hidden) {
        paused = hidden;
        if (!ac || ac.state === 'closed') return;
        chords();
        (hidden ? ac.suspend() : ac.resume()).catch(() => {});
    },
    set(v) { on = v; levels(); chords(); },
    /** step back while a video plays */
    duck(v) { low = v ? .05 : .5; levels(); },
    sea() {
        if (ambient || !boot()) return;
        ambient = { i: 0, next: 0, timer: 0 };
        ac.addEventListener('statechange', chords);
        noise(ac.currentTime, .01, .0002, .01);
        [[420, .055, .09], [900, .024, .13]].forEach(([f, v, r]) => { const s = ac.createBufferSource(), b = ac.createBiquadFilter(), g = ac.createGain(), l = ac.createOscillator(), k = ac.createGain(); s.buffer = nb; s.loop = true; b.type = 'lowpass'; b.frequency.value = f; g.gain.value = v; l.frequency.value = r; k.gain.value = v * .6; l.connect(k); k.connect(g.gain); s.connect(b); b.connect(g); g.connect(wash); s.start(); l.start(); });
        chords();
    },
    play(name) { if (!on || !LIB[name] || !boot()) return; LIB[name](ac.currentTime + .01); }
};
