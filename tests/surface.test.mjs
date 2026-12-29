import {test} from 'node:test';
import assert from 'node:assert/strict';
import {M, V} from '../assets/js/sea/geom.js';
import {sampleSurface, sightline, waterContact, swellBands, orbitalScale, waveElevation} from '../assets/js/sea/surface.js';

test('hull samples invert the Gerstner mesh displacement under moving water',()=>{
    const steepness=swellBands.reduce((s,[x,z,a])=>s+Math.hypot(x,z)*a*orbitalScale,0);
    assert.ok(steepness>0&&steepness<1);
    for(const strength of [0,.26,.9,1])for(let i=0;i<1000;i++){
        const u=.184*i,v=-.3377*i,time=.1431*i;
        let x=u,z=v,y=0;
        for(const [kx,kz,a,omega] of swellBands){
            const phase=kx*u+kz*v+omega*time;
            const radius=orbitalScale*strength*a*Math.cos(phase)/Math.hypot(kx,kz);
            x+=kx*radius;
            z+=kz*radius;
            y+=a*strength*Math.sin(phase);
        }
        assert.ok(Math.abs(waveElevation(x,z,time,strength)-y)<.005);
    }
});

test('only an uncovered part of the sky can receive a star or moon gesture',()=>{
    const pixel=new Uint8Array([0,0,1,0,128,128,0,0,20,140,2,0]);
    const sample=i=>sampleSurface(pixel,i,7,5,15,11);
    assert.deepEqual(sample(4),{sky:true,distance:0,nx:0,ny:0});
    assert.equal(sample(8),null);
    assert.equal(sample(0).sky,false);
});

test('the range from the sea pass reconstructs a point on the visible wave',()=>{
    const eye=[13,37,89];
    const vp=M.mul(M.persp(1.14,393/710,.3,4200),M.look(eye,[3,2,-16],[0,1,0]));
    for(const d of [20.125,31.06,120.67,619.21]){
        const n=Math.round(d*64);
        const sample=sampleSurface([n>>8,n&255,1,0],0,210,292,394,711);
        assert.ok(Math.abs(sample.distance-d)<1/100);
        const ray=sightline(sample,eye,vp);
        const position=V.add(eye,V.mul(ray,sample.distance));
        const [x,y]=M.pt(vp,position);
        assert.ok(Math.abs(x-sample.nx)<1e-8&&Math.abs(y-sample.ny)<1e-8);
    }
});

test('the ripple moves with flowing water but avoids the whirlpool in world space',()=>{
    const cam={eye:[5,8,12],fov:1.1},ray=[0,-.6,-.8];
    const at=(d,flow=[0,0])=>waterContact({distance:d},ray,cam,.55,flow,[5,-70,15,10],1);
    const tap=at(10,[123,-26]);
    assert.deepEqual(tap.wave.slice(0,3),[128,-22,0]);
    assert.equal(tap.time,1);
    assert.equal(at(100,[123,-26]),null);
    assert.equal(at(0),null);
    assert.equal(at(1023.98),null);
    assert.ok(at(660).wave[3]<=42);
});

test('one clipped fingertip read yields both a nearby target and the exact background when empty',async()=>{
    const {Renderer}=await import('../assets/js/sea/render.js');
    let reads=0,handle=false;
    const fake={
        w:16,h:12,read:new Uint8Array(4),fb:{},
        c:{getBoundingClientRect:()=>({left:12,top:16,right:20,bottom:22,width:8,height:6})},
        g:{
            bindFramebuffer(){},readBuffer(){},
            readPixels(x,y,w,h,_format,_type,bytes){
                reads++;
                assert.ok(x>=0&&y>=0&&x+w<=16&&y+h<=12);
                for(let i=0;i<w;i++)for(let j=0;j<h;j++){
                    const px=x+i,py=y+j;
                    const target=handle&&px===1&&py===10;
                    bytes.set([px,py,px===15?2:1,target?7:0],4*(j*w+i));
                }
            }
        }
    };
    const hit={};
    const pick=(x,y)=>Renderer.prototype.pick.call(fake,x,y,2,3,hit);
    assert.equal(pick(12,16),0);
    assert.equal(hit.surface.distance,11/64);
    assert.equal(hit.surface.sky,false);
    assert.equal(reads,1);
    handle=true;
    assert.equal(pick(12,16),7);
    assert.equal(hit.surface,null);
    assert.equal(hit.behind.distance,11/64);
    assert.equal(hit.gap,Math.SQRT2/2);
    assert.equal(reads,2);
    assert.equal(pick(20,22),0);
    assert.equal(hit.surface,null);
    assert.equal(reads,3);
    assert.equal(pick(21,22),0);
    assert.equal(reads,3);
});

test('the water shutter follows fast travel and leaves still or non-sailing views sharp',async()=>{
    const {Renderer}=await import('../assets/js/sea/render.js');
    const vp=M.persp(1,1,.3,4200);
    const scene={pal:{night:1,L:[0,0,1]},cam:{eye:[0,0,0]},ships:[0,0,1,0],speed:15,hull:{}};
    const fake={fb:{},white:{},noTrack:new Float32Array(3)};
    const film=change=>Renderer.prototype.film.call(fake,{...scene,...change},vp,.3,4200);
    for(const change of [{speed:3.8},{speed:7},{still:true},{hull:null}]){
        assert.equal(film(change).uTravel,fake.noTrack);
    }
    assert.equal(film({hull:null}).uCinema,0);
    assert.ok(film({}).uTravel[2]>0);
    assert.ok(film({ships:[0,0,0,-1]}).uTravel[0]>0);
    assert.ok(film({ships:[0,0,0,1]}).uTravel[0]<0);
    assert.equal(film({}).uRays,0);
});
