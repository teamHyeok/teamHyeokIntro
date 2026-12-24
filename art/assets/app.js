// 없어도 모든 내용이 보인다. 정적으로 올렸을 때 D-day 를 오늘 날짜로 다시 맞추고, 목록에서 바로 거른다.
import { status, today } from './status.mjs';
const now = today();
const refresh = el => {
  const s = status(JSON.parse(el.dataset.f), now), chip = el.querySelector('.st');
  chip.className = `st ${s.c}`;
  chip.querySelector('b').textContent = s.big;
  chip.querySelector('small').textContent = s.small;
  return { el, s };
};
// 월별 쪽: 지난 날짜 앞에는 '지난번'을 붙인다
for (const x of document.querySelectorAll('[data-was]')) x.textContent = x.dataset.was < now ? '지난번 ' : '';
// '곧 마감'과 '곧 열림' 목록은 오늘 기준으로 다시 나눈다. 뽑아 둔 지 오래된 파일도 맞게 보인다.
const groups = [...document.querySelectorAll('[data-only]')];
const items = [...document.querySelectorAll('[data-f]')].map(refresh).filter(x => x.el.closest('[data-only]')).sort((a, b) => a.s.key - b.s.key);
for (const g of groups) {
  const mine = items.filter(x => x.s.c === g.dataset.only);
  mine.forEach((x, i) => { x.el.hidden = i >= (+g.dataset.max || Infinity); });
  g.replaceChildren(...mine.map(x => x.el));
  g.closest('section').hidden = !mine.length;
}
const q = document.querySelector('#q'), list = document.querySelector('[data-list]');
if (q && list) {
  const rows = [...list.querySelectorAll('li[data-t]')], count = document.querySelector('[data-count]');
  const run = () => {
    const words = q.value.toLowerCase().split(/\s+/).filter(Boolean); let n = 0;
    for (const r of rows) { const on = words.every(w => r.dataset.t.includes(w)); r.hidden = !on; n += on; }
    for (const g of list.querySelectorAll('section')) g.hidden = !g.querySelector('li[data-t]:not([hidden])');
    count.textContent = n ? `${n}개` : '맞는 공모가 없어요. 다른 말로 찾아 보세요.';
  };
  const v = new URLSearchParams(location.search).get('q'); if (v) q.value = v;
  q.addEventListener('input', run); q.form.addEventListener('submit', e => { e.preventDefault(); run(); }); run();
}
