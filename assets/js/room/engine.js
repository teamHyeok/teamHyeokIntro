/**
 * engine.js — the small WebGL2 renderer behind the 옥탑방 on the home page.
 *
 * No library: geometry is built from code (Builder), drawn flat with halftone
 * shadows into a G-buffer, and an ink line is drawn wherever the object id,
 * the normal or the depth changes. The same buffer tells us which object is
 * under the pointer.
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

/* ---------- shaders ---------- */
const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec3 aC; layout(location=4) in float aE;
uniform mat4 uVP, uM; uniform vec4 uWave; uniform float uT;
out vec3 vP; out vec3 vN; out vec2 vU; out vec3 vC; flat out float vE;
void main(){
  vec3 p=aP;
  if(uWave.x!=0.){ float k=uWave.w>.5?aU.y:aU.x; p.z+=uWave.x*k*sin((aU.x+aU.y*.4)*uWave.y-uT*uWave.z); p.x+=uWave.x*.25*k*sin(uT*uWave.z*.7+aU.y*3.); }
  vec4 w=uM*vec4(p,1.); vP=w.xyz;
  vN=mat3(uM)*aN; vU=aU; vC=aC; vE=aE; gl_Position=uVP*w;
}`;
const FS = `#version 300 es
precision highp float; precision highp sampler2DShadow;
in vec3 vP; in vec3 vN; in vec2 vU; in vec3 vC; flat in float vE;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform sampler2D uTex; uniform sampler2DShadow uS0, uS1; uniform mat4 uSM0, uSM1;
uniform float uHasTex, uPick, uEmis, uKind, uCell, uLamp, uNight, uT; uniform vec3 uTint, uEye;
uniform vec3 uLampPos, uLampCol, uSunDir, uSunCol, uAmbIn, uAmbOut, uNeonCol, uFog;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float q(float x){
  vec2 p=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/uCell; float r=length(fract(p)-.5)*1.42;
  float t=clamp((x-.14)/.36,-.2,1.2); return smoothstep(-.16,.16,t-r);
}
float sh(sampler2DShadow s, mat4 m, vec3 p, float bias){
  vec4 c=m*vec4(p,1.); if(c.w<=0.) return 1.; vec3 a=c.xyz/c.w*.5+.5;
  if(a.x<.002||a.y<.002||a.x>.998||a.y>.998||a.z>1.) return -1.;
  vec2 t=1./vec2(textureSize(s,0)); float r=0.;
  for(int i=0;i<4;i++){ vec2 o=vec2(float(i&1)-.5,float(i>>1)-.5)*1.6; r+=texture(s,vec3(a.xy+o*t,a.z-bias)); }
  return r*.25;
}
vec2 oct(vec3 n){ n/=abs(n.x)+abs(n.y)+abs(n.z); vec2 s=vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return (n.z>=0.?n.xy:(1.-abs(n.yx))*s)*.5+.5; }
void main(){
  vec3 base=vC*uTint;
  if(uHasTex>.5){ vec4 t=texture(uTex,vU); if(t.a<.5) discard; base*=t.rgb; }
  vec3 N=normalize(vN); if(!gl_FrontFacing) N=-N;
  float em=uEmis, edge=vE;
  if(uKind>.5){ // the city: windows come from the world position
    if(abs(N.y)<.5){
      vec2 w=vec2(abs(N.x)>.5?vP.z:vP.x,vP.y)/vec2(1.25,1.5); vec2 c=floor(w), f=fract(w);
      if(f.x>.22&&f.x<.78&&f.y>.3&&f.y<.78){
        float h=hash(c+floor(vE)); vec3 dark=mix(vec3(.36,.45,.55),vec3(.07,.09,.17),uNight);
        if(uNight>.5&&h>.62){ base=h>.93?vec3(.62,.86,.95):vec3(.98,.78,.4); em=1.; } else base=dark;
      }
    }
  }
  bool inside=vP.x<3.02&&vP.x>-3.02&&abs(vP.z)<2.62&&vP.y<2.52&&vP.y>-.02;
  vec3 p=vP+N*.018;
  vec3 L=uLampPos-p; float d=length(L); L/=d;
  float s0=sh(uS0,uSM0,p,.00022); if(s0<0.) s0=inside?1.:0.;
  float lamp=max(dot(N,L)*.75+.25*step(0.,dot(N,L)),0.)*s0*1.5/(1.+.16*d*d)*uLamp;
  float s1=sh(uS1,uSM1,p,.0011); if(s1<0.) s1=inside?0.:1.;
  float sun=max(dot(N,uSunDir),0.)*s1*1.25;
  vec3 K=vec3(3.6,3.3,0.)-p; float kd=length(K); float neon=inside?0.:max(dot(N,K/kd)*.7+.3,0.)*2.1/(1.+.14*kd*kd);
  vec3 li=(inside?uAmbIn:uAmbOut)+uLampCol*q(lamp)+uSunCol*q(sun)+uNeonCol*q(neon);
  vec3 col=mix(base*li,base,em);
  float far=length(vP-uEye); col=mix(col,uFog,(1.-em*.7)*smoothstep(14.,70.,far)*.85);
  o0=vec4(col,1.); o1=vec4(oct(N),edge/255.,uPick/255.);
}`;
const VS_SH = `#version 300 es
layout(location=0) in vec3 aP; layout(location=2) in vec2 aU; uniform mat4 uVP,uM; uniform vec4 uWave; uniform float uT;
void main(){ vec3 p=aP; if(uWave.x!=0.){ float k=uWave.w>.5?aU.y:aU.x; p.z+=uWave.x*k*sin((aU.x+aU.y*.4)*uWave.y-uT*uWave.z); } gl_Position=uVP*uM*vec4(p,1.); }`;
const FS_SH = `#version 300 es
precision mediump float; void main(){}`;
const VS_Q = `#version 300 es
out vec2 vQ; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); vQ=p; gl_Position=vec4(p*2.-1.,0.,1.); }`;
const FS_Q = `#version 300 es
precision highp float; in vec2 vQ; out vec4 o;
uniform sampler2D uC,uG,uD; uniform mat4 uIVP; uniform vec2 uRes; uniform vec3 uEye,uTop,uHor,uInk,uAcc,uMoonDir;
uniform float uT,uHover,uPx,uNight,uMood,uFlash,uParty,uPartyYaw,uCell,uStill;
float hash(vec2 p){ return fract(sin(dot(p,vec2(12.9898,78.233)))*43758.5453); }
float noise(vec2 p){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(hash(i),hash(i+vec2(1,0)),f.x),mix(hash(i+vec2(0,1)),hash(i+vec2(1,1)),f.x),f.y); }
vec3 dec(vec2 e){ e=e*2.-1.; vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x>=0.?1.:-1.,n.y>=0.?1.:-1.); return normalize(n); }
float lin(float z){ return .05*160./(160.-z*(160.-.05)); }
float dots(float t){ vec2 p=mat2(.7071,-.7071,.7071,.7071)*gl_FragCoord.xy/uCell; return smoothstep(-.16,.16,t-length(fract(p)-.5)*1.42); }
vec3 sky(vec3 r){
  float h=clamp(r.y*1.7+.06,0.,1.); vec3 c=mix(uHor,mix(uHor,uTop,.5),dots(h*3.-.1)); c=mix(c,uTop,dots(h*2.2-.75));
  if(uNight>.5){
    vec2 g=vec2(atan(r.z,r.x)*16.,r.y*19.); vec2 i=floor(g); vec2 f=fract(g)-.5; float k=hash(i);
    if(k>.86&&r.y>.05){ vec2 o=(vec2(hash(i+3.),hash(i+7.))-.5)*.6; float tw=.6+.4*sin(uT*2.+k*60.); c=mix(c,vec3(1.,.97,.86),step(length(f-o),.05*tw)); }
  } else {
    vec2 g=vec2(atan(r.z,r.x)*2.6+uT*.006,r.y*7.); vec2 g2=vec2(atan(-r.z,-r.x)*2.6+uT*.006+40.,g.y); float hx=smoothstep(-.35,.35,r.x/max(length(r.xz),.001)); float n=mix(noise(g2)*.6+noise(g2*2.3)*.3+noise(g2*5.)*.12,noise(g)*.6+noise(g*2.3)*.3+noise(g*5.)*.12,hx); float m=step(.6,n)*step(.08,r.y);
    c=mix(c,vec3(1.),m); c=mix(c,uTop*.96+.04,step(.6,n)*step(n,.625)*step(.08,r.y)*.5);
  }
  float md=dot(r,uMoonDir); float mr=.9987;
  if(md>mr-.00022) c=uInk; if(md>mr){ c=uNight>.5?vec3(1.,.95,.72):vec3(1.,.86,.3); if(uNight>.5&&dot(r,normalize(uMoonDir+vec3(.008,.015,.036)))>mr) c=vec3(.93,.84,.55); }
  if(uParty>0.) for(int i=0;i<7;i++){
    float fi=float(i), t=uT*.7+fi*.37, c0=floor(t), a=fract(t);
    float yaw=uParty>1.5?uPartyYaw+(hash(vec2(c0+4.,fi))-.5)*1.1:(fi+hash(vec2(c0+4.,fi)))*.8976; float el=uParty>1.5?.17+hash(vec2(fi,c0))*.16:.22+hash(vec2(fi,c0))*.34;
    vec3 d=vec3(sin(yaw)*cos(el),sin(el),-cos(yaw)*cos(el)), rt=vec3(cos(yaw),0.,sin(yaw)), up=cross(rt,d); vec3 v=r-d; float l=length(v), ra=.02+a*.11; float an=atan(dot(v,up),dot(v,rt));
    float sp=step(.55,abs(cos(an*7.))); float on=step(l,ra)*step(ra*mix(.2,.78,a),l)*sp*step(a,.86);
    vec3 fc=i%3==0?uAcc:(i%3==1?vec3(1.,.45,.36):vec3(.45,.9,1.)); c=mix(c,fc,on);
  }
  return c;
}
void main(){
  vec2 px=1./uRes, uv=gl_FragCoord.xy*px;
  float tick=floor(uT*5.)*(1.-uStill);
  vec2 wob=(vec2(noise(gl_FragCoord.xy/(26.*uPx)+tick*7.1),noise(gl_FragCoord.xy/(26.*uPx)+tick*3.7+40.))-.5)*1.7*uPx*px;
  vec2 e=uv+wob; float z0=texture(uD,e).r, d0=lin(z0); vec4 g0=texture(uG,e);
  float rad=uPx*mix(1.25,.7,smoothstep(3.,14.,d0)), ink=0., hov=0.;
  vec3 n0=dec(g0.rg);
  for(int i=0;i<8;i++){
    float a=float(i)*.7854+.39; vec2 dv=vec2(cos(a),sin(a));
    vec2 s=e+dv*rad*px; vec4 g=texture(uG,s); float dz=lin(texture(uD,s).r);
    float k=step(.5/255.,abs(g.b-g0.b)); k=max(k,step(dot(n0,dec(g.rg)),.8)); k=max(k,step(.16*min(d0,dz)+.02,abs(dz-d0))*step(min(d0,dz),40.));
    ink+=k;
    if(uHover>0.){ vec4 h=texture(uG,e+dv*3.4*uPx*px); hov=max(hov,abs(step(abs(h.a*255.-uHover),.5)-step(abs(g0.a*255.-uHover),.5))); }
  }
  ink=smoothstep(.5,3.6,ink);
  float far=smoothstep(12.,60.,d0); ink*=1.-far*.75;
  vec3 c;
  if(texture(uD,uv).r>=.99999){ vec4 w=uIVP*vec4(uv*2.-1.,1.,1.); c=sky(normalize(w.xyz/w.w-uEye)); }
  else c=texture(uC,uv).rgb;
  if(uHover>0.&&abs(g0.a*255.-uHover)<.5) c=mix(c,vec3(1.),.10);
  c=mix(c,uInk,ink*.94);
  c=mix(c,uAcc,hov);
  float gr=hash(floor(gl_FragCoord.xy/uPx)+tick)-.5; c+=gr*.035;
  if(uMood>.5){ float l=dot(c,vec3(.3,.59,.11));
    if(uMood<1.5) c=mix(c,vec3(l)*vec3(1.2,.92,.86),.3)*1.08+vec3(.05,.0,.015);
    else if(uMood<2.5) c=mix(c,vec3(l)*vec3(.74,1.,1.2),.5);
    else if(uMood<3.5) c=vec3(smoothstep(.02,.92,l));
    else if(uMood<4.5) c=mix(c,vec3(l),.35)*vec3(1.1,.93,1.)+vec3(.09,.03,.07);
    else c=mix(c,vec3(l),.2)*vec3(.9,1.04,.86)+vec3(.05,.07,.02);
    vec2 v=uv-.5; c*=1.-dot(v,v)*.55; c+=gr*.09; }
  c=mix(c,vec3(1.),uFlash);
  o=vec4(c,1.);
}`;

/* ---------- renderer ---------- */
export class Engine {
    constructor(canvas) {
        const gl = canvas.getContext('webgl2', { antialias: false, alpha: false, powerPreference: 'high-performance' });
        if (!gl) throw new Error('webgl2');
        this.canvas = canvas; this.gl = gl; this.nodes = []; this.scale = 1;
        this.pG = this.prog(VS, FS); this.pS = this.prog(VS_SH, FS_SH); this.pQ = this.prog(VS_Q, FS_Q);
        this.sm = [2048, 2048].map(n => this.shadow(n));
        this.white = this.texture(document.createElement('canvas'), true);
        this.vaoQ = gl.createVertexArray();
        this.env = {};
    }
    prog(v, f) {
        const gl = this.gl, p = gl.createProgram();
        for (const [t, s] of [[gl.VERTEX_SHADER, v], [gl.FRAGMENT_SHADER, f]]) {
            const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o);
            if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o));
            gl.attachShader(p, o);
        }
        gl.linkProgram(p);
        if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(p));
        const u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS);
        for (let i = 0; i < n; i++) { const a = gl.getActiveUniform(p, i); u[a.name] = gl.getUniformLocation(p, a.name); }
        return { p, u };
    }
    shadow(n) {
        const gl = this.gl, t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t);
        gl.texStorage2D(gl.TEXTURE_2D, 1, gl.DEPTH_COMPONENT24, n, n);
        for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR], [gl.TEXTURE_COMPARE_MODE, gl.COMPARE_REF_TO_TEXTURE], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
        const f = gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, f);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, t, 0);
        gl.drawBuffers([gl.NONE]); gl.readBuffer(gl.NONE);
        return { t, f, n };
    }
    texture(canvas, plain) {
        const gl = this.gl, t = gl.createTexture();
        const up = () => {
            gl.bindTexture(gl.TEXTURE_2D, t);
            if (plain) { gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255])); gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.NEAREST); return; }
            gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, canvas);
            gl.generateMipmap(gl.TEXTURE_2D);
            gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR);
            const x = gl.getExtension('EXT_texture_filter_anisotropic'); if (x) gl.texParameterf(gl.TEXTURE_2D, x.TEXTURE_MAX_ANISOTROPY_EXT, 8);
        };
        up();
        return { t, up };
    }
    mesh(builder) {
        const gl = this.gl, vao = gl.createVertexArray(), b = gl.createBuffer(), d = new Float32Array(builder.d);
        gl.bindVertexArray(vao); gl.bindBuffer(gl.ARRAY_BUFFER, b); gl.bufferData(gl.ARRAY_BUFFER, d, gl.STATIC_DRAW);
        let o = 0; [3, 3, 2, 3, 1].forEach((n, i) => { gl.enableVertexAttribArray(i); gl.vertexAttribPointer(i, n, gl.FLOAT, false, STRIDE * 4, o); o += n * 4; });
        gl.bindVertexArray(null);
        return { vao, n: d.length / STRIDE };
    }
    /** fn(builder) draws the shape; opts: tex pick emis wave parent pos rot scale cast kind tint */
    add(fn, opts = {}) {
        const b = new Builder(); if (fn) fn(b);
        const n = Object.assign({ pos: [0, 0, 0], rot: [0, 0, 0], scale: [1, 1, 1], tint: [1, 1, 1], pick: 0, emis: 0, wave: null, cast: true, vis: true, kind: 0, parent: null, tex: null }, opts, { mesh: b.d.length ? this.mesh(b) : null });
        if (n.parent && !opts.pick) n.pick = n.parent.pick;
        this.nodes.push(n); return n;
    }
    resize(w, h) {
        const gl = this.gl; w = Math.max(2, Math.round(w)); h = Math.max(2, Math.round(h));
        if (this.w === w && this.h === h) return;
        this.w = this.canvas.width = w; this.h = this.canvas.height = h;
        (this.gt || []).forEach(t => gl.deleteTexture(t));
        const mk = (fmt) => { const t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); gl.texStorage2D(gl.TEXTURE_2D, 1, fmt, w, h); for (const k of [gl.TEXTURE_MIN_FILTER, gl.TEXTURE_MAG_FILTER]) gl.texParameteri(gl.TEXTURE_2D, k, gl.NEAREST); for (const k of [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T]) gl.texParameteri(gl.TEXTURE_2D, k, gl.CLAMP_TO_EDGE); return t; };
        this.gt = [mk(gl.RGBA8), mk(gl.RGBA8), mk(gl.DEPTH_COMPONENT24)];
        this.fb = this.fb || gl.createFramebuffer(); gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, this.gt[0], 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT1, gl.TEXTURE_2D, this.gt[1], 0);
        gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.TEXTURE_2D, this.gt[2], 0);
        gl.drawBuffers([gl.COLOR_ATTACHMENT0, gl.COLOR_ATTACHMENT1]);
    }
    world(n) {
        if (n._f === this.frame) return n._w;
        let m = M.t(...n.pos);
        if (n.rot[1]) m = M.mul(m, M.ry(n.rot[1])); if (n.rot[0]) m = M.mul(m, M.rx(n.rot[0])); if (n.rot[2]) m = M.mul(m, M.rz(n.rot[2]));
        if (n.scale[0] !== 1 || n.scale[1] !== 1 || n.scale[2] !== 1) m = M.mul(m, M.s(...n.scale));
        n._f = this.frame; return (n._w = n.parent ? M.mul(this.world(n.parent), m) : m);
    }
    shown(n) { for (; n; n = n.parent) if (!n.vis) return false; return true; }
    /** which object is within `r` css pixels of x, y (0 = none) */
    pickAt(x, y, r = 0) {
        const gl = this.gl, k = this.w / this.canvas.clientWidth, R = Math.round(r * k), n = R * 2 + 1;
        const X = Math.round(x * k) - R, Y = this.h - Math.round(y * k) - R, buf = new Uint8Array(n * n * 4);
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.readBuffer(gl.COLOR_ATTACHMENT1);
        gl.readPixels(X, Y, n, n, gl.RGBA, gl.UNSIGNED_BYTE, buf);
        let best = 0, bd = 1e9;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const p = buf[(j * n + i) * 4 + 3], d = (i - R) ** 2 + (j - R) ** 2; if (p && d < bd) { bd = d; best = p; } }
        return best;
    }
    render(cam, t) {
        const gl = this.gl, E = this.env; this.frame = (this.frame || 0) + 1;
        const list = this.nodes.filter(n => n.mesh && this.shown(n));
        gl.enable(gl.DEPTH_TEST); gl.disable(gl.BLEND); gl.disable(gl.CULL_FACE);
        // shadows
        const lp = E.lampPos, sd = E.sunDir;
        const s0 = M.mul(M.persp(2.62, 1, .12, 14), M.look(lp, [lp[0], 0, lp[2]], [1, 0, 0]));
        const c = [3.2, 1, 0], s1 = M.mul(M.ortho(9.5, 1, 40), M.look(V.add(c, V.mul(sd, 20)), c));
        gl.useProgram(this.pS.p); gl.uniform1f(this.pS.u.uT, t);
        [s0, s1].forEach((m, i) => {
            gl.bindFramebuffer(gl.FRAMEBUFFER, this.sm[i].f); gl.viewport(0, 0, this.sm[i].n, this.sm[i].n); gl.clear(gl.DEPTH_BUFFER_BIT);
            if (i === 0 && !E.lamp) return;
            gl.uniformMatrix4fv(this.pS.u.uVP, false, m);
            for (const n of list) { if (!n.cast || n.kind) continue; gl.uniformMatrix4fv(this.pS.u.uM, false, this.world(n)); gl.uniform4fv(this.pS.u.uWave, n.wave || [0, 0, 0, 0]); gl.bindVertexArray(n.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, n.mesh.n); }
        });
        // g-buffer
        const u = this.pG.u, css = this.w / this.canvas.clientWidth;
        gl.bindFramebuffer(gl.FRAMEBUFFER, this.fb); gl.viewport(0, 0, this.w, this.h); gl.clearColor(0, 0, 0, 0); gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        gl.useProgram(this.pG.p);
        const cell = Math.max(2.4, 2.9 * css);
        gl.uniformMatrix4fv(u.uVP, false, cam.vp); gl.uniformMatrix4fv(u.uSM0, false, s0); gl.uniformMatrix4fv(u.uSM1, false, s1);
        gl.uniform1i(u.uTex, 0); gl.uniform1i(u.uS0, 1); gl.uniform1i(u.uS1, 2);
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, this.sm[0].t); gl.activeTexture(gl.TEXTURE2); gl.bindTexture(gl.TEXTURE_2D, this.sm[1].t); gl.activeTexture(gl.TEXTURE0);
        for (const [k, v] of [['uLampPos', lp], ['uLampCol', E.lampCol], ['uSunDir', sd], ['uSunCol', E.sunCol], ['uAmbIn', E.ambIn], ['uAmbOut', E.ambOut], ['uNeonCol', E.neon], ['uFog', E.fog], ['uEye', cam.eye]]) gl.uniform3fv(u[k], v);
        gl.uniform1f(u.uCell, cell); gl.uniform1f(u.uLamp, E.lamp); gl.uniform1f(u.uNight, E.night); gl.uniform1f(u.uT, t);
        for (const n of list) {
            gl.uniformMatrix4fv(u.uM, false, this.world(n)); gl.uniform4fv(u.uWave, n.wave || [0, 0, 0, 0]); gl.uniform3fv(u.uTint, n.tint);
            gl.uniform1f(u.uHasTex, n.tex ? 1 : 0); gl.uniform1f(u.uPick, n.pick); gl.uniform1f(u.uEmis, n.emis); gl.uniform1f(u.uKind, n.kind);
            gl.bindTexture(gl.TEXTURE_2D, (n.tex || this.white).t); gl.bindVertexArray(n.mesh.vao); gl.drawArrays(gl.TRIANGLES, 0, n.mesh.n);
        }
        // ink
        const w = this.pQ.u; gl.bindFramebuffer(gl.FRAMEBUFFER, null); gl.viewport(0, 0, this.w, this.h); gl.disable(gl.DEPTH_TEST); gl.useProgram(this.pQ.p); gl.bindVertexArray(this.vaoQ);
        this.gt.forEach((x, i) => { gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, x); }); gl.activeTexture(gl.TEXTURE0);
        gl.uniform1i(w.uC, 0); gl.uniform1i(w.uG, 1); gl.uniform1i(w.uD, 2);
        gl.uniformMatrix4fv(w.uIVP, false, M.inv(cam.vp)); gl.uniform2f(w.uRes, this.w, this.h);
        for (const [k, v] of [['uEye', cam.eye], ['uTop', E.top], ['uHor', E.hor], ['uInk', E.ink], ['uAcc', E.acc], ['uMoonDir', E.moon]]) gl.uniform3fv(w[k], v);
        for (const [k, v] of [['uT', t], ['uHover', this.hover || 0], ['uPx', css], ['uNight', E.night], ['uMood', E.mood || 0], ['uFlash', E.flash || 0], ['uParty', E.party || 0], ['uPartyYaw', E.partyYaw || 0], ['uCell', cell], ['uStill', E.still ? 1 : 0]]) gl.uniform1f(w[k], v);
        gl.drawArrays(gl.TRIANGLES, 0, 3); gl.bindVertexArray(null);
    }
}
