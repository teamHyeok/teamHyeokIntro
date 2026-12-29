/** The star shoal only loads on a deliberate departure from the lighthouse
 * or chart. Time comes from the sea so photos, dialogs and background tabs
 * freeze the whole encounter at the same instant. */
import { M, V, hex } from './geom.js';
import { PALETTES } from './sky.js?v=20270218';
import { moonTrails } from './moon-trails.js?v=tides1';

const tau=2*Math.PI;
const aqua=[.12,.88,1],amber=[1,.63,.22],lilac=[.59,.43,1];
const sockets=[[-10.8,3.35,0],[0,3,11],[10.8,3.35,0]];
const sky={...PALETTES.night,horF:hex('#fbb39e'),low:hex('#694fa4'),
    mid:hex('#1d357e'),top:hex('#080c33'),seaA:hex('#061234'),seaB:hex('#09487a'),
    seaC:hex('#46faea'),moon:hex('#fff5d8'),L:V.norm([0,.112,-1]),moonR:.095,fog:.0022};
const sat=x=>Math.min(1,Math.max(0,x));
const smooth=x=>sat(x)**2*(3-2*sat(x));

export function coveView(aspect){
    const fov=aspect<1?1.03:.88;
    const z=Math.max(47,16/(aspect*Math.tan(fov*.5)));
    return {eye:[0,z*.21+2,z],dir:V.norm([0,-.04,-1]),fov};
}
export function nearest(vp,rect,pins,x,y){
    let selected=-1,dist=Infinity;
    pins.forEach((p,i)=>{
        if(!p)return;
        const [u,v,,w]=M.pt(vp,p);
        if(w<.3||Math.max(Math.abs(u),Math.abs(v))>1)return;
        const px=rect.left+rect.width*(1+u)/2,py=rect.top+rect.height*(1-v)/2;
        const d=Math.hypot(x-px,y-py);
        if(d<Math.max(32,rect.height*3.1/w)&&d<dist){selected=i;dist=d;}
    });
    return selected;
}

// Give the first breach a strong silhouette before settling into a wide
// figure eight. Companions come through the gate a little later.
export function swimmer(t,i,scale,out){
    const {m}=out;
    const age=t-(i ? .67 : 0);
    const lift=smooth((age+.04)/2.64),sail=smooth((age-.47)/3.27);
    const r=Math.max(0,age-2.47);
    const shift=i===0?0:i===1?-1:1;
    const reach=scale*(i ? .278 : 1);
    const x=4.1*Math.sin(r*.52)*sail+shift*(10.3+3*sail)*scale;
    const y=-5+(28+Math.cos(r*1.45)*1.4)*lift-(4+2.7*Math.sin(r*.81))*sail-(i?8:0);
    const z=-44+36*sail+6*Math.sin(r*.6)*sail+shift*4;
    const yaw=.21+.26*Math.cos(r*.52)-shift*.33;
    const pitch=-.87*(1-sail)+.47*Math.sin(r*.81+.32);
    const bank=.36*Math.sin(r*.6-.2)+shift*.21;
    // T · Ry · Rz · Rx · S in a reusable column-major matrix. Each
    // frame samples both wingtips at the same instants along the trail.
    const a=Math.cos(yaw),b=Math.sin(yaw),c=Math.cos(bank),d=Math.sin(bank);
    const e=Math.cos(pitch),f=Math.sin(pitch);
    m[0]=a*c*reach;          m[1]=d*reach;   m[2]=-b*c*reach;
    m[4]=(b*f-a*d*e)*reach; m[5]=c*e*reach; m[6]=(b*d*e+a*f)*reach;
    m[8]=(a*d*f+b*e)*reach; m[9]=-c*f*reach;m[10]=(a*e-b*d*f)*reach;
    m[12]=x;m[13]=y;m[14]=z;
    out.age=age;
    out.phase=age*1.93+i*.7;
    return out;
}

export function starShoal(root,actions,{starDesk,migration,tip,scenery}){
    const desk=starDesk(root,actions);
    let gpu,renderer,clock=0,still=false,completed=null,origin=0,scale=1;
    let unlocked=[],pins=[],swimmers=[];
    const ink=moonTrails();
    const school=Array.from({length:3},()=>({m:M.id()}));
    const samples=[];
    // Warm the scenery and ray on separate sailing frames. Skipping
    // straight in still leaves two taps to prepare the first breach.
    function prepare(R){
        if(renderer!==R){gpu=scenery(R);renderer=R;}
        else gpu.swim??=migration(R);
    }
    function reset(now){
        origin=now;
        completed=null;unlocked=[null,null,null];
        pins=sockets.map(p=>p.slice());
    }
    function light(now,index=unlocked.indexOf(null)){
        if(index<0||index>2||unlocked[index]!==null)return 0;
        unlocked[index]=now;
        const count=unlocked.filter(v=>v!==null).length;
        if(count===3)completed=now;
        return count;
    }
    function rings(p,radius,tint,opacity,segments=18){
        for(let j=0;j<segments;j++){
            const a=tau*j/segments+clock*.14;
            ink.dot([p[0]+Math.cos(a)*radius,.51,p[2]+Math.sin(a)*radius],.39,tint,opacity);
        }
    }
    function frame(R,now,reduced,aspect,pal,cam){
        prepare(R);
        if(completed!==null&&!gpu.swim)prepare(R);
        ink.reset();still=reduced;clock=still?0:now-origin;
        const age=completed===null?-1:still?4.26:now-completed;
        scale=Math.min(1.18,Math.max(.78,aspect*.86));
        gpu.stars.forEach(({rim,core},i)=>{
            const lit=unlocked[i]!==null;
            const since=lit?(still?8:now-unlocked[i]):0;
            const a=i*2.1+clock;
            const p=sockets[i].slice();p[1]+=.29*Math.sin(a*1.7);
            pins[i]=lit?null:p;
            const to=[p[0]*1.14,i===1?10.15:6,-44];
            const k=smooth(since/.89);
            const loc=V.mix(p,to,k);loc[1]+=8*Math.sin(Math.PI*k);
            const m=M.t(...p);
            const sink=still&&lit?1:smooth((since-.3)/.92);
            rim.m=M.mul(m,M.mul(M.ry(.24*Math.sin(a)+sink*3),M.s(1-sink,1-sink,1-sink)));
            rim.hide=sink===1;
            rim.glow=lit?.24:.8;
            core.m=M.mul(M.t(...loc),M.rz(clock*.37));
            ink.star(loc,lit?5.65:4.52,lit?aqua:amber,lit?1.4:.53);
            if(lit&&k<1){
                ink.thread((t,res)=>{
                    const f=smooth(t/.89);
                    for(let j=0;j<3;j++)res[j]=p[j]*(1-f)+to[j]*f;
                    res[1]+=8*Math.sin(Math.PI*f);
                },since,.52,1.36,amber,.94);
            }
            if(!lit||since<2){
                rings(p,lit?2.4+since*4.3:2.63+.41*Math.sin(a),lit?aqua:amber,lit?1-since*.5:.85);
                for(let j=0;j<9;j++){
                    const f=j/9;
                    ink.dot([p[0]+Math.sin(a*2+j)*.34,.53+f*.16,p[2]+.1+j*.51],.94-.5*f,amber,(1-f)*.74);
                }
            }
        });
        swimmers=[];
        if(age>=0){
            for(let i=0;i<3;i++){
                const s=swimmer(age,i,scale,school[i]);
                if(s.age<=0)continue;
                swimmers.push(s);
                if(s.age<2.92)rings([i?i===1?-13:13:0,0,-42],3+s.age*6,aqua,1-s.age/2.92,21);
                for(const side of [-1,1]){
                    let n=0;
                    ink.thread((t,p)=>{
                        const sample=samples[n++]??={m:M.id()};
                        const q=side<0?swimmer(t,i,scale,sample):sample;
                        tip(p,q.m,q.phase,side);
                    },age,i?1.18:1.63,i?1.13:2.38,side<0?aqua:amber,.9);
                }
            }
        }
        for(const sign of [-1,1]){
            for(let j=0;j<6;j++){
                const a=Math.PI*(.214-.039*j);
                const y=23.5+Math.sin(a)*21.5-[6,10.5,5.6,8,4,6][j];
                ink.star([sign*Math.cos(a)*21.5,y,-43.62],3.68,j%2?aqua:amber,1.5);
            }
            for(let j=0;j<32;j++){
                const f=j/32,a=f*3.7+clock*.37+sign;
                const p=[sign*(14+8*Math.sin(a)),.97+1.44*Math.sin(a*4)+.04*j,17-49*f];
                ink.dot(p,.45+.53*(1-f),j%3?aqua:lilac,.93);
            }
        }
        const sketch=desk.active?desk.sketch(cam,clock,still):null;
        if(sketch)swimmers=[sketch];
        const local={...sky};
        const k=sat((pal.night-.97)/.23);
        for(const key of ['top','low','horF','horB','mid','moon','seaA','seaB','seaC']){
            local[key]=V.mix(sky[key],pal[key],.39+.44*k);
        }
        local.night=.45+.64*pal.night;
        return {port:gpu,pal:local,swim:(vp,cam,mirror)=>gpu.swim?.(vp,cam,swimmers,mirror),draw:sketch?.draw??ink.draw};
    }
    function camera(aspect){
        return desk.active?{eye:[0,27,47],dir:V.norm([0,.73,-1]),fov:.91}:coveView(aspect);
    }
    return {desk,prepare,reset,frame,light,camera,at:(vp,rect,x,y)=>nearest(vp,rect,pins,x,y),
        get done(){return completed!==null;},get count(){return unlocked.filter(v=>v!==null).length;}};
}
