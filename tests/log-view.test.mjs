import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import generator from '../scripts/voyage-log.js';
import { firstListings } from '../cabin/order.js';
import { bookPages, events, layout } from '../log/records.js';

test('earlier entries retain their own credits across same-day renames, status changes and relisting', () => {
    const listing = (name, soon = false) => ({
        name, apps: name ? ['a'] : [], soon: soon ? ['a'] : [],
        products: { a: { name, developers: [name] } }
    });
    const archive = generator.collect([
        listing('first', true), listing('second', true), listing('second'),
        listing(null), listing('third'), listing('last')
    ].map((data, i) => ({ ...data, date: '2026-01-01', source: String(i) })));
    const changes = events(archive).filter(row => row.step !== undefined);
    assert.deepEqual(changes.map(r => r.entry.name), ['first', 'second', 'second', 'third']);
    assert.deepEqual(changes.map(r => r.step), [0, 1, 1, 3]);
    assert.equal(archive.products.a.name, 'last');
});

test('every date link selects a visible project at that step and events are newest first', () => {
    const archive = JSON.parse(readFileSync(new URL('../assets/data/voyage-log.json', import.meta.url)));
    const rows = events(archive);
    for (const [i, row] of rows.entries()) {
        assert.ok(!i || row.date <= rows[i-1].date);
        assert.equal(row.entry.slug, row.id);
        if (row.step !== undefined) assert.ok(archive.snapshots[row.step].apps.includes(row.id));
    }
});

test('lamps stay reachable on phones, landscape and desktop as a catalogue grows past one page', () => {
    for (const [width, height] of [[302,509], [375,793], [550,261], [826,331], [1198,729], [1920,1080]]) {
        const grid = layout(width, height, 500);
        assert.ok(grid.length > 0 && grid.length < 500);
        for (const [i, lamp] of grid.entries()) {
            assert.ok(lamp.size >= 30 && lamp.x >= lamp.size / 2 && lamp.x + lamp.size / 2 <= width);
            assert.ok(lamp.y > height * .44 && lamp.y + lamp.size / 2 < height - 50);
            assert.ok(!grid.some((other, j) => i !== j &&
                Math.max(Math.abs(lamp.x - other.x), Math.abs(lamp.y - other.y)) < other.size / 2));
        }
    }
});

test('rotating back restores the same 20 lights with distinct tap regions', () => {
    for (const [width, height] of [[302, 509], [375, 793], [550, 261], [826, 331], [1198, 729]]) {
        const grid = layout(width, height, 20);
        assert.equal(grid.length, 20);
        layout(height, width, 20);
        assert.deepEqual(layout(width, height, 20), grid);
        for (const [i, p] of grid.entries()) {
            for (const other of grid.slice(0, i)) {
                const gap = Math.max(Math.abs(p.x - other.x), Math.abs(p.y - other.y));
                assert.ok(gap >= (p.size + other.size) / 2 - 1e-6);
            }
        }
    }
});

test('the medal cabinet remembers the first date after a relisting and preserves ties', () => {
    const snapshots = [
        {date:'2025-01-15', apps:['d','b','a']},
        {date:'2025-01-02', apps:['b','a']},
        {date:'2025-01-09', apps:['a','c']},
    ];
    assert.deepEqual([...firstListings({snapshots})], [
        ['b','2025-01-02'], ['a','2025-01-02'], ['c','2025-01-09'], ['d','2025-01-15']
    ]);
    assert.equal(snapshots[0].date, '2025-01-15');
});

test('the printed book keeps every dated event, oldest first and stable within each day', () => {
    const archive = JSON.parse(readFileSync(new URL('../assets/data/voyage-log.json', import.meta.url)));
    const pages = bookPages(archive);
    assert.ok(pages.every(page => page.length > 0 && page.length <= 4));
    assert.deepEqual(pages.flat(), events(archive).sort((a, b) => a.date.localeCompare(b.date)));
    assert.equal(pages[0][0].id, [...firstListings(archive).keys()][0]);
});
