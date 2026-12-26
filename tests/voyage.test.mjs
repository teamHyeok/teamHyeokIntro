import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chart, distance, voyage } from '../assets/js/sea/navigation.js';

function coast(wide=false){
    return chart({
        HZ:255, frog:{}, yusul:{},
        mons:{giant:{},angler:{},jelly:{},kraken:{},serpent:{},
            snobs:{pos:[-93,0,-2]}, root:{pos:[268,0,-26]}, whale:{pos:[-335,196,-400]}}
    },wide);
}
function advance(sim,seconds,helm=0,hz=60){
    for(let i=0;i<seconds*hz;i++){
        const event=sim.tick(1/hz,helm);
        if(event)return event;
    }
}

test('every pair of destinations can be sailed or skipped on either layout',()=>{
    for(const wide of [true,false]){
        const places=coast(wide);
        for(const from in places)for(const to in places)for(const hz of [0,30,60]){
            const sim=voyage(places);
            sim.finish(from);sim.depart(from);
            assert.ok(sim.sail(to),from+' → '+to);
            const arrival=hz?advance(sim,14,0,hz):sim.skip();
            assert.equal(arrival,to);
            assert.ok(distance(places[to],sim.boat)<=places[to].reach+.01);
            assert.equal(sim.boat.auto,null);
            assert.equal(sim.boat.trapped,to==='root');
        }
    }
});
test('steering is continuous through a full turn, then holds the bearing',()=>{
    const sim=voyage(coast());
    advance(sim,5,1);
    advance(sim,1);
    const {heading,x}=sim.boat;
    advance(sim,2);
    assert.ok(heading>1);
    assert.ok(Math.abs(heading-sim.boat.heading)<.001);
    assert.ok(sim.boat.x>x+5);
});
test('an unattended voyage meets the giant, reduced motion waits for input',()=>{
    for(const wide of [true,false]){
        const places=coast(wide);
        assert.equal(advance(voyage(places),90),'giant');
        const stopped=voyage(places,true);
        advance(stopped,90);
        assert.equal(stopped.boat.z,0);
    }
});
test('the current catches a passing ship and can be escaped with the helm or a button',()=>{
    for(const held of [false,true]){
        const sim=voyage(coast());
        Object.assign(sim.boat,{x:158,z:-26,heading:Math.PI/2});
        assert.equal(advance(sim,5),'root');
        advance(sim,6);
        if(held)assert.equal(advance(sim,2,-1),'escaped');
        else sim.depart('root');
        assert.equal(advance(sim,7),undefined);
        assert.equal(sim.boat.trapped,false);
        assert.ok(distance(coast().root,sim.boat)>130);
    }
});
test('approaching the island triggers the encounter and the sea edge turns the boat back',()=>{
    const sim=voyage(coast());
    sim.boat.heading=-Math.PI/2;
    assert.equal(advance(sim,10),'snobs');
    Object.assign(sim.boat,{x:620,z:-237,heading:Math.PI/2});
    advance(sim,1);
    assert.equal(sim.boat.returning,true);
    advance(sim,12);
    assert.equal(sim.boat.returning,false);
    assert.ok(sim.boat.x<560);
});

test('chart previews follow the actual dock and leave the current voyage alone',()=>{
    const sim=voyage(coast());
    Object.assign(sim.boat,{x:-480,z:140});
    const before=structuredClone(sim.boat);
    const course=sim.course('harbor');
    assert.deepEqual(sim.boat,before);
    assert.equal(course.total,Math.hypot(480,10));
    sim.sail('harbor');
    assert.deepEqual(sim.boat.auto,course);
    sim.skip();
    assert.equal(sim.boat.z,130);
});
test('sailing under airborne creatures by hand opens their encounters',()=>{
    const places=coast();
    for(const key of ['whale','jelly']){
        const sim=voyage(places);
        Object.assign(sim.boat,{x:places[key].x,z:places[key].z+80,heading:0});
        assert.equal(advance(sim,7),key);
    }
});
