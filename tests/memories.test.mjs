import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crossing, passageSeconds, sternView } from '../assets/js/sea/passage.js';
import { commemorations } from '../assets/js/sea/progress.js';
import { plots, memories, escortFleet } from '../assets/js/sea/memories.js';
import { Builder, M } from '../assets/js/sea/geom.js';
import { distance, voyage, wrap } from '../assets/js/sea/navigation.js';

const float=(x,z,yaw,length,width,bob)=>({x,z,h:-yaw,bob});
const wave=(x,z)=>Math.sin(.14*x+.1*z)*.7;
function escorts(boat,rocks=[]){
    const ships=Array.from({length:6},()=>({foam:{}}));
    const step=escortFleet(ships,255,rocks);
    const draw=(dt=0,visible=true,still=false)=>step(dt,boat,visible,still,float,wave);
    draw();
    return {ships,draw};
}

test('an anchored turn leaves the fleet in place and an exposure freezes the curved foam',()=>{
    const nav=voyage({}),{boat}=nav;
    const {ships,draw}=escorts(boat);
    for(let i=0;i<60;i++){nav.tick(1/60);draw(1/60);}
    boat.throttle=0;
    for(let i=0;i<90;i++){nav.tick(1/60);draw(1/60);}
    const anchored=structuredClone(ships);
    assert.ok(ships.every(s=>s.foam.hide&&Math.abs(s.m.h)<.01));
    for(let i=0;i<90;i++){nav.tick(1/60,1);draw(1/60);}
    assert.ok(boat.heading>1.4);
    assert.deepEqual(ships,anchored);
    boat.throttle=2;
    for(let i=0;i<70;i++){nav.tick(1/60);draw(1/60);}
    const frame=structuredClone(ships);
    for(const s of ships){
        assert.ok(!s.foam.hide&&s.foam.alpha<0);
        for(const u of [0,.5,1]){
            const [x,y,z]=M.pt(s.foam.m,[0,u*u,u]);
            assert.ok(Math.abs(y-wave(x,z)-.14)<1e-6);
        }
    }
    draw(0,false);
    assert.ok(ships.every(s=>s.hide&&s.foam.hide));
    draw();
    assert.deepEqual(ships,frame);
    draw(0,true,true);
    assert.ok(ships.every(s=>!s.hide&&s.foam.hide&&s.m.bob===0));
});

test('each rank takes its own arc, sails bow first across south and settles on course',()=>{
    for(const hz of [15,60,120]){
        const nav=voyage({}),{boat}=nav,dt=1/hz;
        Object.assign(boat,{speed:15,throttle:2,z:-400,heading:Math.PI-.04});
        const {ships,draw}=escorts(boat);
        const angle=s=>Math.atan2(s.m.z-boat.z,s.m.x-boat.x);
        const initial=ships.map(angle);
        nav.face(wrap(boat.heading+Math.PI/2));
        for(let i=1;i<=hz*12;i++){
            const last=ships.map(s=>s.m);
            nav.tick(dt);draw(dt);
            for(const [j,{m}] of ships.entries()){
                const old=last[j],speed=distance(old,m)/dt;
                assert.ok(speed<32&&Math.abs(wrap(m.h-old.h))<3.4*dt);
                assert.ok((m.x-old.x)*Math.sin(boat.heading)-(m.z-old.z)*Math.cos(boat.heading)>=0);
                if(speed>1)assert.ok(Math.abs(wrap(Math.atan2(m.x-old.x,old.z-m.z)-m.h))<.01);
            }
            if(i===hz*2){
                const arc=ships.map((s,j)=>wrap(angle(s)-initial[j]));
                assert.ok(Math.PI/2>arc[0]&&arc[0]>arc[2]&&arc[2]>arc[4]&&arc[4]>0);
            }
        }
        assert.ok(ships.every(s=>Math.abs(wrap(s.m.h-boat.heading))<.01));
    }
});

test('a full convoy clears the moorings, keeps its berth on takeover and resumes after visits',()=>{
    const nav=voyage({harbor:{key:'harbor',x:0,z:255,reach:125},
        snobs:{key:'snobs',x:-93,z:-2,reach:66,r:48,clearance:76},
        yusulga:{key:'yusulga',x:-96,z:-283,reach:95,r:64,clearance:171}});
    const {boat}=nav;
    const {ships,draw}=escorts(boat,[{anchor:{pos:[-93,0,-2]},margin:33}]);
    for(let i=0;i<25;i++){nav.tick(1/30,-1);draw(1/30);}
    const home=structuredClone(ships);
    for(const key of ['harbor','yusulga']){
        assert.ok(nav.sail(key));
        for(let i=0;i<30*26;i++){
            if(nav.tick(1/30))break;
            draw(1/30);
            for(const [j,{m}] of ships.entries()){
                assert.ok(!ships[j].hide&&m.z<168&&distance(m,boat)>30);
                assert.ok(Math.hypot(m.x+93,m.z+2)>27);
                for(let k=0;k<j;k++)assert.ok(distance(m,ships[k].m)>12);
            }
        }
        assert.equal(boat.auto,null);
        draw(1,false);
    }
    nav.depart();draw();
    assert.deepEqual(ships,home);
    nav.sail('harbor');nav.tick(.05);draw(.05);
    nav.skip();draw(.1,false);
    nav.sail('yusulga');draw();
    assert.ok(ships.every(s=>!s.hide&&s.m.z<168));
    nav.depart();draw();
    assert.deepEqual(ships,home);
    for(const ticks of [12,87]){
        nav.sail('harbor');
        for(let i=0;i<ticks;i++){nav.tick(1/30);draw(1/30);}
        const atHelm=structuredClone(ships);
        nav.stopRoute();draw();
        assert.deepEqual(ships,atHelm);
    }
});

test('the swell reaches the bow before the stern and leaves course untouched',()=>{
    const boat=Object.freeze({x:-33,z:48,heading:.85});
    assert.equal(crossing(0).breaker,0);
    assert.ok(crossing(2.65).trim>0);
    assert.ok(crossing(2.95).lift>3);
    assert.ok(crossing(3.2).trim<0);
    for(const portrait of [true,false]){
        for(let t=0;t<=passageSeconds;t+=.05){
            const {eye,dir,fov}=sternView(boat,crossing(t),portrait);
            assert.ok(eye.every(Number.isFinite)&&fov>0);
            assert.ok(Math.abs(Math.hypot(...dir)-1)<1e-6);
        }
    }
    const end=crossing(passageSeconds);
    assert.ok(end.done&&end.lift===0&&end.cloth===1&&end.trail===0);
    const reduced=crossing(1.2,true);
    assert.ok(reduced.done&&reduced.breaker===0&&reduced.flight===0&&reduced.trim===0);
});

test('crew is distinct in the latest catalogue and anniversaries roll over in Korea',()=>{
    const log={snapshots:[{date:'2025-01-12',apps:['a']},{date:'2025-03-28',apps:['b','c']}],
        products:{a:{developers:['x']},b:{developers:['y','z']},c:{developers:['z']}}};
    const midnight=Date.parse('2026-01-11T15:00:00Z');
    assert.equal(commemorations(log,{},midnight-1).years,0);
    assert.deepEqual(commemorations(log,{firstSale:true,audienceTier:12},midnight),
        {crew:2,years:1,firstSale:true,audienceTier:9,products:2});
    assert.equal(commemorations(log,{audienceTier:-2},midnight).audienceTier,0);
});

test('each new catalogue item gets a berth beyond the original twenty',()=>{
    const list=Array.from({length:80},(_,i)=>({slug:'item'+i}));
    const preferred=list.slice(0,20).map(app=>app.slug);
    const old=plots(list.slice(0,20),preferred,255);
    for(const n of [0,1,20,21,65,80]){
        const berths=plots(list.slice(0,n),preferred,255);
        assert.equal(berths.length,n);
        assert.equal(new Set(berths.map(({x,z})=>[x,z].join(','))).size,n);
        assert.deepEqual(berths.slice(0,20),old.slice(0,n));
    }
});

test('receipt survives a stale read, follows the view, and distant lights share a mesh',async t=>{
    let resolve;
    t.mock.method(globalThis,'fetch',()=>new Promise(done=>{resolve=done;}));
    const parts=[];
    const add=(props,build)=>{
        const b=new Builder();build(b);
        const q={...props,g:{n:b.d.length},pick:0};
        parts.push(q);return q;
    };
    const sea=memories({parts,add,boats:[],HZ:255});
    sea.light(Math.PI/2);
    resolve({ok:true,json:async()=>({lights:0})});
    await new Promise(done=>setImmediate(done));
    const step=active=>sea.step(0,.01,{x:0,z:0,heading:0},'bow',1,false,()=>{},()=>0,active);
    step(true);
    assert.equal(sea.count,1);
    assert.ok(parts[0].m[12]>24);
    for(let i=1;i<200;i++)sea.light();
    step(true);
    assert.equal(parts.length,15);
    assert.equal(new Set(parts.map(p=>p.g)).size,2);
    assert.ok(parts.every(p=>p.pick===0 && !p.hide && p.m.every(Number.isFinite)));
    step(false);
    assert.ok(parts.every(p=>p.hide));
});
