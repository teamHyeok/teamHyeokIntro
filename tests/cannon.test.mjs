import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync} from 'node:fs';
import {cannonDialogue,encounterVoice,islanders,islandFinale} from '../assets/js/sea/cannon.js';
import {flinch} from '../assets/js/sea/flinch.js';
import {M} from '../assets/js/sea/geom.js';

test('a shot holds its target across a speaker change and the next turn goes to the neighbour',()=>{
    const dialogue=cannonDialogue();
    const line=(time,ball)=>dialogue.line('snobs',time,0,ball);
    const shot={target:dialogue.target(2.41,0)};
    assert.equal(shot.target,0);
    assert.equal(line(2.8).i,1);
    assert.equal(line(2.8,{speaker:0,target:3}).i,0);
    assert.deepEqual(line(2.8,shot),{key:'snobs',i:0});
    for(let i=0;i<4;i++){
        const time=3+2*i;
        dialogue.impact('snobs',i,time);
        assert.equal(line(time+.2).i,i);
        assert.equal(line(time+.2).text,'으악!');
        assert.equal(dialogue.struck[i],time);
        assert.equal(dialogue.target(time+.2,0),(i+1)%4);
        const next=time+(i===3?islandFinale.end:1.6);
        assert.deepEqual(line(next),{key:'snobs',i:(i+1)%4});
    }
    dialogue.reset();
    assert.deepEqual(dialogue.struck,Array(4).fill(-Infinity));
    assert.equal(line(0),null);
});

test('only four different hits start the show and the last voice finishes before the reveal',()=>{
    for(const still of [false,true])for(let offset=0;offset<4;offset++){
        const d=cannonDialogue(),actor=i=>(i+offset)%4;
        const hit=(i,now)=>d.impact('snobs',actor(i),now,still);
        const line=now=>d.line('snobs',now,0);
        const end=10+(still?islandFinale.stillEnd:islandFinale.end);
        assert.equal(d.hits(0),0);
        hit(1,1);hit(1,3);hit(3,5);hit(0,7);
        assert.equal(d.hits(7),15^(1<<actor(2)));
        assert.equal(d.finale(9),-1);
        hit(2,10);
        assert.equal(d.finale(10),0);
        assert.equal(line(10.5).text,'으악!');
        assert.equal(d.hits(10.7),15);
        hit(0,10.8);
        assert.equal(line(11).i,actor(2));
        assert.equal(line(10+islandFinale.start),null);
        assert.ok(d.finale(end-.01)>islandFinale.start);
        assert.equal(line(end-.01),null);
        assert.equal(d.finale(end),-1);
        assert.equal(d.hits(end),0);
        assert.equal(line(end).i,actor(3));
        assert.equal(line(end+islanders[actor(3)].seconds+.01).i,actor(0));
        hit(1,end+5);
        assert.equal(d.hits(end+5),1<<actor(1));
        hit(0,end+7);hit(2,end+9);hit(3,end+11);
        assert.equal(d.finale(end+11),0);
        d.reset();
        assert.equal(d.finale(end+12),-1);
        assert.equal(d.hits(end+12),0);
        assert.equal(d.line('root',end+12,0).text,undefined);
    }
});

test('whirlpool replies alternate independently of island shots and end on exit',()=>{
    const dialogue=cannonDialogue();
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
        const limbs=[-1,1].flatMap(side=>[false,true].map(arm=>({arm,side,joint:i===1 ? .5 : .74})));
        const p={i,at:M.id(),wide:1.2,limbs,head:{},panic:{}};
        flinch(p,0,.33,false);
        assert.ok(p.base[13]>.3);
        assert.equal(p.panic.hide,false);
        for(const limb of limbs){
            const anchor=limb.arm?[limb.side*.2*p.wide,1.35,0]:[limb.side*.1,limb.joint,0];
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
    const starts=[],stops=[],voice=encounterVoice();
    const ctx={
        decodeAudioData:async data=>data,
        createBufferSource:()=>({connect(){},start(){starts.push(this.buffer);},stop(){stops.push(this.buffer);}})
    };
    const delayed=new Promise(resolve=>{done=resolve;});
    t.mock.method(globalThis,'fetch',async url=>({ok:true,arrayBuffer:()=>url.pathname.endsWith('1.mp3')?delayed:'second'}));
    const first=voice.play({ctx},{key:'root',i:0},assert.fail);
    await voice.play({ctx},{key:'root',i:1},assert.fail);
    done('first');
    await first;
    assert.deepEqual(starts,['second']);
    voice.stop();
    assert.deepEqual(stops,['second']);
    const another=voice.play({ctx},{key:'root',i:0},assert.fail);
    voice.stop();
    await another;
    assert.deepEqual(starts,['second']);
});

test('every island turn lasts for its recording and rotates from the hit character',()=>{
    const dialogue=cannonDialogue();
    assert.equal(islanders.length,4);
    const checkRotation=(first,time)=>{
        for(let turn=0;turn<8;turn++){
            const i=(first+turn)%4;
            const end=time+islanders[i].seconds;
            for(const now of [time+.01,end-.01]){
                assert.equal(dialogue.line('snobs',now,5).i,i);
                assert.equal(dialogue.target(now,5),i);
            }
            time=end;
        }
    };
    checkRotation(0,5.1);
    const reply=dialogue.impact('snobs',1,40);
    assert.equal(dialogue.line('snobs',reply.until+.1,5),null);
    checkRotation(2,reply.until+.28);
});

test('each islander uses distinct packaged speech and cry clips with no device voices',async t=>{
    const requests=[],starts=[],voice=encounterVoice();
    const ctx={
        decodeAudioData:async data=>data,
        createBufferSource:()=>({connect(){},start(){starts.push(this.buffer);},stop(){}})
    };
    t.mock.method(globalThis,'fetch',async url=>{
        const file=url.pathname.split('/').at(-1);
        requests.push(file);
        assert.ok(readFileSync(url).length>1000);
        return {ok:true,arrayBuffer:()=>file};
    });
    voice.warm(null,'snobs');
    assert.deepEqual(requests,[]);
    voice.warm({ctx},'snobs');
    voice.warm({ctx},'snobs');
    const dialogue=cannonDialogue(),expected=[];
    for(let i=0;i<4;i++){
        for(const line of [{key:'snobs',i},dialogue.impact('snobs',i,i*5)]){
            expected.push('island-'+(i+1)+(line.text?'-cry':'-talk')+'.mp3');
            await voice.play({ctx},line,assert.fail);
        }
    }
    assert.deepEqual(requests,expected);
    assert.deepEqual(starts,expected);
});

test('failed clips can load on the next turn and never use a fallback while muted',async t=>{
    let loads=0,starts=0,misses=0;
    const voice=encounterVoice(),line={key:'snobs',i:2,text:'으악!'};
    const ctx={
        decodeAudioData:async data=>data,
        createBufferSource:()=>({connect(){},start(){starts++;},stop(){}})
    };
    t.mock.method(globalThis,'fetch',async()=>({ok:++loads>1,arrayBuffer:()=>1}));
    const missed=()=>{misses++;};
    await voice.play(null,line,missed);
    assert.equal(loads,0);
    await voice.play({ctx},line,missed);
    await voice.play({ctx},line,missed);
    assert.deepEqual({loads,misses,starts},{loads:2,misses:1,starts:1});
});
