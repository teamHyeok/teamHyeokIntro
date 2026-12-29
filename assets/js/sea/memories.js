import { M } from './geom.js';
import { growth } from './progress.js?v=port10';
import { wrap } from './navigation.js?v=scenic1';

const day = 86400000;
const clamp = n => Math.min(1,Math.max(0,n));
const slide = n => clamp(n)**2*(3-2*clamp(n));
const endpoint = 'https://visits.teamhyeok.com/v1/lights';

const limit=(x,max)=>Math.max(-max,Math.min(max,x));
function separate(p,x,z,clearance){
    const dx=p.x-x,dz=p.z-z;
    if(dx*dx+dz*dz>=clearance*clearance)return;
    const d=Math.hypot(dx,dz);
    p.x=x+(d?dx/d:1)*clearance;
    p.z=z+(d?dz/d:0)*clearance;
}

// One shared strip mesh. Coordinates (across,t²,t) let the transform bend
// the foam around the stern and fit the swell without updating any buffers.
function foamMesh(b){
    for(const side of [-1,1]){
        b.grid((u,t)=>[
            side*(1+t*2.8)+.12*Math.sin(19*t+side)+(u-.5)*(1.24+t*1.45),t*t,t
        ],1,12,{uv:(u,t)=>[u,.25+.75*t],col:(_,t)=>{
            const edge=.69+.28*Math.sin(33*t+side);
            return [.74*edge,.95*edge,edge];
        }});
    }
    b.col([.24,.4,.52]).grid((u,t)=>[(u-.5)*(2.45+t*4.2),t*t,t],1,8,{uv:(u,t)=>[u,.32+.68*t]});
}
function sternFoam(foam,p,x,z,wave){
    const a=Math.cos(p.h),b=Math.sin(p.h),length=5+5*p.wash;
    const dx=-b*length,dz=a*length,bend=.4*length*p.bend;
    x-=b*3.5;z+=a*3.5;
    const mid=wave(x+.5*dx+.25*a*bend,z+.5*dz+.25*b*bend);
    const start=wave(x,z),end=wave(x+dx+a*bend,z+dz+b*bend);
    const curve=2*(start+end-2*mid);
    foam.alpha=-.72*Math.sqrt(p.wash);
    foam.m=[a,0,b,0, a*bend,curve,b*bend,0, dx,end-start-curve,dz,0, x,start+.14,z,1];
}

// Each boat follows a different arc, in world axes relative to the flagship.
// The other ships hold their positions while the captain turns at anchor.
export function escortFleet(fleet,hz,rocks=[]){
    let sailing={ships:[],side:1},trip=null;
    return (dt,boat,visible,still,float,wave)=>{
        for(const ship of fleet){
            ship.hide=!visible;
            if(ship.foam)ship.foam.hide=true;
        }
        if(!visible||!fleet.length)return;

        // A sightseeing trip can return to the exact course we left, or the
        // visitor can take the helm mid-route and keep the travelling fleet.
        const {x,z,heading:h,speed=0}=boat;
        if(boat.auto){
            const last=trip??sailing;
            // Skipping a leg can move us straight to the far side of a reef.
            // Start the next leg in open water, even before the pilot turns.
            if(last.ships.length&&Math.hypot(x-last.x,z-last.z)>speed*dt+1)trip={ships:[],side:1};
            else trip??={...sailing,ships:sailing.ships.map(p=>({...p}))};
        }else if(trip){
            const gap=p=>Math.hypot(x-p.x,z-p.z,wrap(h-p.heading));
            if(gap(trip)<(sailing.ships.length?gap(sailing):1))sailing=trip;
            trip=null;
        }
        const track=trip??sailing;
        track.x=x;track.z=z;track.heading=h;
        // Use speed through the water, even at the scrolling horizon. Leave
        // the fairway open by forming up offshore near the outer moorings.
        const east=Math.sin(h),south=-Math.cos(h);
        const dx=speed*east,dz=speed*south;
        const advance=Math.min(3.8*speed,11+.56*speed);
        const port=slide((z-(hz-220))/45);
        const lead=Math.atan2(east*(1-port),-south*(1-port)-port);
        // On a U-turn the two wings can exchange roles instead of crossing.
        const [right,left]=track.ships;
        if(left&&dt&&speed){
            const across=(right.x-left.x)*Math.cos(lead)+(right.z-left.z)*Math.sin(lead);
            if(across*track.side< -39)track.side*=-1;
        }
        for(let i=0;i<fleet.length;i++){
            const rank=Math.floor(i/2),side=track.side*(i%2?-1:1)*(29+rank*16);
            const aft=28+10*i,radius=Math.hypot(side,aft),target=lead+Math.atan2(aft,side);
            const rudder=1-Math.exp(-dt*(8+speed*.1)/(1+.09*i));
            const helm=dt*(2.6+speed*.05)/(1+.08*i);
            const fresh=!track.ships[i];
            const p=track.ships[i]??={x:radius*Math.cos(target),z:radius*Math.sin(target),h,trim:0,wash:0,bend:0};
            if(speed&&dt){
                // Limit tangential speed, so each successive rank needs a
                // longer arc. Accelerate only along the bow as it turns.
                const r=Math.hypot(p.x,p.z);
                const turn=limit(wrap(target-Math.atan2(p.z,p.x))*r*(1.8-.18*rank),advance);
                const reach=limit((radius-r)*1.8,advance);
                let vx=dx+(p.x*reach-p.z*turn)/r,vz=dz+(p.z*reach+p.x*turn)/r;
                // Keep a little headway as the inside wing lets the flagship pass.
                const forward=Math.max(0,.08*speed-vx*east-vz*south);
                vx+=east*forward;vz+=south*forward;
                const yaw=limit(wrap(Math.atan2(vx,-vz)-p.h)*rudder,helm)*clamp(speed/2);
                p.h+=yaw;
                const a=Math.sin(p.h),b=-Math.cos(p.h);
                // Ease only the correction so a stop or manual takeover at
                // full pilot speed doesn't send the escort past the captain.
                p.trim+=(Math.max(0,vx*a+vz*b)-speed-p.trim)*rudder;
                const pace=Math.max(0,speed+limit(p.trim,advance));
                p.x+=(pace*a-dx)*dt;
                p.z+=(pace*b-dz)*dt;
                p.bend+=(limit(yaw/dt*.48,1)-p.bend)*rudder;
                p.wash=clamp(pace/11);
            }else if(dt){
                p.trim=p.wash=p.bend=0;
                if(boat.auto)p.h+=limit(wrap(h-p.h)*rudder,helm);
            }
            if(fresh||speed&&dt){
                p.z=Math.min(p.z,hz-90-z);
                for(const {anchor,margin} of rocks)separate(p,anchor.pos[0]-x,anchor.pos[2]-z,margin);
                separate(p,0,0,31);
                for(let j=0;j<i;j++)separate(p,track.ships[j].x,track.ships[j].z,14);
            }
            fleet[i].m=float(x+p.x,z+p.z,-p.h,11,1.9,still?0:.64);
            const foam=fleet[i].foam;
            if(foam&&!still&&p.wash>.01){
                foam.hide=false;
                sternFoam(foam,p,x+p.x,z+p.z,wave);
            }
        }
    };
}

// Slugs are stable plot addresses. The original terraces keep their order.
// Extra shops extend the east pier, independently of the atlas texture size.
export function plots(list, preferred, hz) {
    const current = new Set(list.map(item=>item.slug));
    const spots=[];
    let i=0;
    for (const [n,k,gap] of [[6,0,15.8],[5,2,17.4],[5,3,16.4],[4,4,16.8]]) {
        for(let j=0;j<n;j++){
            const slug=preferred[i++];
            if(!current.delete(slug))continue;
            const x=(j-(n-1)/2)*gap+(k%2?2:-1);
            const bank=hz+(k?10+k*17:0)+Math.pow(Math.abs(x/((236-k*26)/2)),2.6)*46;
            spots.push({slug,x,y:2.4+k*8.4,z:bank+(k?7:9),k});
        }
    }
    let j=0;
    for (const slug of current) {
        const row=Math.floor(j/7);
        spots.push({slug,x:111+(j%7)*16,y:2.4+row*8.4,z:hz+7+row*18,k:-1});
        j++;
    }
    return spots;
}

// This is an effect in the 3D sea only. No card, identifier or letter text
// is returned by the public endpoint or copied into the journal.
export function memories({parts,add,boats,HZ}) {
    let count=0, mine=false, seconds=Infinity, stamp=0;
    try {
        const sent=Number(localStorage.getItem('sea.my-lantern'));
        mine=sent>0 && Date.now()-sent<365*day;
        if(mine)count=1;
    } catch {}
    const fleet=[], lamps=[];
    const rocks=[];
    for(const [key,margin] of [['snobs',33],['root',102],['frog',34],['yusulga',38]]){
        const anchor=parts.find(p=>p.key===key)?.on;
        if(anchor?.pos)rocks.push({anchor,margin});
    }
    const follow=escortFleet(fleet,HZ,rocks);
    const nearLimit=14, distantLimit=144;
    let distant, releaseAngle=0;
    const duplicate=(base,scale=1)=>{
        const copy={...base,hide:true,pick:0,key:null,boat:true,m:M.id(),base:M.id(),scale};
        parts.push(copy);
        return copy;
    };
    growth.then(({crew})=>{
        // Reuse the hull and foam meshes. No new passes or pick targets.
        for(let i=0;i<Math.min(6,crew-1);i++){
            const craft=duplicate(boats[i%boats.length]);
            craft.foam=i?duplicate(fleet[0].foam):add({alpha:-.5},foamMesh);
            craft.foam.boat=craft.foam.hide=true;
            fleet.push(craft);
        }
    });
    function paper(b) {
        b.col('#65273a').cyl(0,.03,0,.65,.13,.62,10);
        b.col([2.5,1.12,.19]).cyl(0,.15,0,.48,.99,.54,10);
        b.col([2.5,2,.76]).cyl(0,.34,0,.47,.53,.55,10);
        for(const y of [.22,.98,1.13])b.col('#bb5422').cyl(0,y,0,.56,.055,.56,10);
        b.col([1.6,.92,.17]).cyl(0,1.16,0,.53,.22,.1,10);
    }
    function resize(total){
        count=total;
        if(!count)return;
        if(!lamps.length){
            const first=add({glow:.65,keep:.9},paper);
            first.boat=true;first.hide=true;
            lamps.push(first);
        }
        while(lamps.length<Math.min(nearLimit,count))lamps.push(duplicate(lamps[0]));
        // One extra draw call for the entire far bank. Change only its vertex
        // count on a new receipt, without recreating a mesh or its buffers.
        if(count>nearLimit && !distant){
            distant=add({glow:.88,keep:.95},b=>{
                for(let i=0;i<distantLimit;i++){
                    const reach=119+(i*73%235), side=(i%2?-1:1)*(35+(i*37%90));
                    const height=1.2+.48*Math.sin(i*2.28), r=reach*.0045;
                    b.col(i%3?[2.9,1.36,.36]:[2.6,1.94,.98]).box(side,height,-reach,r,r*1.36,r);
                }
            });
            distant.boat=distant.hide=true;
            distant.perLight=distant.g.n/distantLimit;
        }
        if(distant)distant.g.n=Math.min(distantLimit,Math.max(0,count-nearLimit))*distant.perLight;
    }
    resize(count);
    // Only a public total, without cookies, referrer or analytics metadata.
    async function sync(){
        const start=stamp;
        try {
            const response=await fetch(endpoint,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
                signal:AbortSignal.timeout(6000)});
            if(!response.ok)return;
            const {lights}=await response.json();
            if(start===stamp && Number.isSafeInteger(lights)&&lights>=0)resize(Math.max(mine?1:0,lights));
        }catch{}
    }
    sync();
    return {
        light(yaw=0){
            stamp++;mine=true;seconds=0;
            releaseAngle=Math.atan2(Math.sin(yaw),Math.cos(yaw));
            resize(count+1);
        },
        get count(){return count;},
        step(t,dt,boat,view,night,still,float,wave,active){
            if(active) seconds+=dt;
            const h=boat.heading, a=Math.cos(h), b=Math.sin(h);
            const cruising=active&&boat.z<72&&view!=='hidden';
            follow(dt,boat,active&&view!=='hidden',still,float,wave);
            if(distant){
                distant.hide=!cruising||night<.15||count<=nearLimit;
                if(!distant.hide){
                    const y=(still?0:.27*Math.sin(t*.92))-3*(1-slide((night-.15)/.6));
                    distant.m=M.mul(M.t(boat.x,y,boat.z),M.ry(-h));
                }
            }
            for(const [i,lamp] of lamps.entries()){
                const own=mine&&!i, near=own&&seconds<9;
                lamp.hide=!active||i>=count||(!near&&night<.12)||view==='hidden';
                if(lamp.hide)continue;
                const time=still?0:t;
                const drift=still?.55:slide(.5+.56*Math.cos(time*.106+i*1.48));
                const f=near&&!still?slide(seconds/4):1;
                const reach=own?26+f*13:42+17*i+14*Math.sin(i*1.7+time*.063);
                const side=(i%2?-1:1)*(own?reach*(.19+.015*Math.sin(time*.58)):
                    (7+(i*13%32))*(1.14-.66*drift));
                // A letter sent while looking over the rail arrives in that view.
                const angle=near?h+releaseAngle*(still?1:slide((9-seconds)/5)):h;
                const cos=near?Math.cos(angle):a, sin=near?Math.sin(angle):b;
                const x=boat.x+side*cos+reach*sin,z=boat.z+side*sin-reach*cos;
                const y=wave(x,z)+.19+(own?1.4+.36*Math.sin(time):.1)+(1-f)*4.8;
                const scale=(own?1.48:1.04+i*.13)*(near?1:slide((night-.12)/.55))*(1+.25*(1-f));
                lamp.m=M.mul(M.t(x,y,z),M.mul(M.rz(.064*Math.sin(time*1.65+i)),M.s(scale,scale,scale)));
                lamp.glow=own?1.3:.56+Math.min(.44,count/180);
            }
        }
    };
}
