// The harbour's high terrace. The sea faces the negative Z side of the town.
// Everything, including the brass instruments, is baked into the town mesh.
const {PI, sin, cos} = Math;
const tau = PI * 2;
const stone = '#ffe1bc', warm = '#e1aa85', copper = '#a4503f', ink = '#28203f';
const slate = '#23345e', verdigris = '#248888', brass = '#e7994c';
const lit = [2.12, 1.59, .67], gold = [1.67, 1.05, .34], sun = [2.6, 2.16, 1.3];

// A lancet cut into the facade. Put the recess and the glass on the same
// ink layer so even the smallest windows still read at sea.
function light(b, x, y, z, w, h) {
    function pane(depth, width, height, colour) {
        const l=x-width/2, r=x+width/2, a=y+height*.76;
        b.col(colour).quad([r,y,depth],[l,y,depth],[l,a,depth],[r,a,depth]);
        const n=[0,0,-1];
        b.tri([[r,a,depth],[l,a,depth],[x,y+height,depth]],[n,n,n]);
    }
    b.fuse(()=>{
        pane(z-.05,w,h,ink);
        pane(z-.12,w*.62,h*.82,lit);
    });
}

function star(b, y, radius) {
    const p = Array.from({length:16}, (_,i)=>{
        const r = i%2 ? radius*.24 : i%4 ? radius*.48 : radius;
        return [r*cos(i*PI/8),r*sin(i*PI/8)];
    });
    b.push().at(0,y,0).col(gold).slab(p, .8);
    b.col(sun).ball(0,0,0,radius*.28,radius*.28,radius*.28,8).pop();
}

function clock(b, y, z, radius) {
    // Face the dial out to sea, with its hands held at ten past ten.
    b.push().at(0,y,z).ry(PI).sc(radius);
    b.col(ink).rx(PI/2).cyl(0,-.12,0,1,.23,1,28,true,false);
    b.col([1.57,1.45,1.09]).cyl(0,.11,0,.85,.05,.85,28,true,false).rx(-PI/2);
    b.col(gold).ring(0,0,.13,.93,.062,0,tau,28,4);
    b.fuse(()=>{
        for(let i=0;i<12;i++) {
            const h=i%3 ? .103 : .18;
            b.push().rz(i*PI/6).col(ink).box(0,.81-h,.17,.066,h,.025).pop();
        }
        b.col(ink).push().rz(PI/3-PI/36).box(0,-.07,.205,.125,.65,.036).pop();
        b.push().rz(-PI/3).box(0,-.07,.24,.095,.8,.036).pop();
        b.col(copper).ball(0,0,.27,.13,.13,.09,8);
    });
    b.pop();
}

// Curved copper ribs follow a revolved, flared cupola profile.
function dome(b, y, r, h, ribs) {
    const outline = [[1,0],[.93,.12],[.89,.36],[.74,.65],[.48,.86],[.21,1]]
        .map(([x,z])=>[r*x,z*h]);
    b.col(verdigris).lathe(0,y,0,outline,ribs*2);
    b.fuse(()=>{
        for(let i=0;i<ribs;i++) {
            const a = tau*i/ribs;
            const line = outline.map(([x,z])=>[x*cos(a),y+z,x*sin(a)]);
            b.col(brass).tube(line,r*.026,4);
        }
    });
    b.col(gold).cyl(0,y-.45,0,r,.59,r,ribs*2,false,false);
    b.col(ink).cyl(0,y+h-.1,0,r*.25,.7,r*.19,ribs,true,false);
}

function pinnacles(b, x, z, top, r, round) {
    const y=top-(round?2.7:3.9)*r;
    b.push().at(x,0,z).ry(PI/8);
    b.col(stone).cyl(0,44,0,r*.87,y-44,r*.8,8,false,false);
    b.col(copper).cyl(0,y-r*1.7,0,r*.8,.8,r*.88,8);
    // Facets sit half a segment away from the cylinder's vertices.
    b.push().ry(PI/8);
    for(let i=0;i<8;i++){
        b.ry(PI/4);
        for(let base=y-1.4*r;base>47;base-=r*1.52) {
            const radius = r*(.8+.07*(y-base)/(y-44));
            light(b,0,base,-radius*cos(PI/8),r*.42,r*1.08);
        }
    }
    b.pop();
    b.col(slate).cyl(0,y-.7,0,r*.82,.8,r,8,false,false);
    if(round) dome(b,y,r,1.6*r,8);
    else {
        b.col(slate).lathe(0,y,0,[[r,0],[r*.64,r*.6],[r*.38,r*1.86],[r*.09,r*3.2]],8);
        b.col(gold).cyl(0,y+r*.55,0,r*.71,.48,r*.62,8,false,false);
    }
    b.col(gold).cyl(0,top-1.17*r,0,r*.12,1.17*r,.065,7);
    b.col(sun).ball(0,top-.51*r,0,r*.195,r*.24,r*.195,7);
    b.pop();
}

function wings(b, tier) {
    const small = tier===3, width=small?47:81, eave=[0,0,0,57,68,77][tier];
    b.col(warm).box(0,44,4,width,eave-44,16);
    b.col(slate).roof(0,eave,4,width+1,7,18);
    b.col(brass).box(0,eave+6.7,4,width+1,.65,1);
    for(let y=small?49:46;y<eave-4;y+=8) {
        b.col(stone).box(0,y-1.6,4,width+.5,1.1,17);
        for(let x=small?12:16;x<width/2-1;x+=4) {
            for (const side of [-1,1]) light(b,side*x,y,-4,2.4,5.6);
        }
    }
    for(const s of [-1,1]) {
        const towerHeight = small ? 81 : tier===4 ? 105 : 131;
        pinnacles(b,s*(small?22:37),-2,towerHeight,small?4.6:6.8,false);
        if(!small) {
            pinnacles(b,s*19,-7,tier===4?87:100,5.4,true);
            // A sea-red, swallow-tailed standard for each wing.
            b.push().at(s*28,0,-5);
            b.col('#ad283f').slab([[-2,eave-11],[0,eave-9],[2,eave-11],[2,eave],[-2,eave]],.45);
            b.col(gold).box(0,eave,-.2,5,.42,.7);
            b.at(0,0,-.48);star(b,eave-4,1.7);
            b.pop();
        }
    }
}

// A compass rose suspended in an openwork armillary sphere.
function orrery(b) {
    b.col(brass).cyl(0,130,0,2,7,1.15,12);
    b.push().at(0,148,0);
    b.col(gold).ring(0,0,0,13,.85,0,tau,36,5);
    b.push().rz(.49).ry(1.06).col(brass).ring(0,0,0,13.9,.68,0,tau,32,5).pop();
    b.push().rz(.49).rx(1.29).col(gold).ring(0,0,0,15.8,.65,0,tau,32,5);
    b.col(sun).ball(15.8,0,0,1.54,1.54,1.54,9).pop();
    star(b,0,10);
    for(let i=0;i<4;i++) {
        b.rz(PI/2).col(gold).slab([[-1.45,12],[1.45,12],[0,18]],1.1);
    }
    b.pop();
}

export function citadel(b, tier, hz) {
    if(tier<2) return;
    const [w, h, r, top] = [null,null,[11,66,4.45,77],[17,77,7.25,97],
        [27,98,11.8,132],[30,110,13.4,166]][tier];
    b.push().at(0,0,hz+105);
    if(tier>=3) wings(b,tier);

    // Slightly project the central tower and leave a clear aisle to the dial.
    const d=w*.84, face=-d/2-1;
    b.col(stone).box(0,44,-1,w,h-44,d);
    for(const s of [-1,1]) b.col(warm).box(s*(w/2-.52),44,face,1.25,h-44,.9);
    const cy=h-1.9-r;
    b.col(copper).box(0,cy-r-1.25,-1,w+1.2,.98,d+1.1);
    const rows=tier===2?1:2;
    const count=tier===2?3:5;
    const spacing=(cy-r-3.3-45)/rows;
    for(let j=0;j<rows;j++) {
        for(let i=0;i<count;i++)
            light(b,(i-(count-1)/2)*w/(count+1),45+j*spacing,face,w/(count+1)*.69,spacing*.84);
    }
    if(tier>=4) {
        // Four inlaid compass points frame the clock face.
        for(const side of [-1,1]) for(const y of [-1,1]) {
            b.push().at(side*r*.83,cy+y*r*.81,face-.19);
            b.col(copper).slab([[-1.38,0],[0,-2.2],[1.38,0],[0,2.2]],.5);
            b.col(gold).ball(0,0,-.34,.63,.87,.28,6);
            b.pop();
        }
    }
    clock(b,cy,face-.45,r);
    b.col(ink).box(0,h-1.3,-1,w+1.8,1.5,d+1.8);
    b.col(gold).box(0,h,-1,w+2,.54,d+2);
    b.at(0,0,-1);
    if(tier<4) {
        // The fishing town builds a steep square roof before it has a dome.
        b.push().ry(PI/4).col(slate).cyl(0,h+.5,0,(w+2)*.704,top-h-4,.6,4).pop();
        b.col(brass).cyl(0,top-4,0,.6,4,.08,6);
        b.col(sun).ball(0,top-2,0,.76,.8,.76,7);
    } else {
        const y=tier===4?118:130;
        b.col(copper).cyl(0,h+.5,0,w*.49,2,w*.46,24);
        dome(b,h+2.5,w*.52,y-h-2.5,12);
        if(tier===5) orrery(b);
        else {
            b.col(lit).cyl(0,y+.4,0,2.3,4,2.3,12);
            b.col(slate).cyl(0,y+4.4,0,3.1,3,.67,12);
            b.col(brass).cyl(0,y+7.4,0,.43,4,.3,8);
            star(b,128,4);
        }
    }
    b.pop();
}
