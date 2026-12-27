import {test} from 'node:test';
import assert from 'node:assert/strict';
import {sternWake,WAKE_SIZE} from '../assets/js/sea/wake.js';

const flow=[0,0];
function intensity({field,offset},x,z){
    const i=Math.floor(x-offset[0]+WAKE_SIZE/2);
    const j=Math.floor(z-offset[1]+WAKE_SIZE/2);
    return field[j*WAKE_SIZE+i];
}

test('a turn leaves water behind on the previous bearing, then a stop lets it disperse',()=>{
    const wake=sternWake(),boat={x:0,z:0,heading:0,speed:15};
    for(let i=0;i<60;i++){
        boat.z-=.25;
        wake.step(boat,flow,1/60);
    }
    boat.heading=Math.PI/2;
    wake.step(boat,flow,.05);
    const field=()=>wake.mask([boat.x,boat.z],flow);
    const first=intensity(field(),0,7);
    assert.ok(first>100);
    assert.equal(intensity(field(),-26,-15),0);
    boat.speed=0;
    const count=wake.count;
    for(let i=0;i<120;i++){
        boat.heading+=.01;
        wake.step(boat,flow,1/60);
    }
    assert.equal(wake.count,count);
    assert.ok(intensity(field(),0,7)<first);
    wake.step(boat,flow,7);
    assert.equal(field(),null);
});

test('cruising against the horizon leaves the same trace as moving through open water',()=>{
    const open=sternWake(),edge=sternWake();
    const boat={x:0,z:0,heading:0,speed:15};
    for(let i=1;i<=240;i++){
        const z=-i*.25;
        open.step({...boat,z},flow,1/60);
        edge.step(boat,[0,z],1/60);
    }
    const a=open.mask([0,-60],flow),b=edge.mask([0,0],[0,-60]);
    assert.deepEqual(a.field,b.field);
    assert.equal(a.offset[1]+60,b.offset[1]);
    assert.ok(intensity(b,0,42)>0);
});

test('fast routes are continuous at low frame rates and only retain a short trail',()=>{
    const wake=sternWake(),boat={x:0,z:0,speed:280,heading:0};
    for(let i=0;i<120;i++){
        boat.z-=boat.speed/16;
        wake.step(boat,flow,1/16);
        assert.ok(wake.count<=48);
    }
    const map=wake.mask([0,boat.z],flow);
    for(let j=14;j<72;j++)assert.ok(intensity(map,0,boat.z+j)>0);
    assert.equal(intensity(map,0,boat.z+95),0);
});

test('the view can hide the trail without erasing it or advancing a photograph',()=>{
    const wake=sternWake(),boat={x:0,z:0,speed:4,heading:0};
    wake.step(boat,flow,.1);
    const hidden=new Float32Array(16);
    hidden[9]=-1;
    assert.equal(wake.mask([0,0],flow,hidden),null);
    const image=wake.mask([0,0],flow),time=image.painted;
    assert.ok(intensity(image,0,13)>200);
    wake.step(boat,flow,0);
    assert.equal(wake.mask([0,0],flow).painted,time);
    wake.step(boat,flow,1/60);
    assert.equal(wake.mask([0,0],flow).painted,time);
    wake.step(boat,flow,1/60);
    assert.ok(wake.mask([0,0],flow).painted>time);
    assert.equal(wake.mask([0,0],flow).field,image.field);
});
