/** Real-time harbour display. The pen path of a collected stamp is
 * sampled once, then its individual stars expand, hang and drift apart.
 * The other shells disperse in three dimensions with drag and gravity. */
import { V } from './geom.js';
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
    const right=V.norm(V.cross(cam.dir,[0,1,0])),up=V.cross(right,cam.dir);
    const ray=V.add(cam.dir,V.add(V.mul(right,(x-.5)*k*aspect),V.mul(up,(.5-y)*k)));
    return V.add(cam.eye,V.mul(ray,d));
}

// The interactive show and the quieter outdoor bursts share the same
// ballistics and instanced particles, without sharing their clocks.
function shellBrush(capacity,shape){
    const ink=moonTrails(capacity);
    let seed=6809;
    const random=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    const spray=Array.from({length:184},(_,i)=>{
        const w=random()*2-1,d=Math.sqrt(1-w*w),a=i*2.39996;
        return {x:d*cos(a),y:d*sin(a),z:w,size:.44+random()*.74,life:1.42+random()*.97,
            phase:random()*tau};
    });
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
                q[0]=c[0]+(shell.drift??(-.46*c[0]))*(1-u)+r*.026*sin(14*s);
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
        if(eye)reflection(c,eye,r,color,fade*(.65+.55*core),t);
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
    return {ink,paint};
}

export function skyShow(earned,active,boom,shape=outline(active.art)){
    const {ink,paint}=shellBrush(13200,shape);
    const hero=palette[active.id],colors=earned.map(id=>palette[id]??gold);
    const hue=i=>colors[i%colors.length];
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

// No dialog or camera cut. Count only time spent looking around outside.
// An absent waterfront distance means the visitor is on foot.
export function harborFireworks(boom,random=Math.random){
    const tints=[[1,.31,.54],[.22,1,.86],[.61,.47,1],[1,.53,.23]];
    let brush,clock,next,first,side,shadow;
    const bursts=[];
    const layer={draw(R,vp,cam){brush.ink.draw(R,vp,cam,shadow);}};
    const interval=()=>17+random()*11;
    // A landing changes world coordinates. Drop old particles, but keep
    // the interval so stepping through doors cannot retrigger a volley.
    function clear(){bursts.length=0;}
    function reset(afterShow=false){
        clear();
        clock=0;
        first=!afterShow;
        side=random()<.5?-1:1;
        next=first?2.45+.55*random():interval();
    }
    reset();
    function step(dt){
        clock+=dt;
        if(bursts.length&&clock>bursts.at(-1).at+3.16)clear();
    }
    function frame(cam,aspect,night,waterfront){
        if(clock>next+4.7)next=clock+interval();
        if(clock>=next){
            const walking=waterfront==null;
            // Wait for a view of the sky instead of firing into a shop floor.
            if(walking&&cam.dir[1]<-.09){next=clock;return null;}
            const distance=walking?82:waterfront*1.32+18;
            const heightAtUnit=2*Math.tan(cam.fov*.5);
            const pair=first||random()<.36;
            const accent=tints[Math.floor(random()*tints.length)];
            // Leave a gap for the moon on the right of the panorama.
            // In a landscape view the alley roofs sit much higher.
            const x=(.19+.064*random())*Math.min(1,(walking?1.12:1.65)/aspect);
            const skyline=walking?(aspect>=1 ? .12 : .218):(aspect<.8 ? .23 : .195);
            const y=skyline+.025*random();
            function launch(delay,offset,height,size,color,willow){
                // Fix the launch site at the start of the volley. Panning,
                // zooming and walking then move the roofs past the sparks.
                if(!walking&&offset>0)offset=Math.min(offset,.17/(aspect*heightAtUnit));
                const c=shellCentre(cam,aspect,.5+offset,height,distance);
                const r=distance*heightAtUnit*size*Math.min(aspect,.62);
                bursts.push({at:next+delay+.64,c,r,size,color,willow,drift:r*offset,heard:false});
            }
            launch(0,side*x,y,.178,first||random()<.45?gold:accent,!pair&&random()<.38);
            if(pair)launch(.64+.26*random(),-side*x,y+.023,.145,first?accent:gold,false);
            first=false;
            side=-side;
            next=clock+interval();
        }
        if(!bursts.length)return null;
        // At most one willow or two small shells. Allocate only on first use.
        brush??=shellBrush(2600);
        brush.ink.reset();
        shadow=.19*(1-sat(night));
        for(const shell of bursts){
            const age=clock-shell.at;
            if(age<-.64||age>3.16)continue;
            if(!shell.heard&&age>=.16){
                shell.heard=true;
                if(age<.39)boom();
            }
            brush.paint(shell,age,shell.c,shell.r,waterfront==null?null:cam.eye,clock,false);
        }
        return layer;
    }
    return {step,frame,reset,clear};
}
