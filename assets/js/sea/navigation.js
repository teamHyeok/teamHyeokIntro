/** Metres in the same x,z plane as the renderer. Bearings increase clockwise
 * from north (-z). Steering changes the hull's bearing, never the look angle. */
const TAU = 2*Math.PI;
export const wrap = a => Math.atan2(Math.sin(a),Math.cos(a));
export const bearing = (a,b) => Math.atan2(b.x-a.x,a.z-b.z);
export const distance = (a,b) => Math.hypot(b.x-a.x,b.z-a.z);
const clamp = (x,l,h) => Math.min(h,Math.max(l,x));
const forward = (p,h,d) => ({x:p.x+Math.sin(h)*d, z:p.z-Math.cos(h)*d});
const centre = {x:0,z:-237};
const rates = [0,6.5,24];
const radii = { // arrival, hull clearance
    giant:[430,275], snobs:[48,32], root:[91,72], frog:[62,29], yusulga:[68,33],
    angler:[44,22], kraken:[90,52], serpent:[124,74], whale:[122,0], jelly:[89,0]
};
export function chart(W,wide=false){
    // Keep the moonlit channel open between the two companion ships.
    W.mons.giant.pos=[wide?-136:0,-26,-915];
    W.mons.giant.yaw=wide?.15:0;
    W.mons.angler.pos=[110,0,-119];
    W.mons.jelly.pos=[91,68,-276];
    W.mons.kraken.pos=[-130,0,-285];
    W.mons.serpent.pos=[226,0,-322];
    W.frog.pos=[48,0,-135];
    W.yusul.pos=[-51,0,-145];
    const places={};
    for(const [key,[reach,r]] of Object.entries(radii)){
        const o=key==='frog'?W.frog:key==='yusulga'?W.yusul:W.mons[key];
        places[key]={key,x:o.pos[0],z:o.pos[2],reach,r};
    }
    places.harbor={key:'harbor',x:0,z:W.HZ,reach:125,r:0};
    return places;
}
function approachPoint(target){
    return target.key==='harbor'?{x:0,z:target.z-target.reach}:target;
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
        ...o,r:Math.min(o.key==='root'?109:o.r+5,distance(start,o)-.1)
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
    const boat={x:0,z:0,heading:0,speed:0,throttle:still?0:1,turn:0,auto:null,
        trapped:false,returning:false,escape:0};
    const reefs=Object.values(places).filter(o=>o.r);
    let guard=0;
    function stopRoute(){
        boat.auto=null;
        boat.speed=Math.min(boat.speed,rates[boat.throttle]);
    }
    // The chart, the compass and the pilot agree even when the straight
    // line crosses a reef or the dock is closer than the town.
    function course(key){
        const dest=places[key];
        if(!dest)return null;
        const points=path(boat,dest,reefs);
        if(!points.length)return null;
        const length=points.reduce((d,p,i)=>d+distance(i?points[i-1]:boat,p),0);
        const radius=key==='harbor'?0:Math.min(dest.reach,distance(points.at(-2)||boat,dest));
        const total=Math.max(0,length-radius);
        return {key,points,total,remaining:total,pace:clamp(total/4.4,24,174),radius};
    }
    function sail(key){
        const route=course(key);
        if(!route)return false;
        boat.auto=route;
        boat.trapped=boat.returning=false;
        boat.escape=0;
        boat.speed=0;
        return true;
    }
    function finish(key){
        const p=places[key];
        if(key==='harbor'){
            Object.assign(boat,approachPoint(p));
        }else if(distance(boat,p)>p.reach){
            Object.assign(boat,forward(p,bearing(p,boat),p.reach));
        }
        boat.heading=bearing(boat,p);
        boat.speed=boat.turn=0;
        stopRoute();
        boat.trapped=key==='root';
        boat.returning=false;
        boat.escape=0;
        return key;
    }
    function skip(){
        if(!boat.auto)return;
        const {key,points}=boat.auto;
        if(points.length>1)Object.assign(boat,points.at(-2));
        return finish(key);
    }
    function depart(key){
        const p=places[key];
        if(p && distance(p,boat)<p.reach+6)boat.heading=bearing(p,boat);
        if(key==='root'){
            Object.assign(boat,forward(p,boat.heading,p.reach+10));
        }
        boat.trapped=false;
        boat.escape=0;
        guard=4;
        boat.speed=0;
    }
    function tick(dt,helm){
        const route=boat.auto;
        guard=Math.max(0,guard-dt);
        let speed=rates[boat.throttle], rudder=helm*1.55;
        if(route){
            const {key,points,pace,radius}=route,next=points[0];
            const d=distance(boat,next), final=points.length===1;
            const left=d-(final?radius:0);
            const error=wrap(bearing(boat,next)-boat.heading);
            if(left<=.4){
                if(final)return finish(key);
                points.shift();boat.speed=0;
                return;
            }
            // Turn in place before making way. The exact heading lock prevents
            // overshooting small islands on slower devices and short last legs.
            boat.heading=wrap(boat.heading+clamp(error,-2.25*dt,2.25*dt));
            boat.turn=clamp(error,-1,1);
            boat.speed=Math.abs(error)>2.25*dt?0:Math.min(pace,boat.speed+dt*pace*1.65,Math.sqrt(2*pace*left));
            if(Math.abs(error)<=2.25*dt){
                const step=Math.min(boat.speed*dt,left);
                Object.assign(boat,forward(boat,boat.heading,step));
            }
            route.remaining=Math.max(0,left)+points.slice(1).reduce((s,n,i)=>s+distance(points[i],n),0);
            if(!final)route.remaining=Math.max(0,route.remaining-radius);
            return;
        }
        const root=places.root, gap=distance(boat,root);
        if(!guard && gap<=root.reach && !boat.trapped){
            boat.trapped=true;boat.escape=0;
            return 'root';
        }
        if(boat.trapped){
            // The current draws the hull into an orbit. Hold either side of
            // the wheel to break it, or use the accessible escape action.
            boat.escape=clamp(boat.escape+dt*(Math.abs(helm)>.26?1.05:-.14),0,1);
            const a=bearing(root,boat);
            Object.assign(boat,forward(root,a+.18*dt,Math.max(root.r,gap-5*dt)));
            boat.heading=wrap(a-Math.PI+.48+helm*.36);
            if(boat.escape>=1){
                depart('root');
                if(!boat.throttle)boat.throttle=1;
                return 'escaped';
            }
            return;
        }
        const radial=distance(centre,boat);
        if(radial>615||boat.z>175)boat.returning=true;
        if(radial<560 && boat.z<145)boat.returning=false;
        if(boat.returning){
            const err=wrap(bearing(boat,centre)-boat.heading);
            rudder=clamp(2*err,-1.6,1.6);
            speed=Math.max(9,speed*Math.max(0,Math.cos(err)));
        }
        boat.turn+=(rudder-boat.turn)*(1-Math.exp(-dt*11));
        boat.heading=wrap(boat.heading+dt*boat.turn);
        boat.speed+=(speed-boat.speed)*(1-Math.exp(-dt*2.7));
        Object.assign(boat,forward(boat,boat.heading,boat.speed*dt));
        if(!guard && gap<121 && boat.speed>.05){
            Object.assign(boat,forward(boat,bearing(boat,root),dt*(121-gap)*.36));
        }
        for(const o of reefs){
            if(distance(boat,o)<o.r)Object.assign(boat,forward(o,bearing(o,boat),o.r));
        }
        if(!guard && boat.speed>.1){
            for(const key of ['snobs','giant','harbor','frog','yusulga','angler','kraken','serpent','whale','jelly']){
                const p=places[key];
                const threshold=key==='jelly'||key==='whale'?p.reach*.62:
                    key==='harbor'||key==='snobs'||key==='giant'?p.reach:p.r+4;
                if(distance(boat,p)<=threshold && Math.abs(wrap(bearing(boat,p)-boat.heading))<1.48)return finish(key);
            }
        }
    }
    return {boat,course,sail,skip,stopRoute,depart,tick,finish};
}
