// The square is open to the sea (+Z). Local facades look towards +Z.
import { M } from './geom.js';
import { airship } from './skyport.js?v=1';

const {PI,cos,sin}=Math, tau=2*PI;
const stone='#ffe4b6', clay='#c87a58', sand='#e6a37b', ink='#211d40', navy='#2b3965';
const teal='#157577', brass='#df9449', ruby='#b12742', gold=[2.35,1.45,.52];
const pearl=[2.53,2.29,1.58], copper=[1.5,.9,.33], ice=[.5,1.96,2.17];

function panel(b,x,y,z,w,h,c) {
    b.col(c).quad([x-w/2,y,z],[x+w/2,y,z],[x+w/2,y+h,z],[x-w/2,y+h,z]);
}

function lancet(b,x,y,z,w,h) {
    b.fuse(()=>{
        for(const k of [0,1]){
            const a=k?w*.32:w*.5, t=y+h*(k ? .71 : .76), f=z+.025+k*.027;
            panel(b,x,y,f,2*a,t-y,k?gold:ink);
            const n=[0,0,1];
            b.tri([[x-a,t,f],[x+a,t,f],[x,y+h*(k ? .88 : 1),f]],[n,n,n]);
        }
        panel(b,x,y,z+.078,w*.085,h*.83,ink);
    });
}

function jewel(b,x,y,z,r,c=gold) {
    b.col(c).lathe(x,y,z,[[0,-1.6*r],[r,0],[0,1.6*r]],5);
}

// Lit, enamelled copper roofs with a weather vane on the ridgeline.
function spire(b,x,y,z,r,h,round=false) {
    b.push().at(x,y,z);
    b.col(stone).cyl(0,0,0,r,h,r,8,false,false);
    for(let i=0;i<8;i++){
        b.push().ry((i+.5)*PI/4);
        if(h<=r*1.55+.2){
            for(const dx of [-1,1])lancet(b,dx*r*.16,.16,r*cos(PI/8),r*.23,h*.83);
        }
        for(let k=h-r*1.55;k>.2;k-=r*1.96)lancet(b,0,k,r*cos(PI/8),r*.47,r*1.14);
        b.pop();
    }
    b.at(0,h,0).sc(r);
    b.col(ink).lathe(0,0,0,[[1,-.19],[1.15,0],[1.15,.13]],8);
    b.col(copper).cyl(0,.13,0,1.15,.1,1.15,8,true,false);
    const cap=round?[[1.06,.23],[1.1,.53],[.87,1],[.42,1.36],[.17,1.47]]:
        [[1.12,.23],[.71,.82],[.34,1.94],[.1,3.23]];
    b.col(round?teal:navy).lathe(0,0,0,cap,12);
    b.fuse(()=>{
        for(let i=0;i<6;i++) {
            const a=i*PI/3;
            b.col(brass).tube(cap.map(([s,k])=>[s*cos(a),k,s*sin(a)]),.033,4);
        }
    });
    const tip=cap.at(-1)[1];
    b.col(brass).cyl(0,tip,0,.17,1,.01,6);
    jewel(b,0,tip+.22,0,.16,pearl);
    b.pop();
}

function dial(b,y) {
    b.push().at(0,y,4.17);
    b.col(ink).push().rx(PI/2).cyl(0,-.29,0,4.32,.38,4.32,40).pop();
    b.col([2.41,1.96,1.16]).push().rx(PI/2).cyl(0,.09,0,3.78,.04,3.78,48,true,false).pop();
    for(const [r,c] of [[4.2,copper],[3.83,brass],[2.39,clay],[.68,clay]])
        b.col(c).ring(0,0,.14,r,r>3 ? .093 : .038,0,tau,48,5);
    b.fuse(()=>{
        for(let i=0;i<60;i++){
            b.push().rz(tau*i/60);
            panel(b,0,i%5?3.49:3.37,.17,i%5 ? .04 : .094,i%5 ? .14 : .26,ink);
            if(i%5===0)jewel(b,0,4,.16,.136,pearl);
            b.pop();
        }
    });
    // Narrow Roman capitals are made from one or two planar strokes.
    const numbers=['XII','I','II','III','IV','V','VI','VII','VIII','IX','X','XI'];
    b.fuse(()=>numbers.forEach((num,i)=>{
        b.push().rz(-tau*i/12);
        for(let j=0;j<num.length;j++){
            const x=(j-(num.length-1)/2)*.34, c=num[j];
            if(c==='I')panel(b,x,2.6,.18,.103,.63,ink);
            else for(const s of [-1,1]){
                const f=x+(c==='X'?-.126*s:0), t=x+.126*s;
                b.col(ink).quad([f-.046,2.6,.18],[f+.046,2.6,.18],[t+.046,3.23,.18],[t-.046,3.23,.18]);
            }
        }
        b.pop();
    }));
    // Both spear-shaped hands are set to ten past ten.
    for(const [a,h,w] of [[PI*11/36,1.96,.17],[-PI/3,2.51,.12]]){
        b.push().rz(a).at(0,0,.24);
        b.col(ink).slab([[-w,-.49],[w,-.49],[w*.57,h*.69],[w*1.4,h*.78],[0,h],[-w*1.4,h*.78],[-w*.57,h*.69]],.061);
        b.pop();
    }
    b.col(ruby).ball(0,0,.3,.27,.27,.12,9);
    b.pop();
}

function palace(b,tier,z) {
    const y=13.2+tier*.54;
    b.push().at(0,0,z-5);
    b.col(sand).box(0,-2,0,9.1,y+6.55,8);
    b.col(stone).box(0,y-4.55,0,9.55,9.1,8.23);
    for(const k of [0,y-5.26,y+4.55]){
        b.col(ink).box(0,k,0,9.83,.48,8.61);
        b.col(copper).box(0,k+.48,0,9.98,.18,8.8);
    }
    dial(b,y);
    for(const s of [-1,1]){
        b.col(stone).box(4.1*s,.38,4.14,.51,y-5.68,.53);
        b.col(copper).box(4.1*s,.55,4.42,.1,y-6.08,.08);
        for(const t of [-1,1])jewel(b,s*3.93,y+t*3.77,4.25,.32);
    }
    b.col(ink).box(0,7.42,4.08,8.3,.22,.44);
    for(let i=-7;i<=7;i++)panel(b,i*.46,7.46,4.32,.23,.14,gold);
    if(tier>=4){
        const h=8.41+(y-15.36)/2;
        for(let i=-6;i<=6;i++){
            const t=i/6;
            jewel(b,t*3.1,h+t*t*.76,4.19,i ? .13 : .32,i%2?gold:pearl);
        }
    }
    spire(b,0,y+5.21,0,3.86,3.2+tier*.19,true);
    for(const s of [-1,1]){
        for(const d of [-1,1])spire(b,s*4.36,y+5.21,d*3.61,.61,1.39);
        const h=7.8+tier*.4;
        b.col(stone).box(s*10,-2,-.44,11,h+2,7.2);
        b.col(navy).roof(s*10,h,-.44,11.6,3.4,8);
        for(let k=0;k<3;k++)b.col(clay).box(s*10,h*k/3,-.44,11,.36,7.54);
        for(let j=0;j<5;j++)for(let k=0;k<3;k++)lancet(b,s*(6.16+1.68*j),h*k/3+.45,3.16,1.24,h*.247);
        spire(b,s*14.79,-1,1,2.12,h+5.4);
        spire(b,s*5.45,-1,2,1.4,h+4.4,true);
        // Long garnet pennants hang clear of the windows.
        b.push().at(s*10.36,h+1,3.48);
        b.col(ruby).slab([[-.79,-5.6],[0,-4.93],[.79,-5.6],[.79,0],[-.79,0]],.083);
        b.col(brass).box(0,0,0,2,.12,.21);
        b.col(gold).slab([[0,-3.48],[.44,-2.43],[0,-1.38],[-.44,-2.43]],.14);
        b.pop();
        for(let k=0;k<2;k++)lancet(b,s*3.31,1+k*3,4,.88,2.48);
        b.col(stone).box(s*2.4,0,4.31,.49,5.48,.67);
    }
    // A glazed pointed transom above a pair of studded oak doors.
    lancet(b,0,.3,4.04,4.15,7.25);
    for(const s of [-1,1]){
        b.col('#602f3b').box(s*.99,0,4.19,1.94,4.12,.18);
        panel(b,s*.99,.4,4.3,1.62,3.42,brass);
        panel(b,s*.99,.5,4.32,1.47,3.22,'#8d4d3e');
        for(let i=0;i<4;i++)panel(b,s*(.36+i*.41),.5,4.34,.033,3.22,ink);
        b.col(copper).ring(s*.35,1.89,4.44,.18,.042,0,tau,12,4);
    }
    for(let k=0;k<3;k++)b.col(stone).box(0,.135*k,4.5-.14*k,5.6-.38*k,.135,.92);
    b.pop();
}

function lighthouse(b,x) {
    b.push().at(x,0,-8);
    b.col('#74566a').cyl(0,-4,0,7,7,6,12);
    for(let j=0;j<7;j++){
        b.col(j%2?ruby:stone).cyl(0,3+j*3,0,4.4-j*.31,3,4.09-j*.31,14,false,false);
        b.push().ry(.83);
        lancet(b,0,3.6+j*3,4.35-j*.31,.74,1.43);
        b.pop();
    }
    b.col(ink).lathe(0,24,0,[[2.3,0],[3.66,1],[3.66,1.4],[0,1.4]],14);
    b.col(brass).push().at(0,26.51,0).rx(PI/2).ring(0,0,0,3.38,.091,0,tau,24,4).pop();
    for(let j=0;j<12;j++){
        const a=j*PI/6;
        b.col(ink).cyl(3.38*cos(a),25.4,3.38*sin(a),.08,1.11,.08,4,false,false);
        if(j%2)b.col(ink).cyl(2*cos(a),25.4,2*sin(a),.13,3.52,.13,5,false,false);
    }
    b.col(pearl).ball(0,27.16,0,1.54,1.75,1.54,12);
    b.col(ruby).lathe(0,28.9,0,[[0,0],[2.93,0],[1.95,.69],[.43,2.3],[0,4]],12);
    jewel(b,0,31.49,0,.42);
    b.pop();
}

// Receding terraces on the back and side slopes. Leave the lower quay in
// front of the wheel open, so its gondolas can clear the promenade.
function terraces(b,width,tier,side) {
    const step=5.1, n=Math.ceil(width/step), rows=2+Math.floor(tier/4);
    const paints=[stone,clay,'#f2ad66','#bb7270','#9cbdb4'];
    const tiles=[teal,ruby,navy,'#963f43'];
    for(let j=0;j<rows;j++){
        const base=j*(side?4:5)+.6, z=-j*7-4;
        b.col(j%2?'#975f65':'#865864').box(0,-3,z,n*step+1,base+3,7.4);
        b.col(sand).box(0,base-.38,z,n*step+1,.38,7.7);
        b.fuse(()=>{
            for(let i=0;i<n;i++){
                const x=(i-(n-1)*.5)*step;
                if(!side&&Math.abs(x)<17&&j<2)continue;
                const q=(i*13+j*37+side*7+11)%29;
                // Leave a low garden wall at the new overlooks.
                if(!side&&tier>=5&&j===0&&Math.abs(x)<40)continue;
                const h=!side&&tier>=5 ? 2.5+q%4*.56 : 4+q%4*1.7+j*.85;
                b.col(paints[q%5]).box(x,base,z,4.88,h,5.3);
                b.push().at(0,0,z).col(tiles[q%4]).slab([[x-2.53,base+h],[x+2.53,base+h],[x,base+h+2.36]],5.8).pop();
                for(let y=1;y<h-1.2;y+=2.8)for(let k=-1;k<=1;k++)
                    panel(b,x+1.41*k,y+base,z+2.7,.73,1.19,(i+j+k+Math.floor(y))%4?gold:ink);
            }
        });
    }
}

function arcade(b,w) {
    const n=Math.ceil(w/8);
    for(let i=0;i<n;i++){
        const x=8*(i-(n-1)*.5);
        b.col(sand).box(x-4,-3,0,1.6,9,2.6);
        b.col(stone).box(x-4,5.5,0,2.1,.5,2.9);
        const pt=(k,r,z)=>[x+r*cos(PI*k/8),6+r*sin(PI*k/8),z];
        b.fuse(()=>{
            for(let k=0;k<8;k++){
                const a=pt(k,3.2,1.3),d=pt(k+1,3.2,1.3);
                b.col(clay).quad(d,a,[a[0],10,1.3],[d[0],10,1.3]);
                b.col(stone).quad(a,d,pt(k+1,3.2,-1.3),pt(k,3.2,-1.3));
                b.col(k%2?stone:brass).quad(pt(k+1,3.2,1.34),pt(k,3.2,1.34),pt(k,3.64,1.34),pt(k+1,3.64,1.34));
            }
        });
        b.col(clay).box(x-4,6,0,1.6,4,2.6);
        jewel(b,x,8.37,1.25,.42);
    }
    b.col(sand).box(4*n,-3,0,1.6,13,2.6);
    b.col(stone).box(4*n,5.5,0,2.1,.5,2.9);
    for(let i=0;i<=n;i++) {
        const x=8*i-n*4;
        b.col(ink).box(x,10.9,0,.28,1.71,.28);
        jewel(b,x,12.78,0,.33,pearl);
        if(i===n)break;
        const pts=Array.from({length:9},(_,k)=>[x+k,12.29-.8*sin(k*PI/8),0]);
        b.col(brass).tube(pts,.058,4);
        for(let j=1;j<8;j++)jewel(b,x+j,pts[j][1]-.15,0,.11,gold);
    }
    b.col(navy).box(0,10,0,n*8+2,.68,3.1);
    b.col(copper).box(0,10.67,0,n*8+2,.23,3.1);
}

function hills(b,tier) {
    // Three overlapping, irregular ridgelines, beyond the last block.
    for(let j=0;j<3;j++){
        const radius=116+j*49;
        b.col(['#534360','#675477','#85719a'][j]).grid((u,v)=>{
            const a=(u-.5)*3.94;
            const k=sin(a*11+j*37)*7+cos(a*27+j)*3+sin(a*61)*2;
            const r=radius+k*.83+v*16;
            return [r*sin(a),-8+v*(23+j*12+k+tier+22*Math.abs(sin(a*2.86))),-r*cos(a)];
        },121,1);
    }
}

function skyIsle(b,s,tier,edge) {
    b.push().at(s*(35+tier),32+(tier-7)*5+(s>0?5:0),edge-28);
    b.col(navy).lathe(0,0,0,[[0,-10],[4,-5],[12,-3],[15,-1]],18);
    b.col(ice).cyl(0,-2,0,14,.5,14.7,18,false,false);
    b.col(brass).cyl(0,-1,0,15,1,15,18,true,false);
    spire(b,0,0,0,3.63,7+tier*.56,s<0);
    for(const k of [-1,1]){
        spire(b,7*k,0,0,2,6,k===s);
        for(let i=1;i<4;i++){
            b.col(i%2?ice:pearl).grid((u,v)=>[9*k+i*.57+u*.42,-.42-v*v*(7+2*i),10+v*3],1,5);
        }
    }
    for(let k=0;k<16;k++)jewel(b,15*cos(k*PI/8),-.4,15*sin(k*PI/8),.42);
    b.pop();
}

// The suspended crossing and its skyways follow a common cable profile.
function span(b,w,drop,scale) {
    b.push().sc(scale);
    b.col(ink).box(0,-2,0,w,2,4.8);
    b.col(copper).box(0,0,0,w,.54,5.2);
    for(const s of [-1,1]){
        const pts=Array.from({length:33},(_,i)=>[(i/32-.5)*w,3+drop*((i-16)/16)**2,2.12*s]);
        b.col(brass).tube(pts,.26,5);
        for(let i=0;i<=32;i++){
            const [x,y,z]=pts[i];
            b.col(stone).box(x,.52,z,.18,y-.52,.18);
            if(s>0)jewel(b,x,y,z,.58,i%4?gold:pearl);
        }
    }
    b.pop();
}

function skyGate(b,edge,tier) {
    b.push().at(0,31,edge-45);
    span(b,98,17,1);
    for(const s of [-1,1]){
        b.push().at(49*s,0,0);
        b.col(clay).cyl(0,-36,0,6,36,4.3,10);
        b.col(ink).cyl(0,-3,0,4.5,3,6,10);
        for(let i=0;i<5;i++) {
            const r=4.5-.33*i;
            b.col(i%2?ruby:stone).cyl(0,4*i,0,r,4,r-.33,12,false,false);
        }
        b.col(navy).lathe(0,20,0,[[2.85,0],[5.26,1.7],[5.26,2.5],[0,2.5]],12);
        b.col(copper).cyl(0,22.5,0,5.26,.62,5.26,12);
        if(tier>=6){
            // Twin open braziers signpost the crossing beyond the lanterns.
            b.col(gold).lathe(0,23.12,0,[[1.8,0],[3.1,2.2],[2.2,5.8],[.88,8.1],[0,11.6]],10);
            b.col(pearl).lathe(0,23.12,1.5,[[1,0],[2,2.2],[0,7.4]],8);
            b.col(copper).ring(0,28,-2,8,.59,0,tau,28,5);
            for(let i=-3;i<=3;i++){
                b.push().at(0,28,-2).rz(i*PI/6);
                b.col(brass).slab([[-1,8],[0,7],[1,8],[0,12]],1);
                b.pop();
            }
        }else jewel(b,0,26,0,2,pearl);
        b.pop();
    }
    b.col(navy).lathe(0,0,0,[[9,-32],[5,-4],[5,2],[3,4]],10);
    b.col(brass).cyl(0,4,0,4,1,6,12);
    b.pop();
}

function armillary(b){
    b.col(pearl).ball(0,0,0,2.65,2.65,2.65,12);
    b.col(copper).ring(0,0,0,10,.41,0,tau,36,5);
    for(const s of [-1,1]){
        b.push().rz(.62*s).ry(1.09);
        b.col(gold).ring(0,0,0,8.7,.24,0,tau,32,4);
        jewel(b,8.7,0,0,1.28,s<0?ice:gold);
        b.pop();
    }
    for(let j=0;j<12;j++){
        b.push().rz(j*PI/6);
        jewel(b,0,10.27,0,j%3?.54:1.08,gold);
        b.pop();
    }
}

function cloudPier(b,s,tier,edge) {
    const y=32+(tier-7)*5+(s>0?5:0);
    b.push().at((35+tier)*s,y,edge-28);
    b.push().at(32*s,0,0);
    span(b,100,13,.64);
    b.pop();
    b.at(58*s,0,0);
    b.col(navy).lathe(0,0,0,[[0,-21],[5,-7],[12,-3],[14,0],[0,0]],12);
    b.col(ice).cyl(0,-3,0,12,1,13,12,false,false);
    spire(b,0,0,0,4.8,22);
    for(const k of [-1,1])spire(b,k*8,0,0,2.31,10,true);
    b.pop();
}

function starCourt(b,edge) {
    b.push().at(0,65,edge-66).sc(1,1,.26);
    b.col(navy).lathe(0,0,0,[[0,-16],[6,-9],[22,-5],[29,-1],[0,-1]],20);
    b.col(copper).cyl(0,-1,0,29,1,28,20,true,false);
    b.pop().push().at(0,65,edge-66);
    b.col(clay).box(0,0,0,38,12,13);
    b.col(teal).roof(0,12,0,39,6,14);
    for(let i=-7;i<=7;i++)lancet(b,i*2.44,2,6.52,1.5,8.2);
    for(const s of [-1,1]){
        spire(b,19*s,0,0,4,18);
        spire(b,11*s,0,3,3,14,true);
    }
    spire(b,0,13,0,7,7,true);
    b.push().at(0,34,0);
    b.col(copper).ring(0,0,-1,13,.52,0,tau,32,5);
    b.col(gold).slab(Array.from({length:16},(_,i)=>{
        const r=i%2?3:i%4?7:15;
        return [r*cos(i*PI/8),r*sin(i*PI/8)];
    }),1.4);
    jewel(b,0,0,1,3.6,pearl);
    b.pop().pop();
}

const radius=16, cabins=10;
function supports(b) {
    b.col('#735267').box(0,-24,0,26,4,9);
    b.col(stone).box(0,-20,0,26,.46,9);
    for(const s of [-1,1]){
        for(const j of [-1,1]){
            b.col(navy).tube([[j*9,-20,s*3.3],[0,0,s*2.25]],t=>1.21-.66*t,7);
            b.col(copper).tube([[j*9,-20,s*4.53],[0,0,s*2.86]],.13,4);
        }
        b.col(ruby).box(0,-13.7,3*s,12,.85,.73);
    }
    b.col(brass).push().rx(PI/2).cyl(0,-3,0,.85,6,.85,10).pop();
    b.col(pearl).ball(0,0,3.04,1,.99,.36,10);
}

function rim(b) {
    for(const s of [-1,1]){
        b.col(ruby).ring(0,0,s,radius,.33,0,tau,64,6);
        b.col(gold).ring(0,0,1.31*s,radius,.105,0,tau,64,4);
        b.col(copper).ring(0,0,s,radius*.73,.16,0,tau,48,4);
    }
    for(let i=0;i<cabins;i++){
        b.push().rz(tau*i/cabins);
        for(const s of [-1,1]){
            b.col(brass).tube([[0,0,s],[0,radius,s]],.16,4);
            b.col(navy).tube([[0,0,s],[sin(PI/cabins)*radius,cos(PI/cabins)*radius,s]],.11,4);
        }
        for(let j=0;j<6;j++){
            const a=j*tau/(cabins*6);
            jewel(b,radius*cos(a),radius*sin(a),1.32,.24,j%2?gold:pearl);
        }
        b.pop();
    }
    b.col(navy).push().rx(PI/2).cyl(0,-1.6,0,2.25,3.2,2.25,12).pop();
}

function gondola(b,i) {
    const color=[ruby,teal,navy][i%3];
    b.col(ink).box(0,-.12,0,.32,.24,2.58);
    b.col(color).cyl(0,-2.55,0,.76,.82,1.02,8);
    b.col(gold).cyl(0,-1.74,0,.91,1.03,.91,8,false,false);
    b.col(color).cyl(0,-.73,0,1.18,.65,.16,8);
    b.col(brass).cyl(0,-1.82,0,1.04,.16,1.04,8,false,false);
    for(let j=0;j<8;j++)b.col(ink).box(.91*cos(j*PI/4),-1.81,.91*sin(j*PI/4),.113,1.15,.113);
}

export function skyline(add,tier) {
    const edge=-26-tier*2.5, width=24+tier*1.5;
    const make=(x,y,z,a)=>M.mul(M.t(x,y,z),M.ry(a));
    const hub=make(width+11.2,20,-9,-1.16);
    add(b=>{
        hills(b,tier);
        b.push().at(0,0,edge);
        if(tier>=5){
            // A riverside plaza opens sight lines to the bridge from the
            // raised gardens, instead of looking straight at the nearest roof.
            b.col('#846475').box(0,-4,-11,2*width+41,3.89,22);
            for(const side of [-1,1])for(let i=0;i<10;i++){
                const x=side*(18+3.6*i);
                b.col(sand).box(x,-.15,-9,3.55,.62,4);
                b.col(ink).cyl(x,.47,-9,.23,2.12,.16,5);
                jewel(b,x,2.82,-9,.38);
            }
            b.at(0,0,-15).sc(1,.63,1);
        }
        terraces(b,2*width+64,tier,0);
        b.pop();
        palace(b,tier,edge);
        for(const s of [-1,1]){
            b.push().at(s*(width+24),0,edge*.5-8).ry(-s*PI/2);
            terraces(b,48-edge,tier,s);
            b.pop();
            b.push().at(s*(width+19),0,edge*.5-5).ry(-s*PI/2);
            arcade(b,29-edge);
            b.pop();
            if(tier>=7)skyIsle(b,s,tier,edge);
            if(tier>=8)cloudPier(b,s,tier,edge);
        }
        if(tier>=5)skyGate(b,edge,tier);
        if(tier>=9)starCourt(b,edge);
        if(tier>=4){
            b.push().at(width+11.2,20,-9).ry(-1.16);
            supports(b);
            b.pop();
        }
    });
    add(b=>lighthouse(b,-width-8),{pick:48});
    if(tier<4)return ()=>{};
    const wheel=add(rim);
    const sphere=tier>=5?add(armillary):null;
    const ship=tier>=7?add(airship):null;
    const cars=Array.from({length:cabins},(_,i)=>add(b=>gondola(b,i)));
    const animate=t=>{
        const a=t*.078;
        wheel.m=M.mul(hub,M.rz(a));
        if(sphere)sphere.m=make(0,46,edge-45,.45*sin(a));
        if(ship)ship.m=M.mul(make(-18+sin(a)*11,37+sin(a*1.6)*2,edge-20,-.38),M.s(.53,.53,.53));
        cars.forEach((part,i)=>{
            const angle=a+tau*i/cabins;
            part.m=M.mul(hub,M.t(-radius*sin(angle),radius*cos(angle),0));
        });
    };
    animate(0);
    return animate;
}
