/**
 * room.js — runs the 옥탑방: camera, hands, objects, the panel.
 *
 * Every product is a thing in the room. Touching it does what the product does
 * and opens its panel. The product texts and links come from assets/data/apps.js.
 */
import { Engine, M, V, hex } from './engine.js';
import { buildScene, FONT, BODY } from './scene.js';
import { sound } from './sound.js';

const PI = Math.PI, qs = new URLSearchParams(location.search);
const still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.getElementById('room'), $ = s => root.querySelector(s);
const canvas = $('.room__canvas'), panel = $('.room__panel'), marksEl = $('.room__marks'), tip = $('.room__tip'), toastEl = $('.room__toast');
const APPS = Object.fromEntries(TEAMHYEOK_APPS.map(a => [a.slug, a]));
const pickOne = (list, last) => { let v; do v = list[Math.floor(Math.random() * list.length)]; while (list.length > 1 && v === last); return v; };
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2;

/* ---------- what each thing is, in the room ---------- */
const THINGS = {
    'yesulgadeul': ['이젤', '손댈 때마다 한 번씩 덧칠해요. 마감은 늘 내일이고요.', '덧칠하기'],
    'kkangtong-phone': ['폴더폰', '되는 게 별로 없어요. 그래서 좋아요.', '열고 닫기'],
    'hyeokmyeonggadeul': ['피켓', '어디로 들고 나갈지는 앱이 알려 줘요.', '한 번 더 외치기'],
    'sajupinggye': ['카드', '', '다시 뽑기'],
    'study-timer': ['타이머', '방에 들어온 순간부터 재고 있었어요.', '다시 보기'],
    'sowa-filter': ['카메라', '방금 이 방을 찍었어요.', '한 장 더 찍기'],
    'yusulga': ['도복', '파란 띠예요. 아직 덜 말랐어요.', '툭 치기'],
    'ppallae-mystery': ['세탁기', '다 돌아가기 전에 범인을 찾아야 해요.', '돌리기'],
    'please-sleep': ['자명종', '', '불 끄고 켜기'],
    'donelog': ['거울', '오리는 매일 거울을 봐요. 어제보다 낫대요.', '3초 찍기'],
    'self-affirm': ['나무', '', '한 잎 더'],
    'nyangnyang-tuner': ['고양이', '방금 그 울음은 라(A), 440Hz예요.', '한 번 더 울리기'],
    'geuljaengideul': ['타자기', '소설가가 쓰다 만 첫 문장이에요.', '한 줄 더'],
    'jomooljomool': ['말랑이', '세게 눌러도 괜찮아요.', '꾹 누르기'],
    'sojung-filter': ['필름 사진', '만질 때마다 방의 색이 바뀌어요.', '다음 색'],
    'dare30': ['달력', '', '도장 찍기'],
    'aeiou-kr': ['칠판', '따라 읽어 보세요. 아, 에, 이, 오, 우.', '다시 듣기'],
    'aeiou-jp': ['고무 대야', '오리 튜브를 띄우면 수업이 시작돼요.', '한 번 더 띄우기'],
    'jiujitsu': ['평상', '매트 두 장을 깔면 여기가 대회장이에요.', '우승하기'],
    'black-white-chef': ['냄비 둘', '흑이냐 백이냐. 둘 다 끓고 있어요.', '뚜껑 열기']
};
const EXTRA = { lamp: '전등 줄', sites: '컴퓨터', rules: '가훈', crew: '슬리퍼 네 켤레', magazine: '잡지', sign: '간판' };
const EXCUSES = ['늦은 게 아니라, 오늘은 천천히 가는 날이에요.', '답장을 못 한 건 물의 기운이 약해서예요.', '한 개만 더 먹으라고 사주에 나와 있어요.', '오늘 안 풀린 건 당신 탓이 아니에요.', '운동은 내일부터가 길해요.', '지갑이 가벼운 건 바람이 많은 날이라서예요.'];
const AFFIRM = ['나는 오늘도 하나는 해낸다.', '천천히 가도 나는 가고 있다.', '나는 내 편이다.', '어제보다 조금 나으면 충분하다.', '나는 만들고 싶은 걸 만든다.', '쉬는 것도 하는 일이다.'];
const LINES = ['옥탑방에는 넷이 살았고, 의자는 셋이었다.', '비가 오면 우리는 냄비부터 찾았다.', '그날 밤 고양이는 정확히 라 음으로 울었다.', '25일째 되는 날, 아무도 자지 않았다.', '혁명가는 늦잠을 잤다.', '도복이 마르기 전에 끝내야 했다.'];

/* ---------- memory ---------- */
const store = (() => { try { return JSON.parse(localStorage.getItem('th.room') || '{}'); } catch (e) { return {}; } })();
store.found = (store.found || []).filter(k => APPS[k]); store.days = store.days || [];
const kst = () => new Date(Date.now() + 9 * 3600e3), day = kst().toISOString().slice(0, 10);
if (!store.days.includes(day)) store.days.push(day);
const save = () => { try { localStorage.setItem('th.room', JSON.stringify(store)); } catch (e) { /* private window */ } };
save();
const hm = d => `${String(d.getUTCHours()).padStart(2, '0')}:${String(d.getUTCMinutes()).padStart(2, '0')}`;

/* ---------- light ---------- */
const c3 = (...a) => a, SKY = {
    day: { night: 0, lampOn: 0, ambIn: c3(.98, .97, .93), ambInOff: c3(.98, .97, .93), ambOut: c3(.62, .67, .78), sunDir: V.norm([.72, .56, .36]), sunCol: c3(.46, .4, .25), neon: c3(0, 0, 0), top: hex('#63b3d6'), hor: hex('#d9eeec'), fog: hex('#bfdce2'), moon: V.norm([-.8, .5, -.52]) },
    dusk: { night: 1, lampOn: 1, ambIn: c3(.47, .4, .55), ambInOff: c3(.34, .27, .44), ambOut: c3(.56, .42, .56), sunDir: V.norm([-.8, .3, .42]), sunCol: c3(.5, .28, .12), neon: c3(.2, .28, .06), top: hex('#54478f'), hor: hex('#ff9e6b'), fog: hex('#d98872'), moon: V.norm([-.8, .13, -.6]) },
    night: { night: 1, lampOn: 1, ambIn: c3(.4, .39, .58), ambInOff: c3(.17, .19, .38), ambOut: c3(.27, .32, .55), sunDir: V.norm([-.5, .7, .45]), sunCol: c3(.2, .25, .36), neon: c3(.42, .58, .12), top: hex('#121839'), hor: hex('#3c4a86'), fog: hex('#28336a'), moon: V.norm([-.83, .5, -.5]) }
};
const hourNow = () => qs.has('hour') ? +qs.get('hour') : kst().getUTCHours();
const skyOf = h => h >= 7 && h < 17 ? 'day' : (h >= 17 && h < 19) || (h >= 5 && h < 7) ? 'dusk' : 'night';

/* ---------- start ---------- */
let E, S, P;
const cam = { eye: [9.0, 1.42, 1.9], yaw: 0, pitch: 0, fov: 52, ox: 0, oy: 0 };
const HOME = { room: { eye: [1.3, 1.52, .12], yaw: -PI / 2, pitch: -.2 }, roof: { eye: [4.7, 1.6, .1], yaw: PI * .5, pitch: -.12 } };
let zone = 'roof', focus = null, state = 'intro', enteredAt = 0, lamp = 1, sky = 'night', dark = false, mood = 0, party = 0, t0 = performance.now(), now = 0;
const tweens = new Set();
const tween = (d, fn, done, e = ease) => { if (still) d = Math.min(d, .01); const o = { t: 0, d, fn, done, e }; tweens.add(o); fn(0); return o; };
const wait = (d, fn) => { const o = { t: 0, d, fn: () => {}, done: fn, e: x => x }; tweens.add(o); return o; };
const wide = () => innerWidth >= 860;

const aim = (eye, look) => { const d = V.sub(look, eye); return { yaw: Math.atan2(d[0], -d[2]), pitch: Math.atan2(d[1], Math.hypot(d[0], d[2])) }; };
const nearYaw = (from, to) => from + Math.atan2(Math.sin(to - from), Math.cos(to - from));
let vel = [0, 0], moving = null;
function fly(to, d, via) {
    vel = [0, 0]; if (moving) tweens.delete(moving);
    const a = { ...cam, eye: cam.eye.slice() }, yaw = nearYaw(a.yaw, to.yaw);
    return new Promise(res => {
        moving = tween(d, k => {
            const e = via ? V.add(V.add(V.mul(a.eye, (1 - k) * (1 - k)), V.mul(via, 2 * k * (1 - k))), V.mul(to.eye, k * k)) : V.mix(a.eye, to.eye, k);
            cam.eye = e; cam.yaw = a.yaw + (yaw - a.yaw) * k; cam.pitch = a.pitch + (to.pitch - a.pitch) * k; cam.fov = a.fov + (to.fov - a.fov) * k; cam.ox = a.ox + ((to.ox || 0) - a.ox) * k; cam.oy = a.oy + ((to.oy || 0) - a.oy) * k;
        }, () => { moving = null; res(); });
    });
}
const baseFov = () => innerWidth / innerHeight < .8 ? 76 : 60;

/* ---------- drawing on things ---------- */
const ink = '#1b1622';
const draw = {
    timer() {
        const s = enteredAt ? Math.floor((performance.now() - enteredAt) / 1000) : 0, f = n => String(n).padStart(2, '0');
        P['study-timer'].n.tex.draw((g, w, h) => { g.fillStyle = '#050608'; g.fillRect(0, 0, w, h); g.textAlign = 'center'; g.fillStyle = '#5ff4ee'; g.font = `700 104px ${FONT}`; g.fillText(`${f(Math.floor(s / 60))}:${f(s % 60)}`, w / 2, 152); g.font = `600 34px ${BODY}`; g.fillStyle = '#38a7a5'; g.fillText('이 방에 머문 시간', w / 2, 212); });
    },
    clock() {
        const d = kst(), m = d.getUTCMinutes(), H = d.getUTCHours() % 12 + m / 60;
        P['please-sleep'].n.tex.draw((g, w, h) => { g.fillStyle = '#fdfaf0'; g.fillRect(0, 0, w, h); g.strokeStyle = ink; g.lineCap = 'round'; for (let i = 0; i < 12; i++) { const a = i / 12 * PI * 2; g.lineWidth = i % 3 ? 5 : 10; g.beginPath(); g.moveTo(128 + Math.sin(a) * 98, 128 - Math.cos(a) * 98); g.lineTo(128 + Math.sin(a) * 110, 128 - Math.cos(a) * 110); g.stroke(); } const hand = (a, l, lw, c) => { g.strokeStyle = c; g.lineWidth = lw; g.beginPath(); g.moveTo(128, 128); g.lineTo(128 + Math.sin(a) * l, 128 - Math.cos(a) * l); g.stroke(); }; hand(H / 12 * PI * 2, 54, 13, ink); hand(m / 60 * PI * 2, 84, 9, '#e0503c'); });
    },
    phone() { P['kkangtong-phone'].n.tex.draw((g, w, h) => { g.fillStyle = '#0b0b0d'; g.fillRect(0, 0, w, h); g.fillStyle = '#f4f3ee'; g.font = `700 60px ${FONT}`; g.fillText(hm(kst()), 26, 82); g.font = `600 36px ${BODY}`; ['전화', '문자', '지도', '카메라'].forEach((t, i) => g.fillText(t, 28, 150 + i * 46)); }); },
    crt() { const b = Math.floor(now * 2) % 2; P.sites.n.tex.draw((g, w, h) => { g.fillStyle = '#0d1f17'; g.fillRect(0, 0, w, h); g.fillStyle = '#133024'; for (let y = 0; y < h; y += 8) g.fillRect(0, y, w, 2); g.fillStyle = '#9dffb0'; g.font = `700 38px ${FONT}`; g.fillText('들.com 모음', 32, 64); g.font = `500 26px ${BODY}`; const s = ['러너들', '여행가들', '요리사들', '덕후들', '쇠쟁이들', '감상가들', '독자들', '모험가들', '수행자들', '바늘쟁이들', '선교자들', '글쟁이들']; s.forEach((t, i) => g.fillText(`${String(i + 1).padStart(2, '0')} ${t}`, i < 6 ? 34 : 268, 120 + (i % 6) * 38)); if (b) g.fillRect(34, 342, 18, 24); }); },
    paper(txt = '') { P.geuljaengideul.n.tex.draw((g, w, h) => { g.fillStyle = '#fbf8f0'; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.font = `700 96px ${FONT}`; g.fillText('글', 44, 138); g.fillStyle = '#e2703a'; g.beginPath(); g.arc(166, 124, 14, 0, 7); g.fill(); g.fillStyle = ink; g.font = `500 38px ${BODY}`; let x = 44, y = 226; for (const ch of txt) { const cw = g.measureText(ch).width; if (x + cw > w - 40) { x = 44; y += 54; } g.fillText(ch, x, y); x += cw; } }); },
    cal(n = store.days.length) { P.dare30.n.tex.draw((g, w, h) => { g.fillStyle = '#fffdf6'; g.fillRect(0, 0, w, h); g.fillStyle = ink; g.textAlign = 'center'; g.font = `700 50px ${FONT}`; g.fillText('작심 30일', w / 2, 76); g.font = `600 30px ${BODY}`; for (let i = 0; i < 30; i++) { const x = 58 + (i % 6) * 79, y = 150 + Math.floor(i / 6) * 98; g.fillStyle = '#b9b3a6'; g.fillText(String(i + 1), x, y); if (i < n) { g.fillStyle = '#4fb35b'; g.beginPath(); g.arc(x, y - 10, 33, 0, 7); g.fill(); g.strokeStyle = '#fff'; g.lineWidth = 8; g.beginPath(); g.moveTo(x - 14, y - 10); g.lineTo(x - 3, y + 2); g.lineTo(x + 16, y - 22); g.stroke(); } } }); },
    board(n = 5) { P['aeiou-kr'].n.tex.draw((g, w, h) => { g.fillStyle = '#23513f'; g.fillRect(0, 0, w, h); g.globalAlpha = .12; g.strokeStyle = '#fff'; g.lineWidth = 26; for (let i = 0; i < 5; i++) { g.beginPath(); g.moveTo(80 + i * 170, 560); g.quadraticCurveTo(220 + i * 160, 430, 160 + i * 190, 330); g.stroke(); } g.globalAlpha = 1; g.textAlign = 'center'; ['아', '에', '이', '오', '우'].forEach((c, i) => { g.fillStyle = i < n ? '#fdfaf0' : 'rgba(253,250,240,.28)'; g.font = `700 150px ${FONT}`; g.fillText(c, 130 + i * 191, 320); g.fillStyle = i === n - 1 && n < 5 ? '#ffd76a' : 'rgba(253,250,240,.7)'; g.font = `600 44px ${BODY}`; g.fillText(['a', 'e', 'i', 'o', 'u'][i], 130 + i * 191, 410); }); g.strokeStyle = 'rgba(253,250,240,.55)'; g.lineWidth = 5; g.beginPath(); g.moveTo(70, 470); g.lineTo(954, 462); g.stroke(); g.textAlign = 'left'; g.fillStyle = 'rgba(253,250,240,.85)'; g.font = `600 40px ${BODY}`; g.fillText('떠든 사람: 고양이', 74, 548); }); },
    art(first) { const T = P.yesulgadeul.n.tex; if (first) return T.draw((g, w, h) => { g.fillStyle = '#101c28'; g.fillRect(0, 0, w, h); g.fillStyle = '#d3bac3'; g.beginPath(); g.arc(150, 256, 74, 0, 7); g.fill(); g.fillStyle = '#efeee8'; g.fillRect(248, 184, 146, 146); g.fillRect(424, 184, 24, 146); }); T.draw((g, w, h) => { const c = pickOne(['#e2523b', '#f0c04e', '#7fc4c0', '#d4ff3f', '#d3bac3', '#3d62ff', '#efeee8']); g.fillStyle = g.strokeStyle = c; const x = 70 + Math.random() * 370, y = 70 + Math.random() * 370, k = Math.floor(Math.random() * 4); g.beginPath(); if (k === 0) { g.arc(x, y, 26 + Math.random() * 54, 0, 7); g.fill(); } else if (k === 1) { g.save(); g.translate(x, y); g.rotate(Math.random()); g.fillRect(-50, -50, 100, 100); g.restore(); } else { g.lineWidth = 20 + Math.random() * 26; g.moveTo(x - 120, y); g.bezierCurveTo(x - 40, y - 130, x + 40, y + 130, x + 130, y - 20); g.stroke(); } }); },
    card(txt) { P.sajupinggye.n.tex.draw((g, w, h) => { g.fillStyle = '#f8f4ec'; g.fillRect(0, 0, w, h); g.strokeStyle = '#1f4a3b'; g.lineWidth = 6; g.strokeRect(14, 14, w - 28, h - 28); g.fillStyle = '#1f4a3b'; g.textAlign = 'center'; g.font = `700 30px ${FONT}`; const words = txt.split(' '); let line = '', y = 120; words.forEach(wd => { if (g.measureText(line + wd).width > w - 60) { g.fillText(line.trim(), w / 2, y); line = ''; y += 44; } line += wd + ' '; }); g.fillText(line.trim(), w / 2, y); }); }
};

/* ---------- hands: what happens when you touch it ---------- */
const memo = { phone: true };
const facing = (from, to) => { const d = V.norm(V.sub(to, from)); return [Math.asin(d[1]), Math.atan2(-d[0], -d[2]), 0]; }; const hop = (n, h = .08, d = .45) => { const y = n._y ??= n.pos[1]; tween(d, k => { n.pos[1] = y + Math.sin(k * PI) * h; }, null, x => x); };
const swing = (n, axis, amp, d = 1.4, f = 4) => { const b = (n._r ??= n.rot.slice()); tween(d, k => { n.rot[axis] = b[axis] + Math.sin(k * PI * f) * amp * (1 - k); }, null, x => x); };
const ACT = {
    'yesulgadeul'() { sound.play('paint'); draw.art(); },
    'kkangtong-phone'(p) { sound.play('flip'); draw.phone(); const a = p.n.lid.rot[0], to = memo.phone && memo.dialed ? 1.45 : -.38; memo.phone = to < 0; memo.dialed = true; tween(.5, k => { p.n.lid.rot[0] = a + (to - a) * k; }); },
    'hyeokmyeonggadeul'(p) { sound.play('siren'); swing(p.n.sign, 2, .16, 1.6, 6); swing(p.n.mega, 0, .12, 1.2, 12); },
    'sajupinggye'(p) { const t = memo.ex = pickOne(EXCUSES, memo.ex); draw.card(t); sound.play('card'); const n = p.n.card; const up = V.add(p.eye, V.mul(V.norm(V.sub(p.look, p.eye)), .5)), r = facing(up, p.eye), a = [-.86, .316, -.02], ry = nearYaw(.9, r[1]); p.n.face.emis = .5;
        tween(1, k => { n.pos = V.mix(a, up, k); n.rot = [-PI / 2 + (r[0] + PI / 2) * k, ry + (.9 - ry) * (1 - k), 0]; }); say(`“${t}”`); },
    'study-timer'() { sound.play('beep'); draw.timer(); },
    'sowa-filter'(p) { sound.play('shutter'); hop(p.n.body, .03, .3); memo.shot = true; if (!still) tween(.5, k => { E.env.flash = (1 - k) * .9; }, () => { E.env.flash = 0; }, x => x); },
    'yusulga'(p) { sound.play('cloth'); swing(p.n.gi, 2, .16, 2.4, 5); swing(p.n.gi, 1, .3, 2.4, 3); },
    'ppallae-mystery'(p) { sound.play('wash'); const d = p.n.drum, a = d.rot[2]; tween(3, k => { d.rot[2] = a - k * PI * 8; }); swing(p.n.body, 1, .02, 3, 40); },
    'please-sleep'(p) {
        sound.play('alarm'); swing(p.n.clock, 2, .22, .7, 16); hop(p.n.sprout, .06, .5); dark = !dark; setLamp(dark ? 0 : 1);
        const b = kst().getTime() + 15 * 60e3, at = n => hm(new Date(b + n * 90 * 60e3)); say(`지금 누우면 ${at(4)}이나 ${at(5)}에 일어날 때 개운해요.`);
    },
    'donelog'(p) { sound.play('quack'); hop(p.n.duck, .1, .5); const r = p.n.rec; r.vis = true; tween(3, k => { r.vis = k < 1 && Math.floor(k * 6) % 2 === 0; }, () => { r.vis = false; }, x => x); },
    'self-affirm'(p) { sound.play('leaf'); swing(p.n.top, 2, .06, 1.4, 5); const l = p.n.leaf; l.vis = true; tween(2, k => { l.pos = [4.25 + Math.sin(k * 7) * .12, 1.35 - k * 1.45, 2.55 - k * .1]; l.rot = [k * 3, k * 5, Math.sin(k * 9)]; }, null, x => x); say(`“${memo.af = pickOne(AFFIRM, memo.af)}”`); },
    'nyangnyang-tuner'(p) { sound.play('meow'); hop(p.n.body, .05, .4); swing(p.n.head, 2, .16, 1, 3); swing(p.n.guitar, 2, .02, 1, 20); },
    'geuljaengideul'() { sound.play('type'); const t = memo.ln = pickOne(LINES, memo.ln); let n = -1; tween(1.1, k => { const c = Math.floor(k * t.length); if (c !== n) { n = c; draw.paper(t.slice(0, c)); } }, () => draw.paper(t), x => x); },
    'jomooljomool'(p) { sound.play('squish'); const b = p.n.ball; tween(.9, k => { const q = Math.exp(-k * 4) * Math.cos(k * 22) * .55; b.scale = [1 + q * .55, 1 - q, 1 + q * .55]; }, () => { b.scale = [1, 1, 1]; }, x => x); },
    'sojung-filter'(p) { sound.play('film'); mood = (mood + 1) % 6; p.n.photos.forEach((n, i) => swing(n, 2, .18, 1.2 + i * .1, 4)); say(mood ? `다섯 가지 색 가운데 ${mood}번째예요. 방 전체에 입혔어요.` : '원래 색으로 돌아왔어요.'); },
    'dare30'(p) { sound.play('stamp'); draw.cal(); swing(p.n.arm, 2, .7, 1.4, 5); hop(p.n.bear, .05, .4); const n = store.days.length; say(n > 1 ? `이 방에 온 지 ${n}일째예요. 곰이 세고 있어요.` : '오늘이 첫날이에요. 내일 또 오면 도장이 하나 늘어요.'); },
    'aeiou-kr'() { sound.play('vowels'); let n = 0; tween(2.4, k => { const c = Math.min(5, Math.floor(k * 5.2) + 1); if (c !== n) { n = c; draw.board(c); } }, () => draw.board(5), x => x); },
    'aeiou-jp'(p) { sound.play('splash'); const r = p.n.ring; const a = r.rot[1]; tween(2.6, k => { r.rot[1] = a + k * PI * 2; r.pos[1] = -.18 + .34 + Math.sin(k * 18) * .03 * (1 - k); }); p.n.cards.forEach((c, i) => { c.vis = true; tween(.7 + i * .16, k => { c.pos[1] = -.2 + k * .72; }); }); },
    'jiujitsu'(p) { sound.play('cup'); if (!still) party = Math.max(party, 4); },
    'black-white-chef'(p) { sound.play('pots'); p.n.lids.forEach((l, i) => { const y = l._y ??= l.pos[1]; tween(1.7 + i * .2, k => { l.pos[1] = y + Math.sin(k * PI) * .2; l.rot[2] = Math.sin(k * PI) * (i ? -.5 : .5); }, null, x => x); }); p.n.steam.forEach((s, i) => { s.vis = true; tween(1.8, k => { s.pos[1] = 1.05 + k * .8 + i * .05; s.pos[0] = (i % 2 ? 2.5 : 2.08) + Math.sin(k * 6 + i) * .05; const r = .4 + k * 1.6; s.scale = [r * (1 - k * .7), r * (1 - k * .7), r * (1 - k * .7)]; }, () => { s.vis = false; }, x => x); }); },
    sites() { sound.play('boot'); }, rules() { sound.play('page'); }, magazine() { sound.play('page'); }, crew() { sound.play('steps'); },
    lamp() { sound.play('lamp'); dark = false; setLamp(lamp > .5 ? 0 : 1); swing(P.lamp.n.pull, 2, .2, 1, 5); },
    sign() { sound.play('neon'); const n = P.sign.n.lit; let k0 = 0; const was = memo.signOff; tween(.5, k => { const o = Math.floor(k * 8) % 2; n.tint = o ? [.35, .4, .3] : [1, 1, 1]; }, () => { memo.signOff = !was; n.tint = memo.signOff ? [.35, .4, .3] : [1, 1, 1]; }, x => x); }
};
function setLamp(v) { const a = lamp; tween(.25, k => { lamp = a + (v - a) * k; }, null, x => x); }

/* ---------- the panel ---------- */
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };
const link = (href, text, main) => { const a = el('a', 'room-btn' + (main ? ' room-btn--main' : ''), text); a.href = href; if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
const say = t => { const l = panel.querySelector('.room__line'); if (l) l.textContent = t; };
function linksOf(a) {
    const out = [], webFirst = /^Web\b/.test(a.platform || '');
    const store = a.appStoreId && ['https://apps.apple.com/kr/app/id' + a.appStoreId, 'App Store'], site = a.website && [a.website, a.websiteLabel || '사이트 열기'];
    if (a.status === 'soon') return [[a.page, '미리 보기']];
    if (webFirst && site) out.push(site);
    if (store) out.push(store);
    if (a.androidUrl) out.push([a.androidUrl, 'Google Play']);
    if (a.platform === 'Web' && a.page && !a.detail) out.unshift([a.page, '사이트 열기']);
    if (!webFirst && site) out.push(site);
    if (a.detail && a.page) out.push([a.page, '자세히 보기']);
    return out;
}
function openPanel(key) {
    const box = $('.room__body'); box.textContent = ''; const a = APPS[key];
    if (a) {
        const [thing, line, again] = THINGS[key];
        box.append(el('p', 'room__thing', thing), el('h2', 'room__name', a.name), el('p', 'room__line', line), el('p', 'room__what', a.tagline));
        if (key === 'sowa-filter') box.append(el('div', 'room__photo'));
        const act = el('div', 'room__links'); linksOf(a).forEach(([h, t], i) => act.append(link(h, t, i === 0))); box.append(act);
        if (a.shots && a.shots.length && key !== 'sowa-filter') { const s = el('div', 'room__shots'); a.shots.slice(0, 3).forEach((u, i) => { const im = el('img'); im.src = u; im.alt = (a.shotAlts || [])[i] || `${a.name} 화면 ${i + 1}`; im.loading = 'lazy'; s.append(im); }); box.append(s); }
        const r = $('.room__again'); r.hidden = false; r.textContent = again;
    } else {
        $('.room__again').hidden = true;
        box.append(el('p', 'room__thing', EXTRA[key]));
        if (key === 'sites') {
            box.append(el('h2', 'room__name', '관심사별 정보 사이트'), el('p', 'room__line', '즐겨찾기가 열세 개 있어요. 전부 우리가 만든 거예요.'));
            const u = el('ul', 'room__sites'); document.querySelectorAll('.more-sites__link').forEach(s => { const li = el('li'), x = el('a'); x.href = s.href; if (s.target) { x.target = '_blank'; x.rel = 'noopener'; } x.append(el('strong', '', s.querySelector('.more-sites__name').textContent), el('span', '', s.querySelector('.more-sites__about').textContent)); li.append(x); u.append(li); }); box.append(u);
        }
        if (key === 'rules') { box.append(el('h2', 'room__name', '아홉 가지 약속'), el('p', 'room__line', '넷이 살려면 규칙이 필요해요.')); const o = el('ol', 'room__rules'); document.querySelectorAll('.principle p').forEach(p => o.append(el('li', '', p.textContent))); box.append(o); }
        if (key === 'crew') { box.append(el('h2', 'room__name', '네 사람'), el('p', 'room__line', '기타리스트, 혁명가, 유술가, 소설가. 어느 신발이 누구 것인지는 비밀이에요.')); const u = el('ul', 'room__crew'); document.querySelectorAll('.top-bar__crew span').forEach(s => u.append(el('li', '', s.textContent))); box.append(u); }
        if (key === 'magazine') { box.append(el('h2', 'room__name', '팀혁 매거진'), el('p', 'room__line', '만들면서 적어 둔 것들이에요.')); const d = el('div', 'room__links'); d.append(link('magazine/', '읽으러 가기', true)); box.append(d); }
    }
    panel.hidden = false; panel.scrollTop = 0; requestAnimationFrame(() => panel.classList.add('is-open'));
}
let lastBtn = null;
async function touch(key, from) {
    const p = P[key]; if (!p || state !== 'free') return; tip.hidden = true;
    if (key === 'lamp' || key === 'sign') { ACT[key](p); return; }
    if (focus === key) { ACT[key](p); return; }
    lastBtn = from || null;
    if (focus) putBack(focus); if (key !== 'sojung-filter') mood = 0;
    if (p.zone !== zone) await walk(p.zone);
    focus = key; root.classList.add('is-focus'); found(key); openPanel(key);
    const w = wide(), port = innerWidth / innerHeight < .8;
    const g = aim(p.eye, p.look);
    fly({ eye: p.eye, ...g, fov: port ? 66 : 48, ox: w ? Math.min(.42, 430 / innerWidth) : 0, oy: w ? 0 : -.5 }, .95);
    wait(still ? .02 : .5, () => { if (focus === key) ACT[key](p); });
    if (from) $('.room__close').focus({ preventScroll: true });
}
function putBack(key) {
    if (key === 'sajupinggye') { const n = P[key].n.card, p0 = n.pos.slice(), r0 = n.rot.slice(); tween(.6, k => { n.pos = V.mix(p0, [-.86, .316, -.02], k); n.rot = V.mix(r0, [-PI / 2, .9, 0], k); }); }
    if (key === 'please-sleep' && dark) { dark = false; setLamp(1); }
}
function release() {
    if (!focus) return; const h = HOME[zone], look = P[focus].look; putBack(focus); focus = null; root.classList.remove('is-focus'); panel.classList.remove('is-open'); setTimeout(() => { if (!focus) panel.hidden = true; }, 260);
    const g = aim(h.eye, look); fly({ eye: h.eye, yaw: g.yaw, pitch: clamp(g.pitch * .6, -.5, .3), fov: baseFov() }, .8);
    if (lastBtn) { lastBtn.focus({ preventScroll: true }); lastBtn = null; }
}
async function walk(to) {
    if (zone === to || state !== 'free') return; if (focus) { putBack(focus); focus = null; root.classList.remove('is-focus'); panel.classList.remove('is-open'); panel.hidden = true; }
    state = 'walk'; sound.play('steps'); const h = HOME[to];
    await fly({ eye: [3.05, 1.52, 0], yaw: to === 'roof' ? PI / 2 : -PI / 2, pitch: -.08, fov: baseFov() + 4 }, 1.0);
    zone = to; await fly({ ...h, fov: baseFov() }, 1.0); state = 'free'; hud();
}
function found(key) {
    if (!APPS[key] || store.found.includes(key)) return; store.found.push(key); save(); hud();
    if (store.found.length === TEAMHYEOK_APPS.length) wait(1.6, () => { party = 1e9; sound.play('all'); toast('다 찾았어요. 옥상에 나가 보세요.', 5200); });
}
let toastT = 0; const toast = (t, ms = 2600) => { toastEl.textContent = t; toastEl.classList.add('is-on'); clearTimeout(toastT); toastT = setTimeout(() => toastEl.classList.remove('is-on'), ms); };
function hud() {
    $('.room__count b').textContent = store.found.length; $('.room__count i').textContent = '/ ' + TEAMHYEOK_APPS.length;
    $('.room__door').textContent = zone === 'room' ? '옥상으로 나가기' : '방으로 들어가기';
    marksEl.querySelectorAll('button').forEach(b => { b.classList.toggle('is-found', !APPS[b.dataset.key] || store.found.includes(b.dataset.key)); b.classList.toggle('is-away', P[b.dataset.key].zone !== zone); });
}

/* a photo of the room, the way 사기카메라 would hand it over */
function develop() {
    const box = panel.querySelector('.room__photo'); if (!box) return;
    const s = Math.min(canvas.width, canvas.height * 1.42), c = document.createElement('canvas'); c.width = 900; c.height = 760; const g = c.getContext('2d');
    g.fillStyle = '#fdfcf8'; g.fillRect(0, 0, 900, 760); const shift = wide() ? -.14 * canvas.width : 0, sy = wide() ? 0 : -.2 * canvas.height, sh = Math.min(canvas.height, s * .7);
    const sx = clamp((canvas.width - s) / 2 + shift, 0, canvas.width - s); g.filter = 'contrast(1.06) saturate(.88) sepia(.16)'; g.drawImage(canvas, sx, clamp((canvas.height - sh) / 2 + sy, 0, canvas.height - sh), s, sh, 40, 40, 820, 574); g.filter = 'none';
    const v = g.createRadialGradient(450, 368, 240, 450, 368, 560); v.addColorStop(0, 'rgba(0,0,0,0)'); v.addColorStop(1, 'rgba(20,8,0,.38)'); g.fillStyle = v; g.fillRect(40, 40, 820, 574);
    const d = kst(); g.fillStyle = '#ffb04a'; g.font = `700 30px ${FONT}`; g.textAlign = 'right'; g.fillText(`'${String(d.getUTCFullYear()).slice(2)} ${d.getUTCMonth() + 1} ${d.getUTCDate()}`, 832, 588);
    g.fillStyle = ink; g.textAlign = 'left'; g.font = `700 40px ${FONT}`; g.fillText('팀혁 옥탑방', 44, 698);
    c.toBlob(b => { if (!b || !box.isConnected) return; const u = URL.createObjectURL(b); box.textContent = ''; const im = el('img'); im.src = u; im.alt = '방금 찍은 옥탑방 사진'; const a = el('a', 'room-btn', '사진 저장'); a.href = u; a.download = 'teamhyeok-room.jpg'; box.append(im, a); }, 'image/jpeg', .92);
}

/* ---------- hands on the glass ---------- */
let down = null, mouse = null, keys = {};
function bind() {
    canvas.addEventListener('pointerdown', e => { if (state !== 'free') return; canvas.setPointerCapture(e.pointerId); down = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: false, touch: e.pointerType !== 'mouse' }; vel = [0, 0]; });
    canvas.addEventListener('pointermove', e => {
        mouse = e.pointerType === 'mouse' ? { x: e.clientX, y: e.clientY } : null;
        if (!down) return; if (!down.moved && Math.hypot(e.clientX - down.x, e.clientY - down.y) > 7) { down.moved = true; root.classList.add('is-drag'); hideHint(); }
        if (down.moved && !focus && !moving) { const k = cam.fov * PI / 180 / innerHeight * 1.15, dx = (e.clientX - down.lx) * k, dy = (e.clientY - down.ly) * k; cam.yaw -= dx; cam.pitch = clamp(cam.pitch + dy, -.95, .85); vel = [-dx * .55 + vel[0] * .45, dy * .55 + vel[1] * .45]; }
        down.lx = e.clientX; down.ly = e.clientY;
    });
    const up = e => { if (!down) return; const d = down; down = null; root.classList.remove('is-drag'); if (d.moved || e.type === 'pointercancel') return; vel = [0, 0]; const id = E.pickAt(e.clientX, e.clientY, d.touch ? 20 : 5), p = S.byId[id]; if (p && p.zone === zone || p && p.key === focus) touch(p.key); else if (focus) release(); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { mouse = null; });
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (state === 'free' && !focus && !moving) cam.yaw += (Math.abs(e.deltaX) > Math.abs(e.deltaY) ? e.deltaX : e.deltaY) * .0014; }, { passive: false });
    addEventListener('keydown', e => { if (e.key === 'Escape') release(); if (/^Arrow/.test(e.key) && !focus && state === 'free') { keys[e.key] = 1; e.preventDefault(); hideHint(); } }); addEventListener('keyup', e => { delete keys[e.key]; }); addEventListener('blur', () => { keys = {}; });
    $('.room__close').onclick = release; $('.room__again').onclick = () => focus && ACT[focus](P[focus]);
    $('.room__door').onclick = () => walk(zone === 'room' ? 'roof' : 'room');
    const sb = $('.room__sound'); sb.onclick = () => { sound.set(!sound.on); sb.setAttribute('aria-pressed', sound.on); sb.textContent = sound.on ? '소리 끄기' : '소리 켜기'; };
    $('.room__enter').onclick = enter;
    addEventListener('resize', () => { if (state === 'free' && !focus && !moving) cam.fov = baseFov(); });
}
let hinted = false; const hideHint = () => { if (!hinted) { hinted = true; $('.room__hint').classList.remove('is-on'); } };
async function enter() {
    if (state !== 'intro') return; state = 'walk'; sound.unlock(); root.classList.add('is-in'); sound.play('door'); enteredAt = performance.now(); draw.timer();
    await fly({ eye: [5.2, 1.6, .25], yaw: -PI / 2, pitch: -.02, fov: 58 }, 1.7, [7, 1.5, 1.0]); zone = 'room'; await fly({ ...HOME.room, fov: baseFov() }, 1.5);
    state = 'free'; hud(); root.classList.add('is-free'); $('.room__hint').classList.add('is-on'); setTimeout(hideHint, 9000);
}

/* ---------- every frame ---------- */
let slow = 0, frames = 0, scale = 1, last = 0, sec = -1, mats = null;
function size() { const d = Math.max(1.5, Math.min(2, devicePixelRatio || 1)) * scale; E.resize(canvas.clientWidth * d, canvas.clientHeight * d); }
function frame(ts) {
    requestAnimationFrame(frame); if (document.hidden) { last = ts; return; }
    const raw = (ts - last) / 1000, dt = Math.min(.05, raw || .016); last = ts; now = (ts - t0) / 1000;
    if (raw < .5) { slow += raw; if (++frames === 45) { const ms = slow / 45 * 1000; if (ms > 26 && scale > .45) scale *= .8; frames = 0; slow = 0; } }
    size();
    for (const o of [...tweens]) { o.t += dt / o.d; const k = Math.min(1, o.t); o.fn(o.e(k)); if (k >= 1) { tweens.delete(o); if (o.done) o.done(); } }
    if (!focus && !moving && state === 'free') {
        if (!down) { cam.yaw += vel[0]; cam.pitch = clamp(cam.pitch + vel[1], -.95, .85); vel = [vel[0] * .92, vel[1] * .92]; }
        const a = 1.5 * dt; if (keys.ArrowLeft) cam.yaw -= a; if (keys.ArrowRight) cam.yaw += a; if (keys.ArrowUp) cam.pitch = clamp(cam.pitch + a * .6, -.95, .85); if (keys.ArrowDown) cam.pitch = clamp(cam.pitch - a * .6, -.95, .85);
    }
    const s = Math.floor(ts / 500); if (s !== sec) { sec = s; if (zone === 'room') { draw.crt(); if (s % 2) draw.timer(); } if (s % 60 === 0) { draw.clock(); draw.phone(); if (!qs.has('hour')) sky = skyOf(hourNow()); } }
    // idle life
    if (!still) {
        const c = P['nyangnyang-tuner'].n; c.tail.rot[1] = Math.sin(now * 1.6) * .35; c.eyes.scale[1] = (now % 4.3) < .12 ? .12 : 1; c.eyes.pos[1] = (now % 4.3) < .12 ? .096 : 0;
        const d = V.sub(cam.eye, [-.32, .9, 2.28]); c.head.rot[1] = clamp(nearYaw(0, Math.atan2(d[0], d[2]) - PI), -.8, .8); P['ppallae-mystery'].n.drum.rot[2] -= dt * .9; P['please-sleep'].n.sprout.scale[1] = 1 + Math.sin(now * 1.4) * .025;
        S.bulbs.forEach((b, i) => { const v = sky === 'day' ? .8 : .82 + .18 * Math.sin(now * 1.3 + i * 1.7); b.tint = [v, v, v]; });
    }
    const K = SKY[dark ? 'night' : sky], e = E.env, on = lamp * (K.lampOn || dark ? 1 : (memo.dayLamp || 0)), L = sky === 'day' && !dark ? 1 - lamp : lamp;
    const signOn = !memo.signOff; Object.assign(e, { lampPos: [0, 2.12, 0], lampCol: c3(.72, .62, .36), lamp: L, night: K.night, ambIn: V.mix(K.ambInOff, K.ambIn, L), ambOut: K.ambOut, sunDir: K.sunDir, sunCol: K.sunCol, neon: signOn ? K.neon : c3(0, 0, 0), top: K.top, hor: K.hor, fog: K.fog, moon: K.moon, ink: hex(ink), acc: hex('#d4ff3f'), mood, still, party: party > 0 ? (focus === 'jiujitsu' ? 2 : 1) : 0, partyYaw: cam.yaw - (wide() ? .18 : 0) });
    party = Math.max(0, party - dt); P.lamp.n.glow.emis = L; P.lamp.n.glow.tint = L > .5 ? [1, 1, 1] : [.86, .84, .8]; P.sign.n.lit.emis = K.night ? 1 : .55; S.crosses.emis = K.night; S.bulbs.forEach(b => { b.emis = K.night ? 1 : .2; });
    // camera
    const bob = still || focus ? 0 : Math.sin(now * .9) * .006, eye = [cam.eye[0], cam.eye[1] + bob, cam.eye[2]], cp = Math.cos(cam.pitch), dir = [Math.sin(cam.yaw) * cp, Math.sin(cam.pitch), -Math.cos(cam.yaw) * cp];
    const vp = M.mul(M.persp(cam.fov * PI / 180, E.w / E.h, .05, 160, cam.ox, cam.oy), M.look(eye, V.add(eye, dir)));
    E.render({ eye, vp }, now); mats = vp;
    if (memo.shot && !(E.env.flash > .02)) { memo.shot = false; develop(); }
    // hover
    let h = 0; if (mouse && !down && state === 'free') { h = E.pickAt(mouse.x, mouse.y, 0); const p = S.byId[h]; if (!p || (p.zone !== zone && p.key !== focus) || (focus && p.key !== focus)) h = 0; }
    E.hover = h; canvas.style.cursor = h ? 'pointer' : focus ? 'default' : down ? 'grabbing' : 'grab';
    const hp = h && !focus && S.byId[h]; tip.hidden = !hp; if (hp) { tip.textContent = APPS[hp.key] ? THINGS[hp.key][0] : EXTRA[hp.key]; tip.style.transform = `translate(${mouse.x + 18}px,${mouse.y + 14}px)`; }
    marks();
}
function marks() {
    const w = canvas.clientWidth, h = canvas.clientHeight, show = state === 'free' && !focus;
    for (const b of marksEl.children) { const p = P[b.dataset.key], q = M.pt(mats, p.mark), vis = show && p.zone === zone && q[3] > 0 && Math.abs(q[0]) < 1.05 && Math.abs(q[1]) < 1.05; b.style.visibility = vis || document.activeElement === b ? '' : 'hidden'; if (vis) b.style.transform = `translate(${(q[0] * .5 + .5) * w}px,${(.5 - q[1] * .5) * h}px)`; }
}
export async function start() {
    let early = false; const eb = $('.room__enter'); eb.onclick = () => { early = true; eb.textContent = '문 여는 중'; };
    E = new Engine(canvas);
    await Promise.race([Promise.all([`700 40px 'Gmarket Sans'`, `600 40px 'Pretendard'`].map(f => document.fonts.load(f, '팀혁가나다 TEAM 123'))), new Promise(r => setTimeout(r, 2500))]);
    S = buildScene(E); P = S.picks; sky = skyOf(hourNow()); if (sky === 'day') lamp = 1;
    if (still) S.bulbs.length && E.nodes.forEach(n => { n.wave = null; });
    draw.timer(); draw.clock(); draw.phone(); draw.crt(); draw.paper(LINES[0]); draw.cal(); draw.board(); draw.art(true); draw.card('');
    for (const k of Object.keys(P)) { const b = el('button', 'room-mark'); b.type = 'button'; b.dataset.key = k; b.setAttribute('aria-label', APPS[k] ? `${THINGS[k][0]}: ${APPS[k].name}` : EXTRA[k]); b.onclick = e => touch(k, e.detail === 0 ? b : null); b.onfocus = () => { if (state !== 'free' || focus || !b.matches(':focus-visible')) return; if (P[k].zone !== zone) { walk(P[k].zone); return; } const g = aim(cam.eye, P[k].look); fly({ eye: cam.eye, ...g, fov: cam.fov }, .4); }; marksEl.append(b); }
    Object.assign(cam, aim(cam.eye, [3.2, 2.35, .25]), wide() ? { ox: -.3 } : {}); if (innerWidth / innerHeight < .8) { cam.eye = [10, 1.5, .5]; Object.assign(cam, aim(cam.eye, [3.2, 2.0, 0]), { fov: 62 }); }
    bind(); hud(); requestAnimationFrame(ts => { last = ts; t0 = ts; frame(ts); root.classList.add('is-ready'); if (early) wait(.4, enter); });
    if (qs.has('debug')) window.__room = { E, S, P, cam, touch, walk, release, enter, HOME, get state() { return state; }, get scale() { return scale; }, set(o) { Object.assign(cam, o); }, sky: v => { sky = v; } };
}
