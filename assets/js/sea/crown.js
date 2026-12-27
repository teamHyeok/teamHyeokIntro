// The observatory floats on a crescent-shaped keel. All the instruments,
// including the inclined orbit around the pole star, share the palace mesh.
const { PI, sin, cos }=Math;
const turn=2*PI;
const midnight='#1d2547', teal='#147989', jade='#19a79c', pearl='#fff0c6';
const copper='#bb6d3d', brass=[1.48,.88,.29], gold=[2.13,1.39,.4];
const sun=[2.65,2.26,1.36], ice=[.73,2.34,2.45];

function compass(b,x,y,z,r) {
    b.push().at(x,y,z).sc(r);
    const rose=Array.from({length:16},(_,i)=>{
        const a=i*PI/8, d=i%2 ? .19 : i%4 ? .48 : 1;
        return [d*cos(a),d*sin(a)];
    });
    b.col(gold).slab(rose,.11);
    b.col(sun).ball(0,0,0,.24,.24,.24,8);
    b.pop();
}

function meridian(b) {
    // Leave the bottom open so the two arcs end behind the outer turrets.
    b.push().at(0,325,34);
    const start=-.61, sweep=PI-2*start;
    const arc=(r,w,z,c)=>{
        b.col(c).grid((u,v)=>{
            const a=start+sweep*u, d=r-w*v;
            return [d*cos(a),d*sin(a),z];
        },72,1);
    };
    b.fuse(()=>{
        arc(108,6,0,copper);
        arc(107,3,-.55,gold);
        arc(95,2,-.5,sun);
    });
    for(let i=-10;i<=10;i++){
        b.push().rz(i*PI/15);
        if(i%3===0){
            b.col(brass).slab([[0,87],[5,102],[0,i===0?117:114],[-5,102]],2);
            b.col(i%2?ice:sun).lathe(0,102,-1.4,[[0,-7],[2.8,0],[0,7]],5);
        }else{
            b.col(brass).box(0,99,0,1.65,5,1.4);
        }
        b.pop();
    }
    b.pop();

    b.push().at(0,386,0);
    b.col(brass).ring(0,0,0,21,1.4,0,turn,32,5);
    b.push().rz(.42).rx(1.26);
    b.col(gold).ring(0,0,0,33,1.2,0,turn,36,4);
    b.col(ice).ball(-33,0,0,3.8,3.8,3.8,8);
    b.pop();
    compass(b,0,0,-2,17);
    b.pop();
}

function keel(b) {
    b.push().sc(1,1,.45);
    b.col(midnight).lathe(0,0,0,[[0,221],[19,236],[67,246],[98,254],[108,262]],24);
    b.col(teal).lathe(0,0,0,[[17,234],[51,240],[73,247]],24);
    b.col(gold).cyl(0,247,0,73,2,81,24,false,false);
    b.col(brass).cyl(0,254,0,99,4,107,24,false,false);
    b.col(pearl).cyl(0,258,0,107,5,108,24,false,false);
    b.col(gold).cyl(0,263,0,109,2,109,24);
    b.pop();
    b.col(ice).lathe(0,226,0,[[0,-16],[7,1],[0,12]],8);
    for(const s of [-1,1]){
        // The pinions sweep up and away from the neighbouring islands.
        b.push().ry(s===1?0:PI);
        for(let i=0;i<3;i++){
            b.push().at(0,-7*i,0);
            const x=148-7*i, y=315-12*i;
            b.col(i===1?teal:pearl).slab([[70,262],[108,270],[x-10,y-21],[x,y],[112,279],[86,273]],6-1.6*i);
            b.col(brass).tube([[86,273,0],[112,279,0],[x,y,0]],1.65,5);
            b.pop();
        }
        b.pop();
        for(const x of [34,59,82]){
            const y=226+x*.23;
            b.col(brass).cyl(s*x,y,0,1.35,256-y,5.5,6);
            b.col(ice).lathe(s*x,y,0,[[0,-9],[3,0],[0,4]],6);
        }
    }
}

// Stained glass with dark mullions. The narrow pointed light and its
// surround use one outline, keeping the arcade legible from the water.
function windowLight(b,x,y,z,w,h,c) {
    b.fuse(()=>{
        for(const k of [0,1]){
            const r=w*(k ? .28 : .5), f=z-.18-k*.22, a=y+h*(k ? .65 : .74);
            b.col(k?c:midnight).quad([x+r,y,f],[x-r,y,f],[x-r,a,f],[x+r,a,f]);
            const n=[0,0,-1];
            b.tri([[x+r,a,f],[x-r,a,f],[x,y+h*(k ? .84 : 1),f]],[n,n,n]);
        }
    });
}

function tower(b,x,z,r,h,main=false) {
    const sides=main?16:8, cap=main?34:r*2.5;
    b.push().at(x,265,z);
    b.col(pearl).cyl(0,0,0,r,h,r,sides,false,false);
    for(let i=0;i<sides;i++){
        b.push().ry(turn*(i+.5)/sides);
        const face=-r*cos(PI/sides), w=1.5*r*sin(PI/sides);
        windowLight(b,0,h*.48,face,w,h*.41,main?ice:gold);
        windowLight(b,0,h*.08,face,w,h*.28,gold);
        b.pop();
    }
    b.col(brass).cyl(0,h*.38,0,r*1.04,2,r*1.04,sides,false,false);
    b.col(midnight).lathe(0,h,0,[[r,-4],[r*1.16,-1.5],[r*1.16,0]],sides);
    b.col(gold).cyl(0,h,0,r*1.16,2,r*1.17,sides,true,false);
    const profile=main ? [[1.1,0],[1.06,.31],[.87,.58],[.54,.78],[.17,1]]
        : [[1.16,0],[.67,.26],[.33,.56],[.09,1]];
    const ribs=profile.map(([u,v])=>[u*r,h+2+v*cap]);
    b.col(main?jade:teal).lathe(0,0,0,ribs,sides);
    b.fuse(()=>{
        for(let i=0;i<sides;i+=2){
            const a=turn*i/sides;
            b.col(brass).tube(ribs.map(([d,y])=>[d*cos(a),y,d*sin(a)]),main ? 1.1 : .65,4);
        }
    });
    const top=h+2+cap;
    b.col(brass).cyl(0,top-.5,0,r*.22,main?8:11,.68,6);
    if(!main){
        b.col(sun).lathe(0,top+6,0,[[0,-3],[2.1,0],[0,4]],6);
        if(r>10){
            b.push().at(0,top+10,0);
            b.col('#e23847').slab([[0,-8],[11,-7],[24,-10],[18,-5],[24,-2],[11,1],[0,0]],.8);
            b.pop();
        }
    }
    b.pop();
}

function entrance(b) {
    b.push().at(0,265,-31);
    b.col(midnight).box(0,0,0,24,21,14);
    b.col(teal).slab([[-13,21],[13,21],[0,31]],15);
    b.col(brass).tube([[-14,20,-8],[0,31,-8],[14,20,-8]],1.3,5);
    compass(b,0,24,-8.3,4.5);
    for(const s of [-1,1]){
        b.col(pearl).cyl(s*10,0,-7,1.65,20,1.35,6);
        b.col(brass).cyl(s*10,19,-7,1.35,2,2.3,6);
    }
    b.col(gold).ring(0,13,-7.5,6.4,1,0,PI,16,4);
    b.col(ice).box(0,3,-7,10,10,1);
    b.col(ice).grid((u,v)=>[u*10-5,13+v*Math.sqrt(26-(u*10-5)**2),-7.5],10,1);
    b.col(brass).box(0,3,-8,1,16,1);
    for(let i=0;i<3;i++)b.col(i%2?brass:pearl).box(0,i,-10+i,19-2*i,1,6);
    b.pop();
}

export function crown(b,hz) {
    b.push().at(0,0,hz+140);
    meridian(b);
    keel(b);
    b.col('#dc9561').box(0,265,0,182,23,24);
    b.col(teal).roof(0,288,0,184,10,27);
    b.col(brass).box(0,287,0,184,2,27);
    for(const s of [-1,1]){
        for(let i=0;i<4;i++)windowLight(b,s*(68+5*i),268,-12,4.2,15,gold);
        tower(b,s*94,0,8.8,22);
        tower(b,s*54,0,12.4,49);
        tower(b,s*32,-22,8,31);
        b.push().at(s*54,297,-14);
        b.col(brass).box(0,0,0,14,1.5,1.6);
        b.col('#bd2142').slab([[-6,-31],[0,-25],[6,-31],[6,0],[-6,0]],1);
        compass(b,0,-10,-.8,5);
        b.pop();
    }
    tower(b,0,-2,28,57,true);
    entrance(b);
    b.pop();
}
