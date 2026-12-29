import { Builder, M } from './geom.js';

const ink='#1c244d',azure='#25577c',lapis='#17486a',brass='#be773a',leaf='#ffcd78';
const pearl=[1.78,1.83,1.52],mint=[.31,1.86,1.98],honey=[2,1.34,.44];
const pi=Math.PI, tau=pi*2;

export function dial(b,r,a=0,end=tau){
    for(const [radius,tint,thickness] of [[1,ink,1.24],[1.06,brass,.27],[.94,leaf,.2],[.9,mint,.082]]){
        b.col(tint).ring(0,0,0,r*radius,thickness,a,end,72,7);
    }
    const n=Math.round(96*(end-a)/tau);
    for(let i=0;i<=n;i++){
        const long=i%6===0;
        b.push().rz(a+(end-a)*i/n).at(r,0,0);
        b.col(long?leaf:'#aa8a63').box(0,0,1.25,long?2:.82,long?.27:.12,.12);
        if(long)b.col(mint).at(0,0,1.48).rz(pi/4).box(0,0,0,.41,.41,.32);
        b.pop();
    }
}

function telescope(b){
    // The missing upper sector leaves an open path through the moon.
    b.push().at(0,23.5,-44);
    dial(b,21.5,.775*pi,2.225*pi);
    b.col(leaf).ring(0,0,0,24.8,.12,.837*pi,2.163*pi,92,6);
    b.col(pearl).ring(0,0,0,18.46,.063,.82*pi,2.18*pi,92,5);
    b.col(azure).ring(0,0,0,25.3,.25,.85*pi,2.15*pi,92,5);
    for(const sign of [-1,1]){
        b.push().sc(sign,1,1);
        for(let j=0;j<6;j++){
            const a=pi*(.214-.039*j),x=Math.cos(a)*21.5,y=Math.sin(a)*21.5;
            const len=[6,10.5,5.6,8,4,6][j];
            b.col(brass).cyl(x,y-len,0,.054,len,.054,5);
            b.col(j%2?mint:pearl).at(x,y-len,0).cyl(0,-1,0,.03,1,.42,6)
                .cyl(0,0,0,.42,.56,.04,6).at(-x,len-y,0);
        }
        b.push().rz(.225*pi).at(21.5,0,0);
        b.col(brass).cyl(0,-1,0,1.64,1.2,1.7,12);
        b.col(leaf).cyl(0,.2,0,1.31,5.4,.08,9);
        b.col(pearl).ball(0,6,0,.48,.59,.48,8);
        b.pop().pop();
    }
    b.pop();
}

function plinth(b,x,z,h,r,sign){
    b.push().at(x,0,z).ry(.24*sign);
    b.col(ink).cyl(0,-3,0,r*1.64,5,r*1.61,7);
    b.col(azure).cyl(0,1.2,0,r*1.5,1.3,r*1.24,7);
    b.col(lapis).cyl(0,2,0,r,h-2,.64*r,8);
    for(const f of [.22,.75,.97]){
        b.col(f===.75?brass:leaf).cyl(0,h*f,0,r*(1.22-.39*f),.46,r*(1.19-.39*f),8);
    }
    for(let i=0;i<6;i++){
        b.push().ry(i*tau/6).at(r*.926,h*.486,0).rz(.36*r/h);
        b.col(ink).box(0,0,0,r*.36,h*.537,r*.32);
        b.col(brass).box(.19*r,0,0,.06,h*.5,.17);
        b.pop();
    }
    b.col(ink).cyl(0,h,0,r*1.21,.65,r*1.05,9);
    b.col(mint).cyl(0,h+.65,0,r*.98,.23,r*.98,9);
    b.col(azure).cyl(0,h+.88,0,r*1.1,1.52,r*.6,9);
    b.col(leaf).cyl(0,h+2.38,0,r*.51,1.46,r*.13,8);
    b.col(honey).ball(0,h+4,0,.52,.69,.52,8);
    b.pop();
}

function rocks(b){
    for(const sign of [-1,1]){
        for(let i=0;i<37;i++){
            const a=i*139.57+sign*7;
            const x=sign*(37+i*3.6+Math.sin(a)*9);
            const z=-28+Math.cos(a*.65)*5-i*3.5+Math.sin(a)*9;
            const h=5+(1.4+Math.sin(a))*(3+i*.45);
            const r=5+3*Math.cos(a*.4)+i*.37;
            b.push().at(x,-4,z).ry(a).rz(.09*Math.cos(i*.6)+sign*.18);
            b.col(['#151f49','#243861','#22406d'][i%3]).cyl(0,0,0,r,h,r*.58,6);
            b.col('#306581').cyl(0,h,0,r*.61,h*.082,r*.5,6);
            if(i%3===0)b.col(mint).cyl(0,h*.86,0,r*.686,.25,r*.684,6);
            b.pop();
        }
        plinth(b,sign*18,-41,10,3.26,sign);
        plinth(b,sign*28,-32,20+sign*4,2.82,sign);
        plinth(b,sign*37,-25,10,1.91,sign);
        plinth(b,sign*26,-6,8+sign*3,1.5,sign);
        for(let j=0;j<5;j++)plinth(b,sign*(48+12*j),-64-j*9,28+12*Math.sin(2*j+sign),3,sign);
        for(let i=0;i<13;i++){
            const x=sign*(24+i*3.8+Math.sin(i*5.3)*2);
            const h=2+2*(1.2+Math.sin(i*1.05+sign));
            const z=12+Math.cos(i*1.36)*9;
            b.push().at(x,-3,z).ry(i*2.7).rz(-.22*sign);
            b.col(ink).cyl(0,0,0,1.2+i*.31,h,1.2+i*.14,5);
            b.col(azure).cyl(0,h,0,1.2+i*.14,1.3,1+i*.11,5);
            b.pop();
        }
    }
}

function compass(b){
    // Two concentric gimbals hold the star still as the sea moves.
    b.col(ink).ball(0,0,-.44,1.38,1.38,.19,18);
    b.col(brass).ring(0,0,0,1.61,.089,0,tau,30,6);
    b.col(leaf).ring(0,0,0,1.45,.043,0,tau,30,5);
    b.push().ry(.98).rx(-.38).col('#50ebef').ring(0,0,0,1.76,.064,0,tau,32,6).pop();
    for(let i=0;i<4;i++){
        b.push().rz(i*pi/2).col(honey).ball(0,1.61,0,.144,.22,.144,7).pop();
    }
    b.col(brass).cyl(0,-2.14,0,.11,.41,.24,8);
    b.col(mint).ball(0,-2.18,0,.135,.15,.135,6);
}

function jewel(b){
    for(let i=0;i<8;i++){
        const major=i%2===0;
        b.push().rz(pi*i/4);
        b.col(major?pearl:honey).cyl(0,0,0,major?.38:.19,major?(i%4===0?1.29:1.05):.82,.016,5);
        b.pop();
    }
    b.col(pearl).ball(0,0,0,.415,.415,.415,9);
}

export function scenery(R){
    const pieces=[];
    function add(g,glow=0){
        const p={g,m:M.id(),glow};
        pieces.push(p);return p;
    }
    function build(draw){
        const b=new Builder();
        draw(b);return R.mesh(b);
    }
    add(build(rocks),.11);
    add(build(telescope),.35);
    const g=build(compass),core=build(jewel);
    const stars=[0,1,2].map(()=>({rim:add(g,.52),core:add(core,1)}));
    return {pieces,stars};
}
