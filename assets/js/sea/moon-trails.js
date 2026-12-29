// A single instanced batch for all the fireflies, their fading threads and
// the little sparks they shed. The extrema are in world space so a wing,
// wave, sail or jellyfish can pass in front of the moving light.
const vertex=`#version 300 es
layout(location=0) in vec4 mark;
layout(location=1) in vec4 tip;
layout(location=2) in vec4 tint;
uniform mat4 vp;
uniform vec3 screen;
uniform float shadow;
out vec2 uv;
flat out vec4 ink;
flat out float kind;
void main(){
    vec2 t=vec2(gl_VertexID&1,gl_VertexID>>1);
    uv=t*2.-1.; ink=tint; kind=tip.w;
    vec4 a=vp*vec4(mark.xyz,1.);
    vec4 b=vp*vec4(tip.xyz,1.);
    if(min(a.w,b.w)<.31){gl_Position=vec4(2.,2.,2.,1.);return;}
    vec4 p=a;
    vec2 d=uv;
    if(kind==0.){
        p=mix(a,b,t.x);
        vec2 line=(b.xy/b.w-a.xy/a.w)*screen.xy;
        vec2 axis=line/max(length(line),.0001);
        d=uv.y*vec2(-axis.y,axis.x)+.175*uv.x*axis;
    }
    float r=clamp(mark.w*screen.z/p.w,kind==0.?1.8:1.2,screen.y*.18);
    if(shadow>0.)r=kind==0.?max(6.,r*3.):max(7.,r*.86);
    p.xy+=d*r*(2./screen.xy)*p.w;
    gl_Position=p;
}`;
const fragment=`#version 300 es
precision highp float;
in vec2 uv;
flat in vec4 ink;
flat in float kind;
uniform float shadow;
out vec4 colour;
void main(){
    float power=ink.a;
    if(shadow>0.){
        float d=kind==0.?abs(uv.y):length(uv);
        colour=vec4(.02,.045,.17,shadow*min(1.,power*1.72)*.9*(1.-smoothstep(.16,.9,d)));
        return;
    }
    if(kind==0.){
        float r=abs(uv.y);
        colour=vec4(ink.rgb,power*(exp(-r*r*8.)+.6*exp(-r*17.)));
        return;
    }
    float r=length(uv);
    float core=1.-smoothstep(.03,.165,r);
    float halo=exp(-r*4.6)*(1.-smoothstep(.67,1.,r));
    float flare=0.;
    if(kind>1.){
        vec2 q=abs(uv);
        flare=max(0.,1.-sqrt(q.x)-sqrt(q.y));
        flare+=.4*exp(-min(q.x,q.y)*48.)*(1.-smoothstep(.1,.8,r));
    }
    colour=vec4(mix(ink.rgb,vec3(1.,.98,.9),min(1.,core+flare)),
                power*(core+halo*.66+flare*.85));
}`;

const stride=12;
function upload(gl,data){
    const program=gl.createProgram();
    for(const [kind,source] of [[gl.VERTEX_SHADER,vertex],[gl.FRAGMENT_SHADER,fragment]]){
        const shader=gl.createShader(kind);
        gl.shaderSource(shader,source);gl.compileShader(shader);
        gl.attachShader(program,shader);gl.deleteShader(shader);
    }
    gl.linkProgram(program);
    if(!gl.getProgramParameter(program,gl.LINK_STATUS)){
        console.warn('Moonlight',gl.getProgramInfoLog(program));
        gl.deleteProgram(program);
        return null;
    }
    const vao=gl.createVertexArray(),buffer=gl.createBuffer();
    gl.bindVertexArray(vao);
    gl.bindBuffer(gl.ARRAY_BUFFER,buffer);
    gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
    for(let i=0;i<3;i++){
        gl.enableVertexAttribArray(i);
        gl.vertexAttribPointer(i,4,gl.FLOAT,false,stride*4,i*16);
        gl.vertexAttribDivisor(i,1);
    }
    return {program,vao,buffer,capacity:data.byteLength,vp:gl.getUniformLocation(program,'vp'),
        shadow:gl.getUniformLocation(program,'shadow'),screen:gl.getUniformLocation(program,'screen')};
}

// Each draw uploads its own active range before consuming it. Reuse the
// program and fixed-capacity GPU buffer across scenes on this renderer.
const cache=new WeakMap();
export function moonTrails(capacity=448){
    const data=new Float32Array(capacity*stride);
    let length=0;
    function put(a,b,radius,kind,hue,power){
        if(power<=.001||length>=data.length)return;
        data[length++]=a[0];data[length++]=a[1];data[length++]=a[2];data[length++]=radius;
        data[length++]=b[0];data[length++]=b[1];data[length++]=b[2];data[length++]=kind;
        data[length++]=hue[0];data[length++]=hue[1];data[length++]=hue[2];data[length++]=power;
    }
    const from=[0,0,0],to=[0,0,0],fleck=[0,0,0];
    return {
        reset(){length=0;},
        line(a,b,r,hue,w=1){put(a,b,r,0,hue,w);},
        star(p,r,hue,w=1){put(p,p,r,2,hue,w);},
        dot(p,r,hue,w=1){put(p,p,r,1,hue,w);},
        // Sample a moving point back in time. A thin luminous strand hugs
        // the actual path while tiny motes drift away from an older tail.
        thread(path,time,trail,r,hue,power=1,lights,range){
            const n=16;
            let a=from,b=to;
            path(time,a);
            if(lights&&lights.length<5)lights.push({p:a.slice(),r:range,c:hue});
            put(a,a,r,2,hue,1.24*power);
            for(let i=1;i<=n;i++){
                const k=i/n;
                path(time-k*trail,b);
                if(a[0]===b[0]&&a[1]===b[1]&&a[2]===b[2])continue;
                const alpha=power*(1-k*.93);
                put(a,b,r*(.122-.093*k),0,hue,alpha*.8);
                if(i%2){
                    fleck[0]=b[0]+r*k*.57*Math.sin(i*2.87);
                    fleck[1]=b[1]+r*k*.63*Math.cos(i*2.1);
                    fleck[2]=b[2]+r*k*.48*Math.sin(i*.75);
                    put(fleck,fleck,r*.18,1,hue,alpha);
                }
                const t=a;a=b;b=t;
            }
        },
        draw(R,vp,cam,shadow=0){
            if(!length)return;
            const gl=R.g;
            // On context restore the canvas may return the same JS context,
            // but the new renderer needs fresh GPU objects.
            if(!cache.has(R))cache.set(R,upload(gl,data));
            const params=cache.get(R);
            if(!params)return;
            gl.useProgram(params.program);
            gl.bindVertexArray(params.vao);
            gl.bindBuffer(gl.ARRAY_BUFFER,params.buffer);
            if(params.capacity<data.byteLength){
                gl.bufferData(gl.ARRAY_BUFFER,data.byteLength,gl.DYNAMIC_DRAW);
                params.capacity=data.byteLength;
            }
            gl.bufferSubData(gl.ARRAY_BUFFER,0,data,0,length);
            gl.uniformMatrix4fv(params.vp,false,vp);
            gl.uniform3f(params.screen,R.w,R.h,.5*R.h/Math.tan(cam.fov*.5));
            if(shadow){
                gl.uniform1f(params.shadow,shadow);
                gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE_MINUS_SRC_ALPHA,gl.ZERO,gl.ONE);
                gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,length/stride);
            }
            gl.uniform1f(params.shadow,0);
            gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ONE,gl.ONE);
            gl.drawArraysInstanced(gl.TRIANGLE_STRIP,0,4,length/stride);
            gl.blendFuncSeparate(gl.SRC_ALPHA,gl.ONE,gl.ZERO,gl.ONE);
        }
    };
}
