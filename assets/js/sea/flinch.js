import {M} from './geom.js';

const {mul,t,rx,ry,rz}=M;
const pi=Math.PI;
const pivot=(x,y,r)=>mul(t(x,y,0),mul(r,t(-x,-y,0)));
const phase=(time,start,end)=>Math.max(0,Math.min(1,(time-start)/(end-start)));
const arc=(time,a,b)=>{const x=phase(time,a,b);return 4*x*(1-x);};
const styles=[
    // Launch height, sideways lurch, flailing pace and leading foot.
    [.48, .36, 21, 1],
    [.38,-.24, 24,-1],
    [.56, .25, 18, 1],
    [.44,-.38, 23,-1]
];

// Each joint is expressed in the same model space as the tailored suit.
// Accessories stay with the hand that was holding them before the blast.
export function flinch(p,time,age,still){
    const sway=still?0:Math.sin(time*1.1+p.i*1.9)*.03;
    const idle=mul(p.at,mul(rz(sway),ry(sway*1.6)));
    if(still||age<0||age>=1.4){
        p.base=p.head.base=p.panic.base=idle;
        for(const limb of p.limbs)limb.base=idle;
        p.panic.hide=true;
        return;
    }
    const [height,lean,pace,lead]=styles[p.i];
    const jump=arc(age,0,.55), hop=arc(age,.55,.84);
    const frantic=phase(age,0,.095)*(1-phase(age,.4,.88));
    const wobble=Math.sin((age-.55)*23)*phase(age,.48,.61)*(1-phase(age,.6,1.4))**2;
    const scramble=age*pace, kick=Math.sin(scramble);
    const roll=lean*jump+.21*wobble+.075*frantic*kick;
    const pitch=-.33*jump+.25*hop-.18*wobble;
    const body=mul(rz(roll),mul(rx(pitch),ry(.23*frantic*kick)));
    const lift=height*jump+.11*hop;
    p.base=mul(idle,mul(t(-lean*.43*jump,lift,-.28*jump),pivot(0,.87,body)));
    p.head.base=mul(p.base,pivot(0,1.47,mul(rz(-.18*frantic*kick),rx(.27*jump))));
    p.panic.hide=age>.98;
    p.panic.base=p.head.base;
    for(const joint of p.limbs){
        const s=joint.side,offset=s===lead?0:pi;
        const spin=Math.sin(scramble+offset);
        if(joint.arm){
            const sweep=(p.i===0?2.28:1.85)+.65*spin;
            const throwUp=mul(rz(s*(sweep*frantic+.22*wobble)),rx(-.54*frantic));
            joint.base=mul(p.base,pivot(s*.2*p.wide,1.35,throwUp));
        }else{
            // Gather the feet before landing, then take a small recovery step.
            const fling=jump*(.68+.44*spin)+hop*(s===lead?.35:.08);
            const step=mul(rz(s*.52*fling-roll*.86),rx(-fling*(s===lead?1.15:-.78)-pitch));
            joint.base=mul(p.base,pivot(s*.085,.86,step));
        }
    }
}
