// All coordinates below are local to the illustrated object. Layout changes the
// scale of a whole object together with the corresponding keyboard/touch target.
const { sin, cos, min, max, PI } = Math;
const tau = 2 * PI;
function noise(seed) {
    return () => (seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
}
function paint(g) {
    function gradient(f, stops) {
        stops.forEach((c, i) => f.addColorStop(i / (stops.length - 1), c));
        return f;
    }
    const lit = (a,b,...stops) => gradient(g.createLinearGradient(0,a,0,b), stops);
    const bar = (a,b,...stops) => gradient(g.createLinearGradient(a,0,b,0), stops);
    function halo(x,y,r,color) {
        const f = gradient(g.createRadialGradient(x,y,0,x,y,r), [color+'dc',color+'45',color+'00']);
        rect(x-r, y-r, r*2, r*2, f);
    }
    function fill(path,color,edge,size=1) {
        if (color) { g.fillStyle=color; g.fill(path); }
        if (edge) { g.strokeStyle=edge; g.lineWidth=size; g.stroke(path); }
    }
    function rect(x,y,w,h,color,edge,size=1,r=0) {
        const p = new Path2D();
        if (r) p.roundRect(x,y,w,h,r);
        else p.rect(x,y,w,h);
        fill(p,color,edge,size);
    }
    function dot(x,y,r,color,edge,size=1,ry=r) {
        const p = new Path2D();
        p.ellipse(x,y,r,ry,0,0,tau);
        fill(p,color,edge,size);
    }
    const art = (d,...rest) => fill(new Path2D(d), ...rest);
    function line(x,y,x2,y2,c,w=1) {
        g.beginPath();g.moveTo(x,y);g.lineTo(x2,y2);
        g.lineWidth=w;g.strokeStyle=c;g.stroke();
    }
    function star(x,y,r,color) {
        art('M'+(x-r*.64)+' '+y+'q'+r*.64+' 0 '+r*.64+' '+(-r)+'q0 '+r+' '+r*.64+' '+r+
            'q'+(-r*.64)+' 0 '+(-r*.64)+' '+r+'q0 '+(-r)+' '+(-r*.64)+' '+(-r),color);
    }
    function label(text,x,y,size,color) {
        g.textAlign='center';
        g.textBaseline='middle';
        g.font='750 '+size+'px Pretendard,sans-serif';
        g.fillStyle=color;g.fillText(text,x,y);
    }
    function local(x,y,s,draw,angle=0) {
        g.save();g.translate(x,y);g.rotate(angle);g.scale(s,s);draw();g.restore();
    }
    function shadow(x,y,w,h,opacity=.58) {
        g.save();g.translate(x,y);g.scale(1,h/w);g.globalAlpha=opacity;
        const f=gradient(g.createRadialGradient(0,0,0,0,0,w),['#150719','#18091ae0','#16061900']);
        rect(-w,-w,w*2,w*2,f);
        g.restore();
    }
    const gold=(top,bottom)=>lit(top,bottom,'#fff4be','#df9b48','#87491f','#ffd380','#8a4325');
    const rivet=(x,y,r)=>{
        dot(x,y+1,r+1,'#2a1026');
        dot(x,y,r,gold(y-r,y+r));
        dot(x-r/4,y-r/2,r*.34,'#fff1ad');
    };
    return {g,lit,bar,halo,rect,dot,art,line,star,label,local,shadow,gold,rivet};
}
function view(w,h) {
    const tall=w/h < .96;
    const top=max(50,min(76,h*.095));
    const table=h*(tall?.56:.54);
    const sill=table-h*.033;
    const horizon=top+(sill-top)*.64;
    const span=w*(tall?.462:.364);
    const lip=h*.84;
    return {w,h,tall,top,table,sill,horizon,span,lip};
}

// Bake the sky, islands and the base reflection. Only the glints, birds and
// waves need to move. One extra bitmap is kept at most, while the cabin is open.
export function sky(canvas,w,h,d) {
    const {horizon:y,sill,top,span,tall}=view(w,h);
    const base=document.createElement('canvas');
    base.width=canvas.width;base.height=canvas.height;
    const b=base.getContext('2d');
    b.scale(d,d);
    const p=paint(b);
    const {local,art,dot,line,rect,star,lit,halo}=p;
    const rnd=noise(184);
    const gap=y-top;
    const mx=w*.572, my=y-gap*.31, radius=min(w*.08,gap*.187);
    rect(0,0,w,y+2,lit(top,y,'#151547','#43458a','#9c639d','#f68d88','#ffcf94'));
    halo(mx,my,radius*4.3,'#ffac65');
    for (let i=0;i<165;i++){
        const x=w*rnd(),sy=top+rnd()*.67*gap;
        dot(x,sy,.2+rnd()*.8,'#fff5d4ac');
        if(i%18===0)star(x,sy,2.2+rnd()*2.2,'#ffe9c7');
    }
    // Ragged strata of piled violet clouds.
    for (let j=0;j<24;j++) {
        const x=(j%2 ? .225:.77)*w+(rnd()-.5)*span;
        const cy=top+gap*(.05+rnd()*.75);
        const cw=.032*w+w*.12*rnd(),ch=gap*(.025+.048*rnd());
        const path=new Path2D();path.moveTo(x-cw,cy);
        for(let i=0;i<=95;i++){
            const t=i/95;
            path.lineTo(x-cw+2*cw*t,cy-ch*sin(t*PI)*(1+.23*cos(16*t+j)+.17*sin(31*t)+rnd()*.09));
        }
        path.quadraticCurveTo(x,cy+ch*.28,x-cw,cy);
        b.fillStyle=lit(cy-ch,cy,'#ffccc346','#764c8c68','#492b656a');b.fill(path);
        line(x-cw*.52,cy+ch*.4,x+cw*.9,cy+ch*.34,'#ffd2a64a',.9);
    }
    halo(mx,my,radius*1.94,'#fff5bf');
    dot(mx,my,radius,lit(my-radius,my+radius,'#fffae6','#fff3cf','#ffd88f'));
    for(let i=0;i<32;i++){
        const x=mx-radius*1.5+rnd()*radius*3;
        const sy=my+radius*(.36+rnd()*.93);
        line(x,sy,x+radius*rnd()*.9,sy,'#fff1c799',.8);
    }
    for(let j=0;j<3;j++){
        const path=new Path2D();
        path.moveTo(0,y+2);
        for(let i=0;i<=400;i++){
            const x=i*w/400,v=Math.abs(x/w-.515);
            const height=gap*(.09+v*.54+.035*sin(i*.08+4*j)+.014*sin(.35*i+3*j)+rnd()*.009-.064*j);
            path.lineTo(x,y-max(0,height));
        }
        path.lineTo(w,y+2);path.closePath();
        b.fillStyle=['#b36082','#744975','#403261'][j];b.fill(path);
    }
    const tower=w*(tall?.35:.308);
    local(tower,y,min(gap*.0026,w*.00115),()=>{
        art('M-90 0l20-11 19 1 14-11 25-3 20 2 30 13 18 2L71 0Z','#332751');
        art('M-12 -20L-6 -94H6L12 -20Z','#ffe0af');
        art('M-12 -31L10 -44 8 -62 -10 -48ZM-8 -70L7 -78 5 -92 -7 -90Z','#b43a4a');
        art('M2 -94H7L13 -20H4Z','#33243c89');
        rect(-11,-101,22,10,'#ffc77c');
        rect(-15,-94,30,4,'#372344');
        art('M-15 -103L0 -116 15 -103Z','#392343');
        line(0,-113,0,-126,'#3a264e',2.5);
        halo(0,-98,31,'#ffb644');star(0,-98,10,'#fff6b4');
        for(let i=0;i<5;i++){
            const x=-66+i*11;rect(x,-17,9,12,'#45223c');
            rect(x+2,-15,2,3,'#fda05e');
        }
    });
    rect(0,y,w,sill-y+3,lit(y,sill,'#f29485','#8b588e','#50467e','#292957','#1e204d'));
    const rays=[];
    for(let i=0;i<1250;i++) {
        const u=rnd(), glowing=i%5===0;
        const x=glowing?mx+(rnd()-.5)*radius*(1.8+1.2*u):rnd()*w;
        const cy=y+u*(sill-y),z=1+rnd()*w*(.014+.018*u);
        line(x,cy,x+z,cy,glowing?'#ffe5ac96':i%3?'#f4b1ae48':'#190c4142',.4+u*1.4);
        if(i%4===0)rays.push({x,cy,z,u,glowing});
    }
    const live=canvas.getContext('2d');
    const {line:dash,dot:glint}=paint(live);
    return t=>{
        live.setTransform(d,0,0,d,0,0);live.drawImage(base,0,0,w,h);
        for(const {x,cy,z,u,glowing} of rays) {
            const shift=cos(t*1.37+cy)*(.8+u*1.3), drift=sin(.85*t+cy*.6)*z*.32;
            const k=sin(x+cy+t*1.7);
            dash(x+drift,cy+shift,x+drift+z*(.64+.32*k),cy+shift,glowing?'#fff4bf':'#fff1d974',.5+u+.39*k);
            if(glowing&&k>.76)glint(x,cy+shift,(k-.76)*8,'#fffccd');
        }
        for(let i=0;i<4;i++) {
            const ph=t*.014+i*.02;
            const x=w*.38+sin(ph*3.7)*w*.20+i*10,cy=my-gap*(.2+.06*sin(i*3+t*.64));
            const a=2+sin(t*3+i)*1.8;
            live.beginPath();live.moveTo(x-6,cy-a);
            live.quadraticCurveTo(x-2,cy-a,x,cy);live.quadraticCurveTo(x+2,cy-a,x+6,cy-a*1.2);
            live.strokeStyle='#1e1635';live.lineWidth=1.25;live.stroke();
        }
    };
}

function panel(p,w,h,top,bottom,tone,depth=0) {
    const {rect,line,lit}=p;
    const count=Math.max(1,Math.round((bottom-top)/(h*.06)));
    const rnd=noise(3751+depth);
    for(let j=0;j<count;j++) {
        const y=top+(bottom-top)*j/count;
        const hh=(bottom-top)/count;
        rect(0,y,w,hh+1,lit(y,y+hh,...tone));
        line(0,y,w,y,'#130d22',1.25);
        line(0,y+1.5,w,y+1.5,'#fcc77946',1);
        for(let i=0;i<w*.21;i++) {
            const x=w*rnd(),z=y+2+(hh-4)*rnd(),extent=w*rnd()*.17;
            line(x,z,x+extent,z+.4,(i%2?'#130b2321':'#ffdb9312'),rnd()*1.7);
        }
        const a=depth ? w*(.12+.77*rnd()) : w*(j%2?.9:.05);
        for(let k=0;k<4;k++){
            p.dot(a,y+hh/2,4+k*5,null,'#2b081935',1,1+k*1.4);
        }
    }
}

function surround(p,scene) {
    const {g,rect,dot,line,art,lit,bar,gold,rivet,local,star}=p;
    const {w,h,span,top,table,sill,tall}=scene;
    const L=w/2-span,R=w/2+span;
    const rim=min(w*.036,h*.037);
    const drop=(sill-top)*.48;
    const window=new Path2D();
    window.moveTo(L,sill);
    window.lineTo(L,top+drop);
    window.bezierCurveTo(L,top-drop*.3,R,top-drop*.3,R,top+drop);
    window.lineTo(R,sill);window.closePath();
    const wall=new Path2D();
    wall.rect(0,0,w,table);
    wall.addPath(window);
    g.save();
    g.clip(wall,'evenodd');
    panel(p,w,h,0,table,['#6e3030','#471f2c','#351423']);
    rect(0,0,w,table,bar(0,w,'#180d2aab','#ff772314','#24112a1c','#bf471e39','#12092298'));
    g.restore();
    // Thick varnished surround and recessed brass trim.
    g.save();g.clip(window);
    for (const side of [-1,1]){
        const x=w/2+span*side*(tall?.74:.62),mw=rim*.62;
        rect(x-mw*.5,0,mw,sill,bar(x-mw*.5,x+mw*.5,'#260f2a','#773124','#49202b','#1f1027','#b46535'));
        rect(x-mw*.5,0,1.2,sill,'#d39a5e');
        rect(x-mw*.7,sill-rim*.84,mw*1.4,rim*.84,gold(sill-rim*.84,sill));
    }
    // Glass glints are cut off by the arch.
    g.globalAlpha=.10;
    for(let j=0;j<2;j++) {
        const start=w*(.28+j*.45);
        local(start,top,1,()=>{
            rect(0,-h*.4,w*.038,h,'#fff7d0');rect(w*.048,-h*.4,w*.01,h,'#fff7d0');
        },.56);
    }
    g.restore();
    for(const [k,color] of [[2.5,'#1c0d20'],[2.36,'#986342'],[2.21,'#3f1820'],[1.96,'#733229'],[1.71,'#421f28'],[1.46,'#281024'],[1.22,'#d2934d'],[1.05,'#814132'],[.89,'#341423'],[.56,'#170e24'],[.17,'#ffa949']]) {
        g.lineWidth=rim*k;g.strokeStyle=color;g.stroke(window);
    }
    for(const side of [-1,1]){
        const x=w/2+side*(span+rim*.79);
        for(let i=1;i<=4;i++)rivet(x,top+drop+(sill-top-drop)*i/5,rim*.14);
    }
    // Woven red velvet curtains gathered at the sides.
    const drape=min(w*(tall?.108:.20),h*.36);
    for(const side of [-1,1]){
        g.save();
        if(side===1){g.translate(w,0);g.scale(-1,1);}
        g.scale(drape/210,table/390);
        art('M0 0H230Q175 136 53 220Q87 315 155 392H0Z','#271127');
        const cloth='M0 0H219Q170 132 46 220Q70 309 147 392H0Z';
        art(cloth,bar(0,146,'#201329','#8e2641','#46203b','#9c3b3b','#4e172d','#cf5841','#652033'));
        g.save();g.clip(new Path2D(cloth));
        for(let j=0;j<5;j++){
            const x=22+j*42;
            art('M'+x+' 0Q'+(x*.58)+' 160 '+(4+10*j)+' 224Q'+(10+j*17)+' 303 '+(28+j*30)+' 388L'+(7+j*29)+' 395Q'+(18+j*12)+' 300 '+(3+j*9)+' 220Q'+(x*.38)+' 140 '+(x-23)+' 0Z','#160d2c88');
        }
        g.restore();
        art('M208 0Q166 112 43 219Q60 300 137 391',null,'#efa352',4);
        art('M0 213Q47 212 60 230L54 244Q37 228 0 228Z',gold(215,240),'#3d121d',2);
        art('M52 227Q85 236 77 273M43 229Q63 235 61 263',null,'#dc934a',5);
        for(const [x,y] of [[61,258],[77,269]]){
            dot(x,y,6,'#ffb751');
            art('M'+(x-4)+' '+(y+4)+'l-4 24q8 4 16 0l-4 -24Z',bar(x-8,x+8,'#9a4824','#ebac4f','#863917'));
        }
        g.restore();
    }
    rect(0,sill-rim*.42,w,rim*1.5,lit(sill-rim*.42,table,'#eca067','#994126','#5a2120','#240f1e'));
    line(0,sill,w,sill,'#f5aa6a',1.5);
    rect(0,0,w,top*.99,lit(0,top,'#0f0a20','#412131','#1e1226'));
    line(0,top*.86,w,top*.86,'#814535',2);
    line(0,top*.94,w,top*.94,'#c3854d',1.3);
    const yy=max(24,min(36,h*.045));
    for (const s of [-1,1]){
        const x=w/2+s*min(102,max(72,w*.093));
        star(x,yy,6,'#f0c786');
        line(x+s*10,yy,x+s*w*.084,yy,'#e8a9576b',.8);
    }
}

function chart(p) {
    const {rect,line,dot,lit,art,g,local,shadow}=p;
    shadow(-20,6,294,126);
    rect(-263,-93,506,179,lit(-90,92,'#a55d34','#f3bd75','#d99046'),'#592c27',2);
    rect(-251,-88,488,167,null,'#8c451e',1.1);
    for(let i=0;i<23;i++)line(-245+21*i,-86,-245+21*i,78,'#88441e50',.65);
    for(let i=0;i<9;i++)line(-251,-85+19*i,236,-85+19*i,'#88441e50',.65);
    art('M-250 -86L-201 -86 -217 -77 -199 -74 -188 -69 -191 -58 -172 -43 -177 -26 -211 -24 -204 -20 -192 -9 -197 -2 -213 -5 -223 4 -224 17 -250 29Z','#be7138','#813b25',1.5);
    art('M237 47L212 39 215 22 202 4 192 14 189 17 167 10 146 4 138 20 119 23 105 39 105 78H237Z','#b2622f','#78321a',1.5);
    local(-162,39,1,()=>{
        g.scale(1,.72);dot(0,0,37,null,'#814322',1);dot(0,0,32,null,'#814322',2);
        for(let i=0;i<8;i++){
            g.rotate(PI/4);
            art('M-7 -7L0 '+(i%2?-47:-25)+' 7 -7 0 0Z','#7d341b');
        }
    });
    g.setLineDash([4,4]);
    art('M-250 70C-160 69 -123 -85 -26 -50S143 -1 190 -65',null,'#88241d',2.1);
    g.setLineDash([]);
    for(const [x,y] of [[-123,-11],[190,-65]]){line(x-6,y-6,x+6,y+6,'#8b231c',3);line(x+6,y-6,x-6,y+6,'#8b231c',3);}
    rect(-270,-95,25,185,p.bar(-270,-245,'#813d22','#ffc878','#ce823f','#8a431f'),'#70331e',1,6);
    dot(-257,87,12,'#965425','#ffcc74',3,5);
}
function journal(p) {
    const {g,rect,line,dot,bar,lit,art,local,label,shadow,star}=p;
    const ink='#f7ce83';
    g.transform(1,0,.064,1,0,0);
    shadow(-6,84,223,82,.82);
    rect(-160,-88,321,217,'#421923','#190d22',3,11);
    rect(-158,-83,309,201,lit(76,125,'#b27640','#f8c778','#c58951'),'#4e1d1e',2,9);
    for(let i=0;i<9;i++)line(-115,92+3*i,147,92+3*i,i%2?'#7b471f77':'#ffe594');
    art('M52 88L84 88 93 153 76 143 63 159Z',bar(53,93,'#74111d','#db2937','#7f1a2f'),'#5d1325',2);
    rect(-164,-120,326,215,lit(-120,95,'#4b3a52','#2c223e','#1a1532'),'#190c1b',4,12);
    rect(-160,-115,317,204,null,'#b97246',2,8);
    rect(-125,-106,271,187,null,ink,1.6,4);
    rect(-119,-101,259,177,null,'#c58655',1);
    rect(-164,-116,35,212,bar(-164,-129,'#160f22','#744041','#532634','#2a1827'),'#1c0c20',2,9);
    for(let i=0;i<4;i++)rect(-163,-97+i*54,33,9,p.gold(-96+i*54,-88+i*54),'#421b28',1,2);
    for(const sx of [-1,1]){
        for(const sy of [-1,1])local(10+sx*133,-13+sy*91,1,()=>{
            g.scale(sx,sy);
            art('M0 -33V0H-39Q-25 -6 -23 -17Q-11 -16 0 -33Z',ink);
            dot(-10,-9,3,'#935635');
        });
    }
    local(10,-40,1,()=>{
        dot(0,0,51,null,'#b6764a',1.3,47);
        dot(0,0,46,null,'#e1a75f',1,42);
        for(let j=0;j<32;j++){
            const a=j*PI/16;
            line(cos(a)*45,sin(a)*41,cos(a)*50,sin(a)*46,ink,j%4?1:2.5);
        }
        // Petrel, set into the compass.
        art('M0 -60L5 -12 0 19 -5 -12Z M-70 -4L-3 -8 70 -4 0 1Z','#eb9555');
        art('M-59 -25Q-20 -25 -5 -8L2 -18 18 -14 9 -8Q13 -20 60 -24Q44 1 15 1L7 10 22 25 3 18 -14 32 -8 10 -21 0Q-52 -3 -59 -25Z',ink);
        art('M-50 -21Q-24 -14 -12 -8L-34 -11ZM52 -20L36 -10 14 -8Z','#6c413d');
        star(-76,-19,7,ink);star(76,-19,7,ink);
    });
    label('항해일지',10,41,38,ink);
    for(const s of [-1,1]){line(10+s*80,41,10+s*99,41,ink,1.5);star(10+s*104,41,6,ink);}
}

function lantern(p){
    const {g,local,rect,line,dot,bar,lit,art,halo,gold,shadow}=p;
    shadow(12,133,118,28);
    const copper=bar(-60,60,'#4e1725','#b3622f','#ffbf56','#ac521f','#46172b');
    art('M-36 -85C-48 -178 48 -178 36 -85',null,'#311327',9);
    art('M-37 -86C-51 -180 48 -180 35 -86',null,'#ffc873',3);
    halo(0,23,221,'#ed6717');
    rect(-71,-59,142,175,'#ffb32f4f','#331624',7,17);
    rect(-66,-56,132,155,bar(-66,66,'#db6935','#ffb732','#ffe54e','#ffad29','#b23d1d'),null,0,16);
    rect(-40,-54,80,161,lit(-56,87,'#fb8e24','#ffce3e','#ffe671'));
    halo(0,30,118,'#ffc416');
    art('M-31 63C-51 23 6 6 1 -44C6 -24 32 2 21 27Q32 21 34 7C42 30 47 72 7 76Z','#fff6a6');
    art('M-12 62C-29 44 0 27 0 3Q42 55 9 64Z','#ffffed');
    rect(-18,68,36,14,copper);
    rect(-33,80,66,14,copper);
    for(const s of [-1,1]){
        line(s*34,-54,s*39,96,'#622216',8);
        line(s*32,-54,s*37,96,'#febb44',3);
        line(s*66,-49,s*69,96,'#421622',8);
        line(s*63,-49,s*65,96,'#ffad37',2);
    }
    rect(-22,-126,44,25,copper,'#391626',3,5);
    rect(-26,-128,52,7,gold(-128,-121),'#391626',2,3);
    art('M-80 -60Q-29 -94 -35 -108H35Q36 -85 80 -60Z',copper,'#351221',4);
    rect(-84,-62,168,15,gold(-62,-47),'#4b1521',3,5);
    for(let i=-2;i<=2;i++)rect(i*13-3,-84,7,11,'#51201d',null,1,3);
    rect(-75,94,150,14,gold(94,108),'#491723',4,4);
    rect(-67,109,134,22,copper,'#301127',2,6);
    rect(-78,125,156,14,gold(125,139),'#321327',4,4);
    g.save();g.globalAlpha=.45;halo(0,14,129,'#ffb515');g.restore();
}
function quill(p) {
    const {rect,line,dot,bar,art,shadow,gold}=p;
    shadow(-12,39,98,21);
    art('M-57 5L-26 -16H24L52 4 45 41Q-9 55 -49 37Z',bar(-54,52,'#100f27','#282648','#402347','#100c23'),'#120c1c',4);
    art('M-22 -22H19V-10H-22Z',gold(-22,-10));
    rect(-30,-25,59,11,gold(-25,-14),'#351424',3,3);
    dot(-1,-25,24,'#19101c','#b76733',3,5);
    dot(16,7,15,'#9e5128','#e0af66',2);
    p.star(16,7,11,'#ffcf81');
    art('M-43 1L-34 -6 -37 9 -44 30Z','#9d86a5');
    art('M-14 -58Q-43 -68 -57 -103L-48 -102Q-83 -118 -80 -162L-69 -154Q-83 -173 -105 -232Q-54 -226 -40 -196L-39 -207Q-12 -170 -22 -141L-10 -149Q-12 -125 -16 -110L-8 -119Q-4 -76 -14 -58Z',bar(-102,-10,'#ffdda5','#f5b974','#ad7159'),'#773e36',2);
    art('M-4 -28Q-43 -179 -101 -228',null,'#ffdfab',4);
    for(let j=0;j<10;j++){
        const x=-22-j*5,y=-79-j*13;
        line(x,y,x-15-j%3*4,y-14,'#7e473a99',1.8);
    }
}

function trophy(p,picture,scale) {
    const {g,local,rect,lit,bar,line,rivet,label,shadow,art,dot,star}=p;
    shadow(0,100,151,18);
    art('M74 17L126 96H43Z','#431426','#271027',3);
    rect(-102,-106,204,196,bar(-103,102,'#8f4323','#ffdf96','#b9743a','#ffe6a8','#904018'),'#32152a',4,8);
    rect(-95,-98,190,182,lit(-100,88,'#3e1621','#813621','#652d21','#2d0f22'),'#ffd985',1,7);
    rect(-86,-90,172,151,lit(-99,55,'#d08743','#ffc77b','#e59744'),'#1e0c21',3);
    rect(-80,-84,160,139,'#2e1b32','#6f321c',2);
    local(0,-15,1,()=>{
        dot(0,0,65,'#26142a','#bd773e',3);
        dot(0,0,59,null,'#f0c379',1);
        if(picture?.naturalWidth) {
            g.save();
            g.beginPath();g.roundRect(-45,-45,90,90,22);g.clip();
            g.drawImage(picture,-45,-45,90,90);
            rect(-45,-45,90,90,'#ff990e24');
            g.restore();
        } else star(0,0,37,'#ffe69c');
        for(const s of [-1,1]){
            for(let i=0;i<7;i++){
                const a=PI*.14+i*.12;
                local(s*72*sin(a),70*cos(a),1,()=>{
                    dot(0,0,5,'#efa85e',null,0,2);
                },s*(.2-a));
            }
        }
    });
    for (let i=0;i<4;i++)rivet((i%2?1:-1)*94,i<2?-98:80,3.5);
    rect(-109,57,218,48,lit(57,105,'#fae192','#dd9347','#ab5821','#72331f'),'#38111e',3,7);
    rect(-103,62,206,36,'#36192a','#edac55',1,4);
    label('작품 기념장',0,81,min(30,max(22,13/scale)),'#ffe0a1');
}
function drawer(p) {
    const {g,art,bar,dot,lit,rect,line,gold,rivet,shadow,label}=p;
    rect(-196,-52,392,104,lit(-52,52,'#38152a','#7f3527','#271127'),'#170b1b',3,8);
    rect(-187,-45,374,90,bar(-187,187,'#3c1720','#77372a','#4d1f23'),'#b46438',1,6);
    for(let j=0;j<12;j++)line(-159+20*sin(j),-41+j*6,170,-40+j*6,j%2?'#ee914c33':'#2c112560',1.1);
    for(const s of [-1,1]){
        rivet(s*171,-29,5);rivet(s*171,29,5);
        dot(s*135,0,23,'#331320','#ac572d',2);
        dot(s*135,1,15,gold(-16,18),'#210d1e',4);
    }
    shadow(0,13,130,29);
    art('M-116 -20Q-92 -24 -81 -34H81Q92 -24 116 -20V20Q92 24 81 34H-81Q-92 24 -116 20Z',gold(-34,34),'#36131d',3);
    rect(-105,-23,210,46,'#35192a','#ffd375',2,10);
    rect(-81,-13,36,26,'#ffe0a0',null,1,2);
    art('M-81 -11L-63 3 -45 -11',null,'#a36633',2.1);
    label('편지함',24,1,33,'#ffe6a8');
}
function token(p){
    p.shadow(0,6,31,19);
    p.dot(0,4,25,'#844318','#7e3815',2,17);
    p.dot(0,0,25,p.gold(-13,25),'#ffec9e',2,17);
    p.dot(0,0,19,null,'#995020',1.5,12);
    p.label('1',0,1,18,'#51211b');
}

export function room(canvas,w,h,d,portrait,award) {
    const g=canvas.getContext('2d');
    g.setTransform(d,0,0,d,0,0);g.clearRect(0,0,w,h);
    g.lineJoin='round'; g.lineCap='round';
    const p=paint(g);
    const {local,rect,bar,lit,line,rivet}=p;
    const scene=view(w,h);
    const {table,tall,lip}=scene;
    surround(p,scene);
    panel(p,w,h,table,lip,['#c06232','#943924','#73302a'],1);
    rect(0,table,w,lip-table,bar(0,w,'#170d2bb5','#5118354c','#ff99322c','#ff7a261a','#1f0a2677'));
    line(0,table,w,table,'#f19d4e',1.5);
    const rnd=noise(837);
    // Lantern light breaks across the polished grain of the table.
    const lampSize=min(h*.00105,w*.00138);
    const lx=w-min(w*.136,h*.24),ly=table-lampSize*68;
    g.save();g.globalAlpha=.32;g.translate(lx,table);g.scale(1,1.56);
    p.halo(0,25*lampSize,145*lampSize,'#ffa335');g.restore();
    for(let k=0;k<134;k++){
        const z=rnd();
        const x=lx+(rnd()-.62)*lampSize*153;
        const y=table+(lip-table)*(.23+.72*z);
        line(x,y,x+rnd()*lampSize*62,y+.5,k%4?'#ffcf7026':'#ffd18c58',.5+rnd()*lampSize*1.75);
    }
    const front=h-lip;
    rect(0,lip,w,front,lit(lip,h,'#291323','#571f22','#3c1625','#1a0d1e'));
    rect(0,lip,w,.19*front,lit(lip,lip+.19*front,'#ffb960','#742528','#421121','#2e1324'));
    line(0,lip+front*.17,w,lip+front*.17,'#b05737',1.5);
    for(const x of [w*.12,w*.88]){
        rect(x-front*.21,lip+.2*front,front*.42,.9*front,bar(x-front*.21,x+front*.21,'#4f2227','#8e422a','#341328','#1c0d20'),'#280e20',2);
        rivet(x,lip+.5*front,front*.06);
    }

    // Use the proportions of the real tappable area even when the display is
    // very narrow. The interaction targets never follow the moving scenery.
    const journalSize=min(h*.00102,w*.00177);
    const bx=w*.5, by=table+(lip-table)*.476;
    local(bx-journalSize*29,by+journalSize*4,journalSize*1.12,()=>chart(p),.074);
    local(lx,ly,lampSize,()=>lantern(p));
    const fx=min(w*.187,max(h*.2,w*.14));
    const fs=min(w*.00150,h*.00125);
    const fy=table-fs*(tall?86:58);
    local(fx,fy,fs,()=>trophy(p,portrait,fs),-.065);
    if(w>h*1.28){
        local(w*.293,table+h*.125,min(w*.00054,h*.00091),()=>quill(p),-.046);
    }
    if(award) local(bx+journalSize*194,by+journalSize*86,journalSize,()=>token(p));
    local(bx,by,journalSize,()=>journal(p),-.115);
    const drawerSize=min(max(.30,(h-lip)*.0072),w*.00194);
    const drawerY=min(h-22,lip+front*.58);
    local(w*.5,drawerY,drawerSize,()=>drawer(p));

    const shade=g.createRadialGradient(w/2,h*.48,min(w,h)*.25,w/2,h*.48,max(w,h)*.66);
    shade.addColorStop(0,'#12071800');shade.addColorStop(.7,'#19072225');shade.addColorStop(1,'#130a21cc');
    rect(0,0,w,h,shade);
    return {
        journal:[bx,by-journalSize*7,journalSize*329,journalSize*231],
        frame:[fx,fy,fs*221,fs*212],
        drawer:[w/2,drawerY,drawerSize*362,max(44,drawerSize*103)]
    };
}
