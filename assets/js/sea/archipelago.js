// The outer harbour sits beyond the two gates. Leave open water under the
// viaducts and open sky between the mooring towers and the older skyport.
const { PI, sin, cos } = Math;
const ivory='#fff2d9', sandstone='#da9368', brick='#9b5248', blue='#193453';
const turquoise='#158985', coral='#cb4143', brass='#f4b152', gilt=[1.51,.98,.37];
const amber=[2.46,1.55,.48], sun=[2.64,2.37,1.52], ice=[.6,2.12,2.23];

function lamp(b,x,y,z,r,c) {
    b.col(c).lathe(x,y,z,[[0,-1.5*r],[r,0],[0,1.5*r]],5);
}

// Drooping ropes of lights link the airship landings.
function festoon(b,a,d,sag,n) {
    const pts=Array.from({length:n+1},(_,i)=>{
        const t=i/n;
        return [a[0]+(d[0]-a[0])*t,a[1]+(d[1]-a[1])*t-4*sag*t*(1-t),a[2]+(d[2]-a[2])*t];
    });
    b.fuse(()=>{
        b.col(brass).tube(pts,.55,4);
        for(let i=1;i<n;i++){
            const [x,y,z]=pts[i];
            lamp(b,x,y-1.6,z,i%4?1.3:2.1,i%4?amber:sun);
        }
    });
}

function viaduct(b,x,z) {
    // Three spans between islands, with the light strip just above the water.
    b.push().at(x,0,z);
    for(let j=-1;j<=1;j++) {
        const arc=(i,r,f)=>[42*j+r*cos(i*PI/10),6+r*sin(i*PI/10),f];
        b.fuse(()=>{
            for(let i=0;i<10;i++){
                const a=arc(i,17,-6), c=arc(i+1,17,-6), d=arc(i,17,6), e=arc(i+1,17,6);
                b.col(ivory).quad(a,c,[c[0],27,-6],[a[0],27,-6]);
                b.col(sandstone).quad(e,d,[d[0],27,6],[e[0],27,6]);
                b.col(brick).quad(c,a,d,e);
                b.col(i%3?brass:gilt).quad(arc(i,17,-6.22),arc(i+1,17,-6.22),
                    arc(i+1,19,-6.22),arc(i,19,-6.22));
            }
        });
    }
    b.col(blue).box(0,27,0,126,2,14);
    b.col(gilt).box(0,29,0,126,1,14.5);
    for(const k of [-63,-21,21,63]) {
        b.col(blue).box(k,-4,0,12,9,19);
        b.col(brass).box(k,5,0,13,1.5,20);
        b.col(ivory).box(k,6.5,0,8,20.5,12);
        b.col(blue).box(k,30,0,4,6,4);
        lamp(b,k,38,0,2.5,sun);
        for(const j of [-1,1])lamp(b,k+4*j,7,-8,1.45,amber);
    }
    b.pop();
}

// A drum of sea-facing windows set in each facet of the lantern.
function drum(b,r,y,h,n) {
    b.push().at(0,y,0).ry(PI/n);
    b.col(ivory).cyl(0,0,0,r,h,r,n,false,false);
    const w=r*sin(PI/n)*.72, z=-r*cos(PI/n);
    for(let i=0;i<n;i++){
        b.push().ry((i+.5)*2*PI/n);
        b.fuse(()=>{
            for(const k of [0,1]) {
                const a=k?w*.6:w, f=z-(k ? .37 : .17), top=h*(k ? .72 : .83);
                b.col(k?amber:blue).quad([a,1,f],[-a,1,f],[-a,top,f],[a,top,f]);
            }
        });
        b.pop();
    }
    b.pop();
}

function dome(b,x,z,r) {
    b.push().at(x,0,z).sc(r/19);
    drum(b,19,0,22,12);
    b.col(blue).lathe(0,22,0,[[19,-2],[22,0],[22,2]],12);
    b.col(gilt).cyl(0,24,0,22,1.6,22,12,true,false);
    const cap=[[21,25.6],[21,31],[18.5,38],[12,44],[4,48]];
    b.col(turquoise).lathe(0,0,0,cap,12);
    b.fuse(()=>{
        for(let i=0;i<6;i++){
            const a=i*PI/3;
            b.col(brass).tube(cap.map(([s,y])=>[s*cos(a),y,s*sin(a)]),.69,4);
        }
    });
    b.col(brass).lathe(0,0,0,[[4,48],[4,51],[1.3,55],[0,67]],8);
    lamp(b,0,57,0,2.9,sun);
    b.pop();
}

// Tapered porcelain shafts carry an open cage of copper ribs around a light.
// Normalised to a 314-unit tower so smaller moorings can reuse the profile.
function mast(b,x,z,height) {
    b.push().at(x,0,z).sc(height/314);
    const shaft=[[32,0],[28,35],[17,78],[11,146],[11,171],[18,199]];
    b.col(ivory).lathe(0,0,0,shaft,12);
    b.fuse(()=>{
        for(let i=0;i<6;i++){
            b.push().ry(i*PI/3);
            b.col(turquoise).tube(shaft.map(([r,y])=>[0,y,-r]),t=>3.6-2.1*t,5);
            b.col(gilt).tube(shaft.map(([r,y])=>[0,y,-r-1.3]),.84,4);
            // Recessed gold-lit lancets on the facets between the ribs.
            b.ry(PI/6);
            for(const [j,y,h,w] of [[1,42,25,4],[2,93,39,2.6]]){
                const [r0,y0]=shaft[j], [r1,y1]=shaft[j+1], slope=(r0-r1)/(y1-y0);
                b.push().at(0,y,-r0+(y-y0)*slope-.24).rx(Math.atan(slope));
                for(const k of [0,1]){
                    const a=k?w*.52:w, t=k?h*.84:h, f=-k*.26;
                    b.col(k?amber:blue).quad([a,0,f],[-a,0,f],[-a,t*.8,f],[a,t*.8,f]);
                    const n=[0,0,-1];
                    b.tri([[a,t*.8,f],[-a,t*.8,f],[0,t,f]],[n,n,n]);
                }
                b.pop();
            }
            b.pop();
        }
    });
    for(const [y,r] of [[77,19],[147,13],[198,20]]){
        b.col(blue).lathe(0,y,0,[[r-3,-6],[r+3,0],[r+3,3]],12);
        b.col(gilt).cyl(0,y+3,0,r+3,2,r+3,12,true,false);
    }
    drum(b,18,203,12,12);
    b.col(blue).lathe(0,215,0,[[18,0],[26,4],[26,7],[0,7]],12);
    b.col(gilt).cyl(0,220,0,26.5,2,26.5,12,false,false);
    // Airship docking arms reach up and out from the promenade.
    for(const s of [-1,1]){
        b.push().ry(s<0?PI:0);
        b.col(brass).slab([[16,197],[24,204],[43,237],[31,227],[21,220]],4);
        b.col(ivory).slab([[21,211],[39,218],[48,225],[25,219]],3);
        lamp(b,42,237,0,2.9,amber);
        b.pop();
    }
    b.col(ice).lathe(0,222,0,[[0,0],[8,6],[12,20],[8,31],[0,41]],10);
    for(let i=0;i<6;i++){
        b.push().ry(i*PI/3);
        b.col(brass).tube([[17,222,0],[21,236,0],[18,249,0],[9,262,0]],1.6,5);
        b.pop();
    }
    b.col(blue).lathe(0,262,0,[[0,-2],[10,-2],[14,1],[9,7],[3,23]],12);
    b.col(gilt).lathe(0,285,0,[[3,0],[2,15],[0,29]],8);
    lamp(b,0,293,0,4,sun);
    b.pop();
}

// A ring of narrow customs houses climbs away from the quay.
function quay(b,x,z,side) {
    b.push().at(x,0,z);
    b.col('#685068').lathe(0,0,0,[[72,-6],[70,5],[67,7]],20);
    b.col(sandstone).cyl(0,7,0,67,3,66,20,true,false);
    b.col(brick).box(0,10,-19,86,15,31);
    b.col(ivory).box(0,25,-19,89,2,32);
    dome(b,-side*6,-19,19);
    for(let j=-4;j<=4;j++){
        const i=j+4, h=10+((i*5+side+1)%4)*3.5;
        b.push().ry(j*.258).at(0,10,-54);
        b.col([ivory,'#ffb67b','#de795e'][i%3]).box(0,0,0,13,h,12);
        b.col(i%2?blue:coral).slab([[-7,h],[7,h],[0,h+7]],13);
        b.fuse(()=>{
            for(let y=2;y<h-3;y+=5)for(const u of [-4,0,4]){
                b.col((i+y+u)%3?amber:blue).quad([u+1,y,-6.2],[u-1,y,-6.2],
                    [u-1,y+3,-6.2],[u+1,y+3,-6.2]);
            }
        });
        b.pop();
    }
    for(const s of [-1,1]){
        b.col(blue).box(29*s,1,-76,7,2,31);
        for(let j=0;j<4;j++)lamp(b,29*s,5,-89+8*j,1.75,amber);
    }
    b.pop();
}

function upperIsland(b,side) {
    b.push().at(side*782,202,85);
    b.push().sc(1,1,.65);
    b.col(blue).lathe(0,0,0,[[0,-51],[10,-34],[16,-20],[48,-13],[61,-6]],16);
    b.col(ice).lathe(0,0,0,[[9,-36],[12,-32],[16,-23],[25,-18]],16);
    b.col(gilt).cyl(0,-6,0,61,3,63,16,false,false);
    b.col(ivory).cyl(0,-3,0,63,3,62,16,true,false);
    b.pop();
    for(let i=-6;i<=6;i++)lamp(b,62*sin(i*.23),-5,-41*cos(i*.23),1.9,i%2?amber:ice);
    mast(b,side*20,4,168);
    dome(b,-side*21,-4,20);
    b.pop();
}

export function archipelago(b,hz,side,tier) {
    if(tier<8)return;
    b.push().at(0,0,hz);
    viaduct(b,side*507,53);
    quay(b,side*624,74,side);
    b.push().at(side*624,10,74);
    mast(b,0,22,314);
    mast(b,side*45,-2,159+side*15);
    b.pop();
    festoon(b,[side*529,side>0?108:111,51],[side*608,229,96],44,15);
    festoon(b,[side*637,159,96],[side*669,121+side*10,72],19,9);
    if(tier>=9){
        viaduct(b,side*710,53);
        quay(b,side*788,74,-side);
        upperIsland(b,side);
        festoon(b,[side*646,230,96],[side*728,198,80],39,13);
        festoon(b,[side*665,246,96],[side*802,320,89],46,16);
    }
    b.pop();
}
