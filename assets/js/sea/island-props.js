// All moving pieces live in the island's coordinate frame. Skin, costume,
// and loose props share these transforms in both the main and mirrored views.
import {M,V} from './geom.js';
import {flinch,arc,ease,phase} from './flinch.js?v=tides1';
import {islandFinale} from './cannon.js?v=tides1';

const {mul,t,s,rx,ry,rz,pt}=M;
const {PI,sin,cos}=Math, tau=2*PI;
const size=6.3; // metres per model unit
const gold='#f7b648', ivory='#fff4cf', midnight='#26305e';
const path=(m,p)=>pt(m,p).slice(0,3);
const shine=[2.15,1.8,.92],parked=M.id(),unit=s(size,size,size);
const knot=[0,1.405,.152],homeTie=mul(t(...knot),rx(-.12));
const crown=[0,1.748,-.043],homeHat=mul(t(...crown),rx(-.25));

function star(b,x,y,z,r){
    b.push().at(x,y,z).sc(r).slab([[0,1],[-.2,.2],[-.74,0],[-.2,-.2],
        [0,-1],[.2,-.2],[.74,0],[.2,.2]],.07).pop();
}

function necktie(b){
    b.col('#db253b').slab([[0,-.36],[.058,-.262],[.027,-.023],[-.027,-.023],[-.058,-.262]],.018);
    b.col('#a81839').slab([[-.024,-.052],[.024,-.052],[.043,.006],[-.043,.006]],.026);
    b.col(gold).push().at(0,-.23,.012).rz(.32).box(0,0,0,.095,.018,.005).pop();
}

// The free end first swings out in front and then stays on the moving
// face. Solve the angle from the lapel to the brow in the torso's frame.
function pinTie(tie,man,age,clock){
    if(age>=1.22&&clock<islandFinale.start){
        tie.base=mul(man.base,homeTie);
        return;
    }
    const slap=ease(age,.015,.19)-ease(age,.67,.97);
    const caught=ease(clock,3.14,3.35)-ease(clock,4.36,4.75);
    const flip=slap+caught;
    let tilt=-.12,roll=.29*arc(clock,4.55,5.36);
    if(flip){
        const brow=path(mul(M.inv(man.base),man.head.base),[0,1.696,.185]);
        const [x,y,z]=V.sub(brow,knot);
        tilt+=flip*(-PI+.12+Math.atan2(z,Math.hypot(x,y)));
        roll-=flip*Math.atan2(x,y);
    }
    const tail=arc(age,.97,1.22)+.35*arc(clock,4.75,5.1);
    roll+=.46*tail;
    tie.base=mul(man.base,mul(t(...knot),mul(rz(roll),rx(tilt-.42*tail))));
}

function sunhat(b){
    b.col('#be2849').lathe(0,0,0,[[0,.005],[.134,.007],[.144,.079],[.119,.119],[0,.13]],28);
    b.col('#a71e40').lathe(0,0,0,[[0,0],[.31,0],[.321,.022],[.14,.031]],32);
    b.col(ivory).cyl(0,.029,0,.144,.035,.148,28);
    b.col('#ffca6f').cyl(0,.004,0,.317,.009,.32,32);
    for(const side of [-1,1])b.col('#dd2443').ball(-.082+side*.041,.074,.142,.055,.038,.024,8);
    b.col(gold).ball(-.082,.071,.155,.03,.028,.024,8);
}

function tossHat(hat,owner,guest,age,clock){
    const outbound=phase(age,.01,.47),home=phase(age,.81,1.23);
    const perch=ease(clock,3.09,3.34)-ease(clock,4.53,5.12);
    const u=outbound-home+perch;
    if(!u){
        const straight=.17*arc(clock,4.92,5.42);
        hat.base=mul(owner.head.base,straight?mul(homeHat,rx(straight)):homeHat);
        return;
    }
    const a=path(owner.head.base,crown);
    const b=path(guest.head.base,[0,1.743,-.032]);
    const flight=4*u*(1-u);
    const center=V.mix(a,b,u);
    center[0]+=flight*1.8;
    center[1]+=flight*2.4+.33*arc(age,.47,.65);
    center[2]+=.96*flight;
    // One full tumble in each direction and a small kick as the brim
    // comes to rest on the golfer's visor.
    const spin=-tau*u+.27*u+.14*arc(age,.47,.65);
    const rot=mul(rz(spin),mul(rx(-.25+.1*u),ry(.74*flight)));
    hat.base=mul(t(...center),mul(rot,unit));
}

function iron(b){
    b.col('#e5ecff').tube([[0,.09,0],[0,-.85,0]],.016,7);
    b.col(midnight).tube([[0,.112,0],[0,-.1,0]],.032,8);
    b.col(gold).tube([[0,.092,0],[0,.117,0]],.035,8);
    b.col('#8a9ec0').ball(.052,-.844,0,.133,.057,.06,12);
    b.col('#fcf5dd').box(.066,-.84,.04,.175,.049,.03);
}

function swing(iron,swish,golfer,age,clock){
    const wrist=path(golfer.hand.base,golfer.hand.grip);
    const angle=.10+.82*arc(age,0,.155)-1.26*arc(age,.155,.38)-.18*arc(age,.48,.84);
    const stow=arc(clock,1.48,4.68);
    const pitch=-.19-.12*arc(age,.29,.94)-.22*arc(age,.55,.72)+1.22*stow;
    const rot=mul(ry(-.1-tau*ease(age,.24,.91)),mul(rz(angle),rx(pitch)));
    iron.base=mul(t(...wrist),mul(rot,unit));
    swish.hide=age<.16||age>.32;
    swish.base=iron.base;
}

function flute(b){
    b.col('#fcf3ca').lathe(0,0,0,[[0,-.087],[.073,-.087],[.034,-.069],[.012,-.061],[.012,.1],[.028,.115]],16);
    b.col([1.38,.81,.29]).lathe(0,0,0,[[.01,.09],[.064,.13],[.081,.27],[0,.27]],18);
    b.col(ivory).cyl(0,.26,0,.083,.025,.081,18);
    b.col(shine).ball(-.031,.211,.071,.012,.035,.01,8);
}

function toast(glass,glint,host,age,clock){
    // Absolute up in island space cancels every roll of the sleeve. Keep
    // the stem at the fingertips, with the liquid and rim parallel to sea.
    const [x,y,z]=path(host.hand.base,host.hand.grip);
    glass.base=mul(t(x+.065,y,z+.23),unit);
    const flash=Math.max(arc(age,.23,.82),arc(clock,3.18,3.94),arc(clock,4.9,5.67));
    glint.hide=flash<.01;
    glint.base=glint.hide?parked:mul(t(x+.7,y+2.03,z+.25),s(flash,flash,flash));
}

// A striped canopy with a scalloped hem, gilt ribs and a compass hub. The
// same mesh folds through its centre when the wind catches the underside.
function parasol(b){
    const panels=12;
    for(let i=0;i<panels;i++){
        const point=(u,v,frill=0)=>{
            const a=(i+u)*tau/panels,r=v*9.4;
            const fold=sin(PI*u);
            return [sin(a)*r,-v*v*3.6-fold*v*.4-frill*(.29+.51*fold),cos(a)*r];
        };
        b.col(i%2?ivory:midnight).grid((u,v)=>point(u,v),6,6);
        b.col(i%2?'#e6ca91':'#152044').grid((u,v)=>point(u,1,v),6,1);
        b.col(gold).tube(Array.from({length:7},(_,j)=>point(j/6,1,1)),.062,5);
        b.tube(Array.from({length:7},(_,j)=>point(0,j/6)),.052,5);
        b.ball(...point(0,1,1),.14,.22,.14,6);
    }
    b.col('#cc8838').cyl(0,-.39,0,1.27,.67,1.27,20);
    b.col(midnight).cyl(0,.26,0,1.1,.06,1.1,20);
    b.col(gold).push().at(0,.38,0).rx(-PI/2);
    star(b,0,0,0,1.04);
    b.pop();
}

function burst(b){
    for(const side of [-1,1])for(let i=0;i<5;i++){
        const a=-.56+i*.36,r=10+i%2*1.75;
        b.col(i%2?[1.8,1.9,2.2]:shine).push().at(side*r*cos(a),r*sin(a),i%3).rz(i*1.67);
        star(b,0,0,0,i%2?1.03:.68);
        b.pop();
    }
}

const baseZ=-10.6;
const openCanopy=t(0,20.8,baseZ),post=t(0,3,baseZ);
function gust(roof,pole,sparks,clock){
    sparks.hide=true;
    sparks.base=parked;
    if(clock<islandFinale.start){
        roof.base=openCanopy;
        pole.base=post;
        return;
    }
    const flip=islandFinale.flip;
    const cover=ease(clock,1.59,2.36)-ease(clock,flip-.02,flip+.43);
    const sweep=arc(clock,1.59,2.36);
    const kick=arc(clock,flip,flip+.6);
    const insideOut=ease(clock,flip,flip+.21)-ease(clock,4.95,5.34);
    const jiggle=arc(clock,2.34,flip)*sin(clock*32);
    const spin=PI*(ease(clock,2.13,2.5)-ease(clock,flip,3.94));
    const bob=sin((clock-3.5)*16)*arc(clock,3.5,4.82);
    // Lift the leading edge over the heads before lowering the shield.
    const y=20.8-7.85*cover+3.7*sweep+3.6*kick-3.27*insideOut+.45*bob;
    const z=baseZ+19.4*cover+4.8*sweep+2.9*kick;
    const pitch=1.52*cover-.38*sweep+.10*insideOut;
    const tilt=.063*jiggle+.115*bob-.16*kick;
    const depth=1-2*insideOut+.08*jiggle;
    const shape=s(1,Math.abs(depth)<.015 ? .015 : depth,1);
    roof.base=mul(t(0,y,z),mul(rz(tilt),mul(rx(pitch),mul(ry(spin),shape))));
    const length=Math.hypot(y-3,z-baseZ);
    pole.base=mul(post,mul(rx(Math.atan2(z-baseZ,y-3)),s(1,length/17.8,1)));
    const scatter=arc(clock,flip+.02,flip+.9);
    if(scatter>.08){
        sparks.hide=false;
        const scale=.71+.42*scatter;
        sparks.base=mul(t(0,10+scatter,2),s(scale,scale,scale));
    }
}

export function islandShow(part,people){
    const tie=part(necktie),hat=part(sunhat),club=part(iron),glass=part(flute);
    const swish=part(b=>{
        for(const r of [.74,.86])b.col(shine).grid((u,v)=>{
            const a=u*.88+.06,k=r+.036*v*(1-u);
            return [sin(a)*k,-cos(a)*k,0];
        },10,1);
    });
    const glint=part(b=>{b.col(shine);star(b,0,0,0,.8);star(b,.69,.86,0,.34);});
    const roof=part(parasol),sparks=part(burst);
    const pole=part(b=>b.col('#e2b04a').cyl(0,0,0,.22,17.8,.16,10));
    // A real ball, just beyond his reach. It never leaves the tee.
    part(b=>b.col('#f54050').cyl(4.25,3.2,6.5,.12,.38,.17,9)
        .col('#f5ff4e').ball(4.25,3.84,6.5,.35,.35,.35,12));
    return (time,still,elapsed,struck,finale=-1)=>{
        const clock=still&&finale>=islandFinale.start?3.53:finale;
        const age=i=>still||!struck?Infinity:elapsed-struck[i];
        for(const p of people)flinch(p,time,age(p.i),still,clock);
        pinTie(tie,people[0],age(0),clock);
        tossHat(hat,people[1],people[2],age(1),clock);
        swing(club,swish,people[2],age(2),clock);
        toast(glass,glint,people[3],age(3),clock);
        gust(roof,pole,sparks,clock);
    };
}
