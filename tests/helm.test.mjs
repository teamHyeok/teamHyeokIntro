import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wheelDrag} from '../assets/js/sea/helm.js';

test('minor thumb drift keeps the pilot in charge until a deliberate drag',()=>{
    const grip=wheelDrag(335,393,false);
    for(const x of [337,331,342,329,335]){
        grip.move(x);
        assert.equal(grip.active,false);
        assert.equal(grip.read(1/30),0);
    }
    grip.move(344);
    assert.equal(grip.active,true);
    assert.ok(grip.read()>0);
    grip.move(341);
    assert.ok(grip.read()>0);
    const mouse=wheelDrag(335,393,true);
    mouse.move(340);
    assert.ok(mouse.read()>0);
});

test('a flick keeps its strength and only fills in missing simulation time',()=>{
    for(const dt of [0,1/120,1/30,.08,.3]){
        const grip=wheelDrag(340,393,false);
        grip.move(318);
        const power=grip.read(dt);
        assert.ok(power<-.25&&power>-.5);
        for(let i=0;i<20;i++)assert.equal(grip.read(),power);
        assert.ok(Math.abs(dt+grip.remaining-Math.max(.115,dt))<1e-10);
    }
});

test('straightening or countersteering removes the flick tail',()=>{
    for(const end of [300,345]){
        const grip=wheelDrag(300,393,false);
        grip.move(250);
        assert.equal(grip.read(),-1);
        grip.move(end);
        assert.equal(grip.read(),end===300?0:1);
        assert.equal(grip.remaining,0);
    }
});

test('the helm can still turn fully when grabbed near either edge',()=>{
    for(const mouse of [true,false]){
        const right=wheelDrag(375,393,mouse),left=wheelDrag(18,393,mouse);
        right.move(391);
        left.move(2);
        assert.equal(right.read(),1);
        assert.equal(left.read(),-1);
    }
});
