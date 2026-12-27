import test from 'node:test';
import assert from 'node:assert/strict';
import { Builder, STRIDE } from '../assets/js/sea/geom.js';
import { buildHarbor, harborFrame, ports } from '../assets/js/sea/harbor.js';
import { highlights, threshold } from '../assets/js/sea/stages.js';
import { plots } from '../assets/js/sea/memories.js';
import { harborTier } from '../assets/js/sea/progress.js';

const hz=255;
test('the stage guide includes the monthly milestones up to ten million',()=>{
    assert.deepEqual(ports.map(p=>p.min),[0,10,100,1000,10000,100000,500000,1000000,5000000,10000000]);
    assert.deepEqual(ports.map((_,i)=>threshold(i)),['10 미만','10 이상','100 이상','1,000 이상','1만 이상','10만 이상','50만 이상','100만 이상','500만 이상','1,000만 이상']);
});

test('monthly activity is independent of the highest earned stage and cumulative usage',()=>{
    assert.deepEqual(highlights({audienceTier:9,activeTier:4,uses30:30000,uses:80000,asOf:'2026-12-28'}),
        {monthly:'1만 명 이상',traffic:'3만 회 이상',usage:'8만 회 이상',date:'2026. 12. 28 기준'});
    assert.equal(highlights({audienceTier:4}).monthly,'집계 대기');
    assert.equal(highlights({activeTier:0}).monthly,'10 명 미만');
    assert.equal(highlights({activeTier:9}).monthly,'1,000만 명 이상');
    assert.equal(highlights({uses:80000}).traffic,'집계 대기');
    assert.equal(highlights({uses30:0}).traffic,'1만 회 미만');
    assert.equal(highlights({uses30:12345}).traffic,'집계 대기');
    assert.equal(highlights({uses:80123}).usage,'집계 대기');
});

test('each stage expands the physical waterfront and skyline and keeps the catalogue intact',()=>{
    const list=Array.from({length:36},(_,i)=>({slug:'shop'+i}));
    const order=list.slice(0,20).map(a=>a.slug);
    let previousWidth=0,previousHeight=0;
    for(let tier=0;tier<ports.length;tier++){
        const spots=plots(list,order,hz);
        let left=0,right=0,top=0;
        const pieces=[];
        const port=buildHarbor((opts,draw)=>{
            const b=new Builder();
            draw(b);
            assert.equal(b.d.length%(STRIDE*3),0);
            assert.equal(b.st.length,0);
            assert.ok(b.d.every(Number.isFinite));
            if(!opts.alpha)for(let i=0;i<b.d.length;i+=STRIDE){
                left=Math.min(left,b.d[i]);
                right=Math.max(right,b.d[i]);
                top=Math.max(top,b.d[i+1]);
            }
            const part={};
            pieces.push(part);
            return part;
        },tier,hz,spots);
        assert.equal(port.tier,tier);
        assert.ok(pieces.length<=(tier>=8?20:tier===7?17:tier===6?12:10));
        assert.ok(right-left>previousWidth*1.15,'wider waterfront at stage '+tier);
        assert.ok(top>previousHeight,'higher skyline at stage '+tier);
        previousWidth=right-left;previousHeight=top;
        assert.deepEqual(spots.map(s=>s.slug),list.map(a=>a.slug));
        assert.ok(spots.every(s=>s.board>0&&s.h>0&&[s.x,s.y,s.z].every(Number.isFinite)));
        assert.equal(new Set(spots.map(s=>[s.x,s.y,s.z].join())).size,list.length);
        port.step(3,false);
        const frozen=()=>pieces.map(p=>p.m&&Array.from(p.m));
        assert.ok(frozen().flat().filter(x=>x!==undefined).every(Number.isFinite));
        port.step(5,true);
        const pose=frozen();
        port.step(55,true);
        assert.deepEqual(frozen(),pose);
    }
});

test('wide view always reaches both ends and zoomed pans cannot lose the town',()=>{
    for(const port of ports)for(const aspect of [320/844,390/844,1,16/10,21/9]){
        const {fit}=harborFrame(port,hz,aspect,1);
        const wide=harborFrame(port,hz,aspect,fit,2000,2000);
        assert.ok(wide.frame*aspect>=port.span*1.1);
        assert.ok(Math.abs(wide.x)<=port.span*.025);
        assert.equal(wide.y,0);
        for(const dir of [-1,1]){
            const close=harborFrame(port,hz,aspect,3.2,dir*2024,-dir*2024);
            assert.ok(close.frame<wide.frame);
            assert.ok(Math.abs(close.x)<port.span/2);
            assert.ok(close.eye[1]>0&&close.eye[2]<hz-76);
            assert.ok(close.dir[2]>.9);
        }
    }
});

test('a missing decoration file falls back safely in a browser with storage disabled',async()=>{
    assert.equal(await harborTier(),0);
});

test('the Pages build publishes the selected stage on the first frame, including zero',async t=>{
    const {mkdtempSync,mkdirSync,readFileSync,rmSync,writeFileSync}=await import('node:fs');
    const {execFileSync}=await import('node:child_process');
    const {tmpdir}=await import('node:os');
    const {join}=await import('node:path');
    const {fileURLToPath}=await import('node:url');
    const cwd=mkdtempSync(join(tmpdir(),'harbor-'));
    t.after(()=>rmSync(cwd,{recursive:true,force:true}));
    const html=readFileSync(new URL('../index.html',import.meta.url),'utf8');
    assert.match(html, /월간 활성 고객<\/dt>[\s\S]*?최근 28~30일/);
    assert.match(html, /월간 유입량<\/dt>[\s\S]*?최근 30일/);
    assert.match(html, /누적 사용량<\/dt>[\s\S]*?기록 시작부터/);
    assert.doesNotMatch(html.match(/<div class="harbor-method">[\s\S]*?<\/dl>/)[0],/봇|AI|자동 요청/);
    writeFileSync(join(cwd,'index.html'),html);
    mkdirSync(join(cwd,'assets/data'),{recursive:true});
    const stamp=fileURLToPath(new URL('../scripts/stamp-harbor.mjs',import.meta.url));
    const build=(tier,figures={})=>{
        writeFileSync(join(cwd,'assets/data/keepsakes.json'),JSON.stringify({audienceTier:tier,...figures}));
        execFileSync(process.execPath,[stamp],{cwd,stdio:'pipe'});
        return readFileSync(join(cwd,'index.html'),'utf8');
    };
    for(const tier of [0,4,5,6,7,8,9]){
        assert.equal(build(tier),html.replace('id="sea"','id="sea" data-harbor-tier="'+tier+'"'));
    }
    const figures={activeTier:4,uses:80000,asOf:'2026-12-28'};
    const html9=build(9,figures);
    assert.match(html9,/data-harbor-tier="9" data-active-tier="4" data-uses="80000" data-as-of="2026-12-28"/);
    const current=build(9,{...figures,uses30:20000});
    assert.match(current,/data-uses30="20000"/);
    assert.equal(build(9,{...figures,uses30:20000}),current);
    assert.equal(build(9,figures),html9);
    for(const uses30 of [12345,-10000,90000,'10000'])
        assert.throws(()=>build(9,{...figures,uses30}));
    assert.equal(build(0),html.replace('id="sea"','id="sea" data-harbor-tier="0"'));
    assert.throws(()=>build(10));
    assert.throws(()=>build(3,figures));
    assert.throws(()=>build(4,{...figures,uses:88888}));
});
