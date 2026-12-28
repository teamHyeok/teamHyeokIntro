import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import vm from 'node:vm';

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8');
const script = read('assets/install/store.js');
for (const course of ['jp', 'kr']) {
  for (const device of ['iPhone Instagram', 'Android Instagram', 'iPad', 'MacIntel', 'desktop']) {
    test(course + ' on ' + device, async () => {
      const html = read(course + '/index.html');
      const elements = { '#status': {}, '#retry': {} };
      for (const name of ['apple', 'play']) {
        const href = html.match(new RegExp('id="' + name + '" href="([^"]+)"'))[1];
        elements['#' + name] = { href, parentElement: { prepend() {} } };
      }
      let target;
      let available = false;
      const context = {
        document: { documentElement: { dataset: { course } }, querySelector: key => elements[key] },
        navigator: { userAgent: device, language: 'ko', platform: device, maxTouchPoints: 5 },
        location: { replace(url) { target = url; } },
        fetch: async () => ({ ok: true, json: async () => ({
          results: [{ trackId: available ? 6843263247 : 1, kind: 'software' }]
        }) }),
        AbortController, setTimeout, clearTimeout
      };
      await vm.runInNewContext(script, context);
      const android = device.startsWith('Android');
      const ios = !android && device !== 'desktop';
      if (course === 'kr' && !android) {
        assert.equal(target, undefined);
        assert.match(elements['#status'].textContent, /출시 준비/);
        await elements['#retry'].onclick();
        assert.equal(target, undefined);
        available = true;
        await elements['#retry'].onclick();
        assert.equal(elements['#apple'].hidden, false);
      }
      assert.equal(target, android ? 'https://play.google.com/store/apps/details?id=com.aeiou' + course + '.app'
        : ios ? 'https://apps.apple.com/app/id' + (course === 'jp' ? 6761683071 : 6843263247) : undefined);
    });
  }
}
