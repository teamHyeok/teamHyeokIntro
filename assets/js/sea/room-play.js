// Six interiors for a sports club, a paper mystery, two musical and tactile
// workshops, a championship hall and the black-and-white restaurant map.
import { M } from './geom.js';

const {PI,sin,cos}=Math, tau=2*PI, both=[-1,1];
const ink='#231e36', wood='#673437', oak='#bd6741', honey='#e99852', ivory='#fff0cf';
const red='#cb314c', teal='#218583', navy='#28467d', mist='#a9cfdb', peach='#ff967d';
const brass='#ffbe53', lit=[2.28,1.42,.43], white=[2.3,2.11,1.59], aqua=[.69,2.1,1.91];
const pink='#ff7fb1', mint='#74dfbb', lilac='#a597f6';
const pose=(x,y,z,r)=>M.mul(M.t(x,y,z),r);

function frame(b,x,y,z,w,h,c,border=wood){
    b.col(border).box(x,y-h/2,z,w,h,.1);
    b.col(c).box(x,y-h/2+.079,z+.055,w-.158,h-.158,.033);
}

function beam(b,a,d,r,c){
    b.col(c).tube([a,d],r,6);
}

// A flat disk facing the entrance.
function disk(b,x,y,z,r,c,depth=.035,n=24){
    b.push().at(x,y,z).rx(PI/2).col(c).cyl(0,-depth,0,r,depth,r,n).pop();
}

function bench(b,x,z,w,h,d,c=wood,top=honey){
    b.col(c).box(x,h-.21,z,w-.06,.18,d-.07);
    b.col(top).box(x,h-.085,z,w,.085,d);
    for(const s of both)for(const j of both){
        const u=x+s*(w/2-.12),v=z+j*(d/2-.12);
        b.col(c).box(u,0,v,.108,h-.17,.108);
        b.col(brass).box(u,.025,v,.116,.086,.116);
    }
}

function linens(b,x,y,z,n){
    for(let i=0;i<n;i++){
        b.push().at(x,y+.108*i,z).ry(.084*sin(i*13));
        b.col([ivory,teal,red,mist][i%4]).box(0,0,0,.65,.105,.45);
        b.col(brass).box(.21,0,0,.035,.108,.456);
        b.col(wood).box(0,.052,.226,.59,.012,.006);
        b.pop();
    }
}

function paper(b,x,y,z,w,h,c,angle){
    b.push().at(x,y,z).rz(angle);
    b.col(c).box(0,-h/2,0,w,h,.014);
    b.col(ink).box(-.09*w,.22*h,.01,w*.58,.07*h,.009);
    for(let i=0;i<4;i++)b.col('#8d7267').box(0,h*(.074-.11*i),.009,w*(i===3 ? .4 : .75),.023*h,.009);
    b.col(red).ball(0,.39*h,.037,.034,.034,.029,6);
    b.pop();
}

// A pinned network of locations. Each drawn route joins a pair of markers.
function chart(b){
    frame(b,0,2.28,0,3.45,2.53,'#20364a',brass);
    b.fuse(()=>{
        for(let j=-4;j<=4;j++)b.col('#35566b').box(.34*j,1.13,.077,.012,2.29,.01);
        for(let j=-3;j<=3;j++)b.col('#35566b').box(0,2.27+.32*j,.077,3.19,.012,.01);
    });
    b.push().at(0,2.26,.104);
    b.col(teal).slab([[-.53,-.57],[-.37,-.13],[-.5,.17],[-.21,.43],[-.57,.52],[-.42,.79],[.26,1.01],[.56,.3],[.87,-.31],[.56,-.78],[-.13,-.84]].reverse(),.03);
    b.col(teal).ball(-.41,-1.015,0,.21,.082,.02,8);
    const stops=[[-.23,.56],[.26,.72],[.41,.29],[.02,.05],[.33,-.3],[.61,-.55],[-.18,-.64],[-.27,-.26]];
    stops.forEach(([x,y],i)=>{
        const [u,v]=stops[(i+1)%stops.length];
        beam(b,[x,y,.04],[u,v,.04],.013,brass);
        disk(b,x,y,.063,.088,ivory,.022,12);
        disk(b,x,y,.079,.057,i%2?red:lit,.017,12);
        const s=x>0?1:-1;
        b.col(mist).box(1.12*s,y,.031,.51,.028,.018);
    });
    b.pop();
}

function jacket(b,x,c,belt){
    b.push().at(x,0,-4.48);
    b.col(c).box(0,.58,0,.67,1.05,.137);
    b.col(ink).box(0,.578,.072,.026,.79,.01);
    for(const s of both){
        b.col(c).box(s*.335,2.23,0,.712,.415,.18);
        b.col(belt).box(s*.666,2.22,0,.062,.43,.194);
        b.col(c).box(s*.192,1.32,0,.38,1.28,.25);
        beam(b,[0,2.91,0],[s*.58,2.6,0],.034,oak);
        beam(b,[.32*s,2.56,.15],[-s*(s<0 ? .22 : 0),s<0?1.8:2.08,.15],.063,ivory);
    }
    b.col(belt).box(0,1.73,0,.86,.141,.336);
    b.col(belt).box(0,1.698,.179,.17,.2,.108);
    for(const s of both){
        b.push().at(0,1.76,.197).rz(.43*s);
        b.col(belt).box(0,-.498,0,.113,.47,.044);
        if(s===1)b.col(ink).box(0,-.44,0,.12,.096,.049);
        b.pop();
    }
    disk(b,.237,2.23,.16,.1,red);
    disk(b,.237,2.23,.181,.046,ivory);
    b.pop();
}

function club(b,{block,print,animate}){
    // Interlocking practice mats and a circular sparring area.
    for(let j=-3;j<=3;j++)for(let i=-3;i<=3;i++){
        const rim=Math.max(Math.abs(j),Math.abs(i))===3;
        b.col(rim?red:(i+j)%2?'#2c8490':'#318f96').box(i*.868,.027,j*.84-.66,.864,.032,.836);
    }
    b.push().at(0,.063,-.66).rx(PI/2);
    for(const r of [.53,2.04])b.col(ivory).ring(0,0,0,r,.018,0,tau,60,4);
    b.pop();
    frame(b,0,2.11,-4.85,6.44,4.1,'#38405a');
    b.col(oak).box(0,2.92,-4.43,6.65,.112,.16);
    for(let i=0;i<3;i++){
        const x=(i-1)*1.95;
        jacket(b,x,[navy,ivory,ink][i],[lilac,ink,navy][i]);
        b.col(brass).box(x,2.88,-4.425,.09,.19,.18);
        b.col(lit).box(x,3.17,-4.49,1.1,.061,.06);
    }
    print('유 술 수 련 장',0,3.71,-4.68,2.88,.52,0,ivory,ink);
    block(0,-4.6,6.7,.69);
    for(const s of both){
        b.push().at(s*4.3,0,-1.35).ry(-s*PI/2);
        frame(b,0,2.51,0,3.41,2.43,s===1?'#b9774a':ink);
        if(s>0){
            for(let j=0;j<6;j++)paper(b,j%3-1,2.04+.95*Math.floor(j/3),.113,.75,.78,[ivory,mist,peach][j%3],.1*sin(j));
        }else{
            [ivory,navy,'#784898',wood,ink].forEach((c,i)=>{
                b.col(c).box(0,3.28-.423*i,.124,2.73,.223,.08);
                b.col(red).box(.99,3.28-.423*i,.17,.42,.22,.03);
                for(let j=0;j<i;j++)b.col(ivory).box(.89+.072*j,3.28-.423*i,.19,.026,.22,.015);
            });
        }
        b.pop();
        bench(b,s*3.83,-.21,.73,.53,2.6);
        linens(b,s*3.83,.53,-.89,3);
        block(s*3.83,-.21,.76,2.62);
    }
    // Kettlebells across from the bag.
    bench(b,3.25,-3.12,1.78,.48,.862);
    block(3.25,-3.12,1.78,.862);
    for(let j=-1;j<=1;j++){
        const x=3.25+j*.552, r=.218+.023*j;
        b.col([teal,navy,ink][j+1]).ball(x,.48+r,-3.12,r,r,r,11);
        b.col(ink).ring(x,.535+2*r,-3.12,.152,.039,0,tau,16,5);
        disk(b,x,.48+r,r-3.121,.074,brass,.027,12);
    }
    block(-3.38,-3.16,1.42,1.18);
    b.col(ink).cyl(-3.38,3.88,-3.16,.071,.89,.071,7);
    animate(q=>{
        for(const s of both)beam(q,[0,0,0],[s*.31,-.88,0],.027,brass);
        q.col(wood).lathe(0,0,0,[[0,-3.22],[.32,-3.22],[.42,-3.13],[.42,-1],[.31,-.87],[0,-.87]],16);
        for(const y of [-3.07,-1.26])q.col(red).cyl(0,y,0,.425,.18,.425,16,false,false);
        q.col(ivory).box(0,-1.98,.422,.34,.43,.017);
        disk(q,0,-1.765,.44,.126,red);
    },t=>pose(-3.38,3.91,-3.16,M.rz(.099*sin(t*2.23))));
}

function laundry(b,{block,print,animate}){
    // A row of enamel front-loaders. The laundry turns behind the fixed rim.
    for(let j=-1;j<=1;j++){
        const x=j*2.21;
        b.push().at(x,0,-4.06);
        b.col(ink).box(0,0,0,1.94,.18,1.36);
        b.col([teal,ivory,'#db7263'][j+1]).box(0,.16,0,2.12,2.13,1.46);
        b.col(ink).box(0,1.93,.729,1.97,.287,.049);
        disk(b,0,1.076,.762,.815,ink);
        b.col(mist).ring(0,1.076,.79,.777,.089,0,tau,32,6);
        b.col(navy).ring(0,1.076,.83,.66,.049,0,tau,32,6);
        b.col(ink).box(.77,.92,.894,.094,.36,.111);
        for(let i=0;i<4;i++)disk(b,.18+i*.13,2.067,.776,.038,i%2?lit:aqua,.022,9);
        disk(b,-.75,2.066,.78,.104,ivory);
        b.col(aqua).box(-.37,2.025,.77,.39,.086,.01);
        b.pop();
        animate(q=>{
            for(let i=0;i<6;i++){
                q.push().rz(i*PI/3).col([mist,pink,ivory,navy,peach,teal][i]);
                q.ball(0,.42,0,.26,.16,.04,9).pop();
            }
            for(let i=0;i<8;i++)disk(q,.285*cos(.71*i),.246*sin(i),.049,.046,white,.012,7);
        },t=>pose(x,1.076,-3.267,M.rz(sin(t*.84+j)*4.6)));
        print('0'+(j+2),x,2.64,-4.736,.74,.41,0,ink,ivory);
    }
    block(0,-4.05,6.58,1.75);
    // A slatted wash basket and a pile of bundled socks.
    b.push().at(2.236,0,-2.286);
    b.col(teal).box(0,0,0,1.162,.127,.852);
    for(let i=0;i<5;i++)b.col(ivory).box(0,.123+i*.136,0,1.163,.055,.834);
    for(let j=0;j<=8;j++)for(const s of both)b.col(teal).box((j-4)*.137,.1,s*.428,.048,.63,.056);
    b.col(teal).box(0,.699,0,1.206,.08,.929);
    for(let j=0;j<8;j++)b.col([mist,ivory,pink,navy][j%4]).ball(.223*(j%4-1.5),.765+.049*sin(j),j<4 ? .14 : -.14,.206,.17,.15,7);
    b.pop();
    block(2.236,-2.286,1.21,.928);
    const cord=Array.from({length:17},(_,i)=>[(i-8)*.52,4.1-.5*sin(i*PI/16),-4.18]);
    b.col(brass).tube(cord,.024,5);
    for(let i=0;i<7;i++){
        b.push().at(...cord[2+2*i]).rz(.135*sin(i));
        b.col([peach,ivory,teal,mist][i%4]).slab([[-.31,-.63],[.31,-.63],[.31,0],[-.31,0]],.04);
        for(const s of both)b.col(honey).box(.239*s,-.09,.03,.057,.159,.055);
        b.col(ink).box(0,-.56,.022,.62,.038,.01);
        b.pop();
    }
    // Investigation wall with string, six clipped exhibits and an open file.
    b.push().at(-4.26,0,-1.43).ry(PI/2);
    frame(b,0,2.55,0,4.9,2.53,'#9d6342');
    const pins=[[-1.71,3.08],[.1,2.08],[1.52,3.02],[1.71,1.99],[-1.48,1.89],[-.25,3.17]];
    pins.forEach(([x,y],i)=>{
        paper(b,x,y,.133,.69,.77,i%2?ivory:mist,.16*sin(i));
        const [u,v]=pins[(i+1)%pins.length];
        beam(b,[x,y+.28,.21],[u,v+.28,.21],.018,red);
        disk(b,x,y+.28,.232,.061,red,.056,8);
    });
    b.pop();
    bench(b,-3.61,-1.4,1.18,.91,3.4);
    block(-3.61,-1.4,1.34,3.55);
    for(let j=0;j<4;j++){
        b.push().at(-3.56,.944,-2.39+j*.58).ry(j*.27).rx(-PI/2);
        paper(b,0,0,0,.53,.67,ivory,j*.07);
        b.pop();
    }
    b.push().at(-3.4,1.01,-.44).rx(-PI/2);
    b.col(ink).ring(0,0,0,.226,.029,0,tau,18,5);
    beam(b,[.16,-.16,0],[.41,-.41,0],.044,wood);
    b.pop();
    print('사 건 기 록',-4.12,4.024,-1.45,2.07,.31,PI/2);
    bench(b,3.76,-1.38,1.03,.89,3.94);
    block(3.76,-1.38,1.06,3.97);
    for(let j=0;j<5;j++)linens(b,3.78,.89,-2.96+j*.77,2+(j*3)%5);
    for(let j=0;j<2;j++){
        b.col(oak).box(4.05,1.97+j*.92,-1.45,.77,.08,3.85);
        for(let i=0;i<7;i++){
            b.col([teal,ivory,red][(i+j)%3]).lathe(3.98,2.05+j*.92,-2.96+.48*i,[[.15,0],[.15,.34],[.08,.41],[.08,.54],[0,.54]],9);
            b.col(brass).cyl(3.98,2.58+j*.92,-2.96+.48*i,.09,.06,.09,8);
        }
    }
}

function guitar(b,c){
    const points=[];
    for(let i=0;i<32;i++){
        const a=tau*i/32;
        points.push([cos(a)*(.42-.126*cos(4*a)-.043*sin(a)),.64*sin(a)]);
    }
    b.col(c).slab(points,.16,true);
    b.col(wood).box(0,.37,0,.137,1.21,.21);
    b.col(c).box(0,1.56,0,.2,.34,.159);
    disk(b,0,.143,.098,.164,brass,.019);
    disk(b,0,.143,.111,.139,ink,.018);
    b.col(wood).box(0,-.354,.097,.37,.085,.06);
    for(let k=0;k<14;k++)b.col(brass).box(0,.48+.073*k,.118,.14,.013,.016);
    b.fuse(()=>{
        for(let i=0;i<6;i++){
            b.col(ivory).box((i-2.5)*.023,-.303,.133,.007,2.125,.01);
            disk(b,.109*(i%2?1:-1),1.63+.09*Math.floor(i/2),.131,.029,brass,.082,7);
        }
    });
}

function tuner(b,{block,print,animate}){
    // A brass moving-coil pitch meter in a cat-shaped case.
    b.push().at(0,2.73,-4.53);
    b.col('#f2ac50').ball(0,0,0,1.99,1.125,.189,24);
    for(const s of both){
        b.push().at(1.18*s,.55,0).rz(-s*.34);
        b.col('#f2ac50').slab([[-.55,0],[.55,0],[0,1.03]],.19);
        b.col(pink).slab([[-.31,.16],[.31,.16],[0,.84]],.21);
        b.pop();
        for(let i=-1;i<=1;i++)beam(b,[1.72*s,-.21+i*.114,.14],[2.41*s,-.34+i*.28,.17],.024,brass);
        disk(b,1.39*s,-.25,.205,.088,ink);
        disk(b,1.56*s,-.44,.194,.086,peach);
    }
    b.col(ink).ball(0,0,.09,1.24,.86,.136,24);
    for(let i=-12;i<=12;i++){
        b.push().at(0,-.53,.265).rz(i*.068);
        b.col(Math.abs(i)<3?aqua:i%3?ivory:lit).box(0,1.01,0,.049,i%3 ? .123 : .232,.026);
        b.pop();
    }
    b.pop();
    animate(q=>{
        q.col(lit).slab([[-.047,0],[.047,0],[.028,1.038],[0,1.155],[-.028,1.038]],.026);
        disk(q,0,0,.05,.133,brass,.086);
    },t=>pose(0,2.2,-4.236,M.rz(.61*sin(t*2)*(.54+.46*cos(.8*t)))));
    print('A   440 Hz',0,1.803,-4.29,1.23,.252,0,ivory,ink);
    // Four octaves with the raised black keys in groups of two and three.
    b.col(ink).box(0,0,-3.654,3.92,1.44,.773);
    b.col(wood).box(0,.684,-3.14,4.16,.163,.894);
    b.col(brass).box(0,1.37,-3.241,3.96,.052,.058);
    for(let i=0;i<28;i++){
        const x=(i-13.5)*.137;
        b.col(ivory).box(x,.847,-3.035,.132,.106,.622);
        if(![2,6].includes(i%7))b.col(ink).box(x+.068,.95,-3.164,.084,.093,.354);
    }
    for(const s of both){
        b.col(ink).box(1.97*s,0,-2.869,.17,1.02,.198);
        b.col(brass).box(1.97*s,.05,-2.869,.18,.12,.212);
        b.col(brass).box(.113*s,.024,-3.116,.119,.05,.38);
        for(let i=0;i<2;i++){
            b.push().at(s*4.19,1.55,-2.52+2.21*i).ry(-s*PI/2).rz(.12*s);
            guitar(b,[red,teal,honey,lilac][2*i+(s>0?1:0)]);
            b.pop();
        }
        for(let i=0;i<3;i++){
            const y=.91+i*1.258;
            disk(b,s*3.24,y,-4.628,.562,ink,.08);
            for(const r of [.331,.43,.507])b.col(navy).ring(s*3.24,y,-4.615,r,.009,0,tau,24,4);
            disk(b,s*3.24,y,-4.605,.214,[red,brass,teal][i]);
            disk(b,s*3.24,y,-4.587,.034,ivory);
        }
        b.col(wood).box(3.721*s,0,-1.432,1,.811,4.23);
        for(let i=0;i<12;i++)b.col(ink).box(s*3.201,.047+i*.056,-1.432,.05,.035,4.056);
        block(s*3.72,-1.432,1.09,4.26);
    }
    // A wind-up pyramid metronome on the piano.
    b.push().at(-1.391,1.44,-3.526);
    b.col(oak).slab([[-.232,0],[.232,0],[.059,.635],[-.059,.635]],.243);
    b.col(ink).box(0,0,0,.503,.066,.308);
    b.col(ink).box(0,.118,.127,.121,.505,.029);
    for(let j=0;j<7;j++)b.col(ivory).box(0,.217+j*.057,.147,.072,.016,.022);
    b.pop();
    animate(q=>{
        q.col(brass).box(0,0,0,.032,.617,.026);
        q.col(ink).box(0,.368,0,.109,.113,.048);
    },t=>pose(-1.391,1.563,-3.34,M.rz(.37*sin(t*4.38))));
    bench(b,0,-2.105,1.57,.597,.561,wood,red);
    block(0,-3.397,4.19,1.409);
    block(0,-2.105,1.57,.561);
}

const candy=[pink,mint,lilac,'#ffbf43','#7cb8ff',peach];
function tactile(b,{block,print,animate}){
    // A toy press and a soft mascot. The plunger follows the moving crown.
    const z=-2.94;
    b.col(lilac).cyl(0,0,z,1.09,.646,1.14,24);
    b.col(ivory).cyl(0,.644,z,1.21,.11,1.21,24);
    b.col(pink).cyl(0,.754,z,1.094,.12,1.094,24);
    for(const s of both){
        b.col(mint).cyl(1.373*s,0,z,.128,3.43,.128,12);
        for(let j=0;j<6;j++)b.col(lilac).cyl(1.373*s,.35+.52*j,z,.138,.151,.138,12);
    }
    b.col(pink).box(0,3.32,z,3.15,.473,.882);
    b.col(peach).cyl(0,3.86,z,.335,.348,.319,12);
    b.col(lilac).box(0,3.727,z,3.19,.156,.92);
    print('말 랑 이',0,3.548,z+.452,1.6,.31,0,ink,ivory);
    const squash=t=>.5-.5*cos(t*2.15);
    const height=t=>1.67-.78*squash(t);
    animate(q=>{
        q.col('#ffac89').ball(0,.5,0,.82,.5,.755,20);
        for(const s of both){
            q.col(peach).ball(.46*s,.835,0,.214,.112,.17,9);
            q.col(ink).ball(.258*s,.541,.716,.062,.073,.041,9);
            q.col(ivory).ball(.246*s,.57,.754,.025,.024,.013,7);
            q.col(pink).ball(.427*s,.44,.64,.116,.043,.044,8);
        }
        q.col(wood).ring(0,.492,.759,.083,.016,PI,2*PI,12,5);
    },t=>pose(0,.874,z,M.s(1+.27*squash(t),height(t),1+.18*squash(t))));
    animate(q=>{
        q.col(mint).cyl(0,0,0,1.018,.158,1.018,24);
        q.col(ivory).cyl(0,.158,0,.909,.09,.87,20);
        q.col(lilac).cyl(0,.245,0,.264,1.362,.264,14);
    },t=>M.t(0,.874+height(t),z));
    block(0,z,3.05,2.45);
    for(const s of both){
        b.push().at(s*4.245,0,-1.55).ry(-s*PI/2);
        frame(b,0,2.471,0,5.14,3.185,ivory,lilac);
        for(let i=0;i<9;i++)for(let j=0;j<5;j++){
            b.col(candy[(i+j+(s>0?1:0))%6]).ball((i-4)*.54,1.35+j*.56,.081,.226,.223,.19,9);
        }
        b.pop();
        bench(b,s*3.61,-1.408,1.228,.695,4.445,lilac,ivory);
        block(s*3.61,-1.408,1.23,4.45);
        for(let j=0;j<7;j++)for(const k of both){
            b.col(ink).box(s*3.61+k*.265,.695,-3.23+j*.587,.526,.063,.526);
            b.col(candy[(j+(k>0?1:4))%6]).box(s*3.61+k*.265,.748,-3.23+j*.587,.498,.151,.492);
            b.col(white).box(s*3.61+k*.265,.9,-3.23+j*.587,.143,.013,.062);
        }
        for(let i=0;i<6;i++)b.col(candy[i]).ring(2.953*s,2.21,-4.619,1.19-i*.165,.085,0,PI,21,7);
        for(let i=-2;i<=2;i++)b.col(ivory).ball(2.953*s+i*.46,2.167,-4.55,.408,.31+.172*(i%2),.229,9);
    }
}

function cup(b){
    b.col(ink).cyl(0,0,0,.387,.18,.352,12);
    b.col(brass).box(0,.043,.35,.33,.092,.025);
    b.col(brass).lathe(0,.18,0,[[.31,0],[.32,.087],[.107,.16],[.075,.33],[.112,.5],[.334,.61],[.49,.91],[.533,1.18],[.448,1.18],[.392,1.015],[0,.889]],20);
    b.col(lit).cyl(0,1.327,0,.55,.058,.55,20,false,false);
    for(const s of both){
        b.col(brass).tube([[.49*s,1.241,0],[.76*s,1.272,0],[.79*s,1.139,0],[.664*s,.942,0],[.346*s,.794,0]],.058,8);
        b.push().ry(s<0?PI:0);
        disk(b,0,1.06,.481,.165,red,.035,14);
        b.pop();
    }
    b.push().at(0,1.06,.52);
    b.col(white).slab(Array.from({length:10},(_,i)=>{
        const a=i*PI/5+PI/2,r=i%2 ? .061 : .136;
        return [r*cos(a),r*sin(a)];
    }),.024);
    b.pop();
}

function tournament(b,{block,print,animate}){
    frame(b,0,2.351,-4.851,7.66,3.77,'#172347',brass);
    print('C H A M P I O N S H I P',0,3.864,-4.741,4.62,.424,0,brass,ink);
    for(const s of both){
        // Eight starting slots converge on the presentation dais.
        for(let j=0;j<3;j++){
            const n=8>>j,step=.338*2**j,x=(3.01-.89*j)*s;
            for(let i=0;i<n;i++){
                const y=2.133+(i-(n-1)/2)*step;
                b.col(i%2?mist:brass).box(x,y,-4.739,.662,.128,.042);
                b.col(ivory).box(x-.43*s,y+.044,-4.752,.274,.034,.033);
                if(i%2===0)b.col(ivory).box(x-.552*s,y+.044,-4.752,.037,step,.034);
            }
        }
        b.push().at(4.262*s,0,-1.394).ry(-s*PI/2);
        if(s===1)chart(b);
        else {
            frame(b,0,2.42,0,3.87,2.89,ivory,navy);
            for(let j=0;j<5;j++)for(let i=0;i<7;i++){
                const x=(i-3)*.494,y=2.908-j*.411;
                b.col(i===0?peach:mist).box(x,y,.077,.456,.367,.035);
                if((i+2*j)%5===0)disk(b,x,y+.167,.128,.119,red);
            }
        }
        b.pop();
        print(s===1?'전국 대회 지도':'대회 일정',s*4.119,3.595,-1.394,2.12,.343,-s*PI/2);
        bench(b,3.764*s,-1.394,.807,.834,4.125,navy,brass);
        for(let j=0;j<4;j++){
            b.push().at(3.764*s,.835,-2.89+j).ry(-s*PI/2).sc(.436);
            cup(b);
            b.pop();
        }
        block(3.764*s,-1.394,.84,4.18);
    }
    for(let j=-1;j<=1;j++){
        const h=[.79,1.092,.618][j+1],x=j*1.559;
        b.col(j?navy:ink).box(x,0,-2.96,1.539,h,1.312);
        b.col([mist,brass,oak][j+1]).box(x,h,-2.96,1.55,.098,1.331);
        print(['2','1','3'][j+1],x,h/2,-2.291,.49,.454,0,ivory,j?navy:ink);
    }
    block(0,-2.96,4.71,1.41);
    animate(cup,t=>pose(0,1.19,-2.96,M.ry(t*.69)));
    for(let j=0;j<13;j++){
        const x=(j-6)*.606,y=3.941+.37*(x/3.72)**2;
        b.push().at(x,y,-2.04);
        b.col([red,ivory,navy][j%3]).slab([[-.237,0],[0,-.409],[.237,0]],.031);
        b.pop();
        if(j>0)beam(b,[x-.61,3.941+.37*((x-.61)/3.72)**2,-2.04],[x,y,-2.04],.024,brass);
    }
}

function chef(b,{block,print,animate}){
    // A monochrome pass. The raised cloche reveals a plated tasting course.
    b.push().at(0,.17,-4.717);
    chart(b);
    b.pop();
    print('셰프의 식당 지도',0,3.993,-4.618,3.24,.364,0,ivory,ink);
    for(const s of both){
        const main=s===1?ivory:ink,accent=s===1?ink:ivory;
        b.push().at(s*4.31,0,-1.41).ry(-s*PI/2);
        for(let j=0;j<8;j++)for(let i=0;i<12;i++)
            b.col((i+j)%2?main:accent).box((i-5.5)*.437,.711+j*.436,0,.429,.428,.089);
        b.col(brass).box(0,3.22,.218,5.17,.059,.068);
        for(let j=0;j<5;j++){
            const x=(j-2)*.95,r=.276+(j%3)*.06;
            b.col(wood).box(x,2.65,.218,.103,.611,.094);
            disk(b,x,2.389,.32,r,oak,.135);
            disk(b,x,2.389,.35,r*.81,ink,.034);
            b.col(brass).ring(x,2.389,.351,r,.024,0,tau,20,4);
        }
        b.pop();
        b.col(main).box(3.711*s,0,-1.51,1.26,1.026,5.214);
        b.col(mist).box(3.711*s,1.026,-1.51,1.323,.09,5.231);
        block(3.711*s,-1.51,1.37,5.25);
        for(let i=0;i<5;i++){
            const z=.44-i*.953;
            b.col(accent).box(3.066*s,.182,z,.054,.7,.879);
            b.col(brass).box(3.003*s,.681,z,.091,.065,.506);
            if(i%2===0){
                b.col(ink).cyl(3.61*s,1.122,z,.382,.069,.382,16);
                b.col(oak).cyl(3.61*s,1.191,z,.27,.312,.363,16);
                b.col(brass).cyl(3.61*s,1.5,z,.384,.062,.384,16);
                b.col(wood).ball(3.61*s,1.577,z,.077,.081,.078,7);
            }else{
                for(let j=0;j<5;j++)b.col(accent).cyl(3.61*s,1.122+.048*j,z,.239,.047,.337,16);
            }
        }
        b.col(main).box(s*1.258,0,-2.777,2.515,1.07,1.25);
        b.col(accent).box(s*1.258,1.07,-2.777,2.515,.098,1.32);
        frame(b,1.258*s,.514,-2.136,2.28,.789,main,brass);
        print(s>0?'白':'黑',1.258*s,.528,-2.046,.568,.516,0,accent,main);
        b.col(wood).cyl(s*1.258,1.17,-2.777,.69,.053,.69,24);
        b.col(ivory).cyl(s*1.258,1.231,-2.777,.427,.088,.566,24);
        if(s<0){
            for(let i=-1;i<=1;i++){
                b.push().at(i*.18-1.258,1.403,-2.777).ry(-.4);
                b.col('#ac472e').ball(0,0,0,.138,.096,.271,9);
                b.col('#ed9464').ball(0,.04,0,.114,.063,.237,9);
                b.pop();
            }
        }else{
            for(let i=0;i<5;i++){
                b.push().at(1.258,1.396,-2.777).ry(i*tau/5);
                b.col('#ffba66').ball(.276,0,0,.121,.111,.161,9);
                b.col(teal).ball(.233,.096,0,.115,.046,.079,7);
                b.pop();
            }
        }
        animate(q=>{
            q.col(s>0?mist:'#46506d').lathe(0,0,0,[[.635,0],[.62,.18],[.532,.35],[.36,.51],[.14,.594],[0,.595]],22);
            q.col(brass).cyl(0,0,0,.656,.052,.656,22,false,false);
            q.col(brass).ball(0,.651,0,.093,.079,.092,9);
        },t=>M.t(s*1.258,1.236+.549*(1+s*sin(t*1.11)),-2.777));
        for(let i=0;i<3;i++){
            const y=1.579+i*.944;
            b.col(wood).box(2.606*s,y,-4.464,1.486,.067,.483);
            for(let j=-1;j<=1;j++){
                const x=2.606*s+j*.396;
                b.col(j===0?red:teal).lathe(x,y+.066,-4.465,[[.121,0],[.121,.354],[.044,.437],[.044,.62],[0,.62]],9);
                b.col(ivory).cyl(x,y+.196,-4.465,.128,.133,.128,9,false,false);
            }
        }
    }
    block(0,-2.777,5.11,1.409);
}

const rooms={
    yusulga:club, 'ppallae-mystery':laundry, 'nyangnyang-tuner':tuner,
    jomooljomool:tactile, jiujitsu:tournament, 'black-white-chef':chef
};

export function furnish(slug,{add,block,print}){
    const steps=[];
    const animate=(draw,transform)=>{
        const part=add(draw);
        steps.push(t=>{part.m=transform(t);});
    };
    add(b=>rooms[slug](b,{block,print,animate}));
    const step=t=>{for(const move of steps)move(t);};
    step(0);
    return step;
}
