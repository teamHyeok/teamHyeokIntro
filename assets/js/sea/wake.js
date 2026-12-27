// A metre per texel. Paint only the recent path into a small opacity map
// so the water shader never has to search a list of track segments.
export const WAKE_SIZE=192;
const spacing=1.5, reach=72, life=7;

export function sternWake(){
    const marks=[],n=WAKE_SIZE;
    let time=0,run=0,last=null,x0=0,z0=0;
    const image={field:null,offset:new Float32Array([0,0,1/n]),painted:-1};

    function step(boat,flow,dt){
        if(!dt)return;
        time+=dt;
        // The hull may hold position near the horizon. Foam drifts with
        // the water there, just like a ripple left by a fingertip.
        const x=boat.x+flow[0]-13.5*Math.sin(boat.heading);
        const z=boat.z+flow[1]+13.5*Math.cos(boat.heading);
        const strength=Math.min(1,boat.speed/3.8);
        if(boat.speed<.3)last=null;
        else{
            const d=last?Math.hypot(x-last.x,z-last.z):0;
            if(!last||d>24){
                last={x,z,time,run,strength};
                marks.push(last);
            }else if(d>=spacing){
                // Fast automatic routes can cover several samples per frame.
                const count=Math.floor(d/spacing),start=last;
                for(let i=1;i<=count;i++){
                    const k=i*spacing/d;
                    run+=spacing;
                    last={x:start.x+(x-start.x)*k,z:start.z+(z-start.z)*k,
                        time:start.time+(time-start.time)*k,run,strength};
                    marks.push(last);
                }
            }
        }
        while(marks.length&&(marks.length>reach/spacing||time-marks[0].time>=life||run-marks[0].run>=reach))marks.shift();
    }

    // Turbulence keeps dispersing with time even after the boat stops.
    const remaining=m=>(1-(time-m.time)/life)*(1-(run-m.run)/reach);
    function mask(ship,flow,vp){
        if(!marks.length)return null;
        // Cull below the bottom clip plane (y + w < 0), allowing for
        // wave height, noise displacement and the widening foam.
        if(vp){
            const a=vp[1]+vp[3],b=vp[5]+vp[7],c=vp[9]+vp[11];
            const edge=vp[13]+vp[15]+2*Math.abs(b)-a*flow[0]-c*flow[1];
            const span=Math.hypot(a,c);
            if(!marks.some(m=>a*m.x+c*m.z+edge+(14-6*remaining(m))*span>=0))return null;
        }
        if(time-image.painted>=1/30-1e-6){
            image.painted=time;
            const field=image.field??=new Uint8Array(n*n);
            field.fill(0);
            x0=Math.round(ship[0]+flow[0]);z0=Math.round(ship[1]+flow[1]);
            for(const mark of marks){
                const residual=remaining(mark);
                const radius=10.6-residual*6,inv=1/(radius*radius);
                const peak=255*mark.strength*residual;
                const cx=mark.x-x0+n/2-.5,cz=mark.z-z0+n/2-.5;
                const right=Math.min(n-1,cx+radius),bottom=Math.min(n-1,cz+radius);
                for(let j=Math.max(0,Math.ceil(cz-radius));j<=bottom;j++){
                    const row=1-(j-cz)*(j-cz)*inv;
                    for(let i=Math.max(0,Math.ceil(cx-radius));i<=right;i++){
                        const a=row-(i-cx)*(i-cx)*inv;
                        if(a>0)field[j*n+i]=Math.max(field[j*n+i],peak*a*a);
                    }
                }
            }
        }
        image.offset[0]=x0-flow[0];image.offset[1]=z0-flow[1];
        return image;
    }
    return {step,mask,get count(){return marks.length;}};
}
