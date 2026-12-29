/** Tap water to call a school. Each fish commits to a ballistic arc at
 * takeoff. A second tap leads the next leapers without dragging one across
 * the sky. Coordinates are in the moving water frame, as for ripples. */
import { M, Builder } from './geom.js';
import { moonTrails } from './moon-trails.js?v=tides1';

const {sin,cos,PI}=Math;
const delays=[0,.17,.39,.56,.89,1.16];
const aqua=[.13,.99,1],amber=[1,.53,.17],rose=[1,.39,.67];
const tones=[aqua,amber,amber,aqua,rose,amber];
const clamp=x=>Math.max(0,Math.min(1,x));

export function flight(target,i,turn){
    const {x,z,r,dx,dz}=target;
    const side=(i%2===0?-1:1)*(turn%2===0?1:-1);
    const spread=[-.43,.2,-.89,.76,.59,-.08][i];
    const width=[2.33,2.25,1.64,2.08,1.78,2.64][i];
    const height=[.81,.58,.51,.81,.74,1.14][i]*r;
    const duration=Math.max(.91,Math.min(2.12,2*Math.sqrt(height/4.905)));
    const depth=[-.71,.95,.62,-.69,.32,.83][i];
    const scale=r*[.73,.6,.47,.52,.61,.98][i];
    const offset=spread-side*width*.5;
    return {
        x:x+r*(dz*offset+dx*depth*.5),z:z+r*(-dx*offset+dz*depth*.5),
        vx:r*(dz*width*side-dx*depth),vz:r*(-dx*width*side-dz*depth),
        scale,height,duration,side,i
    };
}

export function sampleFlight(f,age,flow,level,p){
    const u=age/f.duration;
    const x=f.x+u*f.vx-flow[0],z=f.z+u*f.vz-flow[1];
    const y=level(x,z)+4*u*(1-u)*f.height;
    p[0]=x;p[1]=y;p[2]=z;
    return p;
}

export function pool(){
    let destination,cycle=0;
    const group=delays.map(()=>({start:0,launch:Infinity,jump:null}));
    function summon(contact,cam){
        const [x,z,,r]=contact.wave;
        const d=Math.hypot(cam.dir[0],cam.dir[2]);
        if(d<.01)return;
        // Gradually reduce the apparent span in the distant third-person
        // view so the little fish cannot outgrow an escort ship.
        const reach=r>8?8+Math.sqrt(r-8)*2.35:r;
        destination={x,z,r:Math.min(r,reach),dx:-cam.dir[0]/d,dz:-cam.dir[2]/d};
        cycle++;
        group.forEach((fish,i)=>{
            const ready=fish.jump?fish.start+fish.jump.duration+.3:contact.time;
            // Keep pending takeoffs, so a flurry of taps cannot indefinitely
            // postpone the last fish. A spent one can dive and return.
            fish.launch=Math.min(fish.launch,Math.max(ready,contact.time+.09+delays[i]));
        });
    }
    function update(t){
        let active=false;
        group.forEach((fish,i)=>{
            if(t>=fish.launch){
                fish.start=fish.launch;
                fish.jump=flight(destination,i,cycle);
                fish.launch=Infinity;
            }
            if(fish.jump&&t>fish.start+fish.jump.duration+.28)fish.jump=null;
            if(fish.jump||fish.launch!==Infinity)active=true;
        });
        return active;
    }
    return {summon,group,update};
}

function minnow(){
    const b=new Builder(),rim=[1.35,1.33,.88],iris=[.02,.025,.12];
    // Head toward +Z. The last half of the spine and both lobes of
    // the ribbon tail flex together in the vertex shader.
    b.col([-1,0,0]).grid((u,v)=>{
        const r=Math.sqrt(Math.max(.0006,1-(2*v-1)**2))*(.47+.9*v);
        return [.127*r*cos(2*PI*u),.158*r*sin(2*PI*u),v*.86-.397];
    },14,15);
    for(const side of [-1,1]){
        b.col(rim).ball(.099*side,.028,.298,.036,.038,.039,7);
        b.col(iris).ball(.118*side,.032,.309,.022,.024,.026,7);
        b.col(rim).ball(.132*side,.045,.31,.008,.008,.009,5);
        b.col([-2,0,0]).grid((u,v)=>{
            const spread=.018+sin(v*PI)*.134;
            return [.04*sin(v*PI)*side,(.26*v**1.46+u*spread)*side,-.33-.46*v+.12*u*sin(v*PI)];
        },5,9);
        b.col([-2,0,0]).grid((u,v)=>{
            const fan=.065+.351*v-.036*sin(2*PI*v);
            return [side*fan,-.056+v*.18+.06*sin(u*PI)*sin(v*PI),.158-.428*v+.2*u*sin(v*PI)];
        },5,8);
    }
    b.col([-2,0,0]).grid((u,v)=>[0,.076+u*.17*sin(v*PI),.19-.466*v-.09*u],2,9);
    return b;
}
const vertex=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 norm;
layout(location=2) in vec2 uv;
layout(location=3) in vec3 ink;
uniform mat4 pose[6],vp;
uniform vec4 tone[6];
out vec3 N,C,P;
out vec2 T;
flat out vec3 hue;
void main(){
    int id=gl_InstanceID;
    mat4 m=pose[id];
    vec4 q=tone[id];
    vec3 p=pos;
    float bend=smoothstep(.02,.86,-p.z);
    p.x+=bend*.283*sin(q.w+p.z*4.3);
    p.y+=bend*.084*cos(q.w*.72+p.z*6.);
    p.y+=clamp(abs(p.x)-.13,0.,.27)*sin(q.w*.71)*.73;
    P=(m*vec4(p,1.)).xyz;
    N=mat3(m)*norm;
    C=ink;hue=q.rgb;T=uv;
    gl_Position=vp*vec4(P,1.);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 N,C,P;
in vec2 T;
flat in vec3 hue;
uniform vec3 eye;
uniform bool mirror;
layout(location=0) out vec4 colour;
layout(location=1) out vec4 edge;
void main(){
    if(mirror&&P.y<0.)discard;
    vec3 n=normalize(N),v=normalize(eye-P);
    float rim=pow(1.-min(1.,abs(dot(n,v))),2.);
    vec3 c=C;
    if(C.r< -1.5){
        float silk=.48+.24*cos(T.x*18.);
        c=mix(hue*.6,vec3(1.,.96,.82),silk*.57);
        c+=hue*smoothstep(.69,.98,T.y)*.69;
    }else if(C.r<0.){
        float light=smoothstep(-.96,.32,n.y);
        c=mix(vec3(1.,.91,.79),hue,light);
        c=mix(c,hue*.38,smoothstep(.5,.93,n.y));
        float line=abs(n.y-.15*sin(T.y*8.));
        c+=vec3(.81,.78,.52)*(1.-smoothstep(.06,.216,line));
        c+=hue*.42*smoothstep(.72,1.,cos(T.y*32.-abs(n.y)*1.44));
    }
    c+=hue*rim*.56;
    colour=vec4(c,mirror?1.:.34+.29*rim);
    edge=vec4(.5,.5,.86,0.);
}`;

function material(R){
    const gl=R.g,p=gl.createProgram();
    for(const [kind,text] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const s=gl.createShader(kind);
        gl.shaderSource(s,text);gl.compileShader(s);
        gl.attachShader(p,s);gl.deleteShader(s);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
        console.warn('Ribbon fish',gl.getProgramInfoLog(p));
        gl.deleteProgram(p);return null;
    }
    const location=name=>gl.getUniformLocation(p,name);
    const vp=location('vp'),eye=location('eye'),mirror=location('mirror');
    const pose=location('pose[0]'),tone=location('tone[0]');
    const mesh=R.mesh(minnow());
    return (matrix,cam,reflected,count,transforms,colors)=>{
        gl.useProgram(p);
        gl.uniformMatrix4fv(vp,false,matrix);
        gl.uniform3fv(eye,reflected?[cam.eye[0],-cam.eye[1],cam.eye[2]]:cam.eye);
        gl.uniform1i(mirror,reflected?1:0);
        gl.uniformMatrix4fv(pose,false,transforms);
        gl.uniform4fv(tone,colors);
        gl.bindVertexArray(mesh.vao);
        if(mesh.type)gl.drawElementsInstanced(gl.TRIANGLES,mesh.n,mesh.type,0,count);
        else gl.drawArraysInstanced(gl.TRIANGLES,0,mesh.n,count);
    };
}

export function ribbonFish(){
    const school=pool(),ink=moonTrails(),point=[0,0,0];
    const transforms=new Float32Array(16*delays.length),colors=new Float32Array(4*delays.length);
    let count=0,renderer,paint,busy=false;
    function breach(f,age,t,flow,level){
        const p=sampleFlight(f,age,flow,level,point);
        const yaw=Math.atan2(f.vx,f.vz),speed=Math.hypot(f.vx,f.vz);
        const tilt=-Math.atan2(4*f.height*(1-2*age/f.duration),speed);
        const bank=f.side*.64*sin(PI*age/f.duration);
        const rot=M.mul(M.ry(yaw),M.mul(M.rx(tilt),M.rz(bank)));
        const r=f.scale;
        transforms.set(M.mul(M.t(...p),M.mul(rot,M.s(r,r,r))),count*16);
        colors.set(tones[f.i],count*4);
        colors[count*4+3]=9.5*t+f.i*2.23;
        count++;
    }
    function spray(f,age,flow,level,landing){
        const u=(landing?age-f.duration:age)/.42;
        if(u<0||u>=1)return;
        const pos=sampleFlight(f,landing?f.duration:0,flow,level,point);
        const [x,y,z]=pos;
        const r=(.08+u*.63)*f.scale;
        for(let i=0;i<11;i++){
            const a=i*2*PI/11+f.i;
            point[0]=x+r*cos(a);point[2]=z+r*sin(a);
            point[1]=y+.09+f.scale*.9*u*(1-u)*(1.11+.75*cos(34*i));
            ink.dot(point,f.scale*.094,aqua,(1-u)*1.52);
        }
    }
    const batch={
        bodies(matrix,cam,mirror=false){
            if(count)paint?.(matrix,cam,mirror,count,transforms,colors);
        },draw:ink.draw
    };
    return {
        summon(contact,cam){
            school.summon(contact,cam);
            busy=true;
        },
        clear(){
            if(!busy)return;
            busy=false;
            for(const f of school.group){f.launch=Infinity;f.jump=null;}
        },
        frame(R,t,flow,level){
            if(!busy)return null;
            if(!school.update(t)){busy=false;return null;}
            if(renderer!==R){paint=material(R);renderer=R;}
            count=0;ink.reset();
            for(const fish of school.group){
                const f=fish.jump;
                if(!f)continue;
                const age=t-fish.start;
                if(age<f.duration+.18)breach(f,age,t,flow,level);
                spray(f,age,flow,level,false);
                spray(f,age,flow,level,true);
                const start=age-.116;
                if(start<=0)continue;
                const fade=clamp(start*6)*clamp(1-(age-f.duration)*3.62);
                ink.thread((s,p)=>sampleFlight(f,Math.max(0,s),flow,level,p),
                    start,.48,.224*f.scale,tones[f.i],fade*1.28);
            }
            return batch;
        }
    };
}
