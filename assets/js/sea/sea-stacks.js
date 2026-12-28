// Drowned ridges beyond the free-sailing and chase-camera envelope. Angles
// turn a group's local +Z (the broad face of the arch) toward the channel.
const banks = [
    [1170, -1550, -.65, [[-105,-3,43,127], [102,-7,53,135], [146,4,26,63], [173,3,13,29], [-141,28,19,33]]],
    [-945, -1030, .84, [[-130,-22,48,174], [-54,1,63,121], [11,-13,44,184], [60,14,45,72], [112,8,16,102], [147,14,24,30]]],
    [1030, -392, -1.18, [[-90,0,27,88], [-19,-6,53,139], [37,8,48,91], [87,26,36,34]]],
    [-1010, -102, 1.44, [[-85,0,28,46], [-5,0,58,109], [62,-23,46,73], [126,9,23,20]]],
    [694, -1728, -.38, [[-37,-12,34,38], [-1,-27,48,94], [38,5,19,62], [78,2,34,36]]]
];
const {sin,cos,floor,PI}=Math;
const tau=2*PI;
const mix=(a,b,t)=>a+(b-a)*t;
const hash=(a,b)=>{
    const k=sin(a*103.7+b*251.4)*49371.74;
    return k-floor(k);
};
function noise(x,y){
    const i=floor(x),j=floor(y);
    const smooth=u=>u*u*(3-2*u);
    const u=smooth(x-i),v=smooth(y-j);
    return mix(mix(hash(i,j),hash(i+1,j),u),mix(hash(i,j+1),hash(i+1,j+1),u),v);
}

// Split a closed wall into facets. A single ink group keeps the seams
// between neighbouring ledges out of the contour pass.
function join(b,row,next,color){
    for(let i=0;i<row.length;i++){
        const j=(i+1)%row.length;
        b.col(color(i)).quad(row[i],row[j],next[j],next[i]);
    }
}

const seaRock='#192f50', basalt='#414561', ochre='#977471', moss='#256350';
const sage='#88ad5b', pineShade='#133e49', heather='#c5794f';
// Windswept clumps on the overhangs. Tie their roots to actual displaced
// vertices so the terrain can be reseeded without floating crowns.
function scrub(b,[x,y,z],r,seed){
    const c=hash(seed,16);
    b.col(c<.65?pineShade:moss).ball(x,y,z,r,.65*r,.87*r,4);
    b.col(c<.35?moss:c<.84?sage:heather).ball(x+.17*r,y+.34*r,z,.79*r,.45*r,.67*r,4);
}

// A windswept pine with layered, off-centre crowns.
function pine(b,x,y,z,h){
    b.push().at(x,y,z).sc(h);
    b.col('#413d4d').tube([[0,-.15,0],[.12,.52,0],[-.07,.9,0]],.055,4);
    b.col('#234758').ball(.24,.58,0,.45,.17,.3,5);
    b.col('#305f5d').ball(-.25,.79,0,.42,.19,.3,5);
    b.col('#61906b').ball(-.1,.96,0,.36,.14,.28,5);
    b.pop();
}

function stack(b,x,z,r,h,k){
    const small=h<42;
    const n=small?6:h<85?10:13;
    const shoulder=.36+.34*hash(k,21);
    const profile=small?[[-7,1.25],[h*.72,.87],[h,.38]]:
        [[-8,1.31],[4,1.24],[.18*h,.88],[.47*h,.83],[.54*h,.92],[.79*h,shoulder+.13],[.94*h,shoulder],[h,shoulder*.68]];
    const lean=r*(hash(k,33)-.5)*.57;
    const color=[seaRock,ochre,basalt,seaRock,basalt,ochre,moss];
    let previous;
    for(const [j,[y,width]] of profile.entries()){
        const row=Array.from({length:n},(_,i)=>{
            const a=tau*i/n+.48*k;
            // Coherent vertical flutes, fine fractures and sloping strata.
            const flute=noise(3*cos(a)+k,3*sin(a)+y*.008);
            const radius=r*width*(.47+.59*flute+.44*hash(i+k,j));
            const tilt=Math.min(r,.63*h,1.85*y)*(.17*cos(a)+.09*(hash(k+i,j)-.5));
            return [x+lean*y/h+radius*cos(a), j?y+tilt:y, z-radius*.78*sin(a)];
        });
        if(previous)join(b,previous,row,i=>{
            const lichen=noise(i*.6+k,j*.24);
            if(!small&&j===profile.length-1)return lichen>.54?sage:moss;
            if(j===5&&lichen>.43)return moss;
            if(j===3&&lichen<.42)return seaRock;
            return j>1&&lichen>.67?ochre:color[j-1];
        });
        if(h>60&&r>24&&(j===4||j===6)){
            for(const i of [1,5,8,10]){
                const c=hash(i+k,j);
                if(i<n&&c>.45)scrub(b,row[i],r*(.09+c*.21),i+k+j);
            }
        }
        previous=row;
    }
    const top=[x+lean,h+1,z],up=[0,1,0];
    b.col(small?basalt:moss);
    previous.forEach((p,i)=>b.tri([top,p,previous[(i+1)%n]],[up,up,up]));
    if(h>61){
        pine(b,...top,r*.47);
        const edge=previous.reduce((a,c)=>a[0]<c[0]?a:c);
        pine(b,...top.map((v,i)=>mix(v,edge[i],.78)),r*.29);
    }
}

// Sweep nested irregular rings around a vault. The opening under it is
// empty geometry, including in the mirrored view and from oblique angles.
function arch(b){
    let previous;
    for(let j=0;j<=18;j++){
        const a=PI*j/18;
        const row=Array.from({length:12},(_,i)=>{
            const v=tau*i/12;
            const radius=(.75+.63*noise(j*.41,4+cos(v))+.17*hash(i,j));
            return [(99+34*radius*cos(v))*cos(a),49+(84+24*radius*cos(v))*sin(a)-9*sin(2*a)+3*sin(7*a),
                35*radius*sin(v)+7*sin(3*a)];
        });
        if(previous)join(b,previous,row,i=>i===0||i===11?moss:i>=4&&i<=7?seaRock:
            noise(j*.5,i)>.43?basalt:ochre);
        // Anchor each tree to the displaced spine, including the sideways bend.
        if(j>3&&j<15&&j%2)scrub(b,row[1],10+6*hash(j,55),j);
        if(j>=9&&j<=12)pine(b,...row[0],[9,19,14,24][j-9]);
        previous=row;
    }
}

export function* seaStacks(add){
    for(const [i,[x,z,angle,group]] of banks.entries()){
        const part=add({keep:.31},b=>b.push().at(x,0,z).ry(angle).fuse(()=>{
            if(i===0)arch(b);
            group.forEach(([u,v,r,h],j)=>{
                const k=i*11+j;
                stack(b,u,v,r,h,k);
                if(h>54){
                    stack(b,u+.23*r,v+.69*r,.32*r,(.32+.48*noise(k,4))*h,k+73);
                    stack(b,u-.56*r,v+.64*r,.42*r,.16*h,k+22);
                    stack(b,u-.86*r,v+1.05*r,.2*r,.085*h,k+44);
                }
            });
        }).pop());
        part.reflect=true;
        yield;
    }
}
