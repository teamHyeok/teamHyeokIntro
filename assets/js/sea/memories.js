import { M } from './geom.js';
import { growth } from './progress.js?v=1';

const day = 86400000;
const clamp = n => Math.min(1,Math.max(0,n));
const slide = n => clamp(n)**2*(3-2*clamp(n));
const endpoint = 'https://visits.teamhyeok.com/v1/lights';

// Slugs are stable plot addresses. The original terraces keep their order.
// Extra shops extend the east pier, independently of the atlas texture size.
export function plots(list, preferred, hz) {
    const current = new Set(list.map(item=>item.slug));
    const spots=[];
    let i=0;
    for (const [n,k,gap] of [[6,0,15.8],[5,2,17.4],[5,3,16.4],[4,4,16.8]]) {
        for(let j=0;j<n;j++){
            const slug=preferred[i++];
            if(!current.delete(slug))continue;
            const x=(j-(n-1)/2)*gap+(k%2?2:-1);
            const bank=hz+(k?10+k*17:0)+Math.pow(Math.abs(x/((236-k*26)/2)),2.6)*46;
            spots.push({slug,x,y:2.4+k*8.4,z:bank+(k?7:9),k});
        }
    }
    let j=0;
    for (const slug of current) {
        const row=Math.floor(j/7);
        spots.push({slug,x:111+(j%7)*16,y:2.4+row*8.4,z:hz+7+row*18,k:-1});
        j++;
    }
    return spots;
}

// This is an effect in the 3D sea only. No card, identifier or letter text
// is returned by the public endpoint or copied into the journal.
export function memories({parts,add,boats,HZ}) {
    let count=0, mine=false, seconds=Infinity, stamp=0;
    try {
        const sent=Number(localStorage.getItem('sea.my-lantern'));
        mine=sent>0 && Date.now()-sent<365*day;
        if(mine)count=1;
    } catch {}
    const fleet=[], lamps=[];
    const nearLimit=14, distantLimit=144;
    let distant, releaseAngle=0;
    const duplicate=(base,scale=1)=>{
        const copy={...base,hide:true,pick:0,key:null,boat:true,m:M.id(),base:M.id(),scale};
        parts.push(copy);
        return copy;
    };
    growth.then(({crew,audienceTier})=>{
        // Reuse the hull meshes. No extra pass and no new pick targets.
        for(let i=0;i<Math.min(6,crew-1);i++)fleet.push(duplicate(boats[i%boats.length]));
        if(!audienceTier)return;
        add({keep:.77},b=>{
            for(let i=0;i<audienceTier;i++){
                const x=[-77,-38,4,46,88][i], z=HZ-14;
                b.col('#824133').box(x,1,z,12,.65,6);
                for(const d of [-5,5]) b.col('#603744').cyl(x+d,-2,z,.19,10,.16,7);
                for(let k=0;k<9;k++){
                    const h=7.6-.95*Math.sin(k*Math.PI/8);
                    b.col(k%2?[3,1.5,.3]:[2,.48,.18]).ball(x+(k-4)*1.2,h,z,.25,.38,.25,6);
                }
                b.col('#d47b4a').box(x,1.65,z,5,1.25,2.6);
                for(let k=0;k<6;k++)b.col(k%2?'#ffe1a7':'#ae3044').box(x+(k-2.5)*1.12,4.35,z,1.1,.4,3.8);
                for(const d of [-2,2])b.col('#5d2c24').cyl(x+d,2,z,.09,2.2,.09,6);
                b.col([2,1.1,.4]).box(x,3.8,z,4.2,.38,1.2);
            }
        });
    });
    function paper(b) {
        b.col('#65273a').cyl(0,.03,0,.65,.13,.62,10);
        b.col([2.5,1.12,.19]).cyl(0,.15,0,.48,.99,.54,10);
        b.col([2.5,2,.76]).cyl(0,.34,0,.47,.53,.55,10);
        for(const y of [.22,.98,1.13])b.col('#bb5422').cyl(0,y,0,.56,.055,.56,10);
        b.col([1.6,.92,.17]).cyl(0,1.16,0,.53,.22,.1,10);
    }
    function resize(total){
        count=total;
        if(!count)return;
        if(!lamps.length){
            const first=add({glow:.65,keep:.9},paper);
            first.boat=true;first.hide=true;
            lamps.push(first);
        }
        while(lamps.length<Math.min(nearLimit,count))lamps.push(duplicate(lamps[0]));
        // One extra draw call for the entire far bank. Change only its vertex
        // count on a new receipt, without recreating a mesh or its buffers.
        if(count>nearLimit && !distant){
            distant=add({glow:.88,keep:.95},b=>{
                for(let i=0;i<distantLimit;i++){
                    const reach=119+(i*73%235), side=(i%2?-1:1)*(35+(i*37%90));
                    const height=1.2+.48*Math.sin(i*2.28), r=reach*.0045;
                    b.col(i%3?[2.9,1.36,.36]:[2.6,1.94,.98]).box(side,height,-reach,r,r*1.36,r);
                }
            });
            distant.boat=distant.hide=true;
            distant.perLight=distant.g.n/distantLimit;
        }
        if(distant)distant.g.n=Math.min(distantLimit,Math.max(0,count-nearLimit))*distant.perLight;
    }
    resize(count);
    // Only a public total, without cookies, referrer or analytics metadata.
    async function sync(){
        const start=stamp;
        try {
            const response=await fetch(endpoint,{credentials:'omit',redirect:'error',referrerPolicy:'no-referrer',
                signal:AbortSignal.timeout(6000)});
            if(!response.ok)return;
            const {lights}=await response.json();
            if(start===stamp && Number.isSafeInteger(lights)&&lights>=0)resize(Math.max(mine?1:0,lights));
        }catch{}
    }
    sync();
    return {
        light(yaw=0){
            stamp++;mine=true;seconds=0;
            releaseAngle=Math.atan2(Math.sin(yaw),Math.cos(yaw));
            resize(count+1);
        },
        get count(){return count;},
        step(t,dt,boat,view,night,still,float,wave,active){
            if(active) seconds+=dt;
            const h=boat.heading, a=Math.cos(h), b=Math.sin(h);
            const cruising=active&&boat.z<72&&view!=='hidden';
            for(const [i,craft] of fleet.entries()){
                craft.hide=!cruising;
                if(craft.hide)continue;
                const side=(i%2?-1:1)*(23+Math.floor(i/2)*17), behind=14+12*i+Math.sin(t*.22+i)*3;
                craft.m=float(boat.x+side*a-behind*b,boat.z+side*b+behind*a,-h,11,1.9,still?0:.64);
            }
            if(distant){
                distant.hide=!cruising||night<.15||count<=nearLimit;
                if(!distant.hide){
                    const y=(still?0:.27*Math.sin(t*.92))-3*(1-slide((night-.15)/.6));
                    distant.m=M.mul(M.t(boat.x,y,boat.z),M.ry(-h));
                }
            }
            for(const [i,lamp] of lamps.entries()){
                const own=mine&&!i, near=own&&seconds<9;
                lamp.hide=!active||i>=count||(!near&&night<.12)||view==='hidden';
                if(lamp.hide)continue;
                const time=still?0:t;
                const drift=still?.55:slide(.5+.56*Math.cos(time*.106+i*1.48));
                const f=near&&!still?slide(seconds/4):1;
                const reach=own?26+f*13:42+17*i+14*Math.sin(i*1.7+time*.063);
                const side=(i%2?-1:1)*(own?reach*(.19+.015*Math.sin(time*.58)):
                    (7+(i*13%32))*(1.14-.66*drift));
                // A letter sent while looking over the rail arrives in that view.
                const angle=near?h+releaseAngle*(still?1:slide((9-seconds)/5)):h;
                const cos=near?Math.cos(angle):a, sin=near?Math.sin(angle):b;
                const x=boat.x+side*cos+reach*sin,z=boat.z+side*sin-reach*cos;
                const y=wave(x,z)+.19+(own?1.4+.36*Math.sin(time):.1)+(1-f)*4.8;
                const scale=(own?1.48:1.04+i*.13)*(near?1:slide((night-.12)/.55))*(1+.25*(1-f));
                lamp.m=M.mul(M.t(x,y,z),M.mul(M.rz(.064*Math.sin(time*1.65+i)),M.s(scale,scale,scale)));
                lamp.glow=own?1.3:.56+Math.min(.44,count/180);
            }
        }
    };
}
