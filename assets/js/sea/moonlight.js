import { M, V } from './geom.js';
import { skyBird, wingLight } from './stars.js?v=tides1';
import { moonTrails } from './moon-trails.js?v=tides1';

function smooth(x){
    const k=Math.max(0,Math.min(1,x));
    return k*k*(3-2*k);
}
const {sin,cos,PI}=Math;
const key='sea.moonlight.v1',gold=1,blue=2;
// Scene time freezes for photos and background tabs. A visitor can also
// pause a departure explicitly, independently of other activity at the stop.
export function moonStopover(display,depart,duration=10){
    let due=null,shown=0,paused=false;
    function show(seconds){
        if(shown===seconds)return;
        shown=seconds;
        display(seconds);
    }
    function wait(now){
        if(paused)return;
        due=now+duration;
        show(duration);
    }
    function toggle(now){
        if(due===null)return;
        paused=!paused;
        if(paused)show(null);
        else wait(now);
    }
    function cancel(){
        due=null;paused=false;shown=0;
    }
    function leave(){
        if(due===null)return;
        cancel();
        depart();
    }
    function step(now,held){
        if(due===null||paused)return;
        if(held)return wait(now);
        const seconds=Math.ceil(due-now);
        if(seconds<=0)return leave();
        show(seconds);
    }
    return {duration,wait,leave,step,cancel,toggle};
}

export const moonStops=Object.freeze(['frog','whale','jelly']);
// Only remember the next stop and the two lights in this tab. The helm
// still owns the actual position, speed, heading and return course.
export function moonJourney(storage=()=>sessionStorage){
    // Free sailing has its own two lights. A detour can never alter a
    // paused tour or unlock a step of it by visiting the same place.
    let pending=null,lamps=0,roaming=0;
    try{
        const saved=JSON.parse(storage().getItem(key));
        if(saved&&moonStops.includes(saved.stop)&&[0,1,2,3].includes(saved.lamps)){
            pending=saved.stop;
            lamps=saved.lamps;
        }
    }catch{}
    function save(){
        try{
            if(pending)storage().setItem(key,JSON.stringify({stop:pending,lamps}));
            else storage().removeItem(key);
        }catch{}
    }
    return {
        get pending(){return pending;},
        get lamps(){return lamps;},
        get roaming(){return roaming;},
        sail(id){
            if(!moonStops.includes(id))return;
            if(id==='frog')lamps=0;
            pending=id;
            save();
        },
        arrive(id){
            if(pending&&pending===id){
                pending=moonStops[moonStops.indexOf(id)+1]??id;
                save();
            }
        },
        light(id,onTour){
            if(!moonStops.includes(id))return;
            const bit=id==='frog'?gold:blue;
            if(!onTour){
                roaming=id==='jelly'?0:roaming|bit;
                return;
            }
            if(id==='jelly')pending=null;
            else lamps|=bit;
            save();
        }
    };
}

// Stage this stop looking southeast. The giant stays behind the camera,
// leaving an open sky above the bells even on a tall phone.
const framing=aspect=>smooth((aspect-.65)/.8);
const angle=wide=>1.94+.216*wide;
function stageLight(pal,q,h,radius){
    pal.L=[sin(q)*cos(h),sin(h),-cos(q)*cos(h)];
    pal.moonR=radius;
}

export function jellyView(p,aspect){
    const wide=framing(aspect),q=angle(wide);
    const d=Math.max(190-19*wide,103/aspect),x=-3-5*wide;
    return {
        eye:[p[0]-sin(q)*d+x*cos(q),25,p[2]+cos(q)*d+x*sin(q)],
        dir:V.norm([sin(q)*d,65-3*wide,-cos(q)*d]),
        fov:.89-.05*wide
    };
}
// Called after the world resets each local transform and before its
// parent transforms are applied. This does not move the chart location.
export function frameJellies(W,pal,aspect){
    const wide=framing(aspect),q=angle(wide);
    stageLight(pal,q+Math.min(.46,.29*aspect),.396-.057*wide,Math.min(.042+.042*wide,.091*aspect));
    pal.fog=.002;
    // A high, clear blue preserves the shape of the wings at midday.
    if(pal.night<1){
        pal.mid=V.mix([.09,.4,.78],pal.mid,pal.night);
        pal.low=V.mix([.29,.64,.84],pal.low,pal.night);
    }
    const group=W.mons.jelly;
    group.m=M.mul(group.m,M.ry(-q));
    group.m[13]+=7*(1-wide);
    for(const part of W.jl){
        part.base[12]*=.82+.33*wide;
        part.base[13]=part.base[13]*.88+(part.j[0]<-45?9+31*wide:0);
    }
}

// Keep the ship's stern lantern and the arc above it inside the frame.
export function frogView(p,aspect,pal){
    const wide=framing(aspect),q=.383+.416*wide,d=Math.max(70,47/aspect);
    const x=2.2-12*wide;
    stageLight(pal,q-Math.min(.38,.245*aspect),.24,Math.min(.14,.15*aspect));
    pal.fog=.00184;
    return {
        eye:[p[0]+x*cos(q)-d*sin(q),10,p[2]+x*sin(q)+d*cos(q)],
        dir:V.norm([d*sin(q),6,-d*cos(q)]),fov:.86
    };
}

// Start broadside to see the whale and its lights, then let the rider
// look out in the direction the whale is actually gliding.
export function whaleView(p,aspect,pal){
    const wide=framing(aspect),q=.942+.33*wide,d=Math.max(175,207/aspect);
    stageLight(pal,q+Math.min(.34,.215*aspect),.39,Math.min(.062+.037*wide,.13*aspect));
    const aim=V.add(p,[8*cos(q),0,8*sin(q)]);
    const offset=[-sin(q)*d,-51+3*wide,cos(q)*d];
    return {eye:V.add(aim,offset),dir:V.norm(V.mul(offset,-1)),fov:.89-.04*wide};
}

// Each bell and its tentacles share one pick ID. Test the animated meshes
// in the current projection so tapping a small bell lights that very one.
export function bellAt(parts,vp,rect,x,y,pad=12){
    let best=-1,nearest=Infinity;
    const point=(m,q)=>{
        const [u,v,,z]=M.pt(vp,m?M.pt(m,q):q);
        return [rect.left+(1+u)*rect.width/2,rect.top+(1-v)*rect.height/2,z];
    };
    for(let i=0;i<parts.length;i+=2){
        const m=parts[i].m,[cx,cy,depth]=point(m,[0,2,0]);
        if(depth<=0)continue;
        const [edge]=point(m,[11,2,0]),[,tip]=point(m,[0,-36,0]);
        const r=Math.abs(edge-cx),dy=Math.max(0,cy-y,y-tip);
        const dist=Math.hypot(x-cx,dy);
        if(dist>Math.max(12,r)+pad)continue;
        const score=dist/(r+pad)+depth*.00015;
        if(score<nearest){nearest=score;best=i/2;}
    }
    return best;
}

const delay=2.15;
export function jellyBird(cam,aspect,now,still,width=Infinity){
    const right=V.norm(V.cross(cam.dir,cam.up)),up=V.norm(V.cross(right,cam.dir));
    const h=Math.tan(cam.fov/2);
    // The top left buttons occupy real CSS pixels. On a short landscape
    // phone keep the left wing clear of them even at high device scale.
    const wide=framing(aspect);
    const inset=Math.min(0,252/width+.54/aspect-1);
    const lateral=Math.max(-.48*wide,inset);
    const ray=V.norm(V.add(cam.dir,V.add(V.mul(right,h*lateral*aspect),V.mul(up,h*(.565-.085*wide)))));
    return {...skyBird(ray,cam.fov,aspect,now+(still?0:delay)),finale:true,aspect};
}

const amber=[1,.48,.082],sea=[.072,.79,1],peach=[1,.31,.54],iris=[.65,.41,1];
const tint=[peach,sea,iris,peach,sea,iris];
function local(m,p,x,y,z){
    p[0]=m[0]*x+m[4]*y+m[8]*z+m[12];
    p[1]=m[1]*x+m[5]*y+m[9]*z+m[13];
    p[2]=m[2]*x+m[6]*y+m[10]*z+m[14];
}

// One light lifts from the pirates' stern lantern. A second rises from
// the whale. Both travel in the local frames of the ship and the rider.
function lantern(dust,m,time,still,lights){
    const path=(t,p)=>{
        const k=smooth(t/1.42),u=Math.max(0,t);
        local(m,p,Math.sin(u*2.67)*5*k-3*k,11.8+k*(14+3.7*cos(u*2.15)),22+k*4*sin(2.3*u));
    };
    dust.thread(path,still?1.84:time,1.08,3.4,amber,1,lights,18);
}
// On deck the same lights fly ahead of the bow. As the camera pulls
// away they drift out to the two sides of the hull.
function escort(dust,m,t,lamps,still,travel,power){
    const aft=smooth(travel);
    for(const side of [-1,1]){
        if(!(lamps&(side<0?gold:blue)))continue;
        const path=(u,p)=>{
            const a=2.16*u+side;
            local(m,p,side*(3.2+6.8*aft+(.7+2.3*aft)*sin(a)),
                6.2+3.8*aft+(1+2.8*aft)*cos(a*1.34),
                -17*(1-aft)+(1.6+5.4*aft)*cos(a*.64));
        };
        dust.thread(path,still?1.1:t,.85,1.02+2.58*aft,side<0?amber:sea,power);
    }
}
function whale(dust,m,t,lamps,riding,still,lights){
    for(const side of [-1,1]){
        if(!(lamps&(side<0?gold:blue)))continue;
        const path=(u,p)=>{
            const a=1.75*u+side;
            if(riding){
                const k=smooth(u/2),z=10-51*k+10*cos(a*.66);
                local(m,p,side*(4+5*k+1.8*sin(a)),24+k*(4+3.2*sin(a*1.25)),z);
            }else{
                local(m,p,side*(11+6*sin(a)),31+5*cos(a),17*cos(a*.66));
            }
        };
        const hue=side<0?amber:sea;
        dust.thread(path,still?2.3:t,1.08,riding?4.8:10,hue,1,lights,39);
        // Answer with a line of lights flowing over the curved back.
        const p=[0,0,0],q=[0,0,0];
        for(let i=0;i<19;i++){
            const u=(i+1)/21;
            const r=25*Math.sin(PI*u**.62)**.86+.5;
            const a=.17+.105*sin(i*.58);
            local(m,p,side*(r+1)*.94*sin(a),(r+1.6)*.78*cos(a)+9*u*u,-74+150*u);
            const w=still?.65:.5+.46*sin(3*t+i*.65);
            dust.dot(p,riding?1.3:2.9,hue,w);
            if(i) dust.line(q,p,.13,hue,w*.6);
            q[0]=p[0];q[1]=p[1];q[2]=p[2];
        }
    }
}

// Light blooms at the touched bell, divides in two and visits the rest
// of the shoal. All paths end at the same point on the petrel's sky ray.
function rise(dust,W,age,selected,lamps,bird,cam,still){
    const fade=1-smooth((age-4.8)/1.65);
    if(!fade)return;
    const bells=[];
    for(let i=0;i<W.jl.length;i+=2){
        const part=W.jl[i];
        const p=M.pt(part.m,[0,6,6]);
        bells.push(p);
    }
    const p=bells[selected];
    const others=bells.map((_,i)=>i).filter(i=>i!==selected);
    others.sort((i,j)=>W.jl[i*2].j[0]-W.jl[j*2].j[0]);
    const a=others[1],b=others[3];
    const right=W.mons.jelly.m;
    const distance=V.len(V.sub(cam.eye,p))*.83;
    const mark=V.add(cam.eye,V.mul(bird.ray,distance));
    function stream(start,end,side,t,r,hue){
        if(t<=0||t>1.8)return;
        const path=(v,q)=>{
            const u=smooth(v),arc=sin(u*PI),spiral=arc*sin(2*PI*u);
            const x=side*(13*arc+6*spiral),z=27*arc+side*12*spiral;
            q[0]=start[0]+(end[0]-start[0])*u+right[0]*x-right[2]*z;
            q[1]=start[1]+(end[1]-start[1])*u+13*arc;
            q[2]=start[2]+(end[2]-start[2])*u+right[2]*x+right[0]*z;
        };
        dust.thread(path,t,.54,r,hue,1-smooth((t-1)/.46));
    }
    if(!still){
        stream(p,bells[a],-1,age/.8,8,lamps&gold?amber:sea);
        stream(p,bells[b],1,age/.8,8,lamps&blue?sea:peach);
        for(const k of [0,2,4]){
            const j=others[k];
            stream(bells[k===4?b:a],bells[j],k===0?-1:1,(age-.7)/.63,6,tint[j]);
        }
    }
    const sparkle=[0,0,0];
    for(let j=0;j<bells.length;j++){
        const side=j%2?-1:1;
        const arrival=j===selected?0:j===a||j===b?.71:1.23;
        const u=age-arrival;
        const glow=u<0?0:(still?1:.82+.85*Math.exp(-u*2))*fade;
        W.jl[2*j].glow=W.jl[2*j+1].glow=glow;
        if(u<0)continue;
        const color=j===a&&(lamps&gold)?amber:j===b&&(lamps&blue)?sea:tint[j];
        const radius=W.jl[2*j].j[3];
        const energy=(still?.55:.33+.62*Math.exp(-u*2))*fade;
        dust.star(bells[j],18*radius,color,energy);
        for(let i=0;i<10;i++){
            const theta=i*2.4+.75*age*side;
            const v=(i/10+age*.24)%1;
            const r=radius*(14+sin(PI*v)*6);
            sparkle[0]=bells[j][0]+r*cos(theta);
            sparkle[1]=bells[j][1]+radius*(v*48-25);
            sparkle[2]=bells[j][2]+r*sin(theta);
            dust.dot(sparkle,1.5,color,fade*sin(v*PI));
        }
        if(!still)stream(bells[j],mark,side,(age-1.22-.035*j)/.91,6,color);
    }
    if(age<=delay)return;
    const flight=age-delay;
    dust.star(mark,12,amber,fade*(.43+.46*Math.exp(-flight*2)));
    // Only the two companions earned on this crossing light the wing
    // tips. A direct visit still reveals the whole petrel.
    for(const side of [-1,1]){
        if(!(lamps&(side<0?gold:blue)))continue;
        const path=(u,q)=>{
            wingLight(side,u,q);
            const x=q[0]*distance,y=q[1]*distance;
            for(let i=0;i<3;i++)q[i]=mark[i]+bird.dx[i]*x+bird.dy[i]*y;
        };
        const radius=distance*V.len(bird.dx)*.23;
        dust.thread(path,flight,.38,radius,side<0?amber:sea,.76*fade);
    }
}

export function moonlightEffects(){
    const dust=moonTrails();
    let greeted=null,rode=null,touched=null,departed=-Infinity;
    return {
        reset(now){
            if(greeted!==null||rode!==null)departed=now;
            greeted=rode=touched=null;
        },
        greet(now){greeted=now;},
        ride(now){rode=now;},
        light(now,index,lamps){touched={now,index,lamps};},
        frame(W,cam,{focus,route,now,lamps,riding,bird,still,lights,travel=1}){
            dust.reset();
            if(focus==='frog'&&greeted!==null)lantern(dust,W.frog.m,now-greeted,still,lights);
            else if(focus==='whale'&&(rode!==null||lamps)){
                whale(dust,W.whaleNow,rode===null?now:now-rode,rode===null?lamps:lamps|blue,riding,still,lights);
            }else if(focus==='jelly'){
                if(touched&&bird?.finale){
                    rise(dust,W,still?delay+1:now-touched.now,touched.index,touched.lamps,bird,cam,still);
                }else if(lamps){
                    const p=W.jl[0].m;
                    for(const side of [-1,1]){
                        if(!(lamps&(side<0?gold:blue)))continue;
                        const path=(u,q)=>local(p,q,side*(15+3*sin(u*1.3)),4+6*cos(1.8*u+side),7);
                        dust.thread(path,still?0:now,.57,9,side<0?amber:sea);
                    }
                }
            }else if(!focus&&lamps){
                const power=route?Number(moonStops.includes(route.key)):1-smooth((now-departed-12)/4);
                if(!power)return null;
                escort(dust,W.me.m,now,lamps,still,travel,power);
            }else return null;
            return dust;
        }
    };
}
