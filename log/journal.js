import { landscape, paintShip, aura, dot, grad, shape, shine, clamp, lerp } from './scene.js';
import { createTrails } from './trails.js';
import { events, layout } from './records.js';
const { sin, cos, min, max, abs, PI: pi } = Math,
    tau = pi * 2;
const $ = (s) => document.querySelector(s),
    make = (t) => document.createElement(t);
const sea = $('#sea'),
    c = sea.getContext('2d', { alpha: false }),
    reduce = matchMedia('(prefers-reduced-motion:reduce)'),
    dialog = $('#entries');
const journal = $('#dates'),
    companion = $('#companion');
const framed = window.top !== window;
document.body.classList.toggle('framed', framed);
if (framed) $('.brand').hidden = true;
let data,
    snaps,
    index,
    lamps = [],
    page = 0,
    capacity = 0,
    play = false,
    sel = -1,
    delay = 0,
    discovered = false;
let mode = 0,
    w,
    h,
    d,
    bg,
    t = 0,
    redraw = true,
    tick = 0,
    swells = [],
    req = 0;
const icons = new Map();
const trails = createTrails({ sea, redraw: invalidate, water, reduce });
const stamp = (s) => s.replaceAll('-', '. ');
const btnIcon = (path) => '<svg aria-hidden="true" viewBox="0 0 24 24">' + path + '</svg>';
let sound = null,
    noises = null,
    muted = true,
    lastSound = -1;
function soundUI() {
    $('#sound').innerHTML = btnIcon(
        '<path d="M3 9h4l5-4v14l-5-4H3z"/>' +
            (muted ? '<path d="m16 10 5 5m0-5-5 5"/>' : '<path d="M16 8q4 4 0 8m3-11q6 7 0 14"/>'),
    );
    $('#sound').setAttribute('aria-pressed', !muted);
    $('#sound').setAttribute('aria-label', '물소리 ' + (muted ? '켜기' : '끄기'));
}
function water(long = false) {
    if (muted || !sound || sound.state === 'closed' || sound.currentTime - lastSound < 0.16) return;
    let now = (lastSound = sound.currentTime);
    const g = sound.createGain(),
        lp = sound.createBiquadFilter(),
        s = sound.createBufferSource();
    s.buffer = noises;
    s.loop = true;
    lp.type = 'lowpass';
    lp.Q.value = 2.6;
    let span = long ? 0.97 : 0.4;
    lp.frequency.setValueAtTime(long ? 950 : 1240, now);
    lp.frequency.exponentialRampToValueAtTime(190, now + span);
    g.gain.setValueAtTime(0.0001, now);
    g.gain.linearRampToValueAtTime(0.16, now + 0.045);
    g.gain.exponentialRampToValueAtTime(0.0001, now + span);
    s.connect(lp).connect(g).connect(sound.destination);
    s.start(now);
    s.stop(now + span);
}
soundUI();
$('#sound').onclick = async () => {
    try {
        if (!sound) {
            sound = new (window.AudioContext || window.webkitAudioContext)();
            noises = sound.createBuffer(1, sound.sampleRate, sound.sampleRate);
            const a = noises.getChannelData(0);
            for (let i = 0; i < a.length; i++) a[i] = Math.random() * 2 - 1;
        }
        muted = !muted;
        if (!muted) {
            await sound.resume();
            water(true);
        } else await sound.suspend();
        soundUI();
    } catch {
        $('#sound').hidden = true;
    }
};
function wave(x, y) {
    if (!reduce.matches) swells.push({ x, y, time: t });
    water();
}
function ripples() {
    swells = swells.filter((p) => t - p.time < 2.4).slice(-8);
    for (let p of swells) {
        let u = (t - p.time) / 2.4;
        c.lineWidth = 1;
        for (let k = 0; k < 3; k++) {
            let r = 3 + u * (108 - 18 * k);
            c.globalAlpha = (1 - u) ** 2 * 0.88;
            c.beginPath();
            c.ellipse(p.x, p.y, r, r * 0.28, 0, 0, tau);
            c.strokeStyle = '#fff2c9';
            c.stroke();
        }
    }
    c.globalAlpha = 1;
}

// Let the user open the two-boat scene at any time. The other hull
// materializes after a discovery, without taking control of the camera.
function discover() {
    if (discovered) return;
    discovered = true;
    companion.classList.add('found');
    invalidate();
}
function icon(img, id) {
    const path = icons.get(id);
    img.hidden = !path;
    if (path) {
        img.onerror = () => (img.hidden = true);
        img.src = path;
    }
}
function addLamp(id, i) {
    const b = make('button');
    b.className = 'lamp';
    b.title = data.products[id].name;
    b.setAttribute('aria-label', b.title);
    b.hidden = true;
    $('#lights').append(b);
    b.onclick = () => {
        playing(false);
        if (sel === i) {
            choose(-1);
            return;
        }
        choose(i);
        wave(lamps[i].x, lamps[i].y + 8);
    };
    return { id, b, x: 0, y: 0, born: -3, lit: -8, day: snaps.findIndex((a) => a.apps.includes(id)) };
}
function choose(i) {
    sel = i;
    invalidate();
    $('#chosen').hidden = i === -1;
    $('#tip').hidden = i !== -1;
    lamps.forEach((a, j) => a.b.setAttribute('aria-pressed', j === i));
    if (i < 0) return;
    discover();
    const id = lamps[i].id,
        app = data.products[id];
    if (!reduce.matches)
        lamps.forEach((l, j) => {
            l.lit = l.day === lamps[i].day ? t + abs(i - j) * 0.16 : -8;
        });
    icon($('#chosen img'), id);
    $('#chosen p').textContent = app.name + (snaps[index].soon.includes(id) ? ' · 출시 예정' : '');
    $('#chosen small').textContent =
        '첫 등록 ' + stamp(snaps[lamps[i].day].date) + '　' + app.developers.join(' · ');
}
$('#chosen button').onclick = () => {
    const old = sel;
    choose(-1);
    lamps[old]?.b.focus({ preventScroll: true });
};
function position() {
    const grid = layout(w, h, Math.max(1, ...snaps.map((s) => s.apps.length)));
    capacity = grid.length;
    const count = Math.ceil(snaps[index].apps.length / capacity);
    if (sel >= 0) page = Math.floor(snaps[index].apps.indexOf(lamps[sel].id) / capacity);
    page = clamp(page, 0, Math.max(0, count - 1));
    $('#moreLights').hidden = count <= 1;
    $('#moreLights').textContent = '불빛 ' + (page + 1) + ' / ' + count + ' ›';
    for (let [j, p] of lamps.entries()) {
        const slot = snaps[index].apps.indexOf(p.id) - page * capacity;
        const place = grid[slot];
        if (!place) {
            p.b.hidden = true;
            continue;
        }
        if (p.b.hidden) p.born = t + min(0.45, (j % 6) * 0.073);
        p.b.hidden = false;
        p.soon = snaps[index].soon.includes(p.id);
        p.b.setAttribute('aria-label', p.b.title + (p.soon ? ' 출시 예정' : ''));
        const { x, y, s, size } = place;
        Object.assign(p, { x, y, s });
        Object.assign(p.b.style, {
            left: x + 'px',
            top: y + 'px',
            width: size + 'px',
            height: size + 'px',
            minWidth: size + 'px',
            minHeight: size + 'px',
        });
    }
    const sw = shipSize();
    Object.assign(companion.style, {
        left: w * 0.14 + 'px',
        top: h * 0.726 + 'px',
        width: sw + 'px',
        height: sw * 1.12 + 'px',
    });
}
$('#moreLights').onclick = () => {
    playing(false);
    choose(-1);
    page = (page + 1) % Math.ceil(snaps[index].apps.length / capacity);
    position();
};
function setDate(v, target) {
    const prev = snaps[index];
    index = clamp(v, 0, snaps.length - 1);
    const a = snaps[index],
        n = a.apps.length;
    journal.value = index;
    $('#date').textContent = stamp(a.date);
    const total = $('#total');
    total.textContent = '작품 ' + n + '개';
    if (a.soon.length) {
        const sub = make('span');
        sub.textContent = '출시 예정 ' + a.soon.length + '개 포함';
        total.append(sub);
    }
    journal.setAttribute('aria-valuetext', stamp(a.date) + ' 작품 ' + n + '개');
    $('#prev').disabled = !index;
    $('#next').disabled = index === snaps.length - 1;
    const featured = target || a.apps.find((id) => !prev.apps.includes(id));
    page = featured ? Math.floor(a.apps.indexOf(featured) / capacity) : 0;
    choose(-1);
    position();
    if (target) choose(lamps.findIndex((p) => p.id === target));
    [...$('#rail').children].forEach((b, j) => b.classList.toggle('past', j <= index));
    $('#rail').style.background =
        'linear-gradient(90deg,#ffdd9d ' + (100 * index) / max(1, snaps.length - 1) + '%,#686e88 0)';
}
function playing(on) {
    play = on;
    delay = 0;
    invalidate();
    $('#play').innerHTML =
        btnIcon(on ? '<path d="M5 4h5v16H5zm9 0h5v16h-5z"/>' : '<path d="M5 3l16 9-16 9z"/>') +
        (on ? '멈춤' : index === snaps.length - 1 ? '처음부터' : '재생');
}
$('#play').onclick = () => {
    if (!play && index === snaps.length - 1) setDate(0);
    playing(!play);
    water(true);
};
function seek(i) {
    setDate(i);
    playing(false);
    water();
}
journal.oninput = () => seek(+journal.value);
$('#prev').onclick = () => seek(index - 1);
$('#next').onclick = () => seek(index + 1);
function floatingLamp(p, i, ts) {
    const grow = reduce.matches ? 1 : clamp((t - p.born) * 2.2);
    if (!grow || p.b.hidden) return;
    let x = p.x,
        y = p.y + (reduce.matches ? 0 : sin(ts * 1.4 + i * 4) * 1.7) + (1 - grow) * 13;
    let s = p.s,
        shade = p.soon ? '#85ddff' : '#ff993b';
    c.save();
    c.globalAlpha = grow;
    c.translate(x, y);
    c.scale(s / 18, s / 18);
    let flicker = 0.55 + 0.45 * sin(ts * (1.1 + p.day * 0.109) + i);
    let dt = ts - p.lit;
    if (dt >= 0 && dt < 1.5) {
        c.save();
        c.globalAlpha *= sin((dt / 1.5) * pi) ** 0.6;
        aura(c, 0, -2, 42, p.soon ? '#65e7ff' : '#ffa74f');
        c.strokeStyle = '#fff8c2';
        c.lineWidth = 0.8;
        c.beginPath();
        c.ellipse(0, 10, 9 + dt * 34, 3 + dt * 9, 0, 0, tau);
        c.stroke();
        c.restore();
    }
    c.save();
    c.globalAlpha *= 0.75 + 0.23 * flicker;
    c.scale(0.8, 1.65);
    if (!p.soon) aura(c, 0, 13, 24, shade);
    c.restore();
    for (let j = 0; j < 10; j++) {
        let u = j / 10,
            k = ts * 1.6 + i + j * 3,
            len = (1 - u) * 12 + sin(k) * 4 + 4;
        c.globalAlpha = (1 - u) * 0.77 * grow;
        c.fillStyle = p.soon ? '#98dcff' : '#ffdb88';
        c.fillRect(-len * 0.5 + 3 * sin(k * 0.8), 10 + u * 29, len, 1.2);
    }
    c.globalAlpha = grow;
    shape(c, '#502b41', [
        [-11, 6],
        [11, 6],
        [7, 10],
        [-8, 10],
    ]);
    c.fillStyle = p.soon ? '#c9edff' : '#ffd196';
    c.fillRect(-11, 5, 22, 1.7);
    c.rotate(sin(ts * 0.95 + i) * 0.055);
    c.beginPath();
    c.roundRect(-6, -10, 12, 15, 2);
    c.fillStyle = p.soon ? '#1a245376' : grad(c, -10, 6, '#ff994e', '#ffe184', '#fff2bc');
    c.fill();
    c.strokeStyle = p.soon ? '#bce6ff' : '#ffb35b';
    c.lineWidth = 0.9;
    c.stroke();
    if (!p.soon) {
        c.globalCompositeOperation = 'lighter';
        aura(c, 0, -1, 28 + flicker * 8, '#e45412');
        aura(c, 0, 0, 10, '#ffd37b');
        c.globalCompositeOperation = 'source-over';
        c.fillStyle = '#b958264d';
        for (let j = -7; j < 5; j += 3) c.fillRect(-6, j, 12, 0.65);
        c.fillStyle = '#873d3c';
        c.fillRect(-5, -11, 10, 2);
    }
    if (sel === i || grow < 1) {
        shine(c, 0, -20, 6, '#fffbd7');
        aura(c, 0, -20, 12, '#ffe479');
    }
    c.restore();
}

function shipSize() {
    return min(w * (w < 640 ? 0.198 : 0.159), h * 0.214);
}
function lights(ts) {
    let sw = shipSize(),
        sy = h * 0.708;
    if (discovered) paintShip(c, w * 0.077, sy - sw * 0.575, sw * 0.56, ts, true);
    paintShip(c, w * 0.14, sy, sw, ts);
    let old;
    for (let [i, l] of lamps.entries()) {
        if (l.b.hidden) continue;
        if (old && Math.abs(l.x - old.x) < w * 0.31) {
            c.save();
            c.strokeStyle = '#ffe5ab63';
            c.setLineDash([1, 5]);
            c.lineWidth = 1.1;
            c.beginPath();
            c.moveTo(old.x, old.y + 4);
            c.quadraticCurveTo((l.x + old.x) * 0.5, (l.y + old.y) * 0.5 + 10, l.x, l.y + 4);
            c.stroke();
            c.restore();
        }
        old = l;
    }
    lamps.forEach((l, i) => floatingLamp(l, i, ts));
}
function showRows() {
    const box = $('#rows');
    if (box.childElementCount) return;
    let day;
    for (const item of events(data)) {
        if (item.date !== day) {
            day = item.date;
            const title = make('h3');
            title.textContent = stamp(day);
            box.append(title);
        }
        const jump = item.step !== undefined;
        const row = make(jump ? 'button' : 'article'),
            label = make('strong'),
            group = make('span'),
            small = make('small');
        const entry = item.entry || data.products[item.id];
        const img = new Image();
        img.alt = '';
        img.loading = 'lazy';
        icon(img, item.id);
        label.textContent = item.kind;
        group.textContent = (item.before && item.before !== entry.name ? item.before + ' → ' : '') + entry.name;
        small.textContent = entry.developers.join(' · ');
        if (small.textContent) group.append(small);
        row.append(label, img, group);
        if (jump)
            row.onclick = () => {
                dialog.close();
                setDate(item.step, item.id);
                playing(false);
                lamps[sel]?.b.focus({ preventScroll: true });
            };
        box.append(row);
    }
}
function fit() {
    w = document.documentElement.clientWidth;
    h = document.body.clientHeight;
    if (!w || !h) return;
    d = min(2, devicePixelRatio || 1, Math.sqrt(2800000 / (w * h)));
    sea.width = Math.round(w * d);
    sea.height = Math.round(h * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    bg = landscape(w, h, d, mode);
    position();
    invalidate();
}
function switchMode(i) {
    if (play) playing(false);
    choose(-1);
    swells = [];
    mode = i;
    for (let id of ['lights', 'counter', 'timeBar', 'companion', 'info']) $('#' + id).hidden = i !== 0;
    for (let id of ['echo', 'trace', 'return']) $('#' + id).hidden = i === 0;
    $('.brand').hidden = framed || i !== 0;
    if (i === 2) trails.enter();
    else trails.leave();
    sea.style.cursor = i === 2 ? 'crosshair' : 'default';
    tick = 0;
    fit();
    if (i === 2) $('#return').focus({ preventScroll: true });
    else companion.focus({ preventScroll: true });
    water();
}
companion.onclick = () => {
    discover();
    switchMode(2);
};
$('#return').onclick = () => switchMode(0);
$('#info').onclick = () => {
    playing(false);
    showRows();
    dialog.showModal();
    dialog.scrollTop = 0;
    pause();
};
$('#done').onclick = () => dialog.close();
$('#visit').onclick = () => {
    dialog.close();
    discover();
    switchMode(2);
};
dialog.onclose = () => {
    tick = 0;
    invalidate();
};
function pause() {
    cancelAnimationFrame(req);
    tick = req = 0;
}
function invalidate() {
    redraw = true;
    if (!req && bg && !document.hidden && !dialog.open) req = requestAnimationFrame(frame);
}
function frame(ms) {
    req = 0;
    if (document.hidden || dialog.open || !bg) return;
    const dt = tick ? min(0.1, (ms - tick) / 1000) : 0;
    if (tick && ms - tick < 31 && !redraw) {
        req = requestAnimationFrame(frame);
        return;
    }
    tick = ms;
    t += dt;
    if (play) {
        delay += dt;
        if (delay > 1.75) {
            setDate(index + 1);
            delay = 0;
            water();
            if (index === snaps.length - 1) {
                playing(false);
                discover();
            }
        }
    }
    if (redraw || !reduce.matches || trails.animating) {
        redraw = false;
        const ts = reduce.matches ? 0 : t;
        bg(c, ts);
        if (mode === 0) lights(ts);
        else trails.draw(c, w, h, ts, dt);
        ripples();
    }
    if (!req && (!reduce.matches || trails.animating || play || redraw)) req = requestAnimationFrame(frame);
}
function bind() {
    let wait = 0;
    addEventListener('resize', () => {
        cancelAnimationFrame(wait);
        wait = requestAnimationFrame(fit);
    });
    document.addEventListener('visibilitychange', () => {
        if (document.hidden) pause();
        else invalidate();
    });
    addEventListener('pagehide', pause);
    addEventListener('pageshow', () => {
        if (!bg) fit();
        else invalidate();
    });
    reduce.addEventListener?.('change', invalidate);
    sea.addEventListener('pointerdown', (event) => {
        if (!mode && event.clientY > h * 0.47) wave(event.clientX, event.clientY);
    });
    document.addEventListener('keydown', (e) => {
        if (
            dialog.open ||
            e.isComposing ||
            (e.repeat && e.key === 'Escape') ||
            e.altKey ||
            e.ctrlKey ||
            e.metaKey
        )
            return;
        if (e.key === 'Escape') {
            if (mode === 2) switchMode(0);
            else if (sel >= 0) choose(-1);
            else return;
            e.preventDefault();
            e.stopPropagation();
        } else if (!mode && e.target !== journal && ['ArrowLeft', 'ArrowRight'].includes(e.key)) {
            e.preventDefault();
            seek(index + (e.key === 'ArrowLeft' ? -1 : 1));
        }
    });
}
async function openJournal() {
    const r = await fetch('../assets/data/voyage-log.json', { cache: 'no-cache' });
    if (!r.ok) throw Error('journal unavailable');
    data = await r.json();
    if (data.version !== 1 || !data.snapshots?.length || !c) throw Error('incompatible log');
    for (const a of window.TEAMHYEOK_APPS || []) if (a.icon) icons.set(a.slug, '../' + a.icon);
    snaps = data.snapshots;
    const ids = [...new Set(snaps.flatMap((s) => s.apps))];
    lamps = ids.map(addLamp);
    index = snaps.length - 1;
    journal.max = index;
    snaps.forEach(() => $('#rail').append(make('i')));
    $('main').hidden = false;
    fit();
    setDate(index);
    playing(false);
    bind();
    $('#load').hidden = true;
}
openJournal().catch(() => {
    pause();
    $('main').hidden = true;
    const load = $('#load'),
        retry = make('button');
    load.textContent = '항해일지를 불러오지 못했어요.';
    retry.className = 'pill';
    retry.textContent = '다시 시도';
    retry.onclick = () => location.reload();
    load.append(retry);
    load.hidden = false;
});
