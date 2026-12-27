import {test} from 'node:test';
import assert from 'node:assert/strict';
import {skyBird,meteorPath} from '../assets/js/sea/stars.js';
import {V} from '../assets/js/sea/geom.js';

test('a meteor stays on a single sky arc, from either side of a rolling deck',()=>{
    for(const aspect of [.42,.8,1.6,2.4])for(const fov of [.42,1.22,1.36])for(const reverse of [false,true]){
        const cam={dir:V.norm([1,.55,-.8]),up:V.norm([.1,1,-.03]),fov};
        const {uTrack,uPath}=meteorPath(cam,aspect,reverse);
        const normal=uTrack.slice(0,3),axis=uPath.slice(0,3),front=V.cross(normal,axis);
        const right=V.norm(V.cross(cam.dir,cam.up)),up=V.cross(right,cam.dir);
        assert.ok(Math.abs(V.len(front)-1)<1e-8);
        const chord=q=>V.add(front,V.mul(axis,uTrack[3]+q*uPath[3]));
        const first=chord(0),last=chord(1);
        const project=d=>[right,up].map((r,i)=>V.dot(d,r)/V.dot(d,cam.dir)/Math.tan(fov/2)/(i?1:aspect));
        const [x0,y0]=project(first),[x1,y1]=project(last);
        assert.ok(y1>.1&&y0>y1&&y0<.9);
        assert.ok(Math.abs(x0)<.95&&Math.abs(x1)<.95);
        assert.ok(reverse?x1<x0:x1>x0);
        if(aspect>1.1)assert.ok(x0*x1>0);
        for(const phase of [0,.25,.5,.75,1]){
            const ray=V.norm(V.mix(first,last,phase));
            assert.ok(Math.abs(V.dot(ray,normal))<1e-8);
            const q=(V.dot(ray,axis)/V.dot(ray,front)-uTrack[3])/uPath[3];
            assert.ok(Math.abs(q-phase)<1e-8);
        }
    }
});

test('a sky touch keeps the wings aligned at all bearings, including the zenith',()=>{
    for(const ray of [[0,1,0],[0,.6,.8],[-.8,.6,0],[0,.6,-.8]]){
        const {dx,dy}=skyBird(ray,1.1,.55,0);
        assert.ok(V.len(dx)>.1);
        assert.ok(Math.abs(V.len(dx)-V.len(dy))<1e-8);
        assert.ok(Math.abs(V.dot(ray,dx))+Math.abs(V.dot(ray,dy))+Math.abs(V.dot(dx,dy))<1e-8);
    }
});

test('the petrel fits both narrow and wide cameras without flattening the wings',()=>{
    for(const aspect of [.42,.56,1,1.6,2.4])for(const fov of [.42,1.1,1.36]){
        const {dx,dy}=skyBird([0,0,-1],fov,aspect,4);
        const vertical=Math.tan(fov*.5);
        assert.ok(V.len(dx)<=vertical*aspect*.6);
        assert.ok(V.len(dy)<=vertical*.44);
    }
});
