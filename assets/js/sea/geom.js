/**
 * geom.js — small maths and mesh helpers for the voyage on the home page.
 * No library: every ship, house and monster is built from code with Builder.
 */

/* ---------- math (column-major mat4) ---------- */
export const M = {
    id: () => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1],
    mul(a, b) {
        const o = new Array(16);
        for (let c = 0; c < 4; c++) for (let r = 0; r < 4; r++)
            o[c * 4 + r] = a[r] * b[c * 4] + a[4 + r] * b[c * 4 + 1] + a[8 + r] * b[c * 4 + 2] + a[12 + r] * b[c * 4 + 3];
        return o;
    },
    t: (x, y, z) => [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, x, y, z, 1],
    s: (x, y, z) => [x, 0, 0, 0, 0, y, 0, 0, 0, 0, z, 0, 0, 0, 0, 1],
    rx(a) { const c = Math.cos(a), s = Math.sin(a); return [1, 0, 0, 0, 0, c, s, 0, 0, -s, c, 0, 0, 0, 0, 1]; },
    ry(a) { const c = Math.cos(a), s = Math.sin(a); return [c, 0, -s, 0, 0, 1, 0, 0, s, 0, c, 0, 0, 0, 0, 1]; },
    rz(a) { const c = Math.cos(a), s = Math.sin(a); return [c, s, 0, 0, -s, c, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1]; },
    persp(fovy, asp, n, f, ox = 0, oy = 0) {
        const t = 1 / Math.tan(fovy / 2);
        return [t / asp, 0, 0, 0, 0, t, 0, 0, ox, oy, (f + n) / (n - f), -1, 0, 0, 2 * f * n / (n - f), 0];
    },
    ortho(s, n, f) { return [1 / s, 0, 0, 0, 0, 1 / s, 0, 0, 0, 0, 2 / (n - f), 0, 0, 0, (f + n) / (n - f), 1]; },
    look(e, c, up = [0, 1, 0]) {
        const z = V.norm(V.sub(e, c)), x = V.norm(V.cross(up, z)), y = V.cross(z, x);
        return [x[0], y[0], z[0], 0, x[1], y[1], z[1], 0, x[2], y[2], z[2], 0, -V.dot(x, e), -V.dot(y, e), -V.dot(z, e), 1];
    },
    inv(m) {
        const [a, b, c, d, e, f, g, h, i, j, k, l, n, o, p, q] = m;
        const A = a * f - b * e, B = a * g - c * e, C = a * h - d * e, D = b * g - c * f, E = b * h - d * f, F = c * h - d * g;
        const G = i * o - j * n, H = i * p - k * n, I = i * q - l * n, J = j * p - k * o, K = j * q - l * o, L = k * q - l * p;
        const t = 1 / (A * L - B * K + C * J + D * I - E * H + F * G);
        return [
            (f * L - g * K + h * J) * t, (c * K - b * L - d * J) * t, (o * F - p * E + q * D) * t, (k * E - j * F - l * D) * t,
            (g * I - e * L - h * H) * t, (a * L - c * I + d * H) * t, (p * C - n * F - q * B) * t, (i * F - k * C + l * B) * t,
            (e * K - f * I + h * G) * t, (b * I - a * K - d * G) * t, (n * E - o * C + q * A) * t, (j * C - i * E - l * A) * t,
            (f * H - e * J - g * G) * t, (a * J - b * H + c * G) * t, (o * B - n * D - p * A) * t, (i * D - j * B + k * A) * t
        ];
    },
    pt: (m, p) => {
        const w = m[3] * p[0] + m[7] * p[1] + m[11] * p[2] + m[15];
        return [0, 1, 2].map(i => (m[i] * p[0] + m[4 + i] * p[1] + m[8 + i] * p[2] + m[12 + i]) / w).concat(w);
    }
};
export const V = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, s) => [a[0] * s, a[1] * s, a[2] * s],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    norm: a => { const l = Math.hypot(a[0], a[1], a[2]) || 1; return [a[0] / l, a[1] / l, a[2] / l]; },
    mix: (a, b, t) => [a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]
};
export const hex = h => { if (h.length === 4) h = '#' + h[1] + h[1] + h[2] + h[2] + h[3] + h[3]; return [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16) / 255); };

/* ---------- geometry ---------- */
let edgeSeed = 7;
const nextEdge = () => (edgeSeed = (edgeSeed * 73 + 41) % 251) + 2;
const TAU = Math.PI * 2;
export const STRIDE = 12;

export class Builder {
    constructor() { this.d = []; this.m = M.id(); this.st = []; this.c = [1, 1, 1]; this.locked = 0; this.e = nextEdge(); }
    push() { this.st.push(this.m); return this; }
    pop() { this.m = this.st.pop(); return this; }
    at(x, y, z) { this.m = M.mul(this.m, M.t(x, y, z)); return this; }
    rx(a) { this.m = M.mul(this.m, M.rx(a)); return this; }
    ry(a) { this.m = M.mul(this.m, M.ry(a)); return this; }
    rz(a) { this.m = M.mul(this.m, M.rz(a)); return this; }
    sc(x, y = x, z = x) { this.m = M.mul(this.m, M.s(x, y, z)); return this; }
    col(h) { this.c = typeof h === 'string' ? hex(h) : h; return this; }
    /** everything drawn inside fn shares one ink id: no lines between the pieces */
    fuse(fn) { this.e = nextEdge(); this.locked++; fn(this); this.locked--; return this; }
    begin() { if (!this.locked) this.e = nextEdge(); }
    tri(P, N, U) {
        const m = this.m;
        const cf = [
            m[5] * m[10] - m[6] * m[9], m[6] * m[8] - m[4] * m[10], m[4] * m[9] - m[5] * m[8],
            m[2] * m[9] - m[1] * m[10], m[0] * m[10] - m[2] * m[8], m[1] * m[8] - m[0] * m[9],
            m[1] * m[6] - m[2] * m[5], m[2] * m[4] - m[0] * m[6], m[0] * m[5] - m[1] * m[4]
        ];
        for (let i = 0; i < 3; i++) {
            const p = P[i], n = N[i], u = U ? U[i] : [0, 0];
            const nn = V.norm([cf[0] * n[0] + cf[3] * n[1] + cf[6] * n[2], cf[1] * n[0] + cf[4] * n[1] + cf[7] * n[2], cf[2] * n[0] + cf[5] * n[1] + cf[8] * n[2]]);
            this.d.push(
                m[0] * p[0] + m[4] * p[1] + m[8] * p[2] + m[12], m[1] * p[0] + m[5] * p[1] + m[9] * p[2] + m[13], m[2] * p[0] + m[6] * p[1] + m[10] * p[2] + m[14],
                nn[0], nn[1], nn[2], u[0], u[1], this.c[0], this.c[1], this.c[2], this.e);
        }
    }
    /** a b c d counter-clockwise from the bottom left; uv v runs downwards */
    quad(a, b, c, d, uv = [0, 0, 1, 1], begin = true) {
        if (begin) this.begin();
        const n = V.norm(V.cross(V.sub(b, a), V.sub(d, a))), N = [n, n, n], [u0, v0, u1, v1] = uv;
        this.tri([a, b, c], N, [[u0, v1], [u1, v1], [u1, v0]]);
        this.tri([a, c, d], N, [[u0, v1], [u1, v0], [u0, v0]]);
        return this;
    }
    /** x z are the centre, y is the bottom */
    box(x, y, z, w, h, d) {
        this.begin();
        const a = x - w / 2, b = x + w / 2, e = y + h, f = z - d / 2, g = z + d / 2, q = (...p) => this.quad(...p, undefined, false);
        q([a, y, g], [b, y, g], [b, e, g], [a, e, g]); q([b, y, f], [a, y, f], [a, e, f], [b, e, f]);
        q([b, y, g], [b, y, f], [b, e, f], [b, e, g]); q([a, y, f], [a, y, g], [a, e, g], [a, e, f]);
        q([a, e, g], [b, e, g], [b, e, f], [a, e, f]); q([a, y, f], [b, y, f], [b, y, g], [a, y, g]);
        return this;
    }
    cyl(x, y, z, r0, h, r1 = r0, seg = 20, top = true, bottom = true) {
        this.begin();
        const sl = (r0 - r1) / h;
        for (let i = 0; i < seg; i++) {
            const a = i / seg * TAU, b = (i + 1) / seg * TAU, ca = Math.cos(a), sa = Math.sin(a), cb = Math.cos(b), sb = Math.sin(b);
            const A = [x + ca * r0, y, z - sa * r0], B = [x + cb * r0, y, z - sb * r0], C = [x + cb * r1, y + h, z - sb * r1], D = [x + ca * r1, y + h, z - sa * r1];
            const na = V.norm([ca, sl, -sa]), nb = V.norm([cb, sl, -sb]), u0 = i / seg, u1 = (i + 1) / seg;
            this.tri([A, B, C], [na, nb, nb], [[u0, 1], [u1, 1], [u1, 0]]); this.tri([A, C, D], [na, nb, na], [[u0, 1], [u1, 0], [u0, 0]]);
            if (top && r1) this.tri([[x, y + h, z], D, C], [[0, 1, 0], [0, 1, 0], [0, 1, 0]], [[.5, .5], [.5 + ca / 2, .5 - sa / 2], [.5 + cb / 2, .5 - sb / 2]]);
            if (bottom && r0) this.tri([[x, y, z], B, A], [[0, -1, 0], [0, -1, 0], [0, -1, 0]]);
        }
        return this;
    }
    ball(x, y, z, r, ry = r, rz = r, seg = 18) {
        this.begin();
        const rows = Math.ceil(seg * .6), p = (i, j) => {
            const a = i / seg * TAU, b = j / rows * Math.PI, n = [Math.sin(b) * Math.sin(a), Math.cos(b), Math.sin(b) * Math.cos(a)];
            return { p: [x + n[0] * r, y + n[1] * ry, z + n[2] * rz], n: V.norm([n[0] / r, n[1] / ry, n[2] / rz]), u: [i / seg, j / rows] };
        };
        for (let j = 0; j < rows; j++) for (let i = 0; i < seg; i++) {
            const a = p(i, j + 1), b = p(i + 1, j + 1), c = p(i + 1, j), d = p(i, j);
            if (j < rows - 1) this.tri([a.p, b.p, c.p], [a.n, b.n, c.n], [a.u, b.u, c.u]);
            if (j) this.tri([a.p, c.p, d.p], [a.n, c.n, d.n], [a.u, c.u, d.u]);
        }
        return this;
    }
    /** profile [[r, y], …] from bottom to top, turned around the y axis */
    lathe(x, y, z, prof, seg = 22) {
        this.begin();
        for (let k = 0; k < prof.length - 1; k++) {
            const [r0, y0] = prof[k], [r1, y1] = prof[k + 1], n = V.norm([y1 - y0, r0 - r1, 0]);
            for (let i = 0; i < seg; i++) {
                const a = i / seg * TAU, b = (i + 1) / seg * TAU, P = (r, h, t) => [x + Math.cos(t) * r, y + h, z - Math.sin(t) * r], N = t => [n[0] * Math.cos(t), n[1], -n[0] * Math.sin(t)];
                const A = P(r0, y0, a), B = P(r0, y0, b), C = P(r1, y1, b), D = P(r1, y1, a);
                if (r0) this.tri([A, B, C], [N(a), N(b), N(b)]);
                if (r1) this.tri([A, C, D], [N(a), N(b), N(a)]);
            }
        }
        return this;
    }
    /** ring lying in the xy plane */
    ring(x, y, z, R, r, a0 = 0, a1 = TAU, seg = 28, tseg = 10) {
        this.begin();
        const P = (i, j) => {
            const a = a0 + (a1 - a0) * i / seg, b = j / tseg * TAU, n = [Math.cos(a) * Math.cos(b), Math.sin(a) * Math.cos(b), Math.sin(b)];
            return [[x + Math.cos(a) * R + n[0] * r, y + Math.sin(a) * R + n[1] * r, z + n[2] * r], n];
        };
        for (let i = 0; i < seg; i++) for (let j = 0; j < tseg; j++) {
            const a = P(i, j), b = P(i + 1, j), c = P(i + 1, j + 1), d = P(i, j + 1);
            this.tri([a[0], b[0], c[0]], [a[1], b[1], c[1]]); this.tri([a[0], c[0], d[0]], [a[1], c[1], d[1]]);
        }
        return this;
    }
    /** a smooth sheet from f(u, v) → [x, y, z]; col(u, v) may paint it, normals come from the shape itself */
    grid(f, nu, nv, { uv = null, col = null, flip = 1 } = {}) {
        this.begin();
        const e = 1e-3, vert = (i, j) => {
            const u = i / nu, v = j / nv, u0 = Math.max(0, u - e), u1 = Math.min(1, u + e), v0 = Math.max(0, v - e), v1 = Math.min(1, v + e);
            const n = V.cross(V.sub(f(u1, v), f(u0, v)), V.sub(f(u, v1), f(u, v0)));
            return { p: f(u, v), n: V.mul(V.norm(n), flip), u: uv ? uv(u, v) : [u, v] };
        };
        const rows = Array.from({ length: nu + 1 }, (_, i) => Array.from({ length: nv + 1 }, (_, j) => vert(i, j)));
        for (let i = 0; i < nu; i++) for (let j = 0; j < nv; j++) {
            const a = rows[i][j], b = rows[i + 1][j], c = rows[i + 1][j + 1], d = rows[i][j + 1];
            if (col) this.col(col((i + .5) / nu, (j + .5) / nv));
            this.tri([a.p, b.p, c.p], [a.n, b.n, c.n], [a.u, b.u, c.u]); this.tri([a.p, c.p, d.p], [a.n, c.n, d.n], [a.u, c.u, d.u]);
        }
        return this;
    }
    /** a gabled roof: ridge runs along x */
    roof(x, y, z, w, h, d) {
        const a = x - w / 2, b = x + w / 2, f = z - d / 2, g = z + d / 2; this.begin();
        this.quad([a, y, g], [b, y, g], [b, y + h, z], [a, y + h, z], undefined, false); this.quad([b, y, f], [a, y, f], [a, y + h, z], [b, y + h, z], undefined, false);
        [[a, -1], [b, 1]].forEach(([k, s]) => this.tri([[k, y, f], [k, y, g], [k, y + h, z]], [[s, 0, 0], [s, 0, 0], [s, 0, 0]]));
        return this;
    }
    tube(pts, r, seg = 7) {
        this.begin();
        const rings = pts.map((p, i) => {
            const t = V.norm(V.sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)]));
            const s = V.norm(V.cross(t, Math.abs(t[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), u = V.cross(s, t);
            const rr = typeof r === 'function' ? r(i / (pts.length - 1)) : r;
            return Array.from({ length: seg + 1 }, (_, k) => {
                const a = k / seg * TAU, n = V.add(V.mul(s, Math.cos(a)), V.mul(u, Math.sin(a)));
                return [V.add(p, V.mul(n, rr)), n];
            });
        });
        for (let i = 0; i < rings.length - 1; i++) for (let k = 0; k < seg; k++) {
            const a = rings[i][k], b = rings[i][k + 1], c = rings[i + 1][k + 1], d = rings[i + 1][k];
            this.tri([a[0], c[0], b[0]], [a[1], c[1], b[1]]); this.tri([a[0], d[0], c[0]], [a[1], d[1], c[1]]);
        }
        return this;
    }
    /** a flat outline (xy, counter-clockwise) pushed out along z, centred on z = 0 */
    slab(poly, depth, smooth = false) {
        this.begin();
        const n = poly.length, h = depth / 2;
        const xs = poly.map(p => p[0]), ys = poly.map(p => p[1]), x0 = Math.min(...xs), y0 = Math.min(...ys), w = Math.max(...xs) - x0, H = Math.max(...ys) - y0;
        const uv = p => [(p[0] - x0) / w, 1 - (p[1] - y0) / H];
        for (const [a, b, c] of ears(poly)) {
            this.tri([[...a, h], [...b, h], [...c, h]], [[0, 0, 1], [0, 0, 1], [0, 0, 1]], [uv(a), uv(b), uv(c)]);
            this.tri([[...a, -h], [...c, -h], [...b, -h]], [[0, 0, -1], [0, 0, -1], [0, 0, -1]], [uv(a), uv(c), uv(b)]);
        }
        const en = poly.map((p, i) => { const q = poly[(i + 1) % n]; return V.norm([q[1] - p[1], p[0] - q[0], 0]); });
        for (let i = 0; i < n; i++) {
            const p = poly[i], q = poly[(i + 1) % n];
            const n0 = smooth ? V.norm(V.add(en[i], en[(i + n - 1) % n])) : en[i], n1 = smooth ? V.norm(V.add(en[i], en[(i + 1) % n])) : en[i];
            this.tri([[...p, h], [...p, -h], [...q, -h]], [n0, n0, n1]); this.tri([[...p, h], [...q, -h], [...q, h]], [n0, n1, n1]);
        }
        return this;
    }
    /** subdivided sheet in the xy plane, top edge at y, for things that wave */
    cloth(x, y, z, w, h, nx = 12, ny = 8) {
        this.begin();
        for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) {
            const u0 = i / nx, u1 = (i + 1) / nx, v0 = j / ny, v1 = (j + 1) / ny, X = u => x + (u - .5) * w, Y = v => y - v * h;
            this.quad([X(u0), Y(v1), z], [X(u1), Y(v1), z], [X(u1), Y(v0), z], [X(u0), Y(v0), z], [u0, v0, u1, v1], false);
        }
        return this;
    }
}
const cross2 = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
function ears(poly) {
    const p = poly.slice(), out = [];
    let guard = 0;
    while (p.length > 3 && guard++ < 2000) {
        for (let i = 0; i < p.length; i++) {
            const a = p[(i + p.length - 1) % p.length], b = p[i], c = p[(i + 1) % p.length];
            if (cross2(a, b, c) <= 1e-9) { if (Math.abs(cross2(a, b, c)) <= 1e-9) { p.splice(i, 1); break; } continue; }
            if (p.some(q => q !== a && q !== b && q !== c && cross2(a, b, q) >= 0 && cross2(b, c, q) >= 0 && cross2(c, a, q) >= 0)) continue;
            out.push([a, b, c]); p.splice(i, 1); break;
        }
    }
    if (p.length === 3) out.push(p);
    return out;
}
export const rrect = (w, h, r, n = 5) => {
    const o = [];
    [[1, 1, 0], [-1, 1, 1], [-1, -1, 2], [1, -1, 3]].forEach(([sx, sy, k]) => {
        for (let i = 0; i <= n; i++) { const a = (k + i / n) * Math.PI / 2; o.push([sx * (w / 2 - r) + Math.cos(a) * r, sy * (h / 2 - r) + Math.sin(a) * r]); }
    });
    return o;
};
export const circle = (r, n = 24, ry = r) => Array.from({ length: n }, (_, i) => [Math.cos(i / n * TAU) * r, Math.sin(i / n * TAU) * ry]);

