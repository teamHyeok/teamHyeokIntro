// Writes assets/data/insta.json — the Instagram board on the ship.
//
//   node scripts/generate-insta.js <accounts.json> <log.json> [today.json]
//     accounts.json  { apps: [{ app, accounts: [{ handle, lang }] }] }
//     log.json       { accounts: { <handle>: { followers: [{ date, n, mediaCount }], posts: { id: { permalink, caption, metrics } } } } }
//     today.json     { date, accounts: { <handle>: [followers, posts?] }, likes: { <post id>: n }, views: { <handle>: { <post id>: n } } }   newer numbers, optional
//
// views: how often the posts were shown. Instagram prints it on reels; for most photo posts it is not public,
// so those simply are not in the total and a product with none at all has views: null.
//
// PUBLIC NUMBERS ONLY. The log may also hold things only the account owner can see (reach, saves,
// profile visits) and the team has app numbers elsewhere (downloads, revenue, users). None of that
// may ever reach this page, so the output is built field by field and checked against ALLOWED.
const fs = require('fs');
const path = require('path');

const ALLOWED = { root: ['date', 'followers', 'views', 'posts', 'likes', 'apps', 'top'], app: ['name', 'followers', 'views', 'posts', 'likes', 'accounts'], account: ['handle', 'lang', 'followers'], top: ['name', 'text', 'likes', 'url'] };
// the site's own name for a product, when the account list uses an older one. Accounts that are not a product stay out.
const NAMES = { '예술가들': '예술가들', '유술가들': '유술가들', '자기암시': '자기암시', '혁명가들': '혁명가들', '깡통폰': '깡통폰', '냥냥튜너': '냥냥 튜너', '사주핑계': '사주핑계', '아에이오우JP': 'aeiou JP', '순공야르': '순공야르', '소와필터': '사기카메라' };

const read = (f) => JSON.parse(fs.readFileSync(f, 'utf8'));
const idOf = (url) => (String(url).match(/\/(?:p|reel)\/([\w-]+)/) || [])[1];
const firstLine = (s) => { const t = String(s || '').split('\n')[0].replace(/#\S+/g, '').trim(); return t.length > 44 ? t.slice(0, 43).trim() + '…' : t; };

function build(list, log, today = { accounts: {}, likes: {}, views: {} }) {
    const apps = [], top = []; let date = today.date || '';
    for (const { app, accounts } of list.apps) {
        const name = NAMES[app]; if (!name) continue;
        const row = { name, followers: 0, views: null, posts: 0, likes: 0, accounts: [] };
        for (const { handle, lang } of accounts) {
            const a = handle && log.accounts[handle]; if (!a) continue;
            const last = (a.followers || []).at(-1), now = today.accounts[handle]; if (!last && !now) continue;
            if (!today.date && last.date > date) date = last.date;
            const posts = Object.values(a.posts || {}).filter((p) => p.metrics && p.metrics.likes != null).map((p) => { const id = idOf(p.permalink); return { id, text: firstLine(p.caption), likes: today.likes[id] ?? p.metrics.likes }; });
            const seen = Object.fromEntries(Object.values(a.posts || {}).filter((p) => p.metrics && p.metrics.views != null).map((p) => [idOf(p.permalink), p.metrics.views])); for (const v of Object.values({ ...seen, ...(today.views || {})[handle] })) row.views = (row.views || 0) + v;
            const n = now ? now[0] : last.n;
            row.accounts.push({ handle, lang, followers: n }); row.followers += n; row.posts += (now && now[1]) || (last && last.mediaCount) || posts.length; row.likes += posts.reduce((s, p) => s + p.likes, 0);
            const best = posts.sort((x, y) => y.likes - x.likes)[0]; if (best && best.text) top.push({ name, text: best.text, likes: best.likes, url: `https://www.instagram.com/p/${best.id}/` });
        }
        if (row.accounts.length) { row.accounts.sort((x, y) => y.followers - x.followers); apps.push(row); }
    }
    apps.sort((x, y) => y.followers - x.followers); const sum = (k) => apps.reduce((s, a) => s + a[k], 0);
    return check({ date, followers: sum('followers'), views: sum('views'), posts: sum('posts'), likes: sum('likes'), apps, top: top.sort((x, y) => y.likes - x.likes).slice(0, 5) });
}
function check(d) {
    const only = (o, k) => { for (const n of Object.keys(o)) if (!ALLOWED[k].includes(n)) throw new Error(`insta.json: "${n}" is not a public number`); };
    only(d, 'root'); d.apps.forEach((a) => { only(a, 'app'); a.accounts.forEach((x) => only(x, 'account')); }); d.top.forEach((t) => only(t, 'top')); return d;
}
module.exports = { build, check };

if (require.main === module) {
    const [list, log, today] = process.argv.slice(2); if (!log) { console.error('usage: node scripts/generate-insta.js <accounts.json> <log.json> [today.json]'); process.exit(1); }
    const out = build(read(list), read(log), today ? read(today) : undefined);
    fs.writeFileSync(path.join(__dirname, '../assets/data/insta.json'), JSON.stringify(out, null, 1) + '\n');
    console.log(`insta.json: ${out.apps.length} products, ${out.followers} followers (${out.date})`);
}
