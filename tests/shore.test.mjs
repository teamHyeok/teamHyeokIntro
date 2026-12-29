import test from 'node:test';
import assert from 'node:assert/strict';
import { beaconProgress } from '../assets/js/sea/beacon.js';
import { caseCount, recordCase } from '../assets/js/sea/try-case.js';
import { flowerCount } from '../assets/js/sea/try-daily.js';
import { townPlan } from '../assets/js/sea/walk-map.js';
import { lenses } from '../assets/js/sea/walk-lens.js';
import { garden } from '../assets/js/sea/walk-garden.js';
import { cocoaTray } from '../assets/js/sea/walk-life.js';
import { Builder, STRIDE } from '../assets/js/sea/geom.js';
import { stages } from '../assets/js/sea/stages.js';

function notebook(){
    const entries=new Map();
    return {entries,getItem:key=>entries.get(key),setItem:(key,value)=>entries.set(key,value)};
}

test('a stamp resumes at the second case, only solving it earns a key, and replays cannot remove gifts',()=>{
    const storage=notebook(),keeper=beaconProgress(storage);
    assert.equal(caseCount(false,storage,keeper),0);
    assert.equal(caseCount(true,storage,keeper),1);
    assert.equal(recordCase(1,0,storage,keeper),0);
    assert.equal(recordCase(0,0,storage,keeper),1);
    assert.equal(keeper.key,false);
    assert.equal(recordCase(2,1,storage,keeper),1);
    assert.equal(recordCase(1,1,storage,keeper),2);
    assert.equal(keeper.key,true);
    assert.equal(keeper.beam,false);
    assert.equal(recordCase(2,2,storage,keeper),3);
    assert.equal(recordCase(0,0,storage,keeper),3);
    assert.deepEqual([...storage.entries.values()].sort(),['3','key']);
    assert.equal(caseCount(false,storage,beaconProgress(storage)),3);
});

test('a legacy stamp and lost or blocked storage never skip puzzles or erase an earned key',()=>{
    const storage=notebook(),keeper=beaconProgress(storage);
    for(const bad of ['-1','{}','4','03','NaN','1.5']){
        storage.setItem('harbor.laundry.v1',bad);
        assert.equal(caseCount(false,storage,keeper),0);
    }
    assert.equal(recordCase(1,caseCount(true,storage,keeper),storage,keeper),2);
    storage.entries.delete('harbor.laundry.v1');
    assert.equal(caseCount(false,storage,keeper),2);
    const denied={getItem(){throw Error();},setItem(){throw Error();}};
    const tab=beaconProgress(denied);
    let count=caseCount(false,denied,tab);
    for(let n=0;n<3;n++){
        count=recordCase(n,count,denied,tab);
        assert.equal(count,n+1);
        assert.equal(tab.key,n>=1);
    }
});

test('the light follows the active ring, snaps at 12, and never overflows on extra turns',()=>{
    const task=lenses();
    assert.equal(task.hour,10);
    for(const angle of [NaN,Infinity,14,-13])task.rotate(angle);
    assert.equal(task.active,0);
    assert.equal(task.hour,10);
    task.rotate(30);
    assert.equal(task.hour,11);
    task.rotate(390);
    assert.equal(task.active,1);
    assert.equal(task.hour,4);
    task.rotate(-116);
    assert.equal(task.active,2);
    assert.equal(task.hour,9);
    assert.equal(task.lit,false);
    task.rotate(92);
    assert.equal(task.lit,true);
    const final=task.angles.slice();
    task.rotate(-180);
    assert.deepEqual(task.angles,final);
    assert.equal(task.hour,12);
});

test('the console cannot be walked through, and every storefront leads to both west lane and bench',()=>{
    for(const tier of stages.keys()){
        const plan=townPlan(tier,[]);
        const {x,z}=plan.consoleAt;
        assert.equal(plan.free(x,z),false);
        assert.ok(Math.hypot(plan.lighthouse.x-x,plan.lighthouse.z-z)<4.2);
        for(const target of [plan.lighthouse,plan.places[1],plan.places[3]]){
            assert.ok(plan.free(target.x,target.z));
            for(const shop of plan.shops)assert.equal(plan.route(shop.door,target).at(-1),target);
        }
    }
});

test('the fountain gets only a deduplicated count from the private garden',()=>{
    const days=Array.from({length:31},(_,i)=>'2026-05-'+String(i+1).padStart(2,'0'));
    const data=value=>({getItem:()=>JSON.stringify({habit:'private',days:value})});
    assert.equal(flowerCount(data([days[0],days[0],null,'x'])),1);
    assert.equal(flowerCount(data(days)),30);
    assert.equal(flowerCount({getItem:()=>'{'}),0);
    assert.equal(flowerCount({getItem(){throw Error();}}),0);
});

function geometry(draw,style){
    const b=new Builder();
    draw(b);
    assert.equal(b.st.length,0);
    assert.ok(b.d.every(Number.isFinite));
    assert.ok(b.d.length>0&&b.d.length%(STRIDE*3)===0);
    return {capacity:b.d.length/STRIDE,...style};
}
test('one flower mesh grows one bloom per day and clears without rebuilding the square',()=>{
    const plan=townPlan(1,[]),parts=[];
    const step=garden((...args)=>{
        const part=geometry(...args);
        parts.push(part);
        return part;
    },plan);
    assert.ok(!parts.some(p=>'vertices' in p));
    plan.flowers=1;
    step(1);
    const bed=parts.find(p=>p.vertices>0);
    assert.equal(bed.pick,44);
    const built=parts.length;
    for(const count of [1,2,11,30,0]){
        plan.flowers=count;
        step(count);
        assert.equal(bed.vertices,bed.capacity/30*count);
        assert.equal(parts.length,built);
    }
});

test('the cat wakes when stroked and returns to the same resting pose beside the mug',()=>{
    const parts=[];
    const step=cocoaTray((...args)=>{
        const part=geometry(...args);
        assert.ok([42,49].includes(part.pick));
        parts.push(part);
        return part;
    });
    function pose(t){
        step(t);
        return parts.filter(p=>p.m).map(p=>p.m);
    }
    const start=pose(0);
    assert.ok(start.length&&start.every(m=>m.every(Number.isFinite)));
    const hidden=parts.filter(p=>p.hide);
    assert.equal(hidden.length,1);
    step(0,1);
    assert.equal(hidden[0].hide,false);
    assert.notDeepEqual(pose(1),start);
    assert.deepEqual(pose(0),start);
});
