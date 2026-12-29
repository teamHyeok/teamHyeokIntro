import {test} from 'node:test';
import assert from 'node:assert/strict';
import {M,V} from '../assets/js/sea/geom.js';
import {shellCentre,skyShow,harborFireworks} from '../assets/js/sea/firework-light.js';
import {plates} from '../assets/js/sea/pass-art.js';

const camera={eye:[0,16,-220],dir:V.norm([0,.14,1]),fov:.88};

test('a shell over the south-facing waterfront projects under the tapping finger',()=>{
    for(const aspect of [320/568,393/852,1,16/9,21/9]){
        const vp=M.mul(M.persp(camera.fov,aspect,.2,3000),M.look(camera.eye,V.add(camera.eye,camera.dir)));
        for(const [x,y] of [[.82,.27],[.15,.3],[.5,.4]]){
            const [u,v,,depth]=M.pt(vp,shellCentre(camera,aspect,x,y,490));
            assert.ok(Math.abs((1+u)*.5-x)<1e-8);
            assert.ok(Math.abs((1-v)*.5-y)<1e-8);
            assert.ok(depth>0);
        }
    }
});

test('every passport imprint can open a show by itself and bloom without motion or sound',()=>{
    for(const plate of plates){
        const show=skyShow([plate.id],plate,()=>assert.fail('silent still frame'),[[.1,.2],[-.1,.1]]);
        const still=()=>show.frame(3.16,camera,.46,490,true);
        assert.ok(still().brilliance>0);
        show.launch(3.16,.34,.2,true);
        assert.ok(still().brilliance>0);
        assert.equal(show.done,false);
        assert.equal(still().brilliance,still().brilliance);
    }
});

test('finishing a harbour show allows new taps and replays without queuing stale booms',()=>{
    let sounds=0;
    const show=skyShow(['crab','fish'],plates[0],()=>sounds++,[[.1,.1]]);
    const frame=t=>show.frame(t,camera,1.3,300,false);
    frame(13);
    assert.equal(show.done,true);
    assert.equal(sounds,0);
    show.launch(14,.5,.2,false);
    for(let i=0;i<40;i++)show.launch(14+i*.005,.4,.3,false);
    frame(14.8);frame(14.81);
    assert.equal(sounds,1);
    assert.equal(show.done,false);
    show.begin();
    show.launch(0,.5,.3,false);
    frame(.7);
    assert.equal(sounds,2);
    frame(13);
    assert.equal(show.done,true);
});

test('the street camera can turn in any direction without mirroring the launch site',()=>{
    for(const yaw of [0,1.23,-2.8,Math.PI]){
        const cam={eye:[6,3,14],dir:V.norm([Math.sin(yaw),.17,-Math.cos(yaw)]),fov:1.435};
        const aspect=.46;
        const vp=M.mul(M.persp(cam.fov,aspect,.045,4200),M.look(cam.eye,V.add(cam.eye,cam.dir)));
        const [x,y,,depth]=M.pt(vp,shellCentre(cam,aspect,.29,.22,82));
        assert.ok(Math.abs(x+.42)<1e-8&&Math.abs(y-.56)<1e-8&&depth>0);
    }
});

test('an ambient pair blooms once and leaves a quiet stretch before the next launch',()=>{
    let sounds=0;
    const sky=harborFireworks(()=>sounds++,()=>.5);
    function frame(dt){
        sky.step(dt);
        return sky.frame(camera,1.6,1,260);
    }
    assert.equal(frame(2.4),null);
    assert.ok(frame(.4));
    assert.equal(sounds,0);
    assert.ok(frame(.8));
    frame(0);
    assert.equal(sounds,1);
    frame(.77);
    assert.equal(sounds,2);
    assert.equal(frame(4),null);
    assert.equal(frame(16),null);
    assert.ok(frame(1.1));
    assert.equal(sounds,2);
    frame(.7);
    assert.equal(sounds,3);
});

test('changing scenes clears sparks without replaying the arrival or stacking delayed sounds',()=>{
    const sky=harborFireworks(()=>assert.fail('no stale boom'),()=>.5);
    const street={...camera,dir:V.norm([0,.1,-1])};
    sky.step(2.9);
    assert.ok(sky.frame(camera,.5,1,300));
    sky.clear();
    sky.step(4);
    assert.equal(sky.frame(street,.5,1),null);
    sky.reset(true);
    sky.step(12);
    assert.equal(sky.frame(camera,.5,1,300),null);
    sky.reset();
    sky.step(3);
    assert.equal(sky.frame({...street,dir:V.norm([0,-.5,-1])},.5,1),null);
    sky.step(.1);
    assert.ok(sky.frame(street,.5,1));
    sky.step(90);
    assert.equal(sky.frame(street,.5,1),null);
});
