// A listing date, a status change and a change of credit are distinct events.
// Keep old names in the archive even when today's title or icon is different.
export function events({ snapshots, credits }) {
    const rows = [],
        names = new Map();
    let credit = 0;
    const listed = new Map();
    let prior = { apps: [], soon: [] };
    for (const [i, s] of snapshots.entries()) {
        while (credit < s.creditCount) {
            const entry = credits[credit++];
            listed.set(entry.slug, entry);
        }
        for (const id of s.apps) {
            const soon = s.soon.includes(id);
            if (!prior.apps.includes(id) || prior.soon.includes(id) !== soon)
                rows.push({
                    id,
                    date: s.date,
                    step: i,
                    entry: listed.get(id),
                    kind: soon ? '출시 예정' : prior.apps.includes(id) ? '상태 변경' : '목록 추가',
                });
        }
        for (const id of prior.apps)
            if (!s.apps.includes(id))
                rows.push({ id, date: s.date, step: i - 1, entry: listed.get(id), kind: '목록 제외' });
        prior = s;
    }
    for (const entry of credits) {
        const old = names.get(entry.slug);
        if (old)
            rows.push({
                id: entry.slug,
                date: entry.date,
                kind: entry.name !== old.name ? '이름 변경' : '참여자',
                before: old.name,
                entry,
            });
        names.set(entry.slug, entry);
    }
    return rows.sort((a, b) => b.date.localeCompare(a.date));
}

// Leave a clear strip for the ship, and avoid shrinking hit targets as new
// projects accumulate. Split larger catalogues across consecutive pages.
export function layout(w, h, n) {
    const wide = w > h * 1.36,
        short = h < 355;
    const x0 = w * 0.275,
        x1 = w * 0.915;
    const y0 = h * 0.52,
        y1 = Math.min(h * 0.78, h - (h <= 400 ? 78 : h <= 580 ? 103 : 142));
    const cols = Math.min(Math.max(3, Math.floor((x1 - x0) / 36) + 1), short ? 10 : wide ? 8 : w < 590 ? 5 : 7);
    const rows = Math.max(1, Math.floor((y1 - y0) / 35) + 1);
    const per = Math.min(n, cols * rows);
    const nr = Math.ceil(per / cols);
    const grid = [];
    const dy = nr > 1 ? (y1 - y0) / (nr - 1) : 0;
    const size = Math.min(52, Math.max(30, Math.min(dy || 50, (x1 - x0) / (cols - 1))));
    for (let i = 0; i < per; i++) {
        const row = Math.floor(i / cols),
            j = i % cols,
            count = Math.min(cols, per - row * cols);
        let u = count === 1 ? 0.5 : (row % 2 ? count - 1 - j : j) / (count - 1);
        if (count < cols * 0.6) u = 0.2 + u * 0.6;
        let v = nr > 1 ? row / (nr - 1) : 0.42;
        const x =
            x0 +
            (x1 - x0) * u +
            Math.cos(i * 19.5) * Math.min(12, w * 0.012) +
            (row % 2 ? 0.03 * w * (1 - 2 * u) : 0);
        const y =
            y0 + (y1 - y0) * v + (Math.sin(0.5 + i * 1.6) * 0.092 + Math.cos(u * 5.4 + row * 2) * 0.097) * dy;
        grid.push({ x, y, s: Math.max(10, size * 0.385) * (0.78 + 0.36 * v), size });
    }
    return grid;
}
