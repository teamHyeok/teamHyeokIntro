// A half-equirectangular radiance probe. RGBM keeps sun values up to 8 on
// WebGL2 devices without floating-point colour attachments. All three time
// palettes use the same horizon, painted sky and procedural cloud field.
export const radiance = `
in vec2 v;
out vec4 encoded;
uniform float uMoonR;
void main(){
  float az=(v.x-.5)*6.2831853, el=v.y*1.5707963;
  vec3 ray=vec3(sin(az)*cos(el),sin(el),-cos(az)*cos(el));
  vec3 base=cloudbreak(ray,skyGrad(ray),1.);
  vec4 cloud=cloudAt(ray,1.5);
  float edge=max(length(ray-uL)-.68*uMoonR,0.);
  float night=smoothstep(1.,1.2,uNight);
  vec3 light=mix(base,cloud.rgb,cloud.a);
  vec3 sun=uMoonCol*mix(vec3(1.,.74,.49),vec3(.55,.76,1.),night);
  float direct=4.8*exp(-edge*edge*350.)+.86*exp(-edge*8.);
  vec3 hdr=light*light+sun*direct*(1.-.83*cloud.a)*(1.-.64*night);
  float mult=ceil(max(.001,max(hdr.r,max(hdr.g,hdr.b)))*31.875)/255.;
  encoded=vec4(hdr/(8.*mult),mult);
}`;

export const illumination = `
uniform sampler2D uDome;
uniform highp sampler2D uShadeMap;
uniform mat4 uShadowVP;
uniform vec2 uShadowStep;
uniform float uOutdoors;
vec3 probe(vec3 ray){
  vec2 uv=vec2(.5+atan(ray.x,-ray.z)*.15915494,asin(clamp(ray.y,0.,1.))*.63662);
  vec4 m=textureLod(uDome,uv,0.);
  return m.rgb*(8.*m.a);
}
// Taps follow a disk in sunlight space. Contact shadows stay narrow while
// shadow edges cast further from the deck feather out.
float penumbra(vec3 pos){
  if(uShadowStep.x==0.)return 0.;
  vec3 p=(uShadowVP*vec4(pos,1.)).xyz*.5+.5;
  float limit=max(abs(p.x-.5),abs(p.y-.5));
  if(limit>=.5||p.z<=0.||p.z>=1.)return 0.;
  float bias=.0012;
  float gap=p.z-textureLod(uShadeMap,p.xy,0.).r;
  float z=p.z-bias;
  vec2 px=uShadowStep*(1.12+min(1.5,max(gap,0.)*6.));
  float block=step(bias,gap)*2.;
  const vec2 disc[6]=vec2[6](vec2(1.,.07),vec2(.41,.88),vec2(-.59,.79),
    vec2(-1.,-.07),vec2(-.41,-.88),vec2(.59,-.79));
  for(int i=0;i<6;i++)block+=step(textureLod(uShadeMap,p.xy+px*disc[i],0.).r,z);
  return block*.125*(1.-smoothstep(.41,.5,limit));
}`;

// Reuse the actual moving sails, rig and wave-deformed meshes for both
// passes. Alpha-tested fabric and signs keep their silhouettes in the water.
export const secondary = `#version 300 es
precision highp float;
in vec3 vP,vN,vC;
in vec2 vU;
uniform float uMirror,uHasTex;
uniform vec3 uL,uShade,uSun,uHorF;
uniform sampler2D uTex;
out vec4 result;
void main(){
  if(uMirror>.5&&vP.y<0.)discard;
  vec3 c=vC;
  if(uHasTex>.5){
    vec4 a=texture(uTex,vU);
    if(a.a<.5)discard;
    c*=a.rgb;
  }
  float key=.14+.74*smoothstep(-.35,.78,dot(normalize(vN),uL));
  result=vec4(c*mix(uShade,uSun,key)+uHorF*.046,1.);
}`;

// Depth-occluded light shafts, integrated at quarter resolution. A stable
// subpixel offset breaks up the rings from the short sample count.
export const shafts = `#version 300 es
precision highp float;
in vec2 v;
uniform vec2 uSource,uAspect;
uniform highp sampler2D uDepth;
uniform sampler2D uScene;
out vec4 outLight;
void main(){
  vec2 reach=uSource-v;
  float radius=length(reach*uAspect);
  float offset=fract(52.982*fract(dot(gl_FragCoord.xy,vec2(.06711056,.00583715))));
  float amount=0.;
  for(int i=0;i<12;i++){
    float u=(float(i)+offset)/12.;
    vec2 p=v+reach*u*.89;
    float sky=step(.999988,texture(uDepth,p).r);
    vec3 c=texture(uScene,p).rgb;
    float bright=dot(c,vec3(.28,.56,.16));
    amount+=sky*smoothstep(.36,.98,bright)*(1.-.68*u);
  }
  float falloff=exp(-radius*2.9)*(1.-smoothstep(.78,1.3,radius));
  outLight=vec4(vec3(amount*falloff*.125),1.);
}`;

export const develop = `
uniform highp sampler2D uDepth;
uniform sampler2D uIds,uShafts;
uniform vec2 uZ;
uniform vec3 uTravel,uTint;
uniform float uRays,uHour,uCinema;
vec3 expose(vec3 x,vec2 uv){
  if(uCinema<.5)return x;
  float depth=texture(uDepth,uv).r;
  float invZ=(1.-depth)/uZ.x+depth/uZ.y;
  // Project a short shutter interval along the actual course. Only the
  // water moves through the shutter. No trails on the deck, signs or UI.
  if(dot(uTravel,uTravel)>0.&&abs(texture(uIds,uv).b*255.-1.)<.4){
    vec2 motion=(uTravel.xy-(uv*2.-1.)*uTravel.z)*invZ*.5;
    motion*=min(1.,.028/max(.00001,length(motion)));
    vec3 sum=x*2.;
    float total=2.;
    for(int k=-2;k<=2;k++){
      if(k==0)continue;
      vec2 q=uv+motion*(float(k)*.42);
      float mask=1.-step(.4,abs(texture(uIds,q).b*255.-1.));
      sum+=texture(uC,q).rgb*mask;
      total+=mask;
    }
    x=sum/total;
  }
  float midnight=smoothstep(1.,1.2,uHour);
  float dusk=smoothstep(.15,1.,uHour)*(1.-midnight);
  if(uRays>0.){
    float shaft=texture(uShafts,uv).r*uRays*(1.-smoothstep(.012,.095,invZ));
    x+=uTint*shaft*(1.-.82*x);
  }
  // Split-tone the toe and shoulder, retaining the luminance of the
  // highlights so that the white crest and the ivory moon keep detail.
  float l=clamp(dot(x,vec3(.23,.67,.1)),0.,1.);
  vec3 shadow=mix(vec3(-.012,.022,.034),vec3(.012,.005,.04),midnight);
  vec3 warm=mix(vec3(.042,.009,-.023),vec3(.079,.012,-.042),dusk);
  warm=mix(warm,vec3(-.014,.026,.053),midnight);
  x+=4.*l*(1.-l)*mix(shadow,warm,smoothstep(.21,.82,l));
  return x;
}`;
