import { test } from 'node:test';
import assert from 'node:assert/strict';
import { encounters } from '../assets/js/sea/omens.js';
import { PALETTES } from '../assets/js/sea/sky.js';

const boat = Object.freeze({ x: 36, z: -28, heading: .8 });
const cam = Object.freeze({ dir: Object.freeze([0, 0, -1]), eye: Object.freeze([37, 6, -27]) });
const noSkyEffects = [0, 0, 0, 0];

test('an encounter is inactive during other scenes and frozen while composing a photo', () => {
    const e = encounters({}, {}, 'aurora');
    const sky = () => ({ ...PALETTES.night });
    e.step(10, boat, cam, sky(), 'night', false, false);
    assert.deepEqual(e.sky, noSkyEffects);
    assert.equal(e.age, 0);
    e.step(.01, boat, cam, sky(), 'night', false, true);
    const age = e.age;
    assert.ok(e.sky[0] > 0);
    e.step(0, boat, cam, sky(), 'night', false, true);
    assert.equal(e.age, age);
    e.step(15, boat, cam, sky(), 'night', false, false);
    assert.equal(e.age, age);
    assert.deepEqual(e.sky, noSkyEffects);
    e.step(.01, boat, cam, sky(), 'night', false, true);
    assert.ok(e.sky[0] > 0);
});

test('reduced motion skips all weather, geometry and atlas creation', () => {
    for (const name of ['pod', 'meteor', 'aurora', 'plankton', 'sunrise']) {
        const e = encounters({}, {}, name);
        const pal = { ...PALETTES.dusk };
        e.step(140, boat, cam, pal, 'dusk', true, true);
        assert.equal(e.age, 0);
        assert.equal(e.bio, 0);
        assert.equal(e.whales, false);
        assert.equal(e.art, null);
        assert.deepEqual(e.sky, noSkyEffects);
        assert.deepEqual(pal, PALETTES.dusk);
    }
});

test('a shower clears into daylight and restores the original sky without changing the palette', () => {
    const e = encounters({}, {}, 'sunrise');
    const original = structuredClone(PALETTES.night);
    const step = dt => {
        const pal = { ...PALETTES.night };
        e.step(dt, boat, cam, pal, 'night', false, true);
        assert.ok(Math.abs(Math.hypot(...pal.L)-1) < .00001);
        return pal;
    };
    step(0);
    assert.deepEqual(e.sky, [0, 0, 1, 0]);
    step(10);
    assert.deepEqual(e.sky, [0, 0, 0, 1]);
    const recovered = step(12);
    assert.deepEqual(e.sky, noSkyEffects);
    assert.deepEqual(PALETTES.night, original);
    assert.deepEqual(recovered.top, original.top);
    assert.equal(recovered.sea, original.sea);
    assert.equal(recovered.night, original.night);
});

test('a returning pod shares meshes and never creates a navigation target', () => {
    const whale = {};
    const body = { on: whale, g: {}, pick: 7 }, tail = { on: whale, g: {}, pick: 7 };
    const world = { mons: { whale }, parts: [body, tail], tail, fins: [] };
    const e = encounters(world, {}, 'pod');
    const step = (dt, active=true) => e.step(dt, boat, cam, { ...PALETTES.day }, 'day', false, active);
    for (let i=0; i<3; i++) {
        step(.01);
        assert.equal(world.parts.length, 8);
        assert.ok(e.whales);
        for (const p of world.parts.slice(2)) {
            assert.ok(p.g === body.g || p.g === tail.g);
            assert.ok(!p.pick && p.m.every(Number.isFinite));
        }
        step(.1, false);
        assert.equal(e.whales, false);
        assert.ok(world.parts.slice(2).every(p => p.hide));
        step(14);
    }
});
