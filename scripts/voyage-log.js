// Run after fetching the complete public origin/main branch.
//   node scripts/voyage-log.js           append newly observed catalogue facts
//   node scripts/voyage-log.js --check   compare without writing
//
// Dates are KST merge/commit dates of *listings*, not store release dates.
// No commit messages, account data or executable historical JS are imported.
const { execFileSync } = require('node:child_process');
const { readFileSync, writeFileSync, renameSync, existsSync } = require('node:fs');
const { join } = require('node:path');
const { isDeepStrictEqual: same } = require('node:util');

const root = join(__dirname, '..');
const output = join(root, 'assets/data/voyage-log.json');
const modern = 'assets/data/apps.js', legacy = 'assets/js/main.js';
const firstSource = 'f62f265fe272bdeccdfac3f98049e2ab4d823c15';
const kst = seconds => new Date((Number(seconds) + 9 * 3600) * 1000).toISOString().slice(0, 10);
const sameSet = (a, b) => a.length === b.length && a.every(x => b.includes(x));
function ensure(condition, message) {
    if (!condition) throw Error('voyage-log: ' + message);
}

// Parse just a string (or list of credits) from the two known formats. Allow
// punctuation, escaped quotes and Unicode. Reject JS expressions and controls.
function strings(value, list = false) {
    if (list) {
        ensure(value.startsWith('[') && value.endsWith(']'), 'expected a credit list');
        value = value.slice(1, -1).trim();
    }
    const names = [];
    while (value) {
        const quoted = value.match(/^(?:'((?:[^'\\]|\\.)*)'|"((?:[^"\\]|\\.)*)")/u);
        ensure(quoted, 'expected a string literal');
        const label = (quoted[1] ?? quoted[2]).replace(/\\(u[\da-fA-F]{4}|.)/gu, (_, esc) => {
            if (esc.length === 5) return String.fromCharCode(parseInt(esc.slice(1), 16));
            ensure(['"', "'", '\\', '/'].includes(esc), 'unsupported escape');
            return esc;
        });
        ensure(label.trim() && [...label].length <= 128 &&
            !/[\p{Cc}\p{Cs}\p{Zl}\p{Zp}\p{Bidi_Control}]/u.test(label), 'invalid label');
        names.push(label);
        value = value.slice(quoted[0].length).trimStart();
        if (!value) break;
        ensure(list && value.startsWith(','), 'unexpected trailing expression');
        value = value.slice(1).trimStart();
    }
    ensure(list || names.length === 1, 'expected one literal');
    return list ? names : names[0];
}

function catalogue(text, old = false) {
    const literal = text.replace(/\r\n/g, '\n').match(/^const (apps|TEAMHYEOK_APPS) = \[\n([\s\S]*?)^\];/m);
    ensure(literal && literal[1] === (old ? 'apps' : 'TEAMHYEOK_APPS'), 'unexpected catalogue');
    const rows = literal[2].split(/^    \{\n/m);
    ensure(!rows.shift().trim() && rows.length, 'catalogue records missing');
    const apps = [], soon = [], products = {};
    for (const row of rows) {
        const lines = row.trimEnd().split('\n');
        ensure(/^    \},?$/.test(lines.pop()), 'incomplete record');
        const fields = {};
        for (const line of lines) {
            ensure(!line.trim() || line.startsWith('        '), 'unexpected catalogue layout');
            const field = line.match(/^        (name|slug|link|developer|status)\s*:\s*(.+?)\s*,?\s*$/);
            ensure(field || !/^\s*['"]?(name|slug|link|developer|status)['"]?\s*:/.test(line), 'unexpected field format');
            if (!field) continue;
            ensure(!Object.hasOwn(fields, field[1]), 'duplicate field');
            fields[field[1]] = strings(field[2], field[1] === 'developer');
        }
        const slug = old ? fields.link?.match(/^services\/([\w-]+)\/$/)?.[1] : fields.slug;
        ensure(slug && /^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(slug) && !apps.includes(slug) &&
            fields.name, 'unexpected product slug or name');
        if (!old && fields.status) {
            ensure(fields.status === 'soon', 'unrecognised status');
            soon.push(slug);
        }
        apps.push(slug);
        products[slug] = { name: fields.name, developers: fields.developer || [] };
    }
    return { apps, soon, products };
}

function git(args, input) {
    return execFileSync('git', ['--no-replace-objects', ...args], { cwd: root, input, maxBuffer: 64 * 1024 * 1024 });
}

// Batch reads are byte-framed. Names in the catalogue are mostly Korean.
function blobs(commits, file) {
    const data = git(['cat-file', '--batch'], commits.map(c => c.source + ':' + file + '\n').join(''));
    let offset = 0;
    return commits.map(() => {
        const end = data.indexOf(10, offset);
        const header = data.toString('utf8', offset, end);
        offset = end + 1;
        if (header.endsWith(' missing')) return null;
        const size = Number(header.match(/ blob (\d+)$/)?.[1]);
        ensure(Number.isSafeInteger(size), 'invalid public revision');
        const text = data.toString('utf8', offset, offset + size);
        offset += size + 1;
        return text;
    });
}

function publicCommits(log) {
    const commits = log.trim().split('\n').filter(Boolean).map(line => {
        ensure(/^[0-9a-f]{40} \d+$/.test(line), 'invalid public revision');
        const [source, seconds] = line.split(' ');
        return { source, date: kst(seconds) };
    });
    ensure(commits[0]?.source === firstSource, 'fetch full origin/main history before updating');
    ensure(commits.every(({ date }, i) => !i || commits[i - 1].date <= date), 'unexpected catalogue date order');
    return commits;
}

function history() {
    const log = git(['log', '--first-parent', '--reverse', '--format=%H %ct', 'refs/remotes/origin/main', '--', modern, legacy]);
    const commits = publicCommits(log.toString());
    const files = blobs(commits, modern);
    const first = files.findIndex(Boolean);
    ensure(first > 0, 'missing catalogue history');
    const old = blobs(commits.slice(0, first), legacy);
    return commits.map((commit, i) => {
        const text = i < first ? old[i] : files[i];
        ensure(text, 'missing public source at ' + commit.source);
        return { ...commit, ...catalogue(text, i < first) };
    });
}

// Keep labels and credits on their own timeline. products contains the latest
// public credits per slug. A simple display reorder should not relight a lamp.
function collect(records) {
    const snapshots = [], credits = [], products = {}, order = new Set();
    for (const { date, source, apps, soon, products: labels } of records) {
        for (const slug of apps) {
            order.add(slug);
            const { name, developers } = labels[slug];
            const next = { name, developers };
            if (!same(products[slug], next)) credits.push({ date, source, slug, ...next });
            products[slug] = next;
        }
        const last = snapshots.at(-1);
        if (last && sameSet(last.apps, apps) && sameSet(last.soon, soon)) continue;
        const ordered = [...order].filter(id => apps.includes(id));
        // Use a cursor, since more than one change can land on a given day.
        snapshots.push({ date, source, creditCount: credits.length, apps: ordered, soon: ordered.filter(id => soon.includes(id)) });
    }
    return { version: 1, snapshots, products, credits };
}

function verify(previous, next, current) {
    const last = next.snapshots.at(-1);
    ensure(last && sameSet(last.apps, current.apps) && sameSet(last.soon, current.soon) &&
        current.apps.every(id => same(next.products[id], current.products[id])), 'sync public main and the local catalogue');
    if (!previous) return;
    const { snapshots, credits } = previous;
    const products = {};
    for (const { slug, name, developers } of credits) products[slug] = { name, developers };
    ensure(same(previous, { version: 1, snapshots: next.snapshots.slice(0, snapshots.length),
        products, credits: next.credits.slice(0, credits.length) }), 'refusing to rewrite archived history');
}

function run(args) {
    const check = args[0] === '--check';
    ensure(!args.length || args.length === 1 && check, 'usage: node scripts/voyage-log.js [--check]');
    const saved = existsSync(output) ? readFileSync(output, 'utf8') : '';
    const next = collect(history());
    verify(saved ? JSON.parse(saved) : null, next, catalogue(readFileSync(join(root, modern), 'utf8')));
    const result = JSON.stringify(next, null, 1) + '\n';
    if (result !== saved) {
        ensure(!check, 'voyage log needs updating');
        const temp = output + '.' + process.pid + '.tmp';
        writeFileSync(temp, result, { flag: 'wx' });
        renameSync(temp, output);
    }
    console.log('voyage-log', result === saved ? 'unchanged' : 'updated', next.snapshots.length, 'catalogues,', next.credits.length, 'credits');
}

if (require.main === module) run(process.argv.slice(2));
module.exports = { catalogue, collect, verify, publicCommits };
