// 접수 상태 계산. 서버와 브라우저가 같은 파일을 쓴다. 날짜는 모두 'YYYY-MM-DD' 글자, 오늘은 한국 시간.
const DAY = 864e5;
export const today = () => new Intl.DateTimeFormat('sv-SE', { timeZone: 'Asia/Seoul' }).format(new Date());
const ms = s => Date.parse(s + 'T00:00:00Z');
export const days = (a, b) => Math.round((ms(b) - ms(a)) / DAY);
export const md = s => `${+s.slice(5, 7)}월 ${+s.slice(8, 10)}일`;
export const ymd = s => `${s.slice(0, 4)}년 ${md(s)}`;

// w: 이번 회차의 접수 기간들 [시작, 마감, 구분], post: 공고일, roll: 상시, per: 몇 해마다
export function status(f, now) {
  if (f.roll) return { c: 'open', big: '상시', small: '정해진 마감 없이 받아요', key: 5000 };
  const w = f.w || [], part = p => (p ? ` (${p})` : '');
  const open = w.filter(([o, c]) => c && c >= now && (!o || o <= now)).sort((a, b) => (a[1] < b[1] ? -1 : 1))[0];
  if (open) { const n = days(now, open[1]); return { c: 'open', big: n ? `D-${n}` : '오늘 마감', small: `${md(open[1])}까지 접수${part(open[2])}`, key: n }; }
  const next = w.filter(([o]) => o && o > now).sort((a, b) => (a[0] < b[0] ? -1 : 1))[0];
  if (next) return { c: 'next', big: md(next[0]), small: `접수 시작까지 ${days(now, next[0])}일${part(next[2])}`, key: days(now, next[0]) };
  const base = w.length ? w.map(([o, c, p]) => ({ d: o || c, o, c, p })) : f.post ? [{ d: f.post, post: 1 }] : [];
  if (!base.length) return { c: 'past', big: '미정', small: '공식 공고를 확인하세요', key: 999 };
  const again = d => { let y = +d.slice(0, 4); let x = d; while (x < now) { y += f.per || 1; x = y + d.slice(4); } return x; };
  const b = base.map(x => ({ ...x, n: again(x.d) })).sort((p, q) => (p.n < q.n ? -1 : 1))[0];
  const small = b.post ? `지난번 공고 ${ymd(b.d)}` : b.o && b.c ? `지난번 ${ymd(b.o)}부터 ${b.o.slice(0, 4) === b.c.slice(0, 4) ? md(b.c) : ymd(b.c)}까지` : b.c ? `지난번 마감 ${ymd(b.c)}` : `지난번 시작 ${ymd(b.o)}`;
  return { c: 'past', big: `${+b.n.slice(5, 7)}월쯤`, small, key: days(now, b.n) };
}
