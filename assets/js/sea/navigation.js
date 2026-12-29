/** Metres in the same x,z plane as the renderer. Bearings increase clockwise
 * from north (-z). The helm and the camera both steer in world bearings. */
const TAU = 2*Math.PI;
export const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
export const bearing = (a,b) => Math.atan2(b.x-a.x,a.z-b.z);
export const distance = (a,b) => Math.hypot(b.x-a.x,b.z-a.z);
const clamp = (x,l,h) => Math.min(h,Math.max(l,x));
const forward = (p,h,d) => ({x:p.x+Math.sin(h)*d, z:p.z-Math.cos(h)*d});
const rates = [0,3.8,15];
// Automatic courses only. Keep the water, wildlife and manual helm on real time.
const autoTurn=1.6,accelerateSeconds=1.2,brakeSeconds=1.5;
function cruisePace(metres){
    // Allow a clear view after the controls fade. Short approaches never
    // crawl below the first sailing speed or wait on an arrival timer.
    const seconds=Math.min(16,9+metres/40);
    return clamp(metres/seconds,rates[1],80);
}
// Distance for a deliberate visit, minimum hull clearance on a plotted
// course, then the more generous stand-off while cruising freely.
// A null arrival radius means scenery. It still obstructs a plotted route.
const radii = {
    giant:[790,420,1110], snobs:[66,48,76], root:[182,154,175],
    frog:[91,62,171], yusulga:[95,64,171], angler:[null,52,114],
    kraken:[null,97,183], serpent:[null,179,254], whale:[125,0,0], jelly:[89,0,0]
};
export function chart(W,wide=false){
    W.mons.giant.pos=[wide?-165:0,-26,-1450];
    W.mons.giant.yaw=wide?.12:0;
    W.mons.angler.pos=[231,0,-255];
    W.mons.jelly.pos=[117,78,-456];
    W.mons.kraken.pos=[-234,0,-412];
    W.mons.serpent.pos=[404,0,-530];
    W.mons.whale.pos=[-452,196,-471];
    W.frog.pos=[96,0,-283];
    W.yusul.pos=[-96,0,-283];
    const places={};
    for(const [key,[reach,r,clearance]] of Object.entries(radii)){
        const o=key==='frog'?W.frog:key==='yusulga'?W.yusul:W.mons[key];
        places[key]={key,x:o.pos[0],z:o.pos[2],reach,r,clearance};
    }
    places.harbor={key:'harbor',x:0,z:W.HZ,reach:125,r:0};
    return places;
}
function approachPoint(target){
    return target.key==='harbor'?{x:0,z:target.z-target.reach}:target;
}
function remaining(start,points,radius){
    let length=0;
    for(const point of points){
        length+=distance(start,point);
        start=point;
    }
    return Math.max(0,length-radius);
}
function segmentDistance(a,b,c){
    const x=b.x-a.x,z=b.z-a.z;
    const t=clamp(((c.x-a.x)*x+(c.z-a.z)*z)/(x*x+z*z||1),0,1);
    return Math.hypot(a.x+x*t-c.x,a.z+z*t-c.z);
}
// Shortest visible path around solid objects. Only build the graph on a
// destination change. The last leg ends outside the target, never inside it.
function path(start,target,reefs){
    const goal=approachPoint(target);
    const rocks=reefs.filter(o=>o!==target).map(o=>({
        ...o,r:Math.min(o.r+5,distance(start,o)-.1)
    }));
    const clear=(a,b)=>rocks.every(o=>segmentDistance(a,b,o)>=o.r);
    if(clear(start,goal))return [goal];
    const nodes=[start,goal];
    for(const o of rocks)for(let j=0;j<12;j++){
        const p=forward(o,j*TAU/12,o.r*1.06+3);
        if(p.z<182 && rocks.every(r=>distance(p,r)>r.r))nodes.push(p);
    }
    const cost=nodes.map(()=>Infinity),parent=[],done=new Set();
    cost[0]=0;
    for(;;){
        let i=-1;
        for(let j=0;j<nodes.length;j++)if(!done.has(j)&&cost[j]<(cost[i]??Infinity))i=j;
        if(i===1||i<0)break;
        done.add(i);
        for(let j=1;j<nodes.length;j++){
            if(done.has(j))continue;
            const d=cost[i]+distance(nodes[i],nodes[j]);
            if(d<cost[j] && clear(nodes[i],nodes[j])){cost[j]=d;parent[j]=i;}
        }
    }
    if(!Number.isFinite(cost[1]))return [];
    const route=[];
    for(let i=1;i!==0;i=parent[i])route.unshift(nodes[i]);
    return route;
}
export function voyage(places,still=false){
    const boat={x:0,z:0,heading:0,targetHeading:null,speed:0,throttle:still?0:1,turn:0,auto:null};
    const reefs=Object.values(places).filter(o=>o.r);
    const flow=[0,0];
    let departure=null;
    // A change to reduced motion must also stop the course we return to
    // after a visit. Keep its bearing and the selected destination.
    function halt(){
        const stopped={throttle:0,speed:0,turn:0,targetHeading:null};
        Object.assign(boat,stopped);
        if(departure)Object.assign(departure,stopped);
    }
    // Taking the helm commits to the boat's present position. Returning
    // from a visit instead resumes the course from before the whole trip.
    function stopRoute(){
        departure=null;
        boat.auto=null;
        boat.turn=0;
        boat.speed=Math.min(boat.speed,rates[boat.throttle]);
    }
    function depart(){
        if(!departure)return;
        Object.assign(boat,departure,{auto:null,turn:0});
        departure=null;
    }
    // The chart, the compass and the pilot agree even when the straight
    // line crosses a reef or the dock is closer than the town.
    function course(key){
        const dest=places[key];
        if(!dest?.reach)return null;
        const points=path(boat,dest,reefs);
        if(!points.length)return null;
        const radius=key==='harbor'?0:Math.min(dest.reach,distance(points.at(-2)||boat,dest));
        const total=remaining(boat,points,radius);
        return {key,points,total,remaining:total,pace:cruisePace(total),radius};
    }
    function sail(key){
        const route=course(key);
        if(!route)return false;
        departure??={...boat};
        boat.targetHeading=null;
        boat.auto=route;
        boat.speed=0;
        return true;
    }
    function finish(key){
        const p=places[key];
        if(!p?.reach)return;
        if(key==='harbor'){
            Object.assign(boat,approachPoint(p));
        }else if(distance(boat,p)>p.reach){
            Object.assign(boat,forward(p,bearing(p,boat),p.reach));
        }
        boat.heading=bearing(boat,p);
        boat.speed=boat.turn=0;
        boat.auto=null;
        return key;
    }
    function skip(){
        if(!boat.auto)return;
        const {key,points}=boat.auto;
        if(points.length>1)Object.assign(boat,points.at(-2));
        return finish(key);
    }
    // A pan picks a fixed compass bearing. Ease into the turn, then slow
    // down near the mark. Never coast past it or fight a hand on the wheel.
    function face(heading){
        if(boat.auto)return;
        if(heading===null&&boat.targetHeading!==null)boat.turn=0;
        boat.targetHeading=heading;
    }
    function steer(dt,helm){
        if(helm)face(null);
        if(boat.targetHeading!==null){
            const error=wrap(boat.targetHeading-boat.heading);
            const rate=clamp(error*7.1,-2.1,2.1);
            if(boat.turn*error<0)boat.turn=0;
            boat.turn+=(rate-boat.turn)*(1-Math.exp(-dt*24));
            if(Math.abs(error)<=Math.max(.0004,Math.abs(boat.turn)*dt)){
                boat.heading=boat.targetHeading;
                face(null);
            }else boat.heading=wrap(boat.heading+dt*boat.turn);
            return;
        }
        const aim=clamp(helm,-1,1)*1.08;
        boat.turn+=(aim-boat.turn)*(1-Math.exp(-dt*(aim?15:32)));
        if(!aim&&Math.abs(boat.turn)<.002)boat.turn=0;
        if(boat.turn)boat.heading=wrap(boat.heading+dt*boat.turn);
    }
    // Keep moving through the water even at the edge of the scene.
    // Compress distance along the heading, never push the rudder sideways.
    function cruise(dt,helm){
        steer(dt,helm);
        boat.speed+=(rates[boat.throttle]-boat.speed)*(1-Math.exp(-dt*(boat.throttle?3:8)));
        if(boat.speed<.001){boat.speed=0;return;}
        const dx=Math.sin(boat.heading),dz=-Math.cos(boat.heading);
        let scale=1;
        function limit(gap,closing,span){
            if(closing>0&&gap<span)scale=Math.min(scale,clamp(gap/(span*closing),0,1));
        }
        for(const o of reefs){
            const d=distance(boat,o);
            const closing=((o.x-boat.x)*dx+(o.z-boat.z)*dz)/d;
            limit(d-o.clearance,closing,o.key==='giant'?235:65);
        }
        limit(575-Math.abs(boat.x),dx*Math.sign(boat.x),140);
        limit(boat.z+815,-dz,152);
        limit(130-boat.z,dz,76);
        const water=boat.speed*dt,travel=water*scale;
        boat.x+=dx*travel;boat.z+=dz*travel;
        flow[0]+=dx*(water-travel);
        flow[1]+=dz*(water-travel);
    }
    function tick(dt,helm=0){
        const route=boat.auto;
        if(route){
            const {key,points,pace,radius}=route,next=points[0];
            const d=distance(boat,next), final=points.length===1;
            const left=d-(final?radius:0);
            const error=wrap(bearing(boat,next)-boat.heading);
            if(left<=.4){
                if(final)return finish(key);
                points.shift();boat.speed=0;
                route.remaining=remaining(boat,points,radius);
                return;
            }
            // Turn in place before making way. The exact heading lock prevents
            // overshooting small islands on slower devices and short last legs.
            const turnStep=autoTurn*dt;
            boat.heading=wrap(boat.heading+clamp(error,-turnStep,turnStep));
            boat.turn=clamp(error,-1,1);
            if(Math.abs(error)>turnStep){
                boat.speed=0;
            }else{
                const brakingSpeed=Math.sqrt(2*(pace/brakeSeconds)*left);
                boat.speed=Math.min(pace,boat.speed+dt*pace/accelerateSeconds,brakingSpeed);
                const step=Math.min(boat.speed*dt,left);
                Object.assign(boat,forward(boat,boat.heading,step));
            }
            route.remaining=remaining(boat,points,radius);
            return;
        }
        cruise(dt,helm);
    }
    return {boat,flow,course,sail,skip,stopRoute,depart,halt,face,tick,finish};
}
