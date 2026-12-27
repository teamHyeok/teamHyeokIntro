// The last district above the harbour. A wing hangs from the underside of
// each terrace, with the cold light of the keel reflected in the spillways.
const { PI, sin, cos, sqrt } = Math;
const tau=PI*2;
const indigo='#192845', slate='#364a68', jade='#118a8a', copper='#aa543f';
const limestone='#f9d9ac', coral='#cb4540', brass='#ecaa58', honey=[2.32,1.64,.64];
const aqua=[.49,2.25,2.19], pearl=[1.74,2.16,2.24], lagoon=[.13,1.28,1.54];

function panes(b,r,h,n) {
    const f=-r*cos(PI/n), w=r*sin(PI/n)*.57;
    const rows=Math.max(1,Math.floor(h/8));
    for(let i=0;i<n;i++) {
        b.push().ry((i+.5)*tau/n);
        for(let j=0;j<rows;j++) {
            const y=(j+.2)*h/rows, a=y+h/rows*.45;
            b.fuse(()=>{
                for(const k of [0,1]) {
                    const x=w*(k ? .62 : 1), z=f-.12-k*.16;
                    const h1=a-k*.44;
                    b.col(k ? (j===rows-1 ? pearl : honey) : indigo)
                        .quad([x,y,z],[-x,y,z],[-x,h1,z],[x,h1,z]);
                    const normal=[0,0,-1];
                    b.tri([[x,h1,z],[-x,h1,z],[0,h1+x,z]],[normal,normal,normal]);
                }
            });
        }
        b.pop();
    }
}

function spire(b,x,z,r,h,round) {
    const n=r>7 ? 12 : 8;
    const cap=round ? 1.47*r : 2.78*r;
    b.push().at(x,0,z).ry(PI/n);
    b.col(limestone).cyl(0,0,0,r,h,r,n,false,false);
    panes(b,r,h,n);
    b.col(copper).cyl(0,h*.51,0,r*1.04,1,r*1.04,n,false,false);
    b.col(indigo).lathe(0,h,0,[[r,-1.1],[r*1.15,.25],[r*1.14,1]],n);
    b.col(brass).cyl(0,h+1,0,r*1.14,.82,r*1.16,n,true,false);
    const profile=round ? [[1.06,0],[1.12,.27],[.95,.54],[.56,.83],[.18,1]]
        : [[1.09,0],[.7,.21],[.3,.64],[.1,1]];
    const ribs=profile.map(([u,v])=>[r*u,h+1.8+cap*v]);
    b.col(round?jade:slate).lathe(0,0,0,ribs,n);
    if(r>7) {
        b.fuse(()=>{
            for(let i=0;i<n;i+=2) {
                const a=tau*i/n;
                b.col(brass).tube(ribs.map(([rr,y])=>[rr*cos(a),y,rr*sin(a)]),.4,4);
            }
        });
    }
    const y=h+cap+1.6;
    b.col(brass).cyl(0,y,0,r*.19,r*.95,.1,6);
    b.col(honey).ball(0,y+r*.45,0,.19*r,.23*r,.19*r,6);
    b.pop();
}

// A narrow veil that fans out and breaks into glints before reaching the
// roofs below. The curves are baked and need no translucent render pass.
function fall(b,x,z,w,length) {
    for(let j=0;j<3;j++) {
        const width=w*(j===1 ? .48 : .19), cx=x+w*(j-1)*.4, l=length*[.69,1,.83][j];
        b.col([aqua,lagoon,pearl][j]).grid((u,v)=>{
            const t=v*v;
            return [cx+(u-.5)*width*(1.2-.98*v)+4.2*t, .3-l*t, z-6*v];
        },1,6);
        for(let i=0;i<3;i++)
            b.col(i%2?pearl:aqua).ball(cx+4.9+i*.8,-l-3-i*3,z-6,.52,1.12-i*.21,.52,4);
    }
}

function terrace(b,main) {
    // Flatten a circular foundation into a broad crescent in perspective.
    b.push().sc(1,1,.53);
    b.col(indigo).lathe(0,0,0,[[.2,-29],[11,-23],[17,-14],[45,-10],[57,-5]],24);
    b.col(brass).cyl(0,-6,0,54,2.5,59,24,false,false);
    b.col(jade).cyl(0,-3.5,0,59,2.4,60,24,false,false);
    b.col(limestone).cyl(0,-1.1,0,60,1.1,59,24,true,false);
    b.col(aqua).lathe(0,0,0,[[9,-24.5],[12,-23],[17.8,-14.3],[35,-11]],24);
    b.col(lagoon).cyl(0,-11.7,0,35,1.5,46,24,false,false);
    for(let i=0;i<16;i++) {
        const a=i*tau/16;
        b.col(i%2?honey:aqua).ball(59*cos(a),-2.48,59*sin(a),1,1,1,4);
    }
    b.pop();
    for(const x of [-36,-22,22,36]) {
        const y=Math.abs(x)===36 ? -16 : -21;
        b.col(slate).cyl(x,y,0,1,-y-8,6,6);
        b.col(aqua).cyl(x,y-4,0,.12,4,1.5,5);
    }
    for(let i=-5;i<=5;i++) {
        const x=9*i, z=-23*sqrt(1-(x/56)**2);
        const h=6+(i*i%3)*2.5;
        b.col(i%2 ? '#ed9977' : limestone).box(x,0,z,8,h,7);
        b.col(i%2 ? copper : slate).roof(x,h,z,9,3,8);
        for(const dx of [-2,2]) {
            const a=x+dx, f=z-3.6;
            b.col(honey).quad([a+1,2,f],[a-1,2,f],[a-1,5,f],[a+1,5,f]);
        }
    }
    fall(b,-31,-26.8,5.3,main?35:61);
    fall(b,41,-22.5,3.7,main?28:48);
}

export function skyport(b,hz,side) {
    const east=side>0;
    b.push().at(side*201,east?181:184,hz+103);
    terrace(b,true);
    b.col('#d38665').box(0,0,4,74,18,21);
    b.col(indigo).roof(0,18,4,77,7,23);
    spire(b,east?-4:6,1,13.2,east?43:34,east);
    spire(b,-26,4,7.8,east?26:36,!east);
    spire(b,30,6,8.7,east?34:22,!east);
    spire(b,-44,0,4.9,18,false);
    spire(b,45,0,5.4,23,true);
    // Floating lantern turrets in front of the upper promenade.
    for(const x of [-16,17])spire(b,x,-12,4.4,21,true);
    b.pop();

    b.push().at(side*511,east?87:96,hz+51).sc(.69);
    terrace(b,false);
    spire(b,0,0,12,39,!east);
    spire(b,-26,0,7,22,east);
    spire(b,26,0,7,31,!east);
    b.pop();
}

// The envelope's centre is the pivot. Its fins trail away toward -X.
export function airship(b) {
    b.fuse(()=>{
        b.grid((u,v)=>{
            const angle=(u-.5)*PI*.972, r=cos(angle)*9;
            return [20*sin(angle),r*cos(v*tau),r*sin(v*tau)];
        },16,16,{flip:-1,col:(u,v)=>{
            if(u<.12||u>.88)return indigo;
            if(Math.abs(u-.5)>.26)return brass;
            return Math.floor(v*16)%2 ? limestone : coral;
        }});
    });
    for(const x of [-10,10]) {
        b.push().at(x,0,0).ry(PI/2).col(brass).ring(0,0,0,7.85,.34,0,tau,16,4).pop();
        for(const k of [-1,1])
            b.col(indigo).tube([[x,-4,6.6*k],[x*.57,-13,2.7*k]],.23,4);
    }
    for(let i=0;i<4;i++){
        b.push().rx(i*PI/2);
        b.col(jade).slab([[-25,8],[-20,0],[-12,1],[-16,8]],.63);
        b.pop();
    }
    b.col(brass).ball(20,0,0,1,1,1,6);
    b.col('#763930').box(0,-17.5,0,13,4.5,5.6);
    b.col(brass).box(0,-13.2,0,14,.64,6.2);
    for(const x of [-4,0,4])b.col(honey).box(x,-16,0,2.4,2,5.85);
    b.col(indigo).box(0,-18.35,0,10,1,4.8);
    b.col(aqua).ball(0,-19,0,1.34,1.8,1.34,7);
}
