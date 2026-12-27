import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deckZoom,DECK_LIMIT,FOLLOW} from '../assets/js/sea/zoom.js';

test('a large first scroll and its momentum stay on deck',()=>{
    const z=deckZoom();
    let v=z.move(1,1.8,0);
    assert.equal(v,DECK_LIMIT);
    for(let i=1;i<=20;i++){
        v=z.move(v,1.8*.77**i,i*11);
        assert.equal(v,DECK_LIMIT);
    }
    v=z.move(v,.15,500);
    assert.ok(v<.72&&v>.6);
    assert.ok(z.move(v,.35,600)<v);
});
test('continuous pinching can pass the stop, then reverse back onto the deck',()=>{
    const z=deckZoom();
    let v=1;
    for(let i=0;i<16;i++)v=z.move(v,.03,i*12);
    assert.ok(v<.72);
    assert.equal(z.move(v,-.14,300),FOLLOW);
    assert.equal(z.move(FOLLOW,-.14,480),DECK_LIMIT);
    assert.equal(z.move(DECK_LIMIT,.2,690),DECK_LIMIT);
});
test('pinching in still magnifies the view, and re-centering resets pressure',()=>{
    const z=deckZoom();
    assert.equal(z.move(1,-Math.log(2),0),2);
    z.move(1,.5,200);z.reset();
    assert.equal(z.move(1,.5,600),DECK_LIMIT);
});

test('a dense burst from a trackpad still pauses before the chase view',()=>{
    const z=deckZoom();
    let v=1;
    for(let t=0;t<=112;t+=8){
        v=z.move(v,.15,t);
        assert.equal(v,DECK_LIMIT);
    }
    assert.ok(z.move(v,.15,120)<.72);
});

test('zooming in from the horizon stops at the ship and ignores the inertial tail',()=>{
    const z=deckZoom();
    let v=z.move(.18,-2.4,0);
    assert.equal(v,FOLLOW);
    for(let i=1;i<=20;i++){
        v=z.move(v,-2.4*.77**i,i*11);
        assert.equal(v,FOLLOW);
    }
    assert.equal(z.move(v,-1.6,500),DECK_LIMIT);
    assert.ok(z.move(DECK_LIMIT,-.15,520)>1);
});
test('a steady pinch can board, but reversing or resetting cancels the stored pressure',()=>{
    const z=deckZoom();
    let v=FOLLOW;
    for(let i=0;i<8;i++)v=z.move(v,-.035,i*13);
    assert.equal(v,FOLLOW);
    v=z.move(v,.01,110);
    assert.ok(v<FOLLOW);
    v=z.move(v,-.05,126);
    assert.equal(z.move(v,-.1,251),FOLLOW);
    z.reset();
    assert.equal(z.move(v,-1,470),FOLLOW);
    for(let i=1;i<=12;i++)v=z.move(v,-.03,470+i*12);
    assert.ok(v>=DECK_LIMIT);
});
test('frequent changes of direction never park the camera inside the rigging',()=>{
    const z=deckZoom();
    let v=.18;
    for(let i=0;i<800;i++){
        const delta=Math.cos(i*.031)*.1;
        v=Math.max(.18,Math.min(3.2,z.move(v,delta,i*16)));
        assert.ok(v<=FOLLOW||v>=DECK_LIMIT);
    }
});

test('one slow pinch stops at the ship even if the browser delivers widely spaced moves',()=>{
    const z=deckZoom(),fingers={};
    let v=z.move(.66,-.06,80,fingers);
    assert.equal(v,FOLLOW);
    v=z.move(v,-.05,370,fingers);
    assert.equal(v,FOLLOW);
    assert.equal(z.move(v,-.05,690,fingers),FOLLOW);
    assert.equal(z.move(v,-.06,744,{}),DECK_LIMIT);
});

test('a second pinch can cross immediately, independent of wheel timing',()=>{
    const z=deckZoom();
    assert.equal(z.move(1,.22,0,{}),DECK_LIMIT);
    assert.equal(z.move(DECK_LIMIT,.1,95,{}),FOLLOW);
    assert.equal(z.move(FOLLOW,-.15,160,{}),FOLLOW);
    assert.equal(z.move(FOLLOW,-.12,205,{}),DECK_LIMIT);
});

test('a deliberate continued spread can board even when logarithmic increments get smaller',()=>{
    const z=deckZoom(),gesture={};
    let v=FOLLOW,span=160;
    for(let t=0;t<=320;t+=40){
        v=z.move(v,Math.log(span/(span+10)),t,gesture);
        span+=10;
    }
    assert.ok(v>=DECK_LIMIT);
});
