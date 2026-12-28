import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Builder, STRIDE} from '../assets/js/sea/geom.js';
import {seaStacks} from '../assets/js/sea/sea-stacks.js';

test('the outlying stacks are static, reflectable and clear of the fully extended chase camera',()=>{
    const parts=[];
    function add(options,build){
        const mesh=new Builder();
        build(mesh);
        const part={...options,mesh};
        parts.push(part);
        return part;
    }
    const batches=Array.from(seaStacks(add));
    assert.equal(batches.length,parts.length);
    let triangles=0;
    for(const part of parts){
        assert.ok(part.reflect&&!part.pick&&!part.on);
        const {d}=part.mesh;
        assert.equal(d.length%(STRIDE*3),0);
        triangles+=d.length/(STRIDE*3);
        assert.ok(d.every(Number.isFinite));
        let low=Infinity,high=-Infinity;
        for(let i=0;i<d.length;i+=STRIDE){
            const x=d[i],y=d[i+1],z=d[i+2];
            // The helm can reach this rectangle before the current takes
            // over. A full pullback can put the eye another 281 m behind it.
            const dx=Math.max(0,Math.abs(x)-575),dz=Math.max(0,-815-z,z-130);
            assert.ok(Math.hypot(dx,dz)>300);
            low=Math.min(low,y);
            high=Math.max(high,y);
        }
        assert.ok(low<-3&&high>0);
    }
    assert.ok(triangles>0&&triangles<12000);
});
