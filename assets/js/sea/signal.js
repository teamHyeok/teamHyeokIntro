/** An unlocked destination is also a visible landmark in free sailing.
 * Keep the light on the water if the crew sails straight through it.
 * No collision, camera takeover or automatic jump to the encounter. */
import { Builder, M } from './geom.js';

export const reef={key:'shoal',x:-378,z:-166,reach:86,r:0};
export function lightship(R,world){
    const {x,z}=reef;
    const pick=world.picks.push('shoal');
    const tau=2*Math.PI;
    function part(b){
        const q={pick,g:R.mesh(b),m:M.id(),hide:true,glow:.92,keep:1};
        world.parts.push(q);
        return q;
    }
    const gems=new Builder();
    for(let i=0;i<8;i++){
        gems.push().rz(i*tau/8);
        gems.col(i%2?[.34,1.94,1.97]:[2,1.7,.87]).cyl(0,0,0,i%2?1.33:2.16,i%2?5.2:9,.013,6);
        gems.pop();
    }
    gems.col([2,1.78,.76]).ring(0,0,0,7.1,.21,0,tau,44,6);
    gems.push().ry(.82).rz(.36).col([.56,1.92,2]).ring(0,0,0,9,.19,0,tau,48,5).pop();
    const star=part(gems);
    const wakes=new Builder();
    for(let j=0;j<3;j++)for(let i=0;i<9;i++){
        const a=(i+.32*j)*tau/9;
        wakes.push().rx(Math.PI*.5).col(j%2?[1.98,1.6,.89]:[.41,1.84,2]);
        wakes.ring(0,0,0,12+5.1*j,.18,a,a+.43,7,5).pop();
        const r=11+j*1.3;
        wakes.col([.55,1.84,2]).ball(r*Math.cos(a),j*(1.1+i*.4),r*Math.sin(a),.36,.63,.36,5);
    }
    const wake=part(wakes);
    const pos=[x,18,z];
    function step(t,boat,visible){
        const d=Math.hypot(boat.x-x,boat.z-z);
        wake.hide=star.hide=!visible||d>565;
        if(star.hide)return;
        const s=Math.min(1.82,Math.max(.15,d/87))*Math.min(1,(565-d)/95);
        pos[1]=s*(13.4+Math.sin(t*1.7));
        star.m=M.mul(M.t(x,pos[1],z),M.mul(M.ry(Math.atan2(boat.x-x,boat.z-z)),M.s(s,s,s)));
        wake.m=M.mul(M.t(x,.78,z),M.ry(t*.47));
    }
    return {step,pos,star};
}
