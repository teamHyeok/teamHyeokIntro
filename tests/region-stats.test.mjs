import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync, readdirSync } from 'node:fs';
import { runInNewContext } from 'node:vm';

const read = name => readFileSync(new URL('../' + name, import.meta.url), 'utf8');
const script = read('assets/js/region-stats.js');

function page({ url = 'https://teamhyeok.com/', doc, navigator, embedded, storage = () => null } = {}) {
    const calls = [];
    const document = Object.assign(new EventTarget(), { visibilityState: 'visible', referrer: '' }, doc);
    const window = {};
    window.top = embedded ? {} : window;
    runInNewContext(script, {
        document, window, location: new URL(url), URL, navigator: navigator || {},
        localStorage: { getItem: storage },
        fetch: async (url, options) => { calls.push([url, JSON.parse(JSON.stringify(options))]); }
    });
    return { calls, document };
}

test('only a fixed count category leaves the page, without referrer or credentials', () => {
    const expected = ['https://visits.teamhyeok.com/v1/count', {
        method: 'POST', mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer',
        keepalive: true, redirect: 'error', headers: { 'Content-Type': 'text/plain' }, body: 'entry'
    }];
    for (const referrer of ['', 'https://example.com/', 'https://teamhyeok.com.example.org/?a=1']) {
        assert.deepEqual(page({doc: {referrer}}).calls, [expected]);
    }
    for (const referrer of ['https://www.teamhyeok.com/a/','https://teamhyeok.com/#list']) {
        assert.equal(page({url:'https://www.teamhyeok.com/',doc:{referrer}}).calls[0][1].body, 'view');
    }
});

test('only a visible page is counted once, even across tab changes and prerendering', () => {
    const {calls,document} = page({doc: {visibilityState:'hidden', prerendering:true}});
    document.visibilityState = 'visible';
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(calls.length, 0);
    document.prerendering = false;
    document.dispatchEvent(new Event('prerenderingchange'));
    document.dispatchEvent(new Event('visibilitychange'));
    assert.equal(calls.length, 1);
});

test('embedded service windows, automation, debugging and opted-out browsers stay silent', () => {
    for (const options of [
        {embedded:true}, {navigator:{webdriver:true}}, {navigator:{globalPrivacyControl:true}},
        {navigator:{doNotTrack:'1'}}, {storage: key => key === 'th-region-stats-off' ? '1' : null},
        {storage: () => {throw new Error('storage disabled');}},
        {url:'http://teamhyeok.com/'}, {url:'https://preview.teamhyeok.com/'},
        {url:'https://teamhyeok.com/?debug&scale=1'}, {url:'https://teamhyeok.com/#feedback'}
    ]) assert.deepEqual(page(options).calls, []);
});

test('only public content with the existing analytics beacon includes regional counts and settings', () => {
    const paths = readdirSync(new URL('../', import.meta.url), {recursive:true});
    for (const path of paths.filter(p => p.endsWith('.html'))) {
        const html = read(path);
        const count = html.match(/<script async src="\/assets\/js\/region-stats\.js"><\/script>/g)?.length || 0;
        const shouldCount = /^(?:(?:services\/[^/]+|magazine|mystery(?:\/play)?)\/)?index\.html$/.test(path)
            && html.includes('static.cloudflareinsights.com');
        assert.equal(count, Number(shouldCount), path);
        if (shouldCount) assert.ok(html.includes('href="/region-stats/"'), path);
    }
    assert.ok(read('scripts/generate-app-pages.js').includes('src="/assets/js/region-stats.js"'));
});
