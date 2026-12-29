import { test } from 'node:test';
import assert from 'node:assert/strict';
import { aimedAt, footprints, reloading } from '../assets/js/sea/island-aim.js';
import { greetDepth, piratePose } from '../assets/js/sea/frog-crew.js';
import { crabPose, strand } from '../assets/js/sea/tide-pool.js';
import { parting } from '../assets/js/sea/parting.js';
import { flight, pool, sampleFlight } from '../assets/js/sea/ribbon-fish.js';
import { Builder, M } from '../assets/js/sea/geom.js';
import { swimmer } from '../assets/js/sea/shoal.js';
import { tip } from '../assets/js/sea/shoal-life.js';

test('nearby island targets choose the closer column, with no invisible hit areas',()=>{
    const crew=[-1,0,1,2].map(x=>({on:{m:M.t(0,0,-14)},at:M.t(x,-1,0),wide:1}));
    const vp=M.persp(1,393/852,.1,4200);
    const spots=footprints(crew,vp,393,852);
    spots.forEach((s,i)=>assert.equal(aimedAt(spots,s.x,s.y-s.h*.7),i));
    assert.equal(aimedAt(spots,14,815),-1);
    const adjacent=[{x:115,y:182,w:30,h:52,visible:true},{x:132,y:182,w:30,h:57,visible:true}];
    assert.equal(aimedAt(adjacent,128,142),1);
    adjacent[1].visible=false;
    assert.equal(aimedAt(adjacent,128,142),0);
    assert.equal(reloading(3,2.2,false),false);
    assert.equal(reloading(3,2.2,true),true);
});

test('the moonlit greeting keeps the camera continuous across a second tap',()=>{
    assert.equal(greetDepth(0),0);
    assert.equal(greetDepth(2.9),1);
    assert.equal(greetDepth(5.1),0);
    for(const age of [.91,1.31,2,3.5,4.55]){
        const depth=greetDepth(age);
        assert.equal(greetDepth(0,depth),depth);
        assert.ok(Math.abs(greetDepth(.01,depth)-depth)<.001);
    }
    for(let i=0;i<3;i++){
        const still=piratePose(i,0,.4,true);
        assert.deepEqual(piratePose(i,9,3.2,true),still);
        assert.notDeepEqual(piratePose(i,9,.34,false),still);
    }
});

test('tide pool is deterministic, with a brief crowning and still-motion counterpart',()=>{
    const a=new Builder(),b=new Builder();
    strand(a);strand(b);
    assert.ok(a.d.length>0&&a.d.every(Number.isFinite));
    assert.equal(a.d.length,b.d.length);
    // The renderer assigns fresh ink IDs to each object (last lane).
    assert.ok(a.d.every((v,i)=>i%12===11||v===b.d[i]));
    assert.equal(crabPose(0,Infinity,-1,false).king,0);
    assert.equal(crabPose(8,1.6,1.6,true).king,1);
    assert.equal(crabPose(8,3.8,3.8,false).king,1);
    assert.equal(crabPose(10,6,6,false).king,0);
});

test('the silent departure leaves the original course untouched and expires',()=>{
    const boat=Object.freeze({x:4,z:8,heading:.3});
    const light=parting(boat,11);
    assert.ok(light.frame(11.8));
    assert.equal(light.frame(14.2),null);
});

test('a tap in flight may redirect only the leapers still underwater',()=>{
    const p=pool(),cam={dir:[0,0,-1]};
    const tap=(time,x)=>p.summon({time,wave:[x,-9,0,3]},cam);
    tap(1,3);
    assert.equal(p.update(1.1),true);
    const first=p.group[0].jump;
    assert.ok(first);
    for(let t=1.14;t<1.45;t+=.03)tap(t,35);
    p.update(1.49);
    assert.equal(p.group[0].jump,first);
    assert.ok(p.group[1].jump.x>26);
    assert.equal(p.group.length,6);
    assert.equal(p.update(10),false);
});

test('ribbon fish rise from and land on the moving surface with no negative time drift',()=>{
    const sea=(x,z)=>Math.cos(x+z)*.4,flow=[6,-5];
    for(let i=0;i<6;i++){
        const f=flight({x:0,z:-84,r:4,dx:.6,dz:.8},i,1);
        for(const [k,rise] of [[0,0],[.5,f.height],[1,0]]){
            const [x,y,z]=sampleFlight(f,k*f.duration,flow,sea,[]);
            assert.ok(Math.abs(x-(f.x+k*f.vx-flow[0]))<1e-6);
            assert.ok(Math.abs(y-sea(x,z)-rise)<1e-6);
        }
    }
});

test('the reusable wing transforms agree with the ray path and shader landmarks',()=>{
    const out={m:M.id()};
    for(const t of [-.3,1.22,2.68,13.3])for(let i=0;i<3;i++){
        const {m,phase,age}=swimmer(t,i,1,out);
        const x=Math.max(0,age-2.47),sign=i===0?0:i===1?-1:1;
        const u=Math.max(0,Math.min(1,(age-.47)/3.27)),s=u*u*(3-2*u),k=i?.278:1;
        const yaw=.21+.26*Math.cos(x*.52)-sign*.33,bank=.36*Math.sin(x*.6-.2)+sign*.21;
        const pitch=-.87*(1-s)+.47*Math.sin(x*.81+.32);
        const ref=M.mul(M.ry(yaw),M.mul(M.rz(bank),M.mul(M.rx(pitch),M.s(k,k,k))));
        for(let j=0;j<12;j++)assert.ok(Math.abs(ref[j]-m[j])<1e-6);
        const left=[],right=[];
        tip(left,m,phase,-1);tip(right,m,phase,1);
        const span=Math.hypot(...left.map((v,j)=>v-right[j]));
        assert.ok(span>25*k&&span<=30.001*k);
    }
});

import { stampBook } from '../assets/js/sea/passport.js';
import { guidePlate, plates } from '../assets/js/sea/pass-art.js';

test('passport imports only known impressions, with no dates or other visitor details',()=>{
    let data='["crab","crab","comment","__proto__",2026]';
    const storage={getItem:()=>data,setItem:(k,v)=>{data=v;}};
    const a=stampBook(storage,{}),b=stampBook(storage,{});
    assert.deepEqual(a.read(),['crab']);
    assert.equal(a.collect('unavailable'),false);
    assert.equal(a.collect('crab'),false);
    assert.ok(b.collect('fish'));
    assert.ok(a.collect('whale'));
    assert.equal(a.latest,'whale');
    assert.deepEqual(b.read(),['fish','whale','crab']);
    assert.deepEqual(JSON.parse(data).sort(),['crab','fish','whale']);
    assert.deepEqual(stampBook(storage,{key:true,found:true}).read(),['fish','whale','crab','key','ray']);
});

test('all illustrated clues can be discovered without storage and the ray hint follows the lighthouse',()=>{
    const blocked=()=>{throw Error('blocked');};
    const book=stampBook({getItem:blocked,setItem:blocked},{});
    for(const {id} of plates)assert.ok(book.collect(id));
    assert.equal(book.local,true);
    assert.equal(book.read().length,9);
    const ray=plates.find(p=>p.id==='ray');
    assert.match(guidePlate(ray,{}).clue,/심야 빨래방/);
    assert.equal(guidePlate(ray,{key:true}).to,'harbor');
    assert.match(guidePlate(ray,{key:true}).clue,/등대 산책길/);
    assert.equal(guidePlate(ray,{key:true,beam:true}).to,'shoal');
    assert.equal(ray.to,'shoal');
});

test('the hidden cove and its key offer a walk to the next clue before a route exists',()=>{
    const ray=plates.find(p=>p.id==='ray');
    for(const p of plates.filter(p=>p.id==='key'||p===ray)){
        const before=guidePlate(p,{});
        assert.equal(before.to,'harbor');
        assert.equal(before.trail,'ppallae-mystery');
        assert.match(before.button,/빨래방/);
        assert.match(before.clue,/별빛 여울/);
        const after=guidePlate(p,{key:true});
        assert.equal(after.to,'harbor');
        assert.equal(after.trail,'lighthouse');
        assert.match(after.button,/등대/);
        const unlocked=guidePlate(p,{key:true,beam:true});
        assert.equal(unlocked.to,'shoal');
        assert.equal(unlocked.trail,undefined);
    }
    assert.equal(guidePlate(ray,{}).title,'별빛 여울');
    assert.equal(ray.title,'별가오리');
    assert.equal(ray.to,'shoal');
});
