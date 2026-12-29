import { moonTrails } from './moon-trails.js?v=tides1';

const left=[.26,.85,1],right=[1,.84,.56];
const ease=x=>x*x*(3-2*x);
// The mark is set down at the restored bearing. Turning the helm can
// leave the two halves behind at any moment.
export function parting(boat,time){
    const a=boat.heading,dx=Math.sin(a),dz=-Math.cos(a);
    const x=boat.x,z=boat.z,ink=moonTrails();
    const world=(d,r,y,p)=>{
        p[0]=x+dx*d-dz*r;
        p[1]=y;p[2]=z+dz*d+dx*r;
    };
    return {
        frame(now){
            const age=now-time;
            if(age>=3.1)return null;
            const fade=Math.min(1,(3.1-age)*1.55,age*4);
            ink.reset();
            for(const side of [-1,1]){
                const hue=side<0?left:right;
                const path=(t,p)=>{
                    t=Math.max(0,t);
                    const u=ease(Math.min(1,t/1.48));
                    const v=Math.max(0,t-1.1);
                    const dist=19+u*27+v*13;
                    const span=Math.sin(u*Math.PI)*8+3*u+4.6*v;
                    world(dist,span*side,.8+.92*Math.sin(u*Math.PI)+v*(3.6+1.6*Math.sin(4*v)),p);
                };
                ink.thread(path,age,.89,1.42+age*.44,hue,fade*1.22);
                for(let i=0;i<26;i++){
                    const u=i/25,dt=age-u*1.41;
                    if(dt<0||dt>1.66)continue;
                    const p=[0,0,0];
                    path(age-dt,p);
                    p[0]+=Math.sin(i*55)*dt*1.4;
                    p[1]+=dt*(1.6+.74*Math.cos(i*29));
                    const size=.18+.42*(.5+.5*Math.sin(28*i));
                    ink.dot(p,size,hue,(1-dt/1.66)*fade);
                }
            }
            return ink;
        }
    };
}
