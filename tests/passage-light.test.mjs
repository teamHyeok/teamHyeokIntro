import { test } from 'node:test';
import assert from 'node:assert/strict';
import { passageLight } from '../assets/js/sea/passage-light.js';
import { PALETTES } from '../assets/js/sea/sky.js';
import { startMoonlight } from '../assets/js/sea/atlas.js';

const leg=(key='whale')=>({key,total:300,remaining:150});

test('each crossing colours its own water and leaves the original sky intact',()=>{
    const before=structuredClone(PALETTES.night);
    const colours=new Set();
    for(const key of ['frog','whale','jelly','giant','root','snobs','harbor','yusulga']){
        const light=passageLight(),sky={...PALETTES.night};
        light.step(leg(key),2,false,sky);
        assert.notDeepEqual(sky.seaB,before.seaB);
        colours.add(sky.seaB.join(','));
        assert.deepEqual(sky.L,before.L);
        assert.ok(light.marine.slice(0,3).every(v=>v>0&&v<=1));
    }
    assert.equal(colours.size,8);
    assert.deepEqual(PALETTES.night,before);
});

test('light builds to a meteor shower, holds during a pause and fades as land approaches',()=>{
    const light=passageLight(),route=leg();
    const frame=dt=>light.step(route,dt,false,{...PALETTES.dusk});
    route.remaining=300;
    frame(0);
    assert.deepEqual(light.marine,[0,0,0,0]);
    frame(2);
    assert.equal(light.marine[0],1);
    assert.equal(light.marine[1],0);
    route.remaining=150;
    frame(1);
    const peak=light.marine.slice();
    assert.ok(peak[1]>0);
    frame(0);
    assert.deepEqual(light.marine,peak);
    route.remaining=190;
    frame(.5);
    assert.equal(light.progress,.5);
    route.remaining=10;
    frame(1);
    assert.ok(light.marine[1]<peak[1]);
    light.step(null,.75,false,{...PALETTES.dusk});
    assert.deepEqual(light.marine,[0,0,0,0]);
    assert.equal(light.progress,0);
});

test('daylight keeps glints, reduced motion and very short trips suppress the effects',()=>{
    const light=passageLight(),route=leg('jelly');
    light.step(route,2,false,{...PALETTES.day});
    assert.deepEqual(light.marine.slice(0,3),[0,0,1]);
    const sky={...PALETTES.night};
    light.step(route,2,true,sky);
    assert.deepEqual(light.marine,[0,0,0,0]);
    assert.equal(light.progress,0);
    light.step({...route,total:2,remaining:1},1,false,sky);
    assert.deepEqual(light.marine,[0,0,0,0]);
    assert.deepEqual(sky,PALETTES.night);
});

test('starting another moonlight trip always provides a fresh itinerary',()=>{
    for(let i=0;i<2;i++){
        startMoonlight((first,rest)=>{
            assert.equal(first,'frog');
            assert.deepEqual(rest,['whale','jelly']);
            rest.shift();
        });
    }
});
