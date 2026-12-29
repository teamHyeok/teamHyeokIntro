/** A clipped lawn and red carpet perched on a little, tide-worn skerry.
 * All the stationary detail shares the original island's draw call. */
import { M } from './geom.js';
const {sin,cos,PI}=Math;
const tau=2*PI;
const along=(a,h,r)=>[sin(a)*r,h,cos(a)*r];

export function strand(b){
    let seed=1605;
    const random=()=>((seed=Math.imul(seed,1664525)+1013904223>>>0)/4294967296);
    const bands=[
        [20.6,-2.7,'#676279'],[19.4,.18,'#ad7868'],[17.6,1.22,'#e5ac7e'],
        [14.8,2.15,'#927050'],[14.5,2.42,'#6da641'],[13.3,2.71,'#a2c959']
    ];
    const n=72;
    // Keep the irregular waterline coherent between successive heights.
    // The front is low and sandy, the sides break up into taller rock.
    const slices=Array.from({length:n},(_,i)=>{
        const a=tau*i/n,offset=.59*sin(5*a)+.46*cos(9*a)+.56*random();
        return bands.map(([r,y],j)=>along(a,y+.21*(random()-.5),r+offset*(1-j*.12)));
    });
    b.fuse(()=>{
        slices.forEach((p,i)=>{
            const q=slices[(i+1)%n];
            for(let j=0;j<p.length-1;j++)b.col(bands[j][2]).quad(p[j],q[j],q[j+1],p[j+1]);
            b.col(bands.at(-1)[2]).quad(p.at(-1),q.at(-1),[0,2.78,0],[0,2.78,0]);
        });
    });
    const slate=['#645167','#775a64','#966d68','#ad7d70'];
    const lichen=['#557c4d','#44774f','#66794e','#789649'];
    function stone(angle,r,base,w,height,moss){
        const count=6+Math.floor(random()*3);
        const hull=Array.from({length:count},(_,i)=>{
            const a=i*tau/count,spread=.8+.34*random(),top=.76+.27*random();
            return [[1,0],[spread,top*.79],[.66*spread,top]].map(([k,y])=>
                [sin(a)*w*k,y*height,cos(a)*w*k*.72]);
        });
        const cap=[0,height,0];
        const color=Math.floor(random()*4);
        b.push().at(...along(angle,base,r)).ry(angle+.46*random()).rz((random()-.5)*.35);
        b.fuse(()=>{
            hull.forEach((p,i)=>{
                const q=hull[(i+1)%count];
                b.col(slate[color]).quad(p[0],q[0],q[1],p[1]);
                b.col(moss?lichen[color]:slate[Math.min(color+1,3)]).quad(p[1],q[1],q[2],p[2]);
                b.quad(p[2],q[2],cap,cap);
            });
        });
        b.pop();
    }
    for(let j=0;j<18;j++){
        const a=.38+j*(tau-.76)/17;
        const h=1.2+random()*1.6;
        stone(a,16.42+random(),-.7,1.78+1.65*random(),h+.77,true);
        stone(a+.11,18.8+random(),-.83,.79+random()*1.55,h*.93,false);
    }
    for(let j=0;j<32;j++){
        const a=(random()-.5)*2.43;
        stone(a,16+random()*2.6,.27+random()*.3,.16+random()*.62,.46+.55*random(),false);
    }
    // Sea-pinks and narrow blades, concentrated near the roots of the trees.
    for(let k=0;k<43;k++){
        const a=(random()-.5)*3.33;
        b.push().at(...along(a,2.31,13.26+.67*random())).ry(a);
        const h=.25+.43*random()+.53*Math.abs(sin(a));
        b.fuse(()=>{
            for(let i=-2;i<=2;i++){
                const x=i*.18;
                b.col(i%2?'#36844d':'#99ca48').quad([x-.14,0,0],[x+.14,0,.08],[x*2.4,h*(.48+.61*random()),.19],[x+.06,.23,.15]);
            }
            if(k%3)for(let i=-1;i<2;i++)b.col(k%4?'#ffdb79':'#f9aaa1')
                .ball(i*.33,h*(.44+.35*random()),.28,.124,.138,.117,5);
        });
        b.pop();
    }
}

// The smallest spectator startles with every shot. When the parasol
// turns inside out, the crab gets its own three seconds of glory.
export function crabPose(t,age,finale,still){
    const alarm=still||age<0||age>1.16?0:sin(PI*age/1.16);
    const king=finale<0?0:still?+(finale>=1.25):Math.max(0,Math.min(1,(finale-2.58)*3.7,(5.95-finale)*3.1));
    const phase=still?0:t*10.8;
    const beat=sin(phase)*king;
    const x=still?0:1.49*sin(t*1.16)*(1-king)+.53*sin(phase)*alarm;
    const y=1.23+.43*alarm+.23*Math.abs(beat);
    const angle=.095*sin(phase*.47)+.37*beat;
    const pose=M.mul(M.t(x,y,18.19),M.rz(angle));
    const lift=still?.4:.12*sin(t*3.1)+.89*alarm;
    return {pose,king,lift,beat};
}
export function sandCrab(part){
    const red='#e53d32',light='#ff6844',cream='#fff2be';
    const shell=part(b=>{
        b.fuse(()=>{
            for(const side of [-1,1])for(let i=0;i<3;i++){
                const z=(i-1)*.25,h=i===1?.13:0;
                b.col(red).tube([[side*.32,.02,z],[side*(.69+h),-.02,z],[side*(.83+h),-.32,z*1.6]],.069,5);
            }
            b.col(red).ball(0,0,0,.62,.37,.41,9);
            b.col('#ffc375').ball(0,-.08,.21,.46,.21,.21,8);
        });
        for(const side of [-1,1]){
            const x=side*.235;
            b.col(red).cyl(x,.13,.16,.068,.35,.068,6);
            b.col(cream).ball(x,.45,.19,.164,.17,.158,7);
            b.col('#301437').ball(x,.46,.31,.077,.106,.055,6);
        }
        b.col('#561539').tube([[-.078,.04,.425],[0,-.005,.43],[.078,.04,.425]],.028,5);
    });
    const arms=[-1,1].map(side=>part(b=>{
        b.fuse(()=>{
            b.col(red).tube([[0,0,0],[side*.29,.07,.19],[side*.4,.29,.21]],.089,6);
            b.col(light).ball(side*.43,.36,.217,.23,.207,.166,8);
            for(const k of [-1,1])b.push().at(side*.43+k*.107,.42,.22)
                .rz(-k*.19).cyl(0,0,0,.112,.235,.014,6).pop();
        });
    }));
    const crown=part(b=>{
        b.col('#ffbb26').cyl(0,0,0,.325,.158,.39,11);
        for(let j=0;j<6;j++){
            const a=tau*j/6;
            b.push().ry(a).at(0,.12,.329).rx(.24);
            b.col('#ffe167').slab([[-.2,0],[.2,0],[0,.38]],.06);
            b.col([2,1.75,.67]).ball(0,.375,0,.065,.065,.065,5);
            b.pop();
        }
        b.col('#d52465').ball(0,.13,.392,.093,.093,.07,6);
    });
    crown.glow=.62;
    return (t,age,finale,still,visible)=>{
        shell.hide=arms[0].hide=arms[1].hide=crown.hide=!visible;
        if(!visible)return;
        const {pose,king,lift,beat}=crabPose(t,age,finale,still);
        shell.base=pose;
        arms.forEach((arm,i)=>{
            const s=i*2-1;
            arm.base=M.mul(pose,M.mul(M.t(s*.48,.04,0),M.rz(s*lift+.6*beat)));
        });
        crown.hide=king<=0;
        if(!crown.hide)crown.base=M.mul(pose,M.mul(M.t(.04,.644+(1-king)*4,0),M.rz(-.17)));
    };
}
