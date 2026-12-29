import { createScene, doorway } from './walk-scene.js?v=tides1';
import { M } from './geom.js';
import { shop, hangingSign } from './walk-shops.js?v=2';
import { skyline } from './walk-skyline.js?v=tides1';
import { garden } from './walk-garden.js?v=tides1';
import { life, cocoaTray } from './walk-life.js?v=tides1';

const {sin,cos,PI}=Math;
const gold='#e8ac53',iron='#30233c',light=[2.55,1.85,.81];
const frame=()=>new Promise(resolve=>requestAnimationFrame(resolve));
const canvas=(w,h=w)=>{
    const c=document.createElement('canvas');
    c.width=w;c.height=h;
    return c.getContext('2d');
};

// Tileable paving and weathered deck boards. Tiny highlights survive at
// grazing angles through the renderer's anisotropic texture sampling.
function floor(wood,rng){
    const c=canvas(1024);
    c.fillStyle=wood?'#4b2332':'#49415d';
    c.fillRect(0,0,1024,1024);
    const h=wood?64:32,w=wood?512:64;
    for(let y=0;y<1024;y+=h){
        for(let x=(y/h)%2?-w/2:0;x<1024;x+=w){
            const k=rng()*18|0;
            c.fillStyle=wood?'hsl('+(14+k*.51)+' 47% '+(37+k*.76)+'%)':'hsl('+(233+k*5)+' 12% '+(48+k)+'%)';
            c.beginPath();c.roundRect(x+1,y+1,w-2,h-2,wood?1:3+rng()*4);c.fill();
            c.fillStyle='#ffe1bf55';c.fillRect(x+4,y+1,w-8,2);
            c.fillStyle='#28133145';c.fillRect(x+4,y+h-3,w-8,2);
            for(let j=0;j<(wood?100:13);j++){
                c.fillStyle=j%2?'#fff1d71c':'#32193328';
                c.fillRect(x+2+rng()*w*.7,y+3+rng()*(h-7),1+rng()*w*.27,1+rng()*1.5);
            }
            if(wood)for(const i of [10,w-10])for(const j of [11,h-11]){
                c.fillStyle='#422835';c.beginPath();c.arc(x+i,y+j,3.5,0,2*PI);c.fill();
                c.fillStyle='#ecb079';c.fillRect(x+i-2,y+j-3,4,2);
            }
        }
    }
    return c.canvas;
}
function lighting(plan){
    const c=canvas(1024);
    c.fillStyle='#5d5880';c.fillRect(0,0,1024,1024);
    c.scale(12.8,12.8);c.translate(40,50);
    function pool(x,z,w,h,color){
        c.save();c.translate(x,z);c.scale(w,h);
        const gradient=c.createRadialGradient(0,0,0,0,0,1);
        gradient.addColorStop(0,color);gradient.addColorStop(1,color.slice(0,7)+'00');
        c.fillStyle=gradient;c.fillRect(-1,-1,2,2);c.restore();
    }
    for(const {x,z,face} of plan.shops){
        pool(x,z,5.9,4.2,'#160e42df');
        for(const offset of [-1.73,1.73]){
            pool(x+offset,z+face*.96,2.4,3,'#ff914bce');
            pool(x+offset,z+face*.92,1,2.2,'#ffd67c9c');
        }
    }
    for(const {x,z} of plan.lamps)pool(x,z,3.45,3.45,z>7?'#efb6839f':'#ffae55ea');
    for(const {x,z} of plan.arbors){
        pool(x,z,5.15,5.29,'#241538ca');
        for(const dir of [-1,1])pool(x+dir*1.7,z,2,3,'#ff9671c4');
    }
    pool(0,-22.6,5,5,'#85eefdc8');
    for(const {x,z} of plan.trees)pool(x-.67,z-.62,3.7,2.9,'#24153acd');
    for(const [l,t,r,b] of plan.blocks){
        const x=(l+r)/2,z=(t+b)/2;
        pool(x,z,(r-l)*.7,(b-t)*.86,'#1e1231ff');
        pool(x-.33,z-.24,r-l+.5,b-t+.4,'#170d2f80');
    }
    return c.canvas;
}
function lantern(b,x,z){
    b.push().at(x,0,z);
    b.fuse(k=>{
        k.col(iron).lathe(0,0,0,[[.21,0],[.21,.12],[.14,.19],[.12,.49],[.067,.64],[.054,2.32],[.23,2.46]],8);
        for(const [y,r] of [[.14,.19],[.5,.13],[.63,.1],[2.24,.102],[2.44,.23],[3,.32]])
            k.col(gold).cyl(0,y,0,r,.04,r,8);
        k.col(light).cyl(0,2.48,0,.184,.52,.257,6);
        for(let i=0;i<6;i++)
            k.push().ry(i*PI/3).col(iron).tube([[.184,2.46,0],[.267,3,0]],.02,4).pop();
        k.col(iron).lathe(0,3.03,0,[[.33,0],[.22,.08],[.055,.23],[.02,.34]],6);
        k.col(gold).ball(0,3.33,0,.061,.079,.061,6);
    });
    b.pop();
}

// A brass control housing at the end of the west lane. The three concentric
// lenses and the fixed north star match the close-up in the puzzle.
function keeper(add,plan){
    const {x,z}=plan.consoleAt,brass='#db9741',navy='#163144',edge='#ffe194';
    const station=b=>b.push().at(x,0,z).ry(PI/2);
    add(b=>{
        station(b);
        b.col(iron).lathe(0,0,0,[[.45,0],[.45,.12],[.33,.2],[.24,.34],[.24,.83],[.41,.95],[.41,1.14]],12);
        for(const [r,y] of [[.46,.085],[.285,.27],[.25,.7],[.417,.977]])
            b.col(brass).cyl(0,y,0,r,.055,r,12);
        for(const side of [-1,1]){
            b.col(brass).tube([[side*.31,.96,0],[side*.6,1.13,0],[side*.6,1.55,0]],.053,6);
            b.col(gold).ball(side*.6,1.53,0,.081,.081,.09,6);
        }
        b.at(0,1.53,0).rx(-.2);
        b.push().rx(PI/2);
        b.col(navy).cyl(0,-.29,0,.46,.45,.556,32);
        b.col(brass).cyl(0,.155,0,.56,.058,.57,32);
        b.col('#10283e').cyl(0,.212,0,.526,.024,.52,32);
        b.pop();
        for(const [r,d] of [[.155,.025],[.265,.014],[.39,.018],[.518,.03]])
            b.col(brass).ring(0,0,.24,r,d,0,PI*2,32,5);
        b.col([.39,1.47,2.05]).ball(0,0,.24,.134,.134,.066,12);
        for(let j=0;j<36;j++){
            b.push().rz(j*PI/18);
            b.col(j%3?brass:edge).box(0,.45,.247,.013,j%3?.028:.054,.016);
            b.pop();
        }
        b.at(0,.585,.19).col(brass).ball(0,0,0,.101,.102,.061,8);
        b.col(light).slab([[0,.14],[.03,.03],[.104,0],[.03,-.03],[0,-.14],[-.03,-.03],[-.104,0],[-.03,.03]],.136);
        b.pop();
    },{pick:48});
    const lock=add(b=>{
        station(b).at(0,1.53,0).rx(-.2);
        b.col(edge).ring(0,.065,.335,.098,.024,0,PI,14,6);
        b.col(gold).box(0,-.14,.34,.276,.211,.08);
        b.col(iron).ball(0,-.015,.383,.038,.038,.008,7);
        b.col(iron).box(0,-.091,.382,.032,.083,.008);
        b.pop();
    },{pick:48});
    const lit=add(b=>{
        station(b).at(0,1.53,0).rx(-.2);
        b.col(light).ball(0,0,.245,.134,.134,.068,12);
        b.col(light).box(0,.05,.265,.018,.508,.019);
        for(const r of [.155,.265,.39]){
            b.push().at(0,r,.279);
            b.col(light).slab([[0,.067],[.018,.01],[.047,0],[.018,-.01],[0,-.067],[-.018,-.01],[-.047,0],[-.018,.01]],.012);
            b.pop();
        }
        b.pop();
    },{pick:48});
    const beam=add(b=>{
        b.col('#fff1b9').grid((u,v)=>[u*90,(v-.5)*(1.8+u*14),0],1,1);
        b.col('#ffdda3').grid((u,v)=>[u*56,(v-.5)*(.6+u*4),0],1,1);
    },{alpha:.42,keep:.8});
    const pivot=M.t(-plan.width-8,27.16,-8);
    return t=>{
        lock.hide=plan.signal===2||plan.keyUsed;
        beam.hide=lit.hide=plan.signal!==2;
        if(plan.signal===2)beam.m=M.mul(pivot,M.ry(.94+t*.34));
    };
}
function quay(b,plan){
    const w=plan.width;
    b.col('#52435a').box(0,-2.3,(7+plan.back)/2,2*w,2.29,7-plan.back);
    b.col('#773d37').box(0,-.37,13.5,4.36,.36,13);
    for(const dir of [-1,1]){
        for(let i=0;i<11;i++){
            const x=2.25+i*(w-2.25)/10;
            b.col('#a47a71').box(dir*x,0,6.92,.34,.62,.34);
            b.col('#e6ad83').box(dir*x,.6,6.92,.4,.1,.4);
            if(i<10&&!(dir===1&&x<13.7&&x+(w-2.25)/10>12.1)){
                const span=(w-2.25)/10;
                for(const y of [.16,.51])b.col(iron).box(dir*(x+span/2),y,6.92,span,.065,.09);
            }
        }
        b.col('#924334').box(2.14*dir,0,13.5,.12,.084,13);
        b.col('#df9b58').box(2.14*dir,.084,13.5,.094,.018,13);
        for(let i=0;i<=5;i++){
            const x=2.01*dir,z=7.15+i*2.33;
            b.col('#6d3d36').cyl(x,-2,z,.185,2.65,.17,10);
            for(const y of [.19,.46,.53,.63])b.col(y>.55?gold:'#d7a274').cyl(x,y,z,.188,.056,.187,10);
            if(i<5&&(dir===1||i!==3)){
                b.col('#e7ba85').tube(Array.from({length:9},(_,j)=>[x,.53-.24*sin(PI*j/8),z+2.33*j/8]),.039,6);
            }
        }
        for(const x of [2.56,2.69])b.col('#ecd09d').box(x*dir,.005,-7,.05,.009,28);
        b.col('#9d756b').box(dir*(w-.2),0,(plan.back+7)/2,.4,.54,7-plan.back);
        b.col('#ffc38e').box(dir*(w-.2),.54,(plan.back+7)/2,.47,.06,7-plan.back);
    }
    b.col('#8a6260').box(0,0,plan.back+.2,w*2,.57,.4);
    b.col('#ffe6b0').box(0,.57,plan.back+.2,w*2,.08,.4);
    for(let i=0;i<6;i++)b.col(i%2?'#b66a3e':'#c68050').box(-2.1-.245*i,0,15.23,.237,.09+i*.043,1.66);
    for(const z of [14.47,16])b.col(gold).tube([[-2,.105,z],[-3.5,.35,z]],.025,6);
    for(const [x,z] of [[-2,11],[-2,18.6]])b.col('#d19559').tube([[x,.53,z],[-2.45,.39,z-.55],[-3.4,.91,z-1.6]],.035,6);
}


function festive(add,rng){
    const flags=[],smoke=[],flies=[];
    const strings=[[-4,4,5.6,-.65],[-4,4,6,-5.1],[-4,4,5.7,-12.75],[-4,4,6,-17],
        ...[-1,1].flatMap(d=>[6,11.5,15.5].map(x=>[x*d,x*d,5.45,-6.35,-11.65]))];
    add(b=>{
        for(const [a,end,h,z,far=z] of strings){
            const point=u=>[a+(end-a)*u,h-1.02*sin(u*PI),z+(far-z)*u];
            b.col(iron).tube(Array.from({length:21},(_,i)=>point(i/20)),.018,5);
            for(let i=1;i<16;i++){
                const [x,y,q]=point(i/16);
                b.col(gold).cyl(x,y-.085,q,.028,.085,.02,5);
                b.col(i%3?light:[2.46,1.16,.47]).ball(x,y-.135,q,.064,.088,.064,6);
            }
        }
    });
    // A line of washing above the lane, suspended from both facades.
    for(const [j,z] of [-3.12,-14.9].entries()){
        add(b=>b.col('#c59569').tube(Array.from({length:17},(_,i)=>[i*.5-4,6-.7*sin(i*PI/16),z]),.021,6));
        for(let i=0;i<7;i++){
            const x=i-3,y=6-.7*cos(x*PI/8);
            const flag=add(b=>{
                const c=['#ffeecc','#b93a4b','#31afb4','#f7bd63'][(i+j)%4];
                const h=.6+rng()*.42;
                b.col(c).box(0,-h,0,.64,h,.034);
                if(i%2){
                    for(const d of [-1,1])b.push().at(.32*d,-.14,0).rz(-d*.5).box(.057*d,-.14,0,.165,.27,.035).pop();
                }else b.col('#ffdfaa').box(0,-h+.067,0,.644,.055,.04);
                for(const d of [-1,1])b.col('#cd8650').box(d*.25,-.075,0,.034,.17,.065);
            });
            flags.push(t=>{flag.m=M.mul(M.t(x,y,z),M.mul(M.rz(.27*sin(x*PI/8)),M.rx(.1+.26*sin(t*1.34+x))));});
        }
    }
    for(let j=0;j<5;j++){
        flies.push(add(b=>{
            for(let i=0;i<34;i++){
                const x=(rng()-.5)*40,z=8-rng()*35,r=.012+rng()*.023;
                b.col(i%3?light:[1.69,2.54,1.73]).ball(x,.48+rng()*3.45,z,r,r,r,4);
            }
        }));
    }
    for(let i=0;i<12;i++)smoke.push(add(b=>{
        b.col('#edc5a2').quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]);
    },{alpha:-.32}));
    return t=>{
        for(const move of flags)move(t);
        flies.forEach((q,i)=>q.m=M.t(.45*sin(t*.74+i),.34*cos(t*1.32+i),.42*cos(t*.6-i)));
        smoke.forEach((q,i)=>{
            const s=(t*.1+i/12)%1,k=.12+sin(s*PI)**.7*(.52+s*.67);
            q.m=M.mul(M.t(-5.05+2.87*s*s+.19*sin(t+6*s),8.37+4.2*s,-1.75+.19*sin(t+i)),M.s(k,k,k));
        });
    };
}

function shopAtlas(shops){
    const ctx=canvas(2048,5*112);
    const icons=[];
    for(const {app,i} of shops){
        const x=(i%4)*512,y=Math.floor(i/4)*112;
        ctx.fillStyle=['#432032','#163942','#243052'][i%3];
        ctx.fillRect(x,y,512,112);
        ctx.strokeStyle='#dfab60';ctx.lineWidth=2;
        ctx.beginPath();ctx.roundRect(x+7,y+7,498,98,12);ctx.stroke();
        ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillStyle='#ffebae';
        ctx.font='bold 51px Pretendard, sans-serif';
        ctx.fillText(app?.name||'항구 상점',x+286,y+58,346);
        ctx.font='34px serif';ctx.fillText('✦',x+478,y+57);
        ctx.fillText('✦',x+60,y+57);
        if(app?.icon){
            const img=new Image();img.src=app.icon;
            icons.push(img.decode().then(()=>{
                ctx.save();ctx.beginPath();ctx.roundRect(x+23,y+20,72,72,16);
                ctx.clip();ctx.drawImage(img,x+23,y+20,72,72);ctx.restore();
            }).catch(()=>{}));
        }
    }
    return {canvas:ctx.canvas,ready:Promise.all(icons)};
}

// The first landing yields between blocks. On WebGL recovery the whole
// scene must be ready before the next input can hit-test the street.
export async function buildTown(R,W,plan){
    const build=blocks(R,W,plan);
    for(;;){
        const next=build.next();
        if(next.done)return next.value;
        await frame();
        if(R.retired)throw Error('Renderer changed during landing');
    }
}
export function rebuildTown(R,W,plan){
    const build=blocks(R,W,plan);
    let next;
    do{next=build.next();}while(!next.done);
    return next.value;
}
function* blocks(R,W,plan){
    let seed=723;
    const rng=()=>(seed=seed*16807%2147483647)/2147483647;
    const scene=createScene(R);
    const {pieces,add,texture,dispose}=scene;
    const doors=[];
    try{
        const street=texture(lighting(plan));
        const plane=(w,near,far,tile,tex)=>add(b=>b.quad([-w,0,near],[w,0,near],[w,0,far],[-w,0,far],[0,0,2*w/tile,(near-far)/tile]),{tex});
        plane(plan.width,7,plan.back,8,texture(floor(false,rng)));
        plane(2.2,20,7,4.4,texture(floor(true,rng)));
        add(b=>quay(b,plan));
        add(b=>mosaic(b,0,-22.6,3.45));
        add(b=>mosaic(b,0,3.3,1.96));
        for(const {x,z} of plan.arbors)add(b=>arbor(b.at(x,0,z),rng));
        const atlas=shopAtlas(plan.shops),sign=texture(atlas.canvas);
        atlas.ready.then(()=>{if(scene.active)sign.up();});
        yield;
        for(const {x,z,face,i} of plan.shops){
            const place=b=>b.at(x,0,z).ry(face<0?PI:0);
            add(b=>shop(place(b),i),{pick:i+1});
            doors.push(doorway(add,plan.shops[i].door.x,z,face,i,61+i));
            const u=i%4/4,v=Math.floor(i/4)/5;
            add(b=>place(b).quad([-1.6,3.17,.18],[1.6,3.17,.18],[1.6,3.85,.18],[-1.6,3.85,.18],
                [u+.001,v+.002,u+.249,v+.198]),{pick:i+1,tex:sign,glow:.77});
            if(i%6===5)yield;
        }
        for(const {x,z} of plan.lamps)add(b=>lantern(b,x,z));
        // Crossed soft billows along the quay keep each lantern luminous
        // even when the player looks back at the pier from the garden.
        add(b=>{
            for(const {x,z} of plan.lamps){
                for(const a of [0,PI*.5]){
                    b.push().at(x,2.73,z).ry(a).col('#ff923d')
                        .quad([-1,-1,0],[1,-1,0],[1,1,0],[-1,1,0]).pop();
                }
            }
        },{alpha:-.34});
        const marker=add(b=>{
            b.rx(-PI/2).col(light).ring(0,0,0,.28,.013,0,PI*2,32,4);
            b.slab([[0,.21],[.045,.043],[.21,0],[.045,-.043],[0,-.21],[-.045,-.043],[-.21,0],[-.045,.043]],.008);
        });
        const updates=[festive(add,rng),garden(add,plan),keeper(add,plan)];
        for(const {x,z,face,i} of plan.shops){
            const sign=add(b=>hangingSign(b,i),{pick:i+1});
            const hinge=M.t(x+face*(i%2?2.67:-2.67),3.8,z+.698*face);
            updates.push(t=>{sign.m=M.mul(hinge,M.rz(.132*sin(1.67*t+x)+.042*cos(3.7*t+z)));});
        }
        yield;
        updates.push(skyline(add,plan.tier));
        yield;
        updates.push(life(add,plan.tier));
        // Only build the farewell gift after all three mysteries are solved.
        let gift;
        updates.push(t=>{if(plan.cocoa)(gift??=cocoaTray(add))(t,plan.wake);});
        // Borrow the actual voyage meshes (including its current sail and
        // deck artwork). Copy their poses, never their underlying GL buffers.
        const ship=[];
        const inverse=M.inv(W.me.m);
        for(const part of W.vessel){
            const q={...part,hide:false,pick:43};
            ship.push([q,M.mul(inverse,part.m)]);
            pieces.push(q);
        }
        const mooring=M.mul(M.ry(PI),M.s(.65,.65,.65));
        const lights=plan.lamps.map(({x,z})=>({p:[x,4.2,z],r:5.45,c:z>7?[.91,.58,.29]:[1.55,.82,.31]}));
        lights.push({p:[0,3.35,-22.6],r:5.4,c:[.37,1.16,1.82]});
        lights.push({p:[plan.consoleAt.x+1.33,3.65,plan.consoleAt.z],r:3.21,c:[1.34,.82,.3]});
        for(const {x,z,face} of plan.shops)lights.push({p:[x,3.7,z+face*1.05],r:4,c:[1.09,.58,.27]});
        function animate(t,eye,target){
            const r=1+.13*sin(4*t);
            marker.m=target?M.mul(M.t(target.x,.032,target.z),M.s(r,r,r)):M.t(0,-25,0);
            for(const update of updates)update(t,eye);
            const m=M.mul(M.t(-5.23,.045+.065*sin(t*.99),17.8),M.mul(M.rz(.012*sin(t*.73)),mooring));
            for(const [q,base] of ship)q.m=M.mul(m,base);
            for(const l of lights)l.d=(l.p[0]-eye[0])**2+(l.p[2]-eye[2])**2;
            lights.sort((a,b)=>a.d-b.d);
        }
        return {pieces,lights,street,doors,dispose,animate};
    }catch(error){dispose();throw error;}
}

// Thin inlaid stone and brass rather than a raised object underfoot.
function mosaic(b,x,z,r){
    b.push().at(x,.007,z).sc(r,1,r).fuse(k=>{
        const point=(a,d)=>[d*sin(a),0,d*cos(a)];
        for(let i=0;i<96;i++){
            const a=PI*i/48,h=PI/48;
            for(const [d,w] of [[.99,.012],[.93,.03],[.77,.012]]){
                k.col(d===.93&&i%2?'#554561':'#f4bd7a')
                    .quad(point(a,d),point(a+h,d),point(a+h,d+w),point(a,d+w));
            }
            if(i%3===0){
                k.col(i%12?'#ffe2a6':'#91485a')
                    .quad(point(a-h*.59,.86),point(a,.82),point(a+h*.59,.86),point(a,.9));
            }
        }
        for(let i=0;i<8;i++){
            const a=PI*i/4,d=i%2?.51:.747, normals=[[0,1,0],[0,1,0],[0,1,0]];
            for(const side of [-1,1])k.col(side===1?'#f2b875':'#764261')
                .tri([[0,0,0],point(a,d),point(a+side*PI/8,.2)],normals);
        }
    }).pop();
}
function arbor(b,rng){
    for(const side of [-1,1]){
        const x=2*side;
        for(const dz of [-2.46,2.46]){
            b.col('#c38a71').lathe(x,0,dz,[[.24,0],[.24,.18],[.16,.27],[.11,.51],[.106,2.85],[.225,3.07]],8);
            for(const y of [.28,2.79])b.col(gold).cyl(x,y,dz,.16,.09,.159,8);
            b.col('#5d3647')
                .tube([[x,2.48,dz],[x-side*.22,2.83,dz],[x-side*.69,3.11,dz]],.075,5);
        }
        b.col('#6d3649').box(x,3.07,0,.21,.29,5.8);
        b.col(iron).cyl(x,2.65,0,.018,.45,.018,5);
        b.col([2.61,1.32,.47]).ball(x,2.47,0,.214,.3,.214,9);
        for(const y of [2.18,2.68])b.col(gold).cyl(x,y,0,.156,.074,.156,8);
        b.col('#ab3454').cyl(x,1.97,0,.049,.25,.012,6);
    }
    for(let i=-4;i<=4;i++){
        const z=i*.616;
        b.col('#744150').box(0,3.18,z,4.71,.18,.14);
        for(const d of [-1,1]){
            b.fuse(k=>{
                const x=d*(1.52+rng()*.45);
                k.col(i%2?'#396056':'#5a8053').ball(x,3.45,z,.76,.236,.54,5);
                for(let j=0;j<4;j++){
                    const X=x+(rng()-.5)*1.4,Z=z+(rng()-.5)*.6;
                    const h=.26+rng()*.46;
                    for(let n=0;n<4;n++){
                        const r=.143-.026*n;
                        k.col(['#97509c','#d781b0','#ae85ef','#ffd4e7'][(j+n)%4])
                            .ball(X+.057*sin(n*2),3.34-n*h*.32,Z+.054*cos(n),r,h*.235,r,4);
                    }
                }
            });
        }
    }
}
