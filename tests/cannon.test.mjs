import test from 'node:test';
import assert from 'node:assert/strict';
import {cannonDialogue,whirlpoolVoice} from '../assets/js/sea/cannon.js';
import {flinch} from '../assets/js/sea/flinch.js';
import {M} from '../assets/js/sea/geom.js';

test('a shot holds its target across a speaker change and the next turn goes to the neighbour',()=>{
    const dialogue=cannonDialogue(4);
    const line=(time,ball)=>dialogue.line('snobs',time,0,ball);
    const shot={target:dialogue.target(2.41,0)};
    assert.equal(shot.target,0);
    assert.equal(line(2.8).i,1);
    assert.deepEqual(line(2.8,shot),{key:'snobs',i:0});
    for(let i=0;i<4;i++){
        const time=3+2*i;
        dialogue.impact('snobs',i,time);
        assert.equal(line(time+.2).i,i);
        assert.equal(line(time+.2).text,'으악!');
        assert.equal(dialogue.struck[i],time);
        assert.equal(dialogue.target(time+.2,0),(i+1)%4);
        assert.deepEqual(line(time+1.6),{key:'snobs',i:(i+1)%4});
    }
    dialogue.reset();
    assert.deepEqual(dialogue.struck,Array(4).fill(-Infinity));
    assert.equal(line(0),null);
});

test('whirlpool replies alternate independently of island shots and end on exit',()=>{
    const dialogue=cannonDialogue(4);
    const line=now=>dialogue.line('root',now,0);
    assert.deepEqual(line(1),{key:'root',i:0});
    dialogue.impact('root',null,1.5);
    assert.equal(line(4.8).text,'그래 .. 넌 나랑 똑같아');
    assert.equal(line(5.5).text,undefined);
    dialogue.reset();
    dialogue.impact('snobs',2,8);
    dialogue.reset();
    assert.equal(dialogue.impact('root',null,9).text,'역시 내 아들이야.');
    assert.equal(dialogue.impact('root',null,11).text,'그래 .. 넌 나랑 똑같아');
    dialogue.reset();
    assert.equal(dialogue.line(null,11.3,0),null);
    assert.equal(line(11.4).text,undefined);
});

test('all four islanders flail around fixed joints and return to idle, including reduced motion',()=>{
    for(let i=0;i<4;i++){
        const limbs=[-1,1].flatMap(side=>[false,true].map(arm=>({arm,side})));
        const p={i,at:M.id(),wide:1.2,limbs,head:{},panic:{}};
        flinch(p,0,.23,false);
        assert.ok(p.base[13]>.3);
        assert.equal(p.panic.hide,false);
        for(const limb of limbs){
            const anchor=limb.arm?[limb.side*.2*p.wide,1.35,0]:[limb.side*.085,.86,0];
            const pos=M.pt(limb.base,anchor);
            M.pt(p.base,anchor).forEach((x,j)=>assert.ok(Math.abs(x-pos[j])<1e-6));
            assert.notDeepEqual(limb.base,p.base);
        }
        for(const [time,still] of [[1.4,false],[.2,true]]){
            flinch(p,0,time,still);
            assert.equal(p.panic.hide,true);
            assert.ok(p.limbs.every(l=>l.base===p.base)&&p.head.base===p.base);
            assert.ok(Math.abs(p.base[13])<1e-6);
        }
    }
});

test('a late audio response cannot start after an exit or interrupt the next line',async t=>{
    let done;
    const starts=[],stops=[],voice=whirlpoolVoice();
    const ctx={
        decodeAudioData:async data=>data,
        createBufferSource:()=>({connect(){},start(){starts.push(this.buffer);},stop(){stops.push(this.buffer);}})
    };
    const delayed=new Promise(resolve=>{done=resolve;});
    t.mock.method(globalThis,'fetch',async url=>({ok:true,arrayBuffer:()=>url.pathname.endsWith('1.mp3')?delayed:'second'}));
    const first=voice.play({ctx},0,assert.fail);
    await voice.play({ctx},1,assert.fail);
    done('first');
    await first;
    assert.deepEqual(starts,['second']);
    voice.stop();
    assert.deepEqual(stops,['second']);
    const another=voice.play({ctx},0,assert.fail);
    voice.stop();
    await another;
    assert.deepEqual(starts,['second']);
});
