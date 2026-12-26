/**
 * sea.js — runs the voyage: the camera, the helm, what happens when something is touched.
 * Product texts and links come from assets/data/apps.js.
 */
import { Renderer } from './render.js?v=20261229';
import { M, V } from './geom.js';
import { PALETTES } from './sky.js';
import { buildWorld } from './world.js?v=20261229';
import { sound } from './sound.js?v=20261229';

const PI = Math.PI, qs = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.getElementById('sea'), $ = s => root.querySelector(s), canvas = $('.sea__canvas'), panel = $('.sea__panel'), tagsEl = $('.sea__tags'), tip = $('.sea__tip');
const LIST = TEAMHYEOK_APPS, APPS = Object.fromEntries(LIST.map(a => [a.slug, a]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, near = a => { a = a % (2 * PI); return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };

/* ---------- who lives out there ---------- */
const MONS = {
    kraken: ['마감 크라켄', '25일이 지나면 다리를 하나씩 올려요.', [34, 14, 98], 27, .86, -14],
    serpent: ['수정 요청 바다뱀', '하나를 고치면 저쪽에서 또 올라와요.', [-96, 22, 150], 44, .86, -92],
    giant: ['삶', '무지막지한 삶아 덤벼라', [104, 62, 600], 198, .74, 0, 1.1],
    whale: ['번아웃 고래', '크고 조용해요. 등에 타면 쉬었다 갈 수 있어요.', [40, -60, 175], 0, .8],
    angler: ['알림 아귀', '불빛만 잠깐 보려다 세 시간이 가요.', [-5, 7, 38], 8, .8],
    jelly: ['버그 해파리', '한 마리를 잡으면 두 마리가 떠올라요.', [6, -30, 120], 10, .85],
    snobs: ['븅신들', '기차는 개가 짖어도 간다.', [31.4, 9.6, .7], 9.2, .86, 0, 1.75],
    root: ['역겨운 뿌리', '', [-126, 62, 13], 11, .82, 0, 1.3],
    shark: ['월요일 지느러미', '멀리 있는 것 같아도 꼭 와요.', null, 0, .7]
};
/* our own channels: pressing the guitar or the television opens these in the panel */
const CHANNELS = {
    guitar: { name: '찬혁이네 혼자방안', line: '기타 치고 노래하는 음악 일기장.', id: 'alonemannevergiveup', posts: [['Dg81HggSTLO', '수평선, 한국말로 불러 보기'], ['DhML4fWPw6a', '시한부는 죽지않아 EP1'], ['DfXY79JB15Q', '혼자 방 안에서']] },
    tv: { name: 'stopfuss', line: '호들갑 떨지 마. 영상 편집 연습 채널.', id: 'stopfuss.kr', posts: [['Dg8xft_zIFQ', '기타 치는 밤'], ['DgYfI-OTCbL', '멸치 칼국수로 알리오 올리오']] }
};
/* what they say when you look their way */
const SAYS = { snobs: ['적당히 살아 그냥..', '지팔자 지가 꼬네 ~', '그냥 하라는대로만 살면 탄탄대론데 ..', '뭐가 그렇게 하고 싶은게 많아 ..'], root: ['복수하고 싶지?', '이리 와서 복수해.'] };
const HITS = ['맞았는데 꿈쩍도 안 해요.', '이쪽을 봤어요.', '조금 물러났어요.', '화난 것 같아요.', '오늘은 봐준대요.'];

/* ---------- state ---------- */
let R, W, state = 'intro', t = 0, last = 0, yaw = 0, pitch = .03, heading = 0, turn = 0, wheelA = 0, steer = null, speed = 8, hourKey = 'dusk', pal = null, palFrom = null, palT = 1, go = [0, 0], drag = null, focus = null, area = null, fade = 0, flash = {}, shoot = 0, nextShoot = 6, ball = null, hot = 0, zoom = 1, seen = false, hits = 0, focusT = 0;
const EYE = [0, 4.02, 6.5], cam = { eye: [-9, 5, 34], dir: [0, 0, -1], up: [0, 1, 0], fov: .8, ox: 0, oy: 0 }; let shot = null; // {from, to(), k, d}
const portrait = () => innerWidth < innerHeight * .85, wide = () => innerWidth >= 860, dirOf = (y, p) => [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];

const mixPal = (a, b, k) => { const o = {}; for (const n in a) o[n] = Array.isArray(a[n]) ? a[n].map((v, i) => lerp(v, b[n][i], k)) : lerp(a[n], b[n], k); o.L = V.norm(o.L); return o; };
const WV = [[.03, .105, .62, .62], [-.12, .13, .3, 1.02], [.27, .21, .13, 1.5], [-.35, .42, .075, 2.1], [.62, -.2, .05, 2.3]];
const waveAt = (x, z) => { const k = Math.exp(-Math.hypot(x - cam.eye[0], z - cam.eye[2]) * .0032); let h = 0; for (const [a, b, c, w] of WV) h += c * Math.sin((x + go[0]) * a + (z + go[1]) * b + t * w); return h * pal.sea * k; };
/** sits a hull on the water */
const float = (x, z, a, L, w, amt = 1) => { const f = [Math.sin(-a), -Math.cos(-a)], r = [Math.cos(-a), Math.sin(-a)], q = L * .36, b = waveAt(x + f[0] * q, z + f[1] * q), s = waveAt(x - f[0] * q, z - f[1] * q), p = waveAt(x - r[0] * w, z - r[1] * w), o = waveAt(x + r[0] * w, z + r[1] * w); return M.mul(M.mul(M.t(x, (b + s) * .5 * amt, z), M.ry(a)), M.mul(M.rx(Math.atan2(b - s, q * 2) * amt), M.rz(Math.atan2(o - p, w * 2) * amt * .8))); };

/* ---------- camera shots ---------- */
const deck = () => { const e = M.pt(W.me.m, EYE).slice(0, 3); return { eye: e, dir: dirOf(yaw + heading, pitch), fov: (portrait() ? 1.16 : .96) / zoom, ox: 0 }; };
const side = () => wide() ? .3 : 0, low = () => wide() ? 0 : .42;
const at = (eye, look, fov) => ({ eye, dir: V.norm(V.sub(look, eye)), fov, ox: 0 });
const HARBOR = () => { const p = portrait(); return { eye: [0, p ? 30 : 25, W.HZ - (p ? 150 : 124)], dir: dirOf(PI + (area ? area.y : 0), -.02 + (area ? area.p : 0)), fov: p ? 1 : .84, ox: 0 }; };
const views = {
    me: deck, harbor: HARBOR,
    pc: () => { const m = M.mul(W.me.m, W.pcM); return at(M.pt(m, [0, 1.24, portrait() ? 1.65 : 1.12]).slice(0, 3), M.pt(m, [0, 1.222, .14]).slice(0, 3), .7); },
    // things on our own deck, seen from just in front of them
    thing: (m, y, d, f) => { const k = portrait() ? 1.45 + (f - .8) : 1, o = M.mul(W.me.m, m); return at(M.pt(o, [d * .12, y + .12, d * k]).slice(0, 3), M.pt(o, [0, y, 0]).slice(0, 3), f); },
    app: s => { const g = W.signs[s], k = portrait() ? 1.55 : 1; return at([g.x + 3, g.y + 1.5, g.z - 25 * k], [g.x, g.y - .6, g.z], .84); },
    ship: (o, h, d) => { const p = o.pos, n = V.norm([p[0], 0, p[2]]), k = portrait() ? 1.5 : 1, r = [-n[2], 0, n[0]]; return at([p[0] - n[0] * d * k + r[0] * d * .2, h * .62, p[2] - n[2] * d * k + r[2] * d * .2], [p[0], h, p[2]], .86); },
    mon: k => { const [, , off, up, f, , tall] = MONS[k], o = W.mons[k]; if (!off) return deck(); const p = o.pos, z = portrait() ? tall || 1.35 : 1; const x = tall ? z : 1;
        // the whirlpool never quite lets you hold still
        if (k === 'root' && !still) { const s = t - focusT, near = 1 - .2 * (1 - Math.exp(-s * .16)), a = Math.sin(s * .21) * .2; const c = Math.cos(a), d = Math.sin(a), q = off[0] * z * near, w = off[2] * z * near; return at([p[0] + q * c - w * d, off[1] * near + Math.sin(s * .9) * .8, p[2] + q * d + w * c], [p[0], up, p[2]], f); }
        return at([p[0] + off[0] * x, Math.max(3, p[1] + off[1]), p[2] + off[2] * z], [p[0] + (MONS[k][5] || 0), p[1] + up, p[2]], f); }
};
function fly(view, d = 1.9) { shot = { from: { eye: cam.eye.slice(), dir: cam.dir.slice(), fov: cam.fov, ox: cam.ox, oy: cam.oy }, view, k: still ? 1 : 0, d }; }
const later = (s, f) => setTimeout(f, still ? 60 : s * 1000);

/* ---------- panel ---------- */
const link = (href, text, main) => { const a = el('a', 'sea-btn' + (main ? ' sea-btn--main' : ''), text); a.href = href; if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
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
let back = null;
function openPanel(fill, again, kind = 'app') { const box = $('.sea__body'); box.replaceChildren(); fill(box); panel.dataset.kind = kind; panel.setAttribute('aria-label', box.querySelector('h2').textContent); const b = $('.sea__again'); b.hidden = !again; b.textContent = again ? again[0] : ''; b.onclick = again ? again[1] : null; if (panel.hidden) back = document.activeElement; panel.hidden = false; panel.scrollTop = 0; requestAnimationFrame(() => requestAnimationFrame(() => panel.classList.add('is-open'))); root.classList.add('is-focus'); $('.sea__close').focus({ preventScroll: true }); }
function closePanel() { panel.classList.remove('is-open'); panel.hidden = true; if (panel.dataset.kind === 'media') { $('.sea__body').replaceChildren(); sound.duck(false); } root.classList.remove('is-focus'); if (back && back.isConnected) back.focus({ preventScroll: true }); back = null; }
function appPanel(a) { openPanel(box => { box.append(el('h2', 'sea__name', a.name), el('p', 'sea__line', a.tagline)); const act = el('div', 'sea__links'); linksOf(a).forEach(([h, x], i) => act.append(link(h, x, !i))); box.append(act); if (a.shots && a.shots.length) { const s = el('div', 'sea__shots'); a.shots.slice(0, 3).forEach((u, i) => { const im = el('img'); im.src = u; im.alt = (a.shotAlts || [])[i] || `${a.name} 화면 ${i + 1}`; im.loading = 'lazy'; s.append(im); }); box.append(s); } }); }
const insta = id => `https://www.instagram.com/${id}/`, num = n => n.toLocaleString('ko-KR');
function channelPanel(c) {
    openPanel(box => {
        const frame = el('div', 'sea__video'), list = el('div', 'sea__reels');
        const show = (code, title, b) => { const f = el('iframe'); f.src = `https://www.instagram.com/reel/${code}/embed/`; f.title = title; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; frame.replaceChildren(f); list.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); };
        c.posts.forEach(([code, title], i) => { const b = el('button', 'sea__reel'), im = el('img'); b.type = 'button'; im.src = `assets/images/sea/insta/${code}.webp`; im.alt = ''; b.append(im, el('span', '', title)); b.onclick = () => show(code, title, b); list.append(b); if (!i) show(code, title, b); });
        const act = el('div', 'sea__links'); act.append(link(insta(c.id), '인스타에서 보기', true)); box.append(el('h2', 'sea__name', c.name), el('p', 'sea__line', c.line), frame, list, act);
    }, null, 'media'); sound.duck(true);
}
/** public Instagram numbers only: see scripts/generate-insta.js */
let board = null;
function boardPanel(d) {
    openPanel(box => {
        const two = el('dl', 'sea__two'); [['조회·노출', d.views], ['팔로워', d.followers]].forEach(([k, v]) => { const g = el('div'); g.append(el('dt', '', k), el('dd', '', num(v))); two.append(g); }); const max = d.apps[0].followers, list = el('ul', 'sea__bars'), [, mo, da] = d.date.split('-').map(Number);
        d.apps.forEach(a => { const li = el('li'), head = el('div', 'sea__row'), bar = el('i'), ids = el('div', 'sea__ids'); head.append(el('b', '', a.name), el('span', '', num(a.followers))); bar.style.width = Math.max(.8, a.followers / max * 100) + '%'; a.accounts.forEach(x => { const l = el('a', '', '@' + x.handle); l.href = insta(x.handle); l.target = '_blank'; l.rel = 'noopener'; ids.append(l); }); if (a.views) ids.append(el('span', '', `조회 ${num(a.views)}`)); li.append(head, bar, ids); list.append(li); });
        const top = el('ol', 'sea__top'); d.top.forEach(t => { const li = el('li'), l = el('a'); l.href = t.url; l.target = '_blank'; l.rel = 'noopener'; l.append(el('span', '', t.text), el('small', '', `${t.name} · 좋아요 ${num(t.likes)}`)); li.append(l); top.append(li); });
        box.append(el('h2', 'sea__name', '인스타 성과판'), two, el('p', 'sea__line', `게시물 ${num(d.posts)}개 · 좋아요 ${num(d.likes)}개`), list, el('h3', 'sea__sub', '반응이 좋았던 글'), top, el('p', 'sea__note', `인스타에 공개된 숫자예요. 팔로워는 ${mo}월 ${da}일 기준이고, 조회와 좋아요는 그 전에 읽은 값일 수 있어요. 사진 글은 대부분 인스타가 조회수를 공개하지 않아서 합계에 없어요.`));
    }, null, 'board');
}
const card = $('.sea__card');
function showCard(name, line, act) { card.querySelector('h2').textContent = name; card.querySelector('p').textContent = line; const b = card.querySelector('button'); b.hidden = !act; if (act) { b.textContent = act[0]; b.onclick = act[1]; } card.hidden = false; card.classList.remove('is-on'); void card.offsetWidth; card.classList.add('is-on'); }
const hideCard = () => { card.hidden = true; card.classList.remove('is-on'); };

/* ---------- touching things ---------- */
function touch(key) {
    if (!key || state === 'intro' || state === 'leaving') return; hot = 0; hideTip();
    if (key.startsWith('app:')) return openApp(key.slice(4));
    if (key === 'yusulga') { sound.play('horn'); focus = key; closePanel(); hideCard(); fly(() => { const v = views.ship(W.yusul, 17, 66); v.ox = side(); v.oy = -low(); return v; }); later(.9, () => focus === 'yusulga' && appPanel(APPS.yusulga)); return mode('focus'); }
    if (key === 'harbor') return harbor();
    if (key === 'frog') { sound.play('horn'); focus = key; fly(() => views.ship(W.frog, 16, 52)); showCard('개구리 해적단', '우리 옆을 나란히 가요. 노래는 저쪽이 더 잘해요.', ['인사하기', () => { sound.play('frog'); flash.frog = .5; W.frog.hop = t; }]); return mode('focus'); }
    if (CHANNELS[key]) { const g = key === 'guitar'; sound.play(g ? 'strum' : 'boot'); focus = key; hideCard(); fly(() => { const v = views.thing(g ? W.guitarM : W.tvM, g ? .8 : .86, g ? 2.3 : 1.95, .8); v.ox = side(); v.oy = -low() * 1.7; return v; }, 1.3); later(.8, () => focus === key && channelPanel(CHANNELS[key])); return mode('focus'); }
    if (key === 'board') { sound.play('bell'); focus = key; hideCard(); fly(() => { const v = views.thing(W.boardM, .54, portrait() ? 4 : 2.5, .8); v.ox = side(); v.oy = -low() * 1.7; return v; }, 1.3); later(.8, () => focus === key && board && boardPanel(board)); return mode('focus'); }
    if (key === 'pc') return computer();
    if (key === 'cat') { sound.play('meow'); W.cat.t = t; return; }
    if (key === 'wheel') { hint('키를 잡고 옆으로 끌어 보세요'); return; }
    if (MONS[key]) { focus = key; focusT = t; sound.play({ whale: 'whale', jelly: 'whale', snobs: 'scoff', root: 'abyss', giant: 'life' }[key] || 'roar'); if (!SAYS[key]) flash[key] = .35; if (MONS[key][2]) fly(() => views.mon(key), key === 'giant' ? 2.6 : 2.1); showCard(MONS[key][0], MONS[key][1], ['대포 쏘기', () => fire(key)]); return mode('focus'); }
}
function openApp(slug) { const a = APPS[slug]; if (!a) return; hideCard(); if (slug === 'yusulga' && !area) return touch('yusulga'); sound.play('bell'); focus = 'app:' + slug; const far = !area; if (far) area = { y: 0, p: 0 }; fly(() => { const v = views.app(slug); v.ox = side(); v.oy = -low(); return v; }, far ? 2.4 : 1.2); later(far ? 1.5 : .55, () => focus === 'app:' + slug && appPanel(a)); mode('focus'); }
function harbor() { sound.play('gull'); focus = 'harbor'; area = { y: 0, p: 0 }; closePanel(); hideCard(); fly(HARBOR, 2.5); mode('focus'); hint('간판을 누르면 그 가게로 가요'); }
function computer() { if (state === 'leaving') return; $('.sea__hint').classList.remove('is-on'); sound.play('boot'); focus = 'pc'; closePanel(); hideCard(); fly(views.pc, 1.5); mode('leaving'); later(1.55, () => { leaving = t; later(.75, () => { location.hash = 'list'; }); }); }
let leaving = 0;
function mode(s) { state = s; root.classList.toggle('is-free', s === 'free'); root.classList.toggle('is-away', s === 'focus'); syncTags(); $('.sea__back').textContent = focus && focus.startsWith('app:') ? '항구 보기' : '배로 돌아가기'; }
function release() {
    if (state !== 'focus') return; closePanel(); hideCard();
    if (focus && focus.startsWith('app:') && area) { focus = 'harbor'; fly(HARBOR, 1.2); mode('focus'); return; }
    area = null; focus = null; fly(deck, 1.9); mode('free');
}
function fire(key) {
    if (ball) return; const o = W.mons[key], to = o ? V.add(o.pos, [0, (MONS[key][3] || 6) * .8, key === 'angler' ? 8 : 0]) : V.add(cam.eye, V.mul(cam.dir, 90)); sound.play('cannon'); const a = V.add(cam.eye, V.add(V.mul(cam.dir, 6), [2.5, -4, 0])); ball = { a, to, key, t, d: clamp(V.len(V.sub(to, a)) / 190, .5, 1.5) };
}
function hint(s) { const h = $('.sea__hint'); h.textContent = s; h.classList.add('is-on'); clearTimeout(hint.t); hint.t = setTimeout(() => h.classList.remove('is-on'), 4200); }
function hideTip() { tip.hidden = true; }

/* ---------- tags: where to look ---------- */
const TAGS = [['harbor', '서비스 항구', () => [0, 66, W.HZ + 30]], ['frog', '개구리 해적단', () => V.add(W.frog.pos, [0, 46, 0])], ['yusulga', '유술가들', () => V.add(W.yusul.pos, [0, 48, 0])], ['pc', '컴퓨터', () => M.pt(M.mul(W.me.m, W.pcM), [0, 1.78, 0]).slice(0, 3)], ['tv', 'TV', () => M.pt(M.mul(W.me.m, W.tvM), [0, 1.62, 0]).slice(0, 3)], ['guitar', '기타', () => M.pt(M.mul(W.me.m, W.guitarM), [0, 1.62, 0]).slice(0, 3)], ['giant', '삶', () => V.add(W.mons.giant.pos, [0, 388, 0])], ['snobs', '작은 섬', () => V.add(W.mons.snobs.pos, [0, -9, 0])], ['root', '소용돌이', () => V.add(W.mons.root.pos, [0, -14, 0])]];
const tags = [];
function buildTags() {
    TAGS.forEach(([k, n, p]) => { const small = portrait() && (k === 'tv' || k === 'guitar'), b = el('button', 'sea-tag' + (small ? ' sea-tag--dot' : '')); b.type = 'button'; if (small) b.setAttribute('aria-label', n); b.append(el('i'), el('span', '', n)); b.onclick = () => k === 'giant' ? lookAt(k) : touch(k); tagsEl.append(b); tags.push({ b, k, p, dot: small }); });
    ['kraken', 'serpent', 'whale', 'angler', 'jelly'].forEach(k => { const b = el('button', 'sea-tag sea-tag--dot'); b.type = 'button'; b.setAttribute('aria-label', MONS[k][0]); b.onclick = () => touch(k); tagsEl.append(b); tags.push({ b, k, dot: true, p: () => { const o = W.mons[k], m = MONS[k]; return V.add(o.pos, [0, ({ kraken: 40, serpent: 86, angler: 27, jelly: 10, whale: 0 })[k], 0]); } }); });
    W.spots.forEach(s => { const b = el('button', 'sea-tag sea-tag--sign'); b.type = 'button'; b.setAttribute('aria-label', APPS[s.slug].name); b.onclick = () => openApp(s.slug); tagsEl.append(b); tags.push({ b, k: 'app:' + s.slug, sign: true, p: () => { const g = W.signs[s.slug]; return [g.x, g.y, g.z]; } }); });
}
/** when the thing is behind the ship, turn to it first */
function lookAt(k) { const p = W.mons[k].pos, y = near(Math.atan2(p[0], -p[2]) - heading); if (Math.abs(near(y - yaw)) > .5) glide = { y, p: .1 }; else touch(k); }
let glide = null;
function syncTags() { tags.forEach(g => { g.b.hidden = g.sign ? !(state === 'focus' && focus === 'harbor') : state !== 'free'; }); }
function placeTags() {
    const w = innerWidth, h = innerHeight, m = 14; for (const g of tags) {
        if (g.b.hidden) continue; const p = g.p(), q = M.pt(R.VP, p), front = q[3] > 0; let x = (q[0] * .5 + .5) * w, y = (.5 - q[1] * .5) * h; const on = front && x > 0 && x < w;
        if (g.dot || g.sign) { g.b.style.visibility = on && y > 0 && y < h ? '' : 'hidden'; if (g.sign) { const s = clamp(h / Math.tan(cam.fov / 2) * 6.3 / Math.max(1, q[3]), 20, 400); g.b.style.width = s + 'px'; g.b.style.height = s * .52 + 'px'; g.b.style.transform = `translate(${x - s / 2}px,${y - s * .26}px)`; } else g.b.style.transform = `translate(${x - 22}px,${y - 22}px)`; continue; }
        const bw = g.bw || (g.bw = g.b.offsetWidth); let side = ''; if (!on) { const a = near(Math.atan2(p[0] - cam.eye[0], -(p[2] - cam.eye[2])) - Math.atan2(cam.dir[0], -cam.dir[2])); side = a > 0 && Math.abs(a) < 2.5 ? 'r' : 'l'; }
        if (side && (g.k === 'tv' || g.k === 'guitar' || portrait() && (g.k === 'frog' || g.k === 'yusulga'))) { g.b.style.visibility = 'hidden'; g.side = 'off'; continue; } g.b.style.visibility = '';
        g.b.dataset.side = side; g.side = side; g.x = side === 'r' ? w - bw - m : side === 'l' ? m : clamp(x - bw / 2, m, w - bw - m); g.y = side ? h * .5 : clamp(y - 44, 74, h - 120);
    }
    // the ones waiting at the edges stand in a neat column
    for (const s of ['l', 'r']) tags.filter(g => !g.dot && !g.sign && !g.b.hidden && g.side === s).forEach((g, i, a) => { g.y = h * (portrait() ? .3 : .6) + (i - (a.length - 1) / 2) * 50; }); for (const g of tags) if (g.side === '' && !g.dot && !g.sign && !g.b.hidden && tags.some(o => (o.side === 'l' || o.side === 'r') && !o.b.hidden && Math.abs(o.y - g.y) < 42 && Math.abs(o.x - g.x) < 130)) g.b.style.visibility = 'hidden'; for (const g of tags) if (!g.dot && !g.sign && !g.b.hidden) g.b.style.transform = `translate(${g.x}px,${g.y}px)`;
}

/* ---------- voices ---------- */
const says = [];
function buildSays() {
    const box = el('div', 'sea__says'); root.insertBefore(box, card);
    SAYS.snobs.forEach((x, i) => says.push({ k: 'snobs', i, at: () => { const p = W.cast.people[i], m = W.mons.snobs.m; return M.pt(m, p.mouth).slice(0, 3); } })); SAYS.root.forEach((x, i) => says.push({ k: 'root', i, at: () => M.pt(W.mons.root.m, W.cast.mouth.root).slice(0, 3) }));
    says.forEach(q => { q.b = el('p', 'sea__say sea__say--' + q.k, SAYS[q.k][q.i]); q.b.style.visibility = 'hidden'; box.append(q.b); });
}
/** from the deck one voice at a time; up close they all talk over each other, if the screen has room */
function speak() {
    const w = innerWidth, h = innerHeight; for (const q of says) {
        const n = SAYS[q.k].length, here = focus === q.k, s = here ? t - focusT - 1.5 : t; let on = false;
        if (here) on = s > 0 && (q.k === 'snobs' && !portrait() ? s > q.i * .9 : q.k === 'root' && s > 2 ? q.i === (s % 7 < 2.4 ? 0 : 1) : Math.floor(s / 2.4) % n === q.i); else if (state === 'free' && !drag) on = Math.floor(t / 2.8) % n === q.i;
        if (on) { const p = q.at(), v = M.pt(R.VP, p); let x = (v[0] * .5 + .5) * w, y = (.5 - v[1] * .5) * h; on = v[3] > 0 && x > 30 && x < w - 30 && y > 60 && y < h;
            if (on) { const bw = q.bw || (q.bw = q.b.offsetWidth), lift = here && q.k === 'snobs' && !portrait() ? [18, 92, 18, 92][q.i] : 14, X = clamp(x - bw / 2, 10, w - bw - 10); q.b.style.setProperty('--tail', clamp(x - X, 18, bw - 18) + 'px'); q.b.style.setProperty('--long', lift + 'px'); q.b.style.transform = `translate(${X}px,${Math.max(70, y - q.b.offsetHeight - lift)}px)`; } }
        if (on !== q.on) { q.on = on; q.b.style.visibility = on ? '' : 'hidden'; q.b.classList.toggle('is-on', on); }
    }
}

/* ---------- hands ---------- */
const keyAt = (x, y) => { const n = R.pick(x, y); return n ? W.picks[n - 1] : null; };
const moonAt = (x, y) => { const r = canvas.getBoundingClientRect(), nx = (x - r.left) / r.width * 2 - 1, ny = 1 - (y - r.top) / r.height * 2, i = M.inv(R.VP), p = M.pt(i, [nx, ny, 1]), d = V.norm(V.sub(p, cam.eye)); return Math.acos(clamp(V.dot(d, pal.L), -1, 1)) < pal.moonR * 1.1; };
const HOURS = ['dusk', 'night', 'day'];
function nextSky() { palFrom = pal; hourKey = HOURS[(HOURS.indexOf(hourKey) + 1) % 3]; palT = still ? 1 : 0; sound.play('chime'); root.dataset.sky = hourKey; }
function bind() {
    canvas.addEventListener('pointerdown', e => { if (state === 'intro' || state === 'leaving') return; canvas.setPointerCapture(e.pointerId); glide = null; const k = state === 'free' ? keyAt(e.clientX, e.clientY) : null; drag = { x: e.clientX, y: e.clientY, lx: e.clientX, ly: e.clientY, moved: 0, wheel: k === 'wheel' }; hideTip(); root.classList.add('is-drag'); });
    canvas.addEventListener('pointermove', e => {
        if (!drag) { hot = (e.pointerType === 'mouse' && (state === 'free' || focus === 'harbor')) ? [e.clientX, e.clientY] : 0; return; }
        const dx = e.clientX - drag.lx, dy = e.clientY - drag.ly; drag.lx = e.clientX; drag.ly = e.clientY; drag.moved += Math.abs(dx) + Math.abs(dy); if (drag.moved < 6) return;
        if (drag.wheel) { steer = clamp((steer || 0) + dx * .006, -1.6, 1.6); return; }
        const k = cam.fov / innerHeight * 1.15; if (state === 'free') { yaw = near(yaw - dx * k); pitch = clamp(pitch + dy * k, -.75, .95); seen = true; } else if (area && focus === 'harbor') { area.y = clamp(area.y - dx * k, -.75, .75); area.p = clamp(area.p + dy * k, -.2, .3); }
    });
    const up = e => { if (!drag) return; const d = drag; drag = null; root.classList.remove('is-drag'); if (d.wheel) { if (d.moved < 6) touch('wheel'); return; } if (e.type === 'pointercancel' || d.moved > 6) return; if (state === 'focus' && focus !== 'harbor') { if (focus && MONS[focus]) return; return release(); } const k = keyAt(e.clientX, e.clientY); if (state === 'focus') { if (k && k.startsWith('app:')) touch(k); return; } if (k && k !== 'me') touch(k); else if (!k && moonAt(e.clientX, e.clientY)) nextSky(); };
    canvas.addEventListener('pointerup', up); canvas.addEventListener('pointercancel', up); canvas.addEventListener('pointerleave', () => { hot = 0; hideTip(); });
    canvas.addEventListener('wheel', e => { e.preventDefault(); if (state === 'free') zoom = clamp(zoom * Math.exp(-e.deltaY * .0012), .8, 3.2); }, { passive: false });
    const keys = new Set(); addEventListener('keydown', e => { if (e.key === 'Escape') { release(); return; } if (/^Arrow|^[adAD]$/.test(e.key) && (state === 'free' || focus === 'harbor')) { keys.add(e.key.toLowerCase()); e.preventDefault(); } }); addEventListener('keyup', e => keys.delete(e.key.toLowerCase())); addEventListener('blur', () => keys.clear()); bind.keys = keys;
    $('.sea__enter').onclick = enter; $('.sea__back').onclick = release; $('.sea__close').onclick = release; $('.sea__sound').onclick = e => { sound.unlock(); sound.set(!sound.on); e.currentTarget.textContent = sound.on ? '소리 끄기' : '소리 켜기'; e.currentTarget.setAttribute('aria-pressed', String(sound.on)); };
}
function enter() { if (state !== 'intro' || !R) { enter.want = true; return; } sound.unlock(); sound.sea(); sound.play('bell'); root.classList.add('is-in'); fly(deck, 3); later(2.3, () => { focus = null; mode('free'); hint('끌어서 둘러보고, 궁금한 걸 눌러 보세요'); }); }

/* ---------- every frame ---------- */
const NAMES = { harbor: '서비스 항구', frog: '개구리 해적단', yusulga: '유술가들', pc: '컴퓨터', cat: '고양이', wheel: '키', snobs: '작은 섬', root: '소용돌이', guitar: '기타', tv: 'TV', board: '인스타 성과판' };
function hover() { if (!hot || drag || state === 'intro') { canvas.style.cursor = drag ? 'grabbing' : 'grab'; return; } const k = keyAt(...hot), n = k && (NAMES[k] || (MONS[k] && MONS[k][0]) || (k.startsWith('app:') && APPS[k.slice(4)].name)) || (!k && moonAt(...hot) ? (hourKey === 'day' ? '해' : '달') : null); canvas.style.cursor = n ? 'pointer' : 'grab'; if (!n || (focus === 'harbor' && k === 'harbor')) return hideTip(); tip.textContent = n; tip.hidden = false; tip.style.transform = `translate(${Math.min(hot[0] + 16, innerWidth - tip.offsetWidth - 10)}px,${hot[1] + 18}px)`; }
const set = (o, m) => { o.m = m; };
function step(dt) {
    // sky
    const target = PALETTES[hourKey]; if (palT < 1) { palT = Math.min(1, palT + dt / 2.2); pal = mixPal(palFrom, target, ease(palT)); } else pal = target;
    // helm
    const ks = bind.keys; if (ks && state === 'free') { if (ks.has('a') || ks.has('d')) steer = clamp((steer || 0) + (ks.has('d') ? 1 : -1) * dt * 1.6, -1.6, 1.6); const kx = (ks.has('arrowright') ? 1 : 0) - (ks.has('arrowleft') ? 1 : 0), ky = (ks.has('arrowup') ? 1 : 0) - (ks.has('arrowdown') ? 1 : 0); if (kx || ky) { glide = null; yaw = near(yaw + kx * dt * 1.1); pitch = clamp(pitch + ky * dt * .8, -.75, .95); } } else if (ks && area && focus === 'harbor') { const kx = (ks.has('arrowright') ? 1 : 0) - (ks.has('arrowleft') ? 1 : 0); area.y = clamp(area.y + kx * dt * .5, -.75, .75); }
    const held = drag && drag.wheel || ks && (ks.has('a') || ks.has('d')); if (!held && steer) { steer *= Math.exp(-dt * .9); if (Math.abs(steer) < .01) steer = 0; } wheelA = lerp(wheelA, (steer || 0) * 1.5, 1 - Math.exp(-dt * 7)); turn = lerp(turn, (steer || 0) * .16, 1 - Math.exp(-dt * 1.4)); heading += turn * dt; if (!held) heading *= Math.exp(-dt * .05); heading = clamp(heading, -.7, .7);
    if (glide) { const dy = near(glide.y - yaw); yaw += dy * (1 - Math.exp(-dt * 3.4)); pitch += (glide.p - pitch) * (1 - Math.exp(-dt * 3.4)); if (Math.abs(dy) < .02) glide = null; }
    const v = still ? 2 : speed; go[0] += Math.sin(heading) * v * dt; go[1] -= Math.cos(heading) * v * dt;
    // hulls on the waves
    const amt = still ? .15 : 1; W.me.m = M.mul(float(0, 0, -heading, 27, 3.4, amt), M.mul(M.t(0, .15, 0), M.rz(-turn * .5)));
    const hop = W.frog.hop ? Math.max(0, Math.sin(Math.min(1, (t - W.frog.hop) / .9) * PI)) * 3 : 0; W.frog.m = M.mul(M.t(0, hop, 0), float(...[W.frog.pos[0], W.frog.pos[2]], W.frog.yaw, 44, 5, amt)); W.yusul.m = float(W.yusul.pos[0], W.yusul.pos[2], W.yusul.yaw, 52, 6, amt);
    W.boats.forEach(b => { const [x, z, a] = b.boat; b.m = float(x, W.HZ + z, a, 11, 1.6, amt * .6); });
    for (const o of Object.values(W.mons)) { const bob = Math.sin(t * .5 + o.pos[0]) * (o.key === 'whale' ? 6 : o.key === 'giant' ? 2 : o.key === 'jelly' ? 2 : 1.1) * (still ? 0 : 1); let [x, y, z] = o.pos, a = o.yaw; if (o.key === 'whale' && !still) { x += Math.sin(t * .04) * 60; a += Math.cos(t * .04) * .12; } o.m = M.mul(M.t(x, y + bob, z), M.ry(a)); if (o.s) o.m = M.mul(o.m, M.s(o.s, o.s, o.s)); }
    if (W.mons.whale) W.whaleNow = W.mons.whale.m;
    W.jl.forEach(o => { o.hide = focus === 'giant'; const [x, y, z, s] = o.j, k = Math.sin(t * 1.3 + o.ph); o.base = M.mul(M.t(x, y + Math.sin(t * .4 + o.ph) * 4 + k * 1.2, z), M.s(s * (1 + k * .05), s * (1 - k * .07), s * (1 + k * .05))); });
    W.tail.base = M.mul(M.t(0, 9, 74), M.rx(Math.sin(t * .9) * .26 * (still ? 0 : 1)));
    W.cast.step(t, still, flash);
    for (const p of W.parts) if (p.on) p.m = M.mul(p.on.m, p.base); else if (!p.boat && !p.fin) p.m = p.base;
    set(W.wheel, M.mul(W.me.m, M.mul(M.mul(M.t(0, 3.06, 5), M.s(.84, .84, .84)), M.mul(M.rx(-.2), M.rz(-wheelA)))));
    const ct = W.cat.t ? t - W.cat.t : 9, nod = ct < 1 ? Math.sin(ct * PI) : 0; set(W.cat.head, M.mul(W.me.m, M.mul(W.cat.m, M.mul(M.t(0, .4 + nod * .02, .02), M.mul(M.ry(Math.sin(t * .3) * .3 * (1 - nod)), M.rx(-nod * .45))))));
    W.beam.m = M.mul(W.beam.base, M.ry(t * .32)); W.fins.forEach(f => { const [x, z, i] = f.fin, a = t * (.12 + i * .02) + i * 2, r = 9 + i * 2.4, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; f.m = M.mul(M.t(X, waveAt(X, Z) - .4, Z), M.ry(-a - PI / 2)); });
    for (const p of W.parts) if (p.key && flash[p.key]) p.flash = flash[p.key]; else p.flash = 0; for (const k in flash) { flash[k] -= dt * 1.6; if (flash[k] <= 0) delete flash[k]; }
    // a cannonball
    if (ball) { const k = (t - ball.t) / ball.d; if (k >= 1) { sound.play('hit'); flash[ball.key] = 1; const s = HITS[hits++ % HITS.length]; if (!card.hidden && !SAYS[ball.key]) card.querySelector('p').textContent = s; ball = null; W.shot.hide = true; } else { const p = V.mix(ball.a, ball.to, k); p[1] += Math.sin(k * PI) * V.len(V.sub(ball.to, ball.a)) * .12; W.shot.hide = false; W.shot.m = M.mul(M.t(...p), M.s(.7 + k * 1.4, .7 + k * 1.4, .7 + k * 1.4)); } }
    // shooting stars
    nextShoot -= dt; if (nextShoot < 0) { nextShoot = 9 + Math.random() * 12; shoot = .001; } if (shoot) { shoot += dt * 1.1; if (shoot > 1) shoot = 0; }
    // camera
    const now = state === 'intro' ? introView() : views && shot ? shot.view() : deck(); let c = now;
    if (shot && shot.k < 1) { shot.k = Math.min(1, shot.k + dt / shot.d); const k = ease(shot.k), f = shot.from, far = V.len(V.sub(f.eye, now.eye)); const eye = V.mix(f.eye, now.eye, k); eye[1] += Math.sin(k * PI) * Math.min(26, far * .09); const a0 = Math.atan2(f.dir[0], -f.dir[2]), a1 = Math.atan2(now.dir[0], -now.dir[2]), p0 = Math.asin(clamp(f.dir[1], -1, 1)), p1 = Math.asin(clamp(now.dir[1], -1, 1)), kk = clamp(k * 1.25, 0, 1); c = { eye, dir: dirOf(a0 + near(a1 - a0) * kk, lerp(p0, p1, kk)), fov: lerp(f.fov, now.fov, k), ox: lerp(f.ox, now.ox || 0, k), oy: lerp(f.oy, now.oy || 0, k) }; }
    if (shot && shot.view === deck && shot.k >= 1) shot = null;
    cam.eye = c.eye; cam.dir = c.dir; cam.fov = c.fov; cam.ox = c.ox || 0; cam.oy = c.oy || 0; const r = state === 'free' && !still ? W.me.m : null; cam.up = r ? V.norm([r[4] * .45, 1, r[6] * .45]) : focus === 'root' && !still ? V.norm([Math.sin((t - focusT) * .33) * .07, 1, Math.sin((t - focusT) * .33) * .05]) : [0, 1, 0]; const floor = waveAt(cam.eye[0], cam.eye[2]) + 1.2; if (cam.eye[1] < floor) cam.eye[1] = floor;
    fade = leaving ? clamp((t - leaving) / .6, 0, 1) : 0;
}
const introView = () => { const k = Math.min(1, t / 9), p = portrait(); const e = p ? [-4 + k * 2, 5.4, 44 - k * 5] : [-10.5 + k * 2.4, 5.2, 35 - k * 4]; return { eye: e, dir: dirOf(p ? .02 : -.04 + k * .02, p ? .1 : .14), fov: p ? 1.02 : .92, ox: 0 }; };
function draw() {
    const s = [], z = []; const h = heading; s.push(0, 0, Math.cos(h), -Math.sin(h)); z.push(3.7, 29, 8, 0); for (const o of [W.frog, W.yusul]) { s.push(o.pos[0], o.pos[2], Math.cos(o.yaw), Math.sin(o.yaw)); z.push(...o.size, 0); }
    const n = pal.night > .5 ? 1 : .25, l = p => M.pt(W.me.m, p).slice(0, 3), fl = 1 + (still ? 0 : Math.sin(t * 9) * .03 + Math.sin(t * 5.3) * .04), lights = [{ p: l([0, 5.3, -1.3]), r: 8, c: [.6 * n * fl, .33 * n, .16 * n] }, { p: l([3, 4.4, 5]), r: 4.4, c: [.62 * n * fl, .33 * n, .15 * n] }, { p: l([-3, 4.4, 5]), r: 4.4, c: [.62 * n, .33 * n * fl, .15 * n] }, { p: V.add(W.mons.angler.pos, [-4, 16, 19]), r: 34, c: [1 * n, .85 * n, .35 * n] }, state === 'intro' ? { p: l([0, 3.2, 18]), r: 9, c: [.7 * n, .4 * n, .2 * n] } : { p: [0, 10, W.HZ - 6], r: 120, c: [.6 * n, .32 * n, .14 * n] }];
    R.draw({ t, cam, pal, go, vortex: W.cast.vortex, ships: s, shipSizes: z, lights, warm: [0, W.HZ - 30, 62, n * .9], shoot: pal.night > .5 ? shoot : 0, fade, fadeC: [.96, .97, 1], dots: 1 });
}
let slow = 0, n = 0;
function loop(ms) {
    const dt = Math.min(.05, (ms - last) / 1000 || .016), raw = ms - last; last = ms; t += dt; step(dt); draw(); placeTags(); speak(); if (n++ % 4 === 0) hover();
    // keep it smooth on slower machines
    if (n > 40 && raw < 400) { slow = lerp(slow, raw, .04); if (n % 50 === 0) { if (slow > 27 && R.scale > .5) { R.scale *= .85; slow = 16; } } } requestAnimationFrame(loop);
}
export async function start() {
    const small = Math.min(screen.width, screen.height) < 700; const f = Promise.race([Promise.all(['700 40px "Gmarket Sans"', '600 20px Pretendard'].map(x => document.fonts.load(x, '팀혁'))), new Promise(r => setTimeout(r, 1500))]);
    R = new Renderer(canvas, { small }); if (small) R.scale = .75; await f; W = buildWorld(R, LIST); R.scale = +qs.get('scale') || R.scale; if (PALETTES[qs.get('sky')]) hourKey = qs.get('sky'); pal = PALETTES[hourKey]; W.shot.hide = true;
    buildTags(); buildSays(); bind(); syncTags(); W.pictures(); fetch('assets/data/insta.json?v=20261229').then(r => r.json()).then(d => { board = d; W.drawBoard(d); }).catch(() => { }); last = performance.now(); cam.eye = introView().eye; step(.016); draw(); root.classList.add('is-ready'); requestAnimationFrame(loop);
    const again = (() => { try { const v = sessionStorage.getItem('th.sea'); sessionStorage.setItem('th.sea', '1'); return v; } catch (e) { return null; } })();
    if (enter.want) enter(); else if (again && !qs.has('intro') || qs.has('skip')) { root.classList.add('is-in'); state = 'free'; mode('free'); addEventListener('pointerdown', () => { sound.unlock(); sound.sea(); }, { once: true }); }
    canvas.addEventListener('webglcontextlost', e => { e.preventDefault(); location.hash = 'list'; });
    if (qs.has('debug')) window.__sea = { R, W, cam, touch, release, enter, nextSky, get state() { return state; }, get focus() { return focus; }, look(y, p) { yaw = y; pitch = p; }, fps: () => 1000 / slow, set zoom(v) { zoom = v; } };
}
