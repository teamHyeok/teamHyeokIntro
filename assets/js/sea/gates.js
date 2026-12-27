// The outer wards frame an open passage at water level. Both beacons lean
// visually towards the bay, so the two gates read together from the deck.
const {PI, cos, sin} = Math;
const turn = 2 * PI;
const pearl = '#fff2d2', sand = '#dfab7e', ochre = '#be7144', ink = '#202749';
const teal = '#20747a', gold = [1.47, .87, .26], amber = [2.35, 1.33, .33], white = [3, 2.55, 1.56];

function panel(b,x,y,z,w,h,color) {
    b.col(color).quad([x+w/2,y,z],[x-w/2,y,z],[x-w/2,y+h,z],[x+w/2,y+h,z]);
}

function lancet(b,x,y,z,w,h) {
    b.fuse(()=>{
        for (const [a,k,c] of [[.5,1,ink],[.29,.8,amber]]) {
            const r=w*a, top=y+h*k*.78, f=z-.1*k-(k<1?.15:0), n=[0,0,-1];
            panel(b,x,y,f,2*r,top-y,c);
            b.tri([[x+r,top,f],[x-r,top,f],[x,y+h*k,f]],[n,n,n]);
        }
    });
}

function terraces(b,hz,side) {
    const paints=['#d07754','#ffd79d','#ac665f','#f6c5a6','#f5ac66'];
    for(let row=0;row<3;row++){
        const start=352+row*4, step=14.2, level=6+row*10, z=hz+32+row*17;
        const n=7-row, width=n*step;
        b.col('#946e6c').box(side*(start+width/2),-5,z,width,level+5,18);
        b.col(sand).box(side*(start+width/2),level-1.6,z,width+1,1.6,19);
        for(let i=0;i<n;i++){
            const x=side*(start+step*(i+.5)), k=i*3+row*7+(side<0?2:0);
            const h=7+(k%4)*2.3+row*1.45;
            b.push().at(x,level,z);
            b.col(paints[k%5]).box(0,0,0,13,h,12);
            b.col(k%2?'#ac3542':teal).slab([[-7,h],[7,h],[0,h+5.5]],13);
            b.fuse(()=>{
                for(let j=0;j<h-3;j+=5)for(const dx of [-4,0,4])
                    panel(b,dx,j+1.1,-6.14,1.9,2.9,(dx+j+k)%3?amber:ink);
            });
            b.pop();
        }
    }
    // Raised walk from the last city block to the inner bastion.
    b.col('#795163').box(side*356,-4,hz+19,22,9,13);
    b.col(sand).box(side*356,5,hz+19,22,1.5,14);
    for(let j=0;j<4;j++) {
        const x=side*(346+6*j);
        b.col(ink).box(x,6.5,hz+13,1.2,4,1.2);
        b.col(amber).box(x,10.5,hz+13,1.55,2.3,1.55);
    }
}

// A ring of pale masonry and its gold hood follow the same open intrados.
function arch(b) {
    const opening=18, spring=43, segments=16;
    const arc=(i,r,z)=>[r*cos(i*PI/segments),spring+r*sin(i*PI/segments),z];
    b.fuse(()=>{
        for(let i=0;i<segments;i++){
            const p=arc(i,opening,-9), q=arc(i+1,opening,-9);
            const u=arc(i,opening,9), v=arc(i+1,opening,9);
            b.col(pearl).quad(p,q,[q[0],67,-9],[p[0],67,-9]);
            b.col(sand).quad(v,u,[u[0],67,9],[v[0],67,9]);
            b.col(ochre).quad(q,p,u,v);
            b.col(i%3===1?gold:ochre).quad(arc(i,18,-9.3),arc(i+1,18,-9.3),
                arc(i+1,21,-9.3),arc(i,21,-9.3));
        }
    });
    b.push().at(0,64,-10).col(gold).slab([[0,-6],[4,0],[0,6],[-4,0]],2).pop();
    b.col(ink).box(0,67,0,58,3,23);
    b.col(gold).box(0,70,0,60,1.8,24);
    b.col(pearl).box(0,71.8,0,55,6.2,21);
    for(let x=-15;x<=15;x+=5)lancet(b,x,72.5,-10.5,3,4.8);
}

// A split base allows ships to pass between the piers of the beacon.
function buttress(b,s) {
    const x=s*28;
    b.col('#775068').box(x,-5,3,25,11,31);
    b.col(sand).box(x,6,3,26,1.8,32);
    b.col(pearl).box(x,7.8,0,20,60,20);
    b.col(ochre).box(x,8,-10.3,13,59,.9);
    b.col(pearl).box(x,10,-11,11.5,56,1.4);
    for(const h of [14,44])lancet(b,x,h,-11.7,7.4,18);
    for(const y of [10,36,64]){
        b.col(ink).box(x,y,0,21,2.8,24);
        b.col(gold).box(x,y+2.8,0,21.5,1.25,25);
    }
    b.col(pearl).cyl(x,67,0,10,22,6.8,8);
    b.col(gold).cyl(x,88,0,8.5,2,8.5,8);
    b.col(teal).lathe(x,90,0,[[8.6,0],[6,6],[2,17],[.45,28]],8);
    b.col(gold).cyl(x,116,0,1.6,6,.13,6);
    b.col(amber).lathe(x,119,0,[[0,-3],[2.1,0],[0,3]],6);
    // Swallowtail pennants against the outer shafts.
    b.push().at(x,84,-9.2);
    b.col('#bf2843').slab([[-4,-14],[0,-11],[4,-14],[4,0],[-4,0]],.6);
    b.col(gold).box(0,0,0,10,1.1,1.1);
    b.col(white).slab([[0,-9],[2,-6],[0,-3],[-2,-6]],.93);
    b.pop();
}

function tower(b) {
    // The window panels sit at the actual apothem of each faceted tier.
    const count=10;
    for (const [y,base,tip,h] of [[78,18,13.5,34],[112,13.5,10.8,27]]) {
        b.col(pearl).cyl(0,y,0,base,h,tip,count,false,false);
        for(let i=0;i<count;i++){
            b.push().ry(turn*i/count).at(0,y,-base*cos(PI/count));
            b.rx(Math.atan((base-tip)*cos(PI/count)/h));
            lancet(b,0,4,0,tip*.47,h*.77);
            b.pop();
        }
        b.col(ink).lathe(0,y+h-4,0,[[tip,0],[tip+3,2.3],[tip+3,4]],count);
        b.col(gold).cyl(0,y+h-1.5,0,tip+3.4,1.5,tip+3.4,count,true,false);
    }
    b.col(teal).lathe(0,139,0,[[13.6,0],[12.4,4],[8,9],[4.8,11]],12);
    b.col(ochre).lathe(0,149,0,[[4.8,0],[9,3],[14,4.6],[16,8]],12);
    b.col(gold).cyl(0,157,0,16,2.3,16.4,12,true,false);
}

// Sun wheel with three swept feathers on either side of the brazier.
function flame(b) {
    b.col(gold).ring(0,172,3,19.5,1.35,0,turn,28,5);
    for(let i=-3;i<=3;i++){
        b.push().at(0,172,3).rz(i*PI/6);
        b.col(gold).slab([[-2,19],[0,17],[2,19],[0,24]],2);
        b.pop();
    }
    for(const s of [-1,1])for(let i=0;i<3;i++){
        b.push().at(s*15,155+i*4,-1).ry(s>0?0:PI);
        b.col(i===1?pearl:gold).slab([[0,-2],[11+i*3,0],[19+i*4,10+i*2],[9,5],[0,3]],1.2);
        b.pop();
    }
    b.col(amber).lathe(0,159,0,[[6,0],[10,6],[7.5,13],[4,17],[2.5,21],[0,26]],10);
    b.col(white).lathe(0,159,-5,[[4,0],[6,6],[3.5,11],[0,17]],8);
}

export function gates(b,tier,hz,side) {
    if(tier<6)return;
    terraces(b,hz,side);
    b.push().at(397*side,0,hz+2).ry(.29*side);
    for(const s of [-1,1])buttress(b,s);
    arch(b);
    tower(b);
    flame(b);
    b.pop();
}
