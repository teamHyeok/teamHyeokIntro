/**
 * scene.js — 팀혁 옥탑방: the room, the roof and every object in them.
 *
 * Units are metres. The room is x -3…3, z -2.6…2.6; its door is in the east
 * wall and opens onto the green roof (x 3…9.6). Objects are modelled facing
 * +z and then turned: W = π/2, S = π, E = -π/2.
 */
import { rrect, circle, V } from './engine.js';

const PI = Math.PI, W = PI / 2, S = PI, EA = -PI / 2;
const INK = '#1b1622', CHERRY = '#8c3527', CHERRY_D = '#6d271d', LIME = '#d4ff3f', CREAM = '#f3ead6', STEEL = '#c3cad0';
export const RY = -.18; // roof floor
export const FONT = "'Gmarket Sans','Pretendard',sans-serif", BODY = "'Pretendard','Apple SD Gothic Neo',sans-serif";

let seed = 11;
const rnd = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
const rr = (a, b) => a + rnd() * (b - a);

/** a closed outline rounded through its points */
const smooth = (p, n) => p.flatMap((_, i) => { const [a, b, c, d] = [-1, 0, 1, 2].map(k => p[(i + k + p.length) % p.length]); return Array.from({ length: n }, (_, k) => { const t = k / n; return [0, 1].map(m => .5 * (2 * b[m] + (c[m] - a[m]) * t + (2 * a[m] - 5 * b[m] + 4 * c[m] - d[m]) * t * t + (3 * b[m] - a[m] - 3 * c[m] + d[m]) * t * t * t)); }); });

export function buildScene(E) {
    /* ---------- canvas textures ---------- */
    const tex = (w, h, draw) => {
        const c = document.createElement('canvas'); c.width = w; c.height = h;
        const g = c.getContext('2d'); g.lineJoin = g.lineCap = 'round'; draw(g, w, h);
        const t = E.texture(c); t.draw = fn => { fn(g, w, h); t.up(); }; t.g = g; return t;
    };
    const fill = (g, c, w, h) => { g.fillStyle = c; g.fillRect(0, 0, w, h); };
    const wobble = (g, x0, y0, x1, y1, a = 1.5) => { const n = 6; g.beginPath(); g.moveTo(x0, y0); for (let i = 1; i <= n; i++) g.lineTo(x0 + (x1 - x0) * i / n + rr(-a, a), y0 + (y1 - y0) * i / n + rr(-a, a)); g.stroke(); };

    const wallTex = tex(512, 512, (g, w, h) => {
        fill(g, '#bfd3c9', w, h);
        for (let i = 0; i < 4; i++) { g.fillStyle = i % 2 ? '#b5cbc1' : '#c6d9cf'; g.fillRect(i * 128, 0, 128, h); }
        const flower = (x, y, s, c) => { g.fillStyle = c; for (let k = 0; k < 5; k++) { const a = k / 5 * PI * 2 - .3; g.beginPath(); g.ellipse(x + Math.cos(a) * s * .62, y + Math.sin(a) * s * .62, s * .5, s * .36, a, 0, 7); g.fill(); } g.fillStyle = '#e8b23c'; g.beginPath(); g.arc(x, y, s * .26, 0, 7); g.fill(); };
        const leaf = (x, y, a, s) => { g.save(); g.translate(x, y); g.rotate(a); g.fillStyle = '#7fa596'; g.beginPath(); g.ellipse(s * .9, 0, s, s * .34, 0, 0, 7); g.fill(); g.restore(); };
        [[64, 90], [320, 90], [192, 346], [448, 346]].forEach(([x, y], i) => { leaf(x, y + 16, 1.1, 26); leaf(x, y + 16, 2.1, 26); leaf(x, y + 50, 1.57, 22); flower(x, y, 30, i % 2 ? '#e88f7d' : '#f6efe1'); });
        [[192, 90], [448, 90], [64, 346], [320, 346]].forEach(([x, y]) => { g.fillStyle = '#8fb3a5'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); g.beginPath(); g.arc(x, y + 128, 4, 0, 7); g.fill(); });
    });
    const floorTex = tex(512, 512, (g, w, h) => {
        fill(g, '#dca63f', w, h); g.strokeStyle = '#c48d2c'; g.lineWidth = 5; g.strokeRect(0, 0, w, h);
        g.lineWidth = 2.5; g.strokeStyle = '#cd9632'; for (let i = 0; i < 26; i++) { const y = rr(10, h - 10), x = rr(0, w * .7); wobble(g, x, y, x + rr(40, 150), y, 2); }
        g.strokeStyle = '#e9bb5d'; g.lineWidth = 3; g.strokeRect(34, 34, w - 68, h - 68);
    });
    const greenTex = tex(512, 512, (g, w, h) => {
        fill(g, '#2f9160', w, h); g.strokeStyle = '#278053'; g.lineWidth = 3;
        for (let i = 0; i < 40; i++) { const y = rr(0, h), x = rr(0, w * .8); wobble(g, x, y, x + rr(30, 120), y + rr(-3, 3), 3); }
        g.fillStyle = '#3aa36f'; for (let i = 0; i < 12; i++) { g.beginPath(); g.ellipse(rr(20, w - 20), rr(20, h - 20), rr(8, 34), rr(4, 14), rr(0, 3), 0, 7); g.fill(); }
        g.strokeStyle = '#1f6b46'; g.lineWidth = 3; g.beginPath(); g.moveTo(330, 0); g.lineTo(318, 90); g.lineTo(342, 160); g.lineTo(326, 230); g.stroke();
    });

    /* ---------- registry ---------- */
    const picks = {}; let pid = 0;
    const item = (key, zone, eye, look, mark) => { picks[key] = { key, id: ++pid, zone, eye, look, mark: mark || look, n: {} }; return picks[key]; };
    const add = (p, fn, o = {}) => E.add(fn, Object.assign({ pick: p ? p.id : 0 }, o));

    /* ================================================== the shell */
    // wall in its own frame: faces +z, u runs along local x. hole = [u0,u1,y0,y1]
    const wall = (w, holes, pos, ry) => {
        const cut = []; let u = -w / 2;
        holes.forEach(([a, b, c, d]) => { cut.push([u, a, 0, 2.5]); if (c > 0) cut.push([a, b, 0, c]); if (d < 2.5) cut.push([a, b, d, 2.5]); u = b; }); cut.push([u, w / 2, 0, 2.5]);
        const face = (z, flip, s) => b => b.fuse(() => cut.forEach(([a, c, y0, y1]) => {
            const uv = [a * s, -y1 * s, c * s, -y0 * s];
            if (!flip) b.quad([a, y0, z], [c, y0, z], [c, y1, z], [a, y1, z], uv, false); else b.quad([c, y0, z], [a, y0, z], [a, y1, z], [c, y1, z], uv, false);
        }));
        add(null, face(0, 0, .8), { pos, rot: [0, ry, 0], tex: wallTex });
        add(null, b => { b.col('#d8cbb4'); face(-.14, 1, 1)(b); holes.forEach(([a, c, y0, y1]) => { b.col(CHERRY); b.fuse(() => { b.box(a - .03, y0 - .04, -.05, .08, y1 - y0 + .1, .24); b.box(c + .03, y0 - .04, -.05, .08, y1 - y0 + .1, .24); b.box((a + c) / 2, y1 - .01, -.05, c - a + .14, .08, .24); if (y0 > 0) b.box((a + c) / 2, y0 - .07, -.05, c - a + .2, .08, .3); }); }); }, { pos, rot: [0, ry, 0] });
        // skirting and cornice, broken at the door
        add(null, b => { b.col(CHERRY); let x = -w / 2; holes.filter(h => !h[2]).concat([[w / 2, w / 2]]).forEach(([a, c]) => { if (a > x) b.box((x + a) / 2, 0, .02, a - x, .1, .04); x = c; }); b.box(0, 2.38, .03, w, .12, .07); }, { pos, rot: [0, ry, 0] });
    };
    wall(5.2, [], [-3, 0, 0], W);
    wall(6, [[.95, 2.15, 1.14, 1.98]], [0, 0, -2.6], 0);
    wall(6, [[1.05, 2.35, 1.02, 1.96]], [0, 0, 2.6], S);
    wall(5.2, [[-.95, .95, 0, 2.08]], [3, 0, 0], EA);
    add(null, b => b.fuse(() => { for (let i = 0; i < 6; i++) for (let j = 0; j < 6; j++) { const x = -3 + i, z = -2.6 + j * 5.2 / 6; b.quad([x, 0, z + 5.2 / 6], [x + 1, 0, z + 5.2 / 6], [x + 1, 0, z], [x, 0, z], [0, 0, 1, 1], false); } }), { tex: floorTex });
    add(null, b => {
        b.col('#e6e4da').quad([-3, 2.5, -2.6], [3, 2.5, -2.6], [3, 2.5, 2.6], [-3, 2.5, 2.6]);
        b.col('#cfd3cd'); [-1, 1].forEach(x => b.box(x, 2.488, 0, .02, .012, 5.2)); b.box(0, 2.488, 0, 6, .012, .02);
        b.col('#a9a79f').box(.1, 2.5, 0, 6.9, .2, 6);             // roof slab
        b.col('#2f9160').box(.1, 2.7, 0, 6.7, .02, 5.8);
        b.col('#8d8b84').box(3.12, -.18, 0, .5, .16, 2.3);          // door step
        b.col(CHERRY_D).box(3.06, -.02, 0, .24, .035, 1.94);
    });
    // window frames and curtains
    add(null, b => { b.col('#ece7da'); const f = (x, y, z, w, h) => b.fuse(() => { b.box(x, y, z, .04, h, .04); b.box(x, y + h * .62, z, w, .035, .035); }); f(1.55, 1.14, -2.598, 1.2, .84); f(-1.7, 1.02, 2.598, 1.3, .94); });
    const curtTex = tex(256, 256, (g, w, h) => { fill(g, '#e0664d', w, h); g.fillStyle = '#c9523b'; for (let i = 0; i < 8; i++) g.fillRect(i * 32 + 18, 0, 12, h); g.fillStyle = '#f4d9a8'; for (let y = 0; y < 5; y++) for (let x = 0; x < 8; x++) { g.beginPath(); g.arc(x * 32 + 9 + (y % 2) * 14, y * 54 + 22, 5, 0, 7); g.fill(); } });
    add(null, b => { b.col(CHERRY_D).cyl(0, 0, 0, .018, 1.9, .018, 8); b.ball(0, 0, 0, .035); b.ball(0, 1.9, 0, .035); }, { pos: [-.75, 2.12, 2.43], rot: [0, 0, PI / 2] });
    [[-2.45, .52], [-.95, .52]].forEach(([x, w], i) => add(null, b => b.cloth(0, 0, 0, w, 1.28, 14, 6), { pos: [x, 2.11, 2.41], rot: [0, S, 0], tex: curtTex, wave: [.035, 22 + i * 3, 1.1, 1] }));

    // ceiling lamp — the light everything in the room is drawn by
    const lamp = item('lamp', 'room', [1.1, 1.55, .5], [0, 2.05, 0], [0, 2.02, 0]);
    lamp.n.body = add(lamp, b => { b.col(CHERRY).box(0, .2, 0, .5, .04, .5); [[-.24, -.24], [.24, -.24], [-.24, .24], [.24, .24]].forEach(([x, z]) => b.box(x, 0, z, .035, .2, .035)); b.box(0, 0, .24, .5, .03, .03); b.box(0, 0, -.24, .5, .03, .03); b.box(.24, 0, 0, .03, .03, .5); b.box(-.24, 0, 0, .03, .03, .5); b.col(INK).cyl(0, .24, 0, .012, .14, .012, 6); }, { pos: [0, 2.13, 0], cast: false });
    lamp.n.glow = add(lamp, b => b.col('#fff4cf').box(0, .02, 0, .43, .17, .43), { pos: [0, 2.13, 0], emis: 1, cast: false });
    lamp.n.pull = add(lamp, b => { b.col('#eee').cyl(0, -.16, 0, .005, .16, .005, 5); b.col(LIME).ball(0, -.18, 0, .026); }, { pos: [.0, 2.13, .3], cast: false });

    /* ================================================== west wall: 작업대 */
    add(null, b => {
        b.col(CHERRY).box(0, .7, 0, 3.1, .045, .78); b.col(CHERRY_D);
        [-1.5, 1.5].forEach(x => { b.box(x, 0, -.33, .06, .7, .06); b.box(x, 0, .33, .06, .7, .06); });
        b.col('#a5462f').box(1.12, .12, 0, .66, .56, .68); b.col(CHERRY); [.14, .33, .52].forEach(y => { b.box(1.12, y, .345, .6, .16, .02); }); b.col('#e8b23c'); [.21, .4, .59].forEach(y => b.box(1.12, y, .36, .14, .025, .02));
        b.col(STEEL).box(-.55, .0, -.1, .34, .46, .5); b.col('#33343c').box(-.55, .1, .155, .26, .015, .01); b.box(-.55, .15, .155, .26, .015, .01); b.col('#ff6a4d').box(-.45, .36, .155, .03, .03, .012); // PC under the desk
    }, { pos: [-2.58, 0, 0], rot: [0, W, 0] });
    // cups, cables, clutter
    add(null, b => {
        b.col('#3f6ea8').cyl(-1.36, .745, -.2, .045, .11, .05, 14, false); b.col('#f1c84b').box(-1.37, .8, -.21, .014, .16, .014); b.col('#e0664d').push().at(-1.35, .8, -.2).rz(-.25).box(0, 0, 0, .014, .15, .014).pop();
        b.col('#fff').cyl(-.5, .745, .25, .04, .09, .045, 14, false); b.ring(-.555, .79, .25, .028, .008); b.col('#4b2a1c').cyl(-.5, .81, .25, .041, .002, .041, 14);
        b.col(INK).tube([[.15, .76, -.36], [.4, .755, -.34], [.62, .755, -.36], [.8, .5, -.37], [.7, .1, -.36]], .01);
    }, { pos: [-2.58, 0, 0], rot: [0, W, 0] });

    // CRT — 관심사별 정보 사이트
    const crt = item('sites', 'room', [-1.62, 1.12, .02], [-2.6, .98, .02], [-2.3, 1.3, 0]);
    add(crt, b => {
        b.col('#d9d3c2').push().at(0, .06, 0).box(0, 0, -.1, .4, .05, .34);
        b.col('#e4decd').push().at(0, .27, .04).slab(rrect(.56, .46, .05), .3); b.pop(); b.col('#cfc8b6').push().at(0, .27, -.2).slab(rrect(.42, .36, .06), .24); b.pop().pop();
        b.col('#e4decd').box(0, 0, .36, .5, .025, .17); b.col('#fbf7ec'); for (let j = 0; j < 4; j++) for (let i = 0; i < 11; i++) b.box(-.21 + i * .042, .025, .305 + j * .038, .034, .012, .03);
        b.col('#e4decd').push().at(.36, .02, .36).ball(0, 0, 0, .035, .022, .052).pop();
        b.col('#4dc46b').box(.21, .1, .195, .025, .012, .012);
    }, { pos: [-2.62, .745, .02], rot: [0, W, 0] });
    crt.n.tex = tex(512, 384, (g, w, h) => fill(g, '#0d1a14', w, h));
    crt.n.screen = add(crt, b => b.quad([-.215, .135, .235], [.215, .135, .235], [.215, .445, .235], [-.215, .445, .235]), { pos: [-2.62, .745, .02], rot: [0, W, 0], tex: crt.n.tex, emis: .92 });
    add(crt, b => { b.col('#3a3a44').fuse(() => { b.box(0, .445, .2, .47, .018, .075); b.box(0, .118, .2, .47, .018, .075); b.box(-.226, .118, .2, .018, .345, .075); b.box(.226, .118, .2, .018, .345, .075); }); }, { pos: [-2.62, .745, .02], rot: [0, W, 0] });

    // 순공야르 — a timer that counts how long you have been here
    const timer = item('study-timer', 'room', [-1.72, 1.02, -.62], [-2.55, .84, -.66], [-2.5, 1.0, -.66]);
    timer.n.tex = tex(512, 256, (g, w, h) => fill(g, '#050608', w, h));
    add(timer, b => { b.col('#23242c').push().rx(-.22).slab(rrect(.42, .22, .04), .1).pop(); b.col('#3b3d48').box(0, -.12, -.02, .3, .03, .16); b.col('#7ff3ee').cyl(.12, .105, -.03, .025, .025, .025, 12); b.cyl(-.12, .105, -.03, .025, .025, .025, 12); }, { pos: [-2.5, .87, -.66], rot: [0, W - .12, 0] });
    timer.n.face = add(timer, b => b.push().rx(-.22).quad([-.19, -.085, .053], [.19, -.085, .053], [.19, .085, .053], [-.19, .085, .053]).pop(), { pos: [-2.5, .87, -.66], rot: [0, W - .12, 0], tex: timer.n.tex, emis: .95 });

    // 사기카메라
    const cam = item('sowa-filter', 'room', [-1.72, 1.08, .74], [-2.5, .84, .7], [-2.45, 1.02, .7]);
    cam.n.body = add(cam, b => {
        b.col('#f1e8d8').slab(rrect(.3, .17, .035), .1); b.col('#8a6b4e').box(0, -.06, .0, .302, .085, .104);
        b.col('#f1e8d8').box(0, .08, 0, .1, .035, .08); b.col('#2b2b33').cyl(-.1, .085, 0, .02, .025, .02, 12); b.col('#e8b23c').cyl(.1, .085, 0, .018, .02, .018, 12);
        b.push().rx(PI / 2).col('#2b2b33').cyl(0, .04, 0, .075, .05, .07, 24); b.col('#c3cad0').cyl(0, .09, 0, .068, .02, .064, 24); b.col('#16202c').cyl(0, .105, 0, .05, .012, .05, 24); b.col('#8fd3ff').ball(-.016, .115, -.016, .012); b.pop();
        b.col('#fff3b8').box(.105, .035, .052, .05, .035, .01);
    }, { pos: [-2.45, .832, .7], rot: [0, W + .15, 0] });

    // 글쟁이들 — typewriter
    const typ = item('geuljaengideul', 'room', [-1.7, 1.2, 1.24], [-2.55, .88, 1.2], [-2.5, 1.12, 1.2]);
    typ.n.tex = tex(384, 512, (g, w, h) => fill(g, '#fbf8f0', w, h));
    add(typ, b => {
        b.col('#e2703a').push().at(0, .06, 0).fuse(() => { b.push().at(0, .03, -.06).slab(rrect(.42, .17, .05), .2).pop(); b.push().at(0, -.02, .1).rx(.35).slab(rrect(.42, .07, .03), .2).pop(); }).pop();
        b.col('#2b2b33').push().at(0, .165, -.09).rz(PI / 2).cyl(0, -.25, 0, .03, .5, .03, 14).pop();
        b.col('#fbf8f0'); for (let j = 0; j < 3; j++) for (let i = 0; i < 9; i++) b.cyl(-.16 + i * .04 + (j % 2) * .01, .083 - j * .021, .055 + j * .05, .014, .016, .014, 8);
        b.col(STEEL).tube([[-.25, .17, -.09], [-.31, .19, -.05]], .008);
    }, { pos: [-2.55, .755, 1.2], rot: [0, W + .1, 0] });
    typ.n.paper = add(typ, b => b.quad([-.13, 0, 0], [.13, 0, 0], [.13, .3, -.05], [-.13, .3, -.05]), { pos: [-2.63, .93, 1.21], rot: [0, W + .1, 0], tex: typ.n.tex });

    // 가훈 — nine rules
    const rules = item('rules', 'room', [-1.5, 1.72, 0], [-3, 1.8, 0], [-2.95, 1.8, 0]);
    const ruleTex = tex(1024, 640, (g, w, h) => {
        fill(g, '#f7f1e1', w, h); g.fillStyle = INK; g.textAlign = 'center'; g.font = `700 82px ${FONT}`; g.fillText('가 훈', w / 2, 108);
        g.font = `600 29px ${BODY}`; g.textAlign = 'left';
        ['만들고 싶은 걸 만든다', '대장 빼고 개발자 동료는 안 받는다', '네 명을 넘기지 않는다', '번 돈은 공평히 나눈다', '만든 것은 뒤돌아보지 않는다', '돈은 적게, 만들기 먼저', '커지면 넘기거나 놓아준다', '시작부터 끝까지 25일', '동료를 존중하고 존경한다'].forEach((t, i) => {
            const x = i < 5 ? 84 : 566, y = 188 + (i % 5) * 78; g.fillStyle = '#c23a26'; g.fillText(String(i + 1), x, y); g.fillStyle = INK; g.fillText(t, x + 34, y);
        });
        g.fillStyle = '#c23a26'; g.fillRect(860, 508, 78, 78); g.fillStyle = '#f7f1e1'; g.font = `700 32px ${FONT}`; g.textAlign = 'center'; g.fillText('팀', 899, 543); g.fillText('혁', 899, 576);
    });
    add(rules, b => b.col(CHERRY_D).box(0, 0, 0, 1.16, .76, .05), { pos: [-2.97, 1.43, 0], rot: [0, W, 0] });
    add(rules, b => b.quad([-.53, .05, .03], [.53, .05, .03], [.53, .71, .03], [-.53, .71, .03]), { pos: [-2.97, 1.43, 0], rot: [0, W, 0], tex: ruleTex });

    // 작심 한달 — calendar and the bear
    const cal = item('dare30', 'room', [-1.2, 1.66, -1.6], [-3, 1.7, -1.5], [-2.9, 1.9, -1.0]);
    cal.n.tex = tex(512, 640, (g, w, h) => fill(g, '#fff', w, h));
    add(cal, b => { b.col('#fff').box(0, 0, 0, .52, .66, .015); b.col('#e0503c').box(0, .6, .004, .52, .07, .02); b.col(STEEL); for (let i = 0; i < 6; i++) b.ring(-.2 + i * .08, .665, .008, .014, .004, 0, PI * 2, 10, 5); }, { pos: [-2.98, 1.32, -1.2], rot: [0, W, 0] });
    cal.n.page = add(cal, b => b.quad([-.255, .005, .012], [.255, .005, .012], [.255, .6, .012], [-.255, .6, .012]), { pos: [-2.98, 1.32, -1.2], rot: [0, W, 0], tex: cal.n.tex });
    add(cal, b => { b.col(CHERRY).box(0, 0, .12, .5, .03, .24); b.col(CHERRY_D).box(-.18, -.1, .04, .03, .1, .08); b.box(.18, -.1, .04, .03, .1, .08); }, { pos: [-3, 1.66, -1.98], rot: [0, W, 0] });
    cal.n.bear = add(cal, b => {
        b.col('#fbfaf6').fuse(() => { b.ball(0, .13, 0, .12, .13, .1); b.ball(-.07, .02, .07, .045, .035, .06); b.ball(.07, .02, .07, .045, .035, .06); b.ball(-.12, .15, .03, .04, .06, .04); });
        b.fuse(() => { b.ball(0, .33, 0, .14, .12, .115); b.ball(-.11, .43, 0, .05); b.ball(.11, .43, 0, .05); });
        b.col('#f4b8b0').ball(-.085, .305, .09, .026, .02, .012); b.ball(.085, .305, .09, .026, .02, .012);
        b.col(INK).ball(-.045, .345, .109, .013); b.ball(.045, .345, .109, .013); b.ball(0, .32, .117, .014, .01, .01);
    }, { pos: [-2.86, 1.69, -1.98], rot: [0, W - .3, 0] });
    cal.n.arm = add(cal, b => b.col('#fbfaf6').ball(.0, .06, 0, .036, .075, .036), { pos: [.11, .17, .02], rot: [0, 0, -.9], parent: cal.n.bear });

    // 소중필터 — photos drying on a line
    const film = item('sojung-filter', 'room', [-1.95, 1.7, -1.35], [-1.95, 1.82, -2.6], [-2.05, 2.02, -2.5]);
    add(film, b => b.col('#eee').tube(Array.from({ length: 13 }, (_, i) => { const t = i / 12; return [-2.95 + t * 2, 2.18 - Math.sin(t * PI) * .13, -2.5]; }), .006, 5));
    const photo = (sky, sea, sun, kind) => tex(256, 300, (g, w, h) => {
        fill(g, '#fdfbf4', w, h); g.save(); g.beginPath(); g.rect(18, 18, 220, 214); g.clip(); g.fillStyle = sky; g.fillRect(0, 0, w, h);
        g.fillStyle = sun; g.beginPath(); g.arc(kind === 1 ? 90 : 160, 96, 34, 0, 7); g.fill(); g.fillStyle = sea;
        if (kind === 0) { g.fillRect(0, 150, w, h); g.strokeStyle = sun; g.lineWidth = 4; for (let i = 0; i < 5; i++) wobble(g, 120 - i * 6, 164 + i * 14, 200 + i * 6, 164 + i * 14); }
        if (kind === 1) { for (let i = 0; i < 7; i++) g.fillRect(i * 38 - 6, 130 + (i * 53 % 60), 34, 140); }
        if (kind === 2) { g.beginPath(); g.moveTo(0, 210); g.lineTo(80, 110); g.lineTo(140, 180); g.lineTo(200, 90); g.lineTo(256, 190); g.lineTo(256, 300); g.lineTo(0, 300); g.fill(); }
        if (kind === 3) { for (let k = 0; k < 6; k++) { const a = k / 6 * PI * 2; g.beginPath(); g.ellipse(128 + Math.cos(a) * 42, 126 + Math.sin(a) * 42, 34, 22, a, 0, 7); g.fill(); } g.fillStyle = '#f3c23c'; g.beginPath(); g.arc(128, 126, 24, 0, 7); g.fill(); }
        g.restore();
    });
    film.n.photos = [['#f0a35e', '#a8412e', '#fff0b8', 0], ['#7fb0c4', '#35556b', '#f7f3dc', 1], ['#d8d2c4', '#5e5a55', '#fff', 2], ['#e7b8c2', '#c44a63', '#ffe7ec', 3], ['#a9c69a', '#49703f', '#f6f0c4', 2]].map((p, i) => {
        const t = (i + .75) / 5.5, x = -2.95 + t * 2, y = 2.18 - Math.sin(t * PI) * .13;
        const n = add(film, b => b.quad([-.13, -.32, 0], [.13, -.32, 0], [.13, -.015, 0], [-.13, -.015, 0]), { pos: [x, y, -2.48], rot: [0, 0, (i % 2 ? .05 : -.06)], tex: photo(...p) });
        add(film, b => b.col('#e0b35a').box(0, -.045, .004, .022, .06, .018), { parent: n }); return n;
    });

    // 혁명가들 — the picket in the corner
    const pick = item('hyeokmyeonggadeul', 'room', [-1.62, 1.35, -1.5], [-2.72, 1.12, -2.36], [-2.62, 1.5, -2.25]);
    const picketTex = tex(512, 340, (g, w, h) => { fill(g, LIME, w, h); g.fillStyle = INK; g.textAlign = 'center'; g.font = `700 92px ${FONT}`; g.fillText('오늘,', w / 2, 150); g.fillText('여기서.', w / 2, 262); });
    pick.n.sign = add(pick, b => { b.col('#f2efe6').cyl(0, 0, 0, .022, 1.2, .022, 10); b.col(LIME).push().at(0, 1.32, .02).slab(rrect(.66, .44, .04), .03).pop(); }, { pos: [-2.62, 0, -2.22], rot: [-.13, .72, .05] });
    add(pick, b => b.quad([-.31, 1.12, .037], [.31, 1.12, .037], [.31, 1.52, .037], [-.31, 1.52, .037]), { parent: pick.n.sign, tex: picketTex });
    pick.n.mega = add(pick, b => { b.push().rx(PI / 2); b.col('#f6f3ea').lathe(0, 0, 0, [[.03, -.16], [.045, -.06], [.05, 0], [.14, .2], [.15, .2], [.13, .19], [.0, .02]], 20); b.col('#e0503c').lathe(0, 0, 0, [[.143, .19], [.16, .2], [.16, .22], [.14, .22]], 20); b.pop(); b.col('#2b2b33').box(0, -.15, -.06, .04, .12, .05); }, { pos: [-2.2, .18, -2.3], rot: [.12, .7, 0] });

    // 예술가들 — easel
    const art = item('yesulgadeul', 'room', [-.62, 1.4, -.5], [-.68, 1.12, -2.2], [-.72, 1.52, -2.1]);
    art.n.tex = tex(512, 512, (g, w, h) => fill(g, '#101c28', w, h));
    add(art, b => {
        b.col('#b98046'); const leg = (x0, z0, x1, z1, y1) => b.tube([[x0, 0, z0], [x1, y1, z1]], .02, 6);
        leg(-.38, .16, -.05, -.02, 1.62); leg(.38, .16, .05, -.02, 1.62); leg(0, -.45, 0, -.04, 1.5); b.box(0, .66, .1, .82, .035, .09); b.box(0, 1.42, .0, .1, .05, .06);
        b.col('#f3ead6').push().at(0, 1.06, .055).rx(-.08).slab(rrect(.76, .72, .006, 1), .035).pop();
        b.col('#c98a4b').push().at(.33, .7, .12).slab(circle(.1, 16, .07), .012); b.pop();
    }, { pos: [-.72, 0, -2.1], rot: [0, .06, 0] });
    art.n.canvas = add(art, b => b.push().at(0, 1.06, .076).rx(-.08).quad([-.36, -.34, 0], [.36, -.34, 0], [.36, .34, 0], [-.36, .34, 0]).pop(), { pos: [-.72, 0, -2.1], rot: [0, .06, 0], tex: art.n.tex });

    /* ================================================== north wall: 부엌 */
    const chef = item('black-white-chef', 'room', [2.2, 1.62, -.75], [2.32, 1.02, -2.35], [2.3, 1.22, -2.25]);
    add(null, b => {
        b.col('#e9e2d2').box(1.85, .06, -2.3, 2.2, .76, .58); b.col('#3a2b2b').box(1.85, 0, -2.32, 2.16, .06, .5); b.col('#b9c0c4').box(1.85, .82, -2.29, 2.24, .045, .62);
        b.col('#d7cdb8'); [1.12, 1.6, 2.08, 2.58].forEach(x => { b.box(x, .12, -2.0, .43, .64, .02); }); b.col(CHERRY); [1.28, 1.44, 2.24, 2.42].forEach(x => b.box(x, .42, -1.985, .025, .14, .02));
        b.col('#8d969c').box(1.35, .868, -2.3, .56, .006, .4); b.col(STEEL).tube([[1.35, .86, -2.52], [1.35, 1.1, -2.52], [1.35, 1.16, -2.46], [1.35, 1.12, -2.36]], .015);
        b.col('#dfe5e2').box(1.85, .866, -2.59, 2.24, .22, .012);
    });
    add(chef, b => {
        b.col('#2b2b33').box(2.28, .866, -2.3, .84, .05, .46); b.col('#15151b'); [2.08, 2.48].forEach(x => { b.cyl(x, .915, -2.32, .1, .015, .1, 16); b.col('#c3cad0').push().at(x, .89, -2.065).rx(PI / 2).cyl(0, 0, 0, .025, .02, .025, 12).pop(); b.col('#15151b'); });
        b.col('#23232b').cyl(2.08, .93, -2.32, .13, .15, .135, 24); b.box(1.93, 1.03, -2.32, .05, .02, .05); b.box(2.23, 1.03, -2.32, .05, .02, .05);
        b.col('#f8f5ec').cyl(2.5, .93, -2.32, .125, .13, .13, 24); b.box(2.355, 1.02, -2.32, .05, .02, .05); b.box(2.645, 1.02, -2.32, .05, .02, .05);
        // two knives on the wall
        b.col('#4a3024').box(2.55, 1.62, -2.585, .5, .05, .02);
        b.push().at(2.44, 1.66, -2.565).col('#eef2f4').slab([[-.03, -.3], [.035, -.24], [.035, 0], [-.03, 0]], .008); b.col('#17171d').box(0, 0, 0, .04, .13, .022).pop();
        b.push().at(2.66, 1.66, -2.565).col('#eef2f4').slab([[-.03, -.3], [.035, -.24], [.035, 0], [-.03, 0]], .008); b.col('#fbf7ec').box(0, 0, 0, .04, .13, .022).pop();
    });
    chef.n.lids = [['#23232b', 2.08, 1.08], ['#f8f5ec', 2.5, 1.06]].map(([c, x, y]) => add(chef, b => { b.col(c).lathe(0, 0, 0, [[.138, 0], [.12, .03], [.05, .05], [0, .052]], 24); b.col('#e8b23c').ball(0, .065, 0, .022); }, { pos: [x, y, -2.32] }));
    chef.n.steam = Array.from({ length: 6 }, (_, i) => add(chef, b => b.col('#fff').ball(0, 0, 0, .04), { pos: [i % 2 ? 2.5 : 2.08, 1.2, -2.32], vis: false, cast: false, emis: .7 }));
    // fridge
    add(null, b => {
        b.col('#e8dfc9').push().at(.26, .8, -2.27).slab(rrect(.62, 1.5, .08), .58).pop(); b.col('#2b2b33').box(.26, 1.0, -1.975, .6, .012, .012); b.col(STEEL).box(.02, 1.08, -1.965, .03, .22, .035); b.box(.02, .7, -1.965, .03, .22, .035);
        b.col('#e0503c').box(.35, 1.28, -1.975, .07, .07, .012); b.col('#3f6ea8').box(.44, 1.2, -1.975, .05, .05, .012); b.col('#fdf6b8').push().at(.22, 1.32, -1.972).rz(.08).box(0, -.06, 0, .11, .11, .006).pop(); b.col('#fff').push().at(.36, .8, -1.972).rz(-.05).box(0, -.1, 0, .2, .26, .004).pop();
        b.col('#8a5b36').box(.26, 1.56, -2.3, .4, .22, .3); b.col('#d9a15f').box(.26, 1.7, -2.148, .1, .02, .004);
    });

    /* ================================================== south side */
    // 언제자요 — bedding, sprout, alarm clock
    const bed = item('please-sleep', 'room', [-.85, 1.0, .7], [-1.62, .22, 1.7], [-1.45, .52, 1.6]);
    const quiltTex = tex(512, 512, (g, w, h) => { const c = ['#e9e4d6', '#5d84b8', '#e0664d', '#f0c04e']; for (let j = 0; j < 4; j++) for (let i = 0; i < 4; i++) { g.fillStyle = c[(i * 3 + j * 2 + (i * j) % 3) % 4]; g.fillRect(i * 128, j * 128, 128, 128); g.strokeStyle = 'rgba(27,22,34,.55)'; g.setLineDash([9, 8]); g.lineWidth = 3; g.strokeRect(i * 128 + 9, j * 128 + 9, 110, 110); g.setLineDash([]); } });
    add(bed, b => {
        b.col('#f3efe4').push().at(0, .08, 0).rx(PI / 2).slab(rrect(1.75, .95, .1), .14, true).pop();
        b.col('#fff').push().at(-.66, .21, 0).ball(0, 0, 0, .2, .085, .33).pop();
    }, { pos: [-1.95, 0, 2.05] });
    add(bed, b => { b.fuse(() => { const N = 14, P = (i, j) => { const u = i / N, v = j / 8; return [-.38 + u * 1.32, .2 + Math.sin(u * 9 + v * 3) * .018 + Math.sin(v * PI) * .05 - (v < .1 || v > .9 ? .12 : 0) - (u > .95 ? .13 : 0), -.56 + v * 1.1]; }; for (let j = 0; j < 8; j++) for (let i = 0; i < N; i++) b.quad(P(i, j + 1), P(i + 1, j + 1), P(i + 1, j), P(i, j), [i / N, j / 8, (i + 1) / N, (j + 1) / 8], false); }); }, { pos: [-1.95, 0, 2.05], tex: quiltTex });
    bed.n.sprout = add(bed, b => {
        b.col('#7cc35a').fuse(() => { b.ball(0, .13, 0, .14, .13, .13); b.ball(-.07, .02, .05, .04, .03, .05); b.ball(.07, .02, .05, .04, .03, .05); });
        b.col('#5da23f').tube([[0, .24, 0], [.01, .34, 0]], .014); b.push().at(.01, .34, 0).rz(.5).ball(.12, .02, 0, .13, .03, .07); b.pop(); b.push().at(.01, .34, 0).rz(-.5).ball(-.12, .02, 0, .13, .03, .07); b.pop();
        b.col(INK).ball(-.045, .15, .12, .013); b.ball(.045, .15, .12, .013); b.col('#fff').ball(0, .07, .13, .09, .055, .045);
    }, { pos: [-1.12, 0, 1.5], rot: [0, 2.6, 0] });
    bed.n.tex = tex(256, 256, (g, w, h) => fill(g, '#fff', w, h));
    bed.n.clock = add(bed, b => {
        b.push().at(0, .13, 0).rx(PI / 2).col('#4d8fcc').cyl(0, -.04, 0, .11, .08, .11, 28).pop(); b.col('#e8b23c').ball(-.07, .25, 0, .045, .035, .045); b.ball(.07, .25, 0, .045, .035, .045); b.col('#2b2b33').box(0, .25, 0, .02, .05, .02); b.box(-.06, 0, 0, .02, .04, .02); b.box(.06, 0, 0, .02, .04, .02);
    }, { pos: [-1.6, 0, 1.36], rot: [0, 2.75, 0] });
    add(bed, b => b.push().at(0, .13, .042).slab(circle(.095, 28), .002).pop(), { parent: bed.n.clock, tex: bed.n.tex });

    // 냥냥 튜너 — the guitarist's corner
    const cat = item('nyangnyang-tuner', 'room', [-.12, 1.0, 1.0], [-.22, .68, 2.2], [-.3, .98, 2.05]);
    add(cat, b => { // amp
        b.col('#2b2b33').box(0, .03, 0, .6, .48, .3); b.col('#8a6b4e').box(0, .07, .152, .53, .3, .01); b.col('#c3cad0').box(0, .4, .152, .53, .07, .012); b.col('#17171d'); for (let i = 0; i < 6; i++) b.push().at(-.2 + i * .08, .435, .16).rx(PI / 2).cyl(0, 0, 0, .017, .02, .017, 10).pop();
        b.col('#fff').box(-.19, .1, .16, .1, .03, .006);
    }, { pos: [-.32, 0, 2.28], rot: [0, S, 0] });
    cat.n.guitar = add(cat, b => { // electric guitar on a stand
        const body = smooth([[0, -.27], [.13, -.25], [.2, -.14], [.17, -.02], [.13, .05], [.16, .13], [.19, .22], [.13, .22], [.06, .12], [-.05, .12], [-.12, .24], [-.2, .27], [-.17, .14], [-.14, .05], [-.17, -.03], [-.21, -.14], [-.14, -.25]], 3);
        b.push().at(0, .42, 0).rx(-.12).rz(.06);
        b.col('#e2523b').slab(body, .055, true); b.col('#fbf7ec').push().at(.03, -.03, .03).slab(smooth([[-.06, -.1], [.09, -.13], [.12, -.02], [.08, .1], [.1, .17], [-.02, .11], [-.09, .15], [-.08, .02]], 3), .008).pop();
        b.col('#d9a15f').box(0, .1, .02, .05, .62, .035); b.col('#4a2a20').box(0, .1, .04, .046, .6, .008); b.col('#d9a15f').push().at(.012, .77, .02).slab([[-.035, -.06], [.03, -.06], [.05, .1], [-.02, .13], [-.05, .05]], .03).pop();
        b.col('#17171d').box(0, .04, .035, .09, .025, .012); b.box(0, -.06, .035, .09, .025, .012); b.col(STEEL).box(0, -.15, .035, .09, .03, .02);
        b.pop(); b.col('#17171d').tube([[-.17, 0, .13], [0, .2, -.02], [.17, 0, .13]], .012); b.tube([[0, .2, -.02], [0, 0, -.22]], .012);
    }, { pos: [.38, 0, 2.28], rot: [0, S - .1, 0] });
    cat.n.body = add(cat, b => {
        b.col('#f08a4b').fuse(() => { b.ball(0, .16, 0, .13, .17, .12); b.ball(-.09, .05, .03, .06, .055, .09); b.ball(.09, .05, .03, .06, .055, .09); });
        b.col('#fdebd0').ball(0, .15, .075, .075, .1, .055); b.col('#fdebd0').ball(-.045, .02, .115, .032, .025, .04); b.ball(.045, .02, .115, .032, .025, .04);
    }, { pos: [-.32, .51, 2.28], rot: [0, S, 0] });
    cat.n.head = add(cat, b => {
        b.col('#f08a4b').fuse(() => b.ball(0, .1, 0, .15, .125, .125)); [-1, 1].forEach(s => { b.push().at(s * .088, .185, 0).rz(-s * .3); b.col('#f08a4b').cyl(0, 0, 0, .055, .1, 0, 4); b.col('#f9b9a0').cyl(0, .01, .018, .032, .06, 0, 4); b.pop(); });
        b.col('#fdebd0').ball(0, .06, .095, .06, .04, .045); b.col('#c2543a').ball(0, .082, .137, .013, .009, .008);
        b.col('#d06a30'); [-.03, 0, .03].forEach(x => b.ball(x, .205 - Math.abs(x) * .3, .068, .008, .026, .02));
        b.col('#fff'); [-1, 1].forEach(s => { b.tube([[s * .07, .06, .11], [s * .19, .075, .1]], .0035, 4); b.tube([[s * .07, .045, .11], [s * .19, .035, .1]], .0035, 4); });
    }, { pos: [0, .29, .03], parent: cat.n.body });
    cat.n.eyes = add(cat, b => [-1, 1].forEach(s => { b.col(INK).ball(s * .06, .108, .1, .03, .034, .022); b.col('#ffe58a').push().at(s * .06 + .004, .115, .1225).slab([[.013, 0], [.003, .003], [0, .015], [-.003, .003], [-.013, 0], [-.003, -.003], [0, -.015], [.003, -.003]], .003).pop(); }), { parent: cat.n.head });
    cat.n.tail = add(cat, b => b.col('#f08a4b').tube([[0, 0, 0], [.1, .0, -.02], [.17, .05, -.01], [.18, .14, 0], [.14, .2, 0]], t => .028 - t * .01, 8), { pos: [.08, .03, -.07], parent: cat.n.body });

    // 아에이오우 KR — blackboard
    const kr = item('aeiou-kr', 'room', [1.12, 1.42, .55], [1.14, 1.42, 2.6], [1.2, 1.62, 2.5]);
    kr.n.tex = tex(1024, 640, (g, w, h) => fill(g, '#23513f', w, h));
    add(kr, b => { b.col('#b98046').box(0, 0, 0, 1.26, .82, .035); b.box(0, -.02, .05, 1.1, .02, .07); b.col('#fff').box(-.2, 0, .06, .07, .015, .015); b.col('#f3a0a0').box(-.05, 0, .055, .06, .015, .015); b.col('#3f6ea8').box(.3, 0, .055, .13, .04, .05); }, { pos: [1.2, 1.06, 2.58], rot: [0, S, 0] });
    kr.n.board = add(kr, b => b.quad([-.59, .04, .02], [.59, .04, .02], [.59, .78, .02], [-.59, .78, .02]), { pos: [1.2, 1.06, 2.58], rot: [0, S, 0], tex: kr.n.tex });

    // 팀혁 매거진 — a low chest with magazines
    const mag = item('magazine', 'room', [1.4, 1.2, 1.35], [1.56, .6, 2.3], [1.5, .78, 2.25]);
    const najeon = tex(512, 384, (g, w, h) => {
        fill(g, '#26222f', w, h); const P = ['#bfe9dc', '#e7cdea', '#cfe3ff', '#f4f0dc']; const p = () => { g.fillStyle = P[Math.floor(rnd() * 4)]; };
        g.fillStyle = '#e9e6d4'; g.beginPath(); g.arc(392, 96, 46, 0, 7); g.fill();
        g.strokeStyle = '#a9cfc4'; g.lineWidth = 9; g.beginPath(); g.moveTo(36, 384); g.quadraticCurveTo(80, 220, 210, 190); g.quadraticCurveTo(300, 168, 330, 230); g.stroke();
        [[96, 236], [168, 200], [250, 176], [318, 214], [70, 316]].forEach(([x, y]) => { for (let k = 0; k < 5; k++) { p(); const a = k / 5 * PI * 2; g.beginPath(); g.ellipse(x + Math.cos(a) * 17, y + Math.sin(a) * 17, 15, 10, a, 0, 7); g.fill(); } g.fillStyle = '#26222f'; g.beginPath(); g.arc(x, y, 6, 0, 7); g.fill(); });
        const bird = (x, y, s) => { g.save(); g.translate(x, y); g.scale(s, s); p(); g.beginPath(); g.moveTo(-60, 6); g.quadraticCurveTo(-10, -14, 20, -4); g.quadraticCurveTo(44, -8, 66, -26); g.quadraticCurveTo(48, 6, 14, 14); g.quadraticCurveTo(-20, 20, -60, 6); g.fill(); p(); g.beginPath(); g.moveTo(-14, 0); g.quadraticCurveTo(-30, -46, -4, -70); g.quadraticCurveTo(10, -30, 20, 0); g.fill(); g.restore(); };
        bird(170, 92, 1); bird(290, 60, .7); [0, 1, 2].forEach(i => { p(); g.beginPath(); g.ellipse(360 + i * 46, 330 - i % 2 * 14, 26, 9, 0, 0, 7); g.fill(); });
    });
    add(null, b => [.89, 1.51].forEach((x, i) => b.quad(...(i ? [[x + .285, .06, 2.1], [x - .285, .06, 2.1], [x - .285, .48, 2.1], [x + .285, .48, 2.1]] : [[x + .285, .06, 2.1], [x - .285, .06, 2.1], [x - .285, .48, 2.1], [x + .285, .48, 2.1]]))), { tex: najeon });
    const magTex = tex(300, 400, (g, w, h) => { fill(g, '#e2523b', w, h); g.fillStyle = '#fbf7ec'; g.font = `700 62px ${FONT}`; g.fillText('TEAM', 22, 74); g.fillText('HYEOK', 22, 134); g.fillStyle = LIME; g.beginPath(); g.arc(196, 264, 74, 0, 7); g.fill(); g.fillStyle = INK; g.fillRect(24, 336, 130, 34); });
    add(null, b => { b.col('#23212b').box(1.2, 0, 2.34, 1.3, .54, .44); b.col('#3b3745'); [.89, 1.51].forEach(x => { b.box(x, .05, 2.112, .59, .44, .02); }); b.col('#d9c78f'); [1.12, 1.28].forEach(x => { b.push().at(x, .27, 2.095).slab(circle(.04, 16), .02).pop(); }); }); // 자개장
    add(mag, b => { ['#3f6ea8', '#f0c04e', '#fbf7ec', '#e2523b'].forEach((c, i) => b.col(c).push().at(1.52, .54 + i * .022, 2.32).ry(.1 * (i % 3) - .1).box(0, 0, 0, .27, .02, .36).pop()); });
    add(mag, b => b.push().at(1.52, .6285, 2.32).ry(PI - .1).quad([-.135, 0, .18], [.135, 0, .18], [.135, 0, -.18], [-.135, 0, -.18]).pop(), { tex: magTex });
    // radio
    add(null, b => { b.col('#5b8f8a').push().at(.95, .66, 2.36).ry(PI + .15).slab(rrect(.4, .22, .04), .13); b.col('#eadfc6').box(-.08, -.07, .066, .18, .14, .008); b.col(INK); for (let i = 0; i < 5; i++) b.box(-.08, -.055 + i * .026, .072, .15, .006, .006); b.col('#e8b23c').push().at(.12, .02, .07).rx(PI / 2).cyl(0, 0, 0, .035, .02, .035, 14).pop(); b.col(STEEL).tube([[.17, .1, 0], [.3, .42, -.03]], .005, 5); b.pop(); });

    // 갓생로그 — duck and mirror
    const gat = item('donelog', 'room', [1.1, 1.12, .75], [2.45, .66, 2.05], [2.42, 1.25, 2.0]);
    const mirTex = tex(384, 768, (g, w, h) => {
        fill(g, '#fbf0dc', w, h); g.fillStyle = '#fff8ea'; g.beginPath(); g.moveTo(60, 0); g.lineTo(170, 0); g.lineTo(20, 420); g.lineTo(0, 420); g.lineTo(0, 160); g.fill();
        g.lineWidth = 9; g.strokeStyle = INK; g.fillStyle = '#fbe6b4'; const P = f => { g.beginPath(); f(); g.fill(); g.stroke(); };
        P(() => g.ellipse(192, 560, 116, 170, 0, 0, 7)); P(() => g.ellipse(74, 520, 34, 84, .3, 0, 7)); P(() => g.ellipse(310, 520, 34, 84, -.3, 0, 7)); P(() => g.arc(192, 330, 92, 0, 7));
        g.fillStyle = '#f2a03a'; P(() => g.ellipse(192, 350, 38, 18, 0, 0, 7)); g.lineWidth = 7; g.beginPath(); g.moveTo(150, 306); g.quadraticCurveTo(162, 316, 174, 306); g.moveTo(210, 306); g.quadraticCurveTo(222, 316, 234, 306); g.stroke();
        g.lineWidth = 6; g.beginPath(); g.moveTo(192, 455); g.lineTo(192, 660); [500, 560, 620].forEach(y => { g.moveTo(138, y); g.quadraticCurveTo(165, y + 16, 192, y); g.quadraticCurveTo(219, y + 16, 246, y); }); g.stroke();
        g.fillStyle = '#f0c04e'; g.font = '60px sans-serif'; g.fillText('✦', 290, 200);
    });
    const oval = circle(.31, 36, .66);
    add(gat, b => { b.col('#c9a7e8').push().at(0, .76, 0).rx(-.12).slab(oval, .07, true); b.pop(); b.box(-.22, 0, .02, .05, .3, .22); b.box(.22, 0, .02, .05, .3, .22); }, { pos: [2.58, 0, 2.18], rot: [0, S + .82, 0] });
    add(gat, b => b.push().at(0, .76, .037).rx(-.12).slab(circle(.255, 36, .6), .004).pop(), { pos: [2.58, 0, 2.18], rot: [0, S + .82, 0], tex: mirTex });
    gat.n.duck = add(gat, b => {
        b.col('#fbe6b4').fuse(() => { b.ball(0, .17, 0, .12, .15, .13); b.ball(0, .36, .02, .1, .095, .095); b.ball(0, .13, -.12, .05, .04, .06); }); b.ball(-.115, .18, 0, .03, .075, .07); b.ball(.115, .18, 0, .03, .075, .07);
        b.col('#f2a03a').ball(0, .35, .12, .045, .018, .045); b.ball(-.05, .015, .05, .04, .015, .055); b.ball(.05, .015, .05, .04, .015, .055); b.col(INK).ball(-.045, .385, .1, .012); b.ball(.045, .385, .1, .012);
    }, { pos: [2.1, 0, 1.72], rot: [0, -.75, 0] });
    gat.n.rec = add(gat, b => b.col('#ff4b3a').ball(0, 0, 0, .03), { pos: [2.3, 1.36, 1.98], emis: 1, vis: false, cast: false });

    /* ================================================== the low table */
    add(null, b => {
        b.col('#d7dbdd').cyl(0, .27, 0, .54, .035, .55, 40); b.col('#eceff0').cyl(0, .305, 0, .5, .004, .5, 40); b.col('#e8b23c'); [0, 1, 2, 3].forEach(i => { b.push().at(0, .3095, 0).ry(i * PI / 2 + .4); b.box(.3, 0, 0, .12, .001, .05); b.pop(); });
        b.col('#9aa2a8'); [[1, 1], [1, -1], [-1, 1], [-1, -1]].forEach(([x, z]) => b.tube([[x * .3, .27, z * .3], [x * .38, 0, z * .38]], .016));
        b.col('#e2703a').push().at(.86, .05, .52).ball(0, 0, 0, .27, .055, .27).pop(); b.col('#3f6ea8').push().at(-.05, .05, -.86).ball(0, 0, 0, .27, .055, .27).pop();
        // ramen pot
        b.col('#d9a441').cyl(-.27, .31, .2, .115, .085, .125, 22, false); b.col('#d65a2c').cyl(-.27, .375, .2, .117, .002, .117, 22); b.col('#f6d977'); b.push().at(-.27, .379, .2).rx(-PI / 2); b.ring(-.02, .01, 0, .055, .012, 0, 5.4, 20, 5); b.ring(.03, -.02, .002, .026, .011, 1, 6.4, 14, 5); b.pop(); b.col('#fbf7ec').ball(-.225, .378, .24, .032, .012, .028); b.col('#f0a03a').ball(-.225, .386, .24, .014, .008, .014); b.col('#d9a441').box(-.415, .37, .2, .05, .015, .05); b.box(-.125, .37, .2, .05, .015, .05);
        b.col('#a86b3c').push().at(-.2, .41, .12).ry(.7).box(0, 0, 0, .34, .014, .014); b.box(0, .004, .034, .34, .014, .014); b.pop();
    }, { pos: [-.75, 0, 0] });

    // 깡통폰 — flip phone
    const can = item('kkangtong-phone', 'room', [-.08, .86, -.18], [-.68, .34, -.22], [-.66, .46, -.22]);
    can.n.tex = tex(256, 320, (g, w, h) => fill(g, '#0b0b0d', w, h));
    can.n.base = add(can, b => {
        b.col('#2a2b33').push().at(0, .016, .095).rx(-PI / 2).slab(rrect(.12, .2, .025), .03).pop(); b.col('#f3f2ec'); for (let j = 0; j < 4; j++) for (let i = 0; i < 3; i++) b.box(-.034 + i * .034, .031, .085 + j * .028, .026, .005, .019); b.push().at(0, .034, .045).cyl(0, 0, 0, .02, .004, .02, 14).pop();
    }, { pos: [-.62, .31, -.26], rot: [0, 1.15, 0] });
    can.n.lid = add(can, b => b.col('#2a2b33').push().at(0, .1, -.0).slab(rrect(.12, .2, .025), .026).pop(), { pos: [0, .03, -.005], rot: [-.38, 0, 0], parent: can.n.base });
    can.n.screen = add(can, b => b.quad([-.046, .03, .0145], [.046, .03, .0145], [.046, .175, .0145], [-.046, .175, .0145]), { parent: can.n.lid, tex: can.n.tex, emis: .95 });

    // 조물조물 — squeeze it
    const jo = item('jomooljomool', 'room', [-.02, .84, .32], [-.6, .37, .18], [-.55, .56, .2]);
    jo.n.ball = add(jo, b => { b.col('#a9c94a').ball(0, .1, 0, .13, .1, .12, 26); b.col('#fff').ball(-.04, .115, .108, .019, .019, .01); b.ball(.04, .115, .108, .019, .019, .01); b.col(INK).ball(-.04, .113, .117, .008); b.ball(.04, .113, .117, .008); b.box(0, .085, .117, .022, .004, .006); }, { pos: [-.56, .312, .2], rot: [0, 1.35, 0] });

    // 사주핑계 — cards
    const saju = item('sajupinggye', 'room', [-.35, 1.0, .12], [-.92, .32, -.08], [-1.0, .42, -.16]);
    saju.n.back = tex(256, 360, (g, w, h) => { fill(g, '#1f4a3b', w, h); g.strokeStyle = '#d9bd7a'; g.lineWidth = 5; g.strokeRect(16, 16, w - 32, h - 32); g.fillStyle = '#d9bd7a'; g.beginPath(); for (let i = 0; i < 8; i++) { const a = i * PI / 4 - PI / 2, r = i % 2 ? 18 : 74; g.lineTo(w / 2 + Math.cos(a) * r, h / 2 + Math.sin(a) * r); } g.fill(); });
    saju.n.tex = tex(256, 360, (g, w, h) => fill(g, '#f8f4ec', w, h));
    add(saju, b => { for (let i = 0; i < 5; i++) b.col('#f8f4ec').push().at(0, .31 + i * .007, 0).ry(.2 + i * .05).box(0, 0, 0, .13, .006, .18).pop(); }, { pos: [-1.02, 0, -.2] });
    add(saju, b => b.push().at(0, .3455, 0).ry(.4).quad([-.063, 0, .088], [.063, 0, .088], [.063, 0, -.088], [-.063, 0, -.088]).pop(), { pos: [-1.02, 0, -.2], tex: saju.n.back });
    saju.n.card = add(saju, b => { b.quad([-.075, -.105, .002], [.075, -.105, .002], [.075, .105, .002], [-.075, .105, .002]); }, { pos: [-.86, .316, -.02], rot: [-PI / 2, .9, 0], tex: saju.n.back });
    saju.n.face = add(saju, b => { b.quad([.075, -.105, -.002], [-.075, -.105, -.002], [-.075, .105, -.002], [.075, .105, -.002]); }, { parent: saju.n.card, tex: saju.n.tex });

    /* ================================================== by the door */
    const crew = item('crew', 'room', [1.75, .95, 1.25], [2.7, .04, 1.42], [2.62, .25, 1.35]);
    ['#e2523b', '#d4ff3f', '#3d62ff', '#f3ead6'].forEach((c, i) => add(crew, b => [-.062, .062].forEach(x => { b.col('#4a4753').push().at(x, .02, 0).rx(-PI / 2).slab(circle(.05, 22, .13), .026).pop(); b.col(c).push().at(x, .03, .02).sc(1, .92, 1.5).rx(PI / 2).rz(PI); b.ring(0, 0, 0, .047, .0085, PI, PI * 2, 14, 6); b.pop(); b.push().at(x, .03, .052).sc(1, .92, 1.5).rx(PI / 2).rz(PI); b.ring(0, 0, 0, .047, .0085, PI, PI * 2, 14, 6); b.pop(); }), { pos: [2.72, 0, 1.0 + i * .34], rot: [0, EA + [.1, -.15, .05, .2][i], 0] }));
    add(null, b => { b.col('#5b4636').box(2.72, 0, 1.52, .46, .008, 1.5); });
    // poster + switch
    const postTex = tex(384, 540, (g, w, h) => { fill(g, '#15131b', w, h); g.fillStyle = LIME; g.font = `700 88px ${FONT}`; g.fillText('25일', 34, 120); g.fillStyle = '#fbf7ec'; g.font = `700 44px ${FONT}`; ['안에', '만들고', '싶은 걸', '만든다'].forEach((t, i) => g.fillText(t, 34, 210 + i * 64)); g.fillStyle = '#e2523b'; g.fillRect(34, 462, 316, 40); });
    add(null, b => b.quad([-.26, 0, .008], [.26, 0, .008], [.26, .73, .008], [-.26, .73, .008]), { pos: [2.99, 1.2, -1.75], rot: [0, EA, 0], tex: postTex });
    add(null, b => { b.col('#a5462f').box(2.76, 0, -1.8, .4, .5, 1.1); b.col(CHERRY); b.box(2.555, .06, -1.8, .02, .38, 1.0); b.col('#6fa35b'); b.push().at(2.74, .7, -2.05); for (let i = 0; i < 7; i++) { b.push().ry(i * .9).rz(.75 + (i % 3) * .22).ball(.02, .19, 0, .035, .19, .01, 10).pop(); } b.pop(); b.col('#d8733f').cyl(2.74, .5, -2.05, .09, .2, .12, 16); b.col('#3f6ea8').box(2.74, .5, -1.5, .22, .3, .05); b.col('#f0c04e').box(2.74, .5, -1.44, .22, .26, .05); b.col('#fbf7ec').box(2.74, .5, -1.385, .2, .28, .04); });

    /* ================================================== the roof */
    add(null, b => b.fuse(() => { for (let x = -4; x < 10; x += 2) for (let z = -5; z < 5; z += 2) b.quad([x, RY, z + 2], [x + 2, RY, z + 2], [x + 2, RY, z], [x, RY, z], [0, 0, 1, 1], false); }), { tex: greenTex });
    add(null, b => {
        b.col('#cfc7b8'); const wallB = (x, z, w, d) => { b.col('#d9d0bf').box(x, RY, z, w, .95, d); b.col('#a9a79f').box(x, RY + .95, z, w + .1, .08, d + .1); };
        wallB(9.95, 0, .16, 10); wallB(3, -5, 14, .16); wallB(3, 5, 14, .16); wallB(-4, 0, .16, 10);
        b.col('#b5674c').box(3, -14, 0, 14.1, 13.8, 10.1);
        // sliding door parked outside
        b.col(CHERRY_D); [[1.0], [1.52]].forEach(([z]) => b.fuse(() => { b.box(3.2, .02, z, .04, 2.04, .05); b.box(3.2, .02, z + .5, .04, 2.04, .05); b.box(3.2, 2.0, z + .25, .04, .06, .5); b.box(3.2, .02, z + .25, .04, .3, .5); b.box(3.2, 1.1, z + .25, .04, .04, .5); })); b.col('#bcd6d6').box(3.19, .3, 1.5, .012, 1.72, .98);
        // pipes, meter, gas
        b.col('#9aa2a8').tube([[3.22, RY, 2.3], [3.22, 2.3, 2.3], [3.22, 2.4, 2.2], [3.05, 2.4, 2.2]], .035); b.col('#c3cad0').box(3.22, 1.2, -1.3, .1, .26, .2); b.col('#7d8a93').push().at(3.28, 1.35, -1.3).ry(W).slab(circle(.06, 16), .02).pop();
    });
    add(null, b => { b.col('#3d86c6').cyl(0, .5, 0, .62, 1.0, .62, 28); b.col('#5aa2dc').cyl(0, 1.5, 0, .64, .1, .5, 28); b.col('#2f6fa6'); [.72, 1.0, 1.28].forEach(y => b.cyl(0, y, 0, .635, .03, .635, 28)); b.col('#8d969c'); [[.45, .45], [-.45, .45], [.45, -.45], [-.45, -.45]].forEach(([x, z]) => b.box(x, 0, z, .06, .5, .06)); b.box(0, .47, 0, 1.2, .04, 1.2); }, { pos: [1.2, 2.72, -1.6] });
    add(null, b => { b.col('#8d969c').cyl(0, 0, 0, .025, 2.1, .02, 8); [[1.95, .9], [1.75, .7], [1.55, .9], [1.35, .55]].forEach(([y, w]) => b.box(0, y, 0, .02, .02, w)); b.box(0, 1.6, 0, .6, .02, .02); }, { pos: [1.5, 2.7, 1.9] });

    // the sign
    const sign = item('sign', 'roof', [7.4, 2.1, .3], [3.2, 2.8, 0], [3.3, 3.95, 0]);
    const glyphs = b => {
        const T = .125, D = .13, B = (x0, x1, y0, y1) => b.box((x0 + x1) / 2, y0, 0, x1 - x0, y1 - y0, D);
        b.fuse(() => { B(.02, .56, .9, .9 + T); B(.02, .54, .68, .68 + T * .9); B(.02, .57, .45, .45 + T); B(.02, .02 + T, .45, 1.02); B(.78, .78 + T, .43, 1.04); B(.14, .92, .27, .27 + T * .85); B(.14, .92, -.02, -.02 + T); B(.14, .14 + T, -.02, .37); B(.92 - T, .92, -.02, .37); });
        b.push().at(1.2, 0, 0).fuse(() => { B(.18, .42, .98, .98 + T * .8); B(.02, .58, .82, .82 + T * .85); b.ring(.3, .62, 0, .115, .058, 0, PI * 2, 28, 10); B(.86, .86 + T, .42, 1.04); B(.64, .9, .8, .8 + T * .85); B(.64, .9, .58, .58 + T * .85); B(.2, .985, .25, .25 + T); B(.86, .985, -.04, .3); }); b.pop();
    };
    sign.n.lit = add(sign, b => { b.col(LIME); glyphs(b); }, { pos: [3.24, 2.98, 1.12], rot: [0, W, 0], emis: 1 });
    add(sign, b => { b.col('#3a3a44').box(1.1, -.2, -.12, 2.5, .05, .05); b.box(1.1, .5, -.12, 2.3, .04, .04); b.box(1.1, .9, -.12, 2.3, .04, .04); [.0, .74, 1.46, 2.2].forEach(x => { b.box(x, -.28, -.12, .05, 1.3, .05); b.tube([[x, .8, -.14], [x, -.26, -.75]], .02, 6); }); }, { pos: [3.24, 2.98, 1.12], rot: [0, W, 0] });
    // bulbs
    const bulbs = []; const strand = (a, c, n, sag) => { const P = t => [a[0] + (c[0] - a[0]) * t, a[1] + (c[1] - a[1]) * t - Math.sin(t * PI) * sag, a[2] + (c[2] - a[2]) * t]; add(null, b => b.col(INK).tube(Array.from({ length: 16 }, (_, i) => P(i / 15)), .008, 5), { cast: false }); for (let i = 1; i < n; i++) bulbs.push(add(null, b => { b.col('#ffe9a8').ball(0, -.05, 0, .042, .055, .042, 12); }, { pos: P(i / n), emis: 1, cast: false })); };
    add(null, b => { b.col('#8d969c'); [[9.6, 4.6], [9.6, -4.6]].forEach(([x, z]) => b.cyl(x, RY, z, .035, 2.75, .03, 8)); });
    strand([3.3, 2.75, 2.6], [9.6, 2.5, 4.6], 9, .45); strand([3.3, 2.75, -2.6], [9.6, 2.5, -4.6], 9, .45); strand([9.6, 2.5, 4.6], [9.6, 2.5, -4.6], 11, .4);

    // 빨래가 끝나기 전에 — the washing machine
    const wash = item('ppallae-mystery', 'roof', [5.05, 1.05, -1.55], [3.6, .45, -2.1], [3.95, .85, -1.95]);
    wash.n.body = add(wash, b => {
        b.col('#eef0ee').box(0, 0, 0, .74, .88, .62); b.col('#d5dad8').box(0, .72, .31, .7, .13, .02); b.push().at(.25, .785, .32).rx(PI / 2).col('#ff5a45').cyl(0, 0, 0, .04, .025, .04, 18).pop(); b.col('#33343c').box(-.17, .76, .322, .22, .05, .01);
        b.push().at(0, .39, .31); b.col('#a9b3b6').ring(0, 0, .015, .225, .035, 0, PI * 2, 36, 10); b.col('#26323f').slab(circle(.2, 32), .012); b.pop();
    }, { pos: [3.58, RY, -2.1], rot: [0, W, 0] });
    wash.n.drum = add(wash, b => { b.col('#f1ede2').slab([[-.17, -.02], [-.1, .06], [0, .0], [.09, .07], [.17, .0], [.14, -.1], [.05, -.165], [-.07, -.16], [-.15, -.09]], .02, true); b.col('#e2523b').push().at(.06, .03, .012).slab(circle(.045, 14, .03), .01).pop(); b.col('#3d62ff').push().at(-.07, -.06, .012).slab(circle(.05, 14, .035), .01).pop(); }, { pos: [0, .39, .33], parent: wash.n.body });
    add(wash, b => { b.col('#e8b23c').box(-.2, .88, 0, .2, .2, .16); b.col('#3f6ea8').cyl(.18, .88, -.05, .06, .22, .05, 14); b.col('#fff').cyl(.18, 1.1, -.05, .03, .04, .03, 12); }, { parent: wash.n.body });

    // 유술가들 — the gi on the line
    const gi = item('yusulga', 'roof', [6.3, 1.45, -2.0], [6.3, 1.32, -4.2], [6.3, 1.95, -4.1]);
    add(null, b => { b.col('#8d969c'); [4.5, 8.7].forEach(x => { b.cyl(x, RY, -4.2, .03, 2.15, .03, 8); b.box(x, RY + 2.1, -4.2, .04, .04, .5); }); b.col('#eee').tube(Array.from({ length: 9 }, (_, i) => [4.5 + i * .525, 1.94 - Math.sin(i / 8 * PI) * .1, -4.2]), .007, 5); }, { cast: false });
    const giShape = [[-.28, -.72], [.28, -.72], [.27, -.18], [.5, -.42], [.62, -.3], [.36, .02], [.1, .06], [-.1, .06], [-.36, .02], [-.62, -.3], [-.5, -.42], [-.27, -.18]];
    gi.n.gi = add(gi, b => {
        b.col('#fbfaf5').slab(giShape, .05); b.col('#e2e4e6').push().at(-.045, -.24, .028).rz(-.28).box(0, -.3, 0, .06, .62, .012).pop(); b.push().at(.045, -.24, .03).rz(.28).box(0, -.3, 0, .06, .62, .012).pop();
        b.col('#2d50e6').box(0, -.46, .03, .57, .07, .03); b.push().at(.03, -.45, .055).rz(.4).box(0, -.2, 0, .05, .2, .015).pop(); b.push().at(-.03, -.45, .055).rz(-.35).box(0, -.22, 0, .05, .22, .015).pop(); b.col('#17171d').push().at(.075, -.56, .064).rz(.4).box(0, 0, 0, .052, .05, .014).pop();
        b.col('#d9a15f').tube([[-.42, 0, 0], [0, .1, 0], [.42, 0, 0]], .014); b.col(STEEL).tube([[0, .1, 0], [0, .2, 0]], .008);
    }, { pos: [6.3, 1.66, -4.18] });
    const towel = (c1, c2) => tex(128, 256, (g, w, h) => { fill(g, c1, w, h); g.fillStyle = c2; [40, 60, 190, 210].forEach(y => g.fillRect(0, y, w, 10)); });
    [[5.25, .48, .85, '#f0c04e', '#fff'], [7.35, .5, .7, '#7fc4c0', '#fff'], [7.95, .42, .95, '#e88f7d', '#fbf0dc']].forEach(([x, w, h, a, c], i) => add(null, b => b.cloth(0, 0, 0, w, h, 8, 8), { pos: [x, 1.87, -4.2], tex: towel(a, c), wave: [.07, 5, 1.6 + i * .3, 1] }));

    // 주짓수 대회 — mats on the 평상, a cup and medals
    const mat = item('jiujitsu', 'roof', [5.7, 1.3, .55], [7.3, 1.12, 2.75], [7.35, .92, 2.75]);
    add(null, b => { b.col('#b98046').fuse(() => { for (let i = 0; i < 9; i++) b.box(7.35, .16, 1.93 + i * .205, 2.1, .05, .185); }); b.col('#8a5b36'); [[6.45, 2.0], [8.25, 2.0], [6.45, 3.5], [8.25, 3.5]].forEach(([x, z]) => b.box(x, RY, z, .1, .35, .1)); b.box(7.35, .08, 1.9, 2.0, .08, .04); });
    add(mat, b => {
        b.col('#3f6ea8').box(6.98, .21, 2.75, .7, .045, 1.4); b.col('#f0c04e').box(7.69, .21, 2.75, .7, .045, 1.4);
        b.col('#e8b23c').lathe(7.35, .255, 2.85, [[.11, 0], [.11, .04], [.03, .07], [.025, .15], [.1, .22], [.13, .36], [.115, .36], [.08, .24], [0, .2]], 24);
        b.push().at(7.35, .53, 2.85); b.ring(-.14, .0, 0, .055, .012, .9, 5.4); b.ring(.14, 0, 0, .055, .012, -2.2, 2.2); b.pop(); b.col('#2b2b33').box(7.35, .27, 2.965, .1, .03, .008);
        [[7.0, 2.5, '#e2523b', '#e8b23c'], [7.72, 2.45, '#2d50e6', STEEL]].forEach(([x, z, r, m]) => { b.col(r).push().at(x, .257, z).ry(.4).box(-.05, 0, -.13, .035, .004, .26); b.box(.05, 0, -.13, .035, .004, .26); b.pop(); b.col(m).cyl(x, .256, z + .05, .062, .015, .062, 22); });
    });

    // 자기암시 — the tree that talks
    const tree = item('self-affirm', 'roof', [5.2, 1.28, 1.5], [4.0, .95, 2.95], [4.05, 1.42, 2.85]);
    add(tree, b => { b.col('#c9603a').lathe(0, 0, 0, [[0, 0], [.2, 0], [.27, .34], [.3, .34], [.3, .42], [.25, .42], [.24, .36], [0, .36]], 24); b.col('#4a3024').cyl(0, .36, 0, .24, .01, .24, 22); b.col('#d9813f').tube([[0, .35, 0], [.01, .6, 0], [0, .85, 0]], t => .07 - t * .015, 10); b.tube([[0, .6, 0], [.14, .78, .02]], .03); }, { pos: [4.0, RY, 2.95], rot: [0, 2.35, 0] });
    tree.n.top = add(tree, b => { b.col('#6fc24a').fuse(() => [[0, .28, 0, .36], [-.27, .14, .02, .24], [.27, .14, .02, .24], [-.15, .42, -.03, .25], [.17, .42, -.03, .25], [0, .1, .1, .26]].forEach(([x, y, z, r]) => b.ball(x, y, z, r, r * .92, r * .9, 20))); b.col(INK); [-1, 1].forEach(s => b.ring(s * .11, .235, .36, .038, .008, PI, PI * 2, 10, 5)); b.ring(0, .17, .372, .034, .008, PI, PI * 2, 10, 5); b.col('#f4a58a').ball(-.19, .18, .335, .03, .018, .01); b.ball(.19, .18, .335, .03, .018, .01); }, { pos: [4.0, RY + .82, 2.95], rot: [0, 2.35, 0] });
    tree.n.leaf = add(tree, b => b.col('#c9ef5a').slab([[0, -.06], [.04, 0], [0, .08], [-.04, 0]], .008), { pos: [4.2, 1.2, 2.7], vis: false });

    // aeiou JP — the duck ring in a rubber tub
    const jp = item('aeiou-jp', 'roof', [6.15, 1.25, -.95], [7.25, .1, -2.35], [7.2, .55, -2.3]);
    add(jp, b => { b.col('#b5392c').lathe(0, 0, 0, [[0, .02], [.46, .02], [.6, .36], [.64, .36], [.64, .41], [.57, .41], [.53, .3], [0, .3]], 36); }, { pos: [7.25, RY, -2.35] });
    add(jp, b => b.col('#58b9d8').cyl(0, .3, 0, .55, .004, .55, 36), { pos: [7.25, RY, -2.35] });
    jp.n.ring = add(jp, b => { b.push().rx(-PI / 2).col('#ffd23c').ring(0, 0, 0, .27, .095, 0, PI * 2, 36, 14).pop(); b.push().at(0, .1, .3); b.col('#ffd23c').fuse(() => { b.ball(0, .07, 0, .05, .1, .05); b.ball(0, .18, .015, .085, .08, .08); }); b.col('#f2802a').ball(0, .17, .1, .036, .014, .035); b.col(INK).ball(-.035, .205, .075, .011); b.ball(.035, .205, .075, .011); b.pop(); b.col('#fff').push().rx(-PI / 2); [0, 1, 2].forEach(i => { b.push().rz(i * 2.1 + .4).at(.27, 0, .092).slab(circle(.03, 12), .008); b.pop(); }); b.pop(); }, { pos: [7.25, RY + .34, -2.35], rot: [0, -.75, 0] });
    jp.n.cards = ['あ', 'い', 'う', 'え', 'お'].map((ch, i) => { const t = tex(256, 256, (g, w, h) => { fill(g, '#fbf7ec', w, h); g.strokeStyle = '#d23a2c'; g.lineWidth = 12; g.strokeRect(12, 12, w - 24, h - 24); g.fillStyle = INK; g.textAlign = 'center'; g.font = '700 150px "Hiragino Maru Gothic ProN","Hiragino Sans",sans-serif'; g.fillText(ch, w / 2, 180); }); return add(jp, b => { b.quad([-.13, 0, 0], [.13, 0, 0], [.13, .26, 0], [-.13, .26, 0]); }, { pos: [6.85 + i * .3, .3, -2.95 + Math.abs(i - 2) * .06], rot: [0, -.45, 0], tex: t, vis: false, emis: .5 }); });
    // jars, crates, plants
    add(null, b => {
        const jar = (x, z, s) => { b.col('#6b3a26').lathe(x, RY, z, [[0, 0], [.17 * s, 0], [.27 * s, .22 * s], [.24 * s, .42 * s], [.17 * s, .5 * s], [.19 * s, .54 * s]], 22); b.col('#7d4a33').lathe(x, RY + .53 * s, z, [[.22 * s, 0], [.2 * s, .05 * s], [.05 * s, .09 * s], [.05 * s, .13 * s], [0, .13 * s]], 22); };
        jar(9.35, -3.7, 1.25); jar(8.75, -4.3, .95); jar(9.4, -3.05, .8);
        b.col('#e2523b'); [[9.3, 3.9], [9.3, 3.42]].forEach(([x, z]) => { b.box(x, RY, z, .42, .3, .42); }); b.col('#6fa35b'); for (let i = 0; i < 8; i++) b.push().at(9.2 + (i % 3) * .12, RY + .3, 3.35 + Math.floor(i / 2) * .19).rz(rr(-.4, .4)).ball(0, .1, 0, .04, .15, .03, 8).pop();

    });

    /* ================================================== the city */
    const roofs = [];
    add(null, b => {
        const cols = ['#c9b8a0', '#b5674c', '#d8d3c7', '#a9b4b8', '#c48b62', '#8f9aa0', '#e0d5bd'];
        for (let i = 0; i < 230; i++) {
            const a = rr(0, PI * 2), d = 15 + Math.pow(rnd(), .8) * 62, x = 3 + Math.cos(a) * d, z = Math.sin(a) * d; if (Math.abs(x - 3) < 11 && Math.abs(z) < 9) continue;
            const w = rr(3, 7), h = d < 28 ? rr(6, 12.5) : rr(8, 17 + (rnd() > .86 ? 12 : 0)), dp = rr(3, 7);
            b.push().at(x, -14, z).ry(Math.round(rr(0, 3)) * PI / 2); b.col(cols[Math.floor(rnd() * cols.length)]).box(0, 0, 0, w, h, dp); b.pop(); roofs.push([x, h - 14, z, w, d]);
        }
    }, { kind: 1, cast: false });
    add(null, b => {
        b.col('#4a5a4f').fuse(() => { const n = 72; const hs = Array.from({ length: n + 1 }, (_, i) => 5 + 4.5 * Math.sin(i * .35) + 3 * Math.sin(i * .83 + 2) + rr(-.5, .5)); hs[n] = hs[0]; for (let i = 0; i < n; i++) { const a = i / n * PI * 2, c = (i + 1) / n * PI * 2, R = 96; b.quad([3 + Math.cos(c) * R, -16, Math.sin(c) * R], [3 + Math.cos(a) * R, -16, Math.sin(a) * R], [3 + Math.cos(a) * R, hs[i], Math.sin(a) * R], [3 + Math.cos(c) * R, hs[i + 1], Math.sin(c) * R], undefined, false); } });
        roofs.forEach(([x, y, z, w, d], i) => { if (d > 50) return; if (i % 3 === 0) { b.col(i % 2 ? '#3d86c6' : '#e8b23c').cyl(x + w * .2, y, z, .6, 1.1, .6, 14); } else if (i % 3 === 1) b.col('#d8d3c7').box(x - w * .15, y, z, w * .4, 1.7, w * .35); if (d < 32) b.col('#2f9160').box(x, y, z, 2.2, .05, 2.2); });
    }, { cast: false });
    const crosses = add(null, b => { b.col('#ff4a42'); roofs.filter((r, i) => i % 13 === 4 && r[4] < 58).forEach(([x, y, z]) => b.push().at(x, y, z).ry(Math.atan2(3 - x, -z)).box(0, 0, 0, .28, 3, .2).box(0, 1.75, 0, 1.5, .28, .2).pop()); }, { emis: 1, cast: false });
    const tower = add(null, b => { b.push().at(-66, 6, -34); b.col('#d9d5cb').cyl(0, 0, 0, 1.1, 12, .8, 12); b.cyl(0, 11, 0, 2.6, 2.6, 3, 18); b.cyl(0, 13.6, 0, 2.2, 1.2, 1.4, 18); b.col('#e2523b').cyl(0, 14.8, 0, .35, 9, .1, 8); b.pop(); }, { cast: false });

    return { picks, bulbs, crosses, tower, sign, lamp, tex, byId: Object.fromEntries(Object.values(picks).map(p => [p.id, p])) };
}
