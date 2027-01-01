import { test } from 'node:test';
import assert from 'node:assert/strict';
import { wingLight } from '../assets/js/sea/stars.js';
import { M, V } from '../assets/js/sea/geom.js';
import { driftJellies, positionParts } from '../assets/js/sea/world.js';
import { PALETTES } from '../assets/js/sea/sky.js';
import { startMoonlight } from '../assets/js/sea/atlas.js';
import { moonStopover, moonJourney, moonlightEffects, frogView, whaleView, jellyView, frameJellies, bellAt, jellyBird } from '../assets/js/sea/moonlight.js';

test('moonlight stops advance once after ten idle seconds of visible scene time',()=>{
    const labels=[];
    let departures=0;
    const stop=moonStopover(n=>labels.push(n),()=>departures++);
    stop.step(100);
    stop.wait(100);
    stop.step(100.4);
    stop.step(109.8);
    assert.deepEqual(labels,[10,1]);
    assert.equal(departures,0);
    stop.step(110);
    stop.step(140);
    stop.leave();
    assert.equal(departures,1);
});

test('holding, taking time at a stop, departing early and cancelling have separate outcomes',()=>{
    let departures=0;
    const stop=moonStopover(()=>{},()=>departures++);
    stop.wait(0);
    stop.step(11,true);
    stop.step(20);
    stop.wait(20);
    stop.step(29.99);
    assert.equal(departures,0);
    stop.leave();
    assert.equal(departures,1);
    stop.step(30);
    stop.wait(55);
    stop.cancel();
    stop.step(100);
    assert.equal(departures,1);
});

test('pause survives incidental activity, resume offers ten seconds and Next still works',()=>{
    const labels=[];
    let departures=0;
    const stop=moonStopover(n=>labels.push(n),()=>departures++);
    stop.wait(0);
    stop.step(8.3);
    stop.toggle(9);
    stop.wait(31);
    stop.step(60,true);
    stop.step(90);
    assert.deepEqual(labels,[10,2,null]);
    assert.equal(departures,0);
    stop.toggle(90);
    stop.step(99.9);
    assert.equal(departures,0);
    stop.step(100);
    assert.equal(departures,1);
    stop.wait(104);
    stop.toggle(105);
    stop.leave();
    stop.step(140);
    assert.equal(departures,2);
    stop.wait(170);
    stop.step(180);
    assert.equal(departures,3);
});

test('the final light is a one-shot that manual lighting or leaving can cancel',()=>{
    let lights=0;
    const finale=moonStopover(()=>{},()=>lights++,6);
    finale.wait(0);
    finale.step(5.9);
    assert.equal(lights,0);
    finale.step(6);
    finale.step(60);
    assert.equal(lights,1);
    finale.wait(60);
    finale.cancel();
    finale.step(70);
    assert.equal(lights,1);
});

function tab(initial){
    let value=initial;
    return ()=>({
        getItem:()=>value,
        setItem:(_,v)=>{value=v;},
        removeItem:()=>{value=null;}
    });
}
const route=journey=>startMoonlight((first,rest)=>journey.sail(first),journey.pending);

test('the chart resumes the unfinished leg without changing the helm or replaying a previous stop',()=>{
    const storage=tab(),j=moonJourney(storage);
    route(j);
    j.arrive('map');
    assert.equal(moonJourney(storage).pending,'frog');
    j.arrive('frog');j.light('frog',true);j.light('frog',true);
    assert.deepEqual(JSON.parse(storage().getItem()),{stop:'whale',lamps:1});
    j.light('whale',false);
    assert.equal(j.roaming,2);
    j.light('jelly',false);
    assert.equal(j.roaming,0);
    const resumed=moonJourney(storage);
    startMoonlight((first,rest)=>{
        assert.deepEqual([first,...rest],['whale','jelly']);
        resumed.sail(first);
    },resumed.pending);
    assert.equal(resumed.lamps,1);
    assert.equal(moonJourney(storage).pending,'whale');
    resumed.arrive('whale');resumed.light('whale',true);
    assert.deepEqual(JSON.parse(storage().getItem()),{stop:'jelly',lamps:3});
    route(resumed);resumed.arrive('jelly');
    assert.equal(moonJourney(storage).pending,'jelly');
    resumed.light('jelly',true);
    assert.equal(storage().getItem(),null);
    assert.equal(moonJourney(storage).pending,null);
    route(resumed);
    assert.equal(resumed.lamps,0);
    assert.equal(resumed.pending,'frog');
});

test('a tour works with either, both or neither greeting, even without session storage',()=>{
    for(const storage of [()=>{throw Error('disabled');},tab('{'),tab('{"stop":"root","lamps":1}'),tab('{"stop":"whale","lamps":-1}')]){
        const j=moonJourney(storage);
        assert.equal(j.pending,null);
        for(let mask=0;mask<4;mask++){
            route(j);
            j.arrive('frog');
            if(mask&1)j.light('frog',true);
            route(j);j.arrive('whale');
            if(mask&2)j.light('whale',true);
            assert.equal(j.lamps,mask);
            route(j);j.arrive('jelly');j.light('jelly',true);
            assert.equal(j.pending,null);
        }
    }
});

function shoal(aspect,t=0,hour='night'){
    const pos=[117,78,-456],jelly={m:M.t(...pos)},pal={...PALETTES[hour]};
    const jl=[[0,0,0,1],[-34,18,-34,.7],[27,25,-26,.6],[-60,-6,-70,.82],[64,44,-80,.74],[8,58,-60,.46]]
        .flatMap((j,i)=>[0,1].map(()=>({j,ph:i*1.7,base:M.id(),on:jelly})));
    const W={jl,mons:{jelly}};
    driftJellies(jl,t,9,false,false);
    frameJellies(W,pal,aspect);
    positionParts(jl);
    const cam={...jellyView(pos,aspect),up:[0,1,0]};
    const view=M.look(cam.eye,V.add(cam.eye,cam.dir));
    const vp=M.mul(M.persp(cam.fov,aspect,.25,3200),view);
    return {W,cam,vp,pal};
}

test('six moving heads and their tentacles are independently tappable, with the giant behind the camera',()=>{
    for(const [width,height] of [[320,768],[393,852],[744,980],[915,412],[1280,720],[1920,810]]){
        const aspect=width/height,rect={width,height,left:8,top:17};
        for(const t of [0,1.8,3.1,7.3,13.8]){
            const {W,vp,cam}=shoal(aspect,t);
            for(const x of [-165,0])assert.ok(V.dot(cam.dir,V.sub([x,150,-1450],cam.eye))<0);
            for(let i=0;i<6;i++){
                for(const y of [2,-15]){
                    const [u,v]=M.pt(vp,M.pt(W.jl[2*i].m,[0,y,0]));
                    assert.ok(Math.max(Math.abs(u),Math.abs(v))<1);
                    const chosen=bellAt(W.jl,vp,rect,8+(1+u)*width/2,17+(1-v)*height/2,14);
                    assert.equal(chosen,i,`bell ${i} at ${width}×${height}`);
                }
            }
            assert.equal(bellAt(W.jl,vp,rect,11,20),-1);
        }
    }
});

test('the petrel unfolds clear of the moon and inside the frame from day to night',()=>{
    for(const aspect of [.39,.46,.72,.9,1,1.2,1.5,1.8,2.46])for(const hour of ['day','dusk','night']){
        const {cam,vp,pal}=shoal(aspect,0,hour);
        const {ray,time,dx,dy}=jellyBird(cam,aspect,4,false);
        assert.ok(time>6);
        assert.equal(jellyBird(cam,aspect,4,true).time,4);
        for(const [x,y] of [[-1,.36],[1,.5],[0,0],[-.33,-.47],[.22,-.52]]){
            const direction=V.add(ray,V.add(V.mul(dx,x),V.mul(dy,y)));
            assert.ok(V.dot(V.norm(direction),pal.L)<Math.cos(pal.moonR));
            const [u,v]=M.pt(vp,V.add(cam.eye,V.mul(direction,2000)));
            assert.ok(Math.abs(u)<.99&&v>.15&&v<.93,`${aspect}: ${u} ${v}`);
        }
    }
});

test('light starts at the selected bell, forks twice and holds the complete scene in reduced motion',()=>{
    const {cam,W}=shoal(.46);
    for(let chosen=0;chosen<6;chosen++){
        const fx=moonlightEffects(),bird=jellyBird(cam,.46,10,false);
        fx.light(10,chosen,chosen%4);
        const light=(time,still=false)=>{
            fx.frame(W,cam,{focus:'jelly',now:time,bird,still});
            return W.jl.filter((p,i)=>i%2===0&&p.glow>0);
        };
        assert.deepEqual(light(10.22),[W.jl[2*chosen]]);
        assert.equal(light(10.85).length,3);
        assert.equal(light(11.4).length,6);
        assert.equal(light(10,true).length,6);
        const settled=W.jl.map(p=>p.glow);
        light(40,true);
        assert.deepEqual(W.jl.map(p=>p.glow),settled);
        fx.reset(40);
        assert.equal(fx.frame(W,cam,{now:40,lamps:0}),null);
    }
});

test('the two companions travel from the heart to the correct wing tips',()=>{
    const p=[0,0];
    for(const side of [-1,1]){
        wingLight(side,0,p);
        assert.ok(p.every(c=>c===0));
        let x=0;
        for(let i=1;i<=90;i++){
            wingLight(side,i/90,p);
            assert.ok(p[0]*side>=x);
            x=p[0]*side;
        }
        assert.deepEqual(p,[side,.43+side*.07]);
    }
});

test('short landscape phones keep the left wing clear of the sound and sky controls',()=>{
    for(const [w,h] of [[568,320],[640,360],[740,360],[844,390],[915,412]]){
        const {cam,vp}=shoal(w/h);
        const {ray,dx,dy}=jellyBird(cam,w/h,4,true,w);
        const left=V.add(V.sub(ray,dx),V.mul(dy,.36));
        const [x]=M.pt(vp,V.add(cam.eye,V.mul(left,2000)));
        assert.ok((1+x)*w/2>116);
    }
});

test('the departing lantern and the whale stay in view across screen sizes',()=>{
    for(const a of [.37,.46,.55,.72,1,1.25,1.45,1.77,2.2]){
        const frog=[96,0,-283],whale=[-452,196,-471];
        const projection=c=>M.mul(M.persp(c.fov,a,.25,3200),M.look(c.eye,V.add(c.eye,c.dir)));
        const f=projection(frogView(frog,a,{})),w=projection(whaleView(whale,a,{}));
        const deck=M.mul(M.t(...frog),M.ry(.16));
        for(const t of [0,1,2,3,4,5,6]){
            const p=[5*Math.sin(2.67*t)-3,25.8+3.7*Math.cos(2.15*t),22+4*Math.sin(2.3*t)];
            const [x,y]=M.pt(f,M.pt(deck,p));
            assert.ok(Math.max(Math.abs(x),Math.abs(y))<1);
            const m=M.mul(M.t(whale[0]+8*Math.sin(t),whale[1],whale[2]),M.ry(1.05+.12*Math.cos(t)));
            for(const q of [[0,0,-74],[36,9,90],[-36,9,90]]){
                const [u,v]=M.pt(w,M.pt(m,q));
                assert.ok(Math.max(Math.abs(u),Math.abs(v))<1);
            }
        }
    }
});

test('a free-sailing companion follows the bow briefly, never interfering with an unrelated destination',()=>{
    const fx=moonlightEffects(),W={me:{m:M.id()},frog:{m:M.id()},whaleNow:M.id()};
    const lights=[];
    fx.greet(0);
    fx.frame(W,null,{now:.2,focus:'frog',lamps:1,lights});
    assert.equal(lights.length,1);
    assert.ok(lights[0].p.every(Number.isFinite));
    fx.reset(1);
    assert.ok(fx.frame(W,null,{lamps:1,now:7,travel:0}));
    assert.equal(fx.frame(W,null,{lamps:1,now:7,route:{key:'root'}}),null);
    assert.equal(fx.frame(W,null,{lamps:1,now:21}),null);
    assert.ok(fx.frame(W,null,{lamps:1,now:21,route:{key:'whale'}}));
    fx.ride(22);
    fx.frame(W,null,{now:23,focus:'whale',riding:true,lights,lamps:1});
    assert.equal(lights.length,3);
    assert.notDeepEqual(lights[1].c,lights[2].c);
});
