import { Builder, M } from './geom.js';

const {sin,cos,PI}=Math;
const sweep=(x,z,h,across,ahead)=>[x+across*cos(h)+ahead*sin(h),z+across*sin(h)-ahead*cos(h)];
const place=(x,y,z,h,pitch,roll,size)=>
    M.mul(M.t(x,y,z),M.mul(M.ry(-h),M.mul(M.rx(pitch),M.mul(M.rz(roll),M.s(size,size,size)))));

// Local forward is -Z. The flying fish have long, swept pectoral fins,
// a dark back, a silver lateral line and a forked tail with a long lower lobe.
function fish(b){
    b.fuse(f=>{
        f.grid((u,v)=>{
            const r=Math.pow(sin(u*PI),.64)*(1.26-.74*u);
            return [.17*r*sin(2*PI*v),.20*r*cos(2*PI*v),1.6*u-.87];
        },9,10,{col:(_,v)=>{
            const y=cos(2*PI*v);
            return y>.32?[.06,.42,.61]:y>-.1?[.53,1.46,1.58]:[.89,.98,1.08];
        }});
        for(const s of [-1,1]){
            f.col('#102243').ball(.115*s,.045,-.51,.06,.056,.07,6);
            f.col('#33cce0').quad([.08*s,0,-.28],[.89*s,.24,.51],[.73*s,.21,.66],[.08*s,0,.23]);
            f.col([1.6,1.45,.8]).quad([.09*s,.02,-.36],[.95*s,.26,.58],[.76*s,.20,.48],[.09*s,.02,-.24]);
        }
        f.col('#ffad61').quad([0,.05,.51],[0,.27,1],[0,0,.81],[0,-.34,1.14]);
    });
}
function spray(b){
    b.fuse(f=>{
        f.col([1.2,1.55,1.68]);
        for(let i=0;i<9;i++){
            const a=i*2.4,r=.62+.35*sin(i*7);
            f.ball(r*sin(a),.5+.43*cos(i*5),r*cos(a),.067,.14,.067,5);
        }
    });
}
function tern(b){
    b.col('#fff4dc').ball(0,0,0,.31,.32,1.08,8);
    b.col('#212344').ball(0,.16,-.78,.27,.21,.34,7);
    b.col('#ffb756').quad([0,.12,-1.65],[.11,.17,-1],[0,0,-.96],[-.11,.17,-1]);
    for(const s of [-1,1])b.col('#e1e5fe').quad([0,0,.47],[.17*s,.04,.48],[.52*s,.17,1.6],[0,.1,1.05]);
}
function wing(b){
    b.fuse(w=>{
        w.col('#fffdfa').quad([.08,.05,-.32],[1.34,.35,-.65],[1.5,.28,.09],[.1,.06,.53]);
        w.col('#dfedff').quad([1.34,.35,-.65],[2.44,.26,-.11],[2.25,.22,.26],[1.5,.28,.09]);
        w.col('#212344').quad([2.44,.26,-.11],[3.15,.08,.64],[2.74,.16,.5],[2.25,.22,.26]);
    });
}

export function wildlife(W,R,waveAt=()=>0){
    // Four shared static meshes, only the poses change during playback.
    const mesh=build=>{const b=new Builder();build(b);return R.mesh(b);};
    const body=mesh(fish),drops=mesh(spray),bird=mesh(tern),feathers=mesh(wing);
    const parts=[];
    function part(g,glow){
        const p={g,glow,base:M.id(),hide:true};
        parts.push(p);W.parts.push(p);
        return p;
    }
    const school=[0,.24,.52].map(delay=>({delay,fish:part(body,.43),foam:part(drops,.68)}));
    const flock=[0,1,2].map(()=>({body:part(bird,.53),wings:[part(feathers,.54),part(feathers,.54)]}));
    let previous='',nextFish=0,nextBird=0,pass=0,flight=null;

    return (t,dt,boat,view,still,target)=>{
        for(const p of parts)p.hide=true;
        const active=!still&&(view==='bow'||view==='chase');
        if(!active){previous='';return;}
        const chase=view==='chase';
        if(previous!==view){
            previous=view;nextFish=t+.2;nextBird=t+(target ? .1 : chase ? 5 : 2.5);
            flight=null;
            for(const f of school)f.launch=0;
        }
        if(t>=nextFish&&boat.speed>1&&boat.speed<32&&Math.abs(boat.turn)<.5){
            const side=++pass%2?1:-1;
            nextFish=t+10+2*sin(pass);
            for(const f of school){
                f.launch=t+f.delay+dt;f.side=side;f.start=null;
            }
        }
        school.forEach((f,i)=>{
            if(!f.launch||t<f.launch)return;
            const age=t-f.launch,duration=1.48-.12*i;
            if(age>duration+.54){f.launch=0;return;}
            if(!f.start){
                // Fix the take-off and landing points in the world. Turning
                // the boat mid-leap must never turn a fish in the air.
                const h=boat.heading,side=f.side;
                const [x,z]=sweep(boat.x,boat.z,h,side*(chase?7.5-.4*i:10+i),chase?-7+i*7:27+i*2);
                const vx=side*(chase?5:-3.7),vz=boat.speed+4-1.6*i;
                const [dx,dz]=sweep(0,0,h,vx,vz);
                f.start={x,z,dx,dz,h:h+Math.atan2(vx,vz),speed:Math.hypot(vx,vz)};
            }
            const {x,z,dx,dz,h,speed}=f.start;
            if(age<=duration){
                const X=x+age*dx,Z=z+age*dz;
                const y=waveAt(X,Z)+4.905*age*(duration-age);
                const pitch=Math.atan2(9.81*(duration/2-age),speed);
                f.fish.m=place(X,y,Z,h,pitch,f.side*.43*sin(age*PI/duration),(chase?1.56:1.07)-.12*i);
                f.fish.hide=false;
            }
            const impact=age<duration?0:duration,u=(age-impact)/.54;
            if(u<1){
                const X=x+impact*dx,Z=z+impact*dz,r=(.18+u*1.15)*(chase?1.5:1);
                const y=waveAt(X,Z),rise=3.4*u*(1-u);
                f.foam.m=M.mul(M.t(X,y,Z),M.s(r,rise+.001,r));
                f.foam.hide=false;
            }
        });
        if(t>=nextBird&&Math.abs(boat.turn)<.45){
            const h=target?Math.atan2(target.x-boat.x,boat.z-target.z):boat.heading;
            flight={start:t,h,side:sin(t)>0?1:-1};
            nextBird=t+16;
        }
        if(!flight)return;
        const {start,h,side}=flight,u=(t-start)/6;
        if(u>=1){flight=null;return;}
        // Terns converge on the bearing of the next waypoint. Leave the
        // middle of the frame open for the sail and the encounter beyond it.
        const reach=chase?148:94,ahead=reach-(chase?60:0)+u*46;
        flock.forEach(({body,wings},i)=>{
            const back=i*7,across=side*(reach*(.47-.22*u)+[0,7,-6][i]);
            const [x,z]=sweep(boat.x,boat.z,h,across,ahead-back);
            const phase=t*6.7+i*2.1,bank=.22*sin(u*PI*2+i*.6);
            const y=(chase?20:4)+reach*.41+i*1.9-4*sin(PI*u)+.25*sin(phase);
            const scale=Math.min(1,u*4,(1-u)*4)*(chase?1.34:1);
            body.m=place(x,y,z,h-side*.42,.05,bank,scale);
            body.hide=false;
            const flap=.5*sin(phase)*Math.max(0,sin(phase*.26));
            wings.forEach((w,k)=>{
                w.m=M.mul(body.m,M.mul(M.s(k?1:-1,1,1),M.rz(flap)));
                w.hide=false;
            });
        });
    };
}
