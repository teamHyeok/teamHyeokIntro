import test from 'node:test';
import assert from 'node:assert/strict';
import apps from '../assets/data/apps.js';
import { Builder, M, STRIDE } from '../assets/js/sea/geom.js';
import { roomPlan, townPlan } from '../assets/js/sea/walk-map.js';
import { approach, exhibit } from '../assets/js/sea/room-look.js';
import { doorway } from '../assets/js/sea/walk-scene.js';
import { themes } from '../assets/js/sea/walk-interior.js';

const rooms=new Map(Object.entries(themes).map(([key,theme])=>[key,theme.at(-1)]));

function checkMesh(draw){
    const b=new Builder();
    draw(b);
    const a=b.d;
    assert.equal(b.st.length,0);
    assert.ok(a.length>0 && a.length%(3*STRIDE)===0);
    assert.ok(a.every(Number.isFinite));
    for(let i=0;i<a.length;i+=STRIDE){
        if(Math.abs(Math.hypot(a[i+3],a[i+4],a[i+5])-1)>1e-5)assert.fail('bad normal at '+i/STRIDE);
        if(i%(3*STRIDE)!==0)continue;
        const j=i+STRIDE,k=j+STRIDE;
        const x=a[j]-a[i],y=a[j+1]-a[i+1],z=a[j+2]-a[i+2];
        const u=a[k]-a[i],v=a[k+1]-a[i+1],w=a[k+2]-a[i+2];
        if(Math.hypot(y*w-z*v,z*u-x*w,x*v-y*u)<1e-12)assert.fail('degenerate triangle at '+i/(3*STRIDE));
    }
}

function walk(plan,from,to){
    const p={x:from.x,z:from.z};
    assert.ok(plan.free(p.x,p.z));
    const route=plan.route(p,to);
    assert.ok(route.length);
    for(const {x,z} of route){
        plan.move(p,x-p.x,z-p.z);
        assert.ok(plan.free(p.x,p.z));
        assert.ok(Math.hypot(p.x-x,p.z-z)<1e-6);
    }
    assert.ok(Math.hypot(p.x-to.x,p.z-to.z)<1e-6);
}

test('all twenty shop doors can be approached, opened and closed',()=>{
    const plan=townPlan(4,apps);
    assert.equal(rooms.size,20);
    assert.deepEqual(new Set(plan.shops.map(s=>s.app.slug)),new Set(rooms.keys()));
    for(const {i,stop,door,z,face} of plan.shops){
        walk(plan,stop,door);
        walk(plan,door,stop);
        // The return animation deposits the player closer to the door.
        walk(plan,{x:door.x,z:z+face*1.66},stop);
        const parts=[];
        const swing=doorway((draw,{pick})=>{
            checkMesh(draw);
            assert.equal(pick,61+i);
            const part={m:M.id()};
            parts.push(part);
            return part;
        },door.x,z,face,i,61+i);
        const [portal,leaf]=parts;
        const closed=leaf.m.slice(),preview={};
        assert.equal(portal.hide,true);
        swing(Math.PI/2,preview);
        assert.equal(portal.hide,false);
        assert.equal(portal.tex,preview);
        assert.notDeepEqual(leaf.m,closed);
        assert.ok(leaf.m.every(Number.isFinite));
        swing(0,null);
        assert.deepEqual(leaf.m,closed);
        assert.equal(portal.hide,true);
    }
});

for(const [slug,furnish] of rooms)test(slug+' has furniture, motion and a clear way back to the door',()=>{
    const plan=roomPlan(),parts=[];
    const animate=furnish(slug,{
        add(draw){
            checkMesh(draw);
            const part={m:M.id()};
            parts.push(part);
            return part;
        },
        block:plan.block,
        print(label,x,y,z,w,h,yaw=0){
            assert.ok(label.length && [x,y,z,w,h,yaw].every(Number.isFinite) && w>0 && h>0,
                'Invalid lettering transform for '+label+' (yaw '+yaw+')');
        }
    });
    const changed=new Set();
    animate(0);
    const start=parts.map(p=>p.m.slice());
    for(const time of [0,.18,1.95,7.72,29.1]){
        animate(time);
        parts.forEach(({m},i)=>{
            assert.ok(m.length===16 && m.every(Number.isFinite));
            if(m.some((x,k)=>x!==start[i][k]))changed.add(i);
        });
    }
    assert.ok(changed.size>0 && changed.size<parts.length);
    assert.ok(plan.blocks.length);
    for(const [l,n,r,s] of plan.blocks)assert.ok([l,n,r,s].every(Number.isFinite) && l<r && n<s);
    const arrival={x:0,z:3.55},aisle={x:0,z:-1.35},exit={x:0,z:2.18};
    assert.deepEqual(plan.route(arrival,aisle),[aisle]);
    walk(plan,arrival,aisle);
    walk(plan,aisle,exit);
    walk(plan,arrival,exit);
});

test('a tapped moving exhibit is approached from the aisle, stopping before obstacles',()=>{
    const plan=roomPlan(),part={m:M.t(0,1.55,-3)};
    const item=exhibit(new Builder().box(0,-.5,0,1,1,.1),part);
    const eye=[0,1.55,3.55],d=[0,0,-1];
    const target=approach([item],plan,eye,d);
    assert.ok(target.z<-.9&&target.z>-1.35);
    assert.ok(Math.abs(target.pitch)<.001);
    plan.block(0,.5,2,.53);
    const closer=approach([item],plan,eye,d);
    assert.ok(closer.z>1&&plan.free(closer.x,closer.z));
    part.m=M.t(2,1.5,-3);
    assert.equal(approach([item],plan,eye,d),null);
    assert.equal(approach([item],plan,eye,[0,0,1]),null);
});
