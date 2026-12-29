/** A ray, built in metres. The mantle, two rolled cephalic lobes, eyes and
 * whip share one deforming surface shader, even on the smallest companions. */
import { Builder } from './geom.js';

const pi=Math.PI;
const curve=(n,f)=>Array.from({length:n+1},(_,i)=>f(i/n));
const cyan=[.25,1.61,1.97],gold=[1.92,1.51,.72],pearl=[1.44,1.87,2];
function ray(){
    const b=new Builder();
    // The leading edge sweeps back behind the eyes. A short cambered
    // section at each tip closes the upper and lower surfaces together.
    function point(u,v,face){
        const x=2*u-1,a=Math.abs(x);
        const front=5-5.1*a**1.7+1.8*a**5;
        const back=-7.2+7.2*a**.71+1.7*a**5;
        const z=front+(back-front)*v;
        const depth=Math.sqrt(Math.max(0,4*v*(1-v)))*(1-a)**.61;
        const y=depth*(face*(.57+1.06*Math.exp(-17*a*a))+.26)-.31*v+.31*a;
        return [15*x,y,z];
    }
    for(const face of [1,-1]){
        b.grid((u,v)=>point(u,v,face),54,28,{
            flip:face,
            // The third colour channel also distinguishes the decorated
            // membrane from the eyes, skin folds and whip in the material.
            col:()=>[face,0,-1]
        });
        for(const side of [-1,1]){
            const at=(a,v)=>point(.5+side*a*.5,v,face);
            b.col(face===1?cyan:gold).tube(curve(36,u=>at(u,.004)),u=>.034+.058*u,6);
            b.col(cyan).tube(curve(36,u=>at(u,.992)),.071,5);
        }
    }
    for(const side of [-1,1]){
        // A ribbon curls into a short horn on either side of the mouth.
        b.push().sc(side,1,1);
        b.grid((u,v)=>{
            const a=(-.25+v*(1.23+.45*u))*pi;
            const r=.75-.44*u;
            return [1.87+.54*Math.sin(pi*u)+r*Math.cos(a),.12+.88*u*u+r*Math.sin(a),3.82+3.65*u];
        },12,12,{col:(u,v)=>v<.09||v>.91||u>.91?gold:v<.56?'#18648d':'#89e5ec'});
        b.col('#134675').ball(2.53,.12,4.01,.79,.76,.88,13);
        b.col(gold).ball(2.74,.16,4.57,.52,.54,.45,12);
        b.col('#081b42').ball(2.74,.18,4.66,.4,.45,.45,12);
        b.col(pearl).ball(2.67,.33,5.063,.112,.14,.09,8);
        for(let i=0;i<5;i++){
            const z=1.9-.61*i;
            b.col('#226089').tube(curve(9,u=>[.62+u*(1.88-.14*i),-1.36+.46*u*u+.04*i,z-.35*Math.sin(pi*u)]),.073,5);
        }
        b.pop();
    }
    b.col('#102450').tube(curve(19,u=>[(u-.5)*3.24,-.14+.18*Math.sin(pi*u),4.99-.13*(2*u-1)**2]),.11,6);
    b.col('#12629a').grid((u,v)=>[(2*v-1)*.17*Math.sin(u*pi),2.6*u**1.8,-3.5-3.92*u],8,2);
    b.col(cyan).tube(curve(36,u=>[0,-.25,-5.7-u*13.2]),u=>.26-.22*u,8);
    b.col(gold).ball(0,-.25,-18.9,.17,.2,.5,9);
    return b;
}

const vertex=`#version 300 es
layout(location=0) in vec3 pos;
layout(location=1) in vec3 normal;
layout(location=2) in vec2 uv;
layout(location=3) in vec3 ink;
uniform mat4 vp,model;
uniform float phase;
out vec3 N,P,C;
out vec2 U;
void main(){
    vec3 p=pos,n=normal;
    float x=abs(p.x)/15.;
    float k=smoothstep(.135,1.32,x);
    float a=phase-2.42*x+.074*(p.z-1.7);
    float bend=sin(a);
    p.y+=k*8.*bend;
    p.x*=1.-k*.115*bend*bend;
    float s=clamp((x-.135)/1.185,0.,1.);
    float slope=(6.*s*(1.-s)/1.185*bend-k*2.42*cos(a))*8./15.;
    n.x-=sign(p.x)*slope*n.y;
    n.z-=.59*k*cos(a)*n.y;
    float tail=smoothstep(6.,19.,-p.z);
    p.x+=tail*3.1*sin(phase*.82+p.z*.28);
    p.y+=tail*1.73*cos(phase+p.z*.23);
    N=mat3(model)*n; P=(model*vec4(p,1.)).xyz; C=ink; U=uv;
    gl_Position=vp*vec4(P,1.);
}`;
const fragment=`#version 300 es
precision highp float;
in vec3 N,P,C;
in vec2 U;
uniform vec3 eye;
uniform bool mirror;
uniform float phase;
layout(location=0) out vec4 colour;
layout(location=1) out vec4 edge;
float line(float d,float w){
    float a=max(.0005,fwidth(d));
    return 1.-smoothstep(w-a,w+a,abs(d));
}
void main(){
    if(mirror&&P.y<0.)discard;
    vec3 n=normalize(N),v=normalize(eye-P);
    if(dot(v,n)<0.) n=-n;
    float rim=pow(1.-max(0.,dot(v,n)),2.4);
    float glow=0.;
    vec3 c=C;
    if(c.b<0.){
        float x=abs(U.x*2.-1.), y=U.y;
        // Pearl belly, indigo flanks and gold contour inlay. All marks
        // travel with the skin, including the constellations on the back.
        vec3 dark=vec3(.022,.071,.233);
        vec3 turquoise=vec3(.042,.76,.87);
        float lane=y-.09*cos(6.6*x)-.18*x;
        float stripe=sin(lane*19.+x*8.5+sin(13.*x)*.45);
        c=mix(dark,vec3(.085,.32,.57),.44+.25*stripe+.26*x);
        float root=.32-.15*cos(5.4*y)+.21*y;
        float belly=1.-smoothstep(root-.11,root+.04,x);
        if(C.r<0.)c=mix(c,mix(vec3(.42,.73,.94),vec3(.98,.96,.89),1.-y),belly);
        c=mix(c,turquoise,.83*smoothstep(.59,.95,x)+.14*stripe);
        float scroll=.32+.11*cos(11.*x)+.11*x;
        float curve=line(y-scroll,.012)*smoothstep(.16,.36,x);
        float lace=line(y-scroll-.073,.006)*smoothstep(.22,.36,x);
        float margin=line(y-.069,.01)+line(y-.913,.012);
        vec2 q=vec2(2.1*x,(y-.42)*.89);
        float star=line(sqrt(q.x)+sqrt(abs(q.y))-.54,.037);
        star+=1.-smoothstep(.33,.34,sqrt(q.x)+sqrt(abs(q.y)));
        float arc=line(length(q)-.32,.008)*step(.0,C.r);
        float spots=0.;
        for(int j=0;j<3;j++){
            float f=float(j);
            float a=floor(x*13.+.4*f);
            float d=(a+.5-.4*f)/13.;
            float t=.43+.127*f+.061*cos(d*11.+.56*f);
            float r=length(vec2((x-d)*1.89,y-t));
            float size=.028+.009*sin(81.2*a+.5*f);
            spots+=line(r,.7*size)*smoothstep(.16,.39,d)*(1.-smoothstep(.78,.96,d));
        }
        float pulse=.64+.19*sin(phase*1.3-12.*x-4.*y);
        glow=clamp((curve+lace+margin)*.73+spots+star+arc,0.,1.);
        c+=vec3(.22,.83,.98)*spots;
        c=mix(c,vec3(1.,.83,.46),min(1.,star+arc+lace+margin*.83));
        c+=vec3(.18,.52,.82)*glow*pulse;
    }else if(max(c.r,c.b)>1.){
        c*=.67;glow=.92;
    }
    float light=.73+.28*max(.0,dot(n,normalize(vec3(.34,.84,.28))));
    c*=mix(light,1.,glow);
    c+=vec3(.31,.78,1.)*rim*.82;
    colour=vec4(c,mirror?1.:.54*glow+.32*rim);
    edge=vec4(.5,.5,.853,0.);
}`;

function material(gl){
    const p=gl.createProgram();
    for(const [type,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(type);
        gl.shaderSource(shader,source);gl.compileShader(shader);
        gl.attachShader(p,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(p);
    if(!gl.getProgramParameter(p,gl.LINK_STATUS)){
        console.warn('Manta',gl.getProgramInfoLog(p));
        gl.deleteProgram(p);return null;
    }
    const loc=name=>gl.getUniformLocation(p,name);
    return {p,vp:loc('vp'),eye:loc('eye'),model:loc('model'),phase:loc('phase'),mirror:loc('mirror')};
}

export function migration(R){
    const gl=R.g,paint=material(gl);
    const body=ray();
    if(!paint){
        // Keep the silhouette even on a device that rejects the special
        // material. The regular solid shader cannot read skin coordinates.
        for(let i=8;i<body.d.length;i+=12)if(body.d[i+2]<0){
            body.d[i]=.06;body.d[i+1]=.44;body.d[i+2]=.68;
        }
    }
    const mesh=R.mesh(body);
    return function draw(vp,cam,swimmers,mirror=false){
        if(!swimmers.length||mirror&&!paint)return;
        if(paint){
            gl.useProgram(paint.p);
            gl.uniformMatrix4fv(paint.vp,false,vp);
            gl.uniform1i(paint.mirror,mirror);
            gl.uniform3fv(paint.eye,mirror?[cam.eye[0],-cam.eye[1],cam.eye[2]]:cam.eye);
            gl.bindVertexArray(mesh.vao);
        }
        for(const s of swimmers){
            if(!paint){R.drawPart({m:s.m,g:mesh,glow:.6});continue;}
            gl.uniformMatrix4fv(paint.model,false,s.m);
            gl.uniform1f(paint.phase,s.phase);
            if(mesh.type)gl.drawElements(gl.TRIANGLES,mesh.n,mesh.type,0);
            else gl.drawArrays(gl.TRIANGLES,0,mesh.n);
        }
    };
}

// Luminous strands must follow the same tip position as the vertex shader.
export function tip(out,m,phase,side){
    const s=(1-.135)/1.185,k=s*s*(3-2*s);
    const bend=Math.sin(phase-2.42);
    const x=side*15*(1-k*.115*bend*bend),y=.155+k*8*bend;
    for(let i=0;i<3;i++)out[i]=m[i]*x+m[i+4]*y+m[i+8]*1.7+m[i+12];
}
