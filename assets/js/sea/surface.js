import { M, V } from './geom.js';

// Shared by the sea mesh, spray and flotation. Each band is [kx, kz, amplitude, omega].
// Keep the sum of horizontal steepnesses comfortably below one to avoid folding.
export const swellBands = [
    [.03,.105,.69,.62], [-.12,.13,.35,1.02], [.27,.21,.15,1.5],
    [-.35,.42,.085,2.1], [.62,-.2,.05,2.3]
];
export const orbitalScale = 1.35;
const reach=swellBands.map(([x,z,a])=>orbitalScale*a/Math.hypot(x,z));

// Gerstner vertices move horizontally as well as vertically. Invert their
// horizontal motion before sampling the height under a fixed hull point.
export function waveElevation(x,z,time,strength){
    let u=x,v=z;
    for(let pass=0;pass<2;pass++){
        let dx=0,dz=0;
        for(let i=0;i<swellBands.length;i++){
            const w=swellBands[i];
            const r=reach[i]*Math.cos(u*w[0]+v*w[1]+time*w[3]);
            dx+=r*w[0];dz+=r*w[1];
        }
        u=x-strength*dx;v=z-strength*dz;
    }
    let h=0;
    for(const w of swellBands)h+=w[2]*Math.sin(u*w[0]+v*w[1]+time*w[3]);
    return h*strength;
}

// The blue channel belongs to the ink pass. Zero is sky, one is water,
// higher values identify solid surfaces. A tap needs no second readback.
export function sampleSurface(bytes,index,px,py,w,h){
    const ink=bytes[index+2];
    if(ink>1)return null;
    return {
        sky:ink===0,
        distance:ink===1?(bytes[index]*256+bytes[index+1])/64:0,
        nx:(px+.5)*2/w-1,ny:(py+.5)*2/h-1
    };
}

export function sightline(sample,eye,vp){
    const far=M.pt(M.inv(vp),[sample.nx,sample.ny,1]);
    return V.norm(V.sub(far,eye));
}

// Anchor the disturbance in the same coordinates as the waves. At the
// cruising limit water continues moving though the hull holds its position.
export function waterContact(sample,ray,cam,aspect,flow,vortex,time){
    const d=sample.distance;
    if(!(d>0&&d<720))return null;
    const x=cam.eye[0]+ray[0]*d,z=cam.eye[2]+ray[2]*d;
    if(Math.hypot(x-vortex[0],z-vortex[1])<vortex[2]*1.35)return null;
    const radius=Math.min(42,Math.max(1.6,d*Math.tan(cam.fov*.5)*Math.min(1,aspect)*.36));
    return {time,wave:[x+flow[0],z+flow[1],0,radius]};
}
