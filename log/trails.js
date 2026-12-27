// Two temporary routes. Only the water-relative coordinates survive a resize.
import { paintShip, shine, aura, dot } from './scene.js?v=dusk1';

const clamp = (n, low, high) => Math.max(low, Math.min(n, high));
const distance = (a, b) => Math.hypot(a[0] - b[0], a[1] - b[1]);
const bearing = (a, b) => Math.atan2(b[1] - a[1], b[0] - a[0]);
const samples = 180;
const duration = 7;

function waterline(w, h) {
    const size = Math.min(w * .152, h * .125, 155);
    const x = size * .56 + 6;
    // Keep the waterline above the hint and controls, including home indicators.
    const bottom = Math.min(.799 * h, h - (h <= 400 ? 76 : h <= 580 ? 104 : 130));
    const y = Math.min(bottom - size * 1.45, Math.max(.464 * h, size + (h <= 540 ? 116 : 211)));
    return { x, y, width: w - 2 * x, height: bottom - y, size };
}

// Screen distance, not pointer event frequency, determines the pace.
function resample(route, area) {
    const points = route.map(([x, y]) => [area.x + area.width * x, area.y + area.height * y]);
    const lengths = [0];
    for (let j = 1; j < points.length; j++) {
        lengths.push(lengths[j - 1] + distance(points[j - 1], points[j]));
    }
    let j = 1;
    return Array.from({ length: samples + 1 }, (_, k) => {
        const d = lengths.at(-1) * k / samples;
        while (j < lengths.length - 1 && lengths[j] < d) j++;
        const u = (d - lengths[j - 1]) / (lengths[j] - lengths[j - 1] || 1);
        return points[j].map((v, i) => points[j - 1][i] * (1 - u) + v * u);
    });
}

// Pass around each other in a short arc. With identical routes the first
// ship stays on the far side. Shift both together at the edges of the water.
export function projectRoutes(first, second, w, h) {
    const area = waterline(w, h);
    const a = resample(first, area);
    const b = second && resample(second, area);
    if (!b) return { a, b, size: area.size };
    const gap = area.size * 1.25;
    const near = i => i <= samples && distance(a[i], b[i]) < gap;
    for (let i = 0; i <= samples; i++) {
        if (!near(i)) continue;
        const start = i - 1;
        let end = i + 1;
        while (near(end)) end++;
        const enter = start < 0 ? Math.PI / 2 : bearing(a[start], b[start]);
        const exit = end > samples ? enter : bearing(a[end], b[end]);
        const turn = Math.atan2(Math.sin(exit - enter), Math.cos(exit - enter));
        while (i < end) {
            const angle = enter + turn * (i - start) / (end - start);
            const dx = gap * .5 * Math.cos(angle), dy = gap * .5 * Math.sin(angle);
            const x = clamp((a[i][0] + b[i][0]) / 2, area.x + Math.abs(dx), area.x + area.width - Math.abs(dx));
            const y = clamp((a[i][1] + b[i][1]) / 2, area.y + Math.abs(dy), area.y + area.height - Math.abs(dy));
            a[i] = [x - dx, y - dy];
            b[i] = [x + dx, y + dy];
            i++;
        }
    }
    return { a, b, size: area.size };
}

const sample = Array.from({ length: 91 }, (_, k) => [
    .07 + .86 * k / 90, .38 + Math.sin(k / 17) * .23 + Math.cos(k / 8) * .06
]);
const alongside = route => route.map(([x, y]) => [x, y + .38 * (1 - y)]);

function stroke(c, points, index, color, width) {
    c.beginPath();
    c.moveTo(...points[0]);
    for (let i = 1; i <= index; i++) c.lineTo(...points[i]);
    c.strokeStyle = color;
    c.lineWidth = width;
    c.stroke();
}

function boat(c, track, index, size, ts, ghost) {
    const [x, y] = track[index];
    c.save();
    c.translate(x, y);
    if (track[Math.max(0, index - 4)][0] > track[Math.min(samples, index + 4)][0]) c.scale(-1, 1);
    paintShip(c, 0, 0, size * (ghost ? .84 : 1), ts, ghost);
    c.restore();
}

function glow(c, a, b, strength, ts, size) {
    c.save();
    c.globalCompositeOperation = 'lighter';
    c.globalAlpha = Math.min(1, strength * 4);
    c.translate((a[0] + b[0]) / 2, (a[1] + b[1]) / 2 + 3);
    const scale = clamp(size / 76, .65, 1.45);
    c.scale(1.7 * scale, .8 * scale);
    aura(c, 0, 0, 66, '#1faabc');
    for (let k = 0; k < 64; k++) {
        const angle = ts * .45 + k * 3.63, d = Math.sin(3 * k + ts * .47) * 38;
        shine(c, d * Math.cos(angle), d * Math.sin(angle) * .62, 2.7 + 1.6 * Math.sin(k + ts * 2), '#aef8ef');
    }
    c.restore();
}

export function createTrails({ sea, redraw, water, reduce }) {
    const find = selector => sea.ownerDocument.querySelector(selector);
    const heading = find('#echo b'), instruction = find('#echo p'), guide = find('#guide');
    const erase = find('#erase'), sail = find('#sail');
    let active = false, phase = 'sample', pointer = null, meeting = false;
    let first = sample, second = alongside(sample), progress = .46, tracks;

    function update(repaint = true) {
        if (!active) return;
        const drawing = !!pointer;
        const waiting = phase === 'waiting';
        const demo = phase === 'sample';
        heading.textContent = waiting ? '두 번째 길' : drawing ? '첫 번째 길' : '나란히';
        instruction.textContent = waiting ? '첫 번째 길을 따라 한 번 더 그려 보세요'
            : drawing ? '손을 떼면 첫 번째 길이 남아요'
            : demo ? '바다에 길을 그려 보세요' : '두 배가 가까워지면 물결이 빛나요';
        guide.textContent = waiting ? '직접 그리거나 함께 항해를 누르세요'
            : demo && !drawing ? '예시 항로 · 그린 길은 이 창에만 남아요'
            : drawing ? '손을 떼면 그리기 완료' : '새 길을 그리면 처음부터 시작해요';
        erase.disabled = drawing || demo;
        sail.disabled = drawing;
        sail.textContent = phase === 'playing' ? '잠시 멈춤' : phase === 'paused' ? '이어서'
            : phase === 'ended' ? '다시 항해' : '함께 항해';
        if (repaint) redraw();
    }
    function toggle() {
        if (!active || pointer) return;
        if (phase === 'playing') phase = 'paused';
        else {
            if (phase !== 'paused') {
                if (!second) second = alongside(first);
                progress = 0;
                tracks = null;
                meeting = false;
            }
            phase = 'playing';
        }
        update();
    }
    sail.addEventListener('click', toggle);
    erase.addEventListener('click', () => {
        if (!active || pointer) return;
        first = sample;
        second = alongside(first);
        tracks = null;
        phase = 'sample';
        progress = .46;
        update();
    });

    function capture(e) {
        const { rect, area, points } = pointer;
        const x = clamp((e.clientX - rect.left - area.x) / area.width, 0, 1);
        const y = clamp((e.clientY - rect.top - area.y) / area.height, 0, 1);
        if (points.length) {
            const last = points.at(-1);
            const delta = Math.hypot((x - last[0]) * area.width, (y - last[1]) * area.height);
            if (delta < 2 || points.length >= 1536) return;
            pointer.length += delta;
        }
        points.push([x, y]);
        pointer.ink.push([area.x + x * area.width, area.y + y * area.height]);
        redraw();
    }
    function discard() {
        if (!pointer) return;
        const id = pointer.id;
        pointer = null;
        if (sea.hasPointerCapture(id)) sea.releasePointerCapture(id);
        update();
    }
    sea.addEventListener('pointerdown', e => {
        if (!active || pointer || !e.isPrimary || e.button !== 0) return;
        const rect = sea.getBoundingClientRect();
        if (e.clientY - rect.top < rect.height * .385) return;
        sea.setPointerCapture(e.pointerId);
        pointer = { id: e.pointerId, points: [], ink: [], length: 0, rect, area: waterline(rect.width, rect.height) };
        capture(e);
        update();
    });
    sea.addEventListener('pointermove', e => {
        if (e.pointerId === pointer?.id) capture(e);
    });
    for (const name of ['pointercancel', 'lostpointercapture']) {
        sea.addEventListener(name, e => {
            if (e.pointerId === pointer?.id) discard();
        });
    }
    sea.addEventListener('pointerup', e => {
        if (e.pointerId !== pointer?.id) return;
        capture(e);
        // A tap, cancellation or interrupted stroke never erases the old pair.
        if (pointer.length < 22) return discard();
        const { points } = pointer;
        pointer = null;
        tracks = null;
        progress = 0;
        water();
        if (phase === 'waiting') {
            second = points;
            toggle();
        } else {
            first = points;
            second = null;
            phase = 'waiting';
            update();
        }
    });

    function draw(c, w, h, ts, dt) {
        if (!active) return;
        if (pointer && (Math.abs(pointer.rect.width - w) > 1 || Math.abs(pointer.rect.height - h) > 1)) discard();
        if (!tracks || tracks.w !== w || tracks.h !== h) {
            tracks = { ...projectRoutes(first, second, w, h), w, h };
        }
        if (!pointer && (phase === 'playing' || (phase === 'waiting' && !reduce.matches))) {
            progress = Math.min(1, progress + dt / duration);
            if (phase === 'playing' && progress === 1) {
                phase = 'ended';
                update(false);
            }
        }
        const { a, b, size } = tracks;
        const index = Math.round(progress * samples);
        c.save();
        c.lineCap = c.lineJoin = 'round';
        if (!pointer || phase === 'waiting') {
            stroke(c, a, samples, '#aae9ff70', 1.5);
            stroke(c, a, index, '#89fffaab', 2.8);
            if (b) {
                stroke(c, b, samples, '#ffeec075', 1.5);
                stroke(c, b, index, '#ffda96bc', 2.6);
                const strength = 1 - distance(a[index], b[index]) / (size * 2.12);
                if (strength > 0) {
                    if (!meeting && phase === 'playing') water(true);
                    glow(c, a[index], b[index], strength, ts, size);
                }
                meeting = strength > 0;
            }
            boat(c, a, index, size, ts, true);
            if (b) boat(c, b, index, size, ts, false);
        }
        if (pointer) {
            const { ink } = pointer;
            stroke(c, ink, ink.length - 1, '#ffe09c', 2.4);
            const [x, y] = ink.at(-1);
            aura(c, x, y, 18, '#ffdd93');
            dot(c, x, y, 3, '#ffe6a3');
        }
        c.restore();
    }

    return {
        enter() { active = true; update(); },
        leave() {
            active = false;
            discard();
            if (phase === 'playing') phase = 'paused';
        },
        get animating() {
            return active && !pointer && (phase === 'playing' ||
                (phase === 'waiting' && progress < 1 && !reduce.matches));
        },
        draw
    };
}
