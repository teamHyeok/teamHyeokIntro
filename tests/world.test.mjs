import {test} from 'node:test';
import assert from 'node:assert/strict';
import {M} from '../assets/js/sea/geom.js';
import {positionParts,driftJellies} from '../assets/js/sea/world.js';

const equalMatrix=(actual,expected)=>{
    for(let i=0;i<16;i++)assert.equal(actual[i]+0,expected[i]+0);
};

test('changing the view and hull pose keeps every local transform intact',()=>{
    const hull={m:M.id()},rig=M.t(2.4,3.5,-8);
    const parts=[{on:hull,base:rig},{on:hull,base:rig,m:rig},{on:hull,base:rig,m:hull.m}];
    positionParts(parts);
    const matrices=parts.map(p=>p.m);
    assert.equal(new Set(matrices).size,parts.length);
    for(let frame=0;frame<120;frame++){
        const a=frame*.034;
        hull.m=M.mul(M.t(a,-3,1-a),M.mul(M.ry(a),M.rx(-2*a)));
        const local=M.mul(M.t(-a,2*a,3),M.mul(M.rz(a),M.s(-1,a,2)));
        parts[0].base=frame%2?rig:local;
        parts[1].base=local;
        const parent=hull.m.slice(),before=local.slice();
        positionParts(parts);
        parts.forEach((p,i)=>{
            assert.equal(p.m,matrices[i]);
            equalMatrix(p.m,M.mul(hull.m,p.base));
        });
        assert.deepEqual(hull.m,parent);
        assert.deepEqual(local,before);
        assert.deepEqual(rig,M.t(2.4,3.5,-8));
    }
});

test('static props use their base while independent boats and fins retain their own poses',()=>{
    const base=M.id(),m=M.t(21,0,13);
    const parts=[{m,base},{m,base,boat:true},{m,base,fin:true},{m}];
    positionParts(parts);
    assert.equal(parts[0].m,base);
    for(const p of parts.slice(1))assert.equal(p.m,m);
});

test('jellyfish reuse their transform through a pulse, hiding and reduced motion',()=>{
    const base=M.id(),p={j:[27,25,-26,.6],ph:3.4,base};
    for(const t of [0,.2,.6,1.4,2.5,31]){
        const still=t===.2;
        driftJellies([p],t,t,still,t>2);
        const k=Math.sin(t*1.3+p.ph),sx=.6*(1+k*.05);
        const y=25+Math.sin(t*.4+p.ph)*4+k*1.2;
        assert.equal(p.base,base);
        equalMatrix(base,M.mul(M.t(27,y,-26),M.s(sx,.6*(1-k*.07),sx)));
        assert.equal(p.hide,t>2);
        const age=t-(still?0:.425);
        assert.ok(Math.abs(p.glow-(age>0&&age<2?Math.sin(age*Math.PI/2)*1.6:0))<1e-12);
    }
});
