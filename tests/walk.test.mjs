import test from 'node:test';
import assert from 'node:assert/strict';
import { Builder, M, STRIDE } from '../assets/js/sea/geom.js';
import { stages } from '../assets/js/sea/stages.js';
import { townPlan, doorInView } from '../assets/js/sea/walk-map.js';
import { shop, hangingSign } from '../assets/js/sea/walk-shops.js';
import { life } from '../assets/js/sea/walk-life.js';
import { garden } from '../assets/js/sea/walk-garden.js';
import { skyline } from '../assets/js/sea/walk-skyline.js';

const pier={x:0,z:16};
const apps=Array.from({length:47},(_,i)=>({slug:'work-'+i}));

test('each door remains reachable from its shopfront and across a narrow street',()=>{
    const {shops}=townPlan(4,apps);
    for(const s of shops){
        assert.equal(doorInView(shops,s.stop),s);
        assert.equal(doorInView(shops,s.door),s);
        const look={...s.door,z:s.z+s.face*4.75};
        assert.equal(doorInView(shops,look),s);
        assert.notEqual(doorInView(shops,{...look,yaw:look.yaw+Math.PI},s),s);
        assert.notEqual(doorInView(shops,{...look,z:s.z-s.face},s),s);
    }
});

test('turning slightly keeps the visible door while looking away clears it',()=>{
    const {shops}=townPlan(4,apps);
    const first=shops[0];
    const approach={x:-4,z:4.55,yaw:-.31};
    assert.equal(doorInView(shops,approach),first);
    const edge={...first.door,z:6.55};
    assert.equal(doorInView(shops,edge),null);
    assert.equal(doorInView(shops,edge,first),first);
    assert.equal(doorInView(shops,{...edge,z:7.2},first),null);
    assert.equal(doorInView(shops,{...first.door,yaw:Math.PI},first),null);
    assert.equal(doorInView(shops,{x:0,z:3.5,yaw:0}),null);
    assert.equal(doorInView(shops,{x:0,z:3.5,yaw:-.97}),first);
});

test('every upgrade extends both shores, keeps old destinations and fits the entire catalogue',()=>{
    let previous;
    for(const tier of stages.keys()){
        const plan=townPlan(tier,apps);
        const names=new Set(plan.places.map(p=>p.name));
        assert.equal(names.size,plan.places.length);
        if(previous){
            assert.ok(plan.width>previous.width && plan.back<previous.back);
            assert.ok(names.size>previous.places.length);
            for(const p of previous.places)assert.ok(names.has(p.name));
        }
        assert.deepEqual(plan.shops.flatMap(s=>s.entries.map(a=>a.slug)).sort(),apps.map(a=>a.slug).sort());
        for(const s of plan.shops){
            assert.equal(s.app,s.entries[0]);
            assert.ok((s.stop.z-s.z)*s.face>0);
            assert.ok(Math.cos(s.stop.yaw)*s.face>.99);
        }
        previous=plan;
    }
});

// Drive each route through the actual collision code. A graph search alone
// would miss a blocked corner introduced when grid turns are removed.
function walk(plan,from,to){
    const p={x:from.x,z:from.z};
    const path=plan.route(p,to);
    const label='tier '+plan.tier+' to '+(to.name??[to.x,to.z]);
    assert.ok(path.length,label);
    for(const target of path){
        const distance=()=>Math.hypot(target.x-p.x,target.z-p.z);
        let budget=Math.ceil(distance()/.08)+8;
        while(distance()>.001 && budget-- > 0){
            const fraction=Math.min(1,.08/distance());
            plan.move(p,(target.x-p.x)*fraction,(target.z-p.z)*fraction);
            assert.ok(plan.free(p.x,p.z),label);
        }
        assert.ok(distance()<.001,label);
    }
    assert.ok(Math.hypot(to.x-p.x,to.z-p.z)<.001,label);
}

test('the pier connects to every landmark, shop and bench in both directions at each stage',()=>{
    for(const tier of stages.keys()){
        const plan=townPlan(tier,apps);
        assert.ok(plan.free(pier.x,pier.z));
        const stops=[...plan.places,...plan.shops.map(s=>s.stop),...plan.benches.map(s=>s.stop)];
        for(const stop of stops){
            assert.ok(plan.free(stop.x,stop.z),'blocked stop at tier '+tier+' '+(stop.name??stop.x));
            walk(plan,pier,stop);
            walk(plan,stop,pier);
        }
    }
});

test('invalid targets, water and obstacles cannot be entered even after a long frame',()=>{
    const plan=townPlan(4,[]);
    for(const [x,z] of [[NaN,0],[0,Infinity],[0,20],[3,12],[plan.width,-9],[0,plan.back],[0,plan.fountain.z]]){
        assert.equal(plan.free(x,z),false);
        assert.deepEqual(plan.route(pier,{x,z}),[]);
    }
    for(const [x0,z0,x1,z1] of plan.blocks)assert.equal(plan.free((x0+x1)/2,(z0+z1)/2),false);
    const p={...pier};
    plan.move(p,100,0);
    assert.ok(p.x>1 && p.x<2 && plan.free(p.x,p.z));
    const end={...pier};
    plan.move(end,0,100);
    assert.ok(end.z>19 && end.z<20 && plan.free(end.x,end.z));
    const fountain={x:0,z:-19};
    plan.move(fountain,0,-20);
    assert.ok(fountain.z<-19 && fountain.z>plan.fountain.z && plan.free(fountain.x,fountain.z));
    // Sliding along a wall should still allow progress on the unobstructed axis.
    const street={x:0,z:-3};
    plan.move(street,40,1);
    assert.ok(street.x>3 && street.x<4 && Math.abs(street.z+2)<1e-6);
    const lamp={x:0,z:-1.15};
    plan.move(lamp,6,0);
    assert.ok(lamp.x>3 && lamp.x<3.58 && plan.free(lamp.x,lamp.z));
});

function mesh(draw){
    const b=new Builder();
    draw(b);
    assert.equal(b.st.length,0);
    assert.ok(b.d.length>0 && b.d.length%(STRIDE*3)===0);
    assert.ok(b.d.every(Number.isFinite));
    for(let i=0;i<b.d.length;i+=STRIDE){
        const length=Math.hypot(b.d[i+3],b.d[i+4],b.d[i+5]);
        if(Math.abs(length-1)>1e-5)assert.fail('bad normal at vertex '+i/STRIDE);
    }
    return b.d;
}

test('every shop has finite geometry inside its six-metre frontage',()=>{
    for(const {i} of townPlan(0,apps).shops){
        mesh(b=>hangingSign(b,i));
        const data=mesh(b=>shop(b,i));
        for(let k=0;k<data.length;k+=STRIDE)if(Math.abs(data[k])>3.001)assert.fail('shop '+i+' overlaps its neighbour');
    }
});

test('the skyline stays clear of the promenade and the wheel moves deterministically',()=>{
    for(const tier of stages.keys()){
        const {width,back}=townPlan(tier,apps);
        const parts=[];
        const step=skyline(draw=>{
            const part={m:M.id(),data:mesh(draw)};
            parts.push(part);
            return part;
        },tier);
        const pose=t=>{
            step(t);
            return parts.map(p=>p.m.slice());
        };
        const start=pose(0);
        const later=pose(11);
        if(tier>=4)assert.notDeepEqual(start,later);
        assert.deepEqual(pose(0),start);
        for(const matrices of [start,later])matrices.forEach((m,i)=>{
            assert.ok(m.length===16 && m.every(Number.isFinite));
            const data=parts[i].data;
            for(let k=0;k<data.length;k+=STRIDE){
                const x=m[0]*data[k]+m[4]*data[k+1]+m[8]*data[k+2]+m[12];
                const z=m[2]*data[k]+m[6]*data[k+1]+m[10]*data[k+2]+m[14];
                if(Math.abs(x)<width && z>back && z<7)assert.fail('skyline inside tier '+tier+' promenade');
            }
        });
    }
});

test('the benches, cats and fountain stay interactive as the harbour grows',()=>{
    for(const tier of [0,2,4,9]){
        const parts=[],picks=new Set();
        function add(draw,style={}){
            mesh(draw);
            const part={m:M.id()};
            parts.push(part);
            if(style.pick)picks.add(style.pick);
            return part;
        }
        const park=garden(add,townPlan(tier,apps)),street=life(add,tier);
        for(const t of [0,2,5,13,34,55]){
            park(t);street(t,[0,3.14,3.12]);
            assert.ok(parts.every(q=>q.m.length===16&&q.m.every(Number.isFinite)));
        }
        assert.deepEqual([...picks].sort(),tier>=2?[41,42,44,45,46,47]:[41,42,44,45,46]);
    }
});
