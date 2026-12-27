import { landscape, paintShip, aura, grad, shape, shine, clamp } from './scene.js?v=dusk1';
import { createTrails } from './trails.js?v=dusk1';
import { bookPages, layout } from './records.js?v=quay1';
const { sin, cos, min, max, PI: pi } = Math,
    tau = pi * 2;
const $ = (s) => document.querySelector(s),
    make = (t) => document.createElement(t);
const sea = $('#sea'),
    c = sea.getContext('2d'),
    reduce = matchMedia('(prefers-reduced-motion:reduce)'),
    dialog = $('#entries');
const journal = $('#dates'),
    companion = $('#companion');
const framed = window.top !== window;
document.body.classList.toggle('framed', framed);
if (framed) $('.brand').hidden = true;
let ocean, generation=0;
const view=$('#ocean');
function fallback() {
    ocean=null;
    view.style.visibility='hidden';
    if (w && h) bg=landscape(w,h,d,mode);
    invalidate();
}
async function mountOcean() {
    const present=++generation;
    try {
        const {createOcean}=await import('./ocean.js?v=quay1');
        const next=await createOcean(view,invalidate);
        if (generation!==present || !next) return;
        ocean=next;
        ocean.resize(w,h);
        bg=true;
        invalidate();
    } catch (err) {
        if (generation===present) fallback();
        console.warn('항해일지 기본 풍경으로 전환',err);
    }
}
view.addEventListener('webglcontextlost',e=>{e.preventDefault(); generation++; fallback();});
view.addEventListener('webglcontextrestored',mountOcean);
let data,
    snaps,
    index,
    lamps = [],
    page = 0,
    capacity = 0,
    grid = [],
    play = false,
    sel = -1,
    delay = 0,
    hover = -1;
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
    g.gain.linearRampToValueAtTime(0.09, now + 0.07);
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
        for (let k = 0; k < 2; k++) {
            let r = 3 + u * (85 - 22 * k);
            c.globalAlpha = (1 - u) ** 2 * 0.52;
            c.beginPath();
            c.ellipse(p.x, p.y, r, r * 0.28, 0, 0, tau);
            c.strokeStyle = '#fff2c9';
            c.stroke();
        }
    }
    c.globalAlpha = 1;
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
    b.onpointerenter = (e) => {
        if (e.pointerType === 'mouse') {
            hover = i;
            invalidate();
        }
    };
    b.onpointerleave = () => {
        hover = -1;
        invalidate();
    };
    b.onclick = () => {
        playing(false);
        if (sel === i) {
            choose(-1);
            return;
        }
        choose(i);
        wave(lamps[i].x, lamps[i].y + 8);
    };
    return { id, b, x: 0, y: 0, born: -3, day: snaps.findIndex((a) => a.apps.includes(id)) };
}
function choose(i) {
    sel = i;
    invalidate();
    $('#chosen').hidden = i === -1;
    $('#overview').hidden = i !== -1;
    lamps.forEach((a, j) => a.b.setAttribute('aria-pressed', j === i));
    if (i < 0) return;
    const id = lamps[i].id,
        app = data.products[id];
    icon($('#chosen img'), id);
    $('#chosen h1').textContent = app.name + (snaps[index].soon.includes(id) ? ' · 출시 예정' : '');
    $('#chosen small').textContent = ['첫 등록 ' + stamp(snaps[lamps[i].day].date), ...app.developers].join(
        ' · ',
    );
}
$('#chosen button').onclick = () => {
    const old = sel;
    choose(-1);
    lamps[old]?.b.focus({ preventScroll: true });
};
function position() {
    hover = -1;
    capacity = grid.length;
    const count = Math.ceil(snaps[index].apps.length / capacity);
    if (sel >= 0) page = Math.floor(snaps[index].apps.indexOf(lamps[sel].id) / capacity);
    page = clamp(page, 0, Math.max(0, count - 1));
    $('#moreLights').hidden = mode !== 0 || count <= 1;
    $('#moreLights').textContent = page + 1 + ' / ' + count + ' ›';
    $('#moreLights').setAttribute('aria-label', '다음 불빛 보기, ' + count + '쪽 중 ' + (page + 1) + '쪽');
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
        left: w * 0.137 + 'px',
        top: h * 0.711 + 'px',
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
        sub.textContent = ' · 출시 예정 ' + a.soon.length + '개 포함';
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
        'linear-gradient(90deg,#ffdd9dc9 ' + (100 * index) / max(1, snaps.length - 1) + '%,#686e88 0)';
}
function playing(on) {
    play = on;
    delay = 0;
    invalidate();
    const label = on ? '멈춤' : index === snaps.length - 1 ? '처음부터' : '재생';
    $('#play').title = label;
    $('#play').setAttribute('aria-label', label);
    $('#play').innerHTML =
        btnIcon(on ? '<path d="M5 4h5v16H5zm9 0h5v16h-5z"/>' : '<path d="M5 3l16 9-16 9z"/>') +
        '<span class="sr">' +
        label +
        '</span>';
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
    if (p.b.hidden) return;
    const selected = sel === i;
    const grow = reduce.matches ? 1 : clamp((t - p.born) * 2.7);
    if (!grow) return;
    const x = p.x + sin(ts * 0.48 + i * 5.38) * 1.25;
    const y = p.y + sin(ts * 1.12 + i * 3) * 1.25 + (1 - grow) * 7;
    const shade = p.soon ? '#8ed3ff' : '#ffad58';
    const flame = p.soon ? '#cdf6ff' : '#ffecb5';
    const flicker = 0.55 + 0.45 * sin(ts * (1.1 + p.day * 0.109) + i);
    const focus = selected || hover === i;
    c.save();
    c.globalAlpha = grow * (sel >= 0 && !focus ? 0.65 : 1);
    c.translate(x, y);
    const scale = (p.s / 18) * (selected ? 1.36 : focus ? 1.14 : 1);
    c.scale(scale, scale);
    const opacity = c.globalAlpha;
    c.save();
    c.translate(0, 13);
    c.scale(0.7, 1.7);
    c.globalAlpha *= 0.46 + 0.18 * flicker;
    aura(c, 0, 3, 25, shade);
    c.restore();
    // Broken, tapered streaks of reflected light.
    c.fillStyle = flame;
    for (let j = 0; j < 9; j++) {
        const u = j / 9,
            k = ts * 1.28 + i + j * 3;
        const len = (1 - u) * 12 + sin(k) * 3 + 4;
        c.globalAlpha = opacity * (1 - u) * (0.67 + 0.16 * cos(k));
        c.fillRect(-len * 0.5 + sin(k * 0.8) * 3.5, 8 + u * 26, len, 1.35);
    }
    c.globalAlpha = opacity;
    // An oval, lacquered paper lantern and the narrow wooden float.
    if(ocean){
        c.globalAlpha *= focus ? .6 : .26;
        aura(c,0,-3,focus?45:27,shade);
        if(focus){
            c.globalAlpha=opacity;
            shine(c,0,-26+sin(ts*2)*1.75,5,'#fffbd7');
        }
        c.restore();
        return;
    }
    c.rotate(sin(ts * 0.95 + i) * 0.07);
    c.globalAlpha *= 0.58 + flicker * 0.22;
    aura(c, 0, -3, focus ? 42 : 31, shade);
    c.globalAlpha = opacity;
    shape(c, '#3e223a', [
        [-10, 3],
        [10, 3],
        [7, 6],
        [-7, 6],
    ]);
    c.fillStyle = flame;
    c.fillRect(-10, 3, 20, 1);
    c.beginPath();
    c.roundRect(-6.6, -11, 13.2, 14.5, 5.5);
    c.fillStyle = p.soon ? '#486287' : grad(c, -11, 4, '#ff8251', '#ffce71', '#ffecaa');
    c.fill();
    c.strokeStyle = p.soon ? '#aae3ff' : '#ffae54';
    c.lineWidth = 0.87;
    c.stroke();
    c.fillStyle = '#712d3899';
    c.fillRect(-4.6, -12, 9.2, 1.9);
    c.globalCompositeOperation = 'lighter';
    aura(c, 0, -2.5, p.soon ? 6 : 9, p.soon ? '#64caff' : '#ffbd79');
    c.globalCompositeOperation = 'source-over';
    if (focus) {
        const dy = sin(ts * 2) * 1.75;
        shine(c, 0, -26 + dy, 5.2, '#fffbd7');
        aura(c, 0, -26 + dy, 11, '#ffdc89');
    }
    c.restore();
}

function shipSize() {
    return min(w * (w < 640 ? 0.175 : 0.135), h * 0.176);
}
function lights(ts) {
    if(!ocean) paintShip(c, w * 0.137, h * 0.702, shipSize(), ts);
    lamps.forEach((l, i) => floatingLamp(l, i, ts));
}
let leaves, leaf = 0;
function showRows(next = 0) {
    leaves ??= bookPages(data);
    if (!leaves[next]) return;
    const box = $('#rows');
    const sheet = $('.sheet');
    if (dialog.open && !reduce.matches && sheet.animate && next !== leaf) {
        sheet.getAnimations().forEach(animation => animation.cancel());
        const poses = [
            { transform: 'rotateY(0)', opacity: 0 },
            { transform: 'rotateY(-23deg)', opacity: 1, offset: .17 },
            { transform: 'rotateY(-126deg)', opacity: 1, offset: .68 },
            { transform: 'rotateY(-178deg)', opacity: 0 },
        ];
        sheet.animate(poses, { duration: 470, direction: next > leaf ? 'normal' : 'reverse', easing: 'ease-in-out' });
    }
    leaf = next;
    const rows = leaves[leaf];
    box.replaceChildren();
    $('#leafPrev').disabled = leaf === 0;
    $('#leafNext').disabled = leaf === leaves.length - 1;
    $('#leafCount').textContent = (leaf + 1) + '  /  ' + leaves.length;
    const years = [...new Set(rows.map(item => item.date.slice(0, 4)))];
    $('#period').textContent = years.join(' – ');
    for (const item of rows) {
        const jump = item.step !== undefined;
        const row = make(jump ? 'button' : 'article');
        const details = make('span'), label = make('strong'), when = make('time'), small = make('small');
        const entry = item.entry || data.products[item.id];
        const img = new Image();
        img.alt = '';
        icon(img, item.id);
        when.dateTime = item.date;
        when.textContent = stamp(item.date) + '　' + item.kind;
        label.textContent = (item.before && item.before !== entry.name ? item.before + ' → ' : '') + entry.name;
        small.textContent = entry.developers.join(' · ');
        details.append(when, label);
        if (small.textContent) details.append(small);
        row.append(img, details);
        if (jump)
            row.onclick = () => {
                dialog.close();
                setDate(item.step, item.id);
                playing(false);
                lamps[sel]?.b.focus({ preventScroll: true });
            };
        box.append(row);
    }
    box.scrollTop = 0;
}
$('#leafPrev').onclick = () => showRows(leaf - 1);
$('#leafNext').onclick = () => showRows(leaf + 1);
dialog.addEventListener('keydown', e => {
    if (e.altKey || e.ctrlKey || e.metaKey || e.isComposing) return;
    if (e.key !== 'ArrowLeft' && e.key !== 'ArrowRight') return;
    e.preventDefault();
    showRows(leaf + (e.key === 'ArrowLeft' ? -1 : 1));
    if (!dialog.contains(document.activeElement)) $('#done').focus({ preventScroll: true });
});
let swipe;
dialog.addEventListener('touchstart', e => {
    swipe = e.touches.length === 1 ? e.touches[0] : null;
}, { passive: true });
dialog.addEventListener('touchcancel', () => swipe = null);
dialog.addEventListener('touchend', e => {
    if (!swipe) return;
    const dx = e.changedTouches[0].clientX - swipe.clientX;
    const dy = e.changedTouches[0].clientY - swipe.clientY;
    swipe = null;
    if (Math.abs(dx) > 48 && Math.abs(dx) > Math.abs(dy) * 1.6) showRows(leaf + (dx < 0 ? 1 : -1));
}, { passive: true });
function fit() {
    w = document.documentElement.clientWidth;
    h = document.body.clientHeight;
    if (!w || !h) return;
    d = min(2, devicePixelRatio || 1, Math.sqrt(2800000 / (w * h)));
    sea.width = Math.round(w * d);
    sea.height = Math.round(h * d);
    c.setTransform(d, 0, 0, d, 0, 0);
    if(ocean)ocean.resize(w,h);
    bg = ocean ? true : landscape(w, h, d, mode);
    grid = layout(w, h, max(1, ...snaps.map((s) => s.apps.length)));
    position();
    invalidate();
}
function switchMode(i) {
    if (play) playing(false);
    choose(-1);
    swells = [];
    mode = i;
    for (let id of ['lights', 'counter', 'timeBar', 'companion', 'pair', 'info']) $('#' + id).hidden = i !== 0;
    for (let id of ['echo', 'trace', 'return']) $('#' + id).hidden = i === 0;
    $('.brand').hidden = framed || i !== 0;
    if (i === 2) trails.enter();
    else trails.leave();
    sea.style.cursor = i === 2 ? 'crosshair' : 'default';
    tick = 0;
    fit();
    if (i === 2) $('#return').focus({ preventScroll: true });
    else $('#pair').focus({ preventScroll: true });
    water();
}
companion.onclick = $('#pair').onclick = () => switchMode(2);
$('#return').onclick = () => switchMode(0);
$('#info').onclick = () => {
    playing(false);
    showRows();
    dialog.showModal();
    dialog.scrollTop = 0;
    $('#rows').scrollTop = 0;
    pause();
};
$('#done').onclick = () => dialog.close();
$('#visit').onclick = () => {
    dialog.close();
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
            }
        }
    }
    if (redraw || !reduce.matches || trails.animating) {
        redraw = false;
        const ts = reduce.matches ? 0 : t;
        if(ocean){
            try {
                ocean.draw({w,h,t:ts,still:reduce.matches,mode,lamps,sel,hover,
                    progress:index/max(1,snaps.length-1),shipSize:shipSize()});
                c.clearRect(0,0,w,h);
                view.style.visibility='visible';
            } catch(err) {
                console.warn('기본 풍경으로 전환',err);
                fallback();
            }
        }
        if(!ocean)bg(c, ts);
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
    sea.addEventListener('click', () => {
        if (!mode && sel >= 0) choose(-1);
    });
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
    if (new URLSearchParams(location.search).get('view') === 'pair') switchMode(2);
    else fit();
    setDate(index);
    playing(false);
    bind();
    mountOcean();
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
