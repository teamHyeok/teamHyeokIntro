import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import generator from '../scripts/voyage-log.js';
const { catalogue, collect, verify, publicCommits } = generator;

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const archive = JSON.parse(read('assets/data/voyage-log.json'));
const initial = 'f62f265fe272bdeccdfac3f98049e2ab4d823c15';

function app(field, slug = 'tuner') {
    return [
        'const TEAMHYEOK_APPS = [',
        '    {',
        "        slug: '" + slug + "',",
        ...field.map(x => '        ' + x + ','),
        '    }',
        '];'
    ].join('\n');
}

function listing(index, apps, soon = []) {
    const products = Object.fromEntries(apps.map(id => [id, { name: id, developers: [] }]));
    return { date: '2026-01-01', source: index.toString(16).padStart(40, '0'), apps, soon, products };
}

test('archived catalogue dates are KST with full, ordered first-parent history', () => {
    const utc = Date.parse('2025-11-01T14:59:59.000Z') / 1000;
    const next = 'a'.repeat(40);
    const data = publicCommits(initial + ' ' + utc + '\n' + next + ' ' + (utc + 1));
    assert.deepEqual(data.map(c => c.date), ['2025-11-01', '2025-11-02']);
    assert.throws(() => publicCommits(''), /full origin/);
    assert.throws(() => publicCommits(next + ' ' + utc), /full origin/);
    assert.throws(() => publicCommits(initial + ' ' + (utc + 1) + '\n' + next + ' ' + utc), /order/);
});

test('legacy internal links map to stable slugs without assuming launch dates', () => {
    const data = catalogue([
        'const apps = [',
        '    {',
        "        name: '냥냥 튜너',",
        "        launch: '2024',",
        "        status: 'Beta',",
        "        link: 'services/nyangnyang-tuner/'",
        '    }',
        '];'
    ].join('\r\n'), true);
    assert.deepEqual(data, {
        apps: ['nyangnyang-tuner'], soon: [],
        products: { 'nyangnyang-tuner': { name: '냥냥 튜너', developers: [] } }
    });
});

test('only literal public labels and credits survive, including Unicode and punctuation', () => {
    const raw = app([
        String.raw`name: 'Joe\'s 🌊 · ぼくの날 (A/B)! : #1, "D"'`,
        String.raw`developer: ["Kim, J.", '윤\uC9C0']`,
        "status: 'soon'",
        "other: (() => { throw Error('not executed') })()",
        "description: 'do not archive'"
    ]);
    const parsed = catalogue(raw + "\nthrow Error('not executed');");
    assert.deepEqual(parsed, {
        apps: ['tuner'], soon: ['tuner'],
        products: { tuner: { name: `Joe's 🌊 · ぼくの날 (A/B)! : #1, "D"`, developers: ['Kim, J.', '윤지'] } }
    });
    assert.throws(() => catalogue(app(["name: 'a' + doSomething()"])));
    assert.throws(() => catalogue(app(["name: 'a'", "developer: [person]"])));
    assert.throws(() => catalogue(app(["name: 'a'", "status: 'unknown'"])));
    assert.throws(() => catalogue(app(["name: 'a'", "name: 'b'"])));
    assert.throws(() => catalogue(app(["name: 'a'"], '../escape')));
    assert.throws(() => catalogue(app(["name: 'a\u202eb'"])));
    assert.throws(() => catalogue(app(["name: 'a'"]).replace('    }', '    },\n    {hidden: true}')));
});

test('same-day status, disappearance and return persist while display order is ignored', () => {
    const rows = [
        listing(1, ['a']),
        listing(2, ['b', 'a'], ['b']),
        listing(3, ['a', 'b'], ['b']),
        listing(4, ['a', 'b']),
        listing(5, ['a']),
        listing(6, ['b', 'a'])
    ];
    const before = collect(rows.slice(0, 2));
    const log = collect(rows);
    assert.deepEqual(log.snapshots.map(s => s.apps), [['a'], ['a', 'b'], ['a', 'b'], ['a'], ['a', 'b']]);
    assert.deepEqual(log.snapshots.map(s => s.soon), [[], ['b'], [], [], []]);
    assert.equal(log.credits.length, 2);
    verify(before, log, rows.at(-1));
    assert.deepEqual(collect([...rows, listing(7, ['a', 'b'])]), log);
});

test('rename and credit changes are append-only and do not add new lights', () => {
    const rows = [1, 2, 3].map(i => listing(i, ['a']));
    rows[1].products.a.name = rows[2].products.a.name = '새 이름';
    rows[2].products.a.developers = ['가', '나'];
    const prior = collect(rows.slice(0, 1));
    const log = collect(rows);
    verify(prior, log, rows[2]);
    assert.equal(log.snapshots.length, 1);
    assert.deepEqual(log.credits.map(c => c.name), ['a', '새 이름', '새 이름']);
    assert.deepEqual(log.credits.map(c => c.developers), [[], [], ['가', '나']]);
    assert.deepEqual(log.products, rows[2].products);
    assert.throws(() => verify(log, prior, rows[0]), /rewrite/);
    assert.throws(() => verify(log, log, rows[0]), /sync/);
    assert.throws(() => verify({ ...log, notes: 'private' }, log, rows[2]), /rewrite/);
    assert.throws(() => verify({ ...log, products: {} }, log, rows[2]), /rewrite/);
});

test('checked-in archive starts on the first listing and only exposes catalogue facts', () => {
    assert.deepEqual(Object.keys(archive).sort(), ['credits', 'products', 'snapshots', 'version']);
    assert.equal(archive.version, 1);
    assert.deepEqual(archive.snapshots[0], {
        date: '2025-11-02', source: initial, creditCount: 1, apps: ['nyangnyang-tuner'], soon: []
    });
    assert.deepEqual(archive.snapshots.slice(0, 10).map(s => s.apps.length), [1, 2, 3, 4, 11, 12, 15, 18, 19, 20]);
    assert.deepEqual(archive.credits.filter(c => c.slug === 'sowa-filter').slice(0, 2).map(c => c.name), ['소와필터', '사기카메라']);
    for (const s of archive.snapshots) {
        assert.deepEqual(Object.keys(s).sort(), ['apps', 'creditCount', 'date', 'soon', 'source']);
        assert.match(s.source, /^[a-f0-9]{40}$/);
        assert.ok(s.soon.every(id => s.apps.includes(id)));
        assert.ok(s.apps.every(id => Object.hasOwn(archive.products, id)));
    }
    for (const event of archive.credits) {
        assert.deepEqual(Object.keys(event).sort(), ['date', 'developers', 'name', 'slug', 'source']);
    }
    verify(archive, archive, catalogue(read('assets/data/apps.js')));
});
