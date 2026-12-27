import { M, V, STRIDE } from './geom.js';

// Keep just XYZ, and only for this visit. Test on a tap, not on hover or
// every frame. Transform the ray instead of transforming moving exhibits.
export function exhibit(builder,part){
    const data=builder.d,xyz=new Float32Array(data.length/STRIDE*3);
    for(let i=0,j=0;i<data.length;i+=STRIDE){
        xyz[j++]=data[i];xyz[j++]=data[i+1];xyz[j++]=data[i+2];
    }
    return {part,xyz};
}
function hit({part,xyz:a},eye,d){
    const inv=M.inv(part.m);
    const [x,y,z]=M.pt(inv,eye);
    const u=inv[0]*d[0]+inv[4]*d[1]+inv[8]*d[2];
    const v=inv[1]*d[0]+inv[5]*d[1]+inv[9]*d[2];
    const w=inv[2]*d[0]+inv[6]*d[1]+inv[10]*d[2];
    let nearest=Infinity;
    for(let i=0;i<a.length;i+=9){
        const ax=a[i+3]-a[i],ay=a[i+4]-a[i+1],az=a[i+5]-a[i+2];
        const bx=a[i+6]-a[i],by=a[i+7]-a[i+1],bz=a[i+8]-a[i+2];
        const px=v*bz-w*by,py=w*bx-u*bz,pz=u*by-v*bx;
        const det=ax*px+ay*py+az*pz;
        if(Math.abs(det)<1e-9)continue;
        const tx=x-a[i],ty=y-a[i+1],tz=z-a[i+2];
        const alpha=(tx*px+ty*py+tz*pz)/det;
        if(alpha<0||alpha>1)continue;
        const qx=ty*az-tz*ay,qy=tz*ax-tx*az,qz=tx*ay-ty*ax;
        const beta=(u*qx+v*qy+w*qz)/det;
        if(beta<0||alpha+beta>1)continue;
        const t=(bx*qx+by*qy+bz*qz)/det;
        if(t>0&&t<nearest)nearest=t;
    }
    return nearest;
}
export function approach(exhibits,plan,eye,ray){
    let t=Infinity;
    for(const exhibit of exhibits)t=Math.min(t,hit(exhibit,eye,ray));
    if(!Number.isFinite(t))return null;
    const gap=Math.hypot(ray[0],ray[2])*t;
    if(gap<.04)return null;
    const offset=Math.max(0,gap-1.76);
    let x=eye[0],z=eye[2],walked=0;
    for(let i=.05;i<=offset;i+=.05){
        const a=eye[0]+ray[0]*t*i/gap,b=eye[2]+ray[2]*t*i/gap;
        if(!plan.free(a,b))break;
        x=a;z=b;walked=i;
    }
    return {x,z,hit:V.add(eye,V.mul(ray,t)),yaw:Math.atan2(ray[0],-ray[2]),pitch:Math.atan2(ray[1]*t,gap-walked)};
}
