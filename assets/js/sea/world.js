/**
 * world.js — everything that floats: our ship, two companions, the harbour
 * behind us with a sign for every product, and the monsters ahead.
 *
 * Metres. We sail towards -z; the harbour is at +z. Colours above 1 glow.
 */
import { Builder, M, V, hex, rrect, circle } from './geom.js';

const PI = Math.PI, TAU = PI * 2;
export const FONT = "'Gmarket Sans','Pretendard',sans-serif";
let seed = 21; const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a), pick = a => a[Math.floor(rnd() * a.length)];
const lerp = (a, b, t) => a + (b - a) * t, sst = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
const glow = (h, k = 1) => hex(h).map(v => v * (1 + k));

export function buildWorld(R, APPS) {
    const parts = R.parts = [], picks = []; // picks[n] = key
    const id = key => { let i = picks.indexOf(key); if (i < 0) i = picks.push(key) - 1; return i + 1; };
    const add = (o, fn) => { const b = new Builder(); fn(b); const q = { g: R.mesh(b), m: M.id(), base: o.m || M.id(), on: o.on || null, tex: o.tex, pick: o.pick ? id(o.pick) : 0, sway: o.sway, wave: o.wave, glow: o.glow, cloth: o.cloth, alpha: o.alpha, keep: o.keep, key: o.pick }; parts.push(q); return q; };
    const canvas = (w, h, draw) => { const c = document.createElement('canvas'); c.width = w; c.height = h; const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; draw(g, w, h); const t = R.texture(c); t.redraw = fn => { fn(g, w, h); t.up(); }; return t; };
    const image = src => new Promise(r => { const i = new Image(); i.onload = () => r(i); i.onerror = () => r(null); i.src = src; });

    /* ================= ships ================= */
    // u: stern 0 → bow 1, s: keel 0 → rail 1
    const hullOf = ({ L, W, H, D = 1.6, bow = .4, castle = .3 }) => {
        const w = u => W * (1 - Math.pow(Math.max(0, (u - .42) / .58), 2.3)) * lerp(.76, 1, sst(0, .28, u)), y = u => H * (1 + .38 * Math.pow(u, 3) + castle * (1 - sst(.16, .24, u)) + .1 * Math.pow(1 - u, 3)), z = (u, s) => L * (.5 - u) - bow * L * .32 * Math.pow(s, 1.5) * Math.pow(u, 7) + .05 * L * Math.pow(s, 2) * Math.pow(1 - u, 9);
        return { L, W, H, w, y, z, at: (u, s, side) => [side * w(u) * (1 - Math.pow(1 - s, 2.6)) * lerp(.9, 1.03, s), -D + (y(u) + D) * Math.pow(s, 1.25), z(u, s)] };
    };
    const ship = (b, h, c, { deck = .9, rail = true } = {}) => {
        const n = 30, dy = u => h.y(u) - deck;
        [1, -1].forEach(sd => {
            b.grid((u, s) => h.at(u, s, sd), n, 14, { flip: -sd, col: (u, s) => c.band(u, s) });
            b.col(c.in).grid((u, s) => { const p = h.at(u, 1, sd), q = [sd * h.w(u) * .93, dy(u), h.z(u, .96)]; return V.mix(q, p, s); }, n, 1, {});
            if (rail) b.col(c.rail).tube(Array.from({ length: 25 }, (_, i) => { const p = h.at(i / 24, 1, sd); return [p[0], p[1] + .04, p[2]]; }), h.L * .0052, 6);
        });
        b.grid((u, k) => { const x = (k * 2 - 1) * h.w(u) * .94; return [x, dy(u), h.z(u, .96)]; }, n, 12, { col: (u, k) => Math.floor(k * 12) % 2 ? c.deck : c.deck2 });
        b.col(c.stern).grid((a, s) => { const p = h.at(0, s, 1); return [p[0] * (a * 2 - 1), p[1], p[2] + .02]; }, 6, 10);
        return dy;
    };
    const mast = (b, x, y, z, H, r, col) => b.col(col).cyl(x, y, z, r, H, r * .55, 10);
    /** a filled sail hanging from a yard; belly blows towards -z */
    const sail = (b, x, y, z, w0, w1, h, belly, brace, o = {}) => { b.push().at(x, y, z).ry(brace); b.grid((u, v) => { const w = lerp(w0, w1, Math.pow(v, .8)), k = Math.sin(PI * Math.min(1, v * .92 + .04)) * Math.sin(PI * (u * .86 + .07)); return [(u - .5) * w, -v * h - .06 * h * Math.sin(PI * u) * (v > .5 ? -(v - .5) * 2 : 0), -belly * k]; }, 18, 14, { flip: -1, uv: (u, v) => [u, v], ...o }); b.pop(); };
    const yard = (b, x, y, z, w, r, brace, col) => { b.push().at(x, y, z).ry(brace).rz(PI / 2).col(col).cyl(0, -w / 2, 0, r * .6, w, r * .6, 8).pop(); };
    const lamp = (b, x, y, z, k = 1) => { b.col('#20160f').cyl(x, y + .26 * k, z, .13 * k, .07 * k, .05 * k, 8).cyl(x, y - .04 * k, z, .1 * k, .05 * k, .1 * k, 8); b.col(glow('#ffcf7a', .95)).cyl(x, y, z, .09 * k, .26 * k, .1 * k, 8); };

    /* ---------- ours ---------- */
    const me = { m: M.id() }, H0 = hullOf({ L: 27, W: 3.7, H: 3.1, castle: 0, bow: .5 }), WOOD = '#7a4a36', DARK = '#3b2230', PLANK = '#a26a48', PL2 = '#8d5a3e', GOLD = '#e9b75c', DY = 2.2;
    const jib = canvas(512, 512, (g, w, h) => { g.fillStyle = '#f6ecdf'; g.fillRect(0, 0, w, h); });
    const sailTex = canvas(1024, 900, (g, w, h) => {
        g.fillStyle = '#f7efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#e6d8cf'; for (let i = 1; i < 8; i++) g.fillRect(w * i / 8 - 2, 0, 4, h);
        g.fillStyle = '#1a1630'; g.font = `700 330px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('팀', w * .25, h * .5); g.fillText('혁', w * .75, h * .5);
    });
    add({ on: me, pick: 'me' }, b => {
        ship(b, H0, { band: (u, s) => s > .93 ? hex(GOLD) : s > .8 ? hex('#2c2350') : s > .74 ? hex(GOLD) : s < .42 ? hex('#2a1b33') : hex(Math.floor(s * 26) % 2 ? WOOD : '#6d4031'), in: WOOD, rail: GOLD, deck: PLANK, deck2: PL2, stern: '#8a4b52' });
        // stern windows
        [-1.5, 0, 1.5].forEach(x => { b.col(GOLD).box(x, 1.05, H0.z(0, .7) + .05, .95, 1.05, .1); b.col(glow('#ffc56b', .9)).box(x, 1.17, H0.z(0, .7) + .1, .7, .8, .06); });
        mast(b, 0, DY, -1.6, 17, .24, DARK); mast(b, 0, DY + .3, -8.6, 13, .19, DARK);
        b.push().at(0, 3.9, -15.2).rx(-PI / 2 + .3).col(DARK).cyl(0, -1.5, 0, .19, 7, .07, 10).pop();
        yard(b, 0, 17.6, -1.75, 8.6, .15, .1, DARK); yard(b, 0, 10.6, -1.75, 9.6, .13, .1, DARK); yard(b, 0, 13.6, -8.7, 6.4, .12, .1, DARK);
        // shrouds, thin and black: they frame the view
        [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) b.col('#171024').tube([[s * .15, 14.6, -1.6], [s * H0.w(.5 + i * .025) * .98, 3.1, -1.5 + i * -1]], .015, 4); for (let k = 0; k < 9; k++) { const t = .08 + k * .095, X = lerp(3.6, .15, t), Y = lerp(3.1, 14.6, t); b.tube([[s * X, Y, lerp(-1.5, -1.6, t)], [s * X, Y, lerp(-3.5, -1.6, t)]], .009, 3); } });
        b.col('#171024').tube([[0, 18.6, -1.6], [0, 15, -8.6]], .02, 4).tube([[0, 15, -8.6], [0, 5.9, -21.6]], .02, 4).tube([[0, 10.5, -8.6], [0, 5.3, -19.3]], .02, 4).tube([[0, 18.6, -1.6], [-2.3, 3.4, 14]], .02, 4);
        // deck things
        b.col('#80503a'); [[-2.7, -2.3], [-2.2, -3], [2.6, -4.6]].forEach(([x, z]) => { b.col('#80503a').lathe(x, DY, z, [[0, 0], [.27, 0], [.35, .42], [.28, .84], [0, .84]], 12); b.col(GOLD).lathe(x, DY, z, [[.325, .24], [.34, .28], [.343, .3]], 12).lathe(x, DY, z, [[.335, .56], [.325, .6]], 12); });
        [-1, 1].forEach(s => { b.push().at(s * 2.55, DY, -7).ry(s * -PI / 2).col('#251a2c').box(0, 0, 0, .7, .34, .9); b.col('#2b2a3c').push().at(0, .52, -.35).rx(PI / 2 - .08).cyl(0, 0, 0, .19, 1.5, .14, 12).pop().pop(); });
        lamp(b, .36, 5.3, -1.6, 1.5); [-1, 1].forEach(s => { b.col(DARK).cyl(s * 3.02, 3.0, 5.2, .04, 1.2, .03, 6); lamp(b, s * 3.02, 4.25, 5.2, 1.3); });
        b.col(DARK).cyl(2.3, 3.6, 14, .05, 1.3, .04, 6); lamp(b, 2.3, 4.95, 14, 2);
    });
    add({ on: me, pick: 'me', tex: sailTex, cloth: 1 }, b => { b.col('#ffffff'); sail(b, 0, 17.5, -1.8, 8.2, 9.2, 6.6, 1.7, .1); });
    add({ on: me, pick: 'me', tex: jib, cloth: 1 }, b => { b.col('#ffffff'); sail(b, 0, 13.5, -8.8, 6, 6.8, 3.3, 1, .1); [[[0, 14.4, -9], [0, 6.2, -20.6], [.5, 6.6, -10.4], .8]].forEach(([a, c, d, k]) => b.grid((u, v) => { const p = V.mix(V.mix(a, c, u), d, v * (1 - 0)); const q = V.mix(a, c, u), w = V.mix(a, d, u); const r = V.mix(w, q, v); return [r[0] + Math.sin(PI * v) * k * u, r[1], r[2]]; }, 12, 8)); });
    const flagTex = canvas(256, 160, (g, w, h) => { g.fillStyle = '#e2394d'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 92px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('팀혁', w / 2, h / 2 + 4); });
    add({ on: me, tex: flagTex, cloth: 1, wave: [.4, 7, 4, 0], m: M.mul(M.t(0, 19, -1.6), M.ry(PI * .42)) }, b => b.col('#ffffff').cloth(1.35, .4, 0, 2.6, 1.5, 14, 6));

    const sz = y => H0.z(0, Math.pow((y + 1.6) / (H0.y(0) + 1.6), .8)) + .07;
    const nameTex = canvas(512, 128, (g, w, h) => { g.fillStyle = '#2c2350'; g.fillRect(0, 0, w, h); g.strokeStyle = '#e9b75c'; g.lineWidth = 10; g.strokeRect(8, 8, w - 16, h - 16); g.fillStyle = '#ffd98a'; g.font = `700 78px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('팀혁호', w / 2, h / 2 + 6); });
    add({ on: me, pick: 'me', tex: nameTex, glow: .7 }, b => b.col('#ffffff').quad([-1.5, 2.3, sz(2.3)], [1.5, 2.3, sz(2.3)], [1.5, 3.05, sz(3.05)], [-1.5, 3.05, sz(3.05)]));

    // the helm turns under your hands
    const wheel = add({ on: me, pick: 'wheel' }, b => { b.col('#8f5638').ring(0, 0, 0, .5, .045, 0, TAU, 32, 8).col(GOLD).ring(0, 0, .02, .5, .02, 0, TAU, 32, 6).col('#8f5638'); for (let i = 0; i < 8; i++) b.push().rz(i * PI / 4).cyl(0, .06, 0, .028, .62, .022, 7).col('#a96b45').cyl(0, .57, 0, .03, .17, .022, 7).col('#8f5638').pop(); b.push().rx(PI / 2).col(GOLD).cyl(0, -.07, 0, .12, .16, .09, 14).pop(); });
    add({ on: me, pick: 'wheel' }, b => { b.col('#5e382c').box(0, DY, 4.72, .3, .62, .26).box(0, DY, 4.72, .54, .12, .46); b.col(GOLD).box(0, DY + .62, 4.72, .36, .06, .3); });

    // the computer: a warm old monitor lashed to a crate
    const tall = innerWidth < innerHeight * .85, PCX = tall ? .8 : 1.3, screen = canvas(1024, 704, (g, w, h) => { g.fillStyle = '#0c1020'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 90px ${FONT}`; g.textAlign = 'center'; g.fillText('TEAMHYEOK', w / 2, h / 2); });
    const pcM = M.mul(M.t(PCX, DY, tall ? 2.7 : 3.55), M.ry(tall ? -.2 : -.34));
    add({ on: me, pick: 'pc', m: pcM }, b => {
        b.col('#80503a').box(0, 0, 0, 1.3, .74, .8); [-.36, 0, .36].forEach(y => b.col('#5e382c').box(0, .34 + y * .8, .405, 1.34, .05, .03)); [-.6, .6].forEach(x => b.col('#5e382c').box(x, 0, .41, .09, .74, .03));
        b.col('#d8cbb4').box(0, .74, -.06, .62, .08, .46).box(0, .82, -.1, .3, .07, .3); b.fuse(k => k.col('#e8dcc6').push().at(0, 1.2, -.1).slab(rrect(.98, .74, .06), .46).pop()); b.col('#d8cbb4').push().at(0, 1.22, -.42).slab(rrect(.7, .52, .08), .3).pop();
        b.col('#2a2536').push().at(0, 1.225, .125).slab(rrect(.84, .6, .05), .03).pop(); b.col(glow('#8dffb0', .9)).box(.4, .885, .133, .03, .022, .02);
        b.col('#e8dcc6').push().at(-.06, .74, .27).rx(.1).box(0, 0, 0, .66, .035, .2); for (let r = 0; r < 4; r++) for (let k = 0; k < 11; k++) b.col(r === 3 && k > 2 && k < 8 ? '#fffaf0' : '#cfc0a6').box(-.28 + k * .056, .035, -.07 + r * .045, .046, .014, .036); b.pop();
        b.fuse(k => k.col('#e8dcc6').ball(.43, .755, .28, .045, .03, .065, 10)); b.col('#f4efe6').cyl(-.52, .74, .1, .05, .11, .055, 12);
    });
    const pcScreen = add({ on: me, pick: 'pc', m: pcM, tex: screen, glow: .92 }, b => b.col('#ffffff').quad([-.385, .955, .145], [.385, .955, .145], [.385, 1.49, .145], [-.385, 1.49, .145]));

    /* ---------- three things of our own on deck: a guitar, a television, a notice board ---------- */
    const guitarM = M.mul(tall ? M.t(-1.95, DY, -.3) : M.t(-2.42, DY, -.1), M.ry(tall ? .2 : .3));
    add({ on: me, pick: 'guitar', m: guitarM }, b => {
        const body = []; for (let i = 0; i < 44; i++) { const a = i / 44 * TAU, k = .5 - Math.cos(a) * .5, w = Math.pow(Math.max(0, Math.sin(PI * k)), .55) * (.235 - .055 * sst(.3, .8, k) - .05 * Math.exp(-Math.pow((k - .58) / .13, 2))); body.push([(a < PI ? 1 : -1) * w, k * .62]); }
        b.col('#3b2230').tube([[-.2, 0, .22], [0, .12, -.02], [.2, 0, .22]], .018, 5).tube([[0, .12, -.02], [0, .62, -.2]], .018, 5);
        b.push().at(0, .1, .06).rx(-.16); b.col('#8a4328').slab(body, .15); b.push().at(0, .008, .078).sc(.965, .975, 1).col('#e9a14f').slab(body, .012).pop();
        b.col('#5a2c1e').push().at(0, .385, .085).rx(PI / 2).cyl(0, 0, 0, .082, .008, .082, 24).pop(); b.col('#170f18').push().at(0, .385, .09).rx(PI / 2).cyl(0, 0, 0, .066, .008, .066, 24).pop();
        b.col('#3b2230').box(0, .15, .095, .2, .035, .02).box(0, .46, .098, .062, .78, .026); b.col('#d8cbb4'); for (let i = 0; i < 9; i++) b.box(0, .66 + i * .063 - i * i * .0006, .113, .06, .006, .004);
        b.col('#8a4328').push().at(0, 1.33, .085).rx(-.12).slab(rrect(.1, .19, .02), .028).pop(); [-1, 1].forEach(q => [0, 1, 2].forEach(i => b.col('#f4efe6').ball(q * .068, 1.275 + i * .055, .08, .017, .013, .012, 8)));
        b.col('#fff3d8'); for (let i = 0; i < 6; i++) { const x = (i - 2.5) * .0088; b.tube([[x * 1.5, .16, .112], [x, 1.25, .118]], .0016, 3); } b.pop();
    });
    const tvM = M.mul(tall ? M.t(-1.22, DY, -.5) : M.t(-1.5, DY, -.15), M.ry(tall ? .12 : .2));
    const tvTex = canvas(640, 480, (g, w, h) => { g.fillStyle = '#1b2036'; g.fillRect(0, 0, w, h); g.fillStyle = '#fff'; g.font = `700 78px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('STOPFUSS', w / 2, h / 2); });
    add({ on: me, pick: 'tv', m: tvM }, b => {
        b.col('#80503a').box(0, 0, 0, 1, .46, .62); [.06, .23, .4].forEach(y => b.col('#5e382c').box(0, y, .315, 1.03, .035, .025));
        b.fuse(k => k.col('#d8503f').push().at(0, .85, 0).slab(rrect(1.06, .76, .1), .5).pop()); b.fuse(k => k.col('#f6e7cb').push().at(0, .85, .25).slab(rrect(.98, .68, .07), .03).pop());
        b.col('#221a2c').push().at(-.1, .85, .268).slab(rrect(.72, .57, .08), .02).pop(); [.98, .8].forEach(y => { b.col('#3b2230').push().at(.375, y, .27).rx(PI / 2).cyl(0, 0, 0, .055, .04, .05, 16).pop(); b.col('#f6e7cb').box(.375, y - .005, .312, .012, .05, .006); }); b.col('#3b2230'); [0, 1, 2].forEach(i => b.box(.375, .6 + i * .035, .268, .13, .014, .01));
        b.col('#2a2536').ball(0, 1.24, -.05, .1, .05, .1, 12); [[-.42, 1.82], [.36, 1.88]].forEach(([x, y]) => { b.col('#cfc7d8').tube([[0, 1.25, -.05], [x, y, -.1]], .011, 5); b.col('#ffd98a').ball(x, y, -.1, .028, .028, .028, 8); });
    });
    add({ on: me, pick: 'tv', m: tvM, tex: tvTex, glow: .95 }, b => b.col('#ffffff').quad([-.43, .595, .282], [.23, .595, .282], [.23, 1.105, .282], [-.43, 1.105, .282]));
    const boardM = M.t(0, tall ? 3.95 : 3.42, -1.3), boardTex = canvas(1024, 640, (g, w, h) => { g.fillStyle = '#f7efe4'; g.fillRect(0, 0, w, h); });
    add({ on: me, pick: 'board', m: boardM }, b => { b.col('#5e382c').box(0, -.04, -.03, 1.84, 1.18, .06); b.col(GOLD); [[-.86, .02], [.86, .02], [-.86, 1.08], [.86, 1.08]].forEach(([x, y]) => b.ball(x, y, .02, .028, .028, .02, 8)); b.col('#171024').tube([[-.8, 1.13, 0], [0, 1.5, .02], [.8, 1.13, 0]], .014, 5); });
    add({ on: me, pick: 'board', m: boardM, tex: boardTex, glow: .78 }, b => b.col('#ffffff').quad([-.84, .02, .012], [.84, .02, .012], [.84, 1.07, .012], [-.84, 1.07, .012]));
    /** the board only ever knows public Instagram numbers (assets/data/insta.json) */
    const drawBoard = d => boardTex.redraw((g, w, h) => {
        g.fillStyle = '#f7efe4'; g.fillRect(0, 0, w, h); g.fillStyle = '#1a1630'; g.textBaseline = 'alphabetic'; g.textAlign = 'left'; g.font = `700 54px ${FONT}`; g.fillText('인스타 성과판', 56, 96); g.font = `700 150px ${FONT}`; const n = d.followers.toLocaleString('ko-KR'); g.fillText(n, 50, 250); const x = 50 + g.measureText(n).width + 24; g.font = `700 46px ${FONT}`; g.fillText('팔로워', x, 248);
        const top = d.apps.slice(0, 4), m = top[0].followers; top.forEach((a, i) => { const y = 316 + i * 78; g.fillStyle = '#1a1630'; g.font = `700 42px ${FONT}`; g.fillText(a.name, 56, y + 42); g.fillStyle = '#4a50c8'; g.fillRect(290, y + 8, Math.max(6, 470 * a.followers / m), 40); g.fillStyle = '#1a1630'; g.fillText(a.followers.toLocaleString('ko-KR'), 290 + 470 * a.followers / m + 18, y + 43); });
    });

    // the ship's cat
    const cat = { m: M.id() }, ORANGE = '#f08a4b';
    const catM = M.mul(M.t(-1.62, DY + .82, 3.7), M.ry(.62)); add({ on: me }, b => { b.col('#80503a').lathe(-1.62, DY, 3.7, [[0, 0], [.3, 0], [.38, .42], [.31, .82], [0, .82]], 14); b.col(GOLD).lathe(-1.62, DY, 3.7, [[.35, .24], [.37, .3]], 14).lathe(-1.62, DY, 3.7, [[.365, .54], [.35, .6]], 14); });
    const catB = add({ on: me, pick: 'cat', m: catM }, b => { b.fuse(k => { k.col(ORANGE).lathe(0, 0, 0, [[0, 0], [.15, .01], [.165, .1], [.13, .24], [.085, .33], [0, .36]], 18); k.col('#fff3e4').ball(0, .17, .07, .085, .13, .07, 12); [-1, 1].forEach(s => { k.col(ORANGE).ball(s * .1, .07, .04, .075, .085, .11, 12); k.col('#fff3e4').ball(s * .05, .025, .15, .035, .028, .05, 10); }); }); });
    const catH = add({ on: me, pick: 'cat', m: M.mul(catM, M.t(0, .4, .02)) }, b => { b.fuse(k => { k.col(ORANGE).ball(0, .05, 0, .135, .115, .118, 18); k.col('#fff3e4').ball(0, .015, .075, .06, .045, .055, 12); }); [-1, 1].forEach(s => { b.col(ORANGE).push().at(s * .075, .125, 0).rz(-s * .28).cyl(0, 0, 0, .05, .1, .004, 4).pop(); b.col('#1b1622').ball(s * .055, .065, .1, .021, .026, .018, 10); b.col('#fff').ball(s * .048, .074, .117, .007, .007, .005, 6); }); b.col('#d9576a').ball(0, .035, .126, .011, .008, .008, 6); });
    add({ on: me, pick: 'cat', m: catM, wave: [.06, 3, 2.4, 1] }, b => b.col(ORANGE).tube([[.1, .04, -.1], [.22, .05, -.13], [.29, .13, -.12], [.27, .24, -.12], [.31, .3, -.12]], t => .032 - t * .012, 8));

    /* ---------- the frog pirates (our own frog) ---------- */
    const frog = { m: M.id(), pos: [70, 0, -104], yaw: .16, size: [5.6, 44, 9] }, HF = hullOf({ L: 44, W: 5.8, H: 6.4, D: 2.4, castle: .55, bow: .55 });
    const frogFace = (g, x, y, s) => { // a one-eyed frog captain, bones behind
        g.save(); g.translate(x, y); g.scale(s, s); g.lineJoin = g.lineCap = 'round';
        const bone = a => { g.save(); g.rotate(a); g.strokeStyle = '#fff8e8'; g.lineWidth = 34; g.beginPath(); g.moveTo(-230, 0); g.lineTo(230, 0); g.stroke(); g.fillStyle = '#fff8e8'; [-1, 1].forEach(k => [-1, 1].forEach(j => { g.beginPath(); g.arc(k * 240, j * 22, 28, 0, TAU); g.fill(); })); g.restore(); }; bone(.52); bone(-.52);
        g.strokeStyle = '#10131f'; g.lineWidth = 16; g.fillStyle = '#54c452';
        g.beginPath(); g.moveTo(-160, 30); g.bezierCurveTo(-175, -60, -140, -96, -128, -104); g.bezierCurveTo(-136, -170, -40, -186, -28, -112); g.lineTo(28, -112); g.bezierCurveTo(40, -186, 136, -170, 128, -104); g.bezierCurveTo(140, -96, 175, -60, 160, 30); g.bezierCurveTo(150, 130, -150, 130, -160, 30); g.closePath(); g.stroke(); g.fill();
        g.fillStyle = '#fff'; g.beginPath(); g.arc(-80, -112, 42, 0, TAU); g.fill(); g.lineWidth = 10; g.stroke(); g.fillStyle = '#10131f'; g.beginPath(); g.arc(-70, -106, 20, 0, TAU); g.fill();
        g.lineWidth = 14; g.beginPath(); g.moveTo(-150, -34); g.lineTo(150, -168); g.stroke(); g.beginPath(); g.ellipse(82, -112, 48, 42, -.3, 0, TAU); g.fill();
        g.lineWidth = 13; g.beginPath(); g.moveTo(-112, 22); g.quadraticCurveTo(0, 104, 112, 22); g.stroke(); g.fillStyle = '#ffd34d'; g.beginPath(); g.rect(20, 56, 24, 22); g.fill(); g.lineWidth = 7; g.stroke(); g.fillStyle = '#10131f'; [-14, 14].forEach(k => { g.beginPath(); g.arc(k, -34, 6, 0, TAU); g.fill(); });
        g.fillStyle = '#ff9d8a'; [-116, 116].forEach(k => { g.beginPath(); g.ellipse(k, -4, 20, 12, 0, 0, TAU); g.fill(); }); g.restore();
    };
    const frogTex = canvas(1024, 900, (g, w, h) => { g.fillStyle = '#241a3a'; g.fillRect(0, 0, w, h); g.fillStyle = '#1b1330'; for (let i = 0; i < 8; i += 2) g.fillRect(i * w / 8, 0, w / 8, h); frogFace(g, w / 2, h * .52, 1.42); });
    const lime = canvas(256, 256, (g, w, h) => { for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#241a3a' : '#5cc653'; g.fillRect(i * 32, 0, 32, h); } });
    add({ on: frog, pick: 'frog' }, b => {
        ship(b, HF, { band: (u, s) => s > .94 ? hex('#ffd34d') : s > .82 ? hex('#1f5f3f') : s > .79 ? hex('#ffd34d') : s < .4 ? hex('#1c1b33') : hex(Math.floor(s * 24) % 2 ? '#3f9a4c' : '#37884a'), in: '#4a3140', rail: '#ffd34d', deck: '#9a6547', deck2: '#875640', stern: '#2c6d46' }, { deck: 1.3 });
        for (let i = 0; i < 6; i++) { const u = .28 + i * .085; [-1, 1].forEach(s => { const p = HF.at(u, .66, s); b.col('#ffd34d').box(p[0], p[1] - .55, p[2], .3, 1.1, 1.2); b.col('#15101f').push().at(p[0] + s * .1, p[1], p[2]).rz(-s * PI / 2).cyl(0, 0, 0, .34, 1.1, .3, 10).pop(); }); }
        [-2.4, 0, 2.4].forEach(x => { b.col('#ffd34d').box(x, 4.4, HF.z(0, .75) + .1, 1.6, 1.7, .2); b.col(glow('#ffd27a', .9)).box(x, 4.6, HF.z(0, .75) + .2, 1.2, 1.3, .1); });
        [[-1, 30, .42], [-13.5, 24, .34], [12, 20, .3]].forEach(([z, h, r]) => mast(b, 0, 4.6, z, h, r, '#2b1c2e'));
        [[33, 11, -1], [23.6, 16, -1], [13.4, 18, -1], [26.4, 9, -13.5], [18.4, 12.5, -13.5], [10.6, 14, -13.5], [23, 7, 12], [16, 9.5, 12]].forEach(([y, w, z]) => yard(b, 0, y, z - .5, w, .3, -.32, '#2b1c2e'));
        b.push().at(0, 8.6, -25).rx(-PI / 2 + .36).col('#2b1c2e').cyl(0, -4, 0, .36, 13, .12, 10).pop();
        // figurehead: a small golden frog
        b.fuse(k => k.col('#ffd34d').ball(0, 7.6, -28.6, 1.3, 1, 1.4, 14).ball(-.75, 8.6, -29, .5, .5, .5, 10).ball(.75, 8.6, -29, .5, .5, .5, 10));
        b.col('#171024'); [[-1, 32], [-13.5, 25]].forEach(([z, y]) => [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) b.tube([[0, y, z], [s * 5.4, 6.4, z + 1 + i * 1.6]], .05, 3); })); b.tube([[0, 28, -13.5], [0, 12.3, -36]], .06, 3).tube([[0, 34, -1], [0, 28, -13.5]], .06, 3);
        lamp(b, 0, 10.6, 21.6, 5); [-1, 1].forEach(s => lamp(b, s * 4, 9.8, 20.6, 3));
    });
    add({ on: frog, pick: 'frog', tex: frogTex, cloth: 1 }, b => { b.col('#ffffff'); sail(b, 0, 23.4, -1.6, 15.4, 17.6, 9.8, 2.6, -.32); });
    add({ on: frog, pick: 'frog', tex: lime, cloth: 1 }, b => { b.col('#ffffff'); sail(b, 0, 32.8, -1.6, 10.6, 15.2, 8.8, 2, -.32); sail(b, 0, 26.2, -14.1, 8.6, 12, 7.4, 1.6, -.32); sail(b, 0, 18.2, -14.1, 12, 13.6, 7.4, 1.9, -.32); sail(b, 0, 22.8, 11.5, 6.8, 9.2, 6.4, 1.4, -.32); sail(b, 0, 15.8, 11.5, 9.2, 10.4, 5, 1.2, -.32); });
    const frogFlag = canvas(512, 320, (g, w, h) => { g.fillStyle = '#17112a'; g.fillRect(0, 0, w, h); frogFace(g, w / 2, h * .55, .52); });
    add({ on: frog, pick: 'frog', tex: frogFlag, cloth: 1, wave: [1, 7, 4, 0], m: M.mul(M.t(0, 38.4, -1), M.ry(-.3)) }, b => b.col('#ffffff').cloth(4, 0, 0, 7.6, 4.8, 16, 6));

    /* ---------- the ship of the 유술가들 ---------- */
    const yusul = { m: M.id(), pos: [-134, 0, -172], yaw: -.16, size: [6.6, 52, 8] }, HY = hullOf({ L: 52, W: 6.6, H: 6.6, D: 2.6, castle: .35, bow: .5 });
    // the logo: a black belt with two red bars
    const belt = (g, x, y, w, h) => { const q = g.createLinearGradient(0, y, 0, y + h); q.addColorStop(0, '#2a2c34'); q.addColorStop(.5, '#15161b'); q.addColorStop(1, '#0c0d11'); g.fillStyle = q; g.fillRect(x, y, w, h); g.fillStyle = '#dc2626'; g.fillRect(x + w * .6, y, w * .07, h); g.fillRect(x + w * .71, y, w * .07, h); };
    const yTex = canvas(1024, 900, (g, w, h) => { g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h); g.fillStyle = '#e2ddd6'; for (let i = 1; i < 6; i++) g.fillRect(0, h * i / 6, w, 5); belt(g, 0, h * .2, w, h * .27); g.fillStyle = '#15161b'; g.font = `700 206px ${FONT}`; g.textAlign = 'center'; g.textBaseline = 'middle'; g.fillText('유술가들', w / 2, h * .7); });
    const yPlain = canvas(512, 512, (g, w, h) => { g.fillStyle = '#f7f4ee'; g.fillRect(0, 0, w, h); belt(g, 0, h * .4, w, h * .22); });
    add({ on: yusul, pick: 'yusulga' }, b => {
        ship(b, HY, { band: (u, s) => s > .95 ? hex('#f2efe8') : s > .74 ? (u > .66 && u < .69 || u > .71 && u < .74 ? hex('#dc2626') : hex('#121318')) : s < .4 ? hex('#1a1b2c') : hex(Math.floor(s * 24) % 2 ? '#e9e4da' : '#ddd6ca'), in: '#3a3038', rail: '#f2efe8', deck: '#a77450', deck2: '#946445', stern: '#d8d0c4' }, { deck: 1.4 });
        [[-2, 34, .46], [-17, 27, .38], [13, 22, .34]].forEach(([z, h, r]) => mast(b, 0, 4.6, z, h, r, '#1b1a24')); [[37, 13, -2], [25.6, 20, -2], [28, 11, -17], [18.6, 15.6, -17], [24.6, 9, 13], [16, 12.6, 13]].forEach(([y, w, z]) => yard(b, 0, y, z - .5, w, .32, .34, '#1b1a24'));
        b.push().at(0, 8.4, -29).rx(-PI / 2 + .34).col('#1b1a24').cyl(0, -4, 0, .4, 13, .14, 10).pop();
        // the belt is tied in a knot at the bow
        b.col('#121318').push().at(0, 6.6, HY.z(1, .8) - .2).ball(0, 0, 0, 1.1, .9, .8, 12); [-1, 1].forEach(s => b.push().rz(s * .5).box(s * 1.1, -3.6, 0, .9, 3.5, .3).col('#dc2626').box(s * 1.1, -3, .02, .94, .5, .32).col('#121318').pop()); b.pop();
        b.col('#171024'); [[-2, 36], [-17, 29]].forEach(([z, y]) => [-1, 1].forEach(s => { for (let i = 0; i < 3; i++) b.tube([[0, y, z], [s * 6, 7, z + 1 + i * 1.8]], .06, 3); })); [-2, 0, 2].forEach(x => { b.col('#121318').box(x * 1.3, 4.2, HY.z(0, .75) + .1, 1.7, 1.8, .2); b.col(glow('#ffe0a0', .9)).box(x * 1.3, 4.4, HY.z(0, .75) + .2, 1.3, 1.4, .1); }); lamp(b, 0, 9.4, 25.4, 5);
    });
    add({ on: yusul, pick: 'yusulga', tex: yTex, cloth: 1 }, b => { b.col('#ffffff'); sail(b, 0, 25.4, -2.6, 19.4, 21.4, 13.6, 3, .34); });
    add({ on: yusul, pick: 'yusulga', tex: yPlain, cloth: 1 }, b => { b.col('#ffffff'); sail(b, 0, 36.8, -2.6, 12.4, 18.6, 10.6, 2.2, .34); sail(b, 0, 27.8, -17.6, 10.4, 15, 8.6, 2, .34); sail(b, 0, 18.4, -17.6, 15, 16.6, 9, 2.2, .34); sail(b, 0, 24.4, 12.4, 8.6, 12, 8, 1.6, .34); sail(b, 0, 15.8, 12.4, 12, 13, 6.4, 1.4, .34); });

    /* ================= the harbour ================= */
    const HZ = 255, signs = {}, wallC = ['#f3dcc0', '#e7c3a8', '#d9d2e6', '#c7d6e8', '#f0e4d2', '#d8a48e', '#b9c9c4'], roofC = ['#c5513f', '#3c5c8f', '#7b3f66', '#2f6d6a', '#d98a3d', '#4b4a86'];
    const house = (b, x, y, z, w, h, d, rc = pick(roofC), wc = pick(wallC), rot = 0) => {
        b.push().at(x, y, z).ry(rot); b.col(wc).box(0, 0, 0, w, h, d); if (rnd() < .78) b.col(rc).roof(0, h, 0, w * 1.12, w * .3 + rr(0, 1), d * 1.14); else b.col('#5b4a5e').box(0, h, 0, w * 1.06, .5, d * 1.06);
        const nx = Math.max(1, Math.round(w / 3)), ny = Math.max(1, Math.floor(h / 3.4)); for (let i = 0; i < nx; i++) for (let j = 0; j < ny; j++) { const X = (i + .5) / nx * w - w / 2, Y = 1 + j * 3.3, on = rnd() < .72; b.col('#5a4152').box(X, Y - .12, -d / 2 - .03, 1.5, 2.05, .12); b.col(on ? glow(pick(['#ffc873', '#ffb45e', '#ffdf9c']), .85) : hex('#41406e')).box(X, Y, -d / 2 - .1, 1.2, 1.8, .1); }
        if (rnd() < .4) b.col('#8a5a52').box(w * .28, h, d * .1, 1, w * .3 + 2, 1); b.pop();
    };
    add({ pick: 'harbor' }, b => {
        // terraces of stone, closing in as they climb
        for (let k = 0; k < 6; k++) { const w = 236 - k * 26, y = 2.4 + k * 8.4, z0 = HZ + (k ? 10 + (k - 1) * 17 + 17 : 0), d = 120 - k * 14; b.col(k % 2 ? '#8b7596' : '#9b8199').grid((u, v) => { const a = lerp(-1, 1, u); return [a * w / 2, lerp(k ? y - 8.6 : -4, y, v), z0 + Math.pow(Math.abs(a), 2.6) * 46]; }, 40, 3); b.col(k % 2 ? '#7a9a72' : '#c7ae98').grid((u, v) => { const a = lerp(-1, 1, u); return [a * w / 2, y, z0 + Math.pow(Math.abs(a), 2.6) * 46 + v * d]; }, 40, 2); }
        b.col('#5e6f86').grid((u, v) => { const a = lerp(-1, 1, u); return [a * 250, 40 + 58 * Math.exp(-a * a * 5) * v + 18 * Math.sin(a * 9) * v * (1 - Math.abs(a)) - 46 * (1 - v), HZ + 128 + v * 70]; }, 44, 8);
        // quay
        for (let i = -9; i <= 9; i++) { b.col('#5b4152').cyl(i * 11.5, -3, HZ - 1 + Math.pow(Math.abs(i * 11.5 / 118), 2.6) * 46, .6, 6.4, .6, 8); }
        [-62, -18, 26, 70].forEach((x, i) => { b.col('#8a6048').box(x, 1.2, HZ - 14, 5, .5, 34); for (let k = 0; k < 4; k++) [-1, 1].forEach(s => b.col('#5b4152').cyl(x + s * 2.3, -3, HZ - 28 + k * 9, .3, 5.6, .3, 6)); lamp(b, x + 2, 5.2, HZ - 29, 4); b.col('#3a2a38').cyl(x + 2, 1.6, HZ - 29, .14, 3.8, .1, 6); });
    });
    /* signs: a board for each product, drawn on one picture */
    const list = APPS.filter(a => a.slug !== 'yusulga').concat(APPS.filter(a => a.slug === 'yusulga')), COL = 4, CW = 512, CH = 256, ROW = Math.ceil(list.length / COL);
    const TINT = { yesulgadeul: ['#f4e3c4', '#2b2036'], 'kkangtong-phone': ['#e9e6dd', '#26242a'], hyeokmyeonggadeul: ['#d8342c', '#fff4e4'], sajupinggye: ['#5a3fa0', '#ffe7a3'], 'study-timer': ['#ffd45c', '#33230f'], 'sowa-filter': ['#ff8fa8', '#3a1020'], yusulga: ['#15161b', '#f7f4ee'], 'ppallae-mystery': ['#2f6f9e', '#eaf8ff'], 'please-sleep': ['#20264f', '#ffe9a8'], donelog: ['#ffe14d', '#3a2a08'], 'self-affirm': ['#4f9d62', '#f2fff0'], 'nyangnyang-tuner': ['#ff9a4d', '#3a1c08'], geuljaengideul: ['#f7f1e3', '#3b2b20'], jomooljomool: ['#ffb3d1', '#5a1838'], 'sojung-filter': ['#bfe3ff', '#1c2c55'], dare30: ['#ff6a4d', '#fff5ec'], 'aeiou-kr': ['#3d57d6', '#ffffff'], 'aeiou-jp': ['#ffffff', '#c1272d'], jiujitsu: ['#e8e3d8', '#1c3d7a'], 'black-white-chef': ['#1b1b1f', '#ffffff'] };
    const icons = {}, drawSigns = (g, w, h) => {
        g.clearRect(0, 0, w, h); list.forEach((a, i) => {
            const x = i % COL * CW, y = Math.floor(i / COL) * CH, [bg, fg] = TINT[a.slug] || ['#fff', '#222']; g.fillStyle = bg; g.fillRect(x, y, CW, CH); g.strokeStyle = fg; g.globalAlpha = .9; g.lineWidth = 7; g.strokeRect(x + 14, y + 14, CW - 28, CH - 28); g.globalAlpha = 1;
            const s = 132, ix = x + 36, iy = y + (CH - s) / 2; if (icons[a.slug]) { g.save(); g.beginPath(); g.roundRect(ix, iy, s, s, 28); g.clip(); g.drawImage(icons[a.slug], ix, iy, s, s); g.restore(); }
            const name = a.slug === 'jiujitsu' ? '주짓수 대회' : a.name, tx = ix + s + 22, tw = x + CW - 34 - tx, words = name.length > 6 && name.includes(' ') ? (n => { const p = n.split(' '), m = Math.ceil(p.length / 2); return [p.slice(0, m).join(' '), p.slice(m).join(' ')]; })(name) : [name];
            let f = 84; g.font = `700 ${f}px ${FONT}`; const mw = Math.max(...words.map(t => g.measureText(t).width)); f = Math.min(f, f * tw / mw, words.length > 1 ? 66 : 84); g.font = `700 ${f}px ${FONT}`; g.fillStyle = fg; g.textAlign = 'center'; g.textBaseline = 'middle'; words.forEach((t, k) => g.fillText(t, tx + tw / 2, y + CH / 2 + 5 + (k - (words.length - 1) / 2) * f * 1.14));
        });
    };
    const signTex = canvas(COL * CW, ROW * CH, drawSigns);
    // where the shops stand: rows climbing the hill, tight at the front
    const rows = [[6, 0, 15.8], [5, 2, 17.4], [5, 3, 16.4], [4, 4, 16.8]], order = ['nyangnyang-tuner', 'sowa-filter', 'yesulgadeul', 'jomooljomool', 'kkangtong-phone', 'study-timer', 'hyeokmyeonggadeul', 'sajupinggye', 'yusulga', 'self-affirm', 'donelog', 'please-sleep', 'geuljaengideul', 'ppallae-mystery', 'dare30', 'sojung-filter', 'aeiou-kr', 'aeiou-jp', 'jiujitsu', 'black-white-chef'];
    let q = 0; const spots = []; rows.forEach(([n, k, gap]) => { for (let i = 0; i < n; i++) { const x = (i - (n - 1) / 2) * gap + (k % 2 ? 2 : -1), a = x / ((236 - k * 26) / 2), z0 = HZ + (k ? 10 + (k - 1) * 17 + 17 : 0) + Math.pow(Math.abs(a), 2.6) * 46; spots.push({ slug: order[q++], x, y: 2.4 + k * 8.4, z: z0 + 7 + (k ? 0 : 2), k }); } });
    add({ pick: 'harbor' }, b => {
        spots.forEach((s, i) => { const h = 6.6 + (i * 37 % 5) * .5, w = 11 + (i * 13 % 3); s.w = w; s.h = h; house(b, s.x, s.y, s.z + 4, w, h, 9); });
        // the crowd of small houses in between
        for (let k = 0; k < 6; k++) { const W0 = 236 - k * 26, z0 = HZ + (k ? 10 + k * 17 - 17 + 17 : 0); for (let x = -W0 / 2 + 7; x < W0 / 2 - 5; x += rr(6.5, 10)) { const a = x / (W0 / 2), z = z0 + Math.pow(Math.abs(a), 2.6) * 46; if (spots.some(s => s.k === k && Math.abs(s.x - x) < 9.4)) continue; house(b, x, 2.4 + k * 8.4, z + rr(6, 9), rr(5, 7.6), rr(4.2, k > 4 ? 12 : 8.4), 7, undefined, undefined, rr(-.12, .12)); } }
        // a clock tower and a windmill body
        b.col('#e9d6c2').box(8, 50, HZ + 104, 10, 27, 10); b.col('#3c5c8f').cyl(8, 77, HZ + 104, 8.4, 12, 0, 4); b.col(glow('#fff0c4', .8)).push().at(8, 71, HZ + 98.8).slab(circle(3.4, 24), .4).pop(); b.col('#2b2036').box(8, 71, HZ + 98.4, .4, 2.6, .3).push().at(8, 71, HZ + 98.4).rz(-1.1).box(0, 0, 0, .35, 1.9, .3).pop();
        // lighthouse on the breakwater
        b.col('#8b7596').box(-128, -3, HZ - 22, 60, 6.4, 9); b.fuse(t => { for (let i = 0; i < 5; i++) t.col(i % 2 ? '#d8443a' : '#f6efe6').cyl(-150, 3.4 + i * 5, HZ - 22, 4 - i * .34, 5, 3.66 - i * .34, 18); }); b.col('#3a2a38').cyl(-150, 28.4, HZ - 22, 3.2, .7, 3.2, 16); b.col(glow('#fff0b8', 1)).cyl(-150, 29.1, HZ - 22, 1.7, 3.2, 1.7, 12); b.col('#d8443a').cyl(-150, 32.3, HZ - 22, 2.6, 2.6, 0, 14);
    });
    // boards on two posts above each shop
    spots.forEach(s => {
        const i = list.findIndex(a => a.slug === s.slug), y = s.y + s.h + 1.6, z = s.z - .9, W0 = 12.6, H1 = 6.3, u0 = (i % COL) / COL, v0 = Math.floor(i / COL) / ROW; signs[s.slug] = { x: s.x, y: y + H1 / 2, z };
        add({ pick: 'app:' + s.slug, tex: signTex, glow: .86, keep: .25 }, b => b.col('#ffffff').quad([s.x + W0 / 2, y, z - .62], [s.x - W0 / 2, y, z - .62], [s.x - W0 / 2, y + H1, z - .62], [s.x + W0 / 2, y + H1, z - .62], [u0 + .001, v0 + .001, u0 + 1 / COL - .001, v0 + 1 / ROW - .001]));
        add({ pick: 'app:' + s.slug }, b => { b.col('#3a2a38').box(s.x, y - .3, z, W0 + .7, H1 + .6, .5); [-1, 1].forEach(k => b.box(s.x + k * 4.4, s.y + s.h - 2.6, z + .5, .36, 5, .36)); for (let k = 0; k < 7; k++) b.col(glow(k % 2 ? '#ffe9b0' : '#ffb35c', 1)).ball(s.x + (k - 3) * 2, y + H1 + .55, z - .2, .26, .26, .26, 6); });
    });
    // strings of lanterns, small boats
    add({}, b => { for (let i = 0; i < 9; i++) { const x0 = -88 + i * 21, x1 = x0 + 21, y = 9.6 + (i % 2) * .8; const pts = Array.from({ length: 13 }, (_, k) => { const t = k / 12; return [lerp(x0, x1, t), y - Math.sin(PI * t) * 3 + (i % 2 ? -2 : 2) * (t - .5) * -1, HZ - .5 + Math.pow(Math.abs(lerp(x0, x1, t) / 118), 2.6) * 46]; }); b.col('#2b2036').tube(pts, .07, 3); pts.forEach((p, k) => k % 2 && b.col(glow(pick(['#ff8a5c', '#ffd27a', '#ff6d7d', '#ffe9b0']), .95)).ball(p[0], p[1] - .7, p[2], .52, .62, .52, 7)); b.col('#3a2a38').cyl(x0, 2, pts[0][2], .16, 8.2, .12, 5); } });
    const boats = []; [[-80, -36, .5], [-40, -24, -.4], [4, -30, 1.1], [48, -22, .2], [96, -34, 2.6], [22, -64, .9], [-100, -70, -.7]].forEach(([x, z, r], i) => boats.push(add({ pick: 'harbor' }, b => { const h = hullOf({ L: 11, W: 1.9, H: 1.5, D: .8, castle: 0 }); b.sc(1); ship(b, h, { band: (u, s) => s > .8 ? hex('#fff3df') : hex(['#d8443a', '#3c5c8f', '#2f6d6a', '#d98a3d'][i % 4]), in: '#80503a', rail: '#fff3df', deck: '#a26a48', deck2: '#8d5a3e', stern: '#80503a' }, { deck: .5 }); b.col('#3a2a38').cyl(0, 1, -.6, .12, 7.4, .07, 6); b.col('#fff3df').grid((u, v) => [Math.sin(PI * v) * .6 * u, 7.8 - u * 6, -.6 + v * u * 4.6], 6, 6); lamp(b, 0, 2, 4, 3); }))); boats.forEach((o, i) => { o.boat = [[-80, -36, .5], [-40, -24, -.4], [4, -30, 1.1], [48, -22, .2], [96, -34, 2.6], [22, -64, .9], [-100, -70, -.7]][i]; });
    const beam = add({ alpha: .34, keep: .7 }, b => { const c = hex('#fff0c0'); [0, 1].forEach(k => b.col(c).grid((u, v) => [Math.cos(k * PI) * u * 150, (v - .5) * (2 + u * 17), Math.sin(k * PI) * u * 150], 1, 1)); }); beam.base = M.t(-150, 30.6, HZ - 22);

    /* ================= the monsters ================= */
    const mons = {}, mon = (key, o) => (mons[key] = { key, m: M.id(), ...o });
    // 1. kraken: arms around a half-sunk head
    const krR = t => 21.5 * Math.pow(Math.max(.0001, Math.sin(PI * (.1 + .9 * Math.pow(t, 1.15)))), .62) + .02;
    const kr = mon('kraken', { pos: [-108, 0, -268], yaw: .36, s: .84 });
    add({ on: kr, pick: 'kraken', sway: [1.6, .05, .9, 30] }, b => {
        b.fuse(k => { k.col('#a8325c').grid((u, v) => { const a = u * TAU, r = krR(v); return [Math.sin(a) * r, -8 + v * 60, Math.cos(a) * r * .9 - v * v * 20]; }, 40, 18, { flip: 1, }); });
        for (let i = 0; i < 16; i++) { const a = rr(-1.3, 1.3), t = rr(.42, .86), r = krR(t) * .985, q = rr(1, 2.4); b.col('#e27c93').push().at(Math.sin(a) * r, -8 + t * 60, Math.cos(a) * r * .9 - t * t * 20).ry(a).ball(0, 0, 0, q, q * 1.2, .7, 9).pop(); }
        [-1, 1].forEach(s => { b.col('#3a0f34').push().at(s * 10.5, 9, 14.4).ry(s * .5).rz(s * -.42).slab(circle(5.8, 20, 3.3), 3).pop(); b.col(glow('#ffe35c', .95)).push().at(s * 10.8, 9, 15.6).ry(s * .5).rz(s * -.42).slab(circle(4.8, 20, 2.3), 2.4).pop(); b.col('#1a0720').push().at(s * 10.4, 8.8, 17).ry(s * .5).slab(circle(.8, 10, 2.2), .7).pop(); });
    });
    const arm = (o, x, z, H, r, lean, curl, col, suck, phase, spd = .7) => add({ on: o, pick: o.key, m: M.mul(M.t(x, 0, z), M.ry(phase)), sway: [H * .1, .045, spd, H] }, b => { const n = 44, pts = []; let px = 0, py = -6; for (let i = 0; i <= n; i++) { const t = i / n, th = lean * 2 * t - .22 * Math.sin(t * 4) + curl * Math.pow(Math.max(0, (t - .36) / .64), 1.7), ds = H * 1.55 / n * (1 - .62 * t); pts.push([px, py, 0]); px += Math.sin(th) * ds; py += Math.cos(th) * ds; } b.col(col).tube(pts, t => r * (1 - Math.pow(t, 1.3) * .93), 14); for (let i = 3; i < n - 2; i++) { const t = i / n, p = pts[i], d = V.norm(V.sub(pts[i + 1], pts[i - 1])), nn = [d[1], -d[0], 0], w = r * (1 - Math.pow(t, 1.3) * .93); [-1, 1].forEach(s => b.col(suck).ball(p[0] + nn[0] * w * .84, p[1] + nn[1] * w * .84, s * w * .42, w * .27, w * .27, w * .27, 7)); } });
    [[-46, 6, 62, 4.6, -.1, 5.2, .2], [42, 0, 70, 5, .05, 4.8, 2.9], [-30, 34, 40, 3.6, .2, 4.4, -.3], [30, 32, 46, 3.8, .15, 5.6, 3.3], [-70, -20, 52, 4, 0, 4.2, .6], [66, -14, 54, 4.2, 0, 5, 2.6], [0, -34, 84, 5.4, .1, 5, 1.2]].forEach(([x, z, H, r, l, c, p], i) => arm(kr, x, z, H, r, l, c, i % 2 ? '#b83a63' : '#a8325c', '#ffc2b4', p, .55 + i * .06));

    // 2. sea serpent: loops in and out of the water
    const sp = mon('serpent', { pos: [120, 0, -330], yaw: -.35 });
    const SP = Array.from({ length: 90 }, (_, i) => { const t = i / 89, x = 150 - t * 260, k = Math.sin(t * PI * 3.4 + .4); return t < .8 ? [x, k * 27 - 4 - t * 4, Math.sin(t * 6) * 22] : null; }).filter(Boolean), last = SP[SP.length - 1]; for (let i = 1; i <= 26; i++) { const t = i / 26; SP.push([last[0] - t * 26 - Math.sin(t * PI) * 13, last[1] + t * 74 + Math.sin(t * PI) * 6, last[2] + t * 22]); }
    for (let k = 0; k < 14; k++) for (let i = 1; i < SP.length - 1; i++) SP[i] = V.mix(SP[i], V.mul(V.add(SP[i - 1], SP[i + 1]), .5), .7);
    add({ on: sp, pick: 'serpent', sway: [5, .03, .6, 70] }, b => {
        const rad = t => 8.6 * Math.pow(Math.sin(PI * Math.min(.5, t * 1.6 + .03)), .8); b.col('#2f8f8a').tube(SP, rad, 14); const n = SP.length;
        for (let i = 4; i < n - 1; i += 1) { const p = SP[i], d = V.norm(V.sub(SP[Math.min(n - 1, i + 1)], SP[i - 1])), up = V.norm(V.sub([0, 1, 0], V.mul(d, d[1]))), upr = i > n - 24 ? V.norm([.9, .2, -.3]) : up, r = rad(i / (n - 1)), c = V.add(p, V.mul(upr, r * .8)); const a = V.add(c, V.mul(d, 1.9)), e = V.sub(c, V.mul(d, 1.9)), tp = V.add(V.add(c, V.mul(upr, r * (.9 + .4 * Math.sin(i * .5)))), V.mul(d, -2.2)), nn = V.norm(V.cross(d, upr)); b.col(i % 2 ? '#ffd07a' : '#f59a62').tri([a, e, tp], [nn, nn, nn]); b.e = 9; }
        const h = SP[n - 1]; b.push().at(h[0] - 4, h[1] + 3, h[2] + 4).ry(-.5);
        b.fuse(k => { k.col('#37a199').ball(0, 0, 0, 11, 9, 11.5, 18).ball(-4, -1, 11, 7.4, 5.2, 11, 16); k.col('#e8d7a4').ball(-4, -5.4, 10, 6.4, 2.6, 10, 14); });
        [-1, 1].forEach(s => { b.col('#fff0d0').tube([[s * 5, 7, -3], [s * 9, 15, -9], [s * 11, 24, -11], [s * 9, 31, -8]], t => 1.7 * (1 - t) + .1, 8); b.col('#ffd07a').push().at(s * 10, 1, -4).ry(s * .9).slab(s > 0 ? [[0, -5], [13, -8], [10, -1], [16, 3], [9, 5], [11, 12], [0, 6]] : [[0, 6], [-11, 12], [-9, 5], [-16, 3], [-10, -1], [-13, -8], [0, -5]], .6).pop(); b.col(glow('#ff5a4a', 1)).push().at(-1.4 + s * 6.6, 3.6, 8.4).ry(s * .9).rz(s * -.4).slab(circle(2.6, 14, 1.3), 1).pop(); b.col('#ffd07a').tube([[-4 + s * 4, -1, 20], [-4 + s * 13, 1, 26], [-4 + s * 20, -7, 30], [-4 + s * 24, -4, 34]], t => .7 * (1 - t) + .08, 6); }); for (let i = -2; i <= 2; i++) b.col('#fffaf0').push().at(-4 + i * 2.3, -3.6, 19.4 - Math.abs(i) * 1.7).rx(PI).cyl(0, 0, 0, .9, 3.4, 0, 6).pop(); b.pop();
    });

    // 3. the giant in front of the moon, both hands on a sword
    const gi = mon('giant', { pos: [-136, -26, -890], yaw: .1 });
    add({ on: gi, pick: 'giant', keep: .42 }, b => {
        const C = '#1d1740', C2 = '#2a2058'; b.fuse(k => {
            k.col(C).grid((u, v) => { const a = u * TAU, r = lerp(150, 46, Math.pow(v, .55)) * (1 + .07 * Math.sin(a * 9 + v * 4)); return [Math.sin(a) * r, v * 172, Math.cos(a) * r * .55]; }, 60, 16, {});
            k.col(C).ball(-52, 158, 0, 44, 32, 30, 20).ball(52, 158, 0, 44, 32, 30, 20).ball(0, 176, 4, 32, 30, 26, 18);
            [-1, 1].forEach(s => k.col(C2).tube([[s * 78, 156, 6], [s * 88, 118, 34], [s * 54, 96, 66], [s * 8, 100, 82]], t => lerp(19, 11, t), 12));
        });
        b.fuse(k => k.col('#efe6da').grid((u, v) => { const a = (u - .5) * PI * 1.1, y = lerp(-28, 28, v), w = 21 * Math.sqrt(Math.max(.02, 1 - Math.pow(y / 33, 2))) * (y < 0 ? 1 + y * .011 : 1); return [Math.sin(a) * w, 206 + y, 14 + Math.cos(a) * w * .8]; }, 20, 16)); // a plain mask
        [-1, 1].forEach(s => { b.col('#120c2c').push().at(s * 9, 210, 30).ry(s * .45).rz(s * -.28).slab(circle(6, 16, 3.2), 5).pop(); b.col(glow('#ff5f7a', 1)).push().at(s * 9, 210, 32.6).ry(s * .45).slab(circle(1.9, 12), 2).pop(); b.col('#120c2c'); for (let i = 0; i < 1; i++) b.push().at(s * 9.4, 190, 27.6).ry(s * .5).box(0, 0, 0, 1.8, 14, 4).pop();
            const branch = (p, a, l, r, dep) => { const e = [p[0] + Math.sin(a) * l * s, p[1] + Math.cos(a) * l, p[2] - l * .1]; const m = [lerp(p[0], e[0], .5) + s * l * .12, lerp(p[1], e[1], .5), p[2]]; b.col('#2a2058').tube([p, m, e], t => lerp(r, r * .55, t), 7); if (dep) { branch(e, a - .5, l * .72, r * .55, dep - 1); branch(e, a + .55, l * .66, r * .5, dep - 1); if (dep > 1) branch(m, a + 1, l * .5, r * .45, 0); } }; b.fuse(() => branch([s * 13, 228, 2], .75, 44, 5.4, 3)); });
        b.col('#cfd3ea').push().at(0, 0, 84).slab([[-9, 0], [9, 0], [9, 86], [-9, 86]], 3); b.col('#8f95c4').slab([[-1.4, 0], [1.4, 0], [1.4, 84], [-1.4, 84]], 4); b.col('#c99a4a').box(0, 86, 0, 52, 6, 8); b.col('#3a2350').cyl(0, 92, 0, 3.4, 34, 3.4, 10); b.col('#c99a4a').ball(0, 128, 0, 5.4, 5.4, 5.4, 12); b.pop();
    });

    // 4. a whale made of night sky
    const wh = mon('whale', { pos: [-240, 168, -420], yaw: 1.05 });
    const whB = (u, v) => { const a = v * TAU, t = u, r = 25 * Math.pow(Math.sin(PI * Math.pow(t, .62)), .86) + .5, fl = Math.cos(a) < 0 ? .86 : 1; return [Math.sin(a) * r * .94, Math.cos(a) * r * .78 * fl + 9 * t * t, -74 + t * 150]; };
    add({ on: wh, pick: 'whale', keep: .25 }, b => { b.grid(whB, 40, 26, { flip: 1, col: (u, v) => { const c = Math.cos(v * TAU); if (c < -.5 && u < .55) return hex(Math.floor(v * 26) % 2 ? '#cfd4f7' : '#9aa3e0'); return hex('#2f3a9c'); } }); for (let i = 0; i < 70; i++) { const u = rr(.05, .95), v = rr(-.3, .3), p = whB(u, (v + 1) % 1), q = i % 6 ? rr(.25, .5) : .95; b.col(glow(i % 3 ? '#fff2c8' : '#bcd6ff', 1)).ball(p[0] * 1.01, p[1] * 1.01, p[2], q, q, q, 6); } [-1, 1].forEach(s => { b.col('#2b3590').grid((u, v) => [s * (20 + u * 44), -8 - u * 14 + Math.sin(u * 3) * 5, -24 + v * (18 - u * 11) + u * 24], 8, 3); b.col(glow('#ffe9b0', 1)).ball(s * 22.6, -1, -52, 1.3, 1.6, 1.8, 8); b.col('#1d2468').ball(s * 21.4, -1, -52, 1.9, 2.7, 3, 10); }); });
    const tail = add({ on: wh, pick: 'whale', keep: .25, m: M.t(0, 9, 74) }, b => [-1, 1].forEach(s => b.col('#2b3590').grid((u, v) => [s * u * 36, u * 4, v * (13 - u * 8) + Math.pow(u, 1.6) * 20 - 4], 10, 3)));

    // 5. angler: a lamp first, then the teeth
    const an = mon('angler', { pos: [31, 0, -128], yaw: -.22 });
    add({ on: an, pick: 'angler' }, b => {
        b.fuse(k => k.grid((u, v) => { const a = v * TAU, t = u, r = 11.5 * Math.pow(Math.sin(PI * (t * .86 + .1)), .8) * (1 + .05 * Math.sin(a * 6)); return [Math.sin(a) * r * 1.1, Math.cos(a) * r * .86 + 1.4, 9 - t * 34]; }, 24, 24, { flip: 1, col: (u, v) => hex(Math.cos(v * TAU) > .4 ? '#3b2b6b' : Math.sin(u * 60) * Math.sin(v * 60) > .72 ? '#8a5fb8' : '#4c3a86') }));
        b.col('#e0567c').push().at(0, 1.6, 8.6).slab(circle(8.8, 26, 5.2), 2.4).pop(); b.col('#1a0b28').push().at(0, 1.5, 9.6).slab(circle(7.6, 26, 4.2), 1.4).pop();
        for (let i = 0; i < 9; i++) { const a = (i - 4) / 4 * 1.15, x = Math.sin(a) * 7.6; b.col('#fff6e0').push().at(x, 1.8 + Math.cos(a) * 4.6, 10.4).rx(PI).rz(a * .3).cyl(0, 0, 0, .75, 3.6 - Math.abs(a) * 1.2, 0, 6).pop(); b.push().at(x * .94, 1.2 - Math.cos(a) * 4.4, 10.4).cyl(0, 0, 0, .7, 3 - Math.abs(a), 0, 6).pop(); }
        [-1, 1].forEach(s => { b.col('#f4efff').ball(s * 7.4, 8, 5.4, 2.5, 2.7, 2.2, 14); b.col('#140a20').ball(s * 7.8, 7.8, 7.2, .8, 1, .7, 8); b.col('#6a4aa6').push().at(s * 11.4, 0, -6).ry(s * .5).slab(s > 0 ? [[0, -4], [8, -6], [6.4, -1], [9.5, 3], [0, 4]] : [[0, 4], [-9.5, 3], [-6.4, -1], [-8, -6], [0, -4]], .5).pop(); });
        b.col('#6a4aa6').tube([[0, 11, 0], [0, 19, 2], [0, 23, 9], [0, 21, 16], [0, 17.4, 18.4]], t => .62 - t * .32, 8); b.col(glow('#fff0a0', 1)).ball(0, 15.6, 18.8, 2.1, 2.1, 2.1, 14);
    });

    // 6. jellyfish drifting up like lanterns
    const je = mon('jelly', { pos: [48, 66, -290], yaw: 0 }), jl = [];
    [[0, 0, 0, 1], [-34, 18, -34, .7], [27, 25, -26, .6], [-60, -6, -70, .82], [64, 44, -80, .74], [8, 58, -60, .46]].forEach(([x, y, z, s], i) => jl.push(Object.assign(add({ on: je, pick: 'jelly', keep: .3 }, b => {
        const c = [['#ff9ad1', '#ffd6ef'], ['#8fb8ff', '#dcebff'], ['#c79bff', '#f0dcff']][i % 3]; b.grid((u, v) => { const a = u * TAU, r = 11 * Math.sin(v * PI * .56) * (v > .92 ? 1 + .07 * Math.sin(a * 12) : 1); return [Math.sin(a) * r, 8.6 * Math.cos(v * PI * .56), Math.cos(a) * r]; }, 36, 10, { flip: 1, col: (u, v) => Math.floor(u * 12) % 2 && v > .3 ? glow(c[1], .5) : glow(c[0], .42) }); b.col(glow('#fff6e0', .9)).ball(0, 2.6, 0, 3.4, 2.4, 3.4, 12);
    }), { j: [x, y, z, s], ph: i * 1.7 }), Object.assign(add({ on: je, pick: 'jelly', keep: .3, sway: [-9, .11, 1.1, -46] }, b => { const c = [['#ff9ad1', '#ffd6ef'], ['#8fb8ff', '#dcebff'], ['#c79bff', '#f0dcff']][i % 3]; for (let k = 0; k < 9; k++) { const a = k / 9 * TAU, r = k % 2 ? 8 : 4; b.col(glow(c[k % 2], .45)).tube(Array.from({ length: 14 }, (_, n) => [Math.sin(a) * r + Math.sin(n * .8 + k) * 1.1, -n * (k % 2 ? 2.6 : 3.4), Math.cos(a) * r + Math.cos(n * .7 + k) * 1.1]), t => (k % 2 ? .34 : .8) * (1 - t * .85), 5); } }), { j: [x, y, z, s], ph: i * 1.7 })));

    // 7. fins that circle
    const fins = [[-22, -70], [16, -84], [-48, -110], [52, -150], [-8, -160]].map(([x, z], i) => Object.assign(add({ pick: 'shark' }, b => { b.col('#2c3468').slab([[-3, -2], [3.4, -2], [2.2, 1.6], [3, 5.4], [-.4, 3.2]], .5); }), { fin: [x, z, i] }));

    const shot = add({}, b => b.col('#15101f').ball(0, 0, 0, 1, 1, 1, 14)); shot.boat = true;

    return { parts, picks, me, shot, wheel, pcM, pcScreen, screen, cat: { body: catB, head: catH, m: catM }, frog, yusul, boats, beam, mons, jl, tail, fins, signs, spots, HZ, guitarM, tvM, boardM, drawBoard,
        async pictures() { await Promise.all(list.map(async a => { icons[a.slug] = await image(a.icon); })); signTex.redraw(drawSigns); const s = await image('assets/images/sea/list.webp'); if (s) screen.redraw((g, w, h) => { g.drawImage(s, 0, 0, w, h); }); const c = await image('assets/images/sea/insta/Dg8xft_zIFQ.webp'); if (c) tvTex.redraw((g, w, h) => { const k = w / c.width; g.drawImage(c, 0, -c.height * k * .16, w, c.height * k); g.fillStyle = 'rgba(12,14,36,.16)'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 3); g.fillStyle = '#fff'; g.font = `700 46px ${FONT}`; g.textAlign = 'left'; g.textBaseline = 'alphabetic'; g.fillText('CH 1  stopfuss', 30, 66); }); } };
}
