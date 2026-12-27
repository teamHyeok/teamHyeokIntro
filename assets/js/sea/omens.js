// Weather belongs to the simulation clock. Opening the journal, taking a
// picture or backgrounding the tab never consumes the time left in an event.
import { M, V } from './geom.js';

const durations = { aurora: 23, meteor: 16, plankton: 22, pod: 18, sunrise: 25 };
const nocturnal = ['aurora', 'meteor', 'plankton', 'pod', 'sunrise'];
const smooth = (a, b, x) => {
    const t = Math.min(1, Math.max(0, (x-a)/(b-a)));
    return t*t*(3-2*t);
};
const dusk = {
    top:[.018,.036,.14], mid:[.058,.10,.29], low:[.19,.18,.41],
    horF:[.43,.31,.58], horB:[.23,.18,.41], seaA:[.012,.035,.19], seaB:[.03,.12,.34]
};
const storm = {
    top:[.055,.058,.16], mid:[.13,.14,.26], low:[.21,.26,.41],
    horF:[.52,.53,.65], horB:[.23,.28,.46], seaA:[.05,.06,.16], seaB:[.13,.18,.31],
    moon:[.5,.52,.61], shade:[.33,.34,.54], sun:[.53,.63,.82]
};
const dawn = {
    top:[.23,.24,.55], mid:[.65,.42,.63], low:[.99,.56,.34],
    horF:[1,.93,.55], horB:[.45,.34,.65], seaA:[.05,.07,.27], seaB:[.31,.23,.46],
    moon:[1,.96,.71], shade:[.50,.39,.62], sun:[1.22,1,.85]
};
function tint(pal, target, strength) {
    for(const key in target) pal[key]=V.mix(pal[key],target[key],strength);
}

// A fork-tailed petrel in a four-point compass. This is a fixed sky atlas,
// painted once on first use; the shader projects and lights it in sky space.
function constellation(R) {
    const src=document.createElement('canvas');
    src.width=768;src.height=352;
    const g=src.getContext('2d');
    g.translate(384,176);
    g.fillStyle='#000';g.fillRect(-384,-176,768,352);
    g.globalCompositeOperation='lighter';
    const points=new Map();
    const line=(path,side,alpha=.66)=>{
        g.beginPath();
        for(const [x,y,r=4] of path){
            g.lineTo(x*side,y);
            points.set([x*side,y].join(),[x*side,y,r]);
        }
        g.lineWidth=1.7;g.strokeStyle='rgba(147,209,255,'+alpha+')';g.stroke();
    };
    for(const side of [-1,1]){
        line([[0,-41,8],[30,-14,4],[71,-43,6],[123,-48],[191,-80,6],[302,-113,8],
            [233,-43],[161,-14,6],[98,-6],[37,28,4],[0,55,7]],side);
        line([[0,55,7],[43,111,5],[0,84,4]],side);
        line([[0,-129,6],[12,-91,3],[0,-41,8],[0,55,7]],side,.35);
        line([[0,-41,8],[72,-3,3],[159,38,4],[220,39,3]],side,.3);
    }
    for(const [x,y,r] of points.values()){
        const halo=g.createRadialGradient(x,y,0,x,y,r*4);
        halo.addColorStop(0,'#ffeabd');halo.addColorStop(.25,'#7687b6');halo.addColorStop(1,'#000');
        g.fillStyle=halo;g.fillRect(x-r*4,y-r*4,r*8,r*8);
        g.fillStyle='#fff7ca';g.beginPath();g.arc(x,y,r*.74,0,Math.PI*2);g.fill();
        if(r<6)continue;
        g.beginPath();g.moveTo(x,y-r*3.6);g.lineTo(x+r*.44,y-r*.4);
        g.lineTo(x+r*2.3,y);g.lineTo(x+r*.44,y+r*.4);g.lineTo(x,y+r*3.6);
        g.lineTo(x-r*.44,y+r*.4);g.lineTo(x-r*2.3,y);g.lineTo(x-r*.44,y-r*.4);g.fill();
    }
    return R.texture(src);
}

// Share the existing sky-whale meshes. These instances have no pick IDs,
// navigation targets or collision bodies. Fix the bearing at the start of
// the pass, so steering and looking around don't spin the pod with the ship.
function makePod(W) {
    const body=W.parts.find(p=>p.on===W.mons.whale&&p!==W.tail);
    const copy=part=>{
        const p={g:part.g,keep:.65,glow:.23,base:M.id(),hide:true};
        W.parts.push(p);
        return p;
    };
    return [0,1,2].map(()=>({body:copy(body),tail:copy(W.tail)}));
}
function swim(pod, wakes, axis, boat, t) {
    const [sx,cz]=axis;
    for(let i=0;i<pod.length;i++){
        const {body,tail}=pod[i];
        const age=t-[.3,1.8,4.1][i], scale=[.16,.1,.137][i];
        const across=-42+age*6.3+[0,17,-7][i], ahead=56+age*2.7+[0,-18,19][i];
        const x=boat.x+across*cz+ahead*sx, z=boat.z+across*sx-ahead*cz;
        const u=(age%6.4)/6.4, phase=2*Math.PI*u;
        const arc=1-Math.pow((u-.5)*2,2);
        const y=(arc*2.45-1.48)*scale*49;
        body.hide=tail.hide=age<=0||age>12.8;
        if(body.hide)continue;
        const heading=Math.atan2(sx,cz)+.87;
        const pitch=.91-1.82*u;
        const pose=M.mul(M.t(x,y,z),M.mul(M.ry(-heading),M.mul(M.rx(pitch),M.rz(.13*Math.sin(phase)))));
        body.m=M.mul(pose,M.s(scale,scale,scale));
        tail.m=M.mul(body.m,M.mul(M.t(0,9,74),M.rx(.29*Math.sin(phase*2))));
        const j=4*i;
        wakes[j]=x;wakes[j+1]=z;wakes[j+2]=scale*67;
        wakes[j+3]=smooth(0,.14,u)*(1-smooth(.85,1,u))*(1-.68*smooth(0,7,y));
    }
}

// Two small whales surface in succession alongside the whale course.
// Use the course bearing, independent of where the visitor pans the lens.
function escort(pod,wakes,boat,progress){
    const next=boat.auto.points[0];
    const h=Math.atan2(next.x-boat.x,boat.z-next.z);
    const sx=Math.sin(h),cz=Math.cos(h);
    for(let i=0;i<2;i++){
        const u=(progress-.13-.24*i)/.51;
        if(u<=0||u>=1)continue;
        const {body,tail}=pod[i],scale=i ? .101 : .148;
        const arc=4*u*(1-u);
        const across=(i?-1:1)*(35-9*u),ahead=62+31*u+6*i;
        const x=boat.x+across*cz+ahead*sx,z=boat.z+across*sx-ahead*cz;
        const y=scale*(arc*115-78);
        const angle=h+(i ? .32 : -.32);
        const pose=M.mul(M.t(x,y,z),M.mul(M.ry(-angle),M.rx(.91-1.82*u)));
        body.hide=tail.hide=false;
        body.m=M.mul(pose,M.s(scale,scale,scale));
        tail.m=M.mul(body.m,M.mul(M.t(0,9,74),M.rx(.32*Math.sin(u*9))));
        const j=i*4;
        wakes[j]=x;wakes[j+1]=z;wakes[j+2]=scale*67;
        wakes[j+3]=smooth(.1,.32,u)*(1-smooth(.68,.94,u))*(1-.78*smooth(0,4,y));
    }
}

export function encounters(W,R,forced=null) {
    const debug=Object.hasOwn(durations,forced);
    let kind='', age=0, hour='', last='', pod=null;
    let wait=11+Math.random()*13;
    const axis=[0,1], sky=[0,0,0,0], wakes=new Float32Array(12);
    const event={
        axis,sky,wakes,age:0,bio:0,art:null,breaker:0,range:0,
        step(dt,boat,cam,pal,hourKey,still,free,progress=0){
            sky.fill(0);
            event.bio=0;
            if(pod)wakes.fill(0);
            if(pod)for(const q of pod)q.body.hide=q.tail.hide=true;
            if(still)return;
            if(hour&&hour!==hourKey&&!debug){
                kind='';
                wait=hourKey==='night'?4:13;
            }
            hour=hourKey;
            if(boat.auto?.key==='whale'&&boat.auto.total>125&&progress>0){
                pod??=makePod(W);
                escort(pod,wakes,boat,progress);
            }
            if(!free)return;
            if(!kind){
                wait-=dt;
                if(!debug&&wait>0)return;
                const pool=hour==='day'?['pod','sunrise']:nocturnal;
                const candidates=pool.filter(k=>k!==last);
                kind=last=debug?forced:candidates[Math.floor(Math.random()*candidates.length)];
                age=debug?(kind==='pod'?5:kind==='sunrise'?4:7):0;
                const n=Math.hypot(cam.dir[0],cam.dir[2])||1;
                axis[0]=cam.dir[0]/n;
                axis[1]=-cam.dir[2]/n;
                if(kind==='meteor'){
                    // On a broad deck the pennant fills the middle of the
                    // sky. Set the petrel above the starboard rail instead.
                    if(R.c.clientWidth>=860&&Math.hypot(cam.eye[0]-boat.x,cam.eye[2]-boat.z)<20){
                        const h=Math.atan2(axis[0],axis[1])+.41;
                        axis[0]=Math.sin(h);axis[1]=Math.cos(h);
                    }
                    event.art??=constellation(R);
                }
                if(kind==='pod')pod??=makePod(W);
            }
            age+=dt;
            event.age=age;
            const duration=durations[kind];
            const strength=smooth(0,3,age)*(1-smooth(duration-4,duration,age));
            if(kind==='pod'){
                swim(pod,wakes,axis,boat,age);
                // Tuck nearby fins under the surface during the crossing.
                for(const fin of W.fins){
                    let dip=0;
                    for(let i=0;i<12;i+=4){
                        const d=Math.hypot(wakes[i]-fin.m[12],wakes[i+1]-fin.m[14]);
                        dip=Math.max(dip,(1-smooth(13,32,d))*smooth(0,.2,wakes[i+3]));
                    }
                    fin.m[13]-=8*dip;
                }
            }else if(kind==='sunrise'){
                const clear=smooth(7,13,age);
                const rain=sky[2]=strength*(1-clear);
                const sun=sky[3]=strength*clear;
                tint(pal,storm,rain);
                tint(pal,dawn,sun);
                const elevation=.04+.19*smooth(9,22,age);
                const heading=Math.atan2(axis[0],axis[1])+.18;
                const c=Math.cos(elevation);
                pal.L=V.norm(V.mix(pal.L,[Math.sin(heading)*c,Math.sin(elevation),-Math.cos(heading)*c],strength));
                pal.moonR+=(.081-pal.moonR)*strength;
                pal.sea+=rain*.56;
                pal.night*=1-.94*strength;
            }else{
                if(kind==='aurora')sky[0]=strength;
                if(kind==='meteor')sky[1]=strength;
                if(kind==='plankton')event.bio=strength;
                tint(pal,dusk,strength*(kind==='plankton'?.64:.95));
                pal.moonR*=1-strength*(kind==='meteor'?.59:.32);
                pal.night+=(1.2-pal.night)*strength;
            }
            if(age>=duration){
                kind='';
                wait=35+Math.random()*46;
            }
        },
        get whales(){return !!pod&&wakes.some((k,i)=>i%4===3&&k>0);}
    };
    return event;
}
