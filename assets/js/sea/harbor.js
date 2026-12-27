// Along the southern coast, +x is the left side of the arrival view.
// Static buildings are batched by district. Only the mill and wheel turn.
import { M } from './geom.js';
import { stages as ports } from './stages.js?v=10';
export { ports };
import { archipelago } from './archipelago.js?v=1';
import { crown } from './crown.js?v=1';
import { gates } from './gates.js?v=1';
import { skyport, airship } from './skyport.js?v=1';
import { citadel } from './citadel.js?v=1';
import { shipyards } from './shipyards.js?v=1';

const {PI, cos, sin, abs, floor, min, max} = Math;
const tau=PI*2;
const roof=['#ae3836','#254470','#286467','#d46343','#3c4269','#6b3547'];
const plaster=['#e6a87c','#efcc92','#ffe3b8','#af7371','#f4c0a3','#ce8172','#92b3b9'];
const tile='#224563', ink='#362940', cream='#ffdeaa', brass='#d79a55', pine='#1b5651';
const fire=[2.15,1.27,.32], glow=[2.1,1.66,.79], teal='#1a777c';
function light(b,x,y,z,r=.5) {
    b.col(brass).cyl(x,y,z,r*1.35,r*.6,r*1.35,6);
    b.col(glow).cyl(x,y+r*.6,z,r,r*2,r,6);
    b.col(ink).cyl(x,y+r*2.6,z,r*1.55,r,0,6);
}
function cypress(b,x,y,z,h) {
    b.col('#583333').cyl(x,y,z,.38,h*.32,.25,5);
    b.col(pine).cyl(x,y+h*.18,z,h*.076,h*.36,h*.134,6);
    b.col('#337665').cyl(x,y+h*.54,z,h*.134,h*.46,.18,6);
}
function pier(b,x,z,length,w){
    b.col('#673d39').box(x,1,z,w,.76,length);
    for(let i=0;i<length;i+=1.65)
        b.col(i%3<1?'#ca8450':'#af7153').box(x,1.73,z-length/2+i,w+.35,.18,1.58);
    for(const side of [-1,1]){
        for(let j=0;j<length;j+=8)
            b.col('#5d3433').cyl(x+side*w*.49,-3,z-length/2+j,.54,6.25,.49,6);
        light(b,x+side*w*.49,3.25,z-length/2,.54);
    }
}
function garland(b,x,y,z,w,drop,n){
    const pts=Array.from({length:n+1},(_,i)=>[x+w*(i/n-.5),y-drop*sin(PI*i/n),z]);
    b.col(ink).tube(pts,.085,3);
    pts.forEach(([a,h,c],i)=>b.col(i%2?fire:glow).ball(a,h-.53,c,.39,.6,.39,5));
}
function stall(b,x,y,z,w) {
    b.col('#743834').box(x,y,z,w,1.5,3.5);
    b.col(brass).box(x,y+1.45,z,w+.3,.25,3.8);
    for(const s of [-1,1])b.col('#673532').box(x+s*w*.44,y,z,.24,4.25,.24);
    for(let i=0;i<7;i++)b.col(i%2?cream:'#bd3c3a').roof(x+(i-3)*w*.16,y+3.6,z,w*.16,.95,5);
    for(let i=0;i<6;i++)b.col(i%3?brass:'#e54b37').ball(x+(i-2.5)*w*.14,y+1.86,z-1,.36,.38,.37,5);
}

// Flat inset panes instead of a dozen boxes on each facade.
function pane(b,x,y,z,w,h,c){
    const a=x+w/2,d=x-w/2;
    b.col(c).quad([a,y,z],[d,y,z],[d,y+h,z],[a,y+h,z]);
}
function house(b,rand,x,y,z,w,h,d,detail=false) {
    const cap=roof[floor(rand()*roof.length)], key=floor(rand()*plaster.length);
    b.push().at(x,y,z);
    b.col(plaster[key]).box(0,0,0,w,h,d);
    b.col(cap).roof(0,h,0,w+1.25,min(6,w*(.23+rand()*.2)),d+1.2);
    const count=max(2,floor(w/3.6)),floors=max(1,floor(h/4.2)),face=-d/2;
    if(rand()<.56)b.col('#984e40').box(w*.27,h,0,1.3,w*.31+1,1.6);
    if(detail) {
        b.col(ink).box(0,h-.5,0,w+1,.54,d+.72);
        b.col(cream).box(0,.1,0,w+.4,.74,d+.5);
        if(floors>1)b.col(cap).box(0,h/floors,face-.5,w+.6,.42,1.9);
    }
    b.fuse(()=>{
        for(let i=0;i<count;i++)for(let k=0;k<floors;k++){
            const cx=(i+.5)*w/count-w/2,cy=(k+.32)*h/floors;
            const c=rand()>.25?(rand()<.6?fire:glow):'#414161';
            if(detail)pane(b,cx,cy-.21,face-.09,2,2.48,ink);
            pane(b,cx,cy,face-.18,1.46,1.96,c);
        }
    });
    if(detail){
        b.col('#703845').box(0,0,face-.27,1.7,3.7,.43);
        b.col(cream).box(0,3.65,face-.65,2.1,.32,1.55);
    }
    b.pop();
}

function beacon(b,x,z,h){
    b.col('#695366').cyl(x,-5,z,10,8,8,10);
    b.col(cream).cyl(x,3,z,8,.85,8,12);
    b.fuse(()=>{
        for(let i=0;i<5;i++)b.col(i%2?'#c73231':'#fff6da').cyl(x,3.85+h*i/5,z,4.7-i*.42,h/5,4.28-i*.42,14);
    });
    const y=3.85+h;
    b.col(ink).cyl(x,y,z,4.2,1,4.2,12);
    b.col(glow).cyl(x,y+1,z,2.2,3,2.2,12);
    b.col('#b83337').cyl(x,y+4,z,3.8,3.4,.15,12);
    b.col(brass).ball(x,y+7.55,z,.65,.85,.65,6);
    return [x,y+2.5,z];
}

function mill(b,x,y,z){
    b.col(cream).cyl(x,y,z,5.8,13.5,4.3,10);
    b.col('#953f3c').cyl(x,y+13.5,z,5.6,6,.3,10);
    b.col(ink).box(x,y+.15,z-5.3,2.35,5,1.5);
    return [x,y+12,z-6.2];
}
function rotor(b) {
    for(let i=0;i<4;i++){
        b.push().rz(i*PI/2);
        b.col(ink).box(0,0,0,.45,11,.5);
        b.col('#ffdea1').box(-1.28,2.4,0,2.14,8.5,.23);
        for(let j=0;j<5;j++)b.col('#a25e41').box(-1.22,2.5+2*j,-.21,2.5,.19,.15);
        b.pop();
    }
    b.col(brass).ball(0,0,-.4,1.16,1.16,1.16,9);
}

function fishingBay(b,rand,tier,hz,spots) {
    const r=tier?78:48;
    b.push().at(0,0,hz+34).sc(1,1,.84);
    b.col('#77636a').cyl(0,-6,0,r+5,8,r+2,24);
    b.col('#d99c62').cyl(0,2,0,r+2,1,r,24);
    b.col('#879a54').cyl(0,3,0,r,1,r-2,24);
    b.col('#43755d').cyl(1,4,12,r*.78,tier?14:10,r*.42,16);
    b.pop();
    for(let i=0;i<26;i++){
        const a=tau*i/26;
        if(sin(a)<-.76)continue;
        b.col(i%2?'#655369':'#91747c').ball(r*cos(a),1,hz+34+r*.84*sin(a),3+rand()*3.4,2+rand()*3,4,6);
    }
    const n=tier?9:4;
    for(let i=0;i<n;i++){
        const x=(i-(n-1)/2)*12.3;
        const z=hz+34-r*.84*Math.sqrt(1-(x/r)**2);
        house(b,rand,x,4,z+9,10,6+rand()*3.5,8,true);
        if(i%2)cypress(b,x+5.5,4,z+6,10+rand()*6);
    }
    for(let i=0;i<(tier?9:3);i++){
        const x=(i-(tier?4:1))*9;
        cypress(b,x,tier?17:12,hz+44+rand()*7,9+rand()*7);
    }
    if(tier)for(let i=0;i<4;i++)house(b,rand,-25+i*11,18,hz+40,9,6+rand()*4,8,true);
    const quay=hz+32-r*.84;
    const w=(tier?5.3:3.85);
    const perRow=tier?24:20;
    const rows=Math.ceil(spots.length/perRow);
    // A fish market with small shop plaques shares a jetty at village scale.
    spots.forEach((s,i)=>{
        const row=floor(i/perRow);
        const size=min(spots.length-row*perRow,perRow);
        Object.assign(s,{x:(i%perRow-(size-1)/2)*w,y:1.84+row*3.6,z:quay+row*4,h:1.2,board:w*.92});
    });
    b.col('#985b48').box(0,-2,quay+3,min(spots.length,perRow)*w+1,3.84,rows*4+3);
    for(let i=0;i<rows;i++)b.col('#ab6043').box(0,1.84,quay+1+i*4,min(perRow,spots.length-i*perRow)*w,1.4+i*3.6,2);
    pier(b,4,quay-13,30,5);
    if(tier)for(const x of [-43,43])pier(b,x,quay-9,21,5);
    if(tier)garland(b,-26,10.2,quay+1,36,2,11);

    // A drying rack follows the curved bank beyond the last cottage.
    // Keep all fishing gear landward of the market's clickable plaques.
    const rackX=tier?63:32;
    const bank=hz+34-r*.84*Math.sqrt(1-(rackX/r)**2)+5.8;
    b.push().at(rackX,4,bank).ry(tier?-.79:-.56);
    for(const x of [-5,5])b.col('#724233').cyl(x,-1,0,.31,8,.21,6);
    const cord=(s,t)=>[s*5,6.35-1.3*(1-s*s)-t*3.7,.25*sin(s*PI)-.32*t];
    b.col(ink).tube(Array.from({length:11},(_,i)=>cord(i/5-1,0)),.13,4);
    b.fuse(()=>{
        // Two crossing families of threads, clipped to the sides of the net.
        for(const d of [-1,1])for(let i=-7;i<5;i++){
            const lo=max(0,(-5-i)/3),hi=min(1,(5-i)/3);
            b.col('#456066').tube(Array.from({length:4},(_,k)=>{
                const t=lo+(hi-lo)*k/3;
                return cord(d*(i+3*t)/5,t);
            }),.067,3);
        }
    });
    for(let i=-4;i<=4;i+=2){
        const [x,y,z]=cord(i/5,0);
        b.col(i%4?cream:'#e45033').ball(x,y,z,.42,.56,.42,5);
    }
    b.pop();

    // A pair of stacked fish crates and a coopered barrel on the other bank.
    b.push().at(-rackX,4,bank).ry(tier?.79:.56);
    for(const [x,y,z] of [[-2,0,0],[1.05,0,0],[-1.25,2,.15]]){
        b.col('#af6438').box(x,y,z,2.9,2,2.45);
        for(const h of [.08,1.65])b.col('#e5a65d').box(x,y+h,z,3,.27,2.58);
        b.col(ink).box(x,y+1.08,z-1.23,1.12,.29,.1);
    }
    b.col('#b97844').lathe(4,0,0,[[1,0],[1.24,1.55],[1,3],[0,3]],8);
    for(const y of [.48,2.34])b.col(ink).cyl(4,y,0,1.15,.21,1.15,8,false,false);
    b.pop();

    // Stone outcrops and scrub rooted in the slope of the elliptical hill.
    for(let i=0;i<(tier?17:12);i++){
        const angle=PI*(1+(i+.5)/(tier?17:12));
        const t=.18+rand()*.74, radius=r*(.78-.36*t);
        const x=1+radius*cos(angle),z=hz+44.08+radius*.84*sin(angle);
        const y=4+t*(tier?14:10)-.45, size=1.9+rand()*2.5;
        if(i%3===1) {
            b.col(i%2?'#8a7379':'#7b7079').ball(x,y,z,size*1.16,size*.95,size,5);
            b.col('#ae8980').ball(x-1.5,y-.6,z-1.3,size*.81,size*.63,size*.72,5);
        } else {
            b.col(i%2?pine:'#296657').ball(x,y,z,size*1.45,size*1.33,size,6);
            b.col(i%2?'#62975d':'#75a552').ball(x+size*.72,y+.5,z-.77,size,size*.84,size*.93,5);
        }
    }
    return tier?mill(b,24,18,hz+43):null;
}

function oldTown(b,rand,tier,hz,spots) {
    for(let k=0;k<6;k++){
        const width=236-k*26,y=2.4+k*8.4, z=hz+(k?10+17*k:0);
        const bend=x=>Math.pow(abs(x/(width/2)),2.6)*46;
        const bank=u=>bend((u-.5)*width);
        const top=k===5?44.4:y;
        const stone=k%2?'#a16e68':'#b78274';
        // Encircle each shelf with a broad limestone coping.
        b.col(stone).grid((u,v)=>[(u-.5)*width,-5+(top+5)*v,z+bank(u)],32,1);
        b.col(cream).grid((u,v)=>[(u-.5)*width,top-.8+v*.82,z+bank(u)-.14],32,1);
        b.col('#ca976f').grid((u,v)=>[(u-.5)*width,top,z+bank(u)+v*(hz+152-z-bank(u))],32,1);
        for(const s of [-1,1])
            b.col(stone).box(s*(width/2-1),-5,(z+46+hz+152)*.5,2,top+5,hz+152-z-46);
        if(k===5)break;
        for(let x=-width/2+7;x<width/2-5;x+=8.6+rand()*2){
            if(spots.some(s=>s.k===k && abs(s.x-x)<10))continue;
            const front=z+bend(x);
            if(rand()<.2)cypress(b,x,y,front+6,10+rand()*8);
            else house(b,rand,x,y,front+7,7+rand()*2.3,6+rand()*5,8);
        }
    }
    // Level foundations under the palace, including its outlying wings.
    b.col('#985b52').box(0,26,hz+107,93,18.4,45);
    b.col(cream).box(0,43.3,hz+107,95,1.1,46);
    b.col('#8d5961').box(0,-5,hz+151,205,8,3);
    for(const [i,s] of spots.entries()){
        if(s.k<0){
            // Future projects get an outward-facing arcade, above the shipyard.
            const n=(s.x-111)/16+7*Math.round((s.z-hz-7)/18);
            s.x=(n%2?-1:1)*(60+floor(n%8/2)*13.5);
            s.z=hz+8+floor(n/8)*14;s.y=2.4+floor(n/8)*9;
            b.col('#86565a').box(s.x,-4,s.z+3,13.5,s.y+4,14);
        }
        s.h=6.5+(i*7%5)*.45;
        s.w=11+(i*13%3);
        s.board=10.7;
        house(b,rand,s.x,s.y,s.z+4,s.w,s.h,9,true);
    }
    for(let i=-9;i<=9;i++){
        const x=11.5*i,z=hz-1+Math.pow(abs(x/118),2.6)*46;
        b.col('#68404b').cyl(x,-3,z,.68,6.3,.68,7);
        if(i%2===0)light(b,x,3.3,z,.62);
    }
    for(const x of [-59,-18,25,68])pier(b,x,hz-7,43,5.6);
    for(let i=0;i<tier;i++){
        const x=[-77,-38,4,46,88][i], z=hz-14;
        b.col('#804139').box(x,1,z,12,.65,6);
        for(const side of [-1,1])b.col('#633539').cyl(x+side*5,-3,z,.22,11.3,.19,6);
        stall(b,x,1.65,z,6);
        garland(b,x,8.3,z,10,.9,8);
    }
    for(let i=0;i<7;i++){
        const x=20*(i-3);
        garland(b,x,8.8,hz-1+Math.pow(abs(x/118),2.6)*46,20,2.6,7);
    }
    citadel(b,tier,hz);
}

function turret(b,x,y,z,r,h,dome){
    const roofY=y+h;
    b.col('#d59162').cyl(x,y,z,r,h,r*.86,10);
    b.col(cream).cyl(x,roofY-r*2,z,r,1.5,r,10);
    b.col(ink).cyl(x,roofY-.9,z,r*1.1,1,r*1.1,10);
    b.col('#a6584b').cyl(x,roofY-r*2.28,z,r*.96,.82,r*.96,10);
    for(let j=0;j<8;j++){
        b.push().at(x,roofY,z).ry(tau*j/8);
        if(r>=6){
            for(let k=3;k*r<h-r*.3;k++){
                pane(b,0,-r*k,-r*(.86+.14*k*r/h),r*.26,r*.62,ink);
                pane(b,0,-r*k,-r*(.87+.14*k*r/h),r*.15,r*.53,k%2?fire:glow);
            }
        }
        pane(b,0,-r*1.62,-r*.9,r*.32,r,glow);
        b.pop();
    }
    if(dome) b.col(teal).lathe(x,roofY,z,[[r,0],[r*1.02,r*.27],[r*.88,r*.75],[r*.4,r*1.15],[.25,r*1.45]],12);
    else b.col(tile).cyl(x,roofY,z,r*1.05,r*2.55,.5,8);
    const peak=roofY+(dome?1.45:2.55)*r;
    b.col(brass).cyl(x,peak-.8,z,.62,5,.16,6);
    b.col(fire).ball(x,peak+.8,z,1.26,1.26,1.26,6);
}

// A different density and a different skyline in each district. Rows recede
// independently so the city has depth from the sea as well as from above.
function district(b,rand,tier,hz,side){
    const half=ports[tier].span*.5;
    const rows=[0,0,0,3,5,6][tier];
    for(let j=0;j<rows;j++){
        const start=max(49,116-j*16), end=half-j*7;
        const z=hz+24+j*21, y=3.6+j*8.3, width=end-start;
        b.col('#9b655e').box(side*(start+end)/2,-5,z+13,width+4,y+5,29);
        b.col(cream).box(side*(start+end)/2,y-.95,z+13,width+5,.95,30);
        for(let x=start+6;x<end-2;){
            const w=9+rand()*7,h=(tier>=4?9:6)+rand()*(6+j*3.7);
            if(rand()<.12)cypress(b,side*x,y,z+5,13+rand()*8);
            else house(b,rand,side*x,y,z+5+rand()*6,w,h,12,j===0);
            x+=w+1.2;
        }
    }
    if(tier>=4){
        const w=half-40, z=hz+163;
        b.col('#704e62').box(side*(41+w*.5),-4,z,w,20,90);
        for(let i=0;i<2;i++)for(let x=55;x<half;x+=12+rand()*10) {
            const h=(tier===5?57:44)+rand()*32+sin(x*.041+side)*12;
            house(b,rand,side*x,16,z+i*21,12+rand()*6,h,16);
        }
        for(let i=0;i<(tier===5?6:4);i++){
            const x=side*(84+i*44+rand()*15);
            turret(b,x,18,hz+142,6+rand()*4,43+rand()*39,i%2===0);
        }
    }
    const main=side*(tier===3?109:129);
    turret(b,main,12,hz+69,tier>3?10:8,side===1?41:52,side===-1);
    for(const off of [-18,18])turret(b,main+off,7,hz+68,4,32,false);
    if(tier>=4)turret(b,side*222,8,hz+61,12,45+5*side,side===1);
}
function viaduct(b,side,hz){
    // Lit high line across the outer wards with a raised suspension span.
    const z=hz+86;
    // Follow each tapered decagon's three sea-facing facets. Two flat
    // lancets per opening keep the arcade inexpensive even at this scale.
    const arcade=(cx,r,base,height,y,w,h)=>{
        const face=-r*(1-.14*(y-base)/height)*cos(PI/10)-.1;
        b.push().at(cx,y,z);
        for(const i of [-1,0,1]){
            b.push().ry(i*tau/10);
            b.fuse(()=>{
                for(const k of [0,1]){
                    const f=face-k*.12, a=w*(k ? .31 : .5), top=h*(k ? .69 : .78);
                    pane(b,0,0,f,a*2,top,k?(i?fire:glow):ink);
                    const n=[0,0,-1];
                    b.tri([[a,top,f],[-a,top,f],[0,h*(k ? .86 : 1),f]],[n,n,n]);
                }
            });
            b.pop();
        }
        b.pop();
    };
    for(const x of [95,290]){
        const d=side*x;
        turret(b,d,15,z,9,94,false);
        for(const y of [49,71]){
            arcade(d,9,15,94,y,4.1,10);
            b.col(tile).lathe(d,y,z,[[8,-3],[10.2,-1.3],[10.2,-.5]],10);
            b.col(brass).cyl(d,y-.5,z,10.3,.7,10.3,10,true,false);
        }
        for(const dx of [-11,11]){
            turret(b,d+dx,14,z,4,76,false);
            arcade(d+dx,4,14,76,52,1.94,8);
            // Paired swallowtail banners on the outer shafts.
            b.push().at(d+dx,80,z-4);
            b.col(brass).box(0,0,0,5.5,.72,.72);
            b.col('#b9293c').slab([[-2,-10],[0,-8],[2,-10],[2,0],[-2,0]],.28);
            b.col(glow).slab([[0,-6],[1.1,-4],[0,-2],[-1.1,-4]],.42);
            b.pop();
        }
        b.col(cream).box(d,83,z,34,3.6,14);
        b.col(tile).box(d,86.6,z,35,.89,16);
        b.col(brass).box(d,87.49,z,35.4,.6,16.4);
        // Wind from the west, the same on both banks.
        b.push().at(d,135.6,z);
        b.col('#c62b42').slab([[0,-5],[13,-4],[9,-2],[13,.5],[0,0]],.38);
        b.pop();
    }
    for(const s of [-1,1]){
        const curve=Array.from({length:25},(_,j)=>[side*(95+j*195/24),73+32*((j-12)/12)**2,z+5*s]);
        b.col(brass).tube(curve,.68,6);
        curve.forEach(([x,y,c],i)=>{
            b.col(cream).box(x,67,c,.4,y-67,.42);
            if(s<0)b.col(fire).ball(x,y,c,1.1,1.1,1.1,6);
        });
    }
    b.col(ink).box(side*193,62,z,198,4,13);
    b.col(cream).box(side*193,66,z,198,1.5,14);
    for(let i=0;i<32;i++)pane(b,side*(96+i*6.2),63,z-6.8,3.6,1.9,glow);
}
function wheel(b) {
    const radius=25;
    b.col('#812744').ring(0,0,0,radius,.96,0,tau,48,5);
    b.col(fire).ring(0,0,-.64,radius-.94,.35,0,tau,48,4);
    b.col(brass).ring(0,0,0,radius*.67,.38,0,tau,36,4);
    for(let j=0;j<16;j++){
        b.push().rz(j*tau/16);
        b.col(ink).box(0,0,0,.42,radius,.51);
        b.col(j%2?'#cc4545':teal).ball(0,radius,0,2.35,2.35,2.35,8);
        b.col(j%2?glow:fire).ball(0,radius,-1.3,1.65,1.65,1.55,7);
        b.pop();
    }
    b.col(brass).ball(0,0,0,4.4,4.4,2,12);
    b.col(glow).ball(0,0,-2,2.65,2.65,1,10);
}

export function buildHarbor(add,tier,hz,spots){
    let seed=217;
    const rand=()=> (seed=seed*16807%2147483647)/2147483647;
    // Preserve the capital's full coast as the core of both outer expansions.
    const core=min(tier,5);
    const build=(fn,keep=.56)=>add({pick:'harbor',keep},fn);
    let millAt,lightAt;
    build(b=>{
        if(tier<2)millAt=fishingBay(b,rand,tier,hz,spots);
        else oldTown(b,rand,core,hz,spots);
        if(tier>=1){
            const x=tier===1?-79:tier===2?-132:-150;
            const z=tier===1?hz:hz-22;
            b.col('#835762').box(x+10,-4,z,tier===1?32:48,7.5,9);
            if(tier===2){
                for(let i=-3;i<7;i++){
                    b.col(i%2?'#865e62':'#694b60').ball(x+i*4,1,z-4,4.5,2.9,4.2,6);
                    if(i%3===0)light(b,x+i*4,3.5,z+1,.68);
                }
                b.col(cream).box(x+10,3.45,z,49,.6,9.6);
            }
            lightAt=beacon(b,x,z,tier===1?19:26);
        }
    });
    if(tier>=3){
        for(const side of [-1,1]){
            build(b=>district(b,rand,core,hz,side),.36);
            if(tier>=5)build(b=>viaduct(b,side,hz));
            if(tier>=6)build(b=>gates(b,tier,hz,side),.72);
            if(tier>=7)build(b=>skyport(b,hz,side),.74);
            if(tier>=8)build(b=>archipelago(b,hz,side,tier),.79);
        }
        if(tier>=9)build(b=>crown(b,hz),.85);
        build(b=>shipyards(b,tier,hz),.7);
    }
    const flights=tier>=7?[[-76,207,52,1],[310,156,64,.85],[-307,139,55,.7]]
        .map(([x,y,z,k])=>({craft:build(airship,.82),x,y,z:hz+z,k})):null;
    const wheelAt=[-91,39,hz+29];
    if(tier>=4)build(b=>{
        const [x,y,z]=wheelAt;
        for(const d of [-1,1])b.col(ink).tube([[x+d*14,3,z-3],[x,y,z-3]],1.4,6);
        b.col('#aa5343').box(x,1,z,37,3,13);
        for(let i=-2;i<=2;i++)stall(b,x+i*7,4,z,6);
    });
    const pivot=tier>=4?wheelAt:millAt;
    const spinning=pivot?build(tier>=4?wheel:rotor,.8):null;
    const beam=lightAt?add({alpha:.3,keep:.7},b=>{
        b.col('#fff0c0').grid((u,v)=>[u*125,(v-.5)*(2+u*15),0],1,1);
    }):null;
    if(beam)beam.base=M.t(...lightAt);
    return {
        ...ports[tier],tier,
        step(t,still){
            if(flights)for(const {craft,x,y,z,k} of flights){
                const phase=still?0:t*.12+x;
                const roll=still?0:sin(phase*.71)*.035;
                const heading=(x>0?PI:0)+.23;
                craft.m=M.mul(M.t(x+sin(phase)*19,y+sin(phase*1.7)*3,z),
                    M.mul(M.ry(heading),M.mul(M.rz(roll),M.s(k,k,k))));
            }
            if(spinning)spinning.m=M.mul(M.t(...pivot),M.rz(still?.26:t*(tier===1?.38:.055)));
            if(beam)beam.m=M.mul(beam.base,M.ry(still?.5:t*.32));
        }
    };
}

// Move the camera in world space, independently of the ship's saved course.
// A phone opens on the main waterfront. The wide stop includes both breakwaters.
export function harborFrame({span,height},hz,aspect,zoom,x=0,y=0){
    const base=span*Math.max(.52,1.11/Math.max(1.36,aspect))*(1+Math.max(0,1-span/440)*.48);
    const whole=Math.max(base,span*1.12/aspect);
    const fit=base/whole;
    const frame=Math.min(whole,base/zoom);
    const distance=Math.max(108,Math.min(span>1120?1320:940,frame*1.04+25));
    const edge=Math.max(0,(span-frame*aspect*.86)*.5);
    const climb=Math.min(height*.42,Math.max(0,(base-frame)*.25));
    x=Math.max(-edge,Math.min(edge,x));
    y=Math.max(-climb,Math.min(climb,y));
    const rise=frame*.135;
    const pitch=Math.atan2(-rise,distance+40);
    const eye=[x,Math.max(8,height*.39+y)+rise,hz-distance];
    return {eye,dir:[0,Math.sin(pitch),Math.cos(pitch)],fov:2*Math.atan(frame*.5/distance),
        x,y,frame,fit};
}
