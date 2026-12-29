import { test } from 'node:test';
import assert from 'node:assert/strict';
import { chart, distance, voyage, wrap } from '../assets/js/sea/navigation.js';

function coast(wide=false){
    return chart({
        HZ:255, frog:{}, yusul:{},
        mons:{giant:{},angler:{},jelly:{},kraken:{},serpent:{},
            snobs:{pos:[-93,0,-2]}, root:{pos:[268,0,-26]}, whale:{pos:[-335,196,-400]}}
    },wide);
}
function advance(sim,seconds,helm=0,hz=60){
    for(let i=0;i<seconds*hz;i++){
        const event=sim.tick(1/hz,helm);
        if(event)return event;
    }
}

const legLimit=26;

test('a moonlight cruise has about a minute of sailing, independent of frame rate',()=>{
    for(const hz of [15,30,60,120]){
        const sim=voyage(coast());
        let total=0;
        for(const key of ['frog','whale','jelly']){
            assert.ok(sim.sail(key));
            const route=sim.boat.auto;
            let frames=0,arrival;
            while(!arrival&&frames<legLimit*hz){
                arrival=sim.tick(1/hz);
                frames++;
                // The first stretch should still be travelling across open
                // water once the controls are gone, not waiting at the stop.
                if(key==='frog'&&frames===8*hz){
                    assert.ok(sim.boat.speed>0);
                    assert.ok(route.remaining>route.total*.35&&route.remaining<route.total*.65);
                }
            }
            assert.equal(arrival,key);
            assert.ok(frames/hz>=14);
            total+=frames/hz;
        }
        assert.ok(total>56&&total<64);
    }
});

test('short trips have time to look around and arriving nearby has no artificial wait',()=>{
    const sim=voyage(coast());
    sim.sail('snobs');
    assert.equal(advance(sim,7),undefined);
    assert.equal(advance(sim,3),'snobs');
    sim.sail('snobs');
    assert.equal(sim.tick(1/60),'snobs');
});

test('every pair of destinations can be sailed or skipped on either layout',()=>{
    for(const wide of [true,false]){
        const places=coast(wide);
        const destinations=Object.keys(places).filter(key=>places[key].reach);
        assert.equal(destinations.length,8);
        for(const from of destinations)for(const to of destinations)for(const hz of [0,30,60]){
            const sim=voyage(places);
            sim.finish(from);sim.depart(from);
            assert.ok(sim.sail(to),from+' → '+to);
            const arrival=hz?advance(sim,legLimit,0,hz):sim.skip();
            assert.equal(arrival,to);
            assert.ok(distance(places[to],sim.boat)<=places[to].reach+.01);
            assert.equal(sim.boat.auto,null);
            assert.ok(distance(sim.boat,places.root)>=154-.001);
        }
    }
});
test('reduced motion stops a moving helm without changing the bearing or water position',()=>{
    const sim=voyage(coast());
    advance(sim,.5,1);
    assert.ok(sim.boat.turn>0&&sim.boat.speed>0);
    const stopped={...sim.boat,turn:0,speed:0,throttle:0};
    sim.halt();
    advance(sim,3);
    assert.deepEqual(sim.boat,stopped);
    sim.boat.throttle=1;
    advance(sim,.5);
    assert.ok(distance(stopped,sim.boat)>0);
});

test('reducing motion during a tour also stops the saved course, including after arrival',()=>{
    for(const timing of ['at sea','visiting']){
        const sim=voyage(coast());
        sim.boat.throttle=2;
        advance(sim,.7,-1);
        const stopped={...sim.boat,turn:0,speed:0,throttle:0};
        sim.sail('jelly');
        advance(sim,.25);
        if(timing==='at sea')sim.halt();
        assert.equal(sim.skip(),'jelly');
        if(timing==='visiting')sim.halt();
        sim.sail('frog');
        assert.equal(sim.skip(),'frog');
        sim.depart();
        advance(sim,1);
        assert.deepEqual(sim.boat,stopped);
    }
});

test('distance to a stop follows the current position, including on the frame of a turn',()=>{
    for(const hz of [20,60]){
        const sim=voyage(coast());
        let bends=0;
        for(const key of ['frog','whale','jelly','harbor']){
            assert.ok(sim.sail(key));
            const route=sim.boat.auto;
            bends+=route.points.length-1;
            for(let i=0;i<hz*legLimit&&sim.boat.auto;i++){
                if(sim.tick(1/hz))break;
                const left=route.points.reduce((n,p,i)=>n+distance(route.points[i-1]||sim.boat,p),0);
                assert.ok(Math.abs(route.remaining-Math.max(0,left-route.radius))<1e-8);
            }
            assert.equal(sim.boat.auto,null);
        }
        assert.ok(bends>0);
    }
});

test('steering is continuous through a full turn, then holds the bearing',()=>{
    const sim=voyage(coast());
    advance(sim,7.25,1);
    advance(sim,1);
    const {heading,x}=sim.boat;
    advance(sim,2);
    assert.ok(heading>1);
    assert.ok(Math.abs(heading-sim.boat.heading)<.001);
    assert.ok(sim.boat.x>x+5);
});
test('the bow eases toward the chosen view without overshooting, even across south',()=>{
    for(const hz of [15,30,60,120])for(const angle of [.001,-.15,1.6,-2.9]){
        const sim=voyage(coast()),{boat}=sim;
        boat.heading=Math.sign(angle)*(Math.PI-.05);
        const target=wrap(boat.heading+angle);
        sim.face(target);
        for(let i=0;i<3*hz;i++){
            const before=boat.heading;
            sim.tick(1/hz);
            const step=wrap(boat.heading-before)*Math.sign(angle);
            assert.ok(step>=0&&step<=2.1/hz+1e-8);
            assert.ok(wrap(target-boat.heading)*Math.sign(angle)>=0);
        }
        assert.equal(boat.turn,0);
        assert.equal(boat.heading,target);
        assert.equal(boat.targetHeading,null);
        const {x,z}=boat;
        advance(sim,1);
        assert.ok(Math.abs(wrap(Math.atan2(boat.x-x,z-boat.z)-target))<1e-8);
    }
});
test('short pans and quarter turns align promptly without snapping to the view',()=>{
    for(const hz of [15,30,60,120])for(const [degrees,seconds] of [[20,.56],[90,1.13]]){
        const sim=voyage(coast());
        const target=degrees*Math.PI/180;
        sim.face(target);
        sim.tick(1/hz);
        assert.ok(sim.boat.heading>0&&sim.boat.heading<target);
        for(let i=1;i<seconds*hz;i++)sim.tick(1/hz);
        assert.equal(sim.boat.heading,target);
        assert.equal(sim.boat.turn,0);
    }
});
test('changing the view while stopped turns in place and the wheel overrides the view',()=>{
    const sim=voyage(coast(),true),{boat}=sim;
    sim.face(1.4);
    advance(sim,.2);
    const first=boat.heading;
    assert.ok(first>0&&first<1.4);
    sim.face(-.4);
    sim.tick(1/60);
    assert.ok(boat.heading<first);
    advance(sim,1);
    assert.equal(boat.heading,-.4);
    assert.deepEqual([boat.x,boat.z,boat.throttle,boat.speed],[0,0,0,0]);
    sim.face(1.4);
    advance(sim,.2);
    advance(sim,.2,-1);
    assert.equal(boat.targetHeading,null);
    assert.ok(boat.turn<0);
    const h=boat.heading;
    advance(sim,2);
    assert.ok(boat.heading<=h);
});
test('looking around on a plotted trip cannot replace a pending turn on the original course',()=>{
    const sim=voyage(coast());
    sim.face(.8);
    advance(sim,.1);
    sim.sail('whale');
    sim.face(-1.2);
    assert.equal(sim.boat.targetHeading,null);
    assert.equal(advance(sim,legLimit),'whale');
    sim.depart();
    assert.equal(sim.boat.targetHeading,.8);
    advance(sim,2);
    assert.equal(sim.boat.heading,.8);
    sim.face(-.1);
    advance(sim,.1);
    sim.halt();
    const h=sim.boat.heading;
    advance(sim,2);
    assert.equal(sim.boat.heading,h);
});
test('cruising stays on course indefinitely, with water still streaming past the bow',()=>{
    for(const wide of [true,false]){
        const places=coast(wide), sim=voyage(places);
        assert.equal(advance(sim,180),undefined);
        const {z}=sim.boat,flow=sim.flow[1];
        assert.equal(advance(sim,180),undefined);
        assert.ok(z<-100 && sim.boat.z<=z);
        assert.ok(sim.flow[1]<flow-650);
        assert.equal(sim.boat.heading,0);
        assert.equal(sim.boat.x,0);
        for(const key of ['frog','yusulga','giant']){
            assert.ok(distance(places[key],sim.boat)>=places[key].clearance-.001);
        }
        const stopped=voyage(places,true);
        advance(stopped,90);
        assert.equal(stopped.boat.z,0);
        assert.deepEqual(stopped.flow,[0,0]);
    }
});
test('heading straight at a landmark or the edge never starts dialogue or a forced turn',()=>{
    const places=coast();
    for(let deg=0;deg<360;deg+=5){
        const sim=voyage(places),angle=deg*Math.PI/180;
        Object.assign(sim.boat,{heading:angle,throttle:2});
        for(let t=0;t<120;t++){
            assert.equal(advance(sim,1,0,30),undefined);
            assert.ok(Math.cos(sim.boat.heading-angle)>.999999);
            for(const p of Object.values(places)){
                assert.ok(distance(p,sim.boat)>=(p.clearance??125)-.001,p.key);
            }
        }
    }
});
test('a detour including multiple visits resumes the saved position, heading, throttle and speed',()=>{
    for(const skip of [true,false]){
        const places=coast(),sim=voyage(places);
        advance(sim,1,.4);advance(sim,2);
        const before=structuredClone(sim.boat);
        for(const id of ['root','frog','whale','jelly','giant']){
            assert.ok(sim.sail(id));
            assert.equal(skip?sim.skip():advance(sim,legLimit),id);
            assert.ok(distance(places.root,sim.boat)>=154-.001);
        }
        sim.depart();
        assert.deepEqual(sim.boat,before);
    }
});
test('taking over a plotted trip keeps the current position and releases the rudder promptly',()=>{
    const sim=voyage(coast());
    sim.sail('giant');advance(sim,1.4);
    const z=sim.boat.z;
    sim.stopRoute();sim.depart();
    assert.ok(z<-10);assert.equal(sim.boat.z,z);
    advance(sim,1,1);
    const h=sim.boat.heading;
    advance(sim,1);
    assert.ok(Math.abs(h-sim.boat.heading)<.035);
});
test('chart previews follow the actual dock and leave the current voyage alone',()=>{
    const sim=voyage(coast());
    Object.assign(sim.boat,{x:-480,z:140});
    const before=structuredClone(sim.boat);
    const course=sim.course('harbor');
    assert.deepEqual(sim.boat,before);
    assert.equal(course.total,Math.hypot(480,10));
    sim.sail('harbor');
    assert.deepEqual(sim.boat.auto,course);
    sim.skip();
    assert.equal(sim.boat.z,130);
});

test('scenery is still solid but cannot interrupt a trip',()=>{
    const places=coast(),sim=voyage(places);
    sim.sail('frog');
    const route=sim.boat.auto;
    for(const key of ['angler','kraken','serpent','shark']){
        if(key!=='shark')assert.ok(places[key].clearance>0);
        assert.equal(sim.course(key),null);
        assert.equal(sim.sail(key),false);
        assert.equal(sim.boat.auto,route);
    }
});
