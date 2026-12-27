// The arts quarter. All lettering is painted onto objects in the room.
// Coordinates in metres, with the main exhibit facing the entrance (+Z).
import { M } from './geom.js';
const { PI, sin, cos }=Math, { mul, t, ry, rz, rx }=M;
const tau=2*PI, sides=[-1,1];
const ink='#231c34', walnut='#5b3031', oak='#ab5d35', maple='#df9750', brass='#f9be58';
const paper='#fff0c7', wine='#9c2b44', jade='#187666', navy='#213b61', red='#df4d33';
const lit=[2.38,1.59,.51], white=[2.31,2.04,1.44], blue=[.55,2.04,2.18];
const palette=[wine,navy,jade,red,maple,'#79517c','#60968b'];
const at=(x,y,z,r)=>mul(t(x,y,z),r);
const box=(b,c,...args)=>b.col(c).box(...args);

// Inset, bevelled frame with gilt corners, centred vertically.
function frame(b,x,y,z,w,h,c) {
    box(b,walnut,x,y-h/2,z,w,h,.084);
    box(b,brass,x,y-h/2+.041,z+.041,w-.082,h-.082,.025);
    box(b,c,x,y-h/2+.077,z+.059,w-.154,h-.154,.037);
    for(const s of sides)for(const k of sides){
        b.push().at(x+s*(w/2-.082),y+k*(h/2-.082),z+.093).rz(PI/4);
        box(b,lit,0,-.038,0,.076,.076,.022).pop();
    }
}

function table(b,x,z,w,d,h,c=walnut) {
    for(const s of sides)for(const k of sides){
        const a=x+s*(w/2-.135), f=z+k*(d/2-.135);
        b.col(c).lathe(a,0,f,[[.091,0],[.086,.1],[.046,h*.56],[.081,h*.67],[.061,h*.8],[.092,h-.08]],8);
        b.col(brass).cyl(a,.058,f,.093,.037,.093,8,false,false);
    }
    box(b,c,x,h-.226,z,w-.144,.134,d-.144);
    box(b,brass,x,h-.119,z,w-.048,.04,d-.048);
    box(b,oak,x,h-.08,z,w,.08,d);
}

function brushCup(b,x,y,z) {
    b.push().at(x,y,z);
    b.col(jade).lathe(0,0,0,[[.12,0],[.146,.108],[.123,.25],[.139,.31]],12);
    b.col(brass).cyl(0,.3,0,.15,.028,.15,12);
    for(let j=-3;j<=3;j++){
        b.push().ry(j*1.7).rz(j*.118);
        const h=.74-.045*Math.abs(j);
        b.col(maple).cyl(0,.244,0,.021,h-.244,.017,6);
        b.col(brass).cyl(0,h,0,.024,.061,.024,6);
        b.col(j%2?ink:walnut).lathe(0,h+.06,0,[[.023,0],[.036,.051],[0,.152]],6);
        b.pop();
    }
    b.pop();
}

function notices(b,w,h) {
    frame(b,0,0,0,w,h,'#985341');
    for(let j=-1;j<=1;j++)for(const k of sides){
        b.push().at(j*w*.293,k*h*.21,.102).rz(.067*sin(j*4+k));
        const a=w*.219,d=h*.34;
        box(b,paper,0,-d/2,0,a,d,.025);
        box(b,palette[3+j+k],0,.061,.018,a*.83,d*.296,.019);
        for(let l=0;l<4;l++)box(b,walnut,0,-d*.087*l,.02,a*(l%2 ? .61 : .76),.022,.012);
        b.col(red).ball(0,d*.44,.043,.038,.038,.032,6);
        b.pop();
    }
}

function studio({b,block,print,move}) {
    // An easel holding a harbour painting, with a tiny ship on its own layer.
    block(0,-3.48,3.36,1.16);
    for(const s of sides){
        b.col(oak).tube([[s*1.17,.024,-3.12],[s*.69,3.79,-3.32]],.091,6);
        b.col(walnut).tube([[s*1.17,.024,-3.98],[s*.79,2.61,-3.33]],.076,5);
    }
    frame(b,0,2.25,-3.12,3.2,2.47,'#fb8965');
    box(b,oak,0,.91,-3.118,3.43,.122,.342);
    box(b,brass,0,3.46,-3.11,.62,.132,.34);
    b.col(white).ball(.59,2.59,-3.02,.422,.422,.036,24);
    for(const s of sides){
        b.push().at(0,0,-2.993).sc(s,1,1);
        b.col(s===1?'#94517b':'#754678').slab([[.027,2.26],[1.52,2.26],[1.52,2.8],[1.25,2.71],[.91,2.423]],.024);
        b.pop();
    }
    for(let j=0;j<7;j++){
        box(b,[navy,'#2d5782','#4875a3','#686799','#ad7398','#fb8475','#f9ac76'][j],0,1.095+j*.168,-2.983,3.044,.17,.043);
        for(let k=0;k<3;k++)box(b,k===0?lit:paper,.55+.29*sin(j+k*2),1.16+j*.168+k*.038,-2.951,.4-.078*k,.017,.016);
    }
    move(q=>{
        q.col(ink).slab([[-.26,-.085],[.204,-.085],[.32,.014],[-.329,.014]],.028);
        box(q,walnut,0,0,0,.02,.67,.026);
        q.col(paper).slab([[-.292,.056],[-.033,.056],[-.033,.611]],.032);
        q.col(white).slab([[.034,.094],[.259,.041],[.034,.463]],.032);
        q.col(red).slab([[0,.59],[.19,.657],[0,.67]],.034);
    },u=>at(-.29+.713*sin(u*.386),1.946+.018*sin(2*u),-2.9,rz(.061*sin(u*1.6))));
    // Painting supplies, a pinboard and an upright piano with ivory keys.
    block(-2.84,-1.65,2.26,1.13);
    table(b,-2.84,-1.65,2.26,1.13,.92);
    brushCup(b,-3.601,.92,-1.744);
    b.col(maple).ball(-2.54,.973,-1.57,.583,.052,.399,16);
    for(let j=0;j<8;j++)b.col(palette[j%7]).ball(-2.54+.428*cos(j*PI/4),1.012,-1.57+.258*sin(j*PI/4),.088,.044,.082,7);
    b.push().at(-2.927,2.54,-4.8);
    notices(b,2.53,2.12);
    b.pop();
    print('공모 게시판',-2.927,3.795,-4.69,1.727,.339);
    block(2.85,-2.54,2.295,1.06);
    b.push().at(2.85,0,-2.62);
    box(b,ink,0,0,-.23,2.23,1.74,.51);
    frame(b,0,1.364,.025,2.18,.639,walnut);
    box(b,ink,0,.713,.176,2.27,.14,.676);
    box(b,brass,0,.791,.515,2.237,.033,.013);
    for(let j=0;j<28;j++){
        const x=(j-13.5)*.073;
        box(b,paper,x,.853,.28,.07,.041,.399);
        if(![2,6].includes(j%7))box(b,ink,x+.036,.893,.193,.04,.053,.243);
    }
    for(const s of sides)box(b,ink,s*1.073,0,.394,.105,.784,.124);
    box(b,brass,0,1.743,-.222,2.292,.064,.603);
    b.pop();
    // The two gathered curtains frame the piano recital alcove.
    box(b,brass,2.923,3.831,-4.554,2.73,.072,.097);
    for(const s of sides){
        for(let j=0;j<6;j++){
            b.col(j%2?wine:'#b94953').grid((u,v)=>{
                const spread=.16+.61*(v-.34)**2+.13*sin(v*5.1+2.3);
                return [2.923+s*(1.292-(j+u)*spread*.34),.26+v*3.609,-4.563+.078*sin(PI*u)];
            },4,12);
        }
        box(b,brass,2.923+s*1.134,1.46,-4.454,.392,.087,.072);
        b.col(lit).lathe(2.923+s*.659,2.64,-4.492,[[0,-.25],[.131,0],[0,.25]],8);
        b.col(brass).cyl(2.923+s*.659,2.886,-4.492,.011,.96,.011,5);
    }
    for(const s of sides){
        b.push().at(s*4.373,2.45,-1.25).ry(-s*PI/2);
        for(let j=-1;j<=1;j++){
            b.push().at(j*1.65,0,0);
            frame(b,0,0,0,1.413,2.054,palette[3+s+j]);
            b.col(paper).ball(.13,.35,.089,.365,.365,.025,20);
            for(let k=0;k<4;k++)box(b,k%2?navy:maple,k*.232-.35,-.81,.118,.21,.29+.132*k,.035);
            b.pop();
        }
        b.pop();
    }
}

function square({b,block,move,print}) {
    // A scale model of a civic square. A brass marker follows the parade route.
    frame(b,0,2.356,-4.786,5.132,3.575,navy);
    const route=[[-1.941,1.41],[-1.251,2.09],[-1.251,3.128],[.076,3.128],[.973,2.231],[1.892,2.231],[1.892,1.41]];
    for(let j=-5;j<=5;j++)box(b,'#446181',j*.411,.738,-4.691,.023,2.789,.017);
    for(let j=0;j<7;j++)box(b,'#446181',0,.786+j*.414,-4.69,4.73,.023,.019);
    b.col(brass).tube(route.map(([x,y])=>[x,y,-4.609]),.045,6);
    for(const [x,y] of route)b.col(lit).ball(x,y,-4.57,.09,.09,.051,9);
    print('집회  ·  행진  ·  문화제',0,3.728,-4.617,3.78,.48,0,ink,paper);
    move(q=>{
        q.col(red).ring(0,.207,0,.149,.079,0,tau,18,6);
        q.col(red).slab([[-.187,.154],[0,-.123],[.187,.154]],.049);
        q.col(white).ball(0,.207,.048,.078,.078,.044,8);
    },u=>{
        const f=(1-cos(.396*u))*2.9999,i=Math.floor(f),a=route[i],d=route[i+1];
        return t(a[0]+(d[0]-a[0])*(f-i),a[1]+(d[1]-a[1])*(f-i)+.121,-4.44);
    });
    block(0,-2.845,3.86,1.943);
    table(b,0,-2.845,3.86,1.943,.847);
    b.push().at(0,.847,-2.845);
    box(b,'#667365',0,0,0,3.78,.059,1.874);
    for(const s of sides){
        box(b,ink,s*.843,.062,0,.254,.012,1.845);
        box(b,ink,0,.068,s*.37,3.78,.018,.23);
        for(let j=-9;j<=9;j++)box(b,paper,j*.193,.086,s*.37,.097,.008,.021);
        for(let j=0;j<6;j++){
            const x=s*(1.113+.291*(j%3)),z=-.709+1.397*Math.floor(j/3),h=.21+.134*(j%4);
            box(b,palette[j],x,.057,z,.244,h,.33);
            box(b,paper,x,h+.053,z,.268,.041,.35);
            for(let k=0;k<4;k++)for(const a of sides)box(b,lit,x+a*.05,.096+k*h*.209,z+.171,.042,.046,.012);
        }
        for(let j=0;j<5;j++){
            b.push().at((j-2)*.23,.079,s*.161);
            box(b,brass,0,0,0,.016,.393,.022);
            box(b,palette[(j+3)%7],.076,.245,0,.154,.139,.018);
            b.pop();
        }
    }
    b.pop();
    for(const s of sides){
        b.push().at(s*4.365,2.31,-1.366).ry(-s*PI/2);
        notices(b,4.855,2.42);
        b.pop();
        print(s<0?'지역별 일정':'주제별 일정',s*4.284,3.817,-1.366,2.26,.41,-s*PI/2);
        const x=3.258*s;
        block(x,-1.3,1.119,1.26);
        table(b,x,-1.3,1.119,1.26,.827);
        b.push().at(x,1.31,-1.3).ry(-s*.672).rx(PI/2-.203);
        b.col(paper).lathe(0,0,0,[[.114,-.406],[.157,-.217],[.269,.239],[.332,.361]],16);
        b.col(red).cyl(0,.336,0,.355,.084,.355,16,false,false);
        b.col(ink).cyl(0,-.311,0,.147,.049,.143,16);
        box(b,red,0,-.37,.241,.113,.135,.426);
        b.pop();
    }
}

function astrology({b,block,move,print}) {
    const hues=['#4dba80','#f66656','#efad39','#fff5e0','#3973bf'];
    frame(b,0,2.234,-4.81,8.43,4.106,'#281b49');
    for(let i=0;i<105;i++){
        const a=23.413*i,r=.2+1.589*Math.sqrt((i+.5)/105);
        b.col(i%4?lit:white).ball(2.26*r*cos(a),2.22+r*sin(a),-4.71,.022,.027,.019,4);
    }
    for(const r of [.653,1.282,1.817])b.col(brass).ring(0,2.22,-4.658,r,.019,0,tau,48,4);
    for(let j=0;j<12;j++){
        const a=j*PI/6;
        print('子丑寅卯辰巳午未申酉戌亥'[j],1.55*sin(a),2.22+1.55*cos(a),-4.608,.363,.363,0,brass,'#281b49');
    }
    block(0,-2.889,2.466,2.466);
    b.push().at(0,0,-2.889);
    b.col(walnut).lathe(0,0,0,[[1.201,0],[1.201,.191],[.96,.264],[.734,.684],[1.13,.859]],16);
    b.col(brass).cyl(0,.859,0,1.15,.084,1.15,24);
    b.col(ink).cyl(0,.943,0,1.078,.069,1.078,24);
    b.col(lit).ball(0,1.98,0,.32,.32,.32,24);
    b.pop();
    move(q=>{
        for(let i=0;i<3;i++)q.push().ry(i*PI/3).rx(.36).col(i%2?lit:brass).ring(0,0,0,.834+.05*i,.024,0,tau,44,5).pop();
        for(let j=0;j<5;j++){
            q.push().ry(tau*j/5);
            q.col(hues[j]).ball(.956,0,0,.163,.163,.163,14);
            q.col(lit).ring(.956,0,0,.169,.014,0,tau,20,4);
            q.pop();
        }
    },u=>at(0,2.01+.07*sin(u),-2.889,mul(ry(.461*u),rz(.529))));
    for(const s of sides){
        for(let j=0;j<2;j++){
            const x=s*(2.416+j*.953);
            box(b,j?wine:navy,x,.666,-4.521,.776,3.177,.045);
            for(const y of [.688,3.842])box(b,brass,x,y,-4.486,.907,.062,.092);
            print((s===1?['일 주','시 주']:['월 주','년 주'])[j],x,3.042,-4.476,.67,.32);
            for(let k=0;k<2;k++)print(k?'地支':'天干',x,2.361-.655*k,-4.476,.652,.403,0,ink,paper);
        }
        for(let j=0;j<5;j++){
            const z=-3.638+1.066*j;
            b.push().at(4.291*s,2.026,z).ry(-s*PI/2);
            frame(b,0,0,0,.801,2.86,hues[j]);
            b.col(brass).lathe(0,-1.642,.042,[[.076,0],[.018,.207],[.051,.281]],8);
            b.pop();
            print('木火土金水'[j],4.17*s,2.102,z,.588,.634,-s*PI/2,brass,ink);
        }
    }
}

function library(b,w) {
    box(b,walnut,0,0,0,w,3.671,.351);
    for(let j=0;j<6;j++){
        const y=.084+.592*j;
        box(b,oak,0,y,.18,w+.053,.066,.32);
        b.fuse(()=>{
            const n=Math.floor((w-.099)/.119);
            for(let i=0;i<n;i++){
                const x=(i-(n-1)/2)*.119,h=.316+.031*((j+i*3)%6);
                box(b,palette[(i*3+j*2)%7],x,y+.066,.231,.11,h,.179);
                box(b,brass,x,y+h-.038,.327,.09,.023,.013);
            }
        });
    }
    box(b,brass,0,3.654,0,w+.09,.068,.592);
    box(b,oak,0,3.722,0,w+.165,.081,.642);
}

function writers({b,block,move,print}) {
    for(const s of sides){
        block(2.896*s,-4.503,2.615,.77);
        b.push().at(s*2.896,0,-4.503);
        library(b,2.497);
        b.pop();
        block(s*4.1,-.795,.793,3.704);
        b.push().at(s*4.1,0,-.795).ry(-s*PI/2);
        library(b,3.583);
        b.pop();
        print(s===1?'한 줄 보관함':'짧은 글 서재',s*2.896,3.924,-4.212,1.82,.34);
    }
    block(0,-2.632,2.948,1.39);
    table(b,0,-2.632,2.948,1.39,.826);
    b.push().at(0,.826,-2.632);
    box(b,ink,0,0,0,1.762,.173,1.03);
    box(b,jade,0,.167,-.185,1.79,.368,.671);
    box(b,brass,0,.362,-.119,1.798,.067,.668);
    for(let j=0;j<3;j++)for(let i=-5;i<=5;i++){
        const x=i*.124+.025*(j-1), z=.456-.123*j;
        b.col(brass).cyl(x,.165,z,.023,.074+.053*j,.023,6);
        b.col(ink).cyl(x,.238+.053*j,z,.055,.032,.055,10);
        b.col(paper).cyl(x,.269+.053*j,z,.043,.009,.043,10);
    }
    box(b,walnut,0,.188,.604,.72,.093,.097);
    b.push().at(0,.642,-.102).rz(PI/2);
    b.col(ink).cyl(0,-.896,0,.114,1.792,.114,16);
    for(const s of sides)b.col(brass).cyl(0,s*.963-.071,0,.148,.142,.148,12);
    b.pop();
    for(let j=0;j<6;j++){
        b.push().at(1.167,j*.023,.036).ry(sin(j)*.164);
        box(b,paper,0,0,0,.411,.02,.772).pop();
    }
    b.pop();
    // The sheet advances behind the platen and winds back into the housing.
    move(q=>{
        box(q,paper,0,0,0,1.27,1.232,.033);
        for(let j=0;j<11;j++){
            const width=.59+.046*((j*7)%11);
            box(q,walnut,width/2-.532,.114+j*.088,.025,width,.022,.012);
        }
        box(q,wine,-.219,1.124,.029,.61,.043,.016);
    },u=>at(0,1.074+.32*(.5-.5*cos(u*.98)),-2.826,rx(-.157)));
    frame(b,0,2.277,-4.747,2.729,3.678,ink);
    print('한 화면에 한 편',0,3.659,-4.619,2.224,.439,0,ink,paper);
    for(const s of sides)for(let j=0;j<3;j++){
        b.push().at(s*.618,1.056+.901*j,-4.593).rz(s*.077);
        box(b,paper,0,-.344,0,.854,.687,.023);
        for(let i=0;i<6;i++)box(b,navy,0,-.239+.076*i,.024,.617-.063*(i%3),.023,.019);
        box(b,wine,.211,.186,.023,.102,.206,.031);
        b.pop();
    }
}

function school({b,block,move,print}) {
    frame(b,0,2.298,-4.729,5.91,3.445,'#144f46');
    print('자음과 모음',0,3.673,-4.585,2.25,.42,0,paper,'#144f46');
    print('ㅇ  +  ㅏ   =   아',0,1.197,-4.58,3.849,.56,0,paper,'#144f46');
    for(let i=-2;i<=2;i++){
        const x=1.053*i;
        box(b,oak,x,1.764,-4.582,.885,1.402,.065);
        box(b,paper,x,1.82,-4.529,.768,1.288,.074);
        print('아에이오우'[i+2],x,2.457,-4.471,.749,.869,0,ink,paper);
    }
    // Carved consonant, vowel and complete syllable stamps form a word.
    block(0,-2.856,3.216,1.114);
    table(b,0,-2.856,3.216,1.114,.792);
    for(let j=0;j<3;j++){
        const x=(j-1)*1.085;
        move(q=>{
            box(q,[red,jade,navy][j],0,-.413,0,.826,.826,.826);
            for(let k=0;k<4;k++){
                q.push().ry(k*PI/2).at(0,0,.448);
                if(j!==1)q.col(paper).ring(j===2?-.123:0,0,0,j===2 ? .136 : .216,.051,0,tau,24,6);
                if(j!==0){
                    box(q,paper,j===2 ? .133 : -.056,-.301,0,.084,.602,.069);
                    box(q,paper,j===2 ? .209 : .03,-.04,0,.178,.087,.069);
                }
                q.pop();
            }
        },u=>at(x,1.361+.095*sin(u*2+j),-2.86,ry(.38*sin(.83*u-j))));
    }
    for(const s of sides){
        // Celadon jars holding flowering plum boughs.
        block(s*3.393,-3.715,.961,.969);
        b.push().at(s*3.393,0,-3.715);
        b.col('#5fb39d').lathe(0,0,0,[[.24,0],[.405,.32],[.452,.64],[.382,.846],[.183,1.031],[.182,1.192]],18);
        b.col(brass).cyl(0,1.184,0,.201,.054,.205,18);
        for(let j=0;j<5;j++){
            const h=2.945+.32*sin(j*9.6);
            b.push().ry(2.423*j);
            b.col(walnut).tube([[0,1.166,0],[.27,1.838,.03],[.413,2.236,-.122],[.661,h,0]],.026,5);
            for(let k=0;k<6;k++){
                const a=k/5;
                b.col(k%2?paper:'#ff85a4').ball(.402+.26*a,2.223+(h-2.223)*a,.11*sin(k*8)-.067,.107,.089,.108,6);
            }
            b.pop();
        }
        b.pop();
        block(s*3.017,-.66,1.927,1.268);
        table(b,s*3.017,-.66,1.927,1.268,.59);
        brushCup(b,s*3.743,.59,-1.014);
        box(b,paper,s*2.876,.593,-.612,1.111,.015,.913);
        for(let j=-2;j<=2;j++){
            box(b,'#cc8669',s*2.876+j*.205,.609,-.612,.006,.006,.821);
            box(b,'#cc8669',s*2.876,.609,-.612+j*.205,.821,.006,.006);
        }
        b.col(ink).cyl(s*3.673,.594,-.387,.135,.062,.133,16);
        for(let j=0;j<4;j++){
            const z=-3.417+1.265*j;
            b.push().at(s*4.356,2.301,z).ry(-s*PI/2);
            box(b,paper,0,-1.25,0,.887,2.5,.037);
            for(const y of [-1.246,1.246])box(b,walnut,0,y,0,1.031,.081,.081);
            b.pop();
            print((s===1?['꽃','눈','달','별']:['봄','여름','가을','겨울'])[j],s*4.308,2.295,z,.836,.658,-s*PI/2,ink,paper);
            print('印',s*4.31,1.344,z-.223,.213,.223,-s*PI/2,paper,wine);
        }
    }
}

function ramen({b,block,move,print}) {
    // Five cloth panels hang above a working noodle bar.
    const blueBlack='#173453';
    box(b,walnut,0,3.98,-3.543,7.906,.135,.167);
    for(let j=-2;j<=2;j++){
        const x=j*1.117;
        box(b,blueBlack,x,2.719,-3.547,1.062,1.263,.047);
        box(b,paper,x,2.786,-3.511,1.056,.034,.027);
        print('あいうえお'[j+2],x,3.344,-3.496,.767,.773,0,paper,blueBlack);
    }
    block(0,-3.471,6.98,1.28);
    box(b,walnut,0,0,-3.471,6.851,1.006,1.181);
    for(let j=-17;j<=17;j++)box(b,j%2?oak:maple,j*.191,.093,-2.872,.178,.869,.051);
    box(b,maple,0,1.006,-3.471,6.98,.118,1.28);
    for(let j=-2;j<=2;j++){
        const x=j*1.365;
        block(x,-2.223,.791,.788);
        b.col(walnut).lathe(x,0,-2.223,[[.349,0],[.317,.091],[.107,.156],[.104,.489],[.321,.597]],12);
        b.col(wine).cyl(x,.597,-2.223,.374,.131,.374,16);
        b.push().at(x,1.124,-3.341);
        b.col(paper).lathe(0,0,0,[[.134,0],[.145,.073],[.284,.184],[.312,.287],[.285,.285],[.28,.243]],20);
        b.col(red).cyl(0,.222,0,.302,.028,.313,20,false,false);
        b.col('#b35c24').cyl(0,.209,0,.276,.039,.287,24);
        for(let i=0;i<4;i++)b.col('#ffd964').ring(0,.252,.028*i,.102+.024*i,.016,0,PI,14,4);
        b.col(paper).ball(.141,.256,.083,.089,.047,.103,9);
        b.col(maple).ball(.141,.291,.083,.051,.031,.052,8);
        for(let i=0;i<2;i++)b.col(walnut).tube([[-.109,.26,i*.035],[.272,.57+i*.047,-.16]],.012,5);
        b.pop();
        move(q=>{
            for(let i=0;i<5;i++)q.col(paper).ball(.055*sin(i*1.6),i*.082,.031*cos(i),.034-.004*i,.051,.033,5);
        },u=>{
            const k=(u*.682+(j+2)*.36)%1;
            const scale=.17+.83*sin(k*PI);
            return at(x+.048*sin(7*k),1.421+.409*k,-3.342,M.s(scale,scale,scale));
        });
    }
    for(const s of sides){
        b.push().at(s*3.344,0,-3.51);
        b.col(ink).cyl(0,3.474,0,.022,.561,.022,6);
        b.col(red).ball(0,3.152,0,.36,.52,.36,16);
        for(let j=-4;j<=4;j++){
            const r=.36*Math.sqrt(1-(.1*j/.52)**2);
            b.col(j%2?wine:maple).cyl(0,3.14+.1*j,0,r,.022,r,16,false,false);
        }
        for(const y of [2.621,3.582])b.col(ink).cyl(0,y,0,.219,.093,.219,12);
        b.pop();
        print('麺',s*3.344,3.15,-3.112,.402,.482,0,paper,wine);
        for(let j=0;j<3;j++){
            b.push().at(4.361*s,2.219,-3.344+j*1.781).ry(-s*PI/2);
            frame(b,0,0,0,1.671,2.824,paper);
            b.col(red).ball(0,.511,.084,.49,.49,.042,18);
            b.pop();
            print((s<0?['ラーメン','お茶','ごはん']:['いらっしゃい','おすすめ','ありがとう'])[j],s*4.244,1.679,-3.344+j*1.781,1.396,.379,-s*PI/2,ink,paper);
        }
    }
    frame(b,0,2.263,-4.763,6.171,3.477,walnut);
    for(let j=-3;j<=3;j++){
        const x=j*.781;
        box(b,paper,x,.759,-4.636,.701,2.898,.048);
        for(let k=0;k<5;k++)box(b,oak,x-.279+.139*k,.759,-4.592,.025,2.898,.035);
    }
}

const rooms={
    yesulgadeul:studio, hyeokmyeonggadeul:square, sajupinggye:astrology,
    geuljaengideul:writers, 'aeiou-kr':school, 'aeiou-jp':ramen
};

export function furnish(slug,{add,block,print}) {
    const motions=[];
    const move=(model,pose)=>motions.push({part:add(model),pose});
    add(b=>rooms[slug]({b,block,print,move}));
    const step=seconds=>{
        for(const {part,pose} of motions)part.m=pose(seconds);
    };
    step(0);
    return step;
}
