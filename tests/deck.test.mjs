import {test} from 'node:test';
import assert from 'node:assert/strict';
import {bowFrame,cameraPath,followFrame,fitDeck} from '../assets/js/sea/deck.js';
import {M,STRIDE} from '../assets/js/sea/geom.js';
import {DECK_LIMIT,FOLLOW} from '../assets/js/sea/zoom.js';

const layouts=[[true,true],[false,true],[false,false],[true,false]];
const viewports=[[320,568],[375,667],[393,852],[412,915],[768,1024],[844,390],
    [568,320],[1024,768],[1366,768],[1440,900]];
function screenY({eye,tilt,fov},y,z){
    return .5+Math.tan(Math.atan2(eye[1]-y,eye[2]-z)+tilt)/(2*Math.tan(fov/2));
}
test('the resting deck keeps the cat clear of the controls and the moon in frame',()=>{
    for(const [w,h] of viewports){
        const frame=bowFrame(w,h,0);
        const head=screenY(frame,2.16+.342*1.26,-4.22+.025*1.26);
        assert.ok(h*(1-head)>(h>480?94:76)+12);
        assert.ok(frame.tilt+frame.fov/2>.223+.165+.003);
    }
});

test('piloting clears the instruments and leaves open water between the horizon and the prow',()=>{
    for(const [w,h] of viewports){
        const idle=bowFrame(w,h,0),helm=bowFrame(w,h,1);
        const horizon=.5+Math.tan(helm.tilt)/(2*Math.tan(helm.fov/2));
        const tip=screenY(helm,3.32,-10.95);
        assert.ok(helm.eye[2]<-5.4&&helm.eye[1]>idle.eye[1]);
        assert.ok(helm.fov>idle.fov&&helm.fov/DECK_LIMIT<1.79);
        assert.ok(horizon>.37&&horizon<.44&&tip>.7&&tip<.82&&tip-horizon>.29);
        const horizontal=2*Math.atan(w/h*Math.tan(helm.fov/2))*180/Math.PI;
        assert.ok(horizontal>49);
    }
});

test('compact deck reuses the wood, clears the hull and supports the cat and crates',t=>{
    const doc=Object.getOwnPropertyDescriptor(globalThis,'document');
    const createElement=()=>({getContext:()=>({fillRect(){},fillText(){}})});
    Object.defineProperty(globalThis,'document',{value:{createElement},configurable:true});
    t.after(()=>{
        if(doc)Object.defineProperty(globalThis,'document',doc);
        else delete globalThis.document;
    });
    const me={},wood={},full={},perch=M.t(-1.62,3.02,3.7);
    const floor={on:me,key:'me',base:M.id(),g:full,tex:wood};
    const props=['cat','tv','pc','guitar'].map(key=>({on:me,key,base:M.id()}));
    const W={me,floor,parts:[floor,...props],picks:['me'],cat:{m:perch}};
    const show=fitDeck(W,{mesh:b=>b.d,texture:()=>({up(){}})});
    const hull=W.parts.at(-1);
    show('bow');
    const boards=floor.g;
    assert.equal(floor.tex,wood);
    assert.equal(floor.hide,false);
    for(let i=1;i<boards.length;i+=STRIDE)assert.equal(boards[i],W.cat.m[13]);
    for(const p of props)assert.equal(p.base[13],W.cat.m[13]);
    // Check horizontal faces crossing the centreline, excluding the rails.
    let highest=-Infinity;
    for(let i=0;i<hull.g.length;i+=3*STRIDE){
        const axis=j=>[0,1,2].map(k=>hull.g[i+k*STRIDE+j]);
        const x=axis(0),y=axis(1),z=axis(2);
        if(Math.min(...x)<0&&Math.max(...x)>0&&Math.max(...z)>-5&&y.every(h=>h===y[0]))
            highest=Math.max(highest,y[0]);
    }
    assert.ok(Number.isFinite(highest)&&highest<boards[1]);
    show('hidden');
    assert.ok(floor.hide&&hull.hide);
    show('ship');
    assert.ok(!floor.hide&&hull.hide);
    assert.equal(floor.g,full);
    assert.equal(W.cat.m,perch);
    show('bow');
    assert.equal(floor.g,boards);
    assert.ok(!hull.hide);
});
test('pulling back keeps the stern clear of the controls and the moon inside the frame',()=>{
    for(const tall of [false,true])for(const h of [320,480,568,667,852]){
        let last=1;
        for(let i=0;i<=100;i++){
            const {height,d,down,fov}=followFrame(i/100,tall,h);
            const y=.5+Math.tan(Math.atan2(height,d-15)+down)/(2*Math.tan(fov/2));
            assert.ok(y<=last+1e-8);
            assert.ok(y<=.81&&y>.75);
            assert.ok(down+fov/2>.223+.165+.003);
            last=y;
        }
    }
});

test('passing the rigging joins the deck and full-ship cameras without overshoot',()=>{
    for(const [tall,compact] of layouts){
        for(const yaw of [0,Math.PI/4,Math.PI/2,Math.PI]){
            const path=u=>cameraPath(u,yaw,tall,compact);
            assert.deepEqual(path(-.1),{boom:0,lift:0,side:0});
            assert.deepEqual(path(1.1),{boom:1,lift:1,side:0});
            let prev=path(0);
            for(let i=1;i<=100;i++){
                const p=path(i/100);
                assert.ok(p.boom>=prev.boom&&p.boom<=1);
                assert.ok(p.lift>=prev.lift&&p.lift<=1);
                assert.ok(p.side>=0&&p.side<=(tall?12:10));
                prev=p;
            }
            assert.deepEqual(prev,{boom:1,lift:1,side:0});
        }
    }
});

test('the eye clears the sail before climbing and stays on the same arc in reverse',()=>{
    for(const [tall,compact] of layouts){
        const path=z=>cameraPath((DECK_LIMIT-z)/(DECK_LIMIT-FOLLOW),0,tall,compact);
        const near=path(.84);
        assert.ok(near.side>8&&near.lift<.05);
        assert.ok(path(.81).side>near.side);
        const frames=Array.from({length:37},(_,i)=>FOLLOW+(DECK_LIMIT-FOLLOW)*i/36);
        const forward=frames.map(path);
        for(let i=1;i<forward.length;i++){
            const a=forward[i-1],b=forward[i];
            assert.ok(Math.abs(a.side-b.side)<1.6);
            assert.ok(Math.abs(a.lift-b.lift)<.07);
            assert.ok(Math.abs(a.boom-b.boom)<.05);
        }
        assert.deepEqual(frames.reverse().map(path),forward.reverse());
    }
});
