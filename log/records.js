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

// The keepsake book starts at the first listing. Keep entries from the
// same day in archive order and avoid a lone entry on the last page.
export function bookPages(archive) {
    const rows = events(archive).sort((a, b) => a.date.localeCompare(b.date));
    const pages = [];
    for (let i = 0; i < rows.length;) {
        const length = rows.length - i === 5 ? 3 : 4;
        pages.push(rows.slice(i, i + length));
        i += length;
    }
    return pages;
}

// Stable, irregular anchor points so replaying a day doesn't move earlier lights.
// Follow a broad swell with a seeded best-candidate distribution.
// If a narrow phone is too dense, use offset rows instead of smaller targets.
export function layout(w, h, n) {
    const left = Math.max(26, w * 0.255);
    const right = w - Math.max(24, w * 0.062);
    const top = h * 0.53;
    const bottom = Math.max(top, Math.min(h * 0.826, h - (h <= 570 ? 77 : 112)));
    const width = right - left,
        height = bottom - top;
    const size = Math.min(n, 32);
    if (!size) return [];
    let seed = 201125;
    function pick() {
        seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
        return seed / 4294967296;
    }
    const points = [];
    // Keep the moon's central reflection clear on larger seas.
    for (let i = 0; i < size; i++) {
        let best = -1,
            chosen;
        for (let j = 0; j < 100; j++) {
            const u = i ? pick() : 0.215,
                v = i ? pick() : 0.5;
            const swell = width > 480 ? 0.085 * (1 + Math.sin(19 * u + 2)) : 0;
            const x = width * u,
                y = height * (swell + v * (width > 480 ? 0.83 : 1));
            let score = Infinity;
            for (const p of points) {
                const dx = p.x - x,
                    dy = p.y - y;
                score = Math.min(score, dx * dx + dy * dy * 1.34);
            }
            if (width > 480) {
                if (Math.abs(x + left - w * 0.752) < w * 0.047) score *= 0.57;
                score *= 0.74 + 0.26 * Math.sin(Math.PI * v);
            }
            if (score > best) {
                best = score;
                chosen = { x, y };
            }
            if (!i) break;
        }
        points.push(chosen);
    }
    // Protect the hit areas even in the short, wide view after rotation.
    const clearance = (p, i) =>
        points.reduce(
            (gap, other, j) =>
                i === j ? gap : Math.min(gap, Math.max(Math.abs(p.x - other.x), Math.abs(p.y - other.y))),
            54,
        );
    if (points.some((p, i) => clearance(p, i) < 37)) {
        const gap =
            [46, 44, 42, 40, 38, 36, 34].find(
                (g) => (Math.floor(width / g) + 1) * (Math.floor(height / g) + 1) >= size,
            ) || 34;
        const columns = Math.max(1, Math.floor(width / gap) + 1);
        const rows = Math.min(Math.floor(height / gap) + 1, Math.ceil(size / columns));
        let leftToPlace = Math.min(rows * columns, size);
        points.length = 0;
        for (let i = 0; i < rows; i++) {
            const count = Math.ceil(leftToPlace / (rows - i));
            const dx = width / Math.max(1, count - 1),
                dy = height / Math.max(1, rows - 1);
            for (let j = 0; j < count; j++) {
                const x = count === 1 ? width * 0.5 : j * dx;
                const y = rows === 1 ? height * 0.5 : i * dy;
                points.push({
                    x: Math.max(0, Math.min(width, x + (pick() - 0.5) * (dx - 32))),
                    y: Math.max(0, Math.min(height, y + (pick() - 0.5) * 0.88 * (dy - 32))),
                });
            }
            leftToPlace -= count;
        }
        // Interleave the rows so the first date doesn't start at a corner.
        for (let i = points.length - 1; i > 0; i--) {
            const j = Math.floor(pick() * (i + 1));
            [points[i], points[j]] = [points[j], points[i]];
        }
    }
    return points.map((p, i) => {
        const depth = p.y / Math.max(1, height);
        const s = Math.min(18, Math.max(12, w * 0.016)) * (0.64 + 0.46 * depth) * (0.96 + 0.13 * pick());
        return { x: p.x + left, y: p.y + top, size: Math.max(32, Math.min(48, clearance(p, i))), s };
    });
}
