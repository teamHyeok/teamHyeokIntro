// A shop fills one six-metre plot. Local +Z looks out to the promenade.
// All the display goods and hardware are part of the same static mesh.
const { PI, sin, cos }=Math;
const walnut='#552c2a', oak='#a75432', pine='#da8950', gilt='#ffbd60';
const cream='#ffebba', ink='#2d1f35', glow=[2.4,1.45,.52], light=[2.52,2.02,.98];
const colors=['#ca3944','#147873','#2f5685','#d17727','#76406d','#527b4c','#af354b'];
const walls=['#f7b772','#e77757','#ffe7ad','#eba2a0','#85cac2','#ffc084','#bc93b7'];
const roofs=['#913b3d','#30416a','#27737b','#af4837','#473554'];

function panel(b,x,y,z,w,h,c) {
    const l=x-w/2,r=x+w/2;
    b.col(c).quad([l,y,z],[r,y,z],[r,y+h,z],[l,y+h,z]);
}

// Shallow segmental arch. The cap and curved moulding share a spring line.
function arch(b,x,y,z,w,h,c) {
    const r=w/2, rise=w*.28, top=y+h-rise;
    b.push().at(x,top,z).fuse(()=>{
        panel(b,0,rise-h,0,w,h-rise,c);
        b.col(c).grid((u,v)=>{
            const t=(u-.5)*PI;
            return [r*sin(t),v*(.002+rise*cos(t)),0];
        },10,1);
    });
    b.col(walnut).grid((u,v)=>{
        const t=u*PI, d=(v-.5)*.078;
        return [(r+d)*cos(t),(rise+d)*sin(t),.014];
    },10,1);
    b.pop();
}

function panes(b,x,y,z,w,h) {
    b.push().at(x,y,z);
    arch(b,0,0,0,w,h,glow);
    b.fuse(()=>{
        for(const s of [-1,1])panel(b,s*w*.5,0,.014,.078,h-w*.28,walnut);
        panel(b,0,.02,.019,.05,h-.02,walnut);
        for(const f of [.32,.68])panel(b,0,h*f,.02,w,.05,walnut);
        panel(b,-w*.42,.05,.011,.04,h*.66,light);
    });
    b.col(pine).box(0,-.09,.024,w+.18,.1,.12);
    b.pop();
}

export function jamb(b,x=0) {
    b.push().at(x,0,0);
    b.col(walnut).box(0,0,-.23,1.71,3.03,.52);
    arch(b,0,.09,.043,1.5,2.68,pine);
    b.col('#ad8169').box(0,0,.2,1.58,.14,.53);
    b.col(cream).box(0,.14,.15,1.49,.05,.42);
    b.pop();
}
export function doorLeaf(b,index) {
    const c=colors[index%7];
    b.push();
    arch(b,0,.1,.06,1.33,2.54,c);
    panes(b,0,1.06,.084,1.04,1.39);
    for(const s of [-1,1]){
        panel(b,s*.29,.26,.084,.46,.67,walnut);
        panel(b,s*.29,.31,.091,.37,.57,c);
    }
    b.col(gilt).box(.48,.8,.112,.08,.23,.04);
    b.col(gilt).ball(.48,.96,.17,.081,.081,.081,6);
    b.pop();
}

function basket(b,x,y,z,c) {
    b.push().at(x,y,z);
    b.col('#b85439').lathe(0,0,0,[[.12,0],[.19,.28],[.21,.29],[.21,.34]],7);
    b.col(gilt).cyl(0,.22,0,.18,.032,.19,7,false,false);
    b.fuse(()=>{
        for(let j=0;j<8;j++){
            const a=PI*j/4;
            b.col(j%2?'#33936b':'#72ad51').grid((u,v)=>{
                const d=.32*v,t=(u-.5)*(.015+.16*sin(PI*v));
                return [d*cos(a)-t*sin(a),.3+.25*sin(v*2.75)+.12*(j%3)*v,d*sin(a)+t*cos(a)];
            },1,3);
        }
        for(let i=-1;i<=1;i++){
            b.col(i?c:cream).ball(i*.118,.54-.046*i*i,.048,.083,.091,.087,4);
            b.col(glow).ball(i*.118,.54-.046*i*i,.12,.036,.036,.024,4);
        }
    });
    b.pop();
}

function goods(b,i,type) {
    const c=colors[(3*i+type)%7];
    if(type===0){
        b.col('#d27734').ball(0,.108,0,.234,.12,.16,7);
        for(let k=-1;k<=1;k++){
            b.push().at(k*.112,.193-k*k*.019,.019).ry(-.33);
            b.col('#ffdb8a').ball(0,0,0,.026,.035,.124,4).pop();
        }
    }else if(type===1){
        for(let j=0;j<3;j++){
            const h=.31+.056*((j+i)%4),x=(j-1)*.132;
            b.col(colors[(j+i)%7]).box(x,0,0,.126,h,.24);
            for(const y of [.052,h-.09])panel(b,x,y,.123,.11,.026,gilt);
        }
    }else if(type===2){
        b.col(c).lathe(0,0,0,[[.107,0],[.135,.06],[.135,.21],[.056,.3],[.056,.38]],7);
        b.col(cream).cyl(0,.09,0,.139,.09,.139,7,false,false);
        b.col(gilt).cyl(0,.36,0,.079,.075,.077,6,true,false);
    }else if(type===3){
        b.col(oak).cyl(0,0,0,.16,.105,.22,7,true,false);
        for(const j of [-1,0,1])b.col(i%2?'#ff9730':'#e33d3d').ball(j*.112,j?.155:.256,0,.104,.108,.104,5);
    }else{
        b.col(cream).lathe(0,0,0,[[.12,0],[.144,.1],[.18,.22],[0,.22]],8);
        b.col(c).cyl(0,.12,0,.157,.035,.166,8,false,false);
        b.col(c).ring(.17,.14,0,.061,.023,0,PI*2,8,4);
    }
}

function display(b,x,w,index) {
    b.push().at(x,0,0);
    b.col(walnut).box(0,0,-.07,w,.8,.78);
    b.col(oak).box(0,.05,.327,w-.12,.65,.08);
    for(let i=-1;i<=1;i++){
        const dx=i*w*.31;
        panel(b,dx,.15,.372,w*.27,.48,walnut);
        panel(b,dx,.18,.382,w*.27-.06,.42,colors[index%7]);
        b.push().at(dx,.39,.394).rz(PI*.25).col(gilt).box(0,-.065,0,.13,.13,.02).pop();
    }
    b.col(pine).box(0,.76,-.035,w+.04,.092,.93);
    b.col(gilt).box(0,.808,.435,w,.03,.022);
    const n=Math.max(2,Math.floor(w/1.05));
    for(let j=0;j<n;j++)panes(b,((j+.5)/n-.5)*w,.88,-.36,w/n-.15,1.64);
    b.col(walnut).box(0,1.36,-.137,w,.079,.478);
    b.col(gilt).box(0,1.398,.1,w,.043,.033);
    for(const row of [0,1]){
        const count=Math.floor((w-.18)/(row ? .59 : .49));
        for(let i=0;i<count;i++){
            b.push().at(((i+.5)/count-.5)*(w-.16),row?1.44:.852,row?-.101:.18);
            b.fuse(()=>goods(b,i+index,(index+row)%5));
            b.pop();
        }
    }
    b.pop();
}

function awning(b,x,w,c) {
    b.push().at(x,0,0);
    const n=2*Math.floor(w/.73)+1;
    b.fuse(()=>{
        for(let j=0;j<n;j++){
            const l=w*(j/n-.5),d=w/n;
            b.col(j%2?cream:c).grid((u,v)=>[l+u*d,3.01-.67*v+.258*v*v,.063+1.1*v],1,5);
            b.grid((u,v)=>[l+u*d,2.598-v*(.113+.119*sin(PI*u)),1.163],6,1);
            b.col(gilt).grid((u,v)=>[l+u*d,2.485-.119*sin(PI*u)+v*.025,1.172],6,1);
        }
    });
    for(const s of [-1,1]){
        const a=s*(w/2-.058);
        b.col(walnut).tube([[a,2.33,0],[a,2.59,1.13]],.035,4);
    }
    b.pop();
}

function lantern(b,x) {
    b.push().at(x,2.18,.34);
    b.col(ink).tube([[0,.32,-.34],[0,.49,-.19],[0,.49,0],[0,.29,0]],.036,5);
    b.col(walnut).lathe(0,0,0,[[.15,-.18],[.194,-.11],[.186,-.076]],6);
    b.col(light).cyl(0,-.08,0,.177,.271,.206,6,false,false);
    for(const s of [-1,1])b.col(gilt).box(s*.09,-.08,.17,.021,.271,.042);
    b.col(ink).lathe(0,0,0,[[.211,.19],[.234,.223],[.064,.33]],6);
    b.col(glow).ball(0,-.19,0,.065,.07,.065,4);
    b.pop();
}

function nameplate(b) {
    b.fuse(()=>{
        b.col(walnut).box(0,3.046,.043,3.79,.935,.144);
        panel(b,0,3.101,.12,3.6,.82,gilt);
        panel(b,0,3.132,.132,3.54,.758,'#241d36');
        for(const s of [-1,1]){
            b.push().at(s*1.86,3.51,.07).rz(PI/4);
            b.col(walnut).box(0,-.252,0,.504,.504,.14);
            b.col(gilt).box(0,-.17,.07,.34,.34,.04);
            b.col(ink).box(0,-.126,.099,.252,.252,.034);
            b.col(glow).ball(0,0,.139,.06,.06,.054,4).pop();
        }
    });
}

function bracket(b,x) {
    b.push().at(x,3.31,0).ry(-PI/2);
    b.col(ink).tube([[0,.19,0],[.34,.49,0],[1.16,.49,0],[1.16,.37,0]],.039,4);
    b.col(gilt).ball(1.16,.355,0,.074,.074,.074,5);
    b.pop();
}

export function hangingSign(b,index){
    const c=colors[index%7];
    b.push().ry(-PI/2).at(0,-.49,0);
    for(const dx of [-.238,.238])b.col(gilt).box(dx,.18,0,.031,.32,.031);
    b.col(gilt).slab([[-.382,-.16],[0,-.334],[.382,-.16],[.382,.202],[-.382,.202]],.113);
    b.col(c).slab([[-.342,-.134],[0,-.28],[.342,-.134],[.342,.168],[-.342,.168]],.134);
    b.col(light).slab([[0,-.22],[.042,-.085],[.212,-.036],[.042,.011],[0,.111],[-.042,.011],[-.212,-.036],[-.042,-.085]],.157);
    b.pop();
}

// Cascades of leaves catch light along the two outer beams. Use folded
// pairs of facets instead of spheres to keep their silhouette irregular.
function ivy(b,x,y,n) {
    b.push().at(x,y,.15);
    b.fuse(()=>{
        for(let i=0;i<n;i++){
            const a=.084*sin(i*.86), h=-i*.107, d=.073+.037*cos(i*2.1);
            for(const s of [-1,1]){
                const l=s*(.22+.048*cos(i*1.41+s)), z=.024*sin(i+s);
                b.col((i+s)%3 ? '#287452':'#589849')
                    .quad([a,h,z],[a+l*.72,h+.021,z+.015],[a+l,h-.18,z],[a+l*.35,h-.124,z+.071]);
            }
            if(i%4===0)b.col(i%8?'#ff6f87':cream).ball(a+d,h-.075,.102,.068,.075,.062,4);
        }
    });
    b.pop();
}

function upstairs(b,h,c,index) {
    const count=index%3===1?4:3, width=5.7/count;
    for(let j=0;j<count;j++){
        const x=((j+.5)-count/2)*width;
        const w=count===4 ? .78 : .95;
        panes(b,x,4.35,.045,w,Math.min(1.84,h-4.55));
        for(const s of [-1,1]){
            const ox=x+(w/2+.165)*s;
            panel(b,ox,4.33,.02,.213,1.2,c);
            for(let i=0;i<4;i++)panel(b,ox,4.41+.286*i,.03,.222,.033,walnut);
        }
        if(h>6.63){
            b.col(walnut).box(x,h-.55,.04,width,.096,.113);
            for(const s of [-1,1]){
                b.push().at(x,h-.516,.04).rz(s*.855);
                b.col(oak).box(0,0,0,.082,.692,.095).pop();
            }
        }
        if((j+index)%2===0){
            b.col(walnut).box(x,4.12,.155,1.19,.216,.34);
            b.col(pine).box(x,4.28,.165,1.25,.069,.37);
            b.fuse(()=>{
                for(let i=-3;i<=3;i++){
                    const dx=x+.159*i, y=4.363+(i*i%3)*.054;
                    b.col(i%2?'#529040':'#318461').ball(dx,y,.22,.142,.112,.139,4);
                    b.col(i%3?'#ff7397':cream).ball(dx,y+.035,.325,.081,.076,.062,4);
                }
            });
        }
    }
    ivy(b,2.63,h-.11,10+index%11);
    ivy(b,-2.63,h-.11,14+index%7);
}

function roof(b,h,rise,c,index) {
    b.push().at(0,h,0);
    b.col(c).roof(0,0,-1.315,5.998,rise,3.36);
    b.col(walnut).box(0,-.114,.112,5.98,.123,.49);
    b.col(pine).box(0,.007,.348,5.99,.066,.053);
    for(let i=1;i<=6;i++)b.col(i%2?walnut:c).box(0,rise*i/7-.025,.382-1.68*i/7,5.987,.04,.057);
    b.col(oak).box(0,rise-.058,-1.315,5.984,.138,.16);
    const n=index%2?2:1;
    for(let j=0;j<n;j++){
        b.push().at((j-(n-1)/2)*2.67,0,.24);
        b.col(cream).box(0,0,-.49,1.26,.94,1);
        b.col(c).grid((u,v)=>[.751*cos(u*PI),.94+.52*sin(u*PI),.174-1.31*v],12,1);
        b.col(cream).grid((u,v)=>[.63*sin((u-.5)*PI),.94+(.01+.5*sin(PI*u))*v,.011],10,1);
        b.col(pine).tube(Array.from({length:13},(_,i)=>[.751*cos(i*PI/12),.94+.52*sin(i*PI/12),.17]),.066,5);
        panes(b,0,.18,.017,.78,1.04);
        b.pop();
    }
    const x=index%2?-2.16:1.95, top=index===0?8.45-h:rise+.43;
    b.col('#a64f40').box(x,.21,-1.75,.55,top-.21,.51);
    for(let j=0;j<3;j++)b.col(cream).box(x,top-.72+.23*j,-1.75,.561,.042,.523);
    b.col(walnut).box(x,top-.17,-1.75,.69,.17,.65);
    b.pop();
}

export function shop(b,index) {
    const c=colors[index%7], wall=walls[(index*3)%7];
    const h=6.11+(index*3%5)*.255, rise=1.72+(index%4)*.21;
    const s=index%2?-1:1;
    b.col(ink).box(0,0,-1.694,5.78,3.08,2.607);
    b.col(wall).box(0,3.01,-1.498,5.78,h-3.01,2.997);
    for(const k of [-1,1]){
        b.col(walnut).box(2.808*k,0,-.155,.225,h,.53);
        b.push().at(2.878*k,0,-1.51).ry(k*PI/2);
        b.col(wall).box(0,0,-.055,2.958,3.05,.135);
        for(const y of [1,4.31]){
            for(const j of [-1,1])panes(b,j*.624,y,.035,.784,1.35);
        }
        for(const y of [.08,3.01,3.89])b.col(walnut).box(0,y,.046,2.948,.146,.09);
        b.pop();
    }
    for(const y of [3,3.92])b.col(walnut).box(0,y,-.037,5.94,.113,.295);
    jamb(b,s*1.846);
    display(b,-s*.855,3.65,index);
    awning(b,-s*.855,3.77,c);
    lantern(b,s*2.735);
    bracket(b,-s*2.67);
    basket(b,-s*2.641,0,.221,colors[(index+3)%7]);
    upstairs(b,h,c,index);
    roof(b,h,rise,roofs[(index*3)%5],index);
    nameplate(b);
}
