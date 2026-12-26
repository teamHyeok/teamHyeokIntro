import { M, Builder } from './geom.js';

const pose = (x,y,z,angle=0,s=1) => M.mul(M.mul(M.t(x,y,z),M.ry(angle)),M.s(s,s,s));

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
    for(let i=-8;i<8;i++){
        b.col(i%2?'#b36842':'#c47b4e').box(i*.29+.145,2,-1.5,.287,.16,8);
    }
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
    const props={
        pc:pose(1.28,2.16,-4.45,-.25,.92), guitar:pose(-1.72,2.16,-4.48,.32,1.04),
        tv:pose(-1.01,2.16,-4.49,.24,.78), board:pose(0,2.67,-5.1,0,.72),
        cat:pose(-.38,2.16,-4.17,.28,1.21)
    };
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
            if(tex&&part.key==='pc')part.tex=bow?screen.texture:tex;
            if(tex&&part.key==='board')part.tex=bow?board.texture:tex;
            const pos=props[part.key];
            part.hide=view==='hidden'||(bow&&!pos);
            part.base=bow&&pos?pos:base;
        }
    };
}
