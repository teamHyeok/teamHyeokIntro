/**
 * render.js — draws the voyage like a frame from an animated film (WebGL2, no library).
 *
 * 1. at load, paint a ring of towering clouds into a texture (normals, not colours)
 * 2. every frame: sky → sea → cel-shaded things (colour + ink ids) → glowing things
 * 3. ink lines, soft film glow, colour grade
 */
import { sampleSurface, swellBands, orbitalScale } from './surface.js?v=swell1';
import { WAKE_SIZE } from './wake.js?v=20270228';
import { STRIDE, M, V } from './geom.js';

import { radiance, illumination, secondary, shafts, develop } from './atmosphere.js?v=swell1';
import { starField, STAR_VS, STAR_FS } from './stars.js?v=tides1';

/* ---------- shared GLSL ---------- */
const COMMON = `
uniform vec3 uTop, uMid, uLow, uHorF, uHorB, uMoonCol, uL; uniform float uT, uNight; uniform vec4 uMarine; uniform sampler2D uCloud, uNoise, uStorm; uniform float uStormMix;
float h21(vec2 p){ p=fract(p*vec2(123.34,456.21)); p+=dot(p,p+45.32); return fract(p.x*p.y); }
float toward(vec3 d){ return dot(normalize(d.xz+1e-5),normalize(uL.xz))*.5+.5; }
vec3 horizon(vec3 d){ return mix(uHorB,uHorF,smoothstep(.35,1.,toward(d))); }
vec3 skyGrad(vec3 d){
  float h=max(d.y,0.); vec3 c=mix(horizon(d),uLow,smoothstep(0.,.17,h));
  c=mix(c,uMid,smoothstep(.09,.4,h)); return mix(c,uTop,smoothstep(.3,.85,h));
}
// A folded band around the world. The reflected ray sees the same folds,
// but the reflected ribbons are softer than those directly overhead.
vec3 foldedLight(float az,float el,float lod){
  float phase=uT*.088;
  float lon=az+.13*sin(az*3.+phase)+.045*sin(8.*az-.7*phase);
  float h=.34+.086*sin(lon*3.+phase)+.065*cos(6.*lon-phase*.65)
          +.028*sin(lon*12.+phase*.8);
  float x=lon+.16*el+.034*sin(lon*10.+el*.7-phase*.55);
  vec4 silk=textureLod(uNoise,vec2(x*1.27324-phase*.026,el*.085+phase*.021),1.+lod);
  float curtain=el-h-.019*(silk.r-.5);
  float beam=.42+.47*silk.a+.34*silk.b;
  float fold=smoothstep(-.02,.022,curtain)*exp(-max(0.,curtain)*8.5);
  float edge=exp(-abs(curtain)*46.);
  float second=exp(-abs(curtain+.07+.058*sin(6.*lon+phase))*32.);
  float strength=beam*(.68+.32*sin(az*4.-phase*1.45));
  vec3 colour=mix(vec3(.1,.88,.74),vec3(.53,.18,.93),smoothstep(.01,.23,curtain));
  vec3 light=colour*(.55*fold+.19*edge)+vec3(.19,.37,.68)*second*.27;
  return light*strength*(1.-smoothstep(.84,1.16,el))*(1.-.27*lod);
}
// Map the break in the storm onto a sector of the dome. The sea samples the
// same sector in reflection space. Fade at both azimuth seams and at zenith.
vec3 cloudbreak(vec3 d, vec3 base, float lod) {
  vec2 ray=normalize(d.xz+vec2(.00001)), sun=normalize(uL.xz);
  float az=atan(ray.y*sun.x-ray.x*sun.y,dot(sun,ray));
  float el=asin(clamp(d.y,0.,1.));
  vec2 p=vec2(.5+az*.542+.018*sin(uT*.057),1.-el*1.38);
  float w=(1.-smoothstep(.32,.5,abs(p.x-.5)))*smoothstep(.0,.22,p.y)*smoothstep(.0,.05,el);
  vec3 painted=texture(uStorm,clamp(p,.001,.999),lod).rgb;
  float luma=dot(painted,vec3(.25,.59,.16));
  vec3 blue=vec3(.024,.066,.21)+vec3(.43,.84,1.16)*luma*luma;
  vec3 day=mix(vec3(.12,.42,.86),vec3(1.,.99,.91),smoothstep(.09,.75,luma));
  vec3 tint=mix(day,painted,smoothstep(.05,.86,uNight));
  tint=mix(tint,blue,smoothstep(1.,1.2,uNight));
  vec3 c=mix(base,tint,w*uStormMix*(.94-.19*lod));
  float passage=uMarine.x*smoothstep(.48,.96,uNight);
  if((uNight>1.01||passage>0.)&&el>.075&&el<1.16){
    // Lower the folds towards the horizon as the ship enters a luminous
    // current. The reflected ray follows this exact same deformation.
    float visibility=smoothstep(1.01,1.19,uNight);
    visibility=mix(visibility,1.7,passage)*smoothstep(.075,.18,el);
    vec3 silk=foldedLight(az,el*(1.+.48*passage),lod);
    c+=silk*visibility*(1.-c*.8);
  }
  return c;
}
vec4 cloudAt(vec3 d, float bias){ // rgb lit cloud, a cover
  float az=atan(d.x,-d.z)/6.28318+uT*.00035, el=asin(clamp(d.y,-1.,1.))/1.0472;
  if(el<0.||el>.995) return vec4(0.);
  vec4 s=textureGrad(uCloud,vec2(az,el),dFdx(vec2(d.x,el))*.16*exp2(bias),dFdy(vec2(d.x,el))*.16*exp2(bias)); if(s.a<.01) return vec4(0.);
  vec2 q=s.xy/s.a*2.-1.; vec3 n=vec3(q,sqrt(max(0.,1.-dot(q,q))));
  vec3 r=normalize(vec3(-d.z,0.,d.x)), t=normalize(vec3(d.x,0.,d.z)); vec3 L=vec3(dot(uL,r),uL.y*1.3+.12,-dot(uL,t)); L=normalize(L);
  float l=dot(n,L), back=1.-toward(d); vec3 hz=horizon(d);
  vec3 dark=mix(uMid,uLow,.35)*.92, mid=mix(uLow,hz,.42), lit=mix(hz,vec3(1.,.95,.92),.45), top=mix(uMoonCol,vec3(1.),.4);
  // Keep detail on the side opposite the moon. Only the thin rim
  // of a cloud catches the full light at night.
  float night=smoothstep(1.,1.2,uNight);
  dark=mix(dark,uMid*.82,night);
  mid=mix(mid,mix(uMid,uLow,.6),night);
  lit=mix(lit,mix(uLow,uMoonCol,.19),night);
  top=mix(top,mix(uLow,vec3(.55,.88,1.),.58),night);
  vec3 c=mix(dark,mid,smoothstep(-.32,-.2,l)); c=mix(c,lit,smoothstep(.2,.3,l)); c=mix(c,top,smoothstep(.62,.7,l));
  c+=night*vec3(.13,.16,.21)*smoothstep(.78,.98,length(q))*smoothstep(.18,.8,l);
  c=mix(c,hz,(1.-smoothstep(.0,.2,el))*.8);
  return vec4(c,s.a*smoothstep(0.,.02,el));
}`;
const FOG = `
uniform float uFogK; uniform vec3 uEye, uGiant;
vec3 haze(vec3 c, vec3 p, float keep){ vec3 d=p-uEye; float k=(1.-exp(-length(d)*uFogK))*.9; k*=mix(1.,.72,smoothstep(0.,160.,p.y)); return mix(c,mix(horizon(d),skyGrad(normalize(d)),.35),clamp(k*(1.-keep),0.,1.)); }`;

const VS = `#version 300 es
layout(location=0) in vec3 aP; layout(location=1) in vec3 aN; layout(location=2) in vec2 aU; layout(location=3) in vec3 aC; layout(location=4) in float aE;
uniform mat4 uVP, uM; uniform vec4 uSway, uWave; uniform float uT, uCloth, uWind;
out vec3 vP; out vec3 vN; out vec2 vU; out vec3 vC; flat out float vE;
void main(){
  vec3 p=aP;
  if(uSway.x!=0.){ float k=clamp(p.y/uSway.w,0.,1.4); k*=k; p.x+=uSway.x*k*sin(uT*uSway.z+p.y*uSway.y+p.z*.03); p.z+=uSway.x*.6*k*sin(uT*uSway.z*.8+p.y*uSway.y*1.3+p.x*.03+2.); }
  if(uWave.x!=0.){ float k=uWave.w>.5?aU.y:aU.x; p.z+=uWave.x*k*sin((aU.x+aU.y*.4)*uWave.y-uT*uWave.z); p.y+=uWave.x*.2*k*sin(uT*uWave.z*.7+aU.x*4.); }
  if(uCloth>2.5){
    float k=aU.x, phase=8.5*k-uWind*4.+p.y*.24;
    p.z+=k*(1.75*sin(phase)+.42*sin(2.*phase));
    p.y+=k*(.72*sin(phase+.86)+.26*sin(phase*1.81));
    p.x-=k*(.5+.4*cos(phase));
  }else if(uCloth>1.5){
    float gust=sin(3.14159*aU.y)*(.35+.65*sin(3.14159*aU.x));
    p.z+=gust*(.31*sin(6.*aU.y+uWind*2.6)+.086*sin(23.*aU.x-uWind*3.7));
    p.y+=.16*sin(10.*aU.x+uWind*2.9)*aU.y*sin(3.14159*aU.x);
  }
  vec4 w=uM*vec4(p,1.); vP=w.xyz; vN=mat3(uM)*aN; vU=aU; vC=aC; vE=aE; gl_Position=uVP*w;
}`;
const FS = `#version 300 es
precision highp float;
in vec3 vP; in vec3 vN; in vec2 vU; in vec3 vC; flat in float vE;
layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
${COMMON}${FOG}${illumination}
uniform sampler2D uStreet; uniform float uWalk;
uniform sampler2D uTex; uniform float uHasTex, uPick, uGlow, uFlash, uKeep, uAlpha, uCloth; uniform vec3 uShade, uSun, uInk; uniform vec4 uPL[5]; uniform vec3 uPC[5];
vec2 octW(vec2 v){ return (1.-abs(v.yx))*vec2(v.x>=0.?1.:-1.,v.y>=0.?1.:-1.); }
void main(){
  if(uHasTex>1.5){
    // The matched camera behind the door has already shaded this pixel.
    o0=texelFetch(uTex,ivec2(gl_FragCoord.xy),0);
    o1=vec4(.5,.5,vE/255.,uPick/255.);
    return;
  }
  if(uAlpha<0.){
    vec2 q=vU*2.-1.;
    float a=max(0.,1.-length(q));
    o0=vec4(vC,-uAlpha*a*a); o1=vec4(0.);
    return;
  }
  vec3 c=vC; float g=clamp(max(c.r,max(c.g,c.b))-1.,0.,1.); c/=1.+g;
  if(uHasTex>.5){ vec4 t=texture(uTex,vU); if(t.a<.5) discard; c*=t.rgb; }
  vec3 V=normalize(uEye-vP), N=normalize(vN); if(dot(N,V)<0.) N=-N;
  float d=dot(N,uL), f=fwidth(d)+.015;
  float lit=smoothstep(-f,f,d-.06), deep=1.-smoothstep(-f,f,d+.52);
  if(uWalk>.5){
    // Softer modelling at arm's length. The quay light map carries contact
    // shadows and the spill of each shop, independently of the five live lights.
    vec2 uv=uWalk>1.5?vP.xz/12.+.5:(vP.xz+vec2(40.,50.))/80.;
    vec3 spill=texture(uStreet,clamp(uv,.001,.999)).rgb;
    float grain=texture(uNoise,(vP.xz+vP.y*vec2(.53,1.))*.41).b;
    float floorMask=1.-smoothstep(1.51,1.68,vP.y);
    c*=1.+.105*(grain-.5);
    c*=mix(vec3(1.),spill*2.,floorMask*smoothstep(1.,1.45,vP.y));
    lit=.16+.84*smoothstep(-.45,.95,d);
    deep*=.32;
  }
  vec3 base=c; vec3 s=base*uShade, h=base*uSun; vec3 col=mix(s,h,lit); col=mix(col,mix(base*uShade*.45,uInk,.35),deep*.85);
  if(uCloth>.5){ float a=abs(dot(N,uL)); col=mix(base*uShade*1.35,base*mix(uSun,uMoonCol,.5),.42+.4*smoothstep(.62,.66,a)); lit=1.; } // cloth lets the moon through
  if(uCloth>1.5){
    vec3 facet=normalize(cross(dFdx(vP),dFdy(vP)));
    float sheen=abs(dot(facet,normalize(vec3(.48,.53,.68))));
    float band=smoothstep(.52,.59,sheen)+.46*smoothstep(.8,.86,sheen);
    col=base*(vec3(.79,.76,.91)+vec3(.22,.21,.12)*band);
    col+=vec3(.045,.048,.1)*band+vec3(.12,.068,.02)*smoothstep(.87,.99,sheen);
    if(uCloth>2.5) col+=vec3(.21,.036,.014)*band;
  }
  if(uOutdoors>.5){
    vec3 env=probe(reflect(-V,N));
    vec3 fill=sqrt(env)*(.068+.14*pow(1.-abs(dot(N,V)),3.));
    col+=fill*(.34+base*.56);
    float shade=penumbra(vP+N*.046);
    col*=1.-shade*mix(vec3(.17,.14,.09),vec3(.38,.33,.21),lit);
  }
  // a hard slice of moonlight along the edge that faces the moon
  float rim=pow(1.-max(dot(N,V),0.),2.2)*smoothstep(-.35,.5,dot(-V,uL)); col+=uMoonCol*smoothstep(.34,.4,rim)*.42*(.35+base);
  for(int i=0;i<5;i++){ if(uPL[i].w<=0.) continue; vec3 q=uPL[i].xyz-vP; float a=max(0.,1.-length(q)/uPL[i].w), k=a*a*(max(dot(normalize(q),N),0.)*.8+.2); k=uWalk>.5?k:smoothstep(.02,.05,k)*.3+smoothstep(.16,.2,k)*.4+smoothstep(.42,.47,k)*.4; col+=base*uPC[i]*k; }
  if(uWalk>.5 && abs(vP.y-1.5)<.012 && N.y>.98){
    vec2 ripple=texture(uNoise,vP.xz*.21).ba-.5;
    vec2 uv=uWalk>1.5?(vP.xz-V.xz+ripple*.24)/12.+.5:(vP.xz+vec2(40.,50.)-V.xz*1.45+ripple*.62)/80.;
    vec3 glow=texture(uStreet,uv).rgb;
    float damp=smoothstep(.21,.92,texture(uNoise,vP.xz*.036).r+.26*ripple.x);
    col+=damp*pow(1.-V.y,2.)*(vec3(.23,.21,.37)+vec3(.91,.45,.12)*max(0.,glow.r-glow.b));
  }
  float e=max(g,uGlow); col=mix(col,c,e);
  col=mix(col,vec3(1.),uFlash*.6);
  col=haze(col,vP,max(uKeep,e*.75));
  // Mist across the armour where the giant rises from the water.
  vec3 rel=vP-uGiant;
  if(abs(rel.z)<180. && abs(rel.x)<240.){
    float mist=(1.-smoothstep(0.,60.,vP.y))*mix(.48,1.,texture(uNoise,rel.xy*.007+vec2(uT*.012,0.)).a);
    col=mix(col,mix(uHorF,uMoonCol,.35),mist*.9);
    float key=clamp(1.-abs(rel.y-146.)*.006,0.,1.);
    col+=vec3(.32,.097,.012)*key*max(0.,N.y*.68+.3)*(1.-smoothstep(35.,80.,abs(rel.x)));
  }
  o0=vec4(col,uAlpha<1.?uAlpha*(1.-vU.x)*(1.-vU.x)*smoothstep(0.,.35,vU.y)*smoothstep(1.,.65,vU.y):max(g,uGlow*.22)); vec3 n=N/(abs(N.x)+abs(N.y)+abs(N.z)); vec2 oc=n.z>=0.?n.xy:octW(n.xy); o1=vec4(oc*.5+.5,vE/255.,uPick/255.);
}`;

const TRI = `#version 300 es
out vec2 v; void main(){ vec2 p=vec2((gl_VertexID<<1)&2,gl_VertexID&2); v=p; gl_Position=vec4(p*2.-1.,.99999,1.); }`;
// The curtains are evaluated for both the direct ray and the reflected ray.
// Their lower edge is sharply folded, feathering into diffuse violet above.
const WEATHER = `
uniform vec4 uSkyEvent;
uniform vec2 uAxis;
uniform float uEventTime;
vec3 aurora(vec3 d){
  vec2 h=normalize(d.xz+vec2(.00001));
  float x=atan(dot(h,vec2(uAxis.y,uAxis.x)),dot(h,vec2(uAxis.x,-uAxis.y)));
  float t=uEventTime;
  vec3 light=vec3(0.);
  for(int i=0;i<2;i++){
    float side=float(i), a=x+d.y*(side-.6)*.22;
    float bend=sin(a*5.+t*.22+side*4.)+.43*sin(a*11.-t*.17+side);
    float edge=.21+side*.11+.094*bend+.06*cos(a*2.-t*.28);
    float y=d.y-edge;
    float ribbon=smoothstep(-.024,.02,y)*exp(-max(y,0.)*8.);
    // Whole noise periods around the dome keep the opposite bearing seamless.
    float curtain=texture(uNoise,vec2(a*(5./6.283185)+side+.06*bend,t*.014+side)).a;
    float thread=texture(uNoise,vec2(a*(19./6.283185)+.06*bend,t*.008+side)).b;
    float rays=.2+.8*smoothstep(.15,.8,curtain+.25*thread);
    vec3 teal=mix(vec3(.025,.93,.67),vec3(.02,.50,.98),side*.66);
    vec3 hue=mix(teal,vec3(.67,.14,.91),smoothstep(.04,.28,y));
    light+=hue*(ribbon+.38*exp(-abs(y)*24.))*rays*(1.-side*.34);
  }
  return light*smoothstep(.045,.12,d.y)*(1.-smoothstep(.71,.92,d.y));
}
`;
const SKY = `#version 300 es
precision highp float; in vec2 v; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
uniform mat4 uIVP; uniform vec3 uEye; uniform float uShoot, uMoonR;
uniform vec4 uTrack,uPath;
${COMMON}${WEATHER}
uniform sampler2D uStarMap;
uniform float uStarHeight;
// Two sheared lattices furnish luminous streaks without a loop over sparks.
float meteor(vec2 q, float t, float scale){
  q=mat2(.84,.54,-.54,.84)*q;
  q=q*scale-vec2(t*.77,0.);
  vec2 tile=floor(q), p=fract(q);
  float h=h21(tile);
  p.y-=.1+.8*h;
  float k=1.-p.x;
  float mask=smoothstep(.01,.075,k)*(1.-smoothstep(.22,.76,k));
  float core=1.-smoothstep(.00075,.004,abs(p.y));
  float head=length(vec2(k-.07,p.y));
  float glint=.9*exp(-head*68.)+.4*exp(-head*22.);
  return (core*mask+glint)*smoothstep(.1,.21,h)*(1.-smoothstep(.5,.92,h));
}
// Staggered trains on the celestial sphere. Both coordinates advance by
// whole periods around the horizon, so panning across north stays seamless.
vec3 starRain(float az,float el,float count,float t,float seed,float px){
  float k=count/6.2831853;
  vec2 p=vec2(az*k-t,(2.*el+az)*k)+seed;
  vec2 tile=mod(floor(p),count);
  float r=h21(tile+seed);
  float run=.88+.085*sin(seed+r*62.);
  vec2 offset=vec2(run,.16+.68*r)-fract(p);
  float fade=smoothstep(.1,.43,h21(tile+9.5));
  // Distances are in radians. Resolve the burning core at the current
  // drawing resolution, then feather the older dust along the tail.
  float width=max(.00088,px*.72);
  float dist=abs(offset.y)/k*.44721;
  float u=offset.x/(.51+.27*r);
  float tail=(1.-smoothstep(.0,1.,u))*smoothstep(-.04,.01,u);
  float core=1.-smoothstep(0.,width*(1.+.84*tail),dist);
  float haze=exp(-dist/(.0026+width*2.));
  float radius=length(vec2(offset.x/k,dist));
  float head=exp(-radius/(width*2.2))+exp(-radius*79.)*.34;
  vec3 hues=mix(vec3(.23,.62,1.),vec3(1.,.59,.28),smoothstep(.44,.93,r));
  return fade*(mix(hues,vec3(1.),.49*tail)*tail*(core+.35*haze)+vec3(1.,.94,.81)*head);
}
vec3 starlight(vec3 d){
  vec2 xz=vec2(uAxis.x,-uAxis.y);
  vec2 r=vec2(uAxis.y,uAxis.x);
  float front=dot(xz,d.xz);
  vec2 sky=vec2(atan(dot(r,d.xz),front),asin(clamp(d.y,-1.,1.)));
  float m=meteor(sky,uEventTime,1.65)+meteor(sky+.45,uEventTime*1.32,2.8)*.7;
  // Angular sprite on the celestial sphere, held steady during camera pans.
  vec2 uv=(sky-vec2(0.,uStarHeight))*vec2(2.44,-5.32)+.5;
  float veil=smoothstep(1.,6.,uEventTime);
  vec3 stars=texture(uStarMap,clamp(uv,.002,.998)).rgb*veil;
  return vec3(.67,.88,1.04)*m*smoothstep(.11,.28,d.y)+stars*1.48;
}
void main(){
  vec4 w=uIVP*vec4(v*2.-1.,1.,1.); vec3 d=normalize(w.xyz/w.w-uEye); vec3 c=cloudbreak(d,skyGrad(d),0.); float g=0.;
  // stars and a river of light
  float nt=uNight*smoothstep(.1,.45,d.y);
  vec3 mw=normalize(vec3(.55,.42,.3)); float band=dot(d,mw); vec2 mp=vec2(atan(d.z,d.x)*1.2,band*2.4); vec4 nz=texture(uNoise,mp*.5); vec4 nz2=texture(uNoise,mp*1.7+.3);
  float river=exp(-band*band*26.)*(.35+.9*nz.r*nz2.r*1.6); c+=nt*river*(vec3(.42,.36,.78)+.35*uLow)*.62;
  for(int k=0;k<2;k++){ float sc=k==0?58.:120.; vec3 a=abs(d); vec2 q=a.y>a.x&&a.y>a.z?d.xz/d.y:(a.x>a.z?d.yz/d.x+7.:d.xy/d.z+13.); q*=sc; vec2 id=floor(q), f=fract(q)-.5; float r=h21(id+float(k)*31.);
    if(r>(k==0?.9:.86)){ vec2 o=(vec2(h21(id+3.),h21(id+9.))-.5)*.6; f-=o; float tw=.65+.35*sin(uT*(1.+3.*h21(id))+r*90.), m=(k==0?.13:.12)*(.5+h21(id+17.)*.9), s=smoothstep(m,m*.4,length(f)); if(k==0&&h21(id+5.)>.72) s=max(s,smoothstep(.02,.0,abs(f.x*f.y)*6.)*smoothstep(.34,.0,length(f))); c+=nt*s*tw*mix(vec3(1.,.86,.8),vec3(.8,.9,1.),h21(id+21.))*(k==0?1.1:.65); g=max(g,nt*s*tw*.7); } }
  // The head burns away first, leaving a narrow trail behind the clouds.
  if(uShoot>0.){
    vec3 axis=uPath.xyz, normal=uTrack.xyz;
    float front=dot(d,cross(normal,axis)),side=dot(d,normal);
    float width=max(.00145,fwidth(side)*1.22);
    float along=(uTrack.w+1.28*uShoot*uPath.w)*front-dot(d,axis);
    float lag=along/max(.0001,front*uPath.w);
    if(front>0.&&abs(side)<.065&&lag>-.13&&lag<.55&&d.y>.03){
      float light=smoothstep(.0,.15,uShoot)*smoothstep(.03,.16,d.y)*smoothstep(.3,.95,uNight);
      float tail=(1.-smoothstep(.0,.52,lag))*smoothstep(-width,0.,along);
      float ribbon=1.-smoothstep(.0,width*(.45+.93*tail),abs(side));
      float vapor=exp(-abs(side)/(width*3.8));
      float train=tail*(ribbon+.24*vapor)*(1.-smoothstep(.55,.96,uShoot));
      float radius=length(vec2(side,along))/width;
      float spark=(exp(-radius*.24)*.58+exp(-radius*.92)*2.)*(1.-smoothstep(.52,.76,uShoot));
      vec3 tint=mix(vec3(1.,.61,.33),vec3(.34,.81,1.),smoothstep(1.,1.2,uNight));
      c+=light*(mix(tint,vec3(1.),tail*.72)*train+vec3(1.,.94,.8)*spark);
      g=max(g,light*(train+spark));
    }
  }
  if(uSkyEvent.x>0.){
    vec3 curtain=aurora(d)*uSkyEvent.x;
    c+=curtain;
    g=max(g,curtain.g*.65);
  }
  if(uSkyEvent.y>0.){
    vec3 shower=starlight(d)*uSkyEvent.y;
    c+=shower;
    g=max(g,shower.b);
  }
  float shower=uMarine.y*smoothstep(.46,.94,uNight);
  if(shower>0.){
    float az=atan(d.x,-d.z),el=asin(clamp(d.y,-1.,1.));
    float pixel=max(length(dFdx(d)),length(dFdy(d)));
    if(el>.047&&el<1.27){
      vec3 trains=starRain(az,el,12.,uMarine.w*.91,3.72,pixel);
      trains+=.68*starRain(az,el,22.,uMarine.w*1.38,8.05,pixel);
      trains*=shower*smoothstep(.047,.15,el)*(1.-smoothstep(1.08,1.27,el));
      c+=trains;
      g=max(g,trains.g*.8);
    }
  }
  // the moon: too big, on purpose
  float md=acos(clamp(dot(d,uL),-1.,1.)); vec3 r=normalize(cross(vec3(0,1,0),uL)), u=cross(uL,r); vec2 mq=vec2(dot(d,r),dot(d,u))/uMoonR;
  float disc=smoothstep(uMoonR+.0014,uMoonR-.0014,md); float cr=texture(uNoise,mq*.23+vec2(.31,.62)).r*.8+texture(uNoise,mq*.65).a*.20; float sea=smoothstep(.45,.49,cr)*.6+smoothstep(.55,.58,cr)*.4; vec3 mc=mix(uMoonCol*.974,mix(uMoonCol,uLow,.48),sea*.7);
  mc+=vec3(.0,.025,.054)*mq.y*clamp(uNight,0.,1.);
  float radial=length(mq), edge=smoothstep(.86,1.,radial); mc=mix(mc,uMoonCol*1.05,edge*.7);
  // Let the lunar markings dissolve into an ivory sun with a warm rim.
  vec3 sun=mix(vec3(1.,1.,.98),vec3(1.,.945,.79),smoothstep(.42,1.,radial));
  mc=mix(sun,mc,smoothstep(.04,.84,uNight));
  float halo=exp(-max(md-uMoonR,0.)*7.5); c+=uMoonCol*halo*.34*(1.-disc)+uMoonCol*smoothstep(.0028,0.,abs(md-uMoonR*1.49))*.105;
  float shaft=texture(uNoise,vec2(atan(mq.y,mq.x)*.795775,uT*.004)).a;
  c+=uMoonCol*(.115+.32*(shaft-.5))*halo*(1.-disc)*smoothstep(.03,.15,d.y);
  c=mix(c,mc,disc); g=max(g*(1.-disc),disc*.3);
  vec4 cl=cloudAt(d,0.);
  float reveal=max(uMarine.x,shower)*smoothstep(.48,.96,uNight);
  cl.a*=1.-.79*max(max(uSkyEvent.x,uSkyEvent.y),reveal)*smoothstep(.10,.32,d.y);
  c=mix(c,cl.rgb,cl.a); g*=1.-cl.a;
  // long thin veils low in the sky
  float az=atan(d.x,-d.z); vec4 st=texture(uNoise,vec2(az*.6+uT*.0012,d.y*7.)); float veil=smoothstep(.56,.68,st.r*.7+st.a*.36)*smoothstep(.02,.07,d.y)*smoothstep(.34,.12,d.y); c=mix(c,mix(horizon(d),uMoonCol,.3),veil*.34);
  if(uSkyEvent.w>0.){
    float beam=texture(uNoise,vec2(atan(mq.y,mq.x)*.63,uT*.0013)).a;
    c+=vec3(1.,.63,.32)*uSkyEvent.w*beam*exp(-md*3.6)*.60;
  }
  if(d.y<0.) c=horizon(d);
  o0=vec4(c,g); o1=vec4(.5,.5,0.,0.);
}`;

const WAVE = `
uniform vec2 uGo; uniform float uSea;
const int BANDS=${swellBands.length};
const vec4 swell[BANDS]=vec4[BANDS](${swellBands.map(w=>'vec4('+w.join(',')+')').join(',')});
const float orbit=${orbitalScale};
// Droplets invert the horizontal motion before querying a fixed position.
vec3 wave(vec2 p){
  float k=uSea*exp(-length(p-uGo-uEye.xz)*.0032);
  vec2 uv=p;
  for(int iter=0;iter<2;iter++){
    vec2 xz=vec2(0.);
    for(int i=0;i<BANDS;i++){
      vec4 w=swell[i];
      xz+=normalize(w.xy)*(w.z*cos(dot(uv,w.xy)+uT*w.w));
    }
    uv=p-k*orbit*xz;
  }
  float h=0.;
  for(int i=0;i<BANDS;i++){
    vec4 w=swell[i];
    h+=w.z*sin(dot(uv,w.xy)+uT*w.w);
  }
  return vec3(h*uSea,0.,0.);
}`;
const SEAV = `#version 300 es
layout(location=0) in vec2 aP; uniform mat4 uVP; uniform vec3 uEye; uniform float uT; uniform vec4 uVort; ${WAVE}
out vec3 vP; out vec3 vW;
uniform vec4 uShip[3];
uniform vec2 uBreaker;
void main(){
  vec2 p=aP+uEye.xz;
  float d=length(aP), k=uSea*exp(-d*.0032);
  float vr=clamp(1.-length(p-uVort.xy)/uVort.z,0.,1.);
  k*=1.-smoothstep(0.,.2,vr);
  // Orbital displacement sharpens ridges and opens up the troughs. Convert
  // parametric slopes to world slopes with the horizontal Jacobian.
  vec2 shift=vec2(0.), slope=vec2(0.);
  float y=0.;
  vec3 J=vec3(1.,0.,1.);
  for(int i=0;i<BANDS;i++){
    vec4 w=swell[i];
    float phase=dot(p+uGo,w.xy)+uT*w.w;
    float lift=k*w.z*sin(phase), run=k*w.z*cos(phase);
    vec2 dir=normalize(w.xy);
    y+=lift; shift+=orbit*run*dir;
    slope+=run*w.xy;
    J-=orbit*lift*dir.xxy*w.xyy;
  }
  p+=shift;
  vW=vec3(y,(slope*J.zx-slope.yx*J.y)/max(.25,J.x*J.z-J.y*J.y));
  vP=vec3(p.x,y-uVort.w*pow(vr,1.7),p.y);
  if(uBreaker.x>0.){
    vec2 rel=p-uShip[0].xy, forward=-uShip[0].wz;
    float across=dot(rel,vec2(-forward.y,forward.x));
    float dz=dot(rel,forward)-uBreaker.y+.002*across*across;
    float lift=uBreaker.x*5.8*exp(-dz*dz/64.)*(1.-smoothstep(55.,118.,abs(across)));
    vP.y+=lift;
    vW.yz-=forward*(lift*dz/32.);
  }
  gl_Position=uVP*vec4(vP,1.);
}`;
const SEAF = `#version 300 es
precision highp float; in vec3 vP; in vec3 vW; layout(location=0) out vec4 o0; layout(location=1) out vec4 o1;
${COMMON}${FOG}${WEATHER}${illumination}
uniform sampler2D uMirrorMap;
uniform vec2 uPixel;
uniform mat4 uVP;
uniform vec2 uBreaker;
uniform float uBio,uPodActive;
uniform vec4 uPod[3];
uniform vec2 uGo; uniform vec3 uSeaA, uSeaB, uSeaC; uniform vec4 uShip[3]; uniform vec4 uShipS[3]; uniform float uMoonR; uniform vec4 uWarm, uVort, uRipple, uStrand;
uniform sampler2D uTrail, uCapillary; uniform vec3 uWake;
void main(){
  vec2 q=vP.xz+uGo; vec3 D=vP-uEye; float dist=length(D); vec3 V=-D/dist; float near=exp(-dist*.02), midd=exp(-dist*.006);
  vec2 a=q*.021+vec2(uT*.006,uT*.011), b=q*.063+vec2(-uT*.013,uT*.009);
  float A=texture(uNoise,a).r, B=texture(uNoise,b).a;
  // Two wind directions, each mapped back into world space. The normal
  // map's mip chain averages distant capillaries instead of sparkling.
  mat2 wind=mat2(.8,.6,-.6,.8);
  vec2 swellN=texture(uCapillary,a*vec2(.76,1.25)).rg*2.-1.;
  vec2 chopN=texture(uCapillary,wind*b+vec2(A,B)*.045).rg*2.-1.;
  vec2 g=swellN*midd*.74+transpose(wind)*chopN*near*.46;
  vec3 N=normalize(vec3(-vW.y*1.42+g.x*.32,1.,-vW.z*1.42+g.y*.32));
  float fr=pow(1.-max(dot(N,V),0.),4.); fr=mix(fr,floor(fr*6.+.5)/6.,.55); fr=.06+.94*fr;
  vec3 R=reflect(-V,N); R.y=abs(R.y)+.015; R=normalize(R); vec3 sky=cloudbreak(R,skyGrad(R),1.8); vec4 cl=cloudAt(R,2.); sky=mix(sky,cl.rgb,cl.a*.75);
  if(uSkyEvent.x>0.)sky+=aurora(R)*uSkyEvent.x*.87;
  float up=vW.x+A*.7-.35; vec3 body=mix(uSeaA,uSeaB,smoothstep(-.25,-.1,up)*.6+smoothstep(.18,.3,up)*.4); body=mix(body,uSeaC,smoothstep(.5,.62,up)*.55*near);
  vec3 c=mix(body,sky,clamp(fr,0.,.92));
  float blocked=0.;
  if(uOutdoors>.5){
    // Mirrored geometry and its exact waterline share the main projection.
    // Distort it in screen space using the camera-relative wave slopes.
    vec2 pixel=gl_FragCoord.xy*uPixel;
    vec2 slope=(uVP*vec4(N.x,0.,N.z,0.)).xy;
    vec2 deviation=vec2(slope.x*.065,(N.x+N.z)*.074+vW.x*.004);
    vec4 mirror=texture(uMirrorMap,clamp(pixel+deviation,.001,.999));
    vec3 env=probe(R);
    c=mix(c,sqrt(env),.115*fr);
    blocked=penumbra(vP);
    float weight=(.24+.56*fr)*(1.-smoothstep(500.,1660.,dist));
    c=c*(1.-mirror.a*weight)+mirror.rgb*weight;
    blocked=max(blocked*.76,mirror.a*.63);
  }
  // the moon road, cut into hard flakes
  // Chord distances approximate small angles without two inverse cosines.
  vec2 hx=normalize(D.xz+1.e-5), lx=normalize(uL.xz);
  // Thin backlit crests transmit more light than deep troughs. Approximate
  // the optical path across the crest and absorb red faster than blue.
  float thin=smoothstep(.05,.82,vW.x+.29*(A-.5));
  float forwardScatter=pow(max(0.,dot(hx,lx)),3.);
  float rim=smoothstep(-.02,.2,dot(vW.yz,lx)-dot(g,lx)*.12);
  float path=(1.-thin)*1.4+.48+.46*max(0.,dot(N,V));
  vec3 transmission=uMoonCol*exp(-vec3(2.6,.4,.55)*path);
  c+=transmission*thin*midd*(.11+.48*forwardScatter)*(.38+.62*rim);
  float width=.13+.1*near;
  float col=exp(-dot(hx-lx,hx-lx)/(width*width));
  float fl=texture(uNoise,q*vec2(.05,.12)+vec2(0.,uT*.02)).a*.6
          +texture(uNoise,q*vec2(.017,.045)-vec2(uT*.01,0.)).r*.55;
  float chips=texture(uNoise,q*vec2(.034,.18)+g*.03).b;
  // Long, broken bands of gold fade to a peach haze at the horizon.
  float ripple=fl*.57+chips*.43+vW.z*.18;
  float road=col*(.26+.74*smoothstep(.46,.65,ripple+.06*col-.08*near));
  float gl=(1.-smoothstep(.6,1.5,length(R-uL)/uMoonR))*midd;
  float spark=max(road,gl*.8)*(1.-blocked);
  c*=1.-blocked*vec3(.29,.22,.14);
  float glint=smoothstep(.67,.82,ripple)*midd;
  vec3 gold=mix(uMoonCol,vec3(1.,.58,.34),.32*(1.-smoothstep(1.,1.2,uNight)));
  c=mix(c,gold,spark*.8);
  c+=uMoonCol*(glint*(.5+.6*col)+col*smoothstep(.61,.73,ripple)*.31);
  spark=max(spark,glint);
  float band=smoothstep(.04,.0,abs(vW.x+.32*B-.5))*midd;
  c+=uSeaC*band*.24;
  float blade=smoothstep(.68,.75,B+vW.z*.7)*midd;
  c+=mix(uSeaC,vec3(1.,.7,.55),col)*blade*.41;
  // The giant interrupts the path of light. Spread the reflection into broken ripples.
  vec2 bearing=uGiant.xz-uEye.xz;
  float ahead=dot(bearing,hx)-length(D.xz);
  float across=abs(bearing.x*hx.y-bearing.y*hx.x+(A-.5)*70.);
  if(across<220. && ahead>0.){
    float foot=1.-smoothstep(25.,500.,ahead);
    float shadow=(1.-smoothstep(45.,171.,across))*foot;
    spark*=1.-shadow*.85;
    c=mix(c,mix(uSeaA,uLow,.32),shadow*.68);
    c+=vec3(1.,.33,.09)*shadow*step(.54,fl)*exp(-.024*across);
  }
  // warm lights of the harbour
  vec2 coast=vP.xz-vec2(0.,uWarm.y);
  float wm=exp(-length(coast*vec2(1.,.75))/uWarm.z)*uWarm.w;
  c+=vec3(1.,.55,.22)*wm*smoothstep(.42,.6,fl+.12*wm);
  // The lanterns stay on the quay while little glints break up on moving waves.
  if(abs(coast.x)<uWarm.x && abs(coast.y)<170.){
    float extent=1.-smoothstep(.68,1.,abs(coast.x)/uWarm.x);
    float reach=exp(-abs(coast.y-13.)*.019)*extent*uWarm.w;
    float along=coast.x+(B-.5)*9.+(chips-.5)*5.+vW.y*14.;
    float streak=1.-smoothstep(.03,.29,abs(fract(along*.053+.5)-.5));
    float shine=reach*(.22+streak)*( .22+1.65*smoothstep(.50,.75,ripple));
    vec3 light=mix(vec3(1.,.45,.13),vec3(.29,.88,1.),step(.77,fract((along+9.)*.01325)));
    c+=light*shine;
    spark=max(spark,shine*.52);
  }
  // foam: thin drawn lines on the crests, thick lace behind the ships
  float w1=texture(uNoise,q*.034+g*.02).g, w2=texture(uNoise,q*.11-g*.02).g; float crest=smoothstep(.34,.75,vW.x+A*.35-.1);
  float lace=(1.-smoothstep(.055,.1,w1))*crest*midd+(1.-smoothstep(.05,.085,w2))*smoothstep(.55,.9,vW.x+A*.3)*near;
  // Break only on the steep, windward face. The fine bubbles are nested
  // inside the longer strands so the whitecaps don't form a uniform grid.
  float curlEdge=thin*smoothstep(.06,.24,length(vW.yz))*(.35+.65*A);
  float cells=1.-smoothstep(.08,.28,w1+.08*(B-.5));
  lace+=curlEdge*midd*cells*(.35+.9*smoothstep(.29,.69,chips));
  float wake=0., trail=0., gild=0., shadow=0., churn=0.;
  for(int i=0;i<3;i++){
    // A landscape photo hides the hull, its shadow and its lanterns together.
    vec2 L=uShipS[i].xy;
    if(L.x<=0.)continue;
    vec2 r=vP.xz-uShip[i].xy; float cs=uShip[i].z, sn=uShip[i].w;
    vec2 s=vec2(r.x*cs-r.y*sn, r.x*sn+r.y*cs);
    float z=s.y+L.y*.5; if(z<-3.||z>L.y*6.) continue; // z runs from the bow backwards
    float x=abs(s.x), fade=exp(-z/(L.y*1.9)); float hw=L.x*(1.-pow(clamp(1.-z/(L.y*.55),0.,1.),2.2)); float arm=L.x*.25+z*.24+hw*.6; float n=texture(uNoise,vec2(s.x*.05,(s.y-uT*uShipS[i].z)*.035)).r-.5;
    float v=smoothstep(1.3+z*.045,0.,abs(x-arm-n*3.))*fade; float side=smoothstep(1.1,0.,x-hw-.2-n*1.2)*step(z,L.y*1.02)*step(0.,z); float tail=smoothstep(L.x*1.15+z*.03,0.,x+n*2.)*smoothstep(L.y*.86,L.y*1.05,z)*exp(-(z-L.y)/(L.y*1.3));
    if(i==0){
      float motion=uShipS[i].w;
      // A broken reflection under the hull. Each lantern scatters into a column.
      float aft=z-L.y;
      float waterX=s.x+(B-.5)*3.+vW.y*8.;
      shadow=(1.-smoothstep(.6,1.25,abs(waterX)/(L.x+.095*z)))*smoothstep(-4.,2.,aft)*exp(-max(0.,aft)*.045);
      float window=1.-smoothstep(1.,3.,abs(waterX));
      gild=(window*.7+.6*(1.-smoothstep(.1,1.2,abs(abs(waterX)-2.5))))*smoothstep(.33,.6,chips+.8*vW.z)*shadow;
      // The pressure ridge spreads fastest at the bow, then peels into a
      // pair of curling, interrupted crests as it moves away from the beam.
      float bend=1.65*(1.-exp(-max(0.,z)*.19))*exp(-max(0.,z)*.043);
      float rudderWave=sin(.87*z-uT*3.85+1.8*n+sign(s.x));
      float line=x-arm-bend-1.85*n-.46*rudderWave;
      trail=fade*(1.-smoothstep(.05,.47+z*.027,abs(line)));
      trail+=fade*(1.-smoothstep(.04,.53,abs(line-1.45-.035*z)))*smoothstep(.2,.87,rudderWave)*.82;
      v*=.51;
      float swell=sin(.97*z-.53*x-uT*4.+n*4.);
      churn=(1.-smoothstep(.48,1.,x/(L.x+.15*z)))*smoothstep(-2.,5.,aft)*exp(-max(0.,aft)*.035);
      trail+=churn*smoothstep(.3,.95,swell)*(.35+chips);
      side*=smoothstep(.55,1.,x/(hw+.04));
      tail*=.64;
      // As water leaves the quarter, folds meet along a narrowing centre line.
      float strip=abs(x-(2.8-.12*aft+1.2*n+.32*sin(uT*2.-z*.67)));
      float keel=(1.-smoothstep(.28,1.65,strip))*smoothstep(-5.,0.,aft)*(1.-smoothstep(9.,30.,aft));
      float curl=abs(x-hw-.23-1.5*n);
      float bowWave=(1.-smoothstep(.2,1.67,curl))*smoothstep(.0,4.,z)*(1.-smoothstep(14.,31.,z));
      float breaker=clamp((keel+bowWave)*(1.3+chips*.68+B*.5),0.,1.);
      trail+=breaker*.85;
      // Only the near bow waves follow the rudder. The older wake
      // stays on the water where the stern passed.
      float attached=motion*(1.-smoothstep(1.,18.,aft));
      trail*=attached; churn*=attached; breaker*=attached; tail*=attached;
      v*=motion*(1.-smoothstep(2.,28.,aft)); side*=motion;
      float white=(1.-smoothstep(.21,.34,w1))*.85+.25*chips;
      c=mix(c,vec3(.8,.97,1.),breaker*white);
      side=max(side,breaker*white);
      // The dark hull should not look as if it floats above its own foam.
      float contact=(1.-smoothstep(0.,.55,abs(aft+1.7+.47*n)))*(1.-smoothstep(2.2,3.2,x));
      shadow=max(shadow,contact);
      gild+=contact*chips*.7;
    }
    float k=max(max(v*1.1,side*1.2),tail*1.05); wake=max(wake,k); }
  float web=min(w1*.9+.06,w2+.02); wake=smoothstep(0.,.07,wake*.52-web)*step(.02,wake);
  if(uWake.z>0.){
    vec2 uv=(vP.xz-uWake.xy+(vec2(A,B)-.5)*3.2+vW.yz*2.)*uWake.z;
    if(max(abs(uv.x),abs(uv.y))<.493){
      float track=textureLod(uTrail,uv+.5,0.).r;
      float flakes=smoothstep(.39,.68,ripple+.11*(B-.5));
      float flecks=1.-smoothstep(.07,.28,web);
      float bubbles=smoothstep(.14,.28,track)*(1.-smoothstep(.025,.15,w2))*cells;
      float broken=track*(.23+.7*flakes)+bubbles*.17;
      churn=max(churn,broken);
      trail=max(trail,broken*(.48+.45*flecks));
      wake=max(wake,track*flecks*(.46+.54*flakes)+bubbles*.4);
      float glimmer=track*smoothstep(.64,.81,chips)*flecks;
      c+=glimmer*mix(vec3(1.,.95,.82),vec3(.47,1.,.97),min(1.,uNight));
    }
  }
  vec3 foam=mix(mix(uLow,vec3(1.),.62),uMoonCol,.35);
  c=mix(c,uSeaA,shadow*.7);
  c+=vec3(1.,.48,.13)*gild*(1.-.63*churn);
  vec3 surf=mix(vec3(.18,.87,1.),vec3(.13,.55,1.),smoothstep(.4,.8,chips));
  c=mix(c,surf,min(.84,trail*.75+churn*.59));
  float froth=clamp(max(lace*.73,wake*(.65+.35*chips))+.42*trail*smoothstep(.23,.4,chips),0.,1.);
  float plankton=clamp((churn+trail)*.72,0.,1.)*min(1.,uNight);
  c+=vec3(.04,.67,.86)*plankton*(.26+.74*smoothstep(.48,.68,ripple));
  spark=max(spark,plankton);
  c=mix(c,foam,froth); spark=max(spark*(1.-shadow),min(1.,gild+trail*.74));

  float night=smoothstep(.46,.98,uNight);
  float current=max(uBio,.66*uMarine.z*night);
  if(current>0.){
    // Drifting blooms light at the curl of a wave; the strongest emission
    // comes from the whitewater disturbed by the hull and its stern wake.
    float field=texture(uNoise,q*.0061+g*.026+vec2(uT*.002,0.)).a;
    float spill=smoothstep(.39,.68,field+.15*crest);
    float thread=1.-smoothstep(.01,.088,abs(A+.095*B-.58));
    float foamLight=max(max(churn,trail),wake);
    float pulse=smoothstep(.06,.29,thread*spill*crest);
    float motes=texture(uNoise,q*.17+g*.017).b;
    float bloom=spill*(.12+.52*thread+.35*crest)+.94*foamLight;
    float biolight=clamp(bloom*current*(1.-smoothstep(73.,356.,dist)),0.,1.);
    c=mix(c,vec3(.025,.39,.78),biolight*.68);
    c+=vec3(.04,.70,.55)*biolight;
    c+=vec3(.72,1.,.87)*biolight*smoothstep(.70,.88,motes);
    spark=max(spark,biolight*(pulse+.52));
  }
  // The wind draws a loose net of flecks across the water. Suppress the
  // fine grain beyond the camera's reach to avoid distant shimmer.
  if(uMarine.z>0.){
    vec2 lattice=(q+g*.32)*vec2(.79,1.08);
    float footprint=fwidth(lattice.y)+fwidth(lattice.x);
    if(footprint<.72&&dist<178.){
      float seed=h21(floor(lattice));
      vec2 local=fract(lattice)-.5+(fract(seed*vec2(41.,79.))-.5)*.54;
      float lens=.038+min(.14,footprint*.45);
      float point=1.-smoothstep(.0,lens,length(local*vec2(.67,1.)));
      float glitter=point*smoothstep(.48,.78,ripple+crest*.23)*smoothstep(.47,.92,seed);
      glitter*=(1.-smoothstep(.15,.72,footprint))*uMarine.z*(1.-smoothstep(82.,178.,dist));
      glitter*=.72+.28*sin(uT*2.3+seed*89.);
      c+=glitter*mix(vec3(1.,.91,.59),vec3(.45,1.,.92),night);
      spark=max(spark,glitter);
    }
  }
  if(uPodActive>0.){
    for(int j=0;j<3;j++){
      vec4 wh=uPod[j];
      if(wh.w<=0.)continue;
      vec2 rel=(vP.xz-wh.xy)/wh.z;
      float r=length(rel);
      float foam=1.-smoothstep(.036,.24,abs(r-.75+.16*(A-.5)));
      float light=wh.w*foam*(.34+.66*smoothstep(.31,.55,chips));
      c+=light*vec3(.26,.71,.85);
      spark=max(spark,light*.65);
    }
  }
  if(uBreaker.x>0.){
    vec2 rel=vP.xz-uShip[0].xy, forward=-uShip[0].wz;
    float across=dot(rel,vec2(-forward.y,forward.x));
    float dz=dot(rel,forward)-uBreaker.y+.002*across*across;
    float crest=abs(dz+2.3*(B-.5)+.7*sin(across*1.53+uT));
    float splash=(1.-smoothstep(.35,3.3,crest))*uBreaker.x*(1.-smoothstep(55.,118.,abs(across)));
    float foam=splash*(.33+.67*smoothstep(.15,.62,1.-w1+chips-.53));
    float veil=(1.-smoothstep(1.,12.,crest))*uBreaker.x*(1.-smoothstep(55.,118.,abs(across)));
    float flakes=texture(uNoise,vec2(.06*across+.046*B,.11*dz-uT*.31)).a;
    c+=vec3(.025,.43,.54)*veil*(.44+.56*flakes);
    c+=vec3(.51,.82,.91)*veil*step(.66,flakes+.1*B);
    c=mix(c,vec3(.15,.85,.98),splash);
    c=mix(c,vec3(1.,1.,.97),smoothstep(.15,.73,foam));
    spark=max(spark,foam);
  }
  // the whirlpool: the sea wound into itself, darker and faster towards the middle
  if(uStrand.w>0.){
    // A broken swash line set into the sea instead of a flat decal.
    vec2 rel=vP.xz-uStrand.xy;
    float d=length(rel)-uStrand.z;
    if(d<8.){
      float edge=d-1.49*(A+B-1.)-.71*sin(1.86*uT+rel.x*.97+rel.y*.46)-.46*vW.x;
      float wet=1.-smoothstep(-.4,6.1,edge);
      float lace=1.-smoothstep(.13,.86,abs(edge-.66));
      float crestlet=1.-smoothstep(.06,.41,abs(edge-2.32));
      float surf=(lace+.57*crestlet+.38*wet)*smoothstep(.21,.72,chips+.1*B);
      c=mix(c,vec3(.052,.53,.56),wet*.37);
      c=mix(c,foam,min(.89,surf));
    }
  }
  vec2 vq=vP.xz-uVort.xy; float vr=length(vq)/uVort.z;
  // Short-lived rings of light from a touch. Reuse the water's own
  // noise and slope so the edges break up on the moving wave crests.
  if(uRipple.w>0.&&vr>1.35){
    vec2 p=(q-uRipple.xy)/uRipple.w;
    if(max(abs(p.x),abs(p.y))<1.2){
      float age=uRipple.z;
      float r=length(p)+.069*(A+B-1.)+.031*vW.x;
      float front=age*(1.65-.65*age);
      float ring=r-front;
      float width=.019+.014*age;
      float lip=1.-smoothstep(.002,width,abs(ring));
      float echo=(1.-smoothstep(.002,width,abs(ring+.15)))*smoothstep(.08,.28,age);
      float tail=(1.-smoothstep(.0,width,abs(ring+.28)))*smoothstep(.21,.38,age);
      float veil=exp(-abs(ring+.03)*11.);
      float shimmer=smoothstep(-.45,-.13,ring)*(1.-smoothstep(-.04,.12,ring));
      float fade=(1.-smoothstep(.29,1.,age))*smoothstep(1.35,1.47,vr);
      vec2 grid=p*16.;
      float grain=h21(floor(grid));
      vec2 offset=fract(grid)-.5+(fract(grain*vec2(13.,41.))-.5)*.36;
      float fleck=smoothstep(.77,.94,grain)*(1.-smoothstep(.04,.31,length(offset)));
      float activeWave=smoothstep(.27,.66,chips+.45*vW.z+.26*(A-.5));
      float crest=(lip+.65*echo+.42*tail)*(.07+.88*activeWave);
      float light=crest+shimmer*(fleck*1.4+.38*smoothstep(.46,.64,ripple));
      float night=min(uNight,1.);
      vec3 glow=mix(vec3(.92,.98,1.),vec3(.06,.83,1.),night);
      c+=fade*(glow*((.1+.18*night)*veil+light)+vec3(.91,.93,.75)*fleck*shimmer*.72);
      spark=max(spark,fade*min(1.,light+veil*.37));
    }
  }
  if(vr<1.35){ float an=atan(vq.y,vq.x)/6.28318, lr=log(vr+.06), inn=smoothstep(1.3,.86,vr), lod=clamp(log2(dist*.012)+1.,0.,4.);
    float turn=an+uT*.035, arm=lr*1.5-turn*2., sw=textureLod(uNoise,vec2(lr*.2+uT*.012,arm),lod*.6).r, fine=textureLod(uNoise,vec2(lr*.34+uT*.02,arm+.37),lod*.6).a, ln2=textureLod(uNoise,vec2(turn*4.+lr*1.5,lr*1.2-turn*3.),lod).g;
    vec3 deep=mix(uSeaA*.42,vec3(.03,.005,.035),smoothstep(.8,.15,vr)), band=mix(uSeaA*.8,mix(uSeaB,uLow,.4),smoothstep(.3,.95,vr)); vec3 w=mix(deep,band,smoothstep(.47,.5,sw)*(.3+.7*smoothstep(.1,.7,vr))); w=mix(w,deep*.55,smoothstep(.42,.39,fine)*.75);
    w=mix(w,vec3(.62,.03,.08),smoothstep(.46,.1,vr)*smoothstep(.52,.56,sw)*.85); float streak=smoothstep(.02,.012,abs(sw-.485))+smoothstep(.565,.585,fine)*.9; w=mix(w,foam,clamp(streak,0.,1.)*smoothstep(.12,.45,vr)*.95);
    float lip=smoothstep(.12,0.,abs(vr-1.-(sw-.5)*.2)); w=mix(w,foam,smoothstep(.35,.42,lip*(.55+.5*ln2+.4*sw))); c=mix(c,w,inn); spark*=1.-inn; }
  c=haze(c,vP,spark*.55);
  float farMist=smoothstep(1150.,3300.,dist);
  c=mix(c,horizon(D),farMist);
  spark*=1.-farMist;
  vec2 delta=(vP.xz-uGiant.xz)*vec2(.7,1.);
  float radius=length(delta);
  if(radius<200.){
    float ring=sin(.32*radius-uT*1.74+5.*B);
    float surf=(1.-smoothstep(45.,200.,radius))*smoothstep(.24,.82,ring);
    c=mix(c,uMoonCol,.7*surf);
  }
  // The sea doesn't need normal data for inking. Store the distance
  // to the actual displaced surface in RG, in 1/64 metre increments.
  float rangeCode=min(65535.,floor(dist*64.+.5));
  o0=vec4(c,spark*.55);
  o1=vec4(floor(rangeCode/256.),mod(rangeCode,256.),1.,0.)/255.;
}`;

/* painting the clouds once */
const PUFFV = `#version 300 es
layout(location=0) in vec4 aA; layout(location=1) in vec4 aB; out vec2 v; flat out vec4 vB; uniform float uOff;
void main(){ vec2 q=vec2(gl_VertexID&1,(gl_VertexID>>1)&1)*2.-1.; v=q; vB=aB; vec2 p=vec2(aA.x+uOff+q.x*aA.z/6.28318*1.25,aA.y+q.y*aA.z/1.0472*1.25); gl_Position=vec4(p*2.-1.,0.,1.); }`;
const PUFFF = `#version 300 es
precision highp float; in vec2 v; flat in vec4 vB; out vec4 o; uniform sampler2D uNoise;
void main(){ vec2 q=v*1.25; float n=texture(uNoise,v*.21+vB.w).r+.5*texture(uNoise,v*.55+vB.w*3.).a-.72; float r=dot(q,q)+n*.8; if(r>1.) discard; vec2 m=q+(vec2(texture(uNoise,v*.3+vB.w+.1).a,texture(uNoise,v*.3-vB.w).a)-.5)*.35; m/=max(1.,length(m)); float z=sqrt(max(0.,1.-min(r,1.)));
  vec3 N=normalize(mix(vec3(m,z),vec3(vB.xy,.45),.6)); gl_FragDepth=clamp(.5+vB.z-z*.02,0.,1.); o=vec4(N.xy*.5+.5,0.,1.); }`;
const NOISEF = `#version 300 es
precision highp float; in vec2 v;
layout(location=0) out vec4 o;
layout(location=1) out vec4 capillary;
float h(vec2 p,float n){ p=mod(p,n); p=fract(p*vec2(.1031,.1030)+.11); p+=dot(p,p.yx+33.33); return fract((p.x+p.y)*p.x*17.); }
vec2 h2(vec2 p,float n){ return vec2(h(p,n),h(p+37.,n+0.)); }
float vn(vec2 p,float n){ vec2 i=floor(p),f=fract(p); f=f*f*(3.-2.*f); return mix(mix(h(i,n),h(i+vec2(1,0),n),f.x),mix(h(i+vec2(0,1),n),h(i+1.,n),f.x),f.y); }
float fb(vec2 p,float n){ float s=0.,a=.5; for(int i=0;i<5;i++){ s+=a*vn(p*n,n); n*=2.; a*=.5; } return s; }
float wo(vec2 p,float n){ p*=n; vec2 i=floor(p),f=fract(p); float a=9.,b=9.; for(int y=-1;y<=1;y++)for(int x=-1;x<=1;x++){ vec2 g=vec2(x,y); float d=length(g+h2(i+g,n)-f); if(d<a){b=a;a=d;}else if(d<b)b=d; } return b-a; }
// Periodic cubic value-noise derivatives. Bake once alongside the existing
// noise tile, replacing four texture reads per water pixel per frame.
vec2 slope(vec2 p,float n){
  vec2 i=floor(p*n),f=fract(p*n);
  vec2 t=f*f*(3.-2.*f);
  float a=h(i,n),b=h(i+vec2(1,0),n),c=h(i+vec2(0,1),n),d=h(i+1.,n);
  return 6.*f*(1.-f)*vec2(mix(b-a,d-c,t.y),mix(c-a,d-b,t.x));
}
void main(){
  vec2 w=vec2(fb(v+.2,6.),fb(v+.7,6.))*.09;
  o=vec4(fb(v,5.),wo(v+w,11.),vn(v*64.,64.),fb(v+.37,13.));
  vec2 uv=v+w*.23;
  vec2 s=slope(uv,13.)+.72*slope(uv+.19,31.)+.48*slope(uv+.42,67.)+.31*slope(uv,139.);
  vec3 n=normalize(vec3(-s*vec2(.47,.82),1.));
  capillary=vec4(n*.5+.5,1.);
}`;

/* glowing motes and petals */
const DOTV = `#version 300 es
layout(location=0) in vec4 aA; uniform mat4 uVP; uniform vec3 uEye; uniform float uT, uPx; uniform vec2 uGo; out float vK; out float vA; out float vR;
void main(){ float kind=step(.62,aA.w); vec3 p=aA.xyz*vec2(120.,kind>.5?26.:15.).xyx; p.xz-=uGo*(kind>.5?1.6:1.); p.z+=uT*(kind>.5?3.4:0.); p.x+=(kind>.5?uT*1.1:0.)+sin(uT*.6+aA.w*80.)*1.6; p.y+=sin(uT*.5+aA.w*50.)*1.2+(kind>.5?-uT*.5:uT*.35);
  p.x=mod(p.x-uEye.x+60.,120.)-60.; p.z=mod(p.z-uEye.z+60.,120.)-60.; float H=kind>.5?26.:15.; p.y=mod(p.y,H); vA=smoothstep(0.,2.,p.y)*smoothstep(H,H-4.,p.y)*smoothstep(1.5,5.,length(p.xz))*smoothstep(60.,40.,length(p.xz)); p.xz+=uEye.xz; vec4 c=uVP*vec4(p,1.); gl_Position=c; gl_PointSize=clamp(uPx*(kind>.5?.17:.15)*(.6+fract(aA.w*37.)*.8)/c.w,1.6,60.); vK=kind; vR=uT*(1.+fract(aA.w*91.)*2.)+aA.w*70.; }`;
const DOTF = `#version 300 es
precision highp float; in float vK; in float vA; in float vR; out vec4 o; uniform vec3 uMoonCol, uLow; uniform float uDotA;
void main(){ vec2 q=gl_PointCoord*2.-1.; if(vK>.5){ float c=cos(vR),s=sin(vR); q=mat2(c,-s,s,c)*q; q.x/=.35+.6*abs(sin(vR*.7)); float r=length(q*vec2(1.5,1.)+vec2(0.,0.)); float k=smoothstep(.95,.85,r+.25*q.y); if(k<.02) discard; o=vec4(mix(vec3(1.,.72,.82),vec3(1.,.95,.96),step(0.,q.x)),k*vA*.92*uDotA); } else { float r=length(q), k=smoothstep(.3,.22,r)+.4*smoothstep(1.,0.,r); o=vec4(mix(uMoonCol,vec3(1.),.3),k*vA*.85*uDotA); } }`;

// Ballistic spray. The emitter follows the wave field at the point of launch.
// A pair of staggered sheets on each side leaves gaps between breakers.
const SPRAYV = `#version 300 es
layout(location=0) in vec4 aA;
uniform mat4 uVP;
uniform vec4 uHull;
uniform vec2 uBreaker;
uniform vec4 uSpout;
uniform vec3 uEye;
uniform float uT, uPx;
uniform float uBowSpeed;
out float vFade, vRoll, vStretch;
${WAVE}
void main(){
  vStretch=1.55;
  if(uBreaker.x>0.||uSpout.w>0.){
    // One extra pass over the spray seeds when a crest or whale breaches.
    float age=fract(aA.y+uT*(.91+.45*aA.z));
    float height=mix(1.,7.,aA.w)*4.*age*(1.-age);
    vec2 q;
    float lift, strength;
    if(uBreaker.x>0.){
      float x=(aA.x-.5)*140.;
      float z=uBreaker.y-.002*x*x-2.8*age+.58*sin(x*1.42+uT*3.);
      q=uHull.xy+vec2(uHull.z,-uHull.w)*x-uHull.wz*z;
      lift=5.8*uBreaker.x+height*.54;
      strength=uBreaker.x;
    }else{
      float theta=aA.x*6.2832;
      q=uSpout.xy+vec2(cos(theta),sin(theta))*uSpout.z*(.46+.55*age);
      lift=height*.42;
      strength=uSpout.w;
    }
    vec4 clip=uVP*vec4(q.x,wave(q+uGo).x+lift,q.y,1.);
    gl_Position=clip;
    gl_PointSize=clamp(uPx*(.042+.13*aA.z)/max(.2,clip.w),1.,16.);
    vRoll=aA.z-.5;
    vFade=strength*smoothstep(0.,.07,age)*(1.-smoothstep(.56,1.,age));
    return;
  }
  float side=aA.x<.5?-1.:1.;
  float stern=step(.64,aA.z);
  // Keep each seed's phase fixed even while changing throttle.
  float drive=clamp(uBowSpeed,0.,1.8);
  float speed=mix(3.1,8.3,aA.w)*(.72+.28*drive)*(1.-stern*.33);
  float age=fract(aA.y+uT*(.84+.63*aA.x)), t=age*(2./9.81)*speed;
  float emit=mix(-12.5+aA.z*9.,10.+(aA.z-.64)*9.,stern);
  float beam=mix(1.42+.28*(emit+12.),2.72,stern);
  float flare=mix(3.45,1.7,stern)*(1.2+.58*sin(2.1*(uT-t)+side+emit*.27));
  float x=beam+flare*t*(.89+.11*drive)+(aA.x-.5)*.65, z=emit+t*(2.4+1.65*drive);
  vec2 q=mat2(uHull.z,-uHull.w,uHull.w,uHull.z)*vec2(x*side,z)+uHull.xy;
  float surf=wave(q+uGo).x*exp(-distance(q,uEye.xz)*.0032);
  vec3 pos=vec3(q.x,surf+.18+t*(speed-4.905*t),q.y);
  vec4 clip=uVP*vec4(pos,1.);
  gl_Position=clip;
  float vertical=speed-9.81*t;
  vStretch=1.15+.15*abs(vertical);
  float size=(.021+.059*fract(aA.y*59.))*(1.25-.55*age)*(.73+.27*drive);
  gl_PointSize=clamp(1.+uPx*size/max(.2,clip.w),1.,15.);
  float mist=smoothstep(.03,.14,age)*(1.-smoothstep(.5,1.,age));
  vFade=mist*(1.-smoothstep(65.,152.,distance(pos,uEye)))*min(1.,drive);
  vRoll=-side*atan(flare,vertical);
}`;
const SPRAYF = `#version 300 es
precision highp float;
uniform vec3 uMoonCol;
in float vFade,vRoll,vStretch;
out vec4 o;
void main(){
  vec2 p=gl_PointCoord*2.-1.;float c=cos(vRoll),s=sin(vRoll);
  p=mat2(c,-s,s,c)*p;
  float r=length(p*vec2(vStretch,1.));
  vec3 tint=mix(uMoonCol,vec3(.46,.91,1.),smoothstep(-.5,.85,p.y));
  o=vec4(tint+vec3(.25)*(1.-smoothstep(.05,.55,r)),vFade*(1.-smoothstep(.35,1.,r)));
}`;

// Reuse the mote seeds for droplets. Sample the same trajectory as the
// fish, then let the spray fall away from the fins under gravity.
const GLIDEV = `#version 300 es
layout(location=0) in vec4 aA;
uniform vec4 uLaunch[6];
uniform mat4 uVP;
uniform vec3 uEye;
uniform float uT, uPx;
out float vLight;
${WAVE}
void main(){
  int i=gl_InstanceID*2;
  vec4 path=uLaunch[i], flight=uLaunch[i+1];
  float age=flight.x, duration=flight.y, size=flight.z;
  gl_Position=vec4(2.,2.,2.,1.); gl_PointSize=1.; vLight=0.;
  if(duration==0.) return;
  vec4 seed=fract(aA+float(i)*vec4(.12,.36,.24,.42));
  vec2 q; float y;
  if(seed.x<.58){
    float lag=.68*seed.y, when=age-lag;
    if(when<0. || when>duration) return;
    vec2 fin=normalize(vec2(-path.w,path.z))*flight.w;
    q=path.xy+path.zw*when+fin*size*(seed.z-.5)*(1.15+lag*2.);
    y=4.905*(when*(duration-when)-lag*lag)+lag*(seed.w-.5);
    vLight=smoothstep(.02,.13,lag)*(1.-smoothstep(.16,.67,lag));
  }else{
    float elapsed=age-step(duration,age)*duration, life=.32+.36*seed.z;
    if(elapsed>life) return;
    float u=elapsed/life, angle=6.283185*seed.y;
    q=path.xy+path.zw*(age-elapsed)+vec2(sin(angle),cos(angle))*size*u*(.54+seed.w);
    y=4.905*elapsed*(life-elapsed)*size;
    vLight=1.-smoothstep(.46,1.,u);
  }
  y+=wave(q+uGo).x*exp(-distance(q,uEye.xz)*.0032);
  gl_Position=uVP*vec4(q.x,y,q.y,1.);
  gl_PointSize=clamp(uPx*size*(.09+.21*seed.w)/max(1.,gl_Position.w),1.,25.);
}`;
const GLIDEF = `#version 300 es
precision highp float;
uniform float uNight;
in float vLight;
out vec4 o;
void main(){
  float r=length(gl_PointCoord*2.-1.);
  vec3 glow=mix(vec3(.74,.92,1.),vec3(1.,.62,.29),smoothstep(.0,.99,uNight));
  glow=mix(glow,vec3(.09,.89,1.),smoothstep(1.,1.2,uNight));
  float core=1.-smoothstep(.1,.42,r), halo=1.-smoothstep(.0,1.,r);
  o=vec4(glow*.56*halo+vec3(.95,1.,1.)*core,vLight*.85);
}`;

const INKF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uC, uI, uD, uNoise; uniform vec2 uPx; uniform vec3 uInk; uniform float uNF, uLine; uniform vec2 uZ;
float lin(float d){ return uZ.x*uZ.y/(uZ.y-d*(uZ.y-uZ.x)); }
vec3 un(vec2 e){ e=e*2.-1.; vec3 n=vec3(e,1.-abs(e.x)-abs(e.y)); float t=max(-n.z,0.); n.xy+=vec2(n.x>=0.?-t:t,n.y>=0.?-t:t); return normalize(n); }
void main(){
  vec4 c=texture(uC,v), i=texture(uI,v); float d=lin(texture(uD,v).r), e=0., dn=d; vec3 n=un(i.xy); float w=uLine*mix(1.25,.8,smoothstep(4.,60.,d))*(.8+.5*texture(uNoise,v*9.).r);
  for(int k=0;k<4;k++){ vec2 o2=vec2(k<2?float(k)*2.-1.:0.,k<2?0.:float(k)*2.-5.)*uPx*w; vec4 j=texture(uI,v+o2); float dj=lin(texture(uD,v+o2).r); dn=min(dn,dj);
    float id=abs(j.b-i.b)*255.; bool obj=max(i.b,j.b)*255.>1.5; float t=0.; if(obj&&id>.5) t=1.; if(obj&&dot(un(j.xy),n)<.35) t=max(t,.7); if(obj&&abs(dj-d)>.06*min(d,dj)+.25) t=1.; e=max(e,t); }
  float fade=mix(.17,.88,exp(-dn*.007)); vec3 ink=mix(uInk,c.rgb*.35,.35); c.rgb=mix(c.rgb,ink,e*fade); o=vec4(c.rgb,c.a);
}`;
const DOWNF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uC; uniform vec2 uPx; uniform float uFirst;
void main(){ vec3 s=vec3(0.); float w=0.; for(int y=0;y<3;y++)for(int x=0;x<3;x++){ vec4 c=texture(uC,v+(vec2(x,y)-1.)*uPx); vec3 a=c.rgb; if(uFirst>.5){ float l=dot(a,vec3(.3,.6,.1)); a*=c.a*1.1+.2*l*l; } float k=(x==1?2.:1.)*(y==1?2.:1.); s+=a*k; w+=k; } o=vec4(s/w,1.); }`;
const BLURF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uC; uniform vec2 uPx;
// Each linear sample combines two adjacent Gaussian weights.
void main(){
  vec2 a=uPx*1.384615, b=uPx*3.230769;
  vec3 s=texture(uC,v).rgb*.227027;
  s+=(texture(uC,v+a).rgb+texture(uC,v-a).rgb)*.316216;
  s+=(texture(uC,v+b).rgb+texture(uC,v-b).rgb)*.07027;
  o=vec4(s,1.);
}`;
const ENDF = `#version 300 es
precision highp float; in vec2 v; out vec4 o; uniform sampler2D uC, uB0, uB1, uB2; uniform vec2 uPx; uniform float uT, uFade; uniform vec3 uTopG, uFadeC;
// Tilted rain sheets at two focal distances. Draw in pixels for consistent
// droplet widths and aspect ratio across portrait and landscape views.
uniform float uRain;
float rain(vec2 p,float scale,float speed){
  p.x+=p.y*.24;
  p.y+=speed*uT;
  p*=vec2(.061,.016)*scale;
  float h=fract(73.93*sin(floor(p.x)*42.71));
  p.y+=h;
  vec2 q=fract(p);
  float k=fract(44.63*sin(dot(floor(p),vec2(26.71,14.85))));
  float x=abs(q.x-.1-.8*k);
  return smoothstep(.65,.96,k)*(1.-smoothstep(.003,.063,x))*(1.-smoothstep(.0,.23,abs(q.y-.26-.35*h)));
}
${develop}
vec3 L=vec3(.299,.587,.114);
void main(){
  vec3 m=texture(uC,v).rgb, a=texture(uC,v+uPx*vec2(-1,-1)).rgb,b=texture(uC,v+uPx*vec2(1,-1)).rgb,c=texture(uC,v+uPx*vec2(-1,1)).rgb,d=texture(uC,v+uPx*vec2(1,1)).rgb;
  float lm=dot(m,L),la=dot(a,L),lb=dot(b,L),lc=dot(c,L),ld=dot(d,L), mn=min(lm,min(min(la,lb),min(lc,ld))), mx=max(lm,max(max(la,lb),max(lc,ld)));
  vec3 x=m;
  if(mx-mn>max(.03,mx*.075)){
    vec2 dr=vec2(-((la+lb)-(lc+ld)),(la+lc)-(lb+ld)); float rd=max((la+lb+lc+ld)*.03,.008); dr=clamp(dr/(min(abs(dr.x),abs(dr.y))+rd),-6.,6.)*uPx;
    vec3 A=.5*(texture(uC,v+dr*(-.1667)).rgb+texture(uC,v+dr*.1667).rgb), Bb=A*.5+.25*(texture(uC,v-dr*.5).rgb+texture(uC,v+dr*.5).rgb); float lB=dot(Bb,L); x=(lB<mn||lB>mx)?A:Bb;
  }
  x=expose(x,v);
  vec3 bl=texture(uB0,v).rgb*.5+texture(uB1,v).rgb*.6+texture(uB2,v).rgb*.75; x=1.-(1.-clamp(x,0.,1.))*(1.-clamp(bl*.62,0.,1.));
  float l=dot(x,L); x=mix(vec3(l),x,1.1); x=mix(x,x*x*(3.-2.*x),.34); x+=uTopG*.03*(1.-l);
  if(uRain>0.){
    vec2 p=gl_FragCoord.xy;
    float drops=rain(p,.92,762.)+.65*rain(p+353.,1.62,611.);
    x=mix(x,vec3(.73,.86,1.),min(.6,drops*.47)*uRain);
  }
  vec2 q=v-.5; x*=1.-dot(q,q)*.42; float g=fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5; x+=g*.012; x=mix(x,uFadeC,uFade); o=vec4(x,1.);
}`;

// Compact the builder's private upload copy in place. Match all 12 float
// bit patterns so UV seams, hard normals, colour and ink IDs stay distinct.
export function indexMesh(data){
    const n=data.length/STRIDE;
    if(n<36)return {vertices:data,indices:null};
    const words=new Uint32Array(data.buffer,data.byteOffset,data.length);
    const slots=new Uint32Array(2**Math.ceil(Math.log2(n*2)));
    const mask=slots.length-1;
    // The all-ones index is reserved for primitive restart in WebGL 2.
    const indices=n<=65535?new Uint16Array(n):new Uint32Array(n);
    let count=0;
    for(let i=0,src=0;i<n;i++,src+=STRIDE){
        let hash=0;
        for(let k=0;k<STRIDE;k++)hash=Math.imul(hash^words[src+k],16777619);
        let slot=(hash^(hash>>>16))&mask;
        while(slots[slot]){
            const other=(slots[slot]-1)*STRIDE;
            let k=0;
            while(k<STRIDE&&words[other+k]===words[src+k])k++;
            if(k===STRIDE)break;
            slot=(slot+1)&mask;
        }
        if(!slots[slot]){
            const dst=count*STRIDE;
            if(dst!==src)for(let k=0;k<STRIDE;k++)words[dst+k]=words[src+k];
            slots[slot]=++count;
        }
        indices[i]=slots[slot]-1;
    }
    if(count===n)return {vertices:data,indices:null};
    return {vertices:data.subarray(0,count*STRIDE),indices};
}

// Test each mesh against the six clip planes in its own coordinates.
// Conservative bounds include the full displacement of sails and waves.
function bounds(data){
    const box=[Infinity,Infinity,Infinity,-Infinity,-Infinity,-Infinity];
    for(let i=0;i<data.length;i+=STRIDE)for(let j=0;j<3;j++){
        const v=data[i+j];
        if(v<box[j])box[j]=v;
        if(v>box[j+3])box[j+3]=v;
    }
    return box;
}
// Extract the six world-space clip planes once per camera, then move
// each plane into the mesh's local coordinates as needed. All model
// transforms are affine, with a final row of [0,0,0,1].
function clipPlanes(vp,out){
    let n=0;
    for(let axis=0;axis<3;axis++)for(let sign=-1;sign<=1;sign+=2){
        for(let j=0;j<16;j+=4)out[n++]=vp[j+3]+sign*vp[j+axis];
    }
}
function outside(planes,q){
    const b=q.g.bounds,m=q.m;
    const pad=(q.cloth?3:0)+2*Math.abs(q.sway?.[0]||0)+Math.abs(q.wave?.[0]||0)+.05;
    for(let j=0;j<24;j+=4){
        const x=planes[j],y=planes[j+1],z=planes[j+2];
        let d=x*m[12]+y*m[13]+z*m[14]+planes[j+3];
        for(let i=0;i<3;i++){
            const a=x*m[4*i]+y*m[4*i+1]+z*m[4*i+2];
            d+=a*(a<0?b[i]-pad:b[i+3]+pad);
        }
        if(d<0)return true;
    }
    return false;
}
export class Renderer {
    constructor(canvas, { small = false, dots, defer = false } = {}) {
        const g = this.g = canvas.getContext('webgl2', { antialias: false, alpha: false, depth: false, stencil: false, powerPreference: 'high-performance', preserveDrawingBuffer: false });
        if (!g) throw new Error('webgl2');
        const parallel=defer&&g.getExtension('KHR_parallel_shader_compile');
        this.c = canvas; this.small = small; this.scale = 1; this.parts = []; this.t = 0;
        const sh = (t, s) => { const o = g.createShader(t); g.shaderSource(o, s); g.compileShader(o); return o; };
        const prog = (vs, fs) => { const p = g.createProgram(), a = sh(g.VERTEX_SHADER, vs), b = sh(g.FRAGMENT_SHADER, fs); g.attachShader(p, a); g.attachShader(p, b); g.linkProgram(p); return { p, a, b, u: {} }; };
        this.P = { stars: prog(STAR_VS, STAR_FS), solid: prog(VS, FS), sky: prog(TRI, SKY), sea: prog(SEAV, SEAF), puff: prog(PUFFV, PUFFF), noise: prog(TRI, NOISEF), dot: prog(DOTV, DOTF), spray: prog(SPRAYV, SPRAYF), glide: prog(GLIDEV, GLIDEF), ink: prog(TRI, INKF), down: prog(TRI, DOWNF), blur: prog(TRI, BLURF), end: prog(TRI, ENDF) };
        this.P.dome=prog(TRI,'#version 300 es\nprecision highp float;\n'+COMMON+radiance);
        this.P.secondary=prog(VS,secondary);
        this.P.shafts=prog(TRI,shafts);
        if(parallel)this.ready=this.waitForPrograms(parallel).then(()=>this.setup(dots));
        else this.setup(dots);
    }
    async waitForPrograms(ext){
        const g=this.g,programs=Object.values(this.P);
        // A LINK_STATUS read can hold the main thread for the entire compile.
        // Defer it while boarding. Fall back to the normal status check if
        // completion queries stall, and never wait for hidden-tab animation.
        const limit=performance.now()+500;
        g.flush();
        while(!document.hidden&&performance.now()<limit&&!g.isContextLost()&&
              programs.some(q=>!g.getProgramParameter(q.p,ext.COMPLETION_STATUS_KHR))){
            await new Promise(resolve=>setTimeout(resolve,4));
        }
    }
    setup(dots){
        const g=this.g;
        for (const [k, q] of Object.entries(this.P)) if (!g.getProgramParameter(q.p, g.LINK_STATUS)) throw new Error(k + ': ' + (g.getShaderInfoLog(q.a) || g.getShaderInfoLog(q.b) || g.getProgramInfoLog(q.p)));
        this.empty = g.createVertexArray(); this.white = this.texture(null); this.fb = {};
        this.storm = this.white;
        this.stormReady = new Promise(resolve => {
            const skyArt = new Image();
            skyArt.onload = () => {
                if (!this.retired && !g.isContextLost()) this.storm = this.texture(skyArt);
                resolve();
            };
            skyArt.onerror = () => resolve(); // the procedural sky still works offline
            skyArt.src = new URL('../../images/sea/cloudbreak.webp', import.meta.url);
        });
        this.makeNoise(); this.makeClouds(); this.makeSea(); this.makeDots(dots);
        this.stars = starField(g);
        this.read = new Uint8Array(4);
        this.lightPositions = new Float32Array(20);
        this.lightColors = new Float32Array(15);
        this.noWave = new Float32Array(4);
        this.noTrack = new Float32Array(3);
        this.trail = g.createTexture();
        g.bindTexture(g.TEXTURE_2D,this.trail);
        g.texStorage2D(g.TEXTURE_2D,1,g.R8,WAKE_SIZE,WAKE_SIZE);
        g.texParameteri(g.TEXTURE_2D,g.TEXTURE_MIN_FILTER,g.LINEAR);
        this.planes = new Float64Array(24);
        this.soft = [];
        // Both bloom shaders always read a single texture on unit zero.
        // Set their samplers once, including when rebuilding after a loss.
        for(const program of [this.P.down,this.P.blur]){
            g.useProgram(program.p);
            g.uniform1i(this.u(program,'uC'),0);
            this.u(program,'uPx');
        }
        this.u(this.P.down,'uFirst');
        for (const name of ['uM', 'uSway', 'uWave', 'uHasTex', 'uPick', 'uGlow', 'uFlash', 'uKeep', 'uAlpha', 'uCloth']) {
            this.u(this.P.solid, name);
            this.u(this.P.secondary, name);
        }
    }
    u(p, n) { return n in p.u ? p.u[n] : (p.u[n] = this.g.getUniformLocation(p.p, n)); }
    use(k, vals = {}) {
        const g = this.g, p = this.P[k]; g.useProgram(p.p); let unit = 0;
        for (const n in vals) {
            const v = vals[n];
            const l = this.u(p, n); if (!l) { if (v && v.tex !== undefined) unit++; continue; }
            if (typeof v === 'number') g.uniform1f(l, v);
            else if (v.tex !== undefined) { g.activeTexture(g.TEXTURE0 + unit); g.bindTexture(g.TEXTURE_2D, v.tex); g.uniform1i(l, unit++); }
            else if (v.length === 16) g.uniformMatrix4fv(l, false, v); else if (v.length === 2) g.uniform2fv(l, v); else if (v.length === 3) g.uniform3fv(l, v); else if (v.length === 4) g.uniform4fv(l, v);
        }
        return p;
    }
    storage(texture, w, h, depth = false) {
        const g = this.g;
        g.bindTexture(g.TEXTURE_2D, texture);
        g.texImage2D(g.TEXTURE_2D, 0, depth ? g.DEPTH_COMPONENT24 : g.RGBA8, w, h, 0,
            depth ? g.DEPTH_COMPONENT : g.RGBA, depth ? g.UNSIGNED_INT : g.UNSIGNED_BYTE, null);
    }
    tex(w, h, f, { mip = false, linear = true, wrap = false } = {}) {
        const g = this.g, t = g.createTexture();
        this.storage(t, w, h, f === 'depth');
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, mip ? g.LINEAR_MIPMAP_LINEAR : linear ? g.LINEAR : g.NEAREST); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAG_FILTER, linear ? g.LINEAR : g.NEAREST);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, wrap ? g.REPEAT : g.CLAMP_TO_EDGE); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, wrap === true ? g.REPEAT : g.CLAMP_TO_EDGE); return t;
    }
    target(colors, depth) {
        const g = this.g, f = g.createFramebuffer(); g.bindFramebuffer(g.FRAMEBUFFER, f);
        colors.forEach((t, i) => g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0 + i, g.TEXTURE_2D, t, 0)); if (depth) g.framebufferTexture2D(g.FRAMEBUFFER, g.DEPTH_ATTACHMENT, g.TEXTURE_2D, depth, 0);
        g.drawBuffers(colors.map((_, i) => g.COLOR_ATTACHMENT0 + i)); return f;
    }
    full() { this.g.bindVertexArray(this.empty); this.g.drawArrays(this.g.TRIANGLES, 0, 3); }
    makeNoise() {
        const g=this.g, n=512;
        this.noise=this.tex(n,n,0,{mip:true,wrap:true});
        this.capillary=this.tex(n,n,0,{mip:true,wrap:true});
        const tiles=[this.noise,this.capillary], f=this.target(tiles);
        g.viewport(0,0,n,n); g.disable(g.DEPTH_TEST);
        this.use('noise'); this.full(); g.deleteFramebuffer(f);
        for(const tile of tiles){
            g.bindTexture(g.TEXTURE_2D,tile);
            g.generateMipmap(g.TEXTURE_2D);
        }
    }
    makeClouds() {
        const g = this.g, W = this.small ? 2048 : 4096, H = this.small ? 640 : 1280; let s = 5; const R = () => (s = s * 16807 % 2147483647) / 2147483647, rr = (a, b) => a + R() * (b - a), out = [];
        const puff = (x, y, r, nx, ny, z) => { const l = Math.max(1, Math.hypot(nx, ny)); out.push(x / 6.28318, y / 1.0472, r, 0, nx / l, ny / l, z, R()); };
        // a tower: heaps stacked upwards, small heads growing out of big ones
        const tower = (az, w, h, z, base = -.02) => {
            const n = Math.round(10 + w * 40);
            for (let i = 0; i < n; i++) {
                const t = Math.pow(R(), 1.25), spread = w * Math.pow(1 - t, .75) * (.55 + .45 * R()), side = R() * 2 - 1, r = rr(.3, .5) * w * (1 - t * .55) * .62;
                const x = az + side * spread + Math.sin(t * 3 + az * 9) * w * .16, y = base + t * h, nx = side * .9, ny = t * 1.1 - .15; puff(x, y, r, nx, ny, z);
                for (let k = 0; k < 9; k++) { const a = rr(-.5, 3.64), rr2 = r * rr(.24, .5); puff(x + Math.cos(a) * r * .86, y + Math.sin(a) * r * .86, rr2, nx * .5 + Math.cos(a) * .7, ny * .5 + Math.sin(a) * .7, z - .012 * R()); if (k % 2) for (let q = 0; q < 4; q++) { const b = a + rr(-.8, .8), r3 = rr2 * rr(.3, .5); puff(x + Math.cos(a) * r * .86 + Math.cos(b) * rr2 * .85, y + Math.sin(a) * r * .86 + Math.sin(b) * rr2 * .85, r3, nx * .3 + Math.cos(b) * .85, ny * .3 + Math.sin(b) * .85, z - .016 * R()); } }
            }
        };
        // leave the sky open around the moon (azimuth 0), frame it with giants
        [[-.98, .36, .62], [-.62, .2, .3], [.86, .3, .5], [1.28, .4, .72], [1.75, .28, .36], [-1.5, .34, .44], [-2.05, .42, .66], [2.35, .36, .5], [-2.62, .3, .34], [2.86, .26, .3], [-3.05, .3, .42]].forEach(([a, w, h], i) => tower(a, w, h, .1 - i * .002));
        for (let i = 0; i < 26; i++) { const a = rr(-3.14, 3.14), near0 = Math.min(1, Math.abs(a) / .7); tower(a, rr(.07, .2) * (.6 + .4 * near0), rr(.03, .13) * (.45 + .55 * near0), -.05 - R() * .08); }
        for (let i = 0; i < 12; i++) { const a = (i % 2 ? 1 : -1) * rr(.45, 3.1), y = rr(.42, .9); for (let k = 0; k < 7; k++) { const dx = rr(-.16, .16); tower(a + dx, .04, .025, .2, y + dx * .1 * (i % 3 - 1)); } }
        const data = new Float32Array(out), n = out.length / 8, b = g.createBuffer(), vao = g.createVertexArray(); g.bindVertexArray(vao); g.bindBuffer(g.ARRAY_BUFFER, b); g.bufferData(g.ARRAY_BUFFER, data, g.STATIC_DRAW);
        [0, 1].forEach(i => { g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 4, g.FLOAT, false, 32, i * 16); g.vertexAttribDivisor(i, 1); });
        this.cloud = this.tex(W, H, 0, { mip: true, wrap: 'x' }); const d = this.tex(W, H, 'depth', { linear: false }), f = this.target([this.cloud], d);
        g.viewport(0, 0, W, H); g.clearColor(0, 0, 0, 0); g.enable(g.DEPTH_TEST); g.depthFunc(g.LESS); g.depthMask(true); g.clearDepth(1); g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
        for (const o of [-1, 0, 1]) { this.use('puff', { uNoise: { tex: this.noise }, uOff: o }); g.bindVertexArray(vao); g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, n); }
        g.deleteFramebuffer(f); g.deleteTexture(d); g.deleteBuffer(b); g.deleteVertexArray(vao); g.bindTexture(g.TEXTURE_2D, this.cloud); g.generateMipmap(g.TEXTURE_2D);
        const an = g.getExtension('EXT_texture_filter_anisotropic'); if (an) { g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 4); }
    }
    makeSea() {
        const g=this.g,A=this.small?150:220,Rn=this.small?90:130;
        // Both grids fit in 16-bit indices (28,820 vertices at most).
        const p=new Float32Array(2*A*(Rn+1)), ix=new Uint16Array(6*A*Rn);
        for(let j=0;j<=Rn;j++){
            const r=j ? .8*Math.pow(3400/.8,(j-1)/(Rn-1)):0;
            for(let i=0;i<A;i++){
                const a=j*A+i,angle=i/A*Math.PI*2;
                p[2*a]=Math.sin(angle)*r;
                p[2*a+1]=Math.cos(angle)*r;
                if(j===Rn)continue;
                const b=j*A+(i+1)%A,k=6*a;
                ix[k]=a;ix[k+1]=a+A;ix[k+2]=b;
                ix[k+3]=b;ix[k+4]=a+A;ix[k+5]=b+A;
            }
        }
        this.seaVao=g.createVertexArray();
        g.bindVertexArray(this.seaVao);
        g.bindBuffer(g.ARRAY_BUFFER,g.createBuffer());
        g.bufferData(g.ARRAY_BUFFER,p,g.STATIC_DRAW);
        g.enableVertexAttribArray(0);
        g.vertexAttribPointer(0,2,g.FLOAT,false,0,0);
        g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,g.createBuffer());
        g.bufferData(g.ELEMENT_ARRAY_BUFFER,ix,g.STATIC_DRAW);
        this.seaN=ix.length;
    }
    makeDots(dots) {
        const g = this.g, n = this.dotN = this.small ? 260 : 460;
        this.dots = dots || new Float32Array(n * 4).map(() => Math.random());
        this.dotVao = g.createVertexArray(); g.bindVertexArray(this.dotVao); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, this.dots, g.STATIC_DRAW); g.enableVertexAttribArray(0); g.vertexAttribPointer(0, 4, g.FLOAT, false, 0, 0);
    }
    /** a picture (canvas, image) as a texture; up() after drawing on the canvas again */
    texture(src) {
        const g = this.g, t = { t: g.createTexture() }; g.bindTexture(g.TEXTURE_2D, t.t);
        t.up = () => {
            // An image requested before a loss can finish after restoration.
            if (this.retired) return;
            g.bindTexture(g.TEXTURE_2D, t.t);
            g.pixelStorei(g.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
            if (src) g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, src);
            else g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, 1, 1, 0, g.RGBA, g.UNSIGNED_BYTE, new Uint8Array([255, 255, 255, 255]));
            g.generateMipmap(g.TEXTURE_2D);
        };
        t.up(); g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR); const an = g.getExtension('EXT_texture_filter_anisotropic'); if (an) g.texParameterf(g.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8); return t;
    }
    mesh(builder) {
        const g=this.g,vao=g.createVertexArray(),buffer=g.createBuffer();
        let indexBuffer=null;
        const {vertices,indices}=indexMesh(new Float32Array(builder.d));
        g.bindVertexArray(vao);
        g.bindBuffer(g.ARRAY_BUFFER,buffer);
        g.bufferData(g.ARRAY_BUFFER,vertices,g.STATIC_DRAW);
        for(const [i,n,o] of [[0,3,0],[1,3,3],[2,2,6],[3,3,8],[4,1,11]]){
            g.enableVertexAttribArray(i);
            g.vertexAttribPointer(i,n,g.FLOAT,false,STRIDE*4,o*4);
        }
        if(indices){
            indexBuffer=g.createBuffer();
            g.bindBuffer(g.ELEMENT_ARRAY_BUFFER,indexBuffer);
            g.bufferData(g.ELEMENT_ARRAY_BUFFER,indices,g.STATIC_DRAW);
        }
        const type=indices&&(indices instanceof Uint16Array?g.UNSIGNED_SHORT:g.UNSIGNED_INT);
        return {vao,buffer,indexBuffer,n:builder.d.length/STRIDE,type,bounds:bounds(vertices)};
    }
    freeMesh({vao,buffer,indexBuffer}){
        this.g.deleteVertexArray(vao);
        this.g.deleteBuffer(buffer);
        if(indexBuffer)this.g.deleteBuffer(indexBuffer);
    }
    size() {
        // Layout is independent of the internal resolution. Reuse the CSS
        // size between resizes, but still follow DPR and adaptive scale.
        const g = this.g, r = this.displaySize ??= this.c.getBoundingClientRect();
        const dpr = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3600000 / Math.max(1, r.width * r.height)));
        const W = Math.max(2, Math.round(r.width * dpr)), H = Math.max(2, Math.round(r.height * dpr));
        const w = Math.max(2, Math.round(W * this.scale)), h = Math.max(2, Math.round(H * this.scale));
        // Updating either canvas attribute resets the entire drawing buffer.
        // Internal resolution changes only need storage on the existing targets.
        if (this.c.width !== W) this.c.width = W;
        if (this.c.height !== H) this.c.height = H;
        this.dpr = dpr;
        if (this.w === w && this.h === h) return;
        this.w = w;
        this.h = h;
        const F = this.fb;
        if (F.F) {
            g.bindFramebuffer(g.FRAMEBUFFER, null);
            this.storage(F.col, w, h);
            this.storage(F.id, w, h);
            this.storage(F.dep, w, h, true);
            this.storage(F.ink, w, h);
            for (const b of this.bl) {
                const bw = Math.max(2, Math.round(w / b.k)), bh = Math.max(2, Math.round(h / b.k));
                if (b.w === bw && b.h === bh) continue;
                this.storage(b.a, bw, bh);
                this.storage(b.b, bw, bh);
                b.w = bw;
                b.h = bh;
            }
            return;
        }
        F.col = this.tex(w, h);
        F.id = this.tex(w, h, 0, { linear: false });
        F.dep = this.tex(w, h, 'depth', { linear: false });
        F.ink = this.tex(w, h);
        F.F = this.target([F.col, F.id], F.dep);
        F.FC = this.target([F.col], F.dep);
        F.FI = this.target([F.ink]);
        this.bl = [4, 10, 24].map(k => {
            const bw = Math.max(2, Math.round(w / k)), bh = Math.max(2, Math.round(h / k));
            const a = F['b' + k] = this.tex(bw, bh), b = F['c' + k] = this.tex(bw, bh);
            const fa = F['fa' + k] = this.target([a]), fb = F['fb' + k] = this.target([b]);
            return { k, w: bw, h: bh, a, b, fa, fb };
        });
    }
    /** what is under this point of the page (css px)? returns the pick number */
    // One readback for the entire fingertip. Empty water and noninteractive
    // hull planks cannot mask a nearby thin object such as a guitar neck.
    pick(x,y,radius=0,ignore=0,hit=null){
        if(hit){hit.surface=null;hit.behind=null;hit.gap=Infinity;}
        if(!this.w)return 0;
        const g=this.g,r=this.c.getBoundingClientRect(),scale=this.w/r.width;
        if(!r.width||!r.height||x<r.left||x>r.right||y<r.top||y>r.bottom)return 0;
        const px=Math.min(this.w-1,Math.floor((x-r.left)*scale));
        const py=Math.max(0,this.h-1-Math.floor((y-r.top)*this.h/r.height));
        const n=Math.ceil(radius*scale),x0=Math.max(0,px-n),y0=Math.max(0,py-n);
        const w=Math.min(this.w,px+n+1)-x0,h=Math.min(this.h,py+n+1)-y0;
        if(w<1||h<1)return 0;
        if(this.read.length<4*w*h)this.read=new Uint8Array(4*w*h);
        g.bindFramebuffer(g.FRAMEBUFFER,this.fb.F);
        g.readBuffer(g.COLOR_ATTACHMENT1);
        g.readPixels(x0,y0,w,h,g.RGBA,g.UNSIGNED_BYTE,this.read);
        g.readBuffer(g.COLOR_ATTACHMENT0);
        let best=n*n+1,id=0;
        for(let j=0;j<h;j++)for(let i=0;i<w;i++){
            const candidate=this.read[4*(j*w+i)+3];
            if(!candidate||candidate===ignore)continue;
            const d=(i+x0-px)**2+(j+y0-py)**2;
            if(d<best){best=d;id=candidate;}
        }
        if(hit){
            // The centre can be open water even when a nearby control is
            // inside the thumb's search radius. Keep both from this read.
            hit.gap=id?Math.sqrt(best)/scale:Infinity;
            hit[id?'behind':'surface']=sampleSurface(this.read,4*((py-y0)*w+px-x0),px,py,this.w,this.h);
        }
        return id;
    }
    // Maintain draw order and pick IDs. Reuse uniforms only within one pass,
    // since animated parts may have changed since the previous frame.
    drawPart(q, last, u = this.P.solid.u) {
        const g = this.g;
        g.uniformMatrix4fv(u.uM, false, q.m);
        if (!last || q.sway !== last.sway) g.uniform4fv(u.uSway, q.sway || this.noWave);
        if (!last || q.wave !== last.wave) g.uniform4fv(u.uWave, q.wave || this.noWave);
        if (!last || q.tex !== last.tex) g.uniform1f(u.uHasTex, q.tex?.portal ? 2 : q.tex ? 1 : 0);
        if (q.tex && q.tex !== last?.tex) g.bindTexture(g.TEXTURE_2D, q.tex.t);
        if (!last || q.pick !== last.pick) g.uniform1f(u.uPick, q.pick || 0);
        if (!last || q.glow !== last.glow) g.uniform1f(u.uGlow, q.glow || 0);
        if (!last || q.flash !== last.flash) g.uniform1f(u.uFlash, q.flash || 0);
        if (!last || q.keep !== last.keep) g.uniform1f(u.uKeep, q.keep || 0);
        if (!last || q.alpha !== last.alpha) g.uniform1f(u.uAlpha, q.alpha || 1);
        if (!last || q.cloth !== last.cloth) g.uniform1f(u.uCloth, q.cloth || 0);
        g.bindVertexArray(q.g.vao);
        if(q.g.type)g.drawElements(g.TRIANGLES,q.g.n,q.g.type,0);
        else g.drawArrays(g.TRIANGLES,0,q.g.n);
    }
    // Lazy, reusable, offscreen targets. Nothing here shares the ID/depth
    // pair used by picking, and no colour buffer needs CPU readback.
    layer(name,w,h,depth=false){
        let f=this.fb[name];
        if(!f){
            const color=this.tex(w,h,0,{wrap:name==='dome'?'x':false});
            const z=depth?this.tex(w,h,'depth',{linear:false}):null;
            f=this.fb[name]={color,z,w,h,frame:this.target([color],z)};
        }else if(f.w!==w||f.h!==h){
            this.storage(f.color,w,h);
            if(f.z)this.storage(f.z,w,h,true);
            f.w=w; f.h=h;
        }
        this.g.bindFramebuffer(this.g.FRAMEBUFFER,f.frame);
        this.g.viewport(0,0,w,h);
        return f;
    }
    sunlight(S,sky,vp,marine){
        const g=this.g, {pal,cam,hull}=S;
        const white=this.white.t;
        const light={uOutdoors:0,uShadowStep:[0,0],uDome:{tex:white},uShadeMap:{tex:white}};
        if(!hull&&!S.shoal)return light;
        light.uOutdoors=1;
        // Refresh on a new sun angle / palette or after a small interval.
        // Use encoded HDR skylight even on integrated mobile GPUs.
        const old=this.probe;
        if(!old||Math.abs(old.t-S.t)>.18||Math.abs(old.n-pal.night)>.012||
            V.dot(old.L,pal.L)<.99998||old.storm!==this.storm){
            this.layer('dome',512,128);
            g.disable(g.DEPTH_TEST);
            this.use('dome',{...sky,uMoonR:pal.moonR,uMarine:marine});
            this.full();
            this.probe={t:S.t,n:pal.night,L:pal.L,storm:this.storm};
        }
        light.uDome.tex=this.fb.dome.color;
        g.enable(g.DEPTH_TEST);g.depthFunc(g.LEQUAL);g.depthMask(true);
        g.clearColor(0,0,0,0);g.clearDepth(1);
        const cheap=this.small||this.scale<.8;
        const pass=(matrix,mirror)=>{
            g.clear(g.COLOR_BUFFER_BIT|g.DEPTH_BUFFER_BIT);
            const p=this.use('secondary',{uTex:{tex:white},uVP:matrix,uT:S.t,
                uWind:S.still?0:S.t,uMirror:mirror?1:0,uShade:pal.shade,uSun:pal.sun,uL:pal.L,uHorF:pal.horF});
            clipPlanes(matrix,this.planes);
            let last=null;
            for(const q of S.shoal?.port.pieces??this.parts){
                if(q.hide||q.alpha)continue;
                if(mirror){
                    if(!S.shoal && !q.reflect && q.key!=='frog' && q.key!=='yusulga' && q.key!=='giant' &&
                        q.key!=='snobs' && !(q.on===hull&&q.key==='me'))continue;
                }else if(q.on!==hull)continue;
                if(outside(this.planes,q))continue;
                this.drawPart(q,last,p.u);
                last=q;
            }
            if(mirror){
                S.shoal?.swim(matrix,cam,true);
                S.shoaling?.bodies(matrix,cam,true);
            }
        };
        const centre=[S.ships[0],4,S.ships[1]];
        if(S.shipSizes[0]>0&&V.len(V.sub(cam.eye,centre))<205){
            const size=cheap?320:512;
            const depth=this.layer('shade',size,size,true);
            const view=M.look(V.add(centre,V.mul(pal.L,51)),centre);
            light.uShadowVP=M.mul(M.ortho(21,1,101),view);
            light.uShadowStep=[1/size,1/size];
            light.uShadeMap.tex=depth.z;
            pass(light.uShadowVP,false);
        }
        const scale=Math.min(.48,(cheap?400:720)/Math.max(this.w,this.h));
        this.layer('mirror',Math.max(2,Math.round(this.w*scale)),Math.max(2,Math.round(this.h*scale)),true);
        pass(M.mul(vp,M.s(1,-1,1)),true);
        return light;
    }
    film(S,vp,near,far){
        const {pal}=S;
        const film={uCinema:S.hull||S.shoal?1:0,uHour:pal.night,uZ:[near,far],
            uDepth:{tex:this.fb.dep},uIds:{tex:this.fb.id},uShafts:{tex:this.white.t},
            uRays:0,uTint:pal.moon,uTravel:this.noTrack};
        if(!S.hull&&!S.shoal)return film;
        const sun=M.pt(vp,V.add(S.cam.eye,V.mul(pal.L,2000)));
        const edge=Math.max(Math.abs(sun[0]),Math.abs(sun[1]));
        if(sun[3]>0&&edge<1.14){
            const f=this.layer('shafts',Math.max(2,this.w>>2),Math.max(2,this.h>>2));
            this.use('shafts',{uSource:[sun[0]*.5+.5,sun[1]*.5+.5],uAspect:[this.w/this.h,1],
                uScene:{tex:this.fb.col},uDepth:{tex:this.fb.dep}});
            this.full();
            film.uShafts.tex=f.color;
            film.uRays=Math.min(1,(1.14-edge)*5)*(.39-.16*Math.max(0,pal.night-1)*5);
        }
        if(!S.still&&S.speed>7){
            const shutter=Math.min(1.8,(S.speed-7)*.118);
            const x=-S.ships[3]*shutter,z=-S.ships[2]*shutter;
            film.uTravel=[vp[0]*x+vp[8]*z,vp[1]*x+vp[9]*z,vp[3]*x+vp[11]*z];
        }
        return film;
    }
    bloom(w,h){
        const g=this.g,{down,blur}=this.P;
        // All levels use the same fullscreen triangle. Only the source,
        // target and sample spacing change between horizontal/vertical taps.
        g.bindVertexArray(this.empty);
        g.activeTexture(g.TEXTURE0);
        let src=this.fb.ink;
        for(let i=0;i<this.bl.length;i++){
            const b=this.bl[i],scale=i?1:1.4;
            g.viewport(0,0,b.w,b.h);
            g.bindFramebuffer(g.FRAMEBUFFER,b.fa);
            g.useProgram(down.p);
            g.bindTexture(g.TEXTURE_2D,src);
            g.uniform2f(down.u.uPx,1.4/w*scale,1.4/h*scale);
            g.uniform1f(down.u.uFirst,i?0:1);
            g.drawArrays(g.TRIANGLES,0,3);
            g.useProgram(blur.p);
            for(let k=0;k<2;k++){
                g.bindFramebuffer(g.FRAMEBUFFER,b.fb);
                g.bindTexture(g.TEXTURE_2D,b.a);
                g.uniform2f(blur.u.uPx,1.2/b.w,0);
                g.drawArrays(g.TRIANGLES,0,3);
                g.bindFramebuffer(g.FRAMEBUFFER,b.fa);
                g.bindTexture(g.TEXTURE_2D,b.b);
                g.uniform2f(blur.u.uPx,0,1.2/b.h);
                g.drawArrays(g.TRIANGLES,0,3);
            }
            src=b.a;w=b.w;h=b.h;
        }
    }
    draw(S) {
        this.size(); const g = this.g, { cam, pal } = S, w = this.w, h = this.h, near = S.clip || (S.walk ? .045 : .3), far = 4200, VP = M.mul(M.persp(cam.fov, w / h, near, far, cam.ox || 0, cam.oy || 0), M.look(cam.eye, V.add(cam.eye, cam.dir), cam.up || [0, 1, 0])); this.VP = VP;
        const ev=S.omen, effects=ev?.sky || this.noWave, pod=ev?.whales;
        // Keep the route effect clock independent of the sea, so a paused
        // voyage or a photograph can hold both at their original phase.
        const elapsed=S.elapsed??S.t;
        const route=S.still ? null : S.marine;
        const marine=route ? (route[3]==null ? [route[0],route[1],route[2],elapsed] : route) : this.noWave;
        const weather={uSkyEvent:effects,uMarine:marine,uAxis:ev?.axis || [0,1],uEventTime:ev?.age || 0};
        const breaker=[ev?.breaker || 0, ev?.range || 0];
        const opening=Math.max(.65*marine[0],.5*marine[1])*Math.min(1,pal.night);
        const stormMix = this.storm === this.white ? 0 : 1 - .81 * Math.max(...effects,opening);
        const track=S.wake?.mask(S.ships,S.go,VP);
        if(track&&(this.track!==track.field||this.painted!==track.painted)){
            g.bindTexture(g.TEXTURE_2D,this.trail);
            g.texSubImage2D(g.TEXTURE_2D,0,0,0,WAKE_SIZE,WAKE_SIZE,g.RED,g.UNSIGNED_BYTE,track.field);
            this.track=track.field;
            this.painted=track.painted;
        }
        const N = { tex: this.noise }, C = { tex: this.cloud }, sky = { uCloud: C, uNoise: N, uStorm: {tex:this.storm.t}, uStormMix:stormMix, uTop: pal.top, uMid: pal.mid, uLow: pal.low, uHorF: pal.horF, uHorB: pal.horB, uMoonCol: pal.moon, uL: pal.L, uT: S.t, uNight: pal.night, uEye: cam.eye, uGiant:S.giant, uFogK: pal.fog };
        g.disable(g.BLEND); g.disable(g.CULL_FACE);
        const lighting=this.sunlight(S,sky,VP,marine);
        g.enable(g.DEPTH_TEST); g.depthFunc(g.LEQUAL); g.depthMask(true); g.bindFramebuffer(g.FRAMEBUFFER, this.fb.F); g.viewport(0, 0, w, h); g.clearDepth(1); g.clear(g.DEPTH_BUFFER_BIT);
        // things
        const p = this.use('solid', { ...sky, uWind: S.still ? 0 : S.t, uTex: { tex: this.white.t }, uWalk:S.indoor?2:S.walk?1:0, uStreet:{tex:S.street?.t || this.white.t}, ...lighting, uVP: VP, uShade: pal.shade, uSun: pal.sun, uInk: pal.ink, uAlpha: 1 });
        const pl = this.lightPositions, pc = this.lightColors;
        pl.fill(0);
        pc.fill(0);
        for (let i = 0; i < Math.min(S.lights?.length || 0, 5); i++) {
            const l = S.lights[i];
            pl.set(l.p, 4 * i);
            pl[4 * i + 3] = l.r;
            pc.set(l.c, 3 * i);
        }
        g.uniform4fv(this.u(p, 'uPL[0]'), pl);
        g.uniform3fv(this.u(p, 'uPC[0]'), pc);
        g.activeTexture(g.TEXTURE3);
        const soft = this.soft;
        soft.length = 0;
        clipPlanes(VP,this.planes);
        let last = null;
        for (const q of S.port?.pieces ?? this.parts) {
            if (q.hide || outside(this.planes,q)) continue;
            if (q.alpha) soft.push(q);
            else {
                this.drawPart(q, last);
                last = q;
            }
        }
        S.shoal?.swim(VP,cam);
        S.shoaling?.bodies(VP,cam);
        // The reverse shot faces the coast. Keep the buildings front-lit,
        // and move the sky and its reflected light to the far headland.
        if(S.port&&!S.shoal)sky.uL=V.norm(S.walk?[-.46,.29,.86]:[-.36,.17,.92]);
        // sea, then the sky behind everything
        const sp = this.use('sea', {
            ...sky, ...weather, ...lighting, uCapillary:{tex:this.capillary},
            uPixel:[1/w,1/h], uMirrorMap:{tex:this.fb.mirror?.color||this.white.t},
            uBio:ev?.bio || 0, uBreaker:breaker, uPodActive:pod?1:0,
            uVP:VP, uGo:S.go, uSea:pal.sea, uSeaA:pal.seaA, uSeaB:pal.seaB, uSeaC:pal.seaC,
            uRipple:S.ripple||this.noWave, uWake:track?.offset||this.noTrack, uTrail:{tex:this.trail},
            uMoonR:pal.moonR, uWarm:S.warm, uStrand:S.strand||this.noWave, uVort:S.vortex || [0,0,1,0]
        });
        if(pod)g.uniform4fv(this.u(sp,'uPod[0]'),ev.wakes);
        g.uniform4fv(this.u(sp, 'uShip[0]'), S.ships); g.uniform4fv(this.u(sp, 'uShipS[0]'), S.shipSizes); g.bindVertexArray(this.seaVao); g.drawElements(g.TRIANGLES, this.seaN, g.UNSIGNED_SHORT, 0);
        g.depthMask(false);
        this.use('sky', {
            ...sky, ...weather, uStarMap:{tex:(ev?.art || this.white).t}, uStarHeight:w>h ? .285 : .406,
            uIVP:M.inv(VP), uShoot:S.meteor ? S.shoot || 0 : 0, ...S.meteor, uMoonR:pal.moonR
        });
        this.full();
        if(S.preview){
            // GPU-only copy, at the current adaptive resolution. Do not run
            // the ink, bloom or colour grade twice on the same image.
            const dst=S.preview;
            g.bindTexture(g.TEXTURE_2D,dst.t);
            if(dst.w!==w||dst.h!==h){
                g.copyTexImage2D(g.TEXTURE_2D,0,g.RGBA8,0,0,w,h,0);
                dst.w=w;dst.h=h;
            }else g.copyTexSubImage2D(g.TEXTURE_2D,0,0,0,0,0,w,h);
            return;
        }
        // light, ghosts, petals
        g.bindFramebuffer(g.FRAMEBUFFER, this.fb.FC); g.enable(g.BLEND); g.blendFuncSeparate(g.SRC_ALPHA, g.ONE, g.ZERO, g.ONE);
        if (soft.length) {
            this.use('solid');
            g.activeTexture(g.TEXTURE3);
            for (let i = 0; i < soft.length; i++) this.drawPart(soft[i], soft[i - 1]);
        }
        S.shoal?.draw(this,VP,cam);
        S.shoaling?.draw(this,VP,cam);
        S.moonlight?.draw(this,VP,cam);
        S.partingLight?.draw(this,VP,cam);
        S.signature?.draw(this,VP,cam);
        if(S.bird){
            const {ray,dx,dy,time}=S.bird;
            this.use('stars',{uVP:VP,uEye:cam.eye,uRay:ray,uDx:dx,uDy:dy,uAge:S.still?2.5:elapsed-time});
            g.bindVertexArray(this.stars.vao);
            g.drawArraysInstanced(g.TRIANGLE_STRIP,0,4,this.stars.count);
        }
        if(S.glides){
            const glide=this.use('glide',{uVP:VP,uEye:cam.eye,uT:S.t,uPx:h/Math.tan(cam.fov/2),
                uGo:S.go,uSea:pal.sea,uNight:pal.night});
            g.uniform4fv(this.u(glide,'uLaunch[0]'),S.glides);
            g.bindVertexArray(this.dotVao);
            g.drawArraysInstanced(g.POINTS,0,72,S.glides.length/8);
        }
        g.blendFuncSeparate(g.SRC_ALPHA, g.ONE_MINUS_SRC_ALPHA, g.ONE, g.ONE); this.use('dot', { uVP: VP, uEye: cam.eye, uT: S.t, uGo: S.go, uPx: h / Math.tan(cam.fov / 2), uMoonCol: pal.moon, uLow: pal.low, uDotA:(S.dots??1)*(1-effects[2]) }); g.bindVertexArray(this.dotVao); g.drawArrays(g.POINTS, 0, this.dotN);
        const spray=S.spray!==false && Math.hypot(cam.eye[0]-S.ships[0],cam.eye[2]-S.ships[1]) < 156;
        if (!S.still && (spray||breaker[0]>0||pod)) {
            const drops=this.use('spray', {uVP:VP,uEye:cam.eye,uT:S.t,uPx:h/Math.tan(cam.fov/2),
                uGo:S.go,uSea:pal.sea,uHull:S.ships.slice(0,4),uBowSpeed:S.bowSpeed??0,uMoonCol:pal.moon,uBreaker:[0,0],uSpout:this.noWave});
            g.bindVertexArray(this.dotVao);
            if(spray)g.drawArrays(g.POINTS,0,this.dotN);
            if(breaker[0]>0){
                g.uniform2fv(this.u(drops,'uBreaker'),breaker);
                g.drawArrays(g.POINTS,0,this.dotN);
            }else if(pod){
                for(let i=0;i<12;i+=4){
                    if(ev.wakes[i+3]<.08)continue;
                    g.uniform4fv(this.u(drops,'uSpout'),ev.wakes,i,4);
                    g.drawArrays(g.POINTS,0,Math.floor(this.dotN*.4));
                }
            }
        }
        g.disable(g.BLEND); g.disable(g.DEPTH_TEST);
        // ink, glow, grade
        g.bindFramebuffer(g.FRAMEBUFFER, this.fb.FI); this.use('ink', { uC: { tex: this.fb.col }, uI: { tex: this.fb.id }, uD: { tex: this.fb.dep }, uNoise: N, uPx: [1 / w, 1 / h], uInk: pal.ink, uLine: S.walk?Math.max(.48,h/1450):Math.max(.8, h / 900), uZ: [near, far] }); this.full();
        this.bloom(w,h);
        const finish=this.film(S,VP,near,far);
        g.bindFramebuffer(g.FRAMEBUFFER, null); g.viewport(0, 0, this.c.width, this.c.height); this.use('end', { ...finish, uRain:effects[2], uC: { tex: this.fb.ink }, uB0: { tex: this.bl[0].a }, uB1: { tex: this.bl[1].a }, uB2: { tex: this.bl[2].a }, uPx: [1 / w, 1 / h], uT: S.t, uTopG: pal.mid, uFade: S.fade || 0, uFadeC: S.fadeC || [1, 1, 1] }); this.full();
    }
}
