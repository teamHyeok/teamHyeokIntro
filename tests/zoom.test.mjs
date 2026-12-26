import {test} from 'node:test';
import assert from 'node:assert/strict';
import {deckZoom,DECK_LIMIT} from '../assets/js/sea/zoom.js';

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
    assert.equal(z.move(v,-.14,300),DECK_LIMIT);
    assert.equal(z.move(DECK_LIMIT,.2,500),DECK_LIMIT);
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
