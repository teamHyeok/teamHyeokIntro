import { test } from 'node:test';
import assert from 'node:assert/strict';
import { M, V } from '../assets/js/sea/geom.js';
import { beaconProgress } from '../assets/js/sea/beacon.js';
import { maxPoints, maxPaths, pointsIn, skyBook, skyPlane, validSketch } from '../assets/js/sea/constellation.js';
import { prune } from '../assets/js/sea/star-workshop.js';
import { coveView, nearest, starShoal } from '../assets/js/sea/shoal.js';
import { paperBounds, printLabel } from '../assets/js/sea/sea-postcard.js';
import { reef } from '../assets/js/sea/signal.js';
import { bearing, chart, voyage, distance } from '../assets/js/sea/navigation.js';

function memory(value){
    return {
        getItem(){return value;},
        setItem(k,v){value=v;},
        removeItem(){value=null;}
    };
}
const blocked=()=>{throw Error('storage denied');};

test('the lighthouse signal requires the key, persists and never demotes an unlocked shoal',()=>{
    const storage=memory('bogus'),a=beaconProgress(storage),b=beaconProgress(storage);
    assert.equal(a.beam,false);
    assert.equal(a.unlock('beam'),false);
    assert.equal(a.unlock('unknown'),false);
    assert.ok(a.unlock('key'));
    assert.ok(b.key);
    assert.ok(b.unlock('beam'));
    assert.ok(a.beam);
    assert.ok(a.unlock('found'));
    assert.equal(b.unlock('key'),false);
    storage.removeItem();
    assert.ok(b.found);
    assert.ok(a.found);
    const no=beaconProgress({getItem:blocked,setItem:blocked});
    for(const k of ['key','beam','found'])assert.ok(no.unlock(k)&&no[k]);
});

const sketch=[[[127,921],[640,21]],[[311,201]]];
test('sky drawings require finite bounded coordinates and have no implicit write-through',()=>{
    const storage=memory(),book=skyBook(storage);
    const paths=structuredClone(sketch);
    assert.ok(book.write(paths));
    paths[0][0][0]=200;
    book.read()[1].pop();
    for(const bad of [null,{},[],[[]],[[null]],[[1]],[[[0,1,2]]],[[[.1,0]]],[[[0,NaN]]],
        [[[-1,7]]],[[[0,1001]]],Array(maxPaths+1).fill([[0,0]]),[Array(maxPoints).fill([0,0]),[[0,0]]]]){
        assert.equal(validSketch(bad),false);
        assert.equal(book.write(bad),false);
        assert.equal(skyBook(memory(JSON.stringify(bad))).filled,false);
    }
    assert.equal(skyBook(memory('not-json')).filled,false);
    assert.equal(skyBook(memory(' '.repeat(3000)+JSON.stringify(sketch))).filled,false);
    assert.deepEqual(book.read(),sketch);
    assert.deepEqual(skyBook(storage).read(),sketch);
    assert.ok(book.erase());
    assert.equal(skyBook(storage).filled,false);
});

test('storage denial still allows erasing a tab drawing and reports failure for a persisted one',()=>{
    const book=skyBook({getItem:blocked,setItem:blocked,removeItem:blocked});
    assert.equal(book.write(sketch),false);
    assert.deepEqual(book.read(),sketch);
    assert.ok(book.erase());
    assert.equal(book.filled,false);
    const old=skyBook({...memory(JSON.stringify(sketch)),setItem:blocked,removeItem:blocked});
    assert.equal(old.write([[[32,78]]]),false);
    assert.equal(old.erase(),false);
    assert.ok(old.filled);
});

test('long freehand paths shed interior points before losing corners, dots or stroke ends',()=>{
    const line=Array.from({length:201},(_,i)=>[i*5,Math.abs(i-100)*9]);
    const paths=[line,[[777,121]]];
    prune(paths,12);
    assert.equal(pointsIn(paths),12);
    for(const [x,y] of [[0,900],[500,0],[1000,900]])assert.ok(line.some(p=>p[0]===x&&p[1]===y));
    assert.deepEqual(paths[1],[[777,121]]);
    assert.ok(validSketch(paths));
});

function projection({eye,dir,fov},aspect){
    return M.mul(M.persp(fov,aspect,.1,900),M.look(eye,V.add(eye,dir)));
}
test('a square drawing retains orientation and proportions on either camera',()=>{
    for(const aspect of [.41,1,2.24]){
        const cam=coveView(aspect);
        cam.dir=V.norm([.75,.39,-.6]);
        const at=skyPlane(cam.eye,cam.dir,220,41);
        const vp=projection(cam,aspect);
        const [x,y]=M.pt(vp,at([0,0])),[u,v]=M.pt(vp,at([1000,1000]));
        assert.ok(u>x&&v<y);
        assert.ok(Math.abs((u-x)*aspect-(y-v))<1e-5);
    }
});

test('three beacons remain separate touch targets, including after rotating and zooming',()=>{
    const pins=[[-10.8,3.35,0],[0,3,11],[10.8,3.35,0]];
    for(const [width,height] of [[320,568],[393,852],[568,320],[1366,768]]){
        for(const zoom of [1,width<height?1.1:1.24]){
            const a=width/height,cam=coveView(a);
            cam.fov/=zoom;
            const vp=projection(cam,a),rect={width,height,left:11,top:23};
            pins.forEach((pin,i)=>{
                const [x,y]=M.pt(vp,pin);
                assert.ok(Math.max(Math.abs(x),Math.abs(y))<1);
                const px=rect.left+(x+1)*width/2,py=rect.top+(1-y)*height/2;
                assert.equal(nearest(vp,rect,pins,px+5,py-9),i);
                assert.equal(nearest(vp,rect,pins.map(p=>p===pin?null:p),px,py),-1);
            });
        }
    }
});

test('only unlit stars count, and the encounter can be played again next visit',()=>{
    const scene=starShoal(null,{}, {starDesk:()=>({})});
    for(const start of [0,53]){
        scene.reset(start);
        assert.equal(scene.done,false);
        assert.equal(scene.light(start,2),1);
        assert.equal(scene.light(start,2),0);
        assert.equal(scene.light(start,-1),0);
        assert.equal(scene.light(start+1),2);
        assert.equal(scene.light(start+2),3);
        assert.equal(scene.done,true);
        assert.equal(scene.light(start+3),0);
    }
});

test('the western light is reachable under manual control and never steals the helm',()=>{
    const coast=chart({HZ:255,frog:{},yusul:{},mons:{giant:{},angler:{},kraken:{},jelly:{},serpent:{},
        whale:{},snobs:{pos:[-93,0,-2]},root:{pos:[268,0,-26]}}});
    const sim=voyage({...coast,shoal:reef}),b=sim.boat;
    b.throttle=2;
    for(const target of [{x:0,z:-94},{x:-130,z:-96},reef]){
        sim.face(bearing(b,target));
        for(let n=0;n<25*60&&distance(b,target)>20;n++)assert.equal(sim.tick(1/60),undefined);
        assert.ok(distance(b,target)<=20,JSON.stringify(b));
    }
    assert.equal(b.auto,null);
    const before={...b,turn:0};
    for(const dest of Object.values(coast).filter(p=>p.reach)){
        assert.ok(sim.sail(dest.key));
        sim.skip();
        assert.ok(sim.sail('shoal'));
        let arrival;
        for(let i=0;i<60*26&&!arrival;i++)arrival=sim.tick(1/60);
        assert.equal(arrival,'shoal');
        sim.depart();
        assert.deepEqual(b,before);
    }
});

test('postcards use Korean dates at midnight, fixed labels, and keep the complete picture',()=>{
    assert.equal(printLabel('shoal',new Date('2026-12-31T14:59:59Z')).day,'2026-12-31');
    assert.equal(printLabel('shoal',new Date('2026-12-31T15:00:00Z')).day,'2027-01-01');
    assert.equal(printLabel('shoal').name,'별빛 여울');
    for(const key of ['constructor','__proto__','other'])assert.equal(printLabel(key).name,printLabel('sea').name);
    for(const [width,height] of [[640,1136],[1280,720],[1440,300],[861,1820]]){
        const {w,h,edge,bottom,unit}=paperBounds(width,height);
        assert.equal(w-2*edge,width);
        assert.equal(h-edge-bottom,height);
        assert.ok(bottom>150*unit&&w>990*unit);
    }
});
