/** The storm petrel. The main yard carries its sail aft of a raked mast,
 * so the bird reads as a single silhouette from the stern. */
import { growth } from './progress.js?v=port10';
import { M, V, hex } from './geom.js';

const PI = Math.PI, sin = Math.sin, cos = Math.cos;
const lacquer = '#17152c', garnet = '#aa1835', brass = '#efb95f';
const gilt = [1.35,.89,.34], light = [2.2,1.49,.55];
const chord = (a, b, drop, steps = 14) => Array.from({length:steps + 1}, (_,i) => {
    const t=i/steps, p=V.mix(a,b,t);
    p[1]-=drop*4*t*(1-t);
    return p;
});

function star(ctx, x, y, r, colour) {
    ctx.fillStyle=colour;
    ctx.beginPath();
    for(let i=0;i<8;i++){
        const a=i*PI/4, l=i%2?r*.22:r;
        ctx.lineTo(x+cos(a)*l,y+sin(a)*l);
    }
    ctx.closePath();ctx.fill();
}

function silk(ctx,w,h,art,years=0){
    const dye=ctx.createLinearGradient(0,0,0,h);
    dye.addColorStop(0,'#141532');dye.addColorStop(.36,'#101127');dye.addColorStop(1,'#321330');
    ctx.fillStyle=dye;ctx.fillRect(0,0,w,h);
    if(art){
        ctx.save();
        ctx.globalCompositeOperation='lighter';
        ctx.drawImage(art,w*.092,h*.056,w*.816,h*.89);
        ctx.restore();
    }else{
        star(ctx,w*.5,h*.48,185,'#ffdc87');
    }
    // Brass piping, woven selvages and reef seams. Keep the wing tips clear.
    for(const side of [0,1]){
        ctx.save();
        if(side){ctx.translate(w,0);ctx.scale(-1,1);}
        ctx.fillStyle='#9d1532';ctx.fillRect(0,0,w*.052,h);
        ctx.fillStyle='#f2b056';ctx.fillRect(6,0,9,h);ctx.fillRect(w*.05,0,5,h);
        for(let i=0;i<9;i++)star(ctx,w*.031,h*(i+.5)/9,14,'#ffd783');
        for(const y of [0,h]){
            ctx.save();ctx.translate(w*.06,y);ctx.scale(1,y?-1:1);
            ctx.fillStyle='#e9a958';ctx.beginPath();ctx.moveTo(0,0);ctx.lineTo(220,0);
            ctx.quadraticCurveTo(14,12,0,182);ctx.fill();
            ctx.restore();
        }
        ctx.restore();
    }
    for(let i=1;i<12;i++){
        ctx.fillStyle='#04041f38';ctx.fillRect(i*w/12,0,3,h);
        ctx.fillStyle='#fff7dd30';ctx.fillRect(i*w/12+3,0,2,h);
    }
    // A stitched compass rose at the hem for every completed KST year.
    for(let i=0;i<Math.min(12,years);i++){
        const x=w*.5+(i-(Math.min(years,12)-1)/2)*70,y=h-62;
        ctx.save();ctx.translate(x,y);
        ctx.strokeStyle='#f6b955';ctx.lineWidth=4;ctx.setLineDash([7,4]);
        ctx.beginPath();ctx.arc(0,0,30,0,Math.PI*2);ctx.stroke();
        star(ctx,0,0,25,'#ffe19c');ctx.restore();
    }
    ctx.fillStyle='#ffc46c';ctx.fillRect(0,6,w,7);ctx.fillRect(0,h-17,w,8);
}

function lantern(b,x,y,z,s){
    b.push().at(x,y,z).sc(s);
    b.col(lacquer).cyl(0,-.44,0,.14,.13,.28,6).cyl(0,.34,0,.32,.25,.05,6);
    b.col(gilt).cyl(0,.28,0,.28,.08,.35,6).cyl(0,-.34,0,.28,.08,.28,6);
    b.col(light).cyl(0,-.26,0,.24,.54,.24,6);
    for(let j=0;j<6;j++)b.col('#823929').cyl(.24*cos(j*PI/3),-.26,.24*sin(j*PI/3),.021,.54,.021,4);
    b.pop();
}

function transom(b,hull){
    // Stern gallery, lit from within. The crest fans out from the nameplate.
    for(const side of [-1,1]){
        const gunwale = Array.from({length:35},(_,i)=>hull.at(i/34,.877,side));
        b.col(gilt).tube(gunwale,.055,5);
        for (let i=1;i<14;i++) {
            const [x,y,z]=hull.at(i/15,.81,side);
            b.col(brass).ball(x,y,z,.065,.07,.07,6);
        }
        b.push().at(0,0,.99);
        b.col(lacquer).box(side*2.24,2.45,13.72,1.02,.9,.32);
        b.col(gilt).box(side*2.24,3.32,13.72,1.18,.08,.42);
        for(let j=0;j<3;j++){
            const pts=[[1.67,2.53,13.94],[2.12,2.57,13.97],[2.81,2.78,13.84],[3.34,3.42,13.21],[3.57,4.15,12.53]];
            b.col(j===1?garnet:gilt).tube(pts.map(([x,y,z],i)=>[side*(x+j*i*.046),y-j*.21,z+j*.14]),t=>.11*(1-t)+.018,6);
        }
        const x=side*2.53;
        b.col(lacquer).cyl(x,3.28,13.41,.085,1.41,.05,8);
        b.col(gilt).cyl(x,3.48,13.41,.16,.21,.1,8);
        lantern(b,x,4.53,13.41,1.06);
        b.pop();
    }
    b.push().at(0,0,.76);
    b.col(lacquer).box(0,.79,13.47,5.18,1.55,.34);
    for(let j=-3;j<=3;j++){
        const x=j*.69;
        b.col(brass).box(x,1.12,13.67,.63,.93,.09);
        b.col(light).box(x,1.19,13.73,.52,.77,.08);
        b.col('#512534').box(x,1.18,13.78,.055,.81,.04).box(x,1.57,13.78,.56,.052,.04);
    }
    for(const y of [.94,2.15])b.col(gilt).box(0,y,13.68,5.55,.095,.3);
    b.pop();
}

// The two ends are free to whip independently. The vertex shader pins u=0.
function pennant(b,span,y,depth,width,slant){
    b.grid((u,v)=>[span*u,y+slant*u+.41*sin(6*u)-v*width*(1-.82*u),depth+2.2*u+.4*sin(u*8)],
        36,6,{col:(u,v)=>hex(v<.17?'#ffbb52':v>.8?'#94112c':'#f42239')});
}

export function rigPetrel({me,add,canvas,image,hull}){
    const ship={on:me,pick:'me'};
    const sail=canvas(1280,1136,silk);
    const ready=image('assets/images/sea/storm-petrel.webp').then(art=>{
        if(art)sail.redraw((g,w,h)=>silk(g,w,h,art));
        growth.then(({years})=>{
            if(years)sail.redraw((g,w,h)=>silk(g,w,h,art,years));
        });
    });
    const brace=.14, yardY=20.35, yardZ=-1.14;
    function mainsail(u,v){
        const width=11.5+v*1.86, arch=sin(PI*u);
        const seam=sin(PI*v)*(.059*cos(u*PI*24)+.13*cos(u*PI*8+v*3));
        return [(u-.5)*width, -10.96*v+.82*arch*v*v, -2.22*sin(PI*v)*(.36+.64*arch)+seam];
    }
    const yard=M.mul(M.t(0,yardY,yardZ),M.ry(brace));
    const anchor=(u,v)=>M.pt(yard,mainsail(u,v)).slice(0,3);
    add({...ship,tex:sail,cloth:2,m:yard,keep:.6},b=>b.col('#ffffff').grid(mainsail,60,26,{flip:-1}));
    add(ship,b=>{
        transom(b,hull);
        // The upper mast sits on a forward knee so the billowing cloth clears it.
        b.col(lacquer).cyl(0,2.2,-1.6,.25,6.38,.23,12)
            .tube([[0,8.36,-1.6],[0,9.15,-3.9],[0,20.45,-3.9],[0,20.67,-1.14],[0,23,-1.14]],t=>.23-.11*t,10);
        b.col(brass).cyl(0,8.09,-1.6,.29,.22,.29,10);
        for(const y of [20.76,22.44]) b.cyl(0,y,yardZ,.18,.19,.18,8);
        for(let i=0;i<4;i++){
            b.col(light).push().at(0,23.2,yardZ).rz(i*PI/2)
                .cyl(0,0,0,.21,i%2?.51:.78,.008,4).pop();
        }
        b.push().at(0,yardY,yardZ).ry(brace);
        b.col(lacquer).tube([[-6.53,.08,0],[6.53,.08,0]],.135,10);
        for(const s of [-1,1]){
            b.col(gilt).tube([[s*5.84,.08,0],[s*6.58,.08,0]],.15,8);
            b.col(garnet).tube([[s*6,.08,0],[s*6.28,.08,0]],.164,8);
            b.col(gilt).ball(s*6.58,.08,0,.18,.18,.18,10);
        }
        b.pop();
        for(const s of [-1,1]){
            const tip=anchor((s+1)/2,0), clew=anchor((s+1)/2,1);
            const lead=[s*3.38,3.24,2.95], aft=[s*2.53,3.5,14.37];
            b.col(lacquer).tube(chord([0,22.45,yardZ],tip,.28),.045,5)
                .tube(chord(tip,lead,.35),.045,5).tube(chord(clew,aft,.93),.043,5)
                .tube(chord(clew,lead,.52),.039,5);
            const line=chord(clew,aft,.93);
            for(const i of [2,6,10]){
                const [x,y,z]=line[i];
                b.col(brass).tube([[x,y,z],[x,y-.29,z]],.023,4);
                lantern(b,x,y-.66,z,.68);
            }
        }
    });
    add({...ship,cloth:3},b=>{
        pennant(b,9.4,22.46,yardZ,1.29,.62);
        pennant(b,7.3,21.8,yardZ,.88,-.58);
    });
    return ready;
}

// A single baked deck material. Draw in ship coordinates, with the stern at
// the bottom of the atlas, so shadows, fasteners and inlays do not slide.
export function planks(g,w,h){
    let seed=836;
    const random=()=> (seed=seed*16807%2147483647)/2147483647;
    g.setTransform(w/8,0,0,h/32,w/2,h*.55);
    g.fillStyle='#301727';g.fillRect(-4,-18,8,34);
    for(let col=-8;col<8;col++){
        const x=col*.5;
        for(let z=-18+random()*4.2-4.2;z<15;z+=4.2){
            g.fillStyle=['#965538','#8c4830','#83462f','#9e583d'][Math.floor(random()*4)];
            g.fillRect(x+.006,z+.008,.488,4.184);
            g.fillStyle='#d79055';g.fillRect(x+.007,z,.011,4.18);
            for(let i=0;i<19;i++){
                const a=x+.04+random()*.42,b=z+.2+random()*3.6;
                g.strokeStyle=i%2?'#ebad703d':'#36102440';g.lineWidth=.009;
                g.beginPath();g.moveTo(a,b);g.quadraticCurveTo(a+.05*(random()-.5),b+.13,a,Math.min(z+4.19,b+.1+random()*1.8));g.stroke();
            }
            for(const dx of [.072,.428]){
                g.fillStyle='#482733';g.beginPath();g.arc(x+dx,z+.066,.018,0,2*PI);g.fill();
            }
        }
    }
    g.save();
    g.translate(0,9.24);
    g.strokeStyle='#df914c';g.fillStyle='#441d30';
    for(const r of [1.82,1.97]){
        g.lineWidth=.032;g.beginPath();g.arc(0,0,r,0,2*PI);g.stroke();
    }
    for(let i=0;i<16;i++){
        g.rotate(PI/8);
        g.lineWidth=.023;g.beginPath();g.moveTo(-.2,.23);g.lineTo(0,i%2?1.74:1.12);
        g.lineTo(.2,.23);g.closePath();g.fill();g.stroke();
    }
    star(g,0,0,.62,'#ffd078');g.restore();
    const edge=g.createLinearGradient(-3.7,0,3.7,0);
    for(const [at,a] of [[0,.91],[.24,.22],[.5,.04],[.76,.22],[1,.91]])edge.addColorStop(at,'rgba(21,10,35,'+a+')');
    g.fillStyle=edge;g.fillRect(-4,-18,8,34);
    const shade=g.createRadialGradient(0,0,0,0,0,1);
    shade.addColorStop(0,'#170921ef');shade.addColorStop(.48,'#1a082391');shade.addColorStop(1,'#1a082300');
    const contact=(x,z,rx,rz)=>{
        g.save();g.translate(x,z);g.scale(rx,rz);g.fillStyle=shade;g.fillRect(-1,-1,2,2);g.restore();
    };
    contact(0,-1.4,1,2.4);contact(0,5,.83,1.22);contact(-1.62,3.7,.83,.81);
    const tall=innerWidth<innerHeight*.85;
    contact(tall?.8:1.3,tall?2.7:3.55,1.57,1.14);
    contact(tall?-1.5:-1.96,0,1.58,1.06);
}
