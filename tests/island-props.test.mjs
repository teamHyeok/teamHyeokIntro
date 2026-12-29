import test from 'node:test';
import assert from 'node:assert/strict';
import {buildCast} from '../assets/js/sea/cast.js';
import {Builder,M,STRIDE} from '../assets/js/sea/geom.js';
import {islandFinale} from '../assets/js/sea/cannon.js';

// Exercise the real rig, without a GPU or building the unrelated monsters.
function stage(){
    const parts=[],props={};
    function add(options,draw){
        const part={...options,base:M.id()};
        if(options.pick==='snobs'){
            const mesh=new Builder();
            draw(mesh);
            assert.ok(mesh.d.length&&mesh.d.every(Number.isFinite));
            part.vertices=mesh.d;
            parts.push(part);
            if(draw.name)props[draw.name]=part;
        }
        return part;
    }
    const gen=buildCast({add,mon:(key,o)=>({key,...o})});
    let result=gen.next();
    while(!result.done)result=gen.next();
    const {people,step}=result.value;
    function pose(age,actor=-1,finale=-1,still=false){
        const strikes=people.map((_,i)=>i===actor?0:-Infinity);
        step(0,still,{},age,strikes,finale);
        return parts.map(p=>[p.base,!!p.hide]);
    }
    return {people,pose,...props};
}

function bottom({base:m,vertices:v}){
    let y=Infinity;
    for(let j=0;j<v.length;j+=STRIDE)y=Math.min(y,m[1]*v[j]+m[5]*v[j+1]+m[9]*v[j+2]+m[13]);
    return y;
}

test('the tie flips, the hat lands on the neighbour, the club spins and the toast stays level',()=>{
    const {people,pose,necktie,sunhat,iron,flute}=stage();
    const idle=pose(0);
    pose(.28,0);
    assert.ok(necktie.base[5]<0);
    pose(.7,1);
    const golfer=people[2],host=people[3];
    assert.ok(Math.abs(sunhat.base[12]-M.pt(golfer.head.base,[0,1.74,0])[0])<.2);
    pose(.56,2);
    assert.ok(golfer.base[10]<0);
    for(let i=0;i<4;i++){
        for(let t=0;t<1.4;t+=.025){
            const frame=pose(t,i);
            assert.ok(frame.every(([m])=>m.every(Number.isFinite)));
            assert.deepEqual(iron.base.slice(12),M.pt(golfer.hand.base,golfer.hand.grip));
            assert.ok(bottom(iron)>3.1);
            assert.ok(flute.base[4]===0&&flute.base[5]>0&&flute.base[6]===0);
            assert.equal(flute.base[13],M.pt(host.hand.base,host.hand.grip)[1]);
        }
        assert.deepEqual(pose(1.41,i),idle);
    }
});

test('the canopy shields, inverts and resets, including an exit or reduced motion',()=>{
    const {people,pose,parasol,iron}=stage();
    const idle=pose(0);
    for(let t=islandFinale.start;t<islandFinale.end;t+=.025){
        pose(t,1,t);
        for(const p of people)for(const limb of p.limbs)if(!limb.arm)assert.ok(bottom(limb)>3.1);
        assert.ok(bottom(parasol)>3.1&&bottom(iron)>3.1);
    }
    pose(2.7,2,2.7);
    assert.ok(parasol.base[14]>6);
    pose(3.6,2,3.6);
    assert.ok(parasol.base[5]<0);
    assert.deepEqual(pose(0),idle);
    const still=pose(0,-1,-1,true);
    assert.deepEqual(pose(.3,0,.3,true),still);
    const reveal=pose(1.4,0,1.4,true);
    assert.ok(parasol.base[5]<0);
    assert.deepEqual(pose(2.4,0,2.4,true),reveal);
    assert.deepEqual(pose(2.6,0,-1,true),still);
});
