/**
 * cast.js — the three encounters: life itself in front of the moon, the well-dressed
 * crowd on their little island, and the man in the whirlpool.
 * Everybody faces +z in their own space; world.js puts them on the map.
 */
import { flinch } from './flinch.js?v=salvo1';
import { M, V, hex, circle } from './geom.js';

const PI = Math.PI, TAU = PI * 2, lerp = (a, b, t) => a + (b - a) * t, clamp = (v, a, b) => Math.min(b, Math.max(a, v));
const glow = (h, k = 1) => hex(h).map(v => v * (1 + k));
/** points along a smooth line through a few */
const curve = (p, n = 14) => Array.from({ length: n + 1 }, (_, i) => { const x = i / n * (p.length - 1), k = Math.min(p.length - 2, Math.floor(x)), t = x - k, a = p[Math.max(0, k - 1)], b = p[k], c = p[k + 1], d = p[Math.min(p.length - 1, k + 2)]; return [0, 1, 2].map(j => .5 * (2 * b[j] + (c[j] - a[j]) * t + (2 * a[j] - 5 * b[j] + 4 * c[j] - d[j]) * t * t + (3 * b[j] - a[j] - 3 * c[j] + d[j]) * t * t * t)); });
/** a blade standing on its hilt, tip up: two bevels, so the light splits along the ridge */
const blade = (b, L, w, { bend = 0, tip = .2, th = w * .2, a = '#e6e9fb', c = '#7f86bd', hot = null } = {}) => { const f = z => (u, v) => { const s = u * 2 - 1, k = v < 1 - tip ? 1 - .12 * v : (1 - .12 * v) * Math.pow((1 - v) / tip, .75); return [s * w * .5 * k + bend * v * v, v * L, z * th * (1 - Math.abs(s)) * k]; }; [1, -1].forEach(z => b.grid(f(z), 8, 16, { col: u => hot && u > .86 ? glow(hot, 1) : hex(u < .5 ? c : a) })); return b; };
/** palm towards +z, fingers up; curl folds them forward */
const hand = (b, s, z, curl, skin, claw) => { b.push().sc(z); b.col(skin).ball(0, .5, 0, .42, .5, .2, 14); const F = (x, y, l, r, lean, cu) => { const p = [[x, y, 0]]; let a = 0, q = p[0]; for (let i = 0; i < 3; i++) { a += cu * (i ? 1 : .5); const d = l * [.42, .33, .3][i]; q = [q[0] + lean * d, q[1] + Math.cos(a) * d, q[2] + Math.sin(a) * d]; p.push(q); } b.col(skin).tube(curve(p, 9), t => r * (1 - t * .3), 8); if (claw) { const e = p[3], g = V.norm(V.sub(p[3], p[2])); b.col(claw).tube([e, V.add(e, V.add(V.mul(g, r * 2.2), [0, 0, r * .8])), V.add(e, V.add(V.mul(g, r * 3.6), [0, 0, r * 2.6]))], t => r * .74 * (1 - t) + .004, 7); } }; [-.3, -.1, .1, .3].forEach((x, i) => F(x, .86, [.72, .86, .84, .66][i], .115, x * .7, curl)); F(-s * .36, .34, .7, .13, -s * 1.1, curl * .7); b.pop(); };

export function* buildCast({ add, mon }) {
    let seed = 77;
    const rnd = () => (seed = seed * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + rnd() * (b - a);
    /* ================= life ================= */
    const gi = mon('giant', { pos: [-136, -26, -890], yaw: .17 }), INK = '#171130', PLATE = '#2b2058', PL2 = '#3a2b74', TRIM = '#d99a3c', BLOOD = '#b3182f', G = { on: gi, pick: 'giant', keep: .6 };
    // twelve swords for twelve hours, turning behind the head
    const halo = add({ ...G }, b => {
        b.col(INK).ring(0, 0, 0, 122, 6.5, 0, TAU, 72, 8); b.col(TRIM).ring(0, 0, 5, 122, 2.2, 0, TAU, 72, 6); b.col(glow('#ff3b2e', .9)).ring(0, 0, 0, 108, 1.7, 0, TAU, 72, 6); b.col(INK).ring(0, 0, 0, 97, 2.4, 0, TAU, 64, 6);
        for (let i = 0; i < 12; i++) { const big = !(i % 3); b.push().rz(i / 12 * TAU).at(0, 100, 0); b.col(BLOOD).cyl(0, -8, 0, 2.6, 24, 2.6, 8); b.col(TRIM).ball(0, -10, 0, 4.4, 4.4, 4.4, 8).box(0, 16, 0, big ? 34 : 25, 6, 8); b.at(0, 21, 0); blade(b, big ? 122 : 84, big ? 19 : 13, { a: '#4a3c86', c: '#1f1746', hot: '#ff5533' }); b.pop(); }
        for (let i = 0; i < 60; i++) if (i % 5) { b.push().rz(i / 60 * TAU); b.col(TRIM).box(0, 100, 0, 1.6, 6, 2); b.pop(); }
    }); halo.at = M.t(0, 262, -46);
    const plate = (b, s, x, y, z, rot, W, Rr, c) => { b.push().at(x, y, z).rz(rot); const f = (u, v) => { const a = (u - .5) * PI * 1.12; return [s * v * W, Math.cos(a) * Rr * (1 + v * .1) - Rr, Math.sin(a) * Rr * .95]; }; b.col(c).grid(f, 20, 3); b.col(TRIM).tube(Array.from({ length: 21 }, (_, i) => f(i / 20, 1)), Rr * .045, 6); b.pop(); };
    const crack = (b, p, r = 1.5) => b.col(glow('#ff6a2a', 1)).tube(p, t => r * (1 - t * .8), 5);
    add({ ...G }, b => {
        // the trunk: narrow waist, mountain of a chest
        const ry = [[0, 66], [.16, 58], [.42, 70], [.68, 98], [.84, 92], [.95, 50], [1, 34]], rad = v => { let i = 0; while (i < ry.length - 2 && v > ry[i + 1][0]) i++; const t = (v - ry[i][0]) / (ry[i + 1][0] - ry[i][0]), k = t * t * (3 - 2 * t); return lerp(ry[i][1], ry[i + 1][1], k); };
        const body = (u, v) => { const a = u * TAU, r = rad(v); return [Math.sin(a) * r, v * 202, Math.cos(a) * r * .6]; }; b.fuse(k => k.col(INK).grid(body, 60, 26)); for (let i = 0; i < 16; i++) { const a = (i + .5) / 16 * TAU, w = .24; b.col(i % 2 ? PL2 : PLATE).grid((u, v) => { const q = a + (u - .5) * w * 2, R = 62 + v * 26 + (i % 2) * 3; return [Math.sin(q) * R, 27 - v * 100, Math.cos(q) * R * .68]; }, 4, 5); }
        // breast plates split down the middle, belly in bands
        [-1, 1].forEach(s => { b.col(PLATE).grid((u, v) => { const a = s * lerp(.34, 1.42, u), y = lerp(.62, .9, v) - (1 - u) * .02, r = rad(y) * 1.05 + Math.sin(PI * v) * 7; return [Math.sin(a) * r, y * 202, Math.cos(a) * r * .64]; }, 14, 10); for (let i = 0; i < 4; i++) { const y = .2 + i * .095; b.col(i % 2 ? PL2 : PLATE).grid((u, v) => { const a = s * lerp(.05, 1.25, u), yy = y + v * .078 + u * .03, r = rad(yy) * 1.04 + Math.sin(PI * v) * 3.5; return [Math.sin(a) * r, yy * 202, Math.cos(a) * r * .62]; }, 12, 4); } });
        b.col(TRIM).grid((u, v) => { const a = u * TAU, r = 63 + Math.sin(PI * v) * 5; return [Math.sin(a) * r, 24 + v * 17, Math.cos(a) * r * .66]; }, 40, 4); b.col(BLOOD).push().at(0, 32, 44).slab(circle(17, 6), 9).pop(); b.col(TRIM).push().at(0, 32, 47).slab(circle(10, 6), 9).pop();
        // the hole he tears open in his own chest
        const jag = (rx, ryy, n, d) => Array.from({ length: n }, (_, i) => { const a = i / n * TAU, k = i % 2 ? 1 : d; return [Math.cos(a) * rx * k, Math.sin(a) * ryy * k]; });
        b.col('#0d0618').push().at(0, 140, 59).slab(jag(33, 44, 18, .74), 8).pop(); b.col(glow('#c41f2c', .5)).push().at(0, 140, 63).slab(jag(26, 37, 18, .7), 3).pop(); b.col(glow('#ff6a2a', .9)).push().at(0, 140, 65).slab(jag(19, 29, 16, .66), 2.4).pop();
        [[[22, 160, 62], [38, 172, 58], [44, 186, 44], [58, 194, 30]], [[-24, 158, 62], [-40, 164, 58], [-54, 178, 46]], [[10, 104, 58], [16, 88, 53], [8, 72, 49], [14, 54, 47]], [[-14, 106, 58], [-26, 92, 52], [-24, 76, 48]], [[2, 178, 58], [-4, 190, 40], [4, 202, 30]], [[30, 124, 62], [52, 116, 56], [60, 100, 46]]].forEach(p => crack(b, p, 1.8));
        // shoulders
        [-1, 1].forEach(s => { b.fuse(k => k.col(INK).ball(s * 92, 170, 0, 36, 32, 34, 18)); for (let i = 3; i >= 0; i--) plate(b, s, s * (58 + i * 17), 208 - i * 11, 0, -s * (.12 + i * .2), 34, 45 - i * 3, i % 2 ? PL2 : PLATE); [[74, 207, -8, 40, .3], [98, 199, 4, 52, .62], [118, 182, 8, 38, 1]].forEach(([x, y, z, l, a]) => { b.push().at(s * x, y, z).rz(-s * a); b.col(TRIM).cyl(0, -2, 0, 8, 6, 7, 10); b.col('#e9e0f2').tube(curve([[0, 2, 0], [s * 1, l * .5, 0], [s * -5, l, 0]], 8), t => 6.4 * (1 - t) + .1, 9); b.pop(); }); });
        // two arms pull the wound open
        [-1, 1].forEach(s => { b.fuse(k => k.col(INK).tube(curve([[s * 82, 140, 8], [s * 118, 104, 24], [s * 122, 84, 50], [s * 86, 100, 74], [s * 50, 124, 78]], 20), t => 19 - 8 * t, 14)); b.col(PLATE).tube(curve([[s * 120, 86, 52], [s * 90, 98, 74], [s * 62, 117, 79]], 8), t => 17 - 5 * t, 14); b.col(TRIM).ball(s * 123, 87, 46, 17, 17, 17, 12); b.push().at(s * 52, 124, 76).rz(s * 1.35).ry(s * .5); hand(b, -s, 30, .62, '#4a3a86', '#efe6da'); b.pop(); });
    });
    const heart = add({ ...G, glow: 1 }, b => { b.fuse(k => { k.col(glow('#ffd27a', 1)).ball(-5.5, 5, 0, 9.5, 10, 7, 16).ball(5.5, 5, 0, 9.5, 10, 7, 16); k.lathe(0, -17, 0, [[.4, 0], [6, 6], [12, 15], [13.6, 22], [8, 28]], 16); }); }); heart.at = M.t(0, 140, 70);
    // the sword arm, and the hand that comes for you
    add({ ...G, sway: [3, .01, .55, 260] }, b => {
        b.fuse(k => k.col(INK).tube(curve([[-94, 172, 0], [-136, 176, 10], [-164, 204, 24], [-170, 248, 34]], 20), t => 25 - 8 * t, 16)); b.col(PLATE).tube(curve([[-162, 200, 23], [-169, 222, 29], [-171, 242, 33]], 8), t => 22 - 3 * t, 14); b.col(TRIM).tube([[-160, 196, 22], [-163, 202, 24]], 25, 14).tube([[-171, 241, 33], [-171, 246, 34]], 20.5, 14);
        b.push().at(-171, 262, 38).rz(.42); b.col(BLOOD).cyl(0, -34, 0, 5.4, 66, 5.4, 10); for (let i = 0; i < 6; i++) b.col(TRIM).cyl(0, -30 + i * 11, 0, 6.4, 2.4, 6.4, 10); b.col(TRIM).ball(0, -38, 0, 9, 9, 9, 10); b.push().at(0, 30, 0).slab([[-34, 0], [-22, -7], [22, -7], [34, 0], [40, 14], [20, 6], [-20, 6], [-40, 14]], 13).pop();
        b.push().at(0, 36, 0); blade(b, 236, 46, { bend: -24, tip: .3, a: '#ffffff', c: '#aab0e6', hot: '#ff6a3a' }); b.col(glow('#ff3b2e', .7)); for (let i = 0; i < 6; i++) b.box(-3 - i * i * .55, 26 + i * 30, 0, 4.4, 17, 20); b.pop();
        b.fuse(k => { [0, 1, 2, 3].forEach(i => k.col('#4a3a86').tube(curve([[-13, -14 + i * 9, -6], [-2, -13 + i * 9, 12], [12, -12 + i * 9, 6], [10, -12 + i * 9, -6]], 8), 5.2, 8)); k.ball(-10, 0, -3, 9, 21, 9, 12); }); b.pop();
        // what is left of the chain he broke
        for (let i = 0; i < 9; i++) { const p = [-190 - Math.sin(i * .5) * 5, 232 - i * 12.6, 36]; b.push().at(...p).ry(i % 2 ? PI / 2 : .2).sc(.62, 1, .62); b.col('#8a84a8').ring(0, 0, 0, 8.4, 2.6, 0, TAU, 14, 6); b.pop(); }
    });
    add({ ...G, sway: [5, .012, .42, 200] }, b => {
        b.fuse(k => k.col(INK).tube(curve([[94, 172, 4], [136, 146, 36], [146, 122, 92], [128, 126, 142]], 20), t => 25 - 7 * t, 16)); b.col(PLATE).tube(curve([[147, 124, 84], [140, 122, 112], [129, 125, 138]], 8), t => 23 - 4 * t, 14); b.col(TRIM).ball(147, 128, 74, 24, 22, 22, 12).tube([[130, 125, 136], [127, 126, 142]], 21, 14);
        b.col(PLATE).ball(127, 125, 141, 19, 19, 12, 14); b.push().at(120, 118, 144).rx(.62).rz(.3); hand(b, 1, 52, .74, '#4a3a86', '#efe6da'); b.pop();
    });
    // the face
    add({ ...G }, b => {
        b.push().at(0, 224, 16); b.fuse(k => k.col(INK).ball(0, 0, -6, 30, 34, 30, 18));
        b.col(PLATE).grid((u, v) => { const a = (u - .5) * PI * 1.5, y = lerp(6, 44, v), r = 33 * Math.sqrt(Math.max(0, 1 - Math.pow((y - 6) / 38.5, 2))) + 1; return [Math.sin(a) * r, y, Math.cos(a) * r - 4]; }, 24, 10); b.col(TRIM).tube(Array.from({ length: 19 }, (_, i) => { const a = (i / 18 - .5) * PI * 1.24; return [Math.sin(a) * 35, 7 + Math.abs(Math.sin(a)) * 3 - (1 - Math.abs(Math.sin(a))) * 5, Math.cos(a) * 35 - 4]; }), 2.4, 6);
        for (let i = 0; i < 3; i++) b.col(i % 2 ? PL2 : PLATE).grid((u, v) => { const a = PI + (u - .5) * PI * 1.42, r = 34 + i * 7 + v * 13; return [Math.sin(a) * r, 4 - i * 11 - v * 14, Math.cos(a) * r - 4]; }, 26, 2);
        // a skull that has seen everything
        b.fuse(k => { k.col('#f0e7da').grid((u, v) => { const a = (u - .5) * PI * 1.06, y = lerp(-36, 12, v), w = (v < .36 ? lerp(12, 24, v / .36) : 26 - Math.pow((v - .5) * 2, 2) * 2), cheek = 2.4 * Math.exp(-Math.pow((y + 12) / 5, 2)) * Math.pow(Math.abs(Math.sin(a)), 2); return [Math.sin(a) * (w + cheek), y, Math.cos(a) * (w * .96 + 4) - 1 + (v > .72 ? (v - .72) * 14 : 0)]; }, 28, 22); });
        [-1, 1].forEach(s => { b.col('#0d0618').push().at(s * 11.4, -4, 24.6).ry(s * .42).slab(s > 0 ? [[-9, -5], [2, -8.5], [10, -2], [9.5, 7.5], [-8.5, 0]] : [[9, -5], [8.5, 0], [-9.5, 7.5], [-10, -2], [-2, -8.5]], 7).pop(); b.col(glow('#ff2f1f', 1)).push().at(s * 11.2, -3.6, 28.8).ry(s * .42).slab(s > 0 ? [[-6.5, -2.6], [2, -5], [7.4, 0], [7, 4], [-6, -.4]] : [[6.5, -2.6], [6, -.4], [-7, 4], [-7.4, 0], [-2, -5]], 3).pop(); b.col(glow('#fff0b0', 1)).ball(s * 11, -3, 31, 1.7, 1.7, 1.2, 8); crack(b, [[s * 17, -10, 24], [s * 15, -17, 24], [s * 18, -25, 19]], .9); });
        b.col('#0d0618').push().at(0, -13, 29).slab([[-2.6, -3], [0, -1.4], [2.6, -3], [1.4, 4.6], [-1.4, 4.6]], 4).pop(); b.push().at(0, -25.5, 22).slab([[-14, 3], [-10, -5], [10, -5], [14, 3], [8, 5], [-8, 5]], 7).pop();
        for (let i = -4; i <= 4; i++) { const l = Math.abs(i) === 3 ? 11 : 6; b.col('#fff8ea').push().at(i * 2.9, -20.6 + Math.abs(i) * .25, 26 - Math.abs(i) * .7).rx(PI).cyl(0, 0, 0, 1.55, l, .1, 6).pop(); b.push().at(i * 2.6, -30.6 + Math.abs(i) * .4, 24.6 - Math.abs(i) * .6).cyl(0, 0, 0, 1.3, Math.abs(i) === 2 ? 8 : 4.6, .1, 6).pop(); }
        // horns: the outline you remember
        [-1, 1].forEach(s => { const h = curve([[s * 24, 24, -2], [s * 56, 34, 2], [s * 84, 66, 8], [s * 82, 112, 18], [s * 56, 146, 32]], 26); b.col('#efe4d2').tube(h, t => 12.5 * Math.pow(1 - t, .8) + .2, 12); for (let i = 2; i < 13; i++) { const c = h[i], d = V.norm(V.sub(h[i + 1], h[i - 1])), r = 12.5 * Math.pow(1 - i / 26, .8) + .5; b.col(i < 4 ? TRIM : '#9f8f9c').tube([V.sub(c, V.mul(d, i < 4 ? 2.4 : .8)), V.add(c, V.mul(d, i < 4 ? 2.4 : .8))], r + .5, 12); } b.col('#cfc2c4').tube(curve([[s * 29, 12, 4], [s * 48, 8, 14], [s * 58, 20, 28]], 10), t => 6 * (1 - t) + .1, 9); });
        b.col(TRIM).push().at(0, 22, 31).rx(-.16).slab([[0, -8], [7, 4], [15, 25], [4.5, 16], [0, 40], [-4.5, 16], [-15, 25], [-7, 4]], 3.4).pop(); b.col(glow('#ff3b2e', .9)).ball(0, 24, 33.4, 4, 5, 3, 10); b.pop();
    });
    // hair like a fire that will not go out
    add({ ...G, wave: [15, 5, 1.7, 0] }, b => { for (let i = 0; i < 34; i++) { const a = lerp(-1.75, 1.75, i / 33) + rr(-.05, .05), l = rr(74, 132), s = Math.sin(a), x = s * 28, y = 246 + Math.cos(a) * 12, d = [s * .92, .62 - Math.abs(s) * .75, 0], p = curve([[x, y, -16], [x + d[0] * l * .4, y + d[1] * l * .42 + 9, -26], [x + d[0] * l * .8, y + d[1] * l * .62, -34], [x + d[0] * l * 1.05, y + d[1] * l * .5 + rr(-16, 14), -40]], 12), w = rr(6, 11); b.col(i % 3 ? BLOOD : glow('#ff4a2a', .35)); b.grid((u, v) => { const q = p[Math.min(12, Math.round(u * 12))], k = Math.pow(1 - u, .7) * w; return [q[0] + d[1] * (v - .5) * k * 1.6, q[1] - d[0] * (v - .5) * k * 1.6 + (v - .5) * k * .5, q[2] + (v - .5) * 3]; }, 12, 2); } });
    // a torn cloak
    [-1, 1].forEach(s => add({ ...G, wave: [15, 3.2, 1.1, 1] }, b => { for (let i = 0; i < 6; i++) { const x = 66 + i * 17, L = rr(225, 280), w = rr(15, 21); b.col(i % 2 ? '#7d1230' : '#5a0f36').grid((u, v) => [s * (x + (u - .5) * w * (1 - Math.pow(v, 5)) + v * v * 46), 182 - i * 5 - v * L, -34 - v * 16 - i], 4, 16, { uv: (u, v) => [u + i * .3, v] }); } }));
    const embers = add({ ...G, keep: .8 }, b => { for (let i = 0; i < 90; i++) { const a = rr(0, TAU), r = rr(70, 235), q = rr(.7, 2.2); b.col(glow(i % 4 ? '#ff7a3a' : '#ffd27a', 1)).ball(Math.sin(a) * r, rr(0, 360), Math.cos(a) * r * .6 + 10, q, q * 1.5, q, 5); } }); embers.at = M.id();

    yield;
    /* ================= the crowd that knows better ================= */
    const SN = mon('snobs', { pos: [-93, 0, -2], yaw: 1.55 }), S = { on: SN, pick: 'snobs', keep: .2 };
    add({ ...S }, b => {
        b.fuse(k => { k.col('#f1d9a8').lathe(0, -3, 0, [[21, 0], [19.5, 3.4], [16.5, 4.6]], 36); k.col('#5fae5a').lathe(0, -3, 0, [[16.8, 4.4], [15.6, 5.4], [0, 5.8]], 36); });
        b.col('#f3eef4').lathe(0, 2.7, .6, [[12, 0], [12, .5], [0, .5]], 40); b.col('#d4a441').lathe(0, 2.7, .6, [[12.25, 0], [12.25, .28], [11.9, .3]], 40); b.col('#a51f3a').box(0, 3.16, 5.4, 4.2, .1, 8);
        for (let i = 0; i < 6; i++) { const a = -1.15 + i * .46, x = Math.sin(a) * 11.2, z = .6 + Math.cos(a) * 11.2; if (i === 2 || i === 3) { b.col('#e2b04a').cyl(x, 3.2, z, .5, .2, .4, 12).cyl(x, 3.4, z, .13, 2.5, .13, 8).ball(x, 6.1, z, .32, .32, .32, 10); continue; } b.col('#e2b04a').cyl(x, 3.2, z, .5, .2, .4, 12).cyl(x, 3.4, z, .13, 2.5, .13, 8).ball(x, 6.1, z, .32, .32, .32, 10); const a2 = -1.15 + (i + (i < 2 ? 1 : 1)) * .46; if (i < 5) b.col('#a51f3a').tube(curve([[x, 5.7, z], [(x + Math.sin(a2) * 11.2) / 2, 4.6, (z + .6 + Math.cos(a2) * 11.2) / 2 + .3], [Math.sin(a2) * 11.2, 5.7, .6 + Math.cos(a2) * 11.2]], 10), .14, 6); }
        // clipped trees and a parasol
        [-1, 1].forEach(s => { b.col('#f3eef4').box(s * 12.6, 2.4, -5.4, 3, 2.4, 3); b.col('#6b4630').cyl(s * 12.6, 4.6, -5.4, .3, 3, .3, 8); b.col('#3f8f55').ball(s * 12.6, 8.4, -5.4, 2.2, 2.2, 2.2, 14).ball(s * 12.6, 11.6, -5.4, 1.5, 1.5, 1.5, 12).ball(s * 12.6, 13.8, -5.4, .9, .9, .9, 10); });
        // Leave clearance for the two centre characters at the top of their jump.
        const parasolZ=-10.6;
        b.col('#e2b04a').cyl(0, 3, parasolZ, .22, 17.6, .16, 10); for (let i = 0; i < 12; i++) b.col(i % 2 ? '#fff6ea' : '#2d4a86').grid((u, v) => { const a = (i + u) / 12 * TAU, r = v * 9.4; return [Math.sin(a) * r, 20.8 - v * v * 3.6 - Math.sin(PI * u) * v * .4, parasolZ + Math.cos(a) * r]; }, 4, 5);
    });
    /** one of them. unit = a metre; about 1.75 tall */
    const person = ({x,z,ry,o}, i) => {
        const part=draw=>add({...S,glow:.16},draw);
        const { skin = '#f3c9a8', hair = '#2a1d1a', coat, coat2 = coat, legs = coat, shoe = '#1b1622', shirt = '#fbf8f2', tie, wide = 1, skirt, L, Rr, look = .3 } = o;
        const torso=part(b=>{
            b.fuse(k => { k.push().sc(wide, 1, wide * .66); k.col(coat).lathe(0, skirt ? .5 : .74, 0, skirt ? [[.26, 0], [.22, .14], [.18, .4], [.2, .72], [.2, .86], [.075, .97]] : [[.2, 0], [.175, .2], [.21, .48], [.215, .62], [.07, .73]], 24); k.pop(); });
            b.push().at(0, 1.4, .118 * wide).rx(-.12); b.col(shirt).slab([[0, -.3], [.066, .02], [-.066, .02]], .022); if (tie) b.col(tie).slab([[0, -.29], [.026, -.22], [.014, -.01], [-.014, -.01], [-.026, -.22]], .034); b.pop(); [-1, 1].forEach(s => b.col(coat2).push().at(s * .062, 1.29, .134 * wide).rx(-.12).rz(s * .2).slab(s > 0 ? [[-.03, -.18], [.014, -.05], [.044, .02], [-.012, .13]] : [[.03, -.18], [.012, .13], [-.044, .02], [-.014, -.05]], .02).pop());
            o.extra?.(b);
        });
        const limbs=[];
        for(const s of [-1,1]){
            const foot=part(b=>{
                b.col(shoe).ball(s * .1, .045, .05, .06, .05, .13, 10); b.col(skirt ? skin : legs).tube([[s * .1, .08, 0], [s * .1, .45, .01], [s * .085, .86, 0]], t => (skirt ? .045 : .066) + t * .024, 10);
            });
            const sleeve=part(b=>{
                const p=s<0?L:Rr;
                const q = curve([[s * .2 * wide, 1.35, 0], ...p], 12); b.fuse(k => k.col(coat).ball(s * .195 * wide, 1.345, 0, .078, .078, .078, 10).tube(q, t => .066 - t * .018, 10)); const e = q[12]; b.col(shirt).tube([q[11], V.mix(q[11], e, 1.12)], .05, 9); b.col(skin).ball(...V.add(e, V.mul(V.norm(V.sub(e, q[11])), .05)), .046, .046, .046, 9);
                (s<0?o.left:o.right)?.(b);
            });
            limbs.push(Object.assign(foot,{side:s,arm:false}),Object.assign(sleeve,{side:s,arm:true}));
        }
        const head=part(b=>{
            // the head tips back: they look down on you
            b.push().at(0, 1.47, .0).rx(-.13); b.col(skin).cyl(0, -.05, 0, .052, .14, .05, 10); b.fuse(k => { k.col(skin).ball(0, .165, .01, .116, .145, .122, 18).ball(0, .075, .036, .076, .07, .078, 12); [-1, 1].forEach(s => k.ball(s * .116, .155, 0, .02, .034, .024, 8)); });
            if (o.shades) { [-1, 1].forEach(s => b.col('#15101f').push().at(s * .05, .18, .122).ry(s * .3).slab(circle(.043, 14, .033), .02).pop()); b.tube([[-.11, .19, .06], [0, .19, .136], [.11, .19, .06]], .007, 5); } else [-1, 1].forEach(s => { b.col('#fffdf8').push().at(s * .049, .175, .118).ry(s * .32).slab(circle(.031, 14, .019), .014).pop(); b.col('#241a22').ball(s * .049 + look * .035, .171, .127, .012, .013, .008, 8); b.col(o.lid || skin).push().at(s * .049, .19, .121).ry(s * .32).rz(s * .1).slab([[-.036, -.007], [.036, -.007], [.032, .014], [-.032, .014]], .022).pop(); b.col('#241a22').tube([[s * .016, .176, .134], [s * .05, .183, .133], [s * .086, .178, .114]], .0044, 5); });
            [-1, 1].forEach(s => b.col(hair).tube([[s * .02, .218 + (s > 0 ? .02 : -.004), .124], [s * .055, .236 + (s > 0 ? .022 : 0), .118], [s * .09, .222 + (s > 0 ? .012 : 0), .098]], .0075, 5)); b.col(o.nose || skin).ball(0, .134, .133, .017, .024, .02, 9); b.col('#8d3140').tube([[-.034, .074, .119], [0, .072, .124], [.03, .084, .117], [.046, .1, .104]], t => .0075, 6); b.col(hair); o.head && o.head(b); b.pop();
        });
        const panic=part(b=>{
            b.push().at(0,1.47,0).rx(-.13);
            b.col('#37152b').ball(0,.085,.128,.047,.055,.019,10);
            b.col('#fb706a').ball(0,.061,.145,.027,.012,.005,8);
            for(const s of [-1,1]){
                if(!o.shades)b.col('#221226').tube([[s*.082,.194,.137],[s*.024,.172,.143],[s*.082,.157,.136]],.009,6);
                b.col('#aeeafa').ball(s*.18,.20,0,.019,.034,.014,7);
            }
            b.pop();
        });
        const at=M.mul(M.mul(M.t(x,3.2,z+1.4),M.ry(ry)),M.s(6.3,6.3,6.3));
        return Object.assign(torso,{i,at,wide,head,limbs,panic,mouth:[x,15.6,z+1.4]});
    };
    const people = [
        { x: -8.1, z: -.6, ry: .34, o: { coat: '#3b4668', coat2: '#2b3350', legs: '#3b4668', tie: '#b3182f', hair: '#3b3436', L: [[-.3, 1.08, .04], [-.12, 1.06, .2], [.08, 1.1, .2]], Rr: [[.3, 1.08, .04], [.12, 1.02, .22], [-.1, 1.06, .2]], head: b => { b.fuse(k => { k.ball(0, .235, -.03, .124, .092, .126, 14).ball(-.03, .285, .05, .1, .04, .07, 12); }); }, left: b => { b.col('#e2b04a').tube([[.05, 1.08, .24], [-.01, 1.075, .25]], .05, 10); }, extra: b => { b.col('#fff').push().at(-.13, 1.3, .145).slab([[-.03, 0], [.03, 0], [.02, .035], [-.012, .05]], .02).pop(); } } },
        { x: -2.7, z: 1.3, ry: .08, o: { coat: '#f4ead9', coat2: '#e4d3ba', skirt: 1, wide: 1.2, shoe: '#a51f3a', hair: '#6a2f22', shades: 1, L: [[-.36, 1.08, .06], [-.3, .92, .2]], Rr: [[.4, 1.2, .08], [.3, 1.4, .2], [.16, 1.52, .22]], head: b => { b.ball(0, .2, -.04, .142, .135, .13, 16).ball(0, .06, -.075, .13, .13, .08, 12); b.col('#1b1622').push().at(0, .285, -.01).rx(-.12).cyl(0, 0, 0, .27, .022, .27, 28).cyl(0, .02, 0, .125, .09, .115, 20).pop(); b.col('#a51f3a').push().at(0, .285, -.01).rx(-.12).cyl(0, .024, 0, .128, .03, .127, 20).pop(); b.col('#b3182f').ball(0, .078, .122, .026, .012, .012, 10); }, extra: b => { b.fuse(k => k.col('#fbf3e4').grid((u, v) => { const a = u * TAU, r = (.29 - Math.pow(v, 1.6) * .17) * (1 + .055 * Math.sin(a * 15 + Math.sin(v * 21) * 1.6) + .05 * Math.sin(v * 27 + a * 3)) * Math.min(1, .72 + v * 3); return [Math.sin(a) * r * 1.14, 1.02 + v * .38, Math.cos(a) * r * .84]; }, 90, 26)); for (let i = 0; i < 13; i++) { const a = (i / 12 - .5) * 2.2; b.col('#fffdf6').ball(Math.sin(a) * .1, 1.42 - Math.cos(a) * .07, .13 + Math.cos(a) * .035, .015, .015, .015, 8); } }, left: b => { b.col('#8a1f3a').box(-.33, .62, .22, .26, .19, .1); b.col('#e2b04a').ring(-.33, .84, .22, .075, .011, 0, PI, 12, 6).box(-.33, .7, .275, .05, .035, .012); } } },
        { x: 3, z: 1.2, ry: -.1, o: { coat: '#e98aa8', coat2: '#d96f92', legs: '#f7f1e6', shoe: '#fbf8f2', hair: '#c9c4cc', wide: 1.14, skin: '#e9b48e', L: [[-.34, 1.14, .02], [-.24, .98, .16]], Rr: [[.34, 1.12, 0], [.36, .96, .16]], head: b => { b.col('#fbf8f2').ball(0, .23, -.005, .128, .08, .13, 16); b.push().at(0, .225, .13).rx(.14).slab(circle(.1, 16, .02), .15).pop(); b.col('#c9c4cc').ball(0, .13, -.075, .11, .06, .07, 10); }, right: b => { b.col('#9aa0c4').tube([[.4, 1.06, .2], [.47, .05, .34]], .012, 6); b.col('#3b4668').tube([[.385, 1.22, .18], [.4, 1.02, .2]], .02, 7); b.col('#d7dbf0').push().at(.49, .05, .37).ry(.3).ball(0, 0, 0, .1, .045, .055, 10).pop(); }, left: b => { b.col('#e2b04a').tube([[-.24, 1.0, .15], [-.235, .985, .165]], .06, 10); } } },
        { x: 8.2, z: -.6, ry: -.36, o: { coat: '#1d1a2c', coat2: '#4a2f6e', legs: '#1d1a2c', shirt: '#d9c7f2', hair: '#e8c26a', look: -.35, L: [[-.33, 1.1, 0], [-.3, .88, .06]], Rr: [[.36, 1.14, .1], [.26, 1.27, .3]], head: b => { b.fuse(k => { k.ball(0, .22, -.035, .128, .11, .124, 14); for (let i = 0; i < 5; i++) k.tube(curve([[-.08 + i * .03, .285, .02], [-.03 + i * .03, .33, .08], [.04 + i * .024, .27, .12]], 6), t => .03 * (1 - t * .7), 7); }); }, right: b => { b.col('#dfe9ff').cyl(.27, 1.27, .36, .035, .008, .035, 12).cyl(.27, 1.27, .36, .007, .12, .007, 6); b.col(glow('#ffd98a', .3)).lathe(.27, 1.38, .36, [[.004, 0], [.03, .04], [.034, .13]], 12); b.col('#e2b04a').tube([[.285, 1.25, .26], [.275, 1.26, .285]], .058, 10); } } }
    ].map(person);

    yield;
    /* ================= the root ================= */
    const RT = mon('root', { pos: [268, 0, -26], yaw: -1.47 }), Q = { on: RT, pick: 'root', keep: .3 }, VORT = { R: 88, depth: 30 };
    const SKIN = '#c98a6c', BARK = '#22131f', BARK2 = '#3a1c2c', DOWN = r => -VORT.depth * Math.pow(clamp(1 - r / VORT.R, 0, 1), 1.7);
    // from the waist down he is roots, and they hold the sea open
    for (let g = 0; g < 4; g++) add({ ...Q, sway: [2.4, .12, .5 + g * .07, 24] }, b => {
        for (let i = g; i < 20; i += 4) { const a = i / 20 * TAU + rr(-.12, .12), L = rr(34, 66), up = i % 3 === 0 ? rr(9, 20) : rr(-2, 4), dx = Math.sin(a), dz = Math.cos(a), w = rr(-7, 7); const p = curve([[dx * 4, 3, dz * 4], [dx * 11 + w * .2, -10, dz * 11], [dx * L * .45 - dz * w, DOWN(L * .45) + 1.6, dz * L * .45 + dx * w], [dx * L * .75 + dz * w, DOWN(L * .75) + 2.5, dz * L * .75 - dx * w], [dx * L, DOWN(L) + up, dz * L]], 26), r = rr(3, 4.6); b.col(i % 2 ? BARK : BARK2).tube(p, t => r * Math.pow(1 - t, .62) + .12, 9); b.col(glow('#e0202c', .5)).tube(p.slice(2, 21).map((q, k) => [q[0] + Math.sin(k * 1.3) * r * .4, q[1] + r * (1 - k / 28) * .78, q[2] + Math.cos(k * 1.1) * r * .4]), t => .34 * (1 - t) + .06, 5); for (let k = 0; k < 3; k++) { const n = 9 + k * 5, q = p[n], s = k % 2 ? 1 : -1; b.col(BARK).tube(curve([q, [q[0] + dz * s * 5, q[1] + rr(2, 6), q[2] - dx * s * 5], [q[0] + dz * s * 9 + dx * 4, q[1] + rr(1, 9), q[2] - dx * s * 9 + dz * 4]], 8), t => r * .4 * (1 - t) + .08, 6); } }
        if (!g) b.col(BARK2).lathe(0, -26, 0, [[9, 0], [6, 12], [8.4, 24], [11, 30]], 18);
    });
    add({ ...Q, sway: [.6, .05, .8, 40] }, b => {
        b.push().at(0, 5, 0).sc(29);
        const prof = [[-.12, .33, .3, 0], [.05, .43, .47, .12], [.19, .44, .5, .14], [.36, .38, .33, .05], [.54, .47, .29, 0], [.68, .42, .24, -.01], [.78, .17, .15, 0], [.84, .1, .11, .01]], pr = y => { let i = 0; while (i < prof.length - 2 && y > prof[i + 1][0]) i++; const a = prof[i], c = prof[i + 1], t = clamp((y - a[0]) / (c[0] - a[0]), 0, 1), k = t * t * (3 - 2 * t); return [1, 2, 3].map(j => lerp(a[j], c[j], k)); };
        const tors = (g = 0) => (u, v) => { const a = u * TAU, y = lerp(-.12, .84, v), [rx, rz, z] = pr(y), pec = .035 * Math.exp(-Math.pow((y - .52) / .09, 2)) * Math.pow(Math.max(0, Math.cos(a)), 1) * (1 - Math.exp(-Math.pow(Math.sin(a) / .2, 2))); return [Math.sin(a) * (rx + g), y, Math.cos(a) * (rz + g + pec) + z]; };
        b.fuse(k => k.col(SKIN).grid(tors(), 48, 30));
        // a vest that has seen a lot of dinners
        const T = tors(.012); b.fuse(k => { const top = a => { const c = Math.abs(Math.sin(a)), f = Math.cos(a) > 0; return c > .86 ? .44 : c > .42 ? .755 : f ? lerp(.5, .62, c / .42) : .66; }; k.grid((u, v) => { const a = u * TAU, y1 = top(a), y = lerp(Math.cos(a) > 0 ? .1 - .05 * Math.abs(Math.sin(a)) : .03, y1, v); return T(u, (y + .12) / .96); }, 96, 20, { col: (u, v) => { const x = Math.sin(u * TAU), f = Math.cos(u * TAU) > 0; if (f && Math.hypot((x + .28) * 1.1, (v - .5) * 1.5) < .17) return hex('#b98f5a'); if (f && Math.hypot((x - .25) * 1.2, (v - .34) * 1.8) < .1) return hex('#c7a873'); return hex(Math.floor(u * 96) % 4 ? '#e6e0d2' : '#cfc7b8'); } }); });
        b.col('#2f3a66').grid((u, v) => { const a = u * TAU, [rx, rz, z] = pr(-.1 + v * .1); return [Math.sin(a) * (rx + .03), -.17 + v * .16, Math.cos(a) * (rz + .02) + z]; }, 40, 3); b.col('#f4efe4').tube([[-.03, -.03, .5], [-.06, -.22, .5]], .009, 5).tube([[.03, -.03, .5], [.05, -.26, .5]], .009, 5);
        // arms like dock ropes
        const arm = (s, p, r) => { const q = curve([[s * .43, .62, 0], ...p], 18); b.fuse(k => { k.col(SKIN).ball(s * .45, .62, 0, .19, .18, .19, 16).tube(q, t => r(t), 14); }); [0, 1].forEach(i => b.col('#8e4f48').tube(q.slice(9, 16).map((v, k) => [v[0] + s * (.03 - i * .05), v[1] + .075 + Math.sin(k + i) * .012, v[2] + .045]), .008, 5)); return q; };
        const rad = t => .165 - .05 * Math.exp(-Math.pow((t - .5) / .1, 2)) * .6 - Math.pow(Math.max(0, t - .62), 1.3) * .22;
        arm(1, [[.74, .44, .08], [.86, .24, .26], [.74, .34, .56], [.64, .47, .76]], rad); arm(-1, [[-.72, .44, .0], [-.9, .2, .08], [-.88, .04, .34], [-.68, .06, .6]], rad);
        b.push().at(.62, .47, .78).rx(-.95).rz(.3).ry(.2); hand(b, 1, .25, 1.05, SKIN); b.pop();
        b.push().at(-.62, .1, .68).rz(.12); b.col('#2f9a55').lathe(0, -.2, 0, [[0, 0], [.075, .005], [.078, .2], [.07, .27], [.03, .36], [.027, .47], [.034, .475], [.034, .5], [0, .5]], 16); b.col('#f4efe4').lathe(0, -.2, 0, [[.0795, .05], [.0795, .17]], 16); b.fuse(k => { for (let i = 0; i < 4; i++) k.col(SKIN).tube(curve([[-.09, -.12 + i * .055, -.05], [-.06, -.12 + i * .055, .085], [.05, -.12 + i * .055, .088], [.082, -.12 + i * .055, .02]], 8), .031, 8); k.ball(-.09, -.04, -.03, .06, .12, .07, 10); }); b.pop();
        b.col('#e2b04a').tube(Array.from({ length: 21 }, (_, i) => { const a = (i / 20 - .5) * 3; const c = Math.max(0, Math.cos(a)); return [Math.sin(a) * .17, .79 - c * c * .17, .03 + Math.cos(a) * .15 + c * c * .13]; }), .017, 7); b.col('#8e4f48').push().at(0, .085, .655).slab(circle(.022, 10, .014), .02).pop();
        // the face: all jaw, no shame
        b.push().at(0, .99, .05).rx(.1); b.fuse(k => { k.col(SKIN).ball(0, .02, 0, .165, .2, .175, 20).ball(0, -.17, .02, .17, .07, .14, 14); [-1, 1].forEach(s => k.ball(s * .17, 0, -.01, .032, .055, .035, 9).ball(s * .1, -.055, .09, .075, .065, .075, 12)); }); b.col('#8a6a68').grid((u, v) => { const a = (u - .5) * PI * 1.15, y = lerp(-.17, -.055, v); return [Math.sin(a) * (.172 - Math.pow((v - .6), 2) * .05), y, Math.cos(a) * .178 + .012]; }, 20, 6);
        b.col('#c9504a').ball(0, -.02, .19, .044, .045, .045, 12); [-1, 1].forEach(s => { b.ball(s * .034, -.034, .176, .024, .022, .022, 9); b.col('#8e4f48').tube([[s * .035, .01, .172], [s * .08, -.004, .168], [s * .125, .016, .135]], .012, 6); b.col('#f6ecd8').push().at(s * .072, .036, .163).ry(s * .38).rz(s * .14).slab(circle(.04, 14, .021), .02).pop(); b.col(glow('#ff2a1f', 1)).ball(s * .068, .036, .178, .0125, .0125, .01, 9); b.col('#2a1d22').push().at(s * .078, .076, .168).ry(s * .38).rz(s * .36).slab([[-.056, -.017], [.056, -.013], [.05, .016], [-.05, .02]], .036).pop(); });
        b.col('#2b0f16').push().at(.014, -.098, .186).rz(.12).slab([[-.075, .004], [-.05, -.026], [.05, -.03], [.092, .022], [.04, .012], [-.03, .014]], .016).pop(); for (let i = 0; i < 6; i++) b.col(i === 3 ? '#ffcf4a' : '#e8dcb4').push().at(-.04 + i * .021, -.099 + i * .0024, .196).slab([[-.009, -.011], [.009, -.011], [.009, .011], [-.009, .011]], .01).pop();
        b.col('#e6a78c').tube([[.1, .02, .152], [.128, -.05, .14], [.12, -.1, .137]], .007, 5); b.col('#2a2226').fuse(k => { [-1, 1].forEach(s => k.ball(s * .142, .075, -.05, .042, .075, .1, 10)); k.ball(0, .03, -.13, .15, .13, .07, 12); }); for (let i = 0; i < 7; i++) b.col('#2a2226').tube(curve([[-.155, .13 + i * .004, .06 - i * .032], [-.06, .218, .075 - i * .034], [.06, .216, .08 - i * .034], [.15, .15, .05 - i * .03 + (i % 2) * .02]], 10), t => .0072, 5); b.pop();
        b.pop();
    });
    // what came for revenge before
    const wrecks = [[34, 0, .34], [50, 2.3, .25], [60, 4.4, .2], [70, 1.2, .16], [44, 5.4, .28], [76, 3.4, .14]].map(([r, a, v], i) => { const q = add({ pick: 'root', keep: .25 }, b => {
        if (i % 3 === 2) { b.col('#6d4031').push().rz(1.25).cyl(0, -9, 0, .7, 19, .45, 8).pop(); b.col('#cfc3bf').grid((u, k) => [(u - .5) * 11, -.4 - k * 7 * (.6 + .4 * Math.sin(u * 9)), 1 + Math.sin(u * 5) * .7], 10, 4); return; }
        const L = 11 - i, side = s => (u, k) => { const w = 3.6 * Math.sqrt(1 - u * u); return [s * w * Math.pow(k, .6), k * 5.2 + u * u * 1.6 + (u < .06 ? Math.sin(k * 14) * .7 : 0), -u * L]; }; [1, -1].forEach(s => b.grid(side(s), 12, 6, { col: (u, k) => hex(Math.floor(k * 6) % 2 ? '#6d4031' : '#54302a') })); for (let k = 0; k < 4; k++) b.col('#3b2230').tube([[-3.2 + k * .1, 5, -1 - k * 2.2], [0, .5, -1 - k * 2.2], [3.2 - k * .1, 5, -1 - k * 2.2]], .24, 6); b.col('#3b2230').push().at(0, 1, -3).rz(.5).cyl(0, 0, 0, .4, 12, .25, 8).pop();
    }); q.orb = [r, a, v, i]; q.boat = true; return q; });

    const step = (t, still, hit, elapsed, struck) => {
        const s = still ? 0 : 1, beat = Math.pow(Math.max(0, Math.sin(t * 2.9)), 10) + .6 * Math.pow(Math.max(0, Math.sin(t * 2.9 - .75)), 10), e = 1 + (beat * .24 + (hit.giant || 0) * .5) * (still ? 0 : 1);
        turned += s * (t - lastT) * (.055 + (hit.giant || 0) * 3); halo.base = M.mul(halo.at, M.rz(-turned)); heart.base = M.mul(heart.at, M.s(e, e, 1 + (e - 1) * 2)); embers.base = M.mul(M.t(0, Math.sin(t * .3) * 14 * s, 0), M.ry(t * .05 * s)); lastT = t;
        for(const p of people)flinch(p,t,struck?elapsed-struck[p.i]:Infinity,still);
        wrecks.forEach(q => { const [r, a, v, i] = q.orb, k = a + t * v * s, x = Math.cos(k) * r, z = Math.sin(k) * r, sl = (DOWN(r + 2) - DOWN(r - 2)) / 4; q.m = M.mul(M.mul(M.mul(M.t(RT.pos[0] + x, DOWN(r) - .8 + Math.sin(t + i) * .5, RT.pos[2] + z), M.ry(-k + PI)), M.rz(-Math.atan(sl))), M.mul(M.rx(.12 * Math.sin(t * .7 + i)), M.rz(.3 * ((i % 3) - 1)))); });
    }; let turned = 0, lastT = 0;
    return { step, people, vortex: [RT.pos[0], RT.pos[2], VORT.R, VORT.depth], mouth: { root: [6, 42, 6] } };
}
