// The merchant basins are part of the harbour mesh. All coordinates here
// are relative to the waterline and the front of the central quay.
const oak = '#754335', spar = '#482c3b', gold = '#ffc65a', ivory = '#ffefc8';
const wine = '#b31e47', blue = '#193e65', lamp = [2.6, 1.35, .34];
const stay = (b, a, c, radius = .09, color = spar) => b.col(color).tube([a, c], radius, 4);

function roof(b,x,y,z,w,h,d) {
    b.push().at(x,y,z).ry(Math.PI/2).slab([[-d/2,0],[d/2,0],[0,h]],w).pop();
}

function pennant(b,x,h,color) {
    b.col(color).grid((u,v)=>[
        x - u * 8, h + Math.sin(u * 7) * .55 - v * (2.5 - 2*u),
        Math.sin(u * 5) * .67
    ], 6, 1);
}

function canvas(b,x,y,w,h,cloth,band) {
    // Half-furled courses bow forward between the yards, with a scalloped foot.
    stay(b,[x-w*.55,y,0],[x+w*.55,y,0],.22);
    const surface=(u,v,offset=0)=>{
        const billow=Math.sin(v*Math.PI), hem=Math.sin(u*Math.PI);
        return [x+(u-.5)*w*(1+v*.1), y-v*h+hem*v*.98,
            -.24-h*.21*billow-.64*hem*v-offset];
    };
    b.fuse(()=>{
        function piece(lo,hi,rows,color) {
            b.col(color).grid((u,t)=>surface(u,lo+(hi-lo)*t),6,rows);
        }
        piece(0,.82,4,cloth);
        piece(.82,.91,1,band);
        piece(.91,1,1,cloth);
        // The leading ship's compass follows the curvature of the mainsail.
        if(w>=15) {
            const points=[[.27,0],[.064,.064],[0,.305],[-.064,.064],[-.27,0],[-.064,-.064],[0,-.305],[.064,-.064]];
            points.forEach(([x0,y0],i)=>{
                const [x1,y1]=points[(i+1)%points.length];
                b.col(i%2?band:gold).grid((r,t)=>{
                    const a=.002+.998*r;
                    return surface(.5+a*(x0+(x1-x0)*t),.415+a*(y0+(y1-y0)*t),.17);
                },3,1);
            });
        }
    });
}

function mast(b,x,height,size,cloth,trim,topsail) {
    b.col(spar).cyl(x,5,0,.48,height-5,.16,6,false,false);
    pennant(b,x,height,trim);
    let top=height-3.8;
    if (topsail) {
        canvas(b,x,top,size*.59,6,trim,gold);
        top-=7;
    }
    canvas(b,x,top,size*.78,8.3,cloth,trim);
    top-=10;
    b.col(oak).cyl(x,top+.6,0,.68,1.25,1.48,8);
    b.col(gold).cyl(x,top+1.8,0,1.58,.35,1.58,8,false,false);
    canvas(b,x,top,size,top-8.7,cloth,trim);
    for (const side of [-1,1]) {
        stay(b,[x,top+.7,0],[x+side*3.2,5,-4.7]);
        stay(b,[x,top+.7,0],[x+side*3.2,5,4.7]);
    }
}

function merchant(b,x,z,yaw,scale,cloth,trim) {
    b.push().at(x,0,z).ry(yaw).sc(scale);
    // Stations: longitudinal position, half-beam at the rail, deck sheer.
    const stations=[[-21,3.6,7.7],[-16,5,7],[-10,5.6,5],[0,5.8,4.8],
        [10,5.3,5],[16,3.9,6.2],[21,.38,8.7]];
    const layers=[[-2,.53], [1,.9], [1.36,.96], [3.6,1.01], [4,1.02], [4.6,1], [5,1]];
    const paint=['#802d2e',gold,blue,gold,oak,gold];
    function point(i,k,side) {
        const [u,r,h]=stations[i], [v,f]=layers[k];
        const y=v+Math.max(0,v/5)*(h-5);
        return [u*(.92+.08*Math.min(1,(v+2)/5)),y,side*r*f];
    }
    b.fuse(()=>{
        for(let i=0;i<stations.length-1;i++) {
            for(const side of [-1,1]) for(let k=0;k<paint.length;k++) {
                const a=side>0?i:i+1, c=side>0?i+1:i;
                b.col(paint[k]).quad(point(a,k,side),point(c,k,side),point(c,k+1,side),point(a,k+1,side));
            }
            b.col(oak).quad(point(i,6,1),point(i+1,6,1),point(i+1,6,-1),point(i,6,-1));
        }
        for(const i of [0,6]) for(let k=0;k<6;k++){
            const d=i===0?-1:1;
            b.col(paint[k]).quad(point(i,k,d),point(i,k,-d),point(i,k+1,-d),point(i,k+1,d));
        }
    });
    b.col(oak).box(-17,6.3,0,7,4,7.6);
    roof(b.col(blue),-17,10.3,0,8.5,2,9);
    b.col(gold).box(-17,10,0,8.4,.49,8.5);
    for (const s of [-1,1]) {
        for (let i=-19;i<=-15;i+=2) b.col(lamp).box(i,8.15,s*3.85,1.2,1.38,.22);
        for(let i=-12;i<=12;i+=4) b.col(lamp).box(i,2.48,s*(5.8-i*i*.0048),1.05,.73,.38);
        stay(b,[-19,9,s*3.6],[-3,44,0]);
    }
    mast(b,-3,45,15.2,cloth,trim,true);
    mast(b,11,34,10.9,ivory,cloth===wine?wine:trim,false);
    stay(b,[-3,42,0],[11,32,0]);
    stay(b,[15,4.5,0],[28,11.3,0],.39,oak);
    stay(b,[11,32,0],[28,11.3,0]);
    // Fore staysail and triangular mizzen.
    b.col(cloth===wine?'#ffe3ad':ivory).grid((u,v)=>[18+u*(.45+9*v), 23-12*v, -1.4*Math.sin(u*Math.PI)*v],4,2);
    stay(b,[-16,9,0],[-16,30,0],.31);
    stay(b,[-16,29,0],[-3,42,0]);
    b.col(trim).grid((u,v)=>[-16-u*(.5+7*v),28-v*13+u*v*2,-1.6*v*Math.sin(u*Math.PI)],4,2);
    pennant(b,-16,30,trim);
    b.pop();
}

function crane(b,x,z,turn,scale) {
    b.push().at(x,2.75,z).ry(turn).sc(scale);
    b.col(spar).cyl(0,0,0,4,2,3.8,8);
    for (const s of [-1,1]) {
        for (const d of [-1,1]) stay(b,[s*3,1,d*2.5],[s*1.1,22,d*1.1],.73,oak);
        for(let n=0;n<3;n++) {
            const a=3-n*.6;
            stay(b,[-s*a,n*7+1,s*a*.8],[s*(a-.6),n*7+8,s*(a-.6)*.8],.35,gold);
        }
    }
    b.col(spar).box(0,20,0,8,.8,6);
    b.col('#e8a34f').box(0,20.8,0,5.2,4.7,4.8);
    b.col(lamp).box(0,22.1,-2.4,3.8,2.4,.21);
    roof(b.col(blue),0,25.5,0,7,2.8,6);
    stay(b,[0,21,0],[0,34,0],.57);
    for(const s of [-1,1]){
        stay(b,[-6,17,s],[15,29,s],.57,oak);
        stay(b,[-6,17,s],[0,34,0],.16);
        stay(b,[15,29,s],[0,34,0],.16);
        stay(b,[15,29,s],[15,12,s],.13);
    }
    b.col(spar).box(-6,15,0,4,4.8,4);
    b.col('#e2924c').box(15,8,0,4,4,4);
    b.col(gold).box(15,10.7,0,4.2,.47,4.2);
    pennant(b,0,34,wine);
    b.pop();
}

// Pigmented plaster, a dark timber truss and an illuminated loading bay.
function shed(b,x,color) {
    b.push().at(x,2.75,10.4);
    b.col(color).box(0,0,0,17.5,9.3,11.4);
    b.col(spar).box(0,9.2,0,18.8,.58,12.2);
    roof(b.col('#b74739'),0,9.78,0,19.3,4.3,12.9);
    b.col('#e58353').box(0,13.88,0,19.5,.53,.74);
    for (const side of [-1,1]) {
        b.col(oak).box(side*8.1,0,-5.85,.92,9.3,.57);
        b.col(spar).box(side*5.55,2.45,-5.78,2.6,4,.52);
        b.col(lamp).box(side*5.55,2.8,-6.1,1.9,3.3,.2);
        stay(b,[side*8,7,-6],[side*3.3,8.8,-6],.32);
    }
    b.col(spar).box(0,0,-5.85,7,6.7,.67);
    b.col(oak).box(0,0,-6.3,5.9,5.95,.42);
    for(let i=-1;i<=1;i++) b.col(lamp).box(i*1.7,4.7,-6.54,1.35,1.06,.16);
    roof(b.col(blue),0,6.6,-6.7,8.1,1.5,3.6);
    b.pop();
}

function quay(b,side,end) {
    const centre=side*(112+end)/2;
    b.col('#7b5560').box(centre,-3,6,end-112,5.5,23);
    b.col('#c38a61').box(centre,2.5,6,end-112,.5,23);
    for(let x=114;x<end;x+=9) {
        b.col(oak).box(side*x,-2,-5.6,1.3,6.2,1.3);
        b.col(lamp).box(side*x,4.2,-5.6,1.23,1.33,1.23);
        roof(b.col(spar),side*x,5.53,-5.6,1.9,.78,1.9);
    }
}

export function shipyards(b,tier,hz) {
    if(tier<3)return;
    b.push().at(0,0,hz);
    quay(b,1,tier===3?175:224);
    shed(b,147,'#ffd6a1');
    crane(b,123,5,.66,.86);
    merchant(b,147,-18,.26,.91,ivory,wine);
    if(tier>=4) {
        quay(b,-1,224);
        shed(b,184,'#db9271');
        shed(b,-150,'#f0aa6c');
        shed(b,-184,'#e98766');
        shed(b,-203,'#f2ce9f');
        crane(b,-128,6,2.53,.82);
        crane(b,205,5,.83,1.02);
        merchant(b,-199,-16,-.32,1.04,wine,ivory);
    }
    if(tier>=5) {
        merchant(b,196,-19,.35,.74,ivory,blue);
        crane(b,-215,1.2,.56,1.19);
        crane(b,169,5,2.67,1.02);
    }
    b.pop();
}
