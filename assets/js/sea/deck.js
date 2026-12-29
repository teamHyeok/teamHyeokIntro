import { M, Builder, STRIDE } from './geom.js';

function floorMesh(props){
    // Bake contact shade into the vertices under the props. The rest of
    // the floor still needs only two triangles and the same wood texture.
    const y=2.16,v=z=>.55+(4.92+(z+5.5)*1.55)/32;
    const boards=new Builder().col('#cdc9df').fuse(b=>{
        b.grid((u,t)=>[4.64*(u-.5),y,-5.5+2.4*t],24,12,{
            flip:-1,uv:(u,t)=>[.05+.9*u,v(-5.5+2.4*t)]
        });
        // Sample the compass inlay from the original ship's plank texture.
        b.grid((u,v)=>[(2*u-1)*prowWidth(v),y,prowZ(v)],2,20,{
            uv:(u,v)=>[.5+(2*u-1)*prowWidth(v)*.22,.55+(9.24+(prowZ(v)+8.35)*1.76)/32]
        });
        b.quad([-2.32,y,2.5],[2.32,y,2.5],[2.32,y,-3.1],[-2.32,y,-3.1],
            [.05,v(-3.1),.95,v(2.5)]);
    });
    const a=boards.d;
    function shade(i,m,w,d){
        const x=(a[i]-m[12])/w,z=(a[i+2]-m[14]-.08)/d;
        return Math.max(0,1-x*x-z*z)**2;
    }
    for(let i=0;i<a.length;i+=STRIDE){
        const k=Math.max(shade(i,props.cat,.5,.43),shade(i,props.pc,1.1,.83),
            shade(i,props.tv,.74,.58),shade(i,props.guitar,.36,.48));
        a[i+8]*=1-.86*k;
        a[i+9]*=1-.83*k;
        a[i+10]*=1-.55*k;
    }
    return boards;
}

// A tapered foredeck beyond the instruments. The two viewpoints share
// planks, rails and lamps so the passage between them stays continuous.
const prowWidth=u=>2.32-2.26*u**1.65;
const prowZ=u=>-5.5-5.45*u;
function foredeck(b){
    const gold='#f3bd62',edge='#451d30',iron='#22182a';
    for(const side of [-1,1]){
        const x=u=>side*prowWidth(u), y=u=>2.8+.44*u*u;
        b.col(edge).grid((u,v)=>[x(u),1.76+(y(u)-1.76)*v,prowZ(u)],20,1,{flip:-side});
        for(const [dy,r,color] of [[0,.065,gold],[-.15,.021,gold]]){
            b.col(color).tube(Array.from({length:21},(_,i)=>{
                const u=i/20;
                return [x(u)-side*.012,y(u)+dy,prowZ(u)];
            }),r,6);
        }
        const k=.73,lx=x(k)-side*.04,ly=y(k)+.48,lz=prowZ(k);
        b.col(iron).cyl(lx,ly-.67,lz,.083,.91,.056,8);
        b.col(gold).cyl(lx,ly+.2,lz,.175,.07,.15,8);
        b.col([2.75,1.74,.55]).cyl(lx,ly+.27,lz,.122,.27,.135,8);
        b.col(iron).cyl(lx,ly+.54,lz,.19,.115,.055,8);
        b.col(gold).ball(lx,ly+.67,lz,.045,.065,.045,7);
        for(const dx of [-.11,.11])b.col(iron).cyl(lx+dx,ly+.26,lz+.07,.012,.29,.012,5);
    }
    b.col(gold).cyl(0,2.15,prowZ(1),.09,1.17,.083,8);
}

const pose = (x,y,z,angle=0,s=1) => M.mul(M.mul(M.t(x,y,z),M.ry(angle)),M.s(s,s,s));

// Frame the bow independently of the full ship's mast and rigging.
// As the helm comes into use, lift the eye and look farther down the water.
export function bowFrame(width,height,pilot){
    const portrait=Math.max(0,Math.min(1,(1-width/height)/.54));
    const short=Math.max(0,Math.min(1,(760-height)/360));
    const fov=1.2+.22*portrait+(.1+.07*portrait)*pilot;
    const rest=-.046+.04*portrait-.085*short;
    const tilt=rest+(-.16-rest)*pilot;
    const y=(4.75+.31*portrait)*(1-pilot)+(6.45+.78*portrait-.35*short)*pilot;
    const z=(.83+.2*short)*(1-pilot)-5.5*pilot;
    return {eye:[0,y,z],tilt,fov};
}

// Keep the stern above the controls while the eye rises faster than it
// retreats. Leave room for the moon above the horizon at wide angles.
export function followFrame(out,tall,viewportHeight){
    const d=(tall?75:89)+out*out*192, height=(tall?25:33)+out*out*169;
    const fov=tall?1.14+out*.23:1.05+out*.32;
    const stern=Math.min(.808-out*.046,Math.max(.786,1-108/viewportHeight));
    const down=Math.atan((stern*2-1)*Math.tan(fov/2))-Math.atan2(height,d-15);
    return {d,height,fov,down};
}

// Sweep around the sail while passing the rigging. Delay the climb when
// looking along the keel so the camera stays below the yard until clear.
export function cameraPath(u,yaw,tall,compact){
    if(u<=0)return {boom:0,lift:0,side:0};
    if(u>=1)return {boom:1,lift:1,side:0};
    const arm=u*u*(3-2*u);
    const boom=compact?arm:arm*(.54+.46*arm);
    const along=Math.cos(yaw)**2;
    const side=Math.sin(Math.PI*u**.74)**2*(tall?12:10);
    return {boom,lift:boom**(.86+along),side};
}

// Keep a single copy of the interactive meshes. Only their local poses
// change between the compact bow and the complete ship.
export function fitDeck(W,R){
    // Separate, legible textures for the small screens seen from the bow.
    function display(w,h){
        const src=document.createElement('canvas');
        src.width=w;src.height=h;
        const g=src.getContext('2d'),texture=R.texture(src);
        g.textAlign='center';
        return {texture,paint(bg,fg,rows){
            g.fillStyle=bg;g.fillRect(0,0,w,h);g.fillStyle=fg;
            for(const [text,y,size] of rows){
                g.font='800 '+size+'px Pretendard, sans-serif';
                g.fillText(text,w/2,y,w*.93);
            }
            texture.up();
        }};
    }
    const screen=display(384,266),board=display(640,400);
    screen.paint('#121630','#ffecaf',[['목록',192,154]]);
    board.paint('#ffe8bf','#241c33',[['인스타',261,146]]);
    const originalBoard=W.drawBoard;
    W.drawBoard=d=>{
        originalBoard(d);
        board.paint('#ffeeda','#161329',[
            ['인스타 조회·노출',123,79],[d.views.toLocaleString('ko-KR'),312,146]
        ]);
    };
    const b=new Builder();
    const wood='#703830', gold='#e5a753';
    b.col('#492638').box(0,.02,-1.5,3.72,1.3,7.35);
    b.col(wood).box(0,1.25,-1.5,4.35,.64,7.9);
    b.col(gold).box(0,1.89,-1.5,4.59,.11,8);
    // The crate feet and cat paws rest at 2.16. Leave the hull below
    // the boards and use the same compass inlay as on the full ship.
    const floor=W.floor, full=floor.g;
    b.col(wood).box(0,1.95,-1.5,4.64,.18,8);
    for(const side of [-1,1]){
        const x=side*2.12;
        b.col(wood).box(x,2.12,-1.5,.18,.74,8);
        b.col(gold).box(x,2.84,-1.5,.21,.06,8);
        for(let i=0;i<4;i++) b.col(wood).box(x,2.8,-5.35+i*1.7,.12,.58,.12);
        b.col(wood).box(x,3.38,-1.5,.13,.09,8);
        b.col('#3d2432').cyl(x,2.89,-5.4,.055,.94,.055,10);
        b.col([2,1.52,.55]).cyl(x,3.7,-5.4,.12,.28,.12,8);
        b.col(wood).cyl(x,3.98,-5.4,.17,.14,.025,8);
        b.col(wood).box(side*.48,2.15,-5.22,.08,1.18,.08);
    }
    b.col(wood).box(0,2.12,-5.42,4.3,.68,.15);
    b.col(gold).box(0,2.8,-5.42,4.3,.07,.18);
    foredeck(b);
    const props={
        pc:pose(1.28,2.16,-4.45,-.25,.92), guitar:pose(-1.72,2.16,-4.48,.32,1.04),
        tv:pose(-1.01,2.16,-4.49,.24,.78), board:pose(0,2.67,-5.1,0,.72),
        cat:pose(-.22,2.16,-4.22,.05,1.26)
    };
    const boards=R.mesh(floorMesh(props));
    const rig=W.parts.filter(p=>p.on===W.me).map(p=>[p,p.base,p.tex]);
    const deck={on:W.me,g:R.mesh(b),base:M.id(),pick:W.picks.indexOf('me')+1,key:'me'};
    W.parts.push(deck);
    const cat=W.cat.m;
    let current;
    return view=>{
        if(view===current)return;
        current=view;
        const bow=view==='bow';
        deck.hide=!bow;
        W.cat.m=bow?props.cat:cat;
        for(const [part,base,tex] of rig){
            if(part===floor){
                part.hide=view==='hidden';
                part.g=bow?boards:full;
                continue;
            }
            if(tex&&part.key==='pc')part.tex=bow?screen.texture:tex;
            if(tex&&part.key==='board')part.tex=bow?board.texture:tex;
            const pos=props[part.key];
            part.hide=view==='hidden'||(bow&&!pos);
            part.base=bow&&pos?pos:base;
        }
    };
}
