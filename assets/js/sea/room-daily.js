// Six little shops. The entrance is at +Z and everything is built in metres.
import { M, rrect } from './geom.js';
const { PI, sin, cos }=Math, TAU=2*PI, sides=[-1,1];
const ink='#251c37', wood='#723534', oak='#bc7043', gilt='#ffc362', brass='#b46935';
const ivory='#ffedc8', leaf='#308474', rose='#ed5362', sea='#234d70', light=[2.8,1.86,.82];
const spin=(x,y,z,a)=>M.mul(M.t(x,y,z),M.rz(a));
function panel(b,color,x,y,z,w,h,d,r=.06){
    b.push().at(x,y,z).col(color).slab(rrect(w,h,r,3),d).pop();
}
function disk(b,color,x,y,z,r,d,n=28){
    b.push().at(x,y,z).rx(PI/2).col(color).cyl(0,0,0,r,d,r,n).pop();
}
function star(b,x,y,z,size,color=light,n=4){
    b.push().at(x,y,z).col(color).slab(Array.from({length:n*2},(_,i)=>{
        const a=i*PI/n, r=i%2?size*.34:size;
        return [r*cos(a+PI/2),r*sin(a+PI/2)];
    }),.024).pop();
}
function table(b,x,z,w,h,d,top=oak,base=wood){
    for(const s of sides)for(const e of sides){
        b.col(base).cyl(x+s*(w/2-.113),.01,z+e*(d/2-.1),.052,h-.1,.087,8);
        b.col(gilt).cyl(x+s*(w/2-.113),.01,z+e*(d/2-.1),.06,.078,.06,8);
    }
    b.col(base).box(x,h-.25,z,w-.11,.185,d-.08);
    b.col(gilt).box(x,h-.125,z,w,.035,d);
    b.col(top).box(x,h-.09,z,w+.04,.09,d+.04);
}
function plinth(b,x,z,r,h,color){
    b.col(color).lathe(x,0,z,[[0,0],[r,0],[r,.08],[r*.92,.13],[r*.89,h-.13],[r,h-.08],[r,h],[0,h]],24);
    for(const y of [.06,h-.09])b.col(gilt).cyl(x,y,z,r+.01,.035,r+.01,24,false,false);
}
function drapes(b,x,z,h,width,color,fold){
    b.fuse(f=>{
        for(let i=-3;i<=3;i++){
            const spread=i*width/7;
            f.col(i%2?fold:color).tube([[x+spread,h,z],[x+.91*spread,h*.72,z+.1],
                [x+.31*spread,h*.36,z+.08],[x+.9*spread,.15,z+.15]],v=>width*(v>.5&&v<1?.055:.105),8);
        }
        f.col(gilt).tube([[x-.27*width,h*.37,z],[x,h*.36,z+.18],[x+.27*width,h*.37,z]],.044,8);
        f.ball(x,h*.36-.103,z+.2,.046,.12,.046,8);
    });
}

const digits=['abcdef','bc','abdeg','abcdg','bcfg','acdfg','acdefg','abc','abcdefg','abcdfg'];
function phone(b,caseColor){
    // Lacquered clamshell and three knuckles on a common hinge.
    panel(b,ink,0,.9,0,1.74,1.88,.265,.22);
    panel(b,caseColor,0,.91,.046,1.69,1.83,.27,.21);
    panel(b,ink,0,.935,.19,1.441,1.224,.049,.113);
    panel(b,'#bfd9b4',0,.935,.219,1.344,1.137,.015,.07);
    panel(b,ink,0,1.676,.18,.37,.049,.026,.018);
    for(let i=0;i<4;i++)b.col('#24413c').box(-.586+.05*i,1.328,.233,.035,.038*(i+1),.022);
    b.col('#24413c').box(.489,1.336,.233,.18,.083,.022);
    b.col('#bfd9b4').box(.489,1.35,.246,.151,.056,.008);
    for(let i=0;i<3;i++)b.push().at(-.82+.55*i,0,.081).rz(-PI/2)
        .col(i===1?brass:ink).cyl(0,0,0,.115,.54,.115,14).pop();
    b.push().rx(-.77);
    panel(b,ink,0,-.999,-.046,1.76,1.937,.23,.22);
    panel(b,caseColor,0,-.984,.015,1.714,1.89,.198,.19);
    disk(b,ink,0,-.325,.116,.212,.054,16);
    disk(b,gilt,0,-.325,.171,.147,.033,16);
    disk(b,caseColor,0,-.325,.207,.077,.018,14);
    for(const s of sides)panel(b,s===1?'#b95953':'#218b71',s*.504,-.334,.135,.412,.18,.084,.082);
    b.fuse(f=>{
        for(let i=0;i<12;i++){
            const x=(i%3-1)*.489,y=-.711-.318*Math.floor(i/3);
            panel(f,'#fff6dc',x,y,.128,.422,.26,.085,.069);
            if(i===9||i===11){star(f,x,y,.19,.061,ink,i===9?5:4);continue;}
            const bars=digits[(i+1)%11];
            for(const key of bars){
                const k='abcdefg'.indexOf(key);
                const vertical=k!==0&&k!==3&&k!==6;
                f.col(ink).box(x+[0,1,1,0,-1,-1,0][k]*.039,y+[2,1,-1,-2,-1,1,0][k]*.032,.174,
                    vertical?.014:.085,vertical?.07:.014,.009);
            }
        }
    }).pop();
}
function telephone({add,block,print}){
    const sage='#80b5a5';
    add(b=>{
        panel(b,'#274744',0,2.253,-4.78,8.43,4.06,.13,.26);
        for(const s of sides){
            panel(b,brass,s*2.7,2.23,-4.653,2.18,3.45,.145,.19);
            panel(b,'#182d38',s*2.7,2.23,-4.56,2.017,3.29,.111,.14);
            for(let j=0;j<6;j++)for(let i=0;i<4;i++){
                const x=s*(1.98+.474*i),y=.971+j*.492;
                disk(b,gilt,x,y,-4.49,.123,.049,12);
                disk(b,ink,x,y,-4.433,.081,.025,10);
                b.col(ivory).box(x,y+.155,-4.484,.214,.057,.02);
            }
            for(let i=0;i<5;i++){
                const x=s*(1.98+.474*(i%4)),y=1.463+i*.492, e=i===3?-s:s;
                b.col([rose,gilt,'#56ccd6','#e9ae91',sage][i]).tube([[x,y,-4.418],[x,y,-4.14],
                    [x+.082*e,y-.721,-3.94],[x+.309*e,y-1,-3.91],[x+.61*e,y-.89,-4.11],[x+.474*e,y-.492,-4.422]],.038,8);
            }
            table(b,3.83*s,-.888,1.086,.92,3.77,sage,ink);
            for(let i=0;i<3;i++){
                b.push().at(3.94*s,1.563,-2.13+i*1.22).ry(-s*PI/2).sc(.387);
                phone(b,[ivory,'#eea596','#60799b'][i]);
                b.pop();
            }
        }
        plinth(b,0,-3.26,1.264,.647,ink);
        b.col(brass).box(0,.641,-3.986,1.21,1.602,.22);
        b.push().at(0,2.227,-3.93);
        phone(b,sage);
        b.pop();
    });
    for(const [i,label] of ['전화','메모','지도'].entries())
        print(label,0,3.368-i*.266,-3.692,.704,.201,0,'#23423d','#bfd9b4');
    block(0,-3.26,2.48,2.466);
    const cords=[];
    for(const s of sides){
        block(s*3.83,-.888,1.086,3.77);
        block(s*2.7,-4.435,2.22,.928);
        const can=add(b=>{
            b.col(gilt).tube([[0,0,0],[0,-1.162,0]],.01,5);
            b.push().at(0,-1.35,-.22).ry(-s*.637).rx(1.451)
                .col('#8ba6b3').cyl(0,0,0,.219,.555,.266,20,false,true);
            for(let j=0;j<6;j++)b.col(j===5?gilt:'#d6e4d9').cyl(0,j*.103,0,.23+j*.009,.027,.231+j*.009,20,false,false);
            b.col('#263543').cyl(0,.106,0,.228,.01,.228,20).pop();
        });
        cords.push([can,s]);
        block(s*2.377,-2.721,.745,.93);
    }
    return time=>{for(const [can,s] of cords)can.m=spin(s*2.377,4.789,-2.721,.129*sin(1.51*time+s));};
}

function library(b,width,h){
    b.col(wood).box(0,0,-.243,width,h,.106);
    for(const s of sides){
        b.col(oak).box(s*(width/2-.05),0,0,.126,h,.598);
        b.col(gilt).box(s*(width/2-.05),.05,.304,.027,h-.1,.014);
    }
    const tones=['#387b7a','#cb743c','#884141','#263c63','#73944d','#873557','#b34332'];
    for(let j=0;j<7;j++){
        const y=h/7*j,n=Math.floor((width-.25)/.143);
        b.col(oak).box(0,y,0,width,.091,.622);
        b.fuse(f=>{
            for(let i=0;i<n;i++){
                const x=(i-n/2+.5)*.143, t=.277+.134*Math.abs(sin(9*i+41*j)),z=.086+.032*sin(i+j*2);
                f.col(tones[(i+2*j+j*i+Math.floor(i/3))%tones.length]).box(x,y+.093,z,.133,t,.376);
                for(const k of [.14,.838])f.col(gilt).box(x,y+.091+k*t,z+.19,.122,.015,.01);
            }
        });
    }
    b.col(brass).box(0,h,0,width+.14,.144,.723);
}
function study({add,block,print}){
    add(b=>{
        panel(b,'#143d42',0,2.101,-4.803,3.98,4.133,.23,.287);
        for(const s of sides){
            b.push().at(3.02*s,0,-4.462);
            library(b,2.016,3.972);
            b.pop().push().at(4.095*s,0,-1.81).ry(-s*PI/2);
            library(b,3.879,3.862);
            b.pop();
            b.col(gilt).tube([[s*.844,1.892,-4.247],[s*.844,.524,-4.247]],.018,5);
            b.col(brass).cyl(s*.844,.284,-4.247,.102,.75,.102,12);
        }
        disk(b,wood,0,2.911,-4.738,1.387,.329);
        disk(b,gilt,0,2.911,-4.389,1.292,.09,56);
        disk(b,'#144347',0,2.911,-4.284,1.223,.05,56);
        b.col(brass).ring(0,2.911,-4.195,.909,.017,0,TAU,48,6);
        for(let i=0;i<60;i++)b.push().at(0,2.911,-4.204).rz(i*PI/30).col(i%5?ivory:light)
            .box(0,i%5?1.092:.969,0,i%5?.019:.058,i%5?.073:.203,.041).pop();
        disk(b,gilt,0,2.911,-4.061,.106,.11,16);
        b.push().at(0,0,-.064);
        table(b,0,-2.283,3.093,1.017,1.12);
        b.col('#26564e').box(0,1.017,-2.21,1.438,.02,.878);
        for(const s of sides){
            b.push().at(0,1.06,-2.107).rz(.139*s);
            b.col(wood).box(.29*s,0,0,.59,.05,.719);
            b.col(ivory).box(.29*s,.05,0,.531,.044,.671);
            for(let j=0;j<8;j++)b.col('#ad7650').box(.29*s,.096,.062*j-.191,.39-.052*(j%3),.004,.017);
            b.pop();
        }
        // Green banker's lamp with curved brass stem, and the little camera.
        b.col(brass).cyl(-1.079,1.018,-2.564,.229,.083,.137,18);
        b.col(gilt).tube([[-1.079,1.085,-2.564],[-1.079,1.619,-2.564],[-1.079,1.814,-2.425],[-1.079,1.814,-2.285]],.032,8);
        b.col('#139770').ball(-1.079,1.799,-2.274,.39,.169,.205,12);
        b.col(light).ball(-1.079,1.714,-2.272,.335,.118,.177,10);
        b.col(ink).cyl(.961,1.018,-2.533,.171,.046,.171,16);
        b.col(brass).cyl(.961,1.033,-2.533,.031,.391,.031,8);
        panel(b,ink,.961,1.476,-2.533,.537,.32,.234,.115);
        disk(b,gilt,.961,1.476,-2.409,.132,.041,18);
        disk(b,sea,.961,1.476,-2.363,.098,.052,18);
        disk(b,light,1.006,1.512,-2.308,.022,.011,9);
        b.pop();
    });
    print('순공 시간',0,2.349,-4.212,1.027,.225,0,ivory,'#144347');
    block(0,-2.347,3.093,1.12);
    block(0,-4.445,8.65,.988);
    for(const s of sides)block(4.095*s,-1.81,.739,3.879);
    const hands=[1.126,.794].map((r,i)=>add(b=>b.col(i?gilt:rose)
        .slab([[-.025,-.205],[.025,-.205],[.048,.231],[0,r],[-.048,.231]],.031)));
    const bob=add(b=>{
        b.col(brass).box(0,-1.674,0,.047,1.674,.051);
        disk(b,gilt,0,-1.646,0,.249,.076);
        star(b,0,-1.646,.098,.152,brass);
    });
    return time=>{
        hands[0].m=spin(0,2.911,-4.09,1.103-TAU*time/60);
        hands[1].m=spin(0,2.911,-4.156,-.953-TAU*time/3600);
        bob.m=spin(0,2.911,-4.509,.227*sin(time*PI));
    };
}

function night({add,block,print}){
    const violet='#58447f', blue='#191e50', lilac='#b588bd';
    add(b=>{
        panel(b,blue,0,2.172,-4.803,8.452,4.201,.135,.176);
        for(let i=0;i<94;i++){
            const x=3.982*sin(i*77.15), y=2.191+1.934*sin(i*4.77);
            if(x*x+(y-3)**2>1.13)star(b,x,y,-4.684,.027+.045*sin(i*.37)**2,i%3?ivory:light);
        }
        // A crescent cut from a single piece of luminous wood.
        const crescent=[];
        for(let i=0;i<=32;i++){
            const a=.996+i*(TAU-1.992)/32;
            crescent.push([.914*cos(a),.914*sin(a)]);
        }
        for(let i=1;i<25;i++){
            const a=-1.249-i*(TAU-2.498)/25;
            crescent.push([.242+.809*cos(a),.809*sin(a)]);
        }
        b.push().at(0,3.03,-4.336).rz(-.394).col(light).slab(crescent,.147).pop();
        for(const s of sides){
            drapes(b,s*3.669,-4.502,4.201,1.073,violet,lilac);
            b.push().at(s*4.131,0,-1.553).ry(-s*PI/2);
            for(let j=-1;j<=1;j++)drapes(b,j*1.404,0,4.206,1.314,violet,'#443869');
            b.pop();
            table(b,2.264*s,-3.675,1.082,.933,.985,lilac,violet);
            const x=2.264*s;
            disk(b,s===1?gilt:lilac,x,1.371,-3.878,.397,.35,28);
            disk(b,blue,x,1.371,-3.522,.341,.039,28);
            for(const k of sides){
                b.col(gilt).ball(x+.271*k,1.709,-3.686,.16,.137,.17,9);
                b.col(brass).tube([[x+.241*k,.935,-3.66],[x+.151*k,1.103,-3.66]],.042,7);
            }
            star(b,x,1.532,-3.451,.068);
        }
        // Deep scalloped headboard, turned corner posts and a star-stitched quilt.
        panel(b,wood,0,1.109,-4.053,2.835,1.849,.198,.318);
        panel(b,violet,0,1.129,-3.923,2.634,1.676,.141,.292);
        for(let i=-3;i<=3;i++)disk(b,gilt,.309*i,1.726,-3.848,.042,.033,9);
        for(const s of sides)for(const z of [-4.083,-1.935]){
            b.col(wood).cyl(s*1.385,0,z,.079,z<-3?2.113:.853,.081,12);
            b.col(gilt).ball(s*1.385,z<-3?2.15:.89,z,.119,.119,.119,10);
        }
        b.col(wood).box(0,.233,-3.01,2.78,.357,2.215);
        b.col(ivory).box(0,.59,-3.01,2.692,.282,2.189);
        for(const s of sides)b.col('#ffd6ce').ball(s*.645,.936,-3.538,.653,.241,.438,14);
        b.push().at(0,.747,-2.551).rx(-PI/2);
        panel(b,'#5b5a9b',0,0,0,2.837,1.592,.413,.146);
        panel(b,lilac,0,.624,.094,2.86,.342,.313,.112);
        for(let j=0;j<3;j++)for(let i=-3;i<=3;i++)star(b,.392*i+.076*(j%2),j*.345-.465,.217,.091,ivory,5);
        b.pop();
        // Plush rabbit tucked into the pillow.
        b.col('#eed5aa').ball(0,1.109,-3.415,.304,.282,.254,12);
        for(const s of sides){
            b.col('#eed5aa').ball(s*.153,1.409,-3.451,.079,.254,.096,10);
            b.col('#f696a3').ball(s*.153,1.459,-3.38,.041,.154,.034,8);
            b.col(ink).tube([[s*.065,1.102,-3.167],[s*.108,1.083,-3.173],[s*.154,1.1,-3.192]],.012,5);
        }
        b.col(rose).ball(0,1.048,-3.158,.027,.021,.023,6);
    });
    block(0,-3.018,2.938,2.444);
    for(const s of sides){
        print(s===1?'07:00':'23:00',2.264*s,1.337,-3.464,.534,.195,0,ivory,blue);
        block(2.264*s,-3.675,1.082,.985);
        block(s*4.116,-1.553,.707,4.258);
        block(s*3.669,-4.502,1.073,.517);
    }
    const stars=add(b=>{
        for(let i=-2;i<=2;i++){
            const h=1.317+.138*Math.abs(i)+.203*(i%2===0?1:0);
            b.col(gilt).tube([[i*.312,0,0],[i*.312,-h,0]],.009,4);
            star(b,i*.312,-h,0,.134,i%2?gilt:light,5);
        }
    });
    return time=>{stars.m=M.mul(spin(1.847,4.745,-2.536,.067*sin(time*1.51)),M.ry(.508*sin(.9*time)));};
}

function cinema({add,block,print}){
    const velvet='#aa2545', dark='#551a39';
    add(b=>{
        panel(b,gilt,0,2.364,-4.784,6.62,3.645,.158);
        panel(b,ink,0,2.364,-4.672,6.513,3.56,.089);
        for(const s of sides){
            drapes(b,3.611*s,-4.31,4.231,1.201,velvet,dark);
            for(let j=-13;j<=13;j++)b.col(ivory).box(j*.234,2.322+1.646*s,-4.594,.129,.156,.045);
            // Suspended strips of 3-second clips, each a tiny coastal panorama.
            b.push().at(4.366*s,2.366,-1.192).ry(-s*PI/2).rz(-s*.082);
            b.col(ink).box(0,-.784,0,4.828,1.568,.083);
            for(let j=-1;j<=1;j++){
                const u=1.592*j;
                b.col(['#704472','#4385a1','#d87158'][j+1]).box(u,-.489,.043,1.467,.978,.043);
                disk(b,light,u-.322,.173,.065,.134,.021,16);
                b.col(sea).box(u,-.489,.08,1.467,.372,.028);
                for(let k=-2;k<=2;k++){
                    b.col(ivory).box(u+.285*k,-.699,.047,.17,.137,.025);
                    b.col(ivory).box(u+.285*k,.555,.047,.17,.137,.025);
                }
                b.push().at(u+.151,-.175,.093).col(ivory).slab([[-.176,0],[.17,0],[.17,.479]],.026).pop();
            }
            b.pop();
        }
        // The screen is an actual cut-paper set with several layers of depth.
        for(let j=0;j<9;j++)b.col(['#ffce78','#ffb470','#f59672','#d66c74','#b25c80','#754883','#493c78','#30376d','#1f2053'][j])
            .box(0,1.833+j*.224,-4.573,6.031,.225,.058);
        disk(b,light,1.341,2.609,-4.502,.589,.04,42);
        for(let j=0;j<22;j++)star(b,2.792*sin(7.721*j),3.452+.307*cos(3.357*j),-4.459,.042,ivory);
        for(const s of sides)b.push().at(s*1.863,1.815,-4.391).col('#4e3c6a')
            .slab([[-1.17,0],[-.63,.465],[-.369,.325],[.282,.78],[.631,.49],[1.16,.676],[1.16,0]].reverse(),.05).pop();
        b.col(sea).box(0,.943,-4.29,6.01,.981,.096);
        for(let j=0;j<69;j++)b.col(j%4?'#5b9fba':'#ffcf8a').box(2.77*sin(j*6.807),1.437+.43*cos(j*1.67),-4.192,.133+.249*sin(j)**2,.027,.023);
        // Velvet seats leave a clear aisle in the centre.
        for(const x of [-3.35,-2.12,2.12,3.35]){
            const z=x<0?.754:-.77;
            b.col(ink).box(x,.01,z,.843,.382,.73);
            b.col(velvet).box(x,.398,z,.964,.215,.834);
            panel(b,velvet,x,.861,z+.399,1.057,1.046,.29,.206);
            panel(b,dark,x,.891,z+.546,.89,.821,.075,.127);
            for(const s of sides)b.col(oak).box(x+s*.512,.521,z,.147,.238,.849);
        }
        table(b,-2.566,-1.775,1.995,1.052,.948,wood,ink);
        panel(b,ink,-2.566,1.429,-1.761,1.264,.729,.706,.138);
        panel(b,'#42536b',-2.566,1.429,-1.383,1.101,.578,.062,.078);
        disk(b,brass,-2.566,1.452,-2.51,.251,.482);
        disk(b,light,-2.566,1.452,-2.531,.185,.036);
        for(let i=0;i<3;i++)disk(b,i?gilt:rose,-2.95+.14*i,1.472,-1.344,.05,.041,12);
    });
    print('03 SEC',-2.323,1.432,-1.341,.457,.206,0,ivory,ink);
    block(-2.566,-1.945,2.062,1.281);
    block(-2.741,.85,2.436,1.134);
    block(2.741,-.674,2.436,1.134);
    block(0,-4.41,8.369,.89);
    const reels=sides.map(()=>add(b=>{
        disk(b,'#a58a74',0,0,0,.414,.185);
        disk(b,gilt,0,0,.194,.076,.041,14);
        for(let j=0;j<6;j++)disk(b,ink,.256*cos(PI*j/3),.256*sin(PI*j/3),.193,.101,.029,12);
    }));
    const ship=add(b=>{
        b.col('#542344').slab([[-.442,-.13],[.356,-.13],[.531,.047],[-.537,.047]],.075);
        b.col(oak).box(0,.012,0,.032,.908,.04);
        b.col(ivory).slab([[-.433,.113],[-.039,.113],[-.039,.868]],.046);
        b.col(gilt).slab([[.051,.113],[.39,.113],[.051,.623]],.045);
        b.col(rose).slab([[0,.77],[.335,.811],[0,.921]],.04);
    });
    return time=>{
        for(let i=0;i<2;i++)reels[i].m=spin(-2.566+sides[i]*.465,2.032,-1.867,time*1.436);
        ship.m=spin(2.17*sin(.348*time),1.531+.05*sin(time*2),-4.001,.083*cos(time*2));
    };
}

function petal(b,x,y,z,r,color){
    b.fuse(f=>{
        for(let i=0;i<5;i++)f.push().at(x,y,z).rz(i*TAU/5)
            .col(color).ball(0,.46*r,0,.347*r,.47*r,.246*r,6).pop();
        f.col(gilt).ball(x,y,z+.215*r,.309*r,.309*r,.211*r,6);
    });
}
function bouquet(b,x,z,y,h,color){
    b.push().at(x,y,z).sc(h);
    b.col(color).lathe(0,0,0,[[.15,0],[.249,.213],[.17,.317],[.109,.342],[.112,.44],[.153,.461]],14);
    b.col(gilt).cyl(0,.423,0,.146,.033,.15,12);
    for(let i=-2;i<=2;i++){
        const end=.953-.106*Math.abs(i)+.046*sin(i*7);
        b.col(leaf).tube([[.01*i,.4,0],[.053*i,.691,.021],[.136*i,end,.095]],.014,5);
        b.push().at(.072*i,.677,.023).rz(i*.48+.793).col(i%2?'#97ab61':leaf)
            .ball(0,.066,0,.071,.142,.048,6).pop();
        petal(b,i*.136,end,.134,.128,[ivory,rose,'#fc9168','#f96799',ivory][i+2]);
    }
    b.pop();
}
function affirm({add,print,block}){
    const shell='#b95f74', blush='#f7ba9d', opal='#ffe5b7', mint='#7bb8a8';
    add(b=>{
        panel(b,'#763951',0,2.13,-4.79,8.429,4.236,.142,.356);
        // Beaten gold sunburst with an oval of opalescent glass.
        for(let i=0;i<48;i++){
            b.push().at(0,2.289,-4.585).sc(1.239,.861,1).rz(i*PI/24)
                .col(i%2?brass:gilt).slab([[-.083,1.334],[.083,1.334],[0,i%2?2.011:2.247]],.087).pop();
        }
        b.push().at(0,2.289,-4.323).sc(.879,1,1);
        disk(b,brass,0,0,0,1.737,.18,60);
        b.col(gilt).ring(0,0,.206,1.64,.096,0,TAU,56,8);
        disk(b,mint,0,0,.201,1.552,.03,60);
        disk(b,'#e88a86',0,.004,.239,1.45,.027,60);
        disk(b,'#ffb794',0,.162,.28,1.286,.026,60);
        disk(b,opal,0,.314,.319,1.113,.03,60);
        disk(b,light,0,.628,.373,.509,.043,36);
        for(let i=0;i<32;i++){
            const a=TAU*i/32;
            b.col(i%2?brass:ivory).ball(1.643*sin(a),1.643*cos(a),.292,.042,.042,.042,6);
        }
        b.pop();
        panel(b,gilt,0,2.176,-3.833,2.549,.567,.099,.231);
        for(const s of sides){
            // Tiered flowers following the curve of the frame.
            for(let i=0;i<3;i++){
                const x=s*(1.824+.808*i),z=-3.271-.208*i,h=.584+.321*i;
                plinth(b,x,z,.406,h,ivory);
                bouquet(b,x,z,h,1.397,i%2===0?mint:blush);
            }
            for(let i=0;i<8;i++){
                const a=.247+i*.174;
                const x=1.535*sin(a)*s,y=2.289-1.73*cos(a);
                petal(b,x,y,-3.974,.181+.043*cos(i),i%2?rose:ivory);
            }
            // Folding silk screens for the hanging chimes.
            b.push().at(s*4.218,0,-.894).ry(-s*PI/2);
            for(let i=-1;i<=1;i++){
                b.push().at(i*1.248,0,0).ry(i===0?-.2:.2);
                panel(b,brass,0,1.793,0,1.289,3.539,.084,.101);
                panel(b,blush,0,1.788,.057,1.121,3.295,.05);
                for(let j=0;j<5;j++)star(b,.392*sin(i*5+j*13),.608+j*.57,.109,.089,opal);
                b.pop();
            }
            b.pop();
            table(b,s*2.834,.582,1.767,.811,.891,blush,shell);
            bouquet(b,s*3.364,.582,.811,.896,ivory);
            for(let i=0;i<4;i++){
                b.col(ivory).box(2.566*s,.814+i*.05,.582,.552,.046,.415);
                b.col(gilt).box(2.566*s,.815+i*.05,.582,.061,.054,.421);
            }
            b.col(rose).ball(2.566*s,1.042,.582,.069,.019,.069,9);
        }
        b.col(wood).box(0,.023,-3.574,3.251,.212,1.339);
        b.col(gilt).box(0,.225,-3.574,3.132,.046,1.236);
        b.col(shell).box(0,.271,-3.574,2.864,.183,1.119);
        for(let i=-3;i<=3;i++){
            const h=.154+.126*cos(i*7)**2;
            b.col(ivory).cyl(.369*i,.458,-3.329,.086,h,.086,12);
            b.col(light).ball(.369*i,.464+h,-3.329,.035,.073,.035,7);
        }
    });
    print('나는 나를 믿는다',0,2.173,-3.765,2.214,.382,0,'#723647','#fff0cb');
    block(0,-3.616,3.257,1.351);
    const chimes=[];
    for(const s of sides){
        block(s*2.734,-3.537,2.817,1.216);
        block(s*4.193,-.894,.498,3.856);
        block(s*2.834,.582,1.767,.891);
        for(let i=0;i<3;i++){
            const bell=add(b=>{
                const h=1.012+.123*i;
                b.col(gilt).tube([[0,0,0],[0,-h,0]],.009,5);
                b.col(i%2?mint:gilt).lathe(0,-h,0,[[.086,-.112],[.224,-.085],[.156,.034],[.127,.158],[.042,.226],[0,.226]],14);
                b.col(brass).ball(0,-h-.082,0,.059,.077,.059,8);
                b.col(gilt).tube([[0,-h-.08,0],[0,-h-.236,0]],.009,4);
                b.col(i%2?ivory:rose).box(0,-h-.61,0,.139,.389,.016);
            });
            chimes.push({bell,x:s*(2.141+.674*i),z:-2.606-i*.086});
        }
    }
    return time=>chimes.forEach(({bell,x,z},i)=>{
        const a=sin(time*1.238+i*2.021);
        bell.m=M.mul(spin(x,4.785,z,.129*a),M.ry(.404*a));
    });
}

function garden({add,print,block}){
    const lime='#afdb4e', moss='#205345', orange='#f17837';
    add(b=>{
        panel(b,moss,0,2.15,-4.754,6.792,4.16,.241,.239);
        panel(b,gilt,0,2.3,-4.594,4.443,3.715,.129,.193);
        panel(b,'#153f39',0,2.3,-4.51,4.324,3.592,.099,.14);
        // Thirty recessed planters. Growth follows the month, a day at a time.
        for(let i=0;i<30;i++){
            const x=(i%6-2.5)*.691,y=3.682-Math.floor(i/6)*.691;
            b.push().at(x,y,-4.382);
            panel(b,['#357755','#499d53','#70ad47','#a0c454'][Math.floor(i/8)],0,0,0,.639,.638,.18,.054);
            b.col('#633f2c').box(0,-.249,.152,.562,.082,.239);
            b.col('#e49654').box(0,-.301,.23,.613,.146,.173);
            const h=.079+.271*i/29;
            b.col(moss).cyl(0,-.213,.19,.022,h,.018,6);
            for(const s of sides)b.push().at(.061*s,h-.247,.19).rz(-.848*s).col(s===1?lime:'#199752')
                .ball(0,0,0,.064,.127,.043,7).pop();
            if(i>15)petal(b,0,h-.183,.25,.13,[ivory,'#ff8e49',rose][i%3]);
            b.pop();
        }
        for(const s of sides){
            b.push().at(4.11*s,0,-1.514).ry(-s*PI/2);
            // Potting shed lattice and climbing vines.
            for(let i=-4;i<=4;i++)b.col(oak).box(.486*i,.09,-.165,.076,3.892,.101);
            for(let i=0;i<7;i++)b.col(brass).box(0,.268+.586*i,-.092,4.118,.062,.079);
            for(let i=0;i<38;i++)b.push().at(1.872*sin(4.842*i),1.716+i*.057,0).rz(i*1.767)
                .col(i%3?leaf:'#75a853').ball(0,0,0,.154,.223,.079,7).pop();
            b.pop();
            table(b,3.646*s,-1.185,1.238,.787,3.157,oak,moss);
            for(let i=0;i<2;i++)bouquet(b,3.656*s,-2.276+.968*i,.79,.938+i*.347,i%2?orange:ivory);
            // Copper watering can, rose and handle.
            b.push().at(3.676*s,.787,-.291).ry(s*.578);
            b.col(leaf).cyl(0,0,0,.242,.402,.218,16);
            b.col(gilt).ring(.241,.223,0,.169,.031,-PI/2,PI/2,11,5);
            b.col(gilt).tube([[-.221,.076,0],[-.428,.331,0],[-.543,.459,0]],u=>.091-.059*u,8);
            b.push().at(-.543,.454,0).rz(.775).col(brass).cyl(0,0,0,.044,.103,.143,10).pop().pop();
        }
        plinth(b,0,-2.729,.831,.458,moss);
        b.col(lime).ball(0,.477,-2.729,.815,.169,.793,15);
        for(let i=-1;i<=1;i++) {
            const x=i*1.511;
            panel(b,wood,x,.41,-1.926,.877,.373,.081);
            b.col(brass).box(x,0,-1.969,.073,.315,.066);
        }
    });
    block(0,-4.291,6.841,1.036);
    for(const s of sides)block(3.781*s,-1.185,1.571,3.157);
    block(0,-2.729,1.708,1.704);
    for(let i=-1;i<=1;i++){
        block(i*1.511,-1.937,.877,.133);
        print(['7일','30일','365일'][i+1],i*1.511,.417,-1.867,.748,.286,0,ivory,wood);
    }
    const sprout=add(b=>{
        b.col('#fff5c7').ball(0,.495,0,.55,.53,.476,18);
        b.col(leaf).cyl(0,.94,0,.058,.291,.052,9);
        for(const s of sides){
            b.col(orange).ball(.219*s,.092,.169,.195,.114,.238,10);
            b.col(ivory).ball(.517*s,.463,.019,.141,.112,.115,10);
            b.col(ink).ball(.201*s,.546,.442,.045,.079,.038,8);
            b.col(light).ball(.189*s,.576,.479,.016,.02,.014,7);
            b.col('#ff9395').ball(.315*s,.416,.381,.082,.048,.057,8);
            b.push().at(.254*s,1.211,0).rz(-1.043*s).col(s===1?leaf:lime)
                .ball(0,0,0,.169,.327,.111,10).pop();
        }
        b.col(ink).tube([[-.079,.468,.475],[0,.418,.478],[.079,.468,.475]],.016,7);
    });
    const coins=sides.map(()=>add(b=>{
        disk(b,orange,0,0,-.067,.276,.134,18);
        for(const s of sides){
            disk(b,gilt,0,0,s*.077-.012,.231,.024,18);
            star(b,0,0,.107*s,.162,light,5);
        }
    }));
    return time=>{
        const jump=Math.max(0,sin(3.691*time))**2;
        sprout.m=spin(0,.599+.259*jump,-2.729,.101*sin(3.691*time));
        for(let i=0;i<2;i++)coins[i].m=M.mul(M.t(1.457*sides[i],1.627+.189*sin(i*3+time*2),-2.734),M.ry(time*1.697+i));
    };
}

export function furnish(slug,room){
    const build={
        'kkangtong-phone':telephone, 'study-timer':study, 'please-sleep':night,
        donelog:cinema, 'self-affirm':affirm, dare30:garden
    }[slug];
    return build(room);
}
