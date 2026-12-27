import { test } from 'node:test';
import assert from 'node:assert/strict';
import { crossing, passageSeconds, sternView } from '../assets/js/sea/passage.js';
import { commemorations } from '../assets/js/sea/progress.js';
import { plots, memories } from '../assets/js/sea/memories.js';
import { Builder } from '../assets/js/sea/geom.js';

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
