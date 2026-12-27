/** The journal is a reverse angle on the same ship and sea as the voyage. */
import { Builder, M, V } from '../assets/js/sea/geom.js';
import { Renderer } from '../assets/js/sea/render.js?v=quay1';
import { buildWorld, positionParts } from '../assets/js/sea/world.js?v=quay1';
import { PALETTES } from '../assets/js/sea/sky.js';

const { sin, cos, min, max } = Math;
const horizon = .404, altitude = 32;
const brass = [1.46,.93,.38], amber = [2.3,1.57,.7];

function lantern(blue) {
    const b = new Builder();
    const rim = blue ? [1.16,1.86,2] : brass;
    const paper = blue ? [[.3,.57,1.2],[.52,1,1.8],[.99,1.68,2.2]] :
        [[1.76,.56,.28],[2.2,1.27,.39],[2.4,1.96,1.25]];
    b.fuse(() => {
        b.col('#652743').cyl(0,-1,0,7.1,3.8,9.8,12)
            .col(rim).cyl(0,2.8,0,10,.84,10,12)
            .col(paper[0]).lathe(0,0,0,[[4,3.5],[6.4,5],[6.85,6.4]],14)
            .col(paper[1]).cyl(0,6.4,0,6.85,2,7,14,false,false)
            .col(paper[2]).cyl(0,8.4,0,7,4.2,7,14,false,false)
            .col(paper[1]).lathe(0,0,0,[[7,12.6],[6.5,15],[5,16.6]],14)
            .col(paper[0]).cyl(0,16.6,0,5,1,4,14)
            .col('#722944').cyl(0,17,0,5.3,1.7,4.4,12)
            .col(rim).cyl(0,18.7,0,3.9,.8,3.6,12);
    });
    return b;
}

// Stagger the roofs up the slope, with window light on both faces of the bay.
function quay(side) {
    const b = new Builder();
    let seed = 57 + side;
    const rand = () => (seed = seed * 16807 % 2147483647) / 2147483647;
    const plaster = ['#abc4ed','#b97773','#6073b7','#866fac','#dfa46a'];
    const roofs = ['#892f47','#402857','#273166','#69264f'];
    for (let row=0; row<3; row++) {
        let x = row * 37 + (side < 0 ? 26 : 7);
        const z = -row * 22, floor = 3 + row * 11;
        b.col('#30223c').box(side * (x+220), -4, z, 452, floor+4, 23);
        while (x < 455) {
            const w = 10 + rand()*9, levels = 1 + Math.floor(rand()*3);
            const top = levels * 6 + 3;
            b.push().at(side*(x+w/2),floor,z+rand()*3).ry((rand()-.5)*.4);
            b.fuse(() => {
                b.col(plaster[Math.floor(rand()*5)]).box(0,0,0,w,top,12)
                    .col(roofs[Math.floor(rand()*4)]).roof(0,top,0,w+2,5+rand()*6,14);
                if (rand()>.55) b.col('#774950').box(w*.3,top,-1,2,9,2);
                const n = w>15 ? 3 : 2;
                for(let j=0;j<levels;j++) for(let i=0;i<n;i++){
                    const l = ((i+.5)/n-.5)*w-1.2, y = 2+6*j;
                    if(rand()>.32) b.col(rand()>.23 ? amber : [2,1,.4])
                        .quad([l,y,6.14],[l+2.8,y,6.14],[l+2.8,y+3,6.14],[l,y+3,6.14]);
                }
            });
            b.pop();
            x += w+.8;
        }
    }
    // A low sea wall, individual breakwater rocks and filaments along the quay.
    b.col('#342443').box(side*225,-3,13,450,5.5,5);
    for(let i=-3;i<70;i++) {
        const x=side*i*6.4, z=14+rand()*7;
        const r=3+rand()*5;
        b.col(rand()>.4?'#483255':'#775467').cyl(x,-3,z,r,r*.64+1.2,r*.55,6);
    }
    for(let i=0;i<40;i++) {
        const x=side*(18+11*i), h=i%2 ? 7.2 : 5;
        b.col('#35223c').cyl(x,2,17,.72,h,.62,6)
            .col(i%3 ? amber : [2,1,.43]).cyl(x,2+h,17,1.5,2.9,1.3,6);
    }
    // Wind-shaped pines climb the ridge behind the houses.
    b.col('#2b2551').box(side*251,-3,-74,356,34,17);
    for(let i=0;i<44;i++) {
        const x = side*(80+rand()*310), y = 16+rand()*13, height = 10+rand()*25;
        b.push().at(x,y,-74).rz((rand()-.5)*.18).col(rand()>.55?'#192250':'#283564');
        b.fuse(() => {
            for(let j=0;j<3;j++) b.cyl(0,height*j*.25,0,height*(.23-.045*j),height*.54,.1,6);
        });
        b.pop();
    }
    if (side < 0) {
        // The old clock tower rises above the receding row of roofs.
        b.push().at(-111,0,-28);
        b.col('#9385a8').box(0,0,0,14,61,13).col('#592641').box(0,57,0,16,1.6,14)
            .col('#312145').cyl(0,61,0,12,18,.66,4).col(brass).cyl(0,79,0,.48,6,.44,6)
            .col(amber).ball(0,53,6.6,3.9,3.9,.46,10);
        b.col('#392e5e').box(0,53,7.2,.83,2.8,.6).box(.83,53,7.2,1.9,.65,.6).pop();
        b.col('#392e5e').cyl(0,-4,0,26,8,19,12);
        for (let i=0; i<5; i++) b.col(i%2 ? '#b91c3b' : '#ffebe1')
            .cyl(0,4+i*9,0,8-.56*i,9,8-.56*(i+1),16);
        b.col('#452550').cyl(0,49,0,6.5,2,8,14)
            .col(brass).cyl(0,51,0,8,.85,8,14)
            .col([2.55,2.1,1.14]).cyl(0,51.85,0,4.3,7,4.3,12)
            .col('#8b2c50').cyl(0,58.85,0,7.2,6,.8,14)
            .col(brass).cyl(0,64.8,0,.7,4,.5,8);
    }
    return b;
}

function hills(layer) {
    const b = new Builder();
    b.col(['#33336b','#77529b','#bb73a1'][layer]);
    // The ridges slope toward the channel under the moon.
    const peak = u => {
        const k = u*14+layer*8.4;
        const coast = min(1,Math.abs(u-.674+sin(layer*4)*.055)*3.1);
        return .148 + coast*(.47+.195*sin(k)+.085*sin(2.54*k)+.036*cos(6*k)
            +.019*sin(14*k)+.01*cos(38*k)+.007*sin(55*k));
    };
    b.grid((u,v)=>[u-.5,peak(u)*v-.12,0],460,1);
    return b;
}

// The floats are reflected on the overlay. Fragments from the quay and the
// moored ship sit on the water, so wave crests naturally break up the light.
// z is a fraction of camera distance. Shorten each row towards the eye.
function reflections(harbour) {
    const b = new Builder();
    const count = harbour ? 25 : 1;
    for (let i=0;i<count;i++) {
        const x = harbour && i ? 14*i+15 : 0;
        const steps = harbour ? (i ? 11 : 24) : 14;
        for(let j=0;j<steps;j++) {
            const u = j/steps, wave = sin(14*i+8*j);
            const z = harbour ? .048 + (.13+sin(i)*.045)*u : .019 + .066*u;
            const a = (harbour ? x+3*wave : .8*wave)*(1-z);
            const r = (harbour ? 11 : 2.6)*(1.2-.72*u+.26*sin(i+12*j));
            const d = harbour ? .0095 : .004;
            const f = (harbour && !i ? 1.38 : 1)*(1-.72*u);
            b.col([f,f*(.48+.14*wave),f*.22])
                .quad([a-r,0,z+d],[a+r,0,z+d],[a+r,0,z-d],[a-r,0,z-d]);
        }
    }
    return b;
}
function onWater(x,z,span) {
    // Shear towards the eye to keep a source and its reflection aligned.
    return [span,0,0,0, 0,1,0,0, -x,0,-z,0, x,.013,z,1];
}

export async function createOcean(canvas, invalidate) {
    const R = new Renderer(canvas, {small:true, defer:true});
    await R.ready;
    const build = buildWorld(R, [], 0, true);
    let step;
    do step = build.next(); while (!step.done);
    const {me,petrel,parts} = step.value;
    const ship = parts.slice();
    Promise.all([petrel,R.stormReady]).then(invalidate);
    function add(b, opts={}) {
        const part = {g:R.mesh(b), m:M.id(), ...opts};
        parts.push(part);
        return part;
    }
    const ridges = [add(hills(0),{keep:.44}), add(hills(1),{keep:.22}), add(hills(2))];
    const left = add(quay(-1), {keep:.59}), right = add(quay(1), {keep:.58});
    const halo = add(new Builder().col([1,.64,.22]).quad([-28,27,6],[28,27,6],[28,83,6],[-28,83,6]), {alpha:-.86});
    const beam = add(new Builder().col([2,1.8,1.33]).quad([0,53,5],[178,39,5],[178,87,5],[0,57,5]), {alpha:.23});
    // Pool light on the two quays and in the water below the tower.
    const townGlow = new Builder();
    for (let i=0;i<30;i++) {
        const x=25+i*12, y=16+12*sin(i*7), r=i%2 ? 13 : 19;
        townGlow.col(i%3 ? [1,.46,.17] : [1,.71,.3])
            .quad([x-r,y-r,25],[x+r,y-r,25],[x+r,y+r,25],[x-r,y+r,25]);
    }
    const glowL = add(townGlow,{alpha:-.54}), glowR = {...glowL};
    parts.push(glowR);
    const streaks = add(reflections(true), {alpha:-.89});
    const opposite = {...streaks}, aft = add(reflections(false),{alpha:-.94});
    const waist = {...aft}, bow = {...aft};
    parts.push(opposite,waist,bow);
    const mist = add(new Builder().col([.84,.42,.3]).quad([-.8,-.1,0],[.8,-.1,0],[.8,.1,0],[-.8,.1,0]),{alpha:-.3});
    const amberLamp = R.mesh(lantern(false)), blueLamp = R.mesh(lantern(true));
    const floats = [];
    const pal = {...PALETTES.dusk, sea:.26, fog:.00122, shade:[.59,.54,.78]};
    const cam = { eye:[0,altitude,0], dir:[0,0,-1], oy:2*horizon-1 };
    // No underway wake for the journal's stationary side view.
    const boats = { ships:[0,0,1,0,0,0,1,0,0,0,1,0], shipSizes:new Float32Array(12) };
    let focal;
    function resize(w,h) {
        R.displaySize = null;
        // Match the renderer’s DPR ceiling. On 1x displays draw above native
        // resolution to retain the thin stays and rigging on the small ship.
        const pixels = max(1,w*h);
        const ratio = min(2, window.devicePixelRatio || 1, Math.sqrt(3600000/pixels));
        R.scale = min(max(1,1.38/ratio), Math.sqrt(1900000/pixels)/ratio);
        focal = max(h*.685,w*.49);
        cam.fov = 2*Math.atan(h*.5/focal);
        pal.moonR = min(.089*h,.115*w)/focal;
        for (let i=0;i<3;i++) {
            const d = [565,890,1280][i]*focal/h;
            ridges[i].m = M.mul(M.t(0,0,-d),M.s(w*1.08*d/focal,[.119,.133,.172][i]*min(h,.906*w)*d/focal,d));
        }
        const k = altitude / (h*(.48-horizon));
        const size = k * min(h*.00168, w*.00228);
        const shore = x=>M.mul(M.t((x-.5)*w*k,0,-focal*k),M.s(size,size,size));
        halo.m = left.m = shore(.308);
        glowL.m = M.mul(left.m,M.s(-1,1,1));
        glowR.m = right.m = shore(.872);
        streaks.m = onWater(left.m[12],left.m[14],-size);
        opposite.m = onWater(right.m[12],right.m[14],size);
        const range = focal/h*502;
        mist.m = M.mul(M.t(.125*w*range/focal,0,-range),M.s(w*range/focal,502,1));
    }

    function draw({w,h,t,still,mode,lamps,sel,hover,progress,shipSize}) {
        const shown = mode === 0;
        // Invert the perspective projection on y=0 so every real lantern sits
        // directly under its DOM button, in portrait as well as landscape.
        for (let i=0;i<max(floats.length,lamps.length);i++) {
            const p = lamps[i];
            if (!floats[i]) {
                floats[i] = {m:M.id(),keep:.94};
                parts.push(floats[i]);
            }
            const q = floats[i];
            q.hide = !shown || !p || p.b.hidden;
            if(q.hide) continue;
            const grow = still ? 1 : min(1,max(0,(t-p.born)*2.7));
            if(!grow) { q.hide=true; continue; }
            const x = p.x + sin(t*.48+i*5.38)*1.25;
            const y = p.y + sin(t*1.12+i*3)*1.25 + (1-grow)*7;
            const s = p.s/18 * (sel===i ? 1.36 : hover===i ? 1.14 : 1);
            const scale = altitude / (y+6*s-h*horizon);
            const a = scale * s * grow;
            q.g = p.soon ? blueLamp : amberLamp;
            q.m = M.mul(M.t((x-w*.5)*scale,0,-focal*scale),
                M.mul(M.rz(sin(t*.95+i)*.065),M.s(a,a,a)));
        }
        const k = altitude / (h*(.76-horizon));
        const x = -.363*w*k, z = -focal*k, s = shipSize*k/25;
        const yaw = 1.025-Math.atan(.363*w/focal)+sin(t*.29)*.032;
        for(const q of ship) q.hide=!shown;
        aft.hide = waist.hide = bow.hide = !shown;
        if(shown) {
            me.m = M.mul(M.t(x,.12*sin(t*1.31),z),
                M.mul(M.ry(-yaw), M.mul(M.rz(sin(t*.92)*.024),M.s(s,s,s))));
            positionParts(ship);
            aft.m = onWater(x-12*s*sin(yaw),z+12*s*cos(yaw),s);
            waist.m = onWater(x,z,s*1.57);
            bow.m = onWater(x+10*s*sin(yaw),z-10*s*cos(yaw),s);
        }
        beam.m = M.mul(left.m,M.ry(.48*sin(t*.31)));
        const portrait = min(1,max(0,1.98-1.65*w/h));
        pal.L = V.norm([(.252+.03*portrait)*w/focal,
            (.095+.062*progress-portrait*(.013+.058*progress))*h/focal,-1]);
        pal.night = 1+.09*progress;
        for (const name of ['mid','top','low','seaA','seaB','horF','horB']) {
            pal[name] = V.mix(PALETTES.dusk[name],PALETTES.night[name],progress*.48);
        }
        R.draw({
            cam,pal,t,still,go:[0,0],giant:[6000,0,6000],warm:[w*k*3,left.m[14],96,.32],
            ...boats,
            lights:shown ? [{p:[x+5*s,8*s,z+9*s],r:24*s,c:[2.1,1.18,.55]}] : [],
            marine:[.13*progress,.14*progress,.25,t],spray:false,dots:0
        });
    }
    return {draw,resize};
}
