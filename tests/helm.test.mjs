import {test} from 'node:test';
import assert from 'node:assert/strict';
import {helmIdle,wheelDrag} from '../assets/js/sea/helm.js';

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

test('only uninterrupted idle time at the helm hides controls, and one tap wakes them',()=>{
    const classes=new Set();
    const idle=helmIdle({classList:{add:c=>classes.add(c),remove:c=>classes.delete(c)},querySelector:()=>null});
    idle.update(false,0);
    idle.update(true,10000);
    idle.update(true,12999);
    assert.equal(idle.wake(),false);
    idle.update(true,13000);
    idle.update(true,15999);
    assert.equal(classes.size,0);
    idle.update(true,16000);
    assert.ok(classes.has('is-helm-idle'));
    // A click in the same frame as the first mouse movement is a wake-up tap.
    idle.move();
    assert.equal(idle.wake(),true);
    assert.equal(classes.size,0);
    assert.equal(idle.wake(),false);
    idle.update(true,17000);
    idle.update(true,20000);
    assert.ok(classes.has('is-helm-idle'));
    idle.move();
    idle.update(true,20016);
    assert.equal(classes.size,0);
});

test('presses, keyboard focus and leaving manual control protect the interface',()=>{
    let blocked=true,hidden=false;
    const idle=helmIdle({classList:{add:()=>hidden=true,remove:()=>hidden=false},querySelector:()=>blocked});
    idle.update(true,0);
    idle.update(true,4000);
    assert.equal(hidden,false);
    blocked=false;
    idle.update(true,4100);
    idle.update(false,7000);
    idle.update(true,7200);
    assert.equal(hidden,false);
    idle.update(true,10200);
    assert.equal(hidden,true);
    idle.update(false,10201);
    assert.equal(hidden,false);
    assert.equal(idle.wake(),false);
});

test('a vertical thumb swipe never starts steering even if it later drifts sideways',()=>{
    for(const dir of [-1,1]){
        const grip=wheelDrag(280,393,false);
        grip.move(284,dir*12);
        assert.equal(grip.cancelled,false);
        grip.move(289,dir*18);
        grip.move(340,dir*90);
        assert.equal(grip.cancelled,true);
        assert.equal(grip.active,false);
        assert.equal(grip.read(.1),0);
    }
});

test('a horizontal turn remains in charge through vertical drift',()=>{
    const grip=wheelDrag(280,393,false);
    grip.move(296,15);
    assert.equal(grip.active,true);
    grip.move(324,100);
    assert.equal(grip.cancelled,false);
    assert.equal(grip.read(),1);
    const mouse=wheelDrag(280,393,true);
    mouse.move(336,110);
    assert.equal(mouse.read(),1);
});
