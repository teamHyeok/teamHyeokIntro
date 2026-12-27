import test from 'node:test';
import assert from 'node:assert/strict';
import apps from '../assets/data/apps.js';
import { activities, atExhibit, passport } from '../assets/js/sea/try-hall.js';
import { cases, matchLog } from '../assets/js/sea/try-case.js';
import { hz } from '../assets/js/sea/try-keys.js';

test('every shop in the public catalogue has its own playable activity',()=>{
    assert.deepEqual(Object.keys(activities).sort(),apps.map(a=>a.slug).sort());
    assert.equal(new Set(Object.values(activities).map(a=>a.title)).size,apps.length);
    for(const a of Object.values(activities)){
        assert.equal(typeof a.mount,'function');
        assert.ok(a.title.trim()&&a.hint.trim());
    }
});

test('only the actual piano, keyboard and three washing machines get immediate hits',()=>{
    assert.equal(atExhibit('yesulgadeul',[2.85,.87,-2.3]),'keys');
    assert.equal(atExhibit('yesulgadeul',[0,1.2,-2.3]),undefined);
    assert.equal(atExhibit('nyangnyang-tuner',[0,.85,-3]),'keys');
    assert.equal(atExhibit('nyangnyang-tuner',[0,2.2,-4.24]),undefined);
    for(let i=0;i<3;i++){
        const x=(i-1)*2.21;
        assert.equal(atExhibit('ppallae-mystery',[x,1.08,-3.26]),'washer'+i);
        assert.equal(atExhibit('ppallae-mystery',[x,2.64,-4.73]),undefined);
    }
});

test('keyboard uses concert pitch and doubles frequency at each octave',()=>{
    assert.equal(hz(9),440);
    assert.ok(Math.abs(hz(0)-261.6256)<.001);
    for(let i=0;i<=12;i++)assert.equal(hz(i+12),2*hz(i));
});

test('each laundry case has one possible machine and one witness consistent with all statements',()=>{
    // For each permutation, p[i] is the machine used by the ith witness.
    const possible=[[0,1,2],[0,2,1],[1,0,2],[1,2,0],[2,0,1],[2,1,0]];
    const facts=[
        ([a,b,c],start,end,len)=>end[a]===Math.min(...end)&&len[b]===30&&len[c]===20,
        ([a,b,c],start,end)=>a===0&&start[b]<start[a]&&end[c]===Math.max(...end),
        ([a,b,c],start,end,len)=>a+1===b&&b===2&&len[c]!==30
    ];
    const expected=[['단비',1],['겨울',2],['바다',0]];
    assert.equal(cases.length,expected.length);
    for(const [index,c] of cases.entries()){
        const start=c.logs.map(([t])=>t),len=c.logs.map(([,d])=>d);
        const end=start.map((n,i)=>n+len[i]);
        const permutations=possible.filter(p=>facts[index](p,start,end,len));
        assert.equal(permutations.length,1,c.title);
        assert.deepEqual(c.owners,[0,1,2].map(i=>permutations[0].indexOf(i)));
        const machines=[0,1,2].filter(i=>matchLog(c,i));
        assert.equal(machines.length,1,c.title);
        const [machine]=machines;
        assert.deepEqual([c.names[c.owners[machine]],machine],expected[index]);
    }
});

test('stamp book tolerates unavailable, corrupted, duplicate and retired entries',()=>{
    const read=raw=>passport({getItem:()=>raw});
    assert.deepEqual([...passport({getItem(){throw Error('disabled');}})],[]);
    assert.deepEqual([...read('invalid')],[]);
    assert.deepEqual([...read('["yesulgadeul","gone","yesulgadeul","__proto__"]')],['yesulgadeul']);
});
