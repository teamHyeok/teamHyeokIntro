/** Neighbours on the waterfront. All rigs face +Z, metres, soles at zero. */
import { M } from './geom.js';

const { sin, cos, PI } = Math;
const { mul, t, rx, ry, rz } = M;
const sides = [-1, 1], ink = '#302137', milk = '#fff1d7', gold = '#ffca59', leather = '#70373a';
const pin = (base, x, y, z, turn) => mul(base, mul(t(x,y,z), turn));
const frame = (x,z,yaw) => mul(t(x,0,z), ry(yaw));

// Parallel lanes with semicircular ends. The couple turns around a common
// centre and walks in step on the straight. Feet track each lane's own length.
function circuit(distance, length, radius, offset=0) {
    const arc=PI*radius, half=length+arc;
    const d=(distance+length/2)%(2*half), side=d<half?1:-1;
    const u=d%half, turn=Math.max(0,(u-length)/radius), r=radius+offset;
    return {
        x:side*(Math.min(u,length)-length/2+r*sin(turn)), z:side*r*cos(turn),
        yaw:side*PI/2+turn, travel:distance+offset*(PI*Math.floor((distance+length/2)/half)+turn)
    };
}

function shadow(b, x, z) {
    b.push().sc(x,1,z).fuse(f=>{
        f.col('#9c7577').cyl(0,.003,0,1,.002,1,12,true,false);
        f.col('#705468').cyl(0,.005,0,.75,.002,.75,12,true,false);
    }).pop();
}

// Thin ovals attached to the face rather than a texture, readable from the side.
function oval(b,c,x,y,z,w,h,yaw=0) {
    b.push().at(x,y,z).ry(yaw).col(c);
    const rim=i=>[w*cos(i*PI/5),h*sin(i*PI/5),.002], n=[0,0,1];
    for(let i=0;i<10;i++)b.tri([[0,0,.002],rim(i),rim(i+1)],[n,n,n]);
    b.pop();
}
function eyes(b, cat) {
    for (const s of sides) {
        const x=s*(cat?.054:.057), y=cat?.006:-.014, z=cat?.111:.129;
        b.push().at(x,y,z).ry(s*.41);
        oval(b,ink,0,0,0,.022,.029);
        oval(b,cat?'#72d7ac':'#ae6554',0,-.008,.0023,.016,.016);
        oval(b,ink,0,.003,.004,.011,.019);
        oval(b,'#fffdf0',-.007,.012,.006,.007,.008);
        oval(b,'#ff9580',s*.023,-.037,-.007,.021,.008,s*.25);
        if (!cat) b.col(ink).tube([[-.021,.045,-.003],[0,.049,0],[.022,.044,-.003]],.004,4);
        b.pop();
    }
}

function head(b, p) {
    const {hair,skin,skirt,fish}=p;
    b.fuse(f=>{
        f.col(skin).ball(0,0,0,.142,.157,.141,12);
        f.ball(0,-.047,.134,.014,.013,.015,6);
        for (const s of sides) {
            f.col(skin).ball(s*.137,-.025,0,.022,.035,.026,7);
            if(skirt)f.col(gold).ball(s*.149,-.066,.013,.012,.019,.012,6);
        }
        eyes(f,false);
        f.col('#8d4141').tube([[-.027,-.072,.121],[0,-.081,.121],[.027,-.072,.121]],.004,5);
        f.col(hair).ball(0,.037,-.047,.155,.156,.139,10);
        for(const s of sides) f.ball(.125*s,0,-.026,.033,.112,.097,8);
        for(let n=-2;n<=2;n++) {
            f.push().at(n*.047,.112-.009*Math.abs(n),.103-.013*Math.abs(n))
                .rz(n*.23-.42).ball(0,0,0,.041,.063+(n%2?.016:0),.036,7).pop();
        }
    });
    if (fish) {
        b.fuse(f=>{
            f.col(hair).ball(0,-.109,.023,.128,.095,.124,10);
            for (const s of sides)
                f.push().at(s*.044,-.067,.14).rz(-s*.28).col('#fff5d6').ball(0,0,0,.057,.021,.025,7).pop();
        });
        b.col('#ffbd32').lathe(0,0,0,[[0,.062],[.229,.038],[.227,.059],[.165,.107],[.143,.2],[.09,.221],[0,.23]],14);
        b.col('#cc631d').cyl(0,.113,0,.165,.026,.16,14,false,false);
    } else if (p.bun) {
        b.col(p.trim).ball(.026,.118,-.147,.097,.103,.088,8);
        b.col(hair).ball(.028,.149,-.171,.111,.108,.111,10);
        b.col(p.trim).ring(0,.014,-.008,.158,.017,.05,PI-.05,14,5);
        for(const s of sides)b.col(p.trim).push().at(.121,.135,-.059).rz(.69*s)
            .ball(0,.045,0,.036,.069,.028,7).pop();
    } else if (skirt) {
        b.col(hair).ball(0,-.065,-.12,.136,.185,.087,9);
        b.col('#f6c77c').lathe(0,0,0,[[0,.105],[.28,.088],[.278,.106],[.164,.121],[.13,.214],[0,.22]],18);
        b.col(p.trim).cyl(0,.119,0,.17,.044,.153,16,false,false);
        b.col(milk).ball(.153,.153,.061,.041,.035,.035,7);
    } else {
        b.col(p.top).lathe(0,0,0,[[0,.07],[.164,.066],[.196,.13],[.16,.202],[0,.219]],12);
        b.col(p.trim).cyl(0,.07,0,.17,.027,.18,12,false,false);
        b.col(ink).ball(0,.085,.116,.156,.019,.115,8);
        oval(b,gold,0,.142,.194,.018,.019);
    }
}

function basket(b, fruit) {
    b.fuse(f=>{
        f.col('#ac622e').cyl(0,0,0,.124,.178,.175,12);
        for(let j=0;j<5;j++)f.col(j===4?'#ffe191':'#e99f52')
            .cyl(0,.012+.038*j,0,.132+.011*j,.014,.136+.011*j,12,false,false);
        f.col('#db8e49').ring(0,.173,0,.165,.014,0,PI,12,5);
        if (fruit) for(let i=0;i<7;i++){
            const a=i*PI/3, r=i===6?0:.096;
            f.col(['#ec4636','#ffaf36','#9fc74b'][i%3]).ball(r*sin(a),r?.19:.22,r*cos(a),.055,.054,.055,6);
        }
    });
}

function clothes(b,p) {
    const {skirt,fish,trim,top}=p;
    b.push().sc(1,1,.78).fuse(f=>{
        f.col(top).lathe(0,0,0,[[0,.779],[.206,.78],[.157,.94],[.196,1.195],[.174,1.263],[.077,1.319],[0,1.319]],12);
        f.col(leather).cyl(0,.902,0,.178,.058,.167,12,false,false);
        if(fish) f.col(top).cyl(0,.62,0,.257,.286,.176,12);
    }).pop();
    b.col(p.skin).cyl(0,1.248,0,.074,.191,.068,10);
    b.col(gold).box(0,.911,.137,.063,.043,.016);
    if(skirt) {
        // Scalloped hem and two alternating pleats, with a sewn-in contrast band.
        b.fuse(f=>{
            f.grid((u,v)=>{
                const a=2*PI*u, r=.172+(.157+.014*cos(12*a))*(1-v);
                return [r*sin(a),.214+.69*v+.014*cos(12*a)*(1-v),r*cos(a)];
            },36,10,{col:(u,v)=>v<.1?trim:v<.2?milk:cos(24*PI*u)<0?p.fold:p.skirt});
            if(p.bun)f.col('#fff2cf').grid((u,v)=>{
                const a=(u-.5)*(1.88-.48*v), r=.358-.168*v;
                return [r*sin(a),.34+.565*v+.04*cos(a*2.9)*(1-v),r*cos(a)];
            },9,3);
            for(const s of sides)f.col(milk).tube([[.125*s,1.28,.077],[.099*s,1.02,.117],[.065*s,.952,.122]],.015,5);
            f.col(trim).ball(0,.924,-.152,.14,.043,.051,7);
        });
    } else {
        if(!fish) b.col(p.pants).ball(0,.773,0,.195,.12,.146,8);
        b.fuse(f=>{
            for(let n=0;n<3;n++)for(const s of sides)
                oval(f,gold,s*.048,1.013+n*.074,.133+n*.008,.011,.011);
        });
    }
    b.fuse(f=>{
        f.col(trim).push().sc(1,1,.89).lathe(0,0,0,[[.071,1.205],[.186,1.259],[.146,1.332],[.071,1.325]],12).pop();
        f.ball(0,1.24,.141,.034,.036,.029,6);
        for(const s of sides) f.push().at(0,1.239,.146).rz(s*.37)
            .slab([[-.019,-.137],[.023,-.119],[.016,0],[-.014,0]],.013).pop();
    });
}

function arm(b,p,side) {
    const c=p.skirt?milk:p.top, x=.2*side;
    const elbow=[.269*side,.997,p.fish?.122:.009], hand=p.fish?[side*.072,1.029,.399+side*.078]:
        p.bun?[side*.12,.955,.331]:[.28*side,.748,.065];
    b.fuse(f=>{
        f.col(c).ball(x,1.21,0,.091,.099,.092,8);
        f.tube([[x,1.218,0],elbow],v=>.085-.012*v,8);
        f.ball(...elbow,.074,.073,.074,7);
        f.tube([elbow,hand],v=>.073-.029*v,8);
        f.col(p.trim).tube([elbow.map((n,i)=>n*.25+.75*hand[i]),hand],.056,8);
        f.col(p.fish?leather:p.skin).ball(...hand,.057,.073,.063,8);
    });
}

function leg(b,p,side,upper) {
    const x=.097*side;
    if(upper) {
        b.col(p.pants).tube([[x,.797,0],[x,.427,0]],v=>.091-.019*v,8);
        b.ball(x,.427,0,.072,.073,.072,7);
    }else b.fuse(f=>{
        f.col(p.pants).cyl(x,.143,0,.054,.285,.073,8);
        f.col(p.fish?ink:leather).cyl(x,.061,0,.069,.19,.075,8);
        f.col(p.fish?'#de8622':'#ab6251').cyl(x,.223,0,.079,.033,.079,8);
        f.col(ink).ball(x,.059,.047,.076,.059,.136,8);
        f.col('#40263a').box(x,.004,.04,.13,.024,.21);
    });
}

// The forward foot is planted for half a stride. Compute the knee from the
// foot target and two link lengths so the coat can bounce without foot sliding.
function walkLeg(root, pair, stride, bob) {
    const u=stride%1, swing=Math.max(0,2*u-1);
    const z=.208*(1-4*u+4*swing*swing*(3-2*swing));
    const lift=.078*sin(PI*swing)**2;
    const dy=.797+bob-.055-lift, d=Math.hypot(z,dy), a=.37, c=.372;
    const bend=-Math.atan2(z,dy)-Math.acos(Math.min(1,(d*d+a*a-c*c)/(2*a*d)));
    const kneeZ=-a*sin(bend), kneeY=.797+bob-a*cos(bend);
    pair[0].m=mul(pin(root,0,.797+bob,0,rx(bend)),t(0,-.797,0));
    // Keep the flat sole parallel to the paving on contact.
    const calf=t(0,lift,z);
    calf[5]=(kneeY-lift)/.427;
    calf[6]=(kneeZ-z)/.427;
    pair[1].m=mul(root,calf);
}

function walker(add,p,lane,alley=false) {
    const floor=add(b=>shadow(b,.356,.389)), body=add(b=>clothes(b,p)), face=add(b=>head(b,p));
    const arms=sides.map(s=>add(b=>arm(b,p,s)));
    const legs=sides.map(s=>[true,false].map(upper=>add(b=>leg(b,p,s,upper))));
    return (time,eye)=>{
        const path=alley?circuit(.84*time+12,30,.45):circuit(.91*time,31,.64,lane);
        // On the return leg, give the fruit seller and her basket a little room.
        const detour=!alley && path.z<0 ? Math.max(-PI,Math.min(PI,(path.x+4.4)*1.4)) : PI;
        let z=path.z+(alley?-9:3.12)+.34*(1+cos(detour));
        // Pass the viewer on either side instead of walking through the lens.
        if(eye){
            const reach=Math.max(0,1-((path.x-eye[0])/1.43)**2);
            const gap=z-eye[2];
            if(Math.abs(gap)<.73)z+=Math.sign(gap||1)*(.73-Math.abs(gap))*reach;
        }
        const root=frame(path.x,z,path.yaw+.445*sin(detour));
        const stride=path.travel/.832+(lane>0?.21:0);
        const phase=stride*2*PI, swing=cos(phase), bob=-.028-.013*cos(2*phase);
        floor.m=root;
        body.m=pin(root,.013*sin(phase),bob,0,ry(.065*swing));
        const gaze=alley?.45*sin(.94*time):-.36*Math.sign(lane)*(.8+sin(.53*time));
        face.m=pin(body.m,0,1.475,0,mul(ry(gaze),rx(.041*sin(phase))));
        for(let i=0;i<2;i++) {
            const angle=-sides[i]*.256*swing;
            arms[i].m=mul(pin(body.m,0,1.22,0,rx(angle)),t(0,-1.22,0));
            walkLeg(root,legs[i],stride+i*.5,bob);
        }
    };
}

function vendor(add,p) {
    const root=frame(-4.27,1.78,.62);
    const body=add(b=>{
        shadow(b,.405,.35);
        clothes(b,p);
        for(const s of sides) {
            arm(b,p,s);
            leg(b,p,s,false);
        }
        b.push().at(0,.663,.363);
        basket(b,true);
        b.pop();
    });
    body.m=root;
    const face=add(b=>head(b,p));
    return time=>{
        const look=.51*sin(time*.71);
        face.m=pin(root,0,1.475+.005*sin(2*time),0,mul(ry(look),rz(.074*cos(1.27*time))));
    };
}

function fisher(add,p) {
    const root=frame(13,6.9,0);
    const base=add(b=>{
        shadow(b,.335,.312);
        b.push().at(-.53,0,-.22).sc(1.28);
        basket(b,false);
        b.col('#533837').cyl(0,.177,0,.157,.004,.157,12);
        for(let n=0;n<3;n++)b.push().at(.075*(n-1),.165,0).rz((1-n)*.45).fuse(f=>{
            f.col('#72adb7').ball(0,0,0,.039,.129,.045,7);
            f.col('#bad5cb').slab([[-.068,.167],[0,.093],[.068,.167],[0,.147]],.024);
        }).pop();
        b.pop();
        for(const s of sides) {
            leg(b,p,s,true);
            leg(b,p,s,false);
        }
    });
    base.m=root;
    const body=add(b=>{
        clothes(b,p);
        for(const s of sides)arm(b,p,s);
        b.fuse(f=>{
            f.col('#753b24').tube([[-.08,.918,.133],[.053,1.068,.517]],.033,8);
            f.col('#e39134').tube([[.053,1.068,.517],[.17,1.498,1.42],[.25,1.812,2.51],[.268,1.889,3.176]],v=>.024-.019*v,7);
            f.col(ink).tube([[.101,1.113,.62],[.101,1.057,.62]],.011,6);
            f.col(gold).ball(.101,1.029,.62,.039,.061,.06,7);
        });
    });
    const face=add(b=>head(b,p));
    // The line spans from the moving rod tip to a float at the waterline.
    const line=add(b=>{
        b.col(milk).tube([[0,0,0],[0,1,0]],.0045,4);
        b.col('#ff593c').ball(0,0,0,.046,.023,.046,7);
        b.col(milk).ball(0,.014,0,.035,.009,.035,6);
    });
    return time=>{
        const tug=Math.max(0,sin(.82*time))**16;
        const lean=.071+.036*sin(1.81*time)-.145*tug;
        body.m=mul(pin(root,0,.805,0,rx(lean)),t(0,-.805,0));
        face.m=pin(body.m,0,1.475,0,mul(ry(.23*sin(time*.9)),rx(.174-.131*tug)));
        const y=-1.46+.046*sin(time*2.1)-.063*tug;
        const tip=M.pt(body.m,[.268,1.889,3.176]);
        const cord=t(13.27,y,10.12+.1*sin(time*.74));
        cord[4]=tip[0]-cord[12];
        cord[5]=tip[1]-y;
        cord[6]=tip[2]-cord[14];
        line.m=cord;
    };
}

function catFace(b, fur, stripe, sleeping=false) {
    b.fuse(f=>{
        f.col(fur).ball(0,0,0,.151,.131,.12,11);
        for (const s of sides) {
            f.push().at(s*.093,.079,-.002).rz(-s*.235);
            f.col(stripe).slab([[-.062,-.026],[.056,-.031],[.032,.075],[0,.128],[-.032,.081]],.047);
            f.col('#ff9d9d').at(0,0,.026).slab([[-.044,.007],[.042,.007],[0,.098]],.004);
            f.pop();
            f.col(milk).ball(.029*s,-.048,.091,.055,.039,.043,7);
            for (let i=-1;i<=1;i++)f.col(milk).tube([[.052*s,-.045+i*.008,.128],[.19*s,-.044+i*.036,.112]],.0031,4);
        }
        for(let i=-1;i<2;i++)f.col(stripe).push().at(i*.032,.09-.015*Math.abs(i),.08)
            .rz(-i*.31).ball(0,0,0,.013,.037,.014,6).pop();
        f.col('#b95d5e').push().at(0,-.031,.136).slab([[0,-.015],[.019,.007],[-.019,.007]],.011).pop();
        if(sleeping){
            for(const s of sides)f.col(ink).tube([[.026*s,.007,.12],[.056*s,-.004,.115],[.086*s,.01,.101]],.006,5);
        }else eyes(f,true);
    });
}

// The final receipt in the laundromat leads to a quiet spot on the rail
// facing the ship. The cat wakes briefly if a visitor strokes it.
export function cocoaTray(build){
    const add=(draw,style)=>build(draw,{pick:42,...style});
    const fur='#ffba53',stripe='#c4512a',cup='#d13a49';
    add(b=>{
        b.push().at(6.51,.70,6.94);
        for(const side of sides){
            b.col(ink).box(.37*side,-.161,0,.065,.21,.12);
            b.col(gold).box(.37*side,-.016,0,.079,.024,.654);
        }
        b.col('#98442b').box(0,0,0,1.72,.066,.64);
        b.col(gold).box(0,.021,0,1.726,.012,.645);
        b.col('#267681').box(.347,.066,0,.841,.031,.58);
        for(const s of sides)b.col(milk).box(.347+.336*s,.085,0,.038,.015,.586);
        b.pop();
        b.push().at(6.08,.766,6.92).ry(2.44);
        b.col(milk).lathe(0,0,0,[[0,.005],[.16,.006],[.204,.028],[.19,.033],[.139,.018],[0,.018]],20);
        b.col(cup).lathe(0,0,0,[[.1,.017],[.122,.046],[.134,.222],[.127,.225]],22);
        b.col(gold).cyl(0,.208,0,.136,.017,.136,22);
        b.col('#622327').cyl(0,.224,0,.121,.004,.121,20);
        b.col(cup).ring(.13,.126,0,.068,.021,-PI/2,PI/2,14,6);
        for(const s of sides)b.col(milk).push().at(s*.025,.232,.017*s).ry(.46*s).box(0,0,0,.04,.018,.041).pop();
        b.push().at(0,.125,.132);
        b.col(milk).ball(0,-.016,0,.038,.028,.005,8);
        for(let i=-1;i<=1;i++)b.ball(i*.034,.031-.018*Math.abs(i),-.004,.012,.015,.005,6);
        b.pop().pop();
    });
    const cat=add(b=>{
        b.fuse(f=>{
            f.col(fur).ball(-.056,.133,-.051,.252,.143,.176,12);
            for(let i=-1;i<=1;i++)f.col(stripe).ball(-.09+.062*i,.193,-.059,.017,.087,.141,8);
            f.col(fur).tube([[-.205,.106,-.064],[-.285,.103,.039],[-.247,.083,.151],[-.14,.072,.2],[-.032,.066,.19]],.053,8);
            f.col(milk).ball(-.028,.063,.194,.055,.052,.055,8);
            for(const s of sides)f.ball(.117+s*.049,.048,.195,.058,.036,.082,8);
        });
    },{pick:49});
    const asleep=add(b=>catFace(b,fur,stripe,true),{pick:49});
    const awake=add(b=>catFace(b,fur,stripe),{pick:49});
    const steam=add(b=>{
        for(let i=-1;i<=1;i++)b.col([2.05,1.84,1.55]).grid((u,v)=>[
            .061*i+.024*sin(v*6.3+i)+(u-.5)*.042*sin(v*PI),v*(i?.26:.34),0
        ],1,10,{uv:(u,v)=>[u*.75+.125,v*.62+.19]});
    },{alpha:-.63});
    const nap=mul(t(6.86,.799,6.923),ry(2.55));
    return (time,wake=0)=>{
        cat.m=mul(nap,M.s(1,1+.03*sin(time*2.6),1));
        asleep.hide=wake>.38;awake.hide=wake<=.38;
        const tilt=mul(rz(-.12+.31*wake),mul(ry(-.23*wake),rx(-.115)));
        asleep.m=awake.m=pin(cat.m,.111,.171+.079*wake,.111-.025*wake,tilt);
        steam.m=mul(t(6.08,1.01+.018*sin(time*3),6.92),ry(2.42+.38*sin(time*1.7)));
    };
}

function cat(build, index, fur, stripe, ribbon) {
    const add=draw=>build(draw,{pick:45+index});
    const floor=add(b=>shadow(b,.174,.326));
    const body=add(b=>b.fuse(f=>{
        f.col(fur).ball(0,.236,0,.128,.124,.259,10);
        f.col(milk).ball(0,.218,.171,.1,.123,.095,8);
        f.col(ribbon).cyl(0,.278,.158,.105,.036,.107,10);
        f.col(gold).ball(0,.246,.266,.026,.028,.028,7);
        for(let i=0;i<3;i++) f.col(stripe).ball(0,.291,-.128+i*.075,.114,.075,.022,7);
    }));
    const face=add(b=>catFace(b,fur,stripe));
    const tail=add(b=>b.fuse(f=>{
        f.col(fur).tube([[0,0,0],[0,.034,-.082],[.015,.145,-.116],[.034,.254,-.127],[.086,.326,-.111]],v=>.036-.008*v,7);
        f.col(stripe).tube([[.086,.326,-.111],[.137,.332,-.085],[.166,.307,-.053]],.03,7);
        f.col(milk).ball(.166,.307,-.053,.031,.034,.032,7);
    }));
    const legs=[];
    for(const side of sides) for(const end of sides) {
        const part=add(b=>b.fuse(f=>{
            f.col(fur).ball(0,-.02,0,.049,.076,.051,7);
            f.tube([[0,0,0],[0,-.092,end*.03],[0,-.174,0]],v=>.037-.012*v,7);
            f.col(milk).ball(0,-.183,.011,.038,.031,.053,7);
        }));
        legs.push({part,side,end});
    }
    return (time,eye)=>{
        // A slow look around, then a trot. The phase advances by distance,
        // keeping paws in sync when the cat slows down at a shop window.
        const d=(time+.43*sin(2.18*time+index))*(.45+index*.05)+index*7;
        const route=index===0?circuit(d,3.6,.48):index===1?circuit(d,14,.81):circuit(d,22,.54);
        const root=index===1?frame(route.z,-9.6-route.x,route.yaw+PI/2):
            frame(route.x,(index===0?5.32:-9)+route.z,route.yaw);
        floor.m=root;
        const step=d/.359, bob=.007*cos(4*PI*step);
        let glance=.5*sin(1.41*time+index);
        if(eye){
            const dx=eye[0]-root[12],dz=eye[2]-root[14];
            const interest=Math.min(1,Math.max(0,(3.7-Math.hypot(dx,dz))*.54));
            glance+=interest*(.84*(dx*root[0]+dz*root[2])/Math.max(.25,Math.hypot(dx,dz))-glance);
        }
        body.m=mul(root,t(0,bob,0));
        tail.m=pin(body.m,0,.258,-.183,mul(rz(.53*sin(2.12*time+index)),rx(.19*cos(time))));
        face.m=pin(body.m,0,.368,.201,mul(ry(glance),mul(rx(-.154+.112*sin(time*2)),rz(.125*sin(time*1.9)))));
        for(const {part,side,end} of legs) {
            const u=(step+(side*end<0?.5:0)+(end>0?.074:0))%1;
            const s=Math.max(0,2*u-1), z=.08975*(1-4*u+4*s*s*(3-2*s));
            const y=.044*sin(PI*s)**2;
            const leg=t(side*.074,.214+bob,end*.145);
            leg[5]=1+(bob-y)/.214;
            leg[6]=-z/.183;
            part.m=mul(root,leg);
        }
    };
}

// Two terns take turns riding the updraft over the water. Both share
// an axis along the flight direction, so a whole wing side uses one mesh.
function gulls(add) {
    const body=add(b=>b.fuse(f=>{
        for(const z of [0,-2.13]){
            f.col('#f5f2ed').ball(0,-.014,z,.067,.065,.214,6);
            f.col('#344060').ball(0,.037,z+.154,.058,.059,.083,5);
            f.col('#fd8c39').tube([[0,.031,z+.19],[0,.014,z+.303]],u=>.021-.019*u,4);
            for(const s of sides)f.col(milk).quad([0,0,z-.11],[s*.052,0,z-.104],[s*.101,.04,z-.39],[0,.03,z-.251]);
        }
    }));
    const wings=sides.map(s=>add(b=>b.fuse(f=>{
        for(const z of [0,-2.13]){
            f.col('#fff6e8').quad([.021*s,0,z-.101],[.293*s,.113,z-.066],[.293*s,.113,z+.133],[.021*s,0,z+.096]);
            f.col('#bbc5db').quad([.293*s,.113,z-.066],[.483*s,.069,z-.14],[.483*s,.069,z-.023],[.293*s,.113,z+.133]);
            f.col('#344060').quad([.483*s,.069,z-.14],[.665*s,.037,z-.243],[.613*s,.049,z-.151],[.483*s,.069,z-.023]);
        }
    })));
    return time=>{
        const a=time*.237+.73;
        const flight=frame(18*sin(a),16+5*cos(a),Math.atan2(18*cos(a),-5*sin(a)));
        flight[13]=5.1+.78*sin(2*a)+.114*sin(time*3.7);
        body.m=mul(flight,rz(-.42*sin(a)**9));
        const beat=.54*sin(8.1*time)*Math.min(1,Math.max(0,2*sin(1.11*time)));
        for(let i=0;i<2;i++)wings[i].m=mul(body.m,rz(sides[i]*beat));
    };
}

export function life(add,tier) {
    const updates=[
        vendor(add,{top:'#178c85',skirt:'#207277',fold:'#165664',trim:'#ee594c',hair:'#682e2b',
            skin:'#ffc49b',pants:ink,bun:true}),
        fisher(add,{top:'#ffbb32',trim:'#c84931',hair:'#ddc6ae',skin:'#cf805e',pants:'#274769',fish:true}),
        walker(add,{top:'#a53253',skirt:'#ef6357',fold:'#c1384c',trim:'#8d2447',hair:'#592d33',
            skin:'#ffc9a3',pants:ink},.37),
        walker(add,{top:'#215389',trim:'#ffb133',hair:'#301d37',skin:'#df9262',pants:'#243054'},-.37),
        cat(add,0,'#ffad46','#bc592e','#217f8d'),
        cat(add,1,'#363250','#211d35','#f64541'),
        gulls(add)
    ];
    if(tier>=2)updates.push(cat(add,2,'#ffedc8','#935038','#cc3764'));
    if(tier>=3)updates.push(walker(add,{top:'#137a7a',trim:'#f36b4a',hair:'#ca8241',
        skin:'#f5b584',pants:'#462447'},0,true));
    const animate=(time,eye)=>{ for (const update of updates)update(time,eye); };
    animate(0);
    return animate;
}
