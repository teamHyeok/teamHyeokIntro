/** Deck-scale figures. The first salute passes along the rail from the
 * youngest lookout to the captain. Moving limbs pivot at the shoulder. */
import { Builder, M, V } from './geom.js';
const pi=Math.PI,tau=2*pi;
const ink='#161432',velvet='#24204a',brass='#df8c36',gold='#ffcc60',
    cream='#fff3ca',red='#db2540',palm='#65cd56',dew='#b2ed6e',
    spring='#4ac388',light=[2,1.43,.54];
const colors=[palm,spring,'#9fcb46'];
const clamp=x=>Math.min(1,Math.max(0,x));
const ease=x=>clamp(x)**2*(3-2*clamp(x));
const chain=(...parts)=>parts.reduce(M.mul);

function cap(b){
    b.push().at(0,2.02,-.124).rz(-.11);
    b.col(red).ball(0,-.01,-.25,.79,.48,.59,14);
    b.col(velvet).ball(0,.21,-.2,.96,.53,.71,14);
    const brim=[[-1.23,.03],[-.73,-.16],[0,-.2],[.73,-.16],[1.23,.03],[1.39,.49],
        [.89,.38],[.58,.61],[.42,.83],[.19,.94],[-.19,.94],[-.42,.83],[-.58,.61],[-.89,.38],[-1.39,.49]];
    b.push().at(0,0,.29).rx(-.24).col(ink).slab(brim,.19);
    b.col(gold).tube([...brim,brim[0]].map(([x,y])=>[x,y,.098]),.045,5);
    b.col('#b46632').tube(brim.slice(0,5).map(([x,y])=>[x,y+.086,.102]),.032,4);
    b.col(red).ball(0,.354,.12,.275,.275,.046,12);
    for(let j=0;j<4;j++)b.push().at(0,.354,.18).rz(j*pi/2).col(light).cyl(0,0,0,.09,j%2?.27:.35,.005,5).pop();
    b.pop();
    b.col('#edf9cc').tube([[-.72,.38,-.14],[-1,.79,-.17],[-1.31,.94,-.22],[-1.64,.91,-.26]],q=>.021+.135*Math.sin(pi*q),7);
    b.pop();
}

function captain(b,i){
    const chief=!i,skin=colors[i];
    // Boots, open coat with lapels and brass buttons, knotted scarf.
    b.fuse(()=>{
        for(const side of [-1,1]){
            b.col(skin).ball(.39*side,.28,.06,.334,.23,.31,10);
            b.col('#84d952').ball(.36*side,.097,.25,.29,.11,.36,10);
        }
        b.col(chief?'#2f3074':cream).ball(0,.62,-.054,.602,.62,.483,14);
        b.col(chief?red:ink).ball(0,.51,.016,.627,.112,.502,13);
        b.col(cream).ball(0,.64,.184,.336,.44,.386,12);
    });
    for(const side of [-1,1]){
        b.col(chief?gold:'#245575').tube([[side*.35,.95,.32],[side*.24,.77,.49],[side*.33,.33,.38]],.055,5);
        if(chief)for(let j=0;j<2;j++)b.col(gold).ball(side*.396,.42+.22*j,.37,.063,.062,.061,6);
    }
    b.col(i===2?'#3b65d6':red).cyl(0,.9,0,.64,.25,.73,16);
    if(chief)b.col(light).ball(0,.97,.645,.115,.115,.068,8);
    b.fuse(()=>{
        b.col(skin).ball(0,1.46,0,.998,.636,.724,19);
        b.col(chief?dew:'#c8f8ab').ball(0,1.28,.394,.83,.36,.37,16);
        for(const side of [-1,1]){
            b.col(skin).ball(side*.505,1.88,.248,.434,.475,.421,13);
            b.col('#ff9272').ball(side*.69,1.407,.55,.159,.081,.073,9);
            b.col('#216141').ball(side*.081,1.596,.707,.037,.047,.041,7);
        }
    });
    for(const side of [-1,1]){
        if(chief&&side>0){
            b.col(ink).push().at(.497,1.891,.578).rz(.14).ball(0,0,0,.395,.381,.171,13).pop();
            b.col(ink).tube([[-.91,1.63,.32],[-.36,1.63,.66],[.1,1.71,.721],[.6,1.93,.655],[.92,2.18,.343]],.04,6);
            b.col(gold).ring(.933,1.43,.194,.168,.042,0,tau,12,5);
        }else{
            b.col(ink).ball(side*.499,1.894,.538,.347,.371,.162,13);
            b.col(cream).ball(side*.49,1.898,.597,.301,.334,.164,12);
            const x=side*.45;
            b.col(ink).ball(x,1.861,.72,.173,.212,.095,10);
            b.col([1.86,1.92,2]).ball(x-.058,1.931,.807,.059,.069,.036,7);
        }
    }
    b.col('#461c37').ball(0,1.276,.716,.372,.166,.065,14);
    b.col('#fa776c').ball(-.045,1.206,.756,.199,.079,.032,9);
    const smile=Array.from({length:17},(_,j)=>{
        const x=j/8-1;return [x*.62,1.37-.144*(1-x*x),.76-.17*x*x];
    });
    b.col(ink).tube(smile,.039,5);
    if(chief)b.col(light).box(.176,1.277,.793,.137,.144,.058);
    if(chief)cap(b);
    else{
        b.push().at(.19,2.24,-.04).rz(-.21);
        b.col(ink).cyl(0,-.12,0,.653,.16,.73,13);
        b.col(i===1?cream:red).cyl(0,.04,0,.7,.285,.847,13);
        b.col(brass).cyl(0,.3,0,.852,.061,.84,13);
        b.pop();
    }
}

function arm(b,i,side){
    const skin=colors[i];
    b.col(i?cream:velvet).tube([[0,0,0],[.306,.104,.084],[.49,.332,.18]],.186,8);
    b.col(i?'#266b76':gold).ball(.441,.297,.17,.223,.156,.229,9);
    b.fuse(()=>{
        b.col(skin).ball(.572,.451,.206,.205,.242,.149,9);
        for(let j=-1;j<=1;j++){
            const x=.64+.175*j,y=.74-.076*Math.abs(j);
            b.col(skin).tube([[.59,.55,.21],[x,y,.228]],.061,5);
            b.col('#9dee79').ball(x,y,.229,.091,.103,.071,7);
        }
    });
    if(!i&&side<0){
        // A brass spyglass on the hand opposite the salute.
        b.push().at(.569,.57,.219).rx(pi/2).rz(.246);
        b.col(brass).cyl(0,-.55,0,.12,1.14,.226,10);
        b.col(ink).cyl(0,.31,0,.251,.301,.28,10);
        b.col(gold).cyl(0,.557,0,.279,.105,.286,11);
        b.col([.32,1.57,1.83]).cyl(0,.662,0,.189,.009,.189,11);
        b.pop();
    }
}

export function piratePose(i,t,age,reduced){
    const delay=[.46,0,.228][i],time=age-delay;
    const jump=age==null||reduced?0:Math.sin(clamp(time/.68)*pi);
    const greet=age==null?0:reduced?1:ease(time/.28)*(1-ease((time-2.49)/.42));
    const wind=reduced?0:Math.sin(t*1.82+i*1.95);
    const at=[[-3.48,10.48,19.28,-.7,1.42],[-5.04,6.38,9.49,-1.11,1.15],[-5.08,6.25,4.21,-.87,1.09]][i];
    const [x,y,z,yaw,s]=at;
    const hop=jump*(i?1.55:.75),nod=.055*wind+jump*(i?.24:-.15);
    const m=chain(M.t(x,y+hop,z),M.ry(yaw+.078*wind),M.rz(nod),M.s(s,s,s));
    const wave=reduced?.21:Math.sin((time-.21)*13.71)*.51;
    const arms=[-1,1].map(side=>{
        const angle=side<0?(i?-.71+1.37*greet:-.99-.12*wind):-.61+.126*wind+greet*(.96+wave);
        return chain(m,M.t(side*.48,.796,side>0?.11+greet*.27:.05),M.s(side,1,1),M.rz(angle));
    });
    return {m,arms};
}

export function frogCrew(R,W){
    const pick=W.picks.indexOf('frog')+1;
    function part(draw){
        const b=new Builder();
        draw(b);
        const p={g:R.mesh(b),m:M.id(),base:M.id(),on:W.frog,pick,glow:.46,key:'frog',hide:true};
        W.parts.push(p);
        return p;
    }
    // Treadboards sit behind the bulwark. Brass garlands hang from
    // both masts, sagging between their actual attachment points.
    const trim=part(b=>{
        b.col('#70422e').box(-3.27,9.72,19.23,2.57,1.49,2.12)
            .box(-4.79,5.69,9.4,1.58,1.41,1.44)
            .box(-4.79,5.63,4.24,1.58,1.25,1.57);
        for(const sign of [-1,1]){
            const rail=[[sign*4.5,9.39,23.68],[sign*4.83,9.34,21.12],[sign*5.16,9.23,18.63],[sign*5.51,9.17,17.33]];
            b.col(gold).tube(rail,.068,6);
            b.col(brass).tube([[sign*4.32,10.45,24.13],[sign*3.8,6.8,23],[sign*3.3,3.24,22.63]],.13,6);
            if(sign>0)for(const h of [9.21,8.45,7.63]){
                b.col(h===8.45?ink:gold).tube([[-4.22,h,23.95],[-2.6,h-.44,23.84],[0,h-.64,23.82],
                    [2.6,h-.44,23.84],[4.22,h,23.95]],.083,5);
            }
            const strand=u=>[sign*4.83*Math.sin(u*pi),29.6-u*15.2-6.1*Math.sin(pi*u),-1+u*13];
            b.col(ink).tube(Array.from({length:25},(_,j)=>strand(j/24)),.039,4);
            for(let j=1;j<16;j++){
                const [x,y,z]=strand(j/16);
                b.push().at(x,y,z).ry(-.63).rz(.13*Math.sin(j));
                if(j%2){
                    b.col([red,'#50d7ad',gold,cream][(j>>1)%4]);
                    b.slab([[-.426,0],[0,-1.36],[.426,0]],.046);
                }else b.col(light).ball(0,-.18,0,.174,.244,.174,6);
                b.pop();
            }
            for(let j=0;j<7;j++){
                const w=j/6,px=4.58+.94*w,pz=23.54-6.13*w,py=9.46-.26*w;
                b.col(brass).cyl(sign*px,py-.38,pz,.19,.42,.17,7);
                b.col(light).ball(sign*px,py-.23,pz,.154,.151,.155,7);
            }
        }
        b.push().at(0,8.53,24.21);
        b.col(ink).ball(0,0,0,1.24,1.24,.14,17);
        b.col(gold).ring(0,0,.09,1.19,.118,0,tau,20,6);
        for(let j=0;j<4;j++)b.push().rz(j*pi/2).col(light).cyl(0,0,.21,.253,j%2?.68:.995,.005,5).pop();
        b.pop();
    });
    const crew=[0,1,2].map(i=>({
        body:part(b=>captain(b,i)),
        arms:[-1,1].map(side=>part(b=>arm(b,i,side)))
    }));
    return {
        step(active,t,age,still){
            trim.hide=!active;
            for(let i=0;i<crew.length;i++){
                const {body,arms}=crew[i];
                body.hide=arms[0].hide=arms[1].hide=!active;
                if(!active)continue;
                const pose=piratePose(i,t,age,still);
                body.base=pose.m;
                arms[0].base=pose.arms[0];arms[1].base=pose.arms[1];
            }
        }
    };
}

export function greetDepth(age,from=0){
    const rise=from+(1-from)*ease(age/1.33),fall=1-ease((age-3.38)/1.68);
    return rise*fall;
}
export function greetCamera(view,ship,age,aspect,still=false){
    const k=still?1:greetDepth(age,ship.closeup);
    if(!k)return view;
    const side=.71-.24*Math.min(1,aspect),r=Math.max(20,13/aspect);
    const eye=V.add(ship.pos,[-3.42-Math.sin(side)*r,14.1,17+Math.cos(side)*r]);
    const aim=V.add(ship.pos,[.31,12.16,19.28]);
    const dir=V.norm(V.sub(aim,eye));
    return {eye:V.mix(view.eye,eye,k),dir:V.norm(V.mix(view.dir,dir,k)),fov:view.fov};
}
