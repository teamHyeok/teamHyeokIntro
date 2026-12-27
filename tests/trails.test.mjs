import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createTrails, projectRoutes } from '../log/trails.js';

const diagonal = [[0, 0], [1, 1]];
test('the same path at different event rates moves at the same pace', () => {
    const { a } = projectRoutes(diagonal, null, 320, 568);
    const { a: dense } = projectRoutes([[0, 0], [.1, .1], [.1, .1], [.7, .7], [1, 1]], null, 320, 568);
    for (const [i, [x, y]] of a.entries()) {
        assert.ok(Math.hypot(dense[i][0] - x, dense[i][1] - y) < 1e-6);
    }
});

test('identical and intersecting routes pass at a distance, including at both edges', () => {
    const border = [[0, 0], [1, 0], [1, 1], [0, 1], [0, 0]];
    for (const [w, h] of [[320, 568], [393, 852], [568, 320], [844, 390], [1280, 800]]) {
        for (const [first, second] of [[diagonal, diagonal], [diagonal, [...diagonal].reverse()], [border, border]]) {
            const { a, b, size } = projectRoutes(first, second, w, h);
            a.forEach((p, i) => {
                const q = b[i];
                assert.ok(Math.hypot(p[0] - q[0], p[1] - q[1]) >= size * 1.24);
                for (const [x, y] of [p, q]) {
                    assert.ok(x > size / 2 && x < w - size / 2);
                    assert.ok(y > h * .39 && y < h * .81);
                }
            });
        }
    }
});

function setup(reduced = false) {
    const elements = new Map();
    const find = selector => {
        if (!elements.has(selector)) elements.set(selector, new EventTarget());
        return elements.get(selector);
    };
    const sea = Object.assign(new EventTarget(), {
        ownerDocument: { querySelector: find },
        getBoundingClientRect: () => ({ left: 0, top: 0, width: 393, height: 852 }),
        setPointerCapture(id) { this.id = id; },
        hasPointerCapture(id) { return this.id === id; },
        releasePointerCapture() { this.id = null; }
    });
    const trails = createTrails({ sea, reduce: { matches: reduced }, redraw() {}, water() {} });
    const send = (type, x) => sea.dispatchEvent(Object.assign(new Event(type), {
        pointerId: 3, isPrimary: true, button: 0, clientX: x, clientY: 500
    }));
    const stroke = () => { send('pointerdown', 20); send('pointermove', 155); send('pointerup', 305); };
    const sail = find('#sail');
    return { trails, send, stroke, action: () => sail.dispatchEvent(new Event('click')), find, sail };
}

test('a cancelled or lost touch does not replace a path or start playback', () => {
    const { trails, send, stroke, find, sail } = setup();
    stroke();
    assert.equal(sail.textContent, undefined);
    trails.enter();
    stroke();
    for (const end of ['pointercancel', 'lostpointercapture', 'pointerup']) {
        send('pointerdown', 92);
        if (end !== 'pointerup') send('pointermove', 270);
        send(end, 92);
        assert.equal(find('#echo b').textContent, '두 번째 길');
        assert.equal(sail.disabled, false);
    }
    stroke();
    assert.equal(sail.textContent, '잠시 멈춤');
    send('pointerdown', 100);
    trails.leave();
    send('pointerup', 323);
    trails.enter();
    assert.equal(sail.textContent, '이어서');
});

test('reduced motion holds the first pass until explicit playback, and leaving pauses it', () => {
    const { trails, stroke, action, find } = setup(true);
    trails.enter();
    assert.equal(trails.animating, false);
    stroke();
    assert.equal(trails.animating, false);
    action();
    assert.equal(trails.animating, true);
    trails.leave();
    trails.enter();
    assert.equal(trails.animating, false);
    action();
    assert.equal(trails.animating, true);
    find('#erase').dispatchEvent(new Event('click'));
    assert.equal(trails.animating, false);
    assert.equal(find('#erase').disabled, true);
});
