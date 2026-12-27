import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wildlife} from '../assets/js/sea/wildlife.js';

function scene(){
    const world={parts:[]},renderer={mesh:()=>({})};
    const update=wildlife(world,renderer);
    const boat={x:0,z:0,heading:0,turn:0,speed:3.8};
    const parts=world.parts;
    const fish=parts.filter(p=>p.g===parts[0].g);
    const flock=parts.filter(p=>p.g!==parts[0].g);
    let frame=0;
    function tick(view,still=false,target=null){
        update(frame++/60,1/60,boat,view,still,target);
    }
    function reframe(view){update((frame-1)/60,0,boat,view,false,null);}
    return {world,boat,parts,fish,flock,tick,reframe,attach:update.attach};
}

const visible=p=>!p.hide;
const pose=parts=>parts.map(p=>p.hide?null:p.m.slice());

for(const view of ['bow','wide','chase']){
    test(`flying fish and terns both appear in ${view} mode`,()=>{
        const s=scene();
        assert.equal(s.fish.length,3);
        assert.equal(s.flock.length,9);
        let school=false,flock=false;
        for(let i=0;i<6*60;i++){
            s.boat.z-=s.boat.speed/60;
            s.tick(view);
            school ||= s.fish.every(p=>visible(p)&&p.m[13]>0);
            flock ||= s.flock.every(p=>visible(p)&&p.m[13]>0);
        }
        assert.ok(school,'fish above water');
        assert.ok(flock,'birds and wings visible together');
    });
}

test('changing lenses at the same time preserves airborne poses',()=>{
    const s=scene();
    for(let i=0;i<60;i++)s.tick('chase',false,{x:0,z:-100});
    assert.ok(s.fish.some(visible)&&s.flock.some(visible));
    const before=pose(s.parts);
    for(const view of ['wide','bow','chase']){
        s.reframe(view);
        assert.deepEqual(pose(s.parts),before);
    }
});

test('restoring GPU meshes preserves the frozen flight and its schedule',()=>{
    const s=scene(),reference=scene();
    for(const world of [s,reference]){
        for(let i=0;i<60;i++)world.tick('chase',false,{x:0,z:-100});
    }
    const oldMeshes=new Set(s.parts.map(p=>p.g));
    const next={parts:[]};
    s.attach(next,{mesh:()=>({})});
    assert.equal(new Set(next.parts.map(p=>p.g)).size,3);
    assert.ok(next.parts.every(p=>!oldMeshes.has(p.g)));
    assert.deepEqual(pose(next.parts),pose(reference.parts));
    assert.deepEqual(next.glides,reference.world.glides);
    for(let i=0;i<180;i++){
        s.tick('chase');reference.tick('chase');
    }
    assert.deepEqual(pose(next.parts),pose(reference.parts));
    assert.equal(next.glides,null);
});

test('a turn after launch cannot bend a fish’s flight path',()=>{
    const straight=scene(),turned=scene();
    for(const s of [straight,turned]){
        for(let i=0;i<60;i++)s.tick('bow');
        assert.ok(s.fish.every(visible));
    }
    Object.assign(turned.boat,{x:12,z:-8,heading:Math.PI/2,turn:1});
    for(let i=0;i<24;i++){
        straight.tick('bow');turned.tick('bow');
        assert.deepEqual(pose(turned.fish),pose(straight.fish));
    }
});

test('hidden scenes and reduced motion suppress an active encounter',()=>{
    for(const [view,still] of [['hidden',false],['bow',true]]){
        const s=scene();
        for(let i=0;i<60;i++)s.tick('bow');
        assert.ok(s.parts.some(visible));
        s.tick(view,still);
        assert.ok(!s.parts.some(visible));
        assert.equal(s.world.glides,null);
    }
});

test('spray follows each launch through splashdown, then stops drawing',()=>{
    const s=scene();
    for(let i=0;i<60;i++)s.tick('wide');
    const buffer=s.world.glides;
    assert.equal(buffer.length,s.fish.length*8);
    s.fish.forEach(({m},i)=>{
        const [x,z,dx,dz,age,duration]=buffer.subarray(i*8);
        assert.ok(Math.abs(m[12]-(x+age*dx))<1e-5);
        assert.ok(Math.abs(m[14]-(z+age*dz))<1e-5);
        assert.ok(Math.abs(m[13]-4.905*age*(duration-age))<1e-5);
    });
    for(let i=0;i<95;i++)s.tick('wide');
    assert.ok(!s.fish.some(visible));
    assert.equal(s.world.glides,buffer);
    for(let i=0;i<60;i++)s.tick('wide');
    assert.equal(s.world.glides,null);
});

test('fish wait for a stopped ship to set sail',()=>{
    const s=scene();
    s.boat.speed=0;
    for(let i=0;i<5*60;i++){
        s.tick('wide');
        assert.ok(!s.fish.some(visible));
    }
    s.boat.speed=3.8;
    for(let i=0;i<60;i++)s.tick('wide');
    assert.ok(s.fish.some(visible));
});
