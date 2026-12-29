// The storm petrel from the sail, drawn in light. Coordinates are on a
// tangent plane to the celestial sphere, not attached to the viewport.
import { V } from './geom.js';

// Pick an open patch of sky once. The path stays in the world when the
// helmsman turns. On wide screens start beside the mainmast.
export function meteorPath(cam,aspect,reverse=false){
    const right=V.norm(V.cross(cam.dir,cam.up)),up=V.norm(V.cross(right,cam.dir));
    const h=Math.tan(cam.fov*.5),w=h*aspect*(reverse?-1:1);
    const ray=(x,y)=>V.add(cam.dir,V.add(V.mul(right,x*w),V.mul(up,y*h)));
    const wide=aspect>1.1;
    const start=ray(wide?.08:-.88,.79),end=ray(.86,wide?.25:.5);
    // Along a great circle, the normal distance is zero for the entire
    // train. Project onto a tangent plane to recover progress along it.
    const line=V.sub(end,start),axis=V.norm(line);
    const normal=V.norm(V.cross(axis,start));
    const distance=V.dot(start,V.cross(normal,axis));
    return {uTrack:[...normal,V.dot(start,axis)/distance],uPath:[...axis,V.len(line)/distance]};
}

export function skyBird(ray,fov,aspect,time){
    const right=V.norm(V.cross(ray,Math.abs(ray[1])>.9999?[0,0,1]:[0,1,0]));
    const up=V.norm(V.cross(right,ray));
    const span=Math.min(.31,Math.tan(fov*.5)*Math.min(.43,aspect*.59));
    return {ray,time,dx:V.mul(right,span),dy:V.mul(up,span)};
}

// A light earned at sea follows the same outline and timing as the
// expanding constellation, up to its wingtip. No second silhouette.
const spreadAt=.08,beat=.135;
const wings=[-1,1].map(side=>
    [[0,0],[.18,.13],[.40,.16],[.73,.38],[1,.43],
        [.72,.17],[.44,.02],[.25,.008],[.08,-.105],[0,0]]
        .map(([x,y])=>[x*side,y+x*side*.07]));
export function wingLight(side,age,out){
    const wing=wings[side<0?0:1],phase=Math.max(0,(age-spreadAt)/beat);
    const i=Math.min(3,Math.floor(phase)),u=Math.min(1,phase-i);
    for(let j=0;j<2;j++)out[j]=wing[i][j]*(1-u)+wing[i+1][j]*u;
}

// Each instance is a segment or a star. Both wings unfold from the same
// heartbeat. Allocate once, with no texture updates or per-frame buffers.
export function starField(gl){
    const items=[];
    const star=(p,t,r)=>items.push(...p,...p,t,r);
    function trace(points,t,dt,sizes){
        for(let i=1;i<points.length;i++){
            items.push(...points[i-1],...points[i],t,-dt);
            t+=dt;
            if(sizes[i-1])star(points[i],t,sizes[i-1]);
        }
    }
    const heart=[0,0];
    star(heart,0,1.6);
    for(const wing of wings){
        trace(wing,spreadAt,beat,[.69,1.18,.77,1.41,.72,.88,.46,.69,0]);
        trace([wing[2],wing[5]],1.24,.2,[]);
    }
    trace([heart,[.025,.21],[.135,.29],[.225,.27]],.3,.14,[.68,1.1,.5]);
    trace([heart,[-.035,-.18],[-.19,-.38],[-.33,-.47]],.56,.18,[1,.64,1.14]);
    trace([[-.035,-.18],[.075,-.37],[.22,-.52]],.74,.19,[.56,1.1]);
    const vao=gl.createVertexArray();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,gl.createBuffer());
    gl.bufferData(gl.ARRAY_BUFFER,new Float32Array(items),gl.STATIC_DRAW);
    for(let i=0;i<3;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,2,gl.FLOAT,false,24,8*i);
        gl.vertexAttribDivisor(i,1);
    }
    gl.bindVertexArray(null);
    return {vao,count:items.length/6};
}

export const STAR_VS=`#version 300 es
layout(location=0) in vec2 startAt;
layout(location=1) in vec2 endAt;
layout(location=2) in vec2 style;
uniform mat4 uVP;
uniform vec3 uEye, uRay, uDx, uDy;
uniform float uAge;
out vec2 uv;
flat out vec2 ink;
void main(){
  uv=vec2(gl_VertexID&1,gl_VertexID>>1)*2.-1.;
  float age=uAge-style.x;
  float fade=1.-smoothstep(5.0,7.0,uAge);
  vec2 p;
  if(style.y>0.){
    float k=smoothstep(-.07,.13,age);
    float flare=exp(-max(age,0.)*5.)*.65;
    p=startAt+uv*style.y*(.095+flare*.048);
    ink=vec2(1.,k*fade*(.93+.13*sin(4.*age+style.x)+flare));
  }else{
    vec2 axis=endAt-startAt;
    float travel=clamp(age/-style.y,0.,1.);
    p=mix(startAt,endAt,travel*(uv.x*.5+.5))+normalize(vec2(-axis.y,axis.x))*uv.y*.014;
    ink=vec2(0.,fade*(.34+.42*exp(-max(0.,age)*2.7)));
  }
  gl_Position=uVP*vec4(uEye+(uRay+uDx*p.x+uDy*p.y)*2000.,1.);
}`;

export const STAR_FS=`#version 300 es
precision highp float;
in vec2 uv;
flat in vec2 ink;
out vec4 colour;
void main(){
  if(ink.x>.5){
    float r=length(uv);
    vec2 d=abs(uv);
    float crossRay=exp(-min(d.x,d.y)*39.)*(1.-smoothstep(.08,.93,r));
    float core=1.-smoothstep(.045,.162,r);
    float a=(core+crossRay*.9+.46*exp(-r*3.9))*ink.y;
    colour=vec4(mix(vec3(.36,.74,1.),vec3(1.,.9,.60),min(1.,core+crossRay)),a);
  }else{
    float line=1.-smoothstep(.08,.64,abs(uv.y));
    colour=vec4(.58,.82,1.,ink.y*line);
  }
}`;
