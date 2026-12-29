/** Real-time harbour display. The pen path of a collected stamp is
 * sampled once, then its individual stars expand, hang and drift apart.
 * The other shells disperse in three dimensions with drag and gravity. */
import { moonTrails } from './moon-trails.js?v=tides1';

const {sin,cos,exp,PI}=Math;
const sat=x=>Math.min(1,Math.max(0,x));
const gold=[1,.63,.24],pearl=[1,.88,.65];
const palette={
    fish:[.2,.91,1],frog:[.22,1,.61],whale:[.24,.59,1],bird:[.84,.51,1],
    crab:[1,.26,.21],quiet:[.34,.64,1],wave:[1,.46,.14],key:gold,ray:[.12,1,.87]
};
const tau=2*PI;
const flat=()=>[0,0,0];
function outline(art){
    const line=document.createElementNS('http://www.w3.org/2000/svg','path');
    line.setAttribute('d',art);
    const length=line.getTotalLength(),n=Math.max(128,Math.ceil(length*.62));
    return Array.from({length:n},(_,i)=>{
        const p=line.getPointAtLength(i*length/n);
        return [p.x/37,-p.y/37];
    });
}

export function shellCentre(cam,aspect,x,y,d){
    const k=2*Math.tan(cam.fov*.5);
    // Camera looks south (+Z). Right on screen is west in this bay.
    const u=(.5-x)*k*aspect,v=(.5-y)*k;
    return [cam.eye[0]+d*u,cam.eye[1]+d*(cam.dir[1]+v*cam.dir[2]),
        cam.eye[2]+d*(cam.dir[2]-v*cam.dir[1])];
}

export function skyShow(earned,active,boom,shape=outline(active.art)){
    const ink=moonTrails(13200);
    const hero=palette[active.id],colors=earned.map(id=>palette[id]??gold);
    let seed=6809;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const hue=i=>colors[i%colors.length];
    const spray=Array.from({length:184},(_,i)=>{
        const w=random()*2-1,d=Math.sqrt(1-w*w),a=i*2.39996;
        return {x:d*cos(a),y:d*sin(a),z:w,size:.44+random()*.74,life:1.42+random()*.97,
            phase:random()*tau};
    });
    const bursts=[];
    function pop(at,x,y,size,color,seal=false,willow=false){
        bursts.push({at,x,y,size,color,seal,willow,heard:false});
    }
    let tapAt=-Infinity,tap=0;
    function begin(){
        tapAt=-Infinity;tap=0;
        bursts.length=0;
        pop(.82,.26,.334,.135,hue(1));
        pop(1.28,.71,.31,.138,gold);
        pop(2.36,.49,.286,.227,hero,true);
        pop(4.93,.27,.294,.166,hue(2),false,true);
        pop(5.46,.76,.262,.184,hue(3),false,true);
        for(let i=0;i<5;i++)pop(7.26+i*.16,.14+i*.18,.361-.039*sin(i*.785),.091,hue(i));
        pop(8.92,.5,.247,.202,gold,false,true);
        pop(9.53,.5,.284,.195,hero,true);
    }
    begin();
    function launch(at,x,y,still){
        if(!still&&at-tapAt<.4)return;
        tapAt=at;
        const clamp=(v,a,b)=>Math.min(b,Math.max(v,a));
        if(still)bursts.length=0;
        pop(at+(still?-.83:.56),clamp(x,.11,.89),clamp(y,.126,.436),.167,
            tap++%2?hero:gold,true);
        bursts[bursts.length-1].tapped=true;
    }
    const p=flat(),last=flat(),a=flat(),b=flat();
    function reflection(c,eye,r,color,power,t){
        // Project the virtual image onto the water, and break that
        // highlight into short crosswind flecks on the nearer swell.
        const reach=eye[1]/Math.max(1,eye[1]+c[1]);
        for(let i=0;i<49;i++){
            const u=i/48,angle=i*37.31+t*1.14;
            const k=reach*(1.16+u*3.08);
            if(k>.62)break;
            const x=eye[0]+(c[0]-eye[0])*k;
            const z=eye[2]+(c[2]-eye[2])*k;
            const w=r*k*(.064+.094*(.5+.5*cos(3.2*angle)));
            a[0]=x+w*2.6*sin(angle);
            b[0]=a[0]+w;
            a[1]=b[1]=.86+.12*cos(angle);
            a[2]=b[2]=z;
            const glint=power*(1-u)*(.76+.38*sin(7*angle));
            ink.line(a,b,w*.136,color,glint);
            if(i%4===0)ink.dot(a,w*1.9,color,glint*.4);
        }
    }
    function paint(shell,age,c,r,eye,t,still){
        const {color,seal,willow}=shell;
        if(age<0){
            function rocket(s,q){
                const u=sat(1+s/.64);
                q[0]=c[0]*(.54+.46*u)+r*.026*sin(14*s);
                q[1]=c[1]*u*(1.55-.55*u);
                q[2]=c[2]+r*.44*(u-1);
            }
            ink.thread(rocket,age,.206,r*.119,pearl,.96);
            return;
        }
        const duration=seal?2.63:willow?3.15:2.32;
        const fade=sat((duration-age)*1.31),core=exp(-age*4.21);
        ink.dot(c,r*.87,color,core*1.4+fade*.063);
        if(!still)ink.star(c,r*.38,pearl,core*1.7);
        reflection(c,eye,r,color,fade*(.65+.55*core),t);
        if(seal){
            const u=1-exp(-age*4.46),drift=Math.max(0,age-1.32);
            for(let i=0;i<shape.length;i++){
                const [x,y]=shape[i],s=spray[i%spray.length];
                p[0]=c[0]+r*(-x*u+.132*drift*s.x+.044*drift*drift);
                p[1]=c[1]+r*(y*u+.085*drift*s.y-.24*drift*drift);
                p[2]=c[2]+r*.035*s.z;
                const twinkle=.84+.16*sin(6.3*age+s.phase);
                ink.dot(p,r*(.066+.024*s.size),i%5===0?pearl:color,fade*twinkle*1.71);
                if(i%8===0)ink.star(p,r*.16,color,fade*twinkle*.61);
            }
            for(let i=0;i<80;i++){
                const k=i*tau/80;
                p[0]=c[0]+r*(1.18*u*cos(k)+drift*.14);
                p[1]=c[1]+r*(1.18*u*sin(k)-.12*age*age+.11*age);
                p[2]=c[2]+r*.09*cos(k*3);
                ink.dot(p,r*.076,gold,fade*(.58+.42*cos(i*2+age*4)));
            }
            return;
        }
        const count=willow?152:shell.size<.1?57:102;
        const samples=willow?10:6;
        for(let i=0;i<count;i++){
            const s=spray[i],power=sat(((willow?1.41:1)*s.life-age)*2.12)*fade;
            if(!power)continue;
            const radius=r*(.87+.16*sin(2.1*i))*(i%4===0?.57:1);
            const hue=i%4===0?pearl:color;
            const flicker=.8+.2*sin(age*12.6+s.phase*3.);
            const length=Math.min(age,willow?1.03:.48);
            for(let j=0;j<=samples;j++){
                const k=j/samples,dt=age-k*length;
                const dist=radius*(1-exp(-dt*2.04))*(1+.08*dt);
                p[0]=c[0]+dist*s.x+r*.046*dt*dt;
                p[1]=c[1]+dist*s.y-r*(willow?.291:.226)*dt*dt;
                p[2]=c[2]+dist*s.z;
                if(j===0)ink.dot(p,r*.096*s.size,hue,flicker*power*1.87);
                else{
                    ink.line(last,p,r*.009*(1.-k*.6),hue,power*(1-k*.95)*.95);
                    if((i+j)%3===1)ink.dot(p,r*.043,hue,power*(1-k)*.71);
                }
                last[0]=p[0];last[1]=p[1];last[2]=p[2];
            }
        }
    }
    function frame(now,cam,aspect,d,still){
        ink.reset();
        let brilliance=0;
        for(let i=bursts.length-1;i>=0;i--){
            const s=bursts[i],age=now-s.at;
            if(age<-.64)continue;
            if(age>3.16){bursts.splice(i,1);continue;}
            if(!s.heard&&age>=.115){
                s.heard=true;
                if(!still&&age<.35&&s.size>.1)boom();
            }
            const scale=Math.min(aspect,s.seal ? .82 : .91);
            const spread=!s.tapped&&aspect>1.8?1.8/aspect:1;
            const x=.5+(s.x-.5)*spread,y=s.y;
            const c=shellCentre(cam,aspect,x,y,d);
            const radius=d*2*Math.tan(cam.fov*.5)*s.size*scale;
            paint(s,age,c,radius,cam.eye,now,still);
            if(age>=0)brilliance+=Math.exp(-age*2.22)*s.size;
        }
        return {ink,brilliance:Math.min(.25,brilliance)};
    }
    return {frame,begin,launch,get done(){return !bursts.length;}};
}
