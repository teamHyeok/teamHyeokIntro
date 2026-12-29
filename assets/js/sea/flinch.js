import {M} from './geom.js';
import {islandFinale} from './cannon.js?v=tides1';

const {mul,t,rx,ry,rz}=M;
const {PI,sin}=Math;
const pivot=(x,y,r)=>mul(t(x,y,0),mul(r,t(-x,-y,0)));
export const phase=(time,a,b)=>Math.max(0,Math.min(1,(time-a)/(b-a)));
export function ease(time,a,b){
    const u=phase(time,a,b);
    return u*u*(3-2*u);
}
export function arc(time,a,b){
    const u=phase(time,a,b);
    return 4*u*(1-u);
}
const styles=[
    // Launch height, sideways lurch, flailing pace and leading foot.
    [.48, .36, 21, 1],
    [.38,-.24, 24,-1],
    [.37, .21, 18, 1],
    [.44,-.38, 23,-1]
];

// Pivot the entire sleeve around the shoulder so the hand follows the
// same curve as the cuff, even on the fastest part of a spin.
function arm(p,side,rotation){
    return mul(p.base,pivot(side*.2*p.wide,1.35,rotation));
}

function leg(p,limb,rotation){
    return mul(p.base,pivot(limb.side*.1,limb.joint,rotation));
}

function settle(p,idle){
    p.base=p.head.base=p.panic.base=idle;
    for(const limb of p.limbs)limb.base=idle;
    p.panic.hide=true;
}

// Lowest point of the two ellipsoidal shoes, after the hips tilt. Slide
// the whole pose up together to preserve every joint and planted heel.
function ground(p,rise){
    let sole=Infinity;
    for(const {base:m,arm,side} of p.limbs)if(!arm){
        const y=m[13]+side*.1*m[1]+.045*m[5]+.05*m[9];
        sole=Math.min(sole,y-Math.hypot(.06*m[1],.05*m[5],.13*m[9]));
    }
    const dy=p.at[13]+p.at[5]*(rise-.005)-sole;
    p.base[13]+=dy;
    p.head.base[13]+=dy;
    for(const limb of p.limbs)limb.base[13]+=dy;
}

// Two staggered rows keep the four silhouettes separate as the parasol
// comes down. The front pair duck first. The back pair look past them.
function huddle(p,idle,clock){
    const i=p.i,front=i===1||i===2, side=i<2?-1:1;
    const delay=front?0:.1;
    const gather=ease(clock,1.46+delay,2.3)-ease(clock,3.78+delay,4.68+delay);
    const duck=ease(clock,1.67+delay,2.28)-ease(clock,3.13+delay,3.39+delay);
    const spring=arc(clock,3.25+delay,3.69+delay);
    const panic=ease(clock,3.11,3.36)-ease(clock,3.8+delay,4.55+delay);
    const tidy=arc(clock,4.68+delay,5.66+delay);
    const steps=sin(clock*27+i*PI/2)*4*gather*(1-gather);
    const lag=i===3 ? .12 : 0;
    const peek=front?0:ease(clock,2.33+lag,2.63+lag)-ease(clock,2.89,3.12);
    const bow=(front ? .44 : .21)*duck+.11*tidy-.22*spring;
    const tilt=side*(.055*duck-.15*spring+.042*tidy-.68*peek)+.055*steps;
    const swivel=-side*(.33*arc(clock,1.27,2.04)-.16*tidy);
    // Keep the hips over the supporting leg when crouching. The two
    // rear guests deliberately peek around opposite edges of the silk.
    const knee=(front ? .88 : .47)*duck;
    const shift=t(-side*(front ? .47 : 2.18)*gather+side*3.35*peek,
        0,-(front?2.6:4.8)*gather+4.65*peek);
    const bend=mul(rz(tilt),mul(ry(swivel),rx(bow)));
    p.base=mul(shift,mul(idle,pivot(0,.86,bend)));
    const glance=sin((clock-3.57)*10+i)*panic;
    p.head.base=mul(p.base,pivot(0,1.47,mul(rx(-bow*.9),mul(ry(.39*glance),rz(.22*side*peek)))));
    p.panic.base=p.head.base;
    p.panic.hide=clock<1.78||clock>4.31+delay;
    for(const limb of p.limbs){
        const s=limb.side;
        if(limb.arm){
            const toss=panic*(1.52+.38*sin(19*clock+i+s));
            let hand=mul(rz(s*(toss+.21*steps)),rx(-.48*panic-.32*duck));
            if(i===3&&s===1)hand=mul(ry(.82*panic),rx(-panic));
            if(i===2&&s===1)hand=rx(-.33*panic-.32*duck);
            if(i===1&&s===-1)hand=mul(rz(.23*panic),rx(-.97*panic-.34*duck));
            // Smooth the lapels, replace the hat, check the club, toast.
            if(i===0){
                const fix=tidy*(s===1?1:.68);
                hand=mul(hand,mul(ry(s*.48*fix),mul(rz(-s*.59*fix),rx(-.39*fix))));
            }
            if(i===1&&s===1)hand=mul(hand,rz(-.76*tidy));
            if(i===2&&s===1)hand=mul(hand,rx(-.63*tidy));
            if(i===3&&s===1)hand=mul(hand,mul(ry(.76*tidy),rx(-.96*tidy)));
            limb.base=arm(p,s,hand);
        }else{
            const step=mul(rz(-tilt+s*.41*spring),rx(knee-bow+s*(.53*steps-.66*spring)));
            limb.base=leg(p,limb,step);
        }
    }
    ground(p,.04*Math.abs(steps)+.34*spring);
}

// age is time since this person was struck. clock runs only when the whole
// cast has taken a turn. Both can be sampled at any frame rate or after a skip.
export function flinch(p,time,age,still,clock=-1){
    const sway=still?0:sin(time*1.1+p.i*1.9)*.03;
    const idle=mul(p.at,mul(rz(sway),ry(sway*1.6)));
    if(clock>=islandFinale.start){
        huddle(p,idle,clock);
        return;
    }
    if(still||age<0||age>=1.4){
        settle(p,idle);
        return;
    }
    const [height,lean,pace,lead]=styles[p.i];
    const golf=p.i===2, toast=p.i===3;
    // Let the iron just miss the tee before the golfer spins off his feet.
    const jump=golf?arc(age,.17,.64):arc(age,0,.55);
    const hop=golf?arc(age,.64,.89):arc(age,.55,.84);
    const frantic=ease(age,0,.095)*(1-ease(age,.4,.88));
    const wobble=sin((age-.55)*23)*phase(age,.48,.61)*(1-phase(age,.6,1.32))**2;
    const scramble=age*pace, kick=sin(scramble);
    const roll=lean*jump+.21*wobble+.075*frantic*kick;
    const pitch=-.33*jump+.25*hop-.18*wobble;
    // A wind-up, one complete turn, and a little overshoot. Keep the
    // shoulders tucked during the turn to clear both neighbours.
    const turn=golf ? .39*arc(age,0,.22)-2*PI*ease(age,.24,.91)-.29*arc(age,.91,1.17) : .23*frantic*kick;
    const body=mul(rz(roll),mul(rx(pitch),ry(turn)));
    const lift=height*jump+.11*hop;
    const depth=golf ? .35*arc(age,.12,1) : -.23*jump;
    // The outside pair jump inwards as they lean out, keeping the glass
    // and flying elbows in sight on a narrow phone.
    const slide=(p.i===0||toast ? .54 : -.43)*lean*jump;
    p.base=mul(idle,mul(t(slide,lift,depth),pivot(0,.87,body)));
    let neck=mul(rz(-.18*frantic*kick),rx(.27*jump));
    if(golf)neck=mul(neck,rx(.49*arc(age,.84,1.32)));
    if(toast)neck=mul(neck,ry(.67*arc(age,.31,1.32)));
    if(p.i===1)neck=mul(neck,ry(.48*arc(age,.32,1.14)));
    p.head.base=mul(p.base,pivot(0,1.47,neck));
    p.panic.hide=age>.98;
    p.panic.base=p.head.base;
    for(const joint of p.limbs){
        const s=joint.side,spin=s===lead?kick:-kick;
        if(joint.arm){
            const sweep=(p.i===0?2.28:1.85)+.65*spin;
            let hand=mul(rz(s*(sweep*frantic+.22*wobble)),rx(-.54*frantic));
            if(golf){
                const wind=arc(age,.16,.91);
                hand=s>0?mul(rz(-.18*wind),rx(.13*wind)):mul(rz(-.19*wind),rx(-.6*wind));
            }
            if(p.i===1&&s===-1)hand=mul(rz(-.29*frantic),rx(-.68*frantic));
            if(toast&&s===1){
                const save=ease(age,0,.2)-ease(age,.72,1.18);
                hand=mul(ry(.96*save),rx(-1.02*save));
            }
            joint.base=arm(p,s,hand);
        }else{
            const fling=jump*(.68+.44*spin)+hop*(s===lead ? .35 : .08);
            const step=mul(rz(s*.52*fling-roll*.86),rx(-fling*(s===lead?1.15:-.78)-pitch));
            joint.base=leg(p,joint,step);
        }
    }
}
