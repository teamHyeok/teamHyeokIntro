// All geometry in logical CSS pixels. Bake the horizon once per layout.
const pi = Math.PI,
    tau = 2 * pi,
    { abs, min, max, cos, sin, sqrt, pow } = Math;
const clamp = (x, a = 0, b = 1) => max(a, min(b, x)),
    lerp = (a, b, u) => a + (b - a) * u;
function random(seed) {
    let s = seed >>> 0;
    return () => (s = (Math.imul(1664525, s) + 1013904223) >>> 0) / 4294967296;
}
function grad(g, y, y2, ...colors) {
    let f = g.createLinearGradient(0, y, 0, y2);
    colors.forEach((col, i) => f.addColorStop(i / (colors.length - 1), col));
    return f;
}
function dot(g, x, y, r, c) {
    g.fillStyle = c;
    g.beginPath();
    g.arc(x, y, r, 0, tau);
    g.fill();
}
function aura(g, x, y, r, hue) {
    const c = g.createRadialGradient(x, y, 0, x, y, r);
    c.addColorStop(0, hue + 'c0');
    c.addColorStop(0.26, hue + '4a');
    c.addColorStop(1, hue + '00');
    g.fillStyle = c;
    g.fillRect(x - r, y - r, r * 2, r * 2);
}
function shape(g, c, pts) {
    g.fillStyle = c;
    g.beginPath();
    for (let p of pts) g.lineTo(p[0], p[1]);
    g.closePath();
    g.fill();
}
function shine(g, x, y, r, col) {
    g.fillStyle = col;
    g.beginPath();
    g.moveTo(x - r * 0.71, y);
    g.quadraticCurveTo(x, y, x, y - r);
    g.quadraticCurveTo(x, y, x + r * 0.71, y);
    g.quadraticCurveTo(x, y, x, y + r);
    g.quadraticCurveTo(x, y, x - r * 0.71, y);
    g.fill();
}
function layer(w, h, d) {
    let c = document.createElement('canvas');
    c.width = Math.ceil(w * d);
    c.height = Math.ceil(h * d);
    let g = c.getContext('2d');
    g.scale(d, d);
    return g;
}
function landscape(w, h, d, mode) {
    const g = layer(w, h, d),
        r = random(1202),
        unit = min(w, h * 1.7),
        hor = h * (mode === 2 ? 0.39 : 0.476);
    let moon = w * (mode === 2 ? 0.256 : 0.752),
        my = hor * (w < h ? 0.744 : 0.725),
        R = clamp(unit * 0.051, min(27, hor * 0.145), 90);
    g.fillStyle = grad(g, 0, hor, '#060e22', '#15274b', '#4b4b80', '#ab6f98', '#fb9983', '#ffda97');
    g.fillRect(0, 0, w, hor + 1);
    g.save();
    g.globalCompositeOperation = 'screen';
    aura(g, moon, my, hor * 1.19, '#ac522e');
    g.restore();
    // Blue shadows give the last warm light on the horizon room to breathe.
    const horizonLight = g.createLinearGradient(0, 0, w, 0);
    horizonLight.addColorStop(0, '#0d1a467a');
    horizonLight.addColorStop(moon / w, '#13204a00');
    horizonLight.addColorStop(1, '#19255061');
    g.fillStyle = horizonLight;
    g.fillRect(0, 0, w, hor);
    // Drifts of stars, with a denser curved band.
    let stars = [];
    for (let i = 0; i < Math.floor((w * hor) / 505); i++) {
        let x = r() * w,
            y = r() * hor * 0.86,
            a = r();
        if (i % 3 === 0) y = hor * (0.67 - (0.75 * x) / w + 0.22 * (r() + r() - 1));
        if (y < 0 || Math.hypot(moon - x, my - y) < R * 1.1) continue;
        g.globalAlpha = 0.15 + a * 0.6;
        if (a > 0.964 && Math.abs(x - w * 0.5) > w * 0.14) {
            stars.push([x, y, 1.3 + r() * 3]);
            aura(g, x, y, 6, '#dfb0ad');
            shine(g, x, y, 1.5 + r() * 3, '#fff7db');
        } else dot(g, x, y, r() * 0.78 + 0.12, '#fffae8');
    }
    g.globalAlpha = 1;
    // Warm, backlit ribbons of cloud over the ridges.
    for (let i = 0; i < 39; i++) {
        let x = (r() * 1.4 - 0.2) * w,
            y = hor * (0.46 + r() * 0.47),
            m = unit * (0.015 + r() * 0.213),
            s = m * (0.018 + r() * 0.095);
        if (abs(x - moon) < R * 1.9 && abs(y - my) < R * 1.3) continue;
        let pts = [],
            p = r() * 10;
        for (let j = 0; j < 60; j++) {
            let q = j / 59,
                u = sin(q * pi),
                k = 0.6 + 0.2 * sin(q * 12 + p) + 0.16 * cos(q * 30) + r() * 0.08;
            pts.push([x + m * q, y - u * k * s - 0.04 * m * q]);
        }
        for (let j = 59; j >= 0; j--) {
            let q = j / 59;
            pts.push([x + m * q, y + sin(pi * q) * s * 0.11 - 0.04 * m * q]);
        }
        g.globalAlpha = 0.16 + r() * 0.31;
        shape(g, grad(g, y - s, y, '#ffcd9b', '#cb7796', '#4a3778'), pts);
    }
    g.globalAlpha = 1;
    aura(g, moon, my, R * 3.8, '#feae6a');
    aura(g, moon, my, R * 1.6, '#ffe8af');
    dot(g, moon, my, R, grad(g, my - R, my + R, '#fffcee', '#ffe8ba', '#ffb878'));
    g.save();
    g.clip();
    for (let i = 0; i < 130; i++)
        dot(g, moon + R * (r() * 2 - 1), my + R * (r() * 2 - 1), R * r() * 0.15, '#f3a4740c');
    g.restore();
    for (let i = 0; i < 8; i++) {
        let y = my + R * (r() * 0.74 + 0.45);
        g.fillStyle = '#ffca8c91';
        g.fillRect(moon + R * (r() * 2 - 2), y, R * (r() * 1.9 + 0.6), r() * 2);
    }
    // Warm haze against cool, distant ridges.
    aura(g, moon, hor, R * 3.2, '#ffad72');
    // Open water.
    g.fillStyle = grad(g, hor, h, '#e6949c', '#524879', '#263661', '#12274c', '#0a203e', '#08172e', '#070e22');
    g.fillRect(0, hor, w, h - hor);
    for (let i = 0; i < 4; i++) {
        let a = [],
            ph = r() * 6;
        for (let x = -5; x < w + 6; x += 2) {
            let u = x / w;
            let f =
                abs(u - 0.59) +
                0.083 * sin(16 * u + ph) +
                0.05 * cos(43 * u + ph) +
                0.016 * cos(u * 131) +
                r() * 0.009;
            let y = hor - (f * (0.57 - i * 0.06) + 0.038 - i * 0.077) * min(hor, w * 0.55);
            y = min(hor + 0.7 + i * 0.003 * h, y);
            a.push([x, y]);
        }
        const ridge = grad(
            g,
            hor * 0.61,
            hor,
            ...[
                ['#884a7d', '#dc7e83'],
                ['#583568', '#8b5272'],
                ['#312a56', '#493a69'],
                ['#1c2146', '#29264d'],
            ][i],
        );
        shape(g, ridge, [...a, [w + 5, hor + 1], [-5, hor + 1]]);
    }
    const village = (side) => {
        g.save();
        if (side) {
            g.translate(w, 0);
            g.scale(-1, 1);
        }
        let n = side ? 0.126 : 0.282,
            L = w * n,
            D = clamp(min(w / 1180, h / 550), 0.58, 1.4);
        for (let row = 0; row < 4; row++) {
            for (let x = -12; x < L; x += D * (5 + r() * 14)) {
                const a = 1 - x / L,
                    y = hor - ((3 - row) * 10 * D * a + D * 5) + 3 * r(),
                    tw = (r() * 0.55 + 0.48) * D * 14,
                    th = D * (3 + 12 * r()) * (0.57 + 0.53 * a);
                const color = ['#553660', '#342b56', '#251e44', '#181a3d'][row];
                g.fillStyle = color;
                g.fillRect(x, y - th, tw, hor - y + th + 1);
                shape(g, color, [
                    [x - 1, y - th],
                    [x + tw * 0.5, y - th - 5 * D],
                    [x + tw + 1, y - th],
                ]);
                g.fillStyle = '#bc6064';
                g.fillRect(x, y - th, tw * 0.9, 1);
                for (let k = 0; k < 4; k++)
                    if (r() > 0.55) {
                        let xx = x + tw * (0.19 + (k % 2) * 0.45),
                            yy = y - th + D * 2 + (k >> 1) * D * 4;
                        if (yy > hor - 1) continue;
                        g.fillStyle = r() < 0.7 ? '#ffc781' : '#fc8d63';
                        g.fillRect(xx, yy, D * 1.32, D * 2.1);
                        if (r() > 0.47) aura(g, xx, yy, 6 * D, '#f77448');
                    }
            }
        }
        g.fillStyle = '#151834';
        g.fillRect(0, hor - 1, L + 3 * D, 3);
        g.restore();
    };
    village(0);
    village(1);
    let bx = w * 0.244,
        by = hor - 1,
        S = clamp(min(w / 970, h / 730), 0.64, 1.43);
    g.save();
    g.translate(bx, by);
    g.scale(S, S);
    shape(g, '#191836', [
        [-29, 1],
        [-15, -7],
        [-4, -11],
        [12, -7],
        [30, 1],
    ]);
    shape(g, grad(g, -67, 0, '#ffeac4', '#ae6081'), [
        [-9, -4],
        [-5, -59],
        [5, -59],
        [9, -4],
    ]);
    for (let k = 0; k < 3; k++)
        shape(g, '#823149', [
            [-6 - k, -55 + k * 17],
            [6 + k, -58 + k * 17],
            [6 + k, -51 + k * 17],
            [-6 - k, -48 + k * 17],
        ]);
    g.fillStyle = '#252247';
    g.fillRect(-9, -60, 18, 4);
    g.fillRect(-7, -69, 14, 10);
    shape(g, '#251631', [
        [-9, -69],
        [0, -77],
        [9, -69],
    ]);
    g.fillRect(-0.5, -81, 1, 8);
    g.fillStyle = '#ffe39c';
    g.fillRect(-5, -68, 10, 8);
    aura(g, 0, -64, 17, '#ffbe70');
    dot(g, 0, -64, 2, '#fff8cf');
    g.restore();
    // Mirror strips of the skyline, offset with depth so the reflections break up.
    // Use a shallow copy instead of repeatedly copying the full-size canvas.
    const band = hor * 0.4;
    const coast = layer(w, band, d);
    coast.drawImage(g.canvas, 0, (hor - band) * d, w * d, band * d, 0, 0, w, band);
    const slip = random(6501);
    for (let k = 0; k < band; k += 1.4) {
        const z = k / band;
        const shift = (slip() - 0.5) * (4 + z * 54);
        const y = Math.max(0, band - k - 2);
        g.globalAlpha = 0.66 * (1 - z) ** 1.5;
        g.drawImage(coast.canvas, 0, y * d, w * d, 1.9 * d, shift, hor + 0.5 + k * 0.62, w, 1.45);
    }
    g.globalAlpha = 1;
    g.save();
    g.translate(moon, hor);
    g.scale(0.65, 1.7);
    g.globalAlpha = 0.68;
    aura(g, 0, 1, R * 2.5, '#ffab68');
    g.restore();
    // The broken reflection of moonlight and the lights on the quay.
    let glints = [];
    for (let i = 0; i < w * 0.84; i++) {
        let u = r(),
            z = pow(r(), 1.65),
            x = w * u,
            y = hor + (h - hor) * z;
        const v = abs(x - moon) / (R * (0.43 + z * 1.68)),
            gold = v < r() * 1.98 && z < 0.83;
        let light = abs(u - 0.244) < 0.024 || (u < 0.31 && r() > 0.8) || (u > 0.87 && r() > 0.7);
        let len = (r() + 0.15) * (3 + z * 37);
        g.fillStyle = gold ? '#ffdda14d' : light ? '#e69aac38' : '#28215442';
        g.fillRect(x, y, len, 0.35 + z * 1.3);
        if (i % 6 === 0) glints.push([x, y, len, gold, r() * 7]);
    }
    for (let i = 0; i < 360; i++) {
        let u = pow(r(), 2),
            x = moon + (r() + r() - 1) * (R * (0.88 + u * 1.99)),
            y = hor + u * (h - hor) * 0.7;
        g.globalAlpha = (1 - u) * (0.28 + r() * 0.65);
        g.fillStyle = r() > 0.55 ? '#ffedb5' : '#ffac75';
        g.fillRect(x, y, (r() + 0.04) * (7 + u * 24), (0.45 + u) * (0.48 + r()));
    }
    g.globalAlpha = 1;
    // A stippled wash breaks up the bands of colour on large displays.
    const grain = layer(144, 144, 1);
    const pixels = grain.createImageData(144, 144);
    for (let k = 0; k < pixels.data.length; k += 4) {
        const value = slip() < 0.5 ? 0 : 255;
        pixels.data[k] = pixels.data[k + 1] = pixels.data[k + 2] = value;
        pixels.data[k + 3] = Math.floor(slip() * 9);
    }
    grain.putImageData(pixels, 0, 0);
    g.fillStyle = g.createPattern(grain.canvas, 'repeat');
    g.fillRect(0, 0, w, h);
    // Shade only the perimeter for legibility.
    g.fillStyle = grad(g, 0, hor * 0.76, '#060d21ac', '#1014315a', '#1a0b3800');
    g.fillRect(0, 0, w, hor * 0.76);
    g.fillStyle = grad(g, h * 0.64, h, '#070e2400', '#070e24e8');
    g.fillRect(0, h * 0.64, w, h * 0.36);
    return (c, t) => {
        c.drawImage(g.canvas, 0, 0, w, h);
        for (let [x, y, o] of stars) {
            c.globalAlpha = 0.53 + 0.44 * sin(t * 1.35 + x);
            shine(c, x, y, o, '#fff6e0');
        }
        for (let [x, y, l, gold, phase] of glints) {
            c.globalAlpha = (gold ? 0.6 : 0.21) * (0.53 + 0.45 * sin(t * 1.29 + phase));
            c.fillStyle = gold ? '#ffe7bc' : '#b4affc';
            c.fillRect(x + 4 * sin(phase + t * 0.5), y, l * (0.9 + 0.24 * cos(phase + t)), 1);
        }
        c.globalAlpha = 1;
        c.save();
        c.translate(bx, by - 64 * S);
        let length = (0.1 + 0.22 * cos(t * 0.39)) * w;
        const beam = c.createLinearGradient(0, 0, length || 1, 0);
        beam.addColorStop(0, '#ffefbf8f');
        beam.addColorStop(1, '#ffefa900');
        shape(c, beam, [
            [0, -2],
            [length, -abs(length) * 0.17],
            [length, abs(length) * 0.02],
            [0, 2],
        ]);
        c.restore();
    };
}
// Waterline origin. The sails, mast, hull and lanterns move in one frame.
// The water follows only the horizontal projection of the boat.
function paintShip(ctx, x, y, width, t, ghost = false) {
    if (!(width > 0)) return;
    const c = ctx,
        sin = Math.sin,
        tau = 2 * Math.PI,
        scale = width / 200;
    const brass = ghost ? '#acfff3' : '#efa54b',
        gold = ghost ? '#e3fff9' : '#ffe6a0',
        ink = ghost ? '#328e9b' : '#161832',
        rope = ghost ? '#82dbd8' : '#46283c',
        red = ghost ? '#74edda' : '#cb3644',
        warm = ghost ? '#bdfff8' : '#ffbf68',
        ivory = ghost ? '#eefffc' : '#fffade',
        navy = ghost ? '#38abac' : '#242645';
    const wind = sin(t * 1.57) + 0.28 * sin(t * 2.9),
        roll = 0.018 * sin(t * 1.27),
        lift = 1.22 * sin(t * 1.7) + 0.38 * sin(t * 2.67);
    const set = (shape, fill, edge, weight) => {
        if (fill) {
            c.fillStyle = fill;
            c.fill(shape);
        }
        if (edge) {
            c.lineWidth = weight;
            c.strokeStyle = edge;
            c.stroke(shape);
        }
    };
    const path = (d, fill, edge, weight = 1) => set(new Path2D(d), fill, edge, weight);
    const line = (d, color, weight) => path(d, null, color, weight);
    function disk(px, py, r, fill, edge, w = 1) {
        const p = new Path2D();
        p.arc(px, py, r, 0, tau);
        set(p, fill, edge, w);
    }
    function wash(x1, y1, x2, y2, a, b, d) {
        const g = c.createLinearGradient(x1, y1, x2, y2);
        g.addColorStop(0, a);
        g.addColorStop(0.6, b);
        g.addColorStop(1, d);
        return g;
    }
    function glow(px, py, r, alpha) {
        const g = c.createRadialGradient(px, py, 0, px, py, r);
        g.addColorStop(0, ghost ? '#6efbf9' : '#ffd77f');
        g.addColorStop(0.34, ghost ? '#78fffc77' : '#ff982677');
        g.addColorStop(1, ghost ? '#42c8d100' : '#ff782400');
        c.save();
        c.globalAlpha *= alpha;
        c.fillStyle = g;
        c.fillRect(px - r, py - r, r * 2, r * 2);
        c.restore();
    }
    function lantern(px, py) {
        c.save();
        c.translate(px, py);
        c.rotate(-roll + 0.04 * sin(t * 1.96 + px));
        line('M0 -13V-6', ink, 1.3);
        path('M-6 -4L0 -9 6 -4 4 6H-4Z', ink, brass, 1);
        path('M-3.9 -3H3.9L2.7 4.4H-2.7Z', warm);
        glow(0, 0, 22, 0.77 + 0.12 * sin(t * 2.3 + px));
        disk(0, 0.2, 2.8, ivory);
        line('M-3 6H3', gold, 1.4);
        c.restore();
    }
    c.save();
    c.translate(x, y);
    c.scale(scale, scale);
    c.lineJoin = 'round';
    c.lineCap = 'round';
    const opacity = c.globalAlpha;
    // Scatter the sail, flag, and lantern colours between dark troughs.
    for (let i = 0; i < 20; i++) {
        const k = i / 20,
            yy = 2 + i * 2.72,
            shift = 4 * sin(t * 2.2 + i * 3.56) + k * 6 * sin(i * 4.1 - t);
        c.globalAlpha = opacity * (ghost ? 0.4 : 0.57) * (1 - k) ** 1.4;
        c.fillStyle = i < 3 ? ink : i % 7 === 0 ? red : ivory;
        c.fillRect(shift - 55 + k * 24, yy, 33 + 19 * sin(i * 5.6 + t), 1.2);
        c.fillRect(shift + 9, yy, 26 + 16 * sin(i * 2.7 - t), 1.1);
        c.fillStyle = i % 3 ? warm : ivory;
        const spread = 5 + 8 * k + 5 * (1 + sin(t * 2 + i * 2.2));
        for (const side of [-85, 72]) c.fillRect(side + shift - spread * 0.5, yy + 0.5, spread, 1.9);
    }
    c.globalAlpha = opacity * (ghost ? 0.58 : 1);
    c.translate(0, lift);
    c.rotate(roll);
    if (ghost) glow(-7, -82, 99, 0.24);
    // Standing rigging and raked mast.
    line('M-91 -33Q-57 -98 -13 -181Q43 -110 95 -39M-54 -29L-11 -151L43 -20', rope, 1.25);
    line('M-6 -22L-13 -198', ink, 4.5);
    line('M-4.6 -22L-11.7 -198', brass, 1.65);
    line('M-18 -173L-7 -174M-16 -168L-7 -169', brass, 2);
    // Loose swallowtail pennant.
    const f = 3.4 * sin(2.4 * t);
    path(
        `M-13 -196C-30 -201 -39 ${-184 - f} -68 ${-190 + f}L-55 ${-181 + f}L-70 ${-174 + f}C-42 ${-168 - f} -34 -186 -13 -181Z`,
        red,
        brass,
        1.15,
    );
    line(`M-16 -193Q-27 -197 -40 ${-188 - f * 0.4}`, gold, 1.1);
    disk(-13, -199, 3, gold);
    // The staysail catches warm light along its luff.
    const jib = wash(2, -108, 65, -66, ghost ? '#80e8df' : '#c09a87', ivory, ghost ? '#94ecdd' : '#edc397');
    path(`M-6 -161Q${11 + wind * 3} -74 8 -39Q38 -53 77 -49Q${43 + wind * 3} -90 -6 -161Z`, jib, brass, 1.9);
    path(`M-6 -161Q${11 + wind * 3} -74 8 -39L14 -42Q${15 + wind * 3} -81 -6 -161Z`, red);
    line(
        `M3 -132Q${25 + wind * 2} -72 28 -51M16 -114Q${36 + wind} -77 48 -54M12 -46Q36 -57 71 -53`,
        ghost ? '#219697' : '#c69769',
        0.85,
    );
    path('M26 -84L29 -75 37 -73 30 -70 30 -62 26 -70 19 -72 26 -75Z', brass);
    // Gaff mainsail with stitched reef lines.
    line('M-68 -139L-11 -167M-82 -49L-6 -38', ink, 4.2);
    line('M-68 -140L-11 -168M-82 -50L-6 -39', brass, 1.5);
    const cloth = wash(
        -83,
        -102,
        -8,
        -102,
        ghost ? '#7ce9d6' : '#ecae80',
        ivory,
        ghost ? '#96f4e5' : '#e7c197',
    );
    const billow = -58 + 2.45 * wind;
    path(`M-63 -140L-13 -164Q${-4 + wind * 2} -102 -9 -42L-79 -52Q${billow} -92 -63 -140Z`, cloth, brass, 1.7);
    path(`M-63 -140Q${billow} -92 -79 -52L-70 -51Q${billow + 6} -92 -59 -142Z`, red);
    line(
        `M-48 -145Q${-40 + wind * 2} -95 -54 -54M-33 -151Q${-25 + wind * 2} -96 -30 -50`,
        ghost ? '#54beba' : '#d5b189',
        0.9,
    );
    line('M-60 -135L-16 -156M-70 -57L-13 -49', brass, 1.6);
    // Brass compass rose, a wheeling petrel and a red sun.
    c.save();
    c.translate(-36 + wind, -97);
    c.rotate(-0.105);
    disk(0, 0, 19, null, brass, 1.65);
    disk(0, 0, 16, null, brass, 0.8);
    for (let i = 0; i < 8; i++) {
        c.rotate(tau / 8);
        line('M0 -16V-22', brass, 1.8);
    }
    disk(2, -3, 9, red);
    path(
        'M-27 -13Q-8 -12 -2 -3L3 -6 10 -6 5 -3Q12 -11 28 -10L15 -5 20 -5 9 0Q3 0 -1 8L-7 17 -6 8 -14 11 -4 2Q-17 0 -22 -6L-14 -5Z',
        navy,
        ivory,
        1.1,
    );
    c.restore();
    // Sprit, raised stern cabin, gilded bulwarks and keel.
    line('M42 -22L98 -41', ink, 4);
    line('M42 -24L98 -43', brass, 1.5);
    line('M94 -39L69 -12M-14 -163L21 -25M-59 -32L-80 -51', rope, 1.2);
    path('M-81 -27L-83 -42 -52 -39 -47 -24Z', navy, brass, 1.6);
    path('M-87 -41L-79 -48 -56 -46 -47 -38Z', red, brass, 1.4);
    for (let i = 0; i < 3; i++) path('M' + (-78 + i * 9) + ' -38l6 .7v6l-6 -.7Z', warm);
    line('M-86 -29L-90 -60H-80M64 -24L69 -59H79', ink, 2.4);
    line('M-90 -59H-80M69 -58H79', gold, 1.2);
    path(
        'M-94 -35Q-5 -11 86 -36Q76 -10 50 -1Q-10 4 -64 -2Q-85 -9 -94 -35Z',
        wash(0, -32, 0, 1, navy, ink, ghost ? '#378fa7' : '#49253a'),
        brass,
        1.7,
    );
    path('M-89 -28Q-4 -6 81 -30L75 -22Q-5 -4 -85 -20Z', red);
    line('M-92 -34Q-2 -10 85 -35M-86 -20Q-4 0 75 -22', brass, 1.9);
    line('M-85 -32Q-6 -12 79 -34', gold, 1.05);
    for (let i = -3; i <= 3; i++) {
        const px = i * 19,
            py = -8.9 - i * i * 0.63;
        disk(px, py, 2.4, brass);
        disk(px, py, 1.32, ivory);
    }
    path('M57 -14Q82 -27 82 -43L88 -48 95 -45 88 -42Q86 -27 57 -14Z', brass, gold, 1);
    lantern(-81, -46);
    lantern(78, -45);
    c.restore();
}

export { landscape, paintShip, aura, shine, dot, shape, grad, clamp, lerp };
