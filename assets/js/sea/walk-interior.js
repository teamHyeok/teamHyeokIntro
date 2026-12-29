import { M, V } from './geom.js';
import { approach, exhibit } from './room-look.js?v=play1';
import { createScene, doorway } from './walk-scene.js?v=tides1';
import { jamb } from './walk-shops.js?v=2';
import { roomPlan } from './walk-map.js?v=tides1';
import { furnish as arts } from './room-arts.js';
import { furnish as daily } from './room-daily.js';
import { furnish as play } from './room-play.js';
import { furnish as photo } from './room-photo.js';

const {sin,cos,PI}=Math;
const glow=[2.52,1.87,.97];
const pane='#36263c';
export const themes={
    // Room, wall, woodwork, trim, carpet, light, interior designer
    'yesulgadeul':['바닷가 화실','eebd86','613635','f9c574','863c43','ffca83',arts],
    'kkangtong-phone':['전화 교환실','cbe1c7','315054','efedce','4b8382','e2ffda',daily],
    'hyeokmyeonggadeul':['행진 기록실','558889','243947','f1c889','a63645','80dfd7',arts],
    'sajupinggye':['별자리 서재','413260','241d42','f0b956','603676','af83ff',arts],
    'study-timer':['집중 열람실','507366','38282a','cca15d','15514c','ffca78',daily],
    'sowa-filter':['무지개 사진관','f8afc5','77436e','ffddb4','bc548d','ff97d0',photo],
    'yusulga':['항구 수련장','e8cb9a','4b342d','eca855','235970','e5ce89',play],
    'ppallae-mystery':['심야 빨래방','598d99','203a50','d4dba9','863754','63deff',play],
    'please-sleep':['달잠 다락방','373e73','211f46','f5cb8b','4c4889','7eacff',daily],
    'donelog':['하루 상영관','8a3549','391f36','f4b455','782e32','ff943f',daily],
    'self-affirm':['아침의 온실','eab797','884849','ffd490','db777e','ffbc9e',daily],
    'nyangnyang-tuner':['고양이 악기점','569896','4f2a32','ffd083','a13d39','ffb369',play],
    'geuljaengideul':['골목 인쇄소','d69360','49282b','ffd58e','4f6659','ffb176',arts],
    'jomooljomool':['말랑 공방','a7d9ce','564984','ffecad','d26496','93ffff',play],
    'sojung-filter':['필름 현상소','733645','241e34','d78863','651f36','ff5039',photo],
    'dare30':['서른 날 온실','86b994','294e49','fcde8e','357365','9eed7c',daily],
    'aeiou-kr':['한글 서당','f8dfa5','784337','e79752','346459','ffd487',arts],
    'aeiou-jp':['가나 야타이','ecaa70','582c31','f8c66d','963a34','ff9c52',arts],
    'jiujitsu':['챔피언 홀','2f446b','222338','f1cb67','294576','77aeff',play],
    'black-white-chef':['흑백 다이닝','625960','272332','f8c489','854639','ffc17c',play]
};
const fallback=['항구 전시실','865761','453046','f5d395','793c49','ffd16f',()=>()=>{}];
const canvas=(w,h=w)=>{
    const c=document.createElement('canvas');c.width=w;c.height=h;
    return c.getContext('2d');
};
// Individual embroidered devices, centred on the runner in each shop.
const seals={
    'yesulgadeul':'M-91 66H94L65 94H-70Z M-4 67V-99L-81 42H-4 M17-55L72 42H17Z',
    'kkangtong-phone':'M-38-93H38Q54-93 54-76V75Q54 93 38 93H-38Q-54 93-54 75V-76Q-54-93-38-93 M-37-70H37V-18H-37Z M-31 9H-18M-5 9H6M20 9H31M-31 33H-18M-5 33H6M20 33H31M-31 57H-18M-5 57H6M20 57H31',
    'hyeokmyeonggadeul':'M-3-78L-83-45V44L-3 83 82 44V-45Z M-83-45L-3-2 82-45 M-3-78V83 M-81 43L82-45',
    'sajupinggye':'M0-105L62 85-100-33H100L-62 85Z',
    'study-timer':'M-61-93H61M-61 93H61M-43-87C-44-16 43 20 43 87 M43-87C44-16-43 20-43 87 M-31-59H31 M-35 67L0 31 35 67',
    'please-sleep':'M23-95A91 91 0 1 0 89 48A91 91 0 0 1 23-95Z M58-69L65-44 89-39 65-32 58-9 51-32 28-39 51-44Z',
    'donelog':'M-84-68H84V68H-84Z M-25-38L38 0-25 38Z M-58-67V67 M58-67V67',
    'self-affirm':'M0 89C-183-32-58-126 0-53C58-126 183-32 0 89Z',
    'nyangnyang-tuner':'M-74-4L-78-80-25-45Q0-53 25-45L78-80 74-4C114 105-114 105-74-4Z M-40 6L-40 14M40 6V14M-17 31Q-6 40 0 26Q6 40 17 31M-55 27L-99 14 M55 27L99 14',
    'geuljaengideul':'M0-42Q-38-77-93-60V54Q-34 40 0 76Q34 40 93 54V-60Q38-77 0-42V76 M-70-26L-30-19 M30-19L70-26 M-70 3L-30 10 M30 10L70 3',
    'sojung-filter':'M-91-45H-40L-29-67H29L40-45H91V68H-91Z M37 10A37 37 0 1 1-37 10A37 37 0 1 1 37 10Z M59-23H68',
    'dare30':'M0 88V10Q-85 19-88-69Q-3-67 0 10Q3-67 88-69Q85 19 0 10M-54 88H54',
    'aeiou-kr':'M23-2A54 54 0 1 1-85-2A54 54 0 1 1 23-2Z M57-84V84M57-6H97',
    'aeiou-jp':'M0-4C-118-130 118-130 0-4C112-129 169 51 0-4C154 44-3 172 0-4C4 172-154 44 0-4C-169 51-112-129 0-4',
    jiujitsu:'M-56-75H56V-30Q56 23 0 32Q-56 23-56-30Z M-56-57H-94Q-94 10-36 8 M56-57H94Q94 10 36 8M0 32V77 M-39 77H39',
};
function carpet(color,trim,pattern,slug){
    const c=canvas(768,1024);
    c.fillStyle=color;c.fillRect(0,0,768,1024);
    c.strokeStyle=trim;
    for(const i of [10,22,52,60]){
        c.lineWidth=i===52?7:3;c.strokeRect(i,i,768-i*2,1024-i*2);
    }
    c.translate(384,512);
    function star(x,y,r){
        c.beginPath();
        const n=[4,8,6,5][pattern%4];
        for(let i=0;i<=2*n;i++){
            const a=PI*i/n,s=i%2?r*.45:r;
            c.lineTo(x+s*sin(a),y+s*cos(a));
        }
        c.stroke();
    }
    for(let i=-3;i<=3;i++)for(let j=-4;j<=4;j++){
        c.globalAlpha=.32;star(i*90,j*94,21);
    }
    c.globalAlpha=.8;
    for(const r of [199,207,216]){
        c.beginPath();c.arc(0,0,r,0,2*PI);c.stroke();
    }
    if(seals[slug]){
        c.globalAlpha=.92;c.fillStyle=color;
        c.beginPath();c.arc(0,0,190,0,2*PI);c.fill();
        c.lineWidth=7;c.lineJoin='round';c.lineCap='round';
        c.save();c.scale(1.32,1.32);c.stroke(new Path2D(seals[slug]));c.restore();
        c.lineWidth=3;
        for(let i=0;i<24;i++)star(166*cos(i*PI/12),166*sin(i*PI/12),7);
    }else{star(0,0,180);star(0,0,156);}
    for(const side of [-1,1]){
        for(let j=-9;j<=9;j++)star(side*346,j*50,11);
        for(let i=-6;i<=6;i++)star(i*50,side*474,11);
    }
    return c.canvas;
}
function boards(wood,tiles){
    const c=canvas(768);c.fillStyle='#492936';c.fillRect(0,0,768,768);
    for(let i=0;i<12;i++)for(let j=0;j<(tiles?12:3);j++){
        const x=j*(tiles?64:256),y=i*64,w=tiles?64:256;
        c.fillStyle=tiles?((i+j)%2?'#d7cdb7':wood):'#bd835d';
        c.fillRect(x+1,y+1,w-2,62);
        c.fillStyle='rgba(32,14,33,'+(.05+.24*(.5+.5*sin(i*79+j*8)))+')';
        c.fillRect(x+1,y+1,w-2,62);
        c.fillStyle='#ffeecc66';c.fillRect(x+2,y+1,w-4,2);
        for(let k=0;k<30;k++){
            c.fillStyle=k%2?'#290f2a1b':'#ffe2b81c';
            c.fillRect(x+(cos(4*k+i)+1)*.32*w,y+32+30*sin(j+k*21),w*.27,1);
        }
    }
    return c.canvas;
}
// Occlusion under the furniture, with a broad pool under each pendant.
// The map spans 12 m rather than the 80 m used for the entire town.
function lighting(plan,tint){
    const c=canvas(512);
    c.scale(512/12,512/12);c.translate(6,6);
    c.fillStyle='#3b304e';c.fillRect(-6,-6,12,12);
    function pool(x,z,w,h,col){
        c.save();c.translate(x,z);c.scale(w,h);
        const fill=c.createRadialGradient(0,0,0,0,0,1);
        fill.addColorStop(0,col);fill.addColorStop(1,col.slice(0,7)+'00');
        c.fillStyle=fill;c.fillRect(-1,-1,2,2);c.restore();
    }
    pool(0,0,6.5,7.7,'#ffcd94d5');
    for(const s of [-1,1]){
        pool(s*3,-2,2.7,3.5,tint+'d2');pool(s*3.9,3,2.9,2.88,'#ffcc90d6');
    }
    for(const [x,z,r,b] of plan.blocks){
        pool((x+r)*.5,(z+b)*.5,(r-x)*.85,(b-z)*.96,'#1e1132fa');
        pool((x+r)*.5,(z+b)*.5,(r-x)*.53,(b-z)*.57,'#110e21c9');
    }
    return c.canvas;
}
function hangingLamp(b,x,z,h,trim,wood,tint,i){
    b.push().at(x,0,z);
    b.col(wood).cyl(0,h,0,.022,4.8-h,.021,6);
    b.col(trim).lathe(0,h,0,[[.07,.1],[.08,0],[.23,-.06],[.26,-.1]],10);
    if(i%3===0){
        b.col(glow).ball(0,h-.27,0,.24,.29,.24,12);
        b.col(trim).cyl(0,h-.56,0,.084,.075,.125,9);
    }else{
        b.col(glow).cyl(0,h-.48,0,.17,.38,.24,8);
        b.col(trim).cyl(0,h-.52,0,.19,.04,.193,8);
        for(let j=0;j<8;j++)b.push().ry(j*PI/4).col(wood)
            .tube([[.17,-.49+h,0],[.24,h-.09,0]],.014,5).pop();
        b.col(tint).cyl(0,h-.69,0,.037,.19,.025,6);
    }
    b.pop();
}
function shell(b,p,i){
    const {wall,wood,trim,tint,cloth}=p;
    b.col(wood).box(0,4.8,0,9.25,.12,10.2);
    b.col(wall).box(0,0,-5.1,9.25,4.8,.2).box(0,0,5.1,9.25,4.8,.2);
    for(const d of [-1,1]){
        b.col(wall).box(d*4.7,0,-1.54,.2,4.8,6.94);
        b.box(d*4.7,0,4.77,.2,4.8,.49);
        b.box(d*4.7,0,3.22,.2,1.06,2.66).box(d*4.7,3.81,3.22,.2,1,2.66);
        b.push().at(4.54*d,0,3.21).ry(-d*PI/2);
        for(let j=-2;j<=2;j++)b.col(wood).box(j*.652,1.02,0,.064,2.83,.11);
        for(const h of [1.03,2.27,3.25,3.79])b.col(wood).box(0,h,0,2.67,.075,.13);
        b.col(trim).box(0,.97,.03,2.8,.09,.31);
        for(const s of [-1,1]){
            for(let j=0;j<5;j++)b.col(j%2?cloth:wood).cyl(s*(1.3-.067*j),1,.086,.074,2.94,.098,7);
            b.col(trim).box(s*1.19,1.82,.18,.41,.12,.08);
        }
        for(let j=-3;j<=3;j++)b.col(cloth).ball(.39*j,3.82,.081,.255,.22,.12,8);
        b.pop();
        // The outer roofline is visible through the panes at eye level.
        for(let j=-3;j<=3;j++){
            const x=17*d,z=4.9*j,h=3.6+2.7*cos(i+j*39);
            b.col(j%2?'#84526b':'#af7365').box(x,-3,z,4.3,h+3,4.8);
            b.col('#3d354f').push().at(x,h,z).ry(PI/2).roof(0,0,0,4.98,1.63,4.62).pop();
            for(let k=0;k<3;k++)for(let y=h-1.74;y>0;y-=2)
                b.col(glow).box(x-2.17*d,y,z+(k-1)*1.2,.09,1.06,.64);
        }
        for(const [y,h] of [[0,.18],[.85,.11],[4.48,.2],[4.74,.06]]){
            b.col(y===.85?trim:wood).box(0,y,d*4.957,9.2,h,.082).box(d*4.562,y,0,.076,h,10);
        }
        for(let j=-5;j<=5;j++){
            b.col(wood).box(j*.81,0,d*4.96,.043,.86,.07);
            b.box(d*4.545,0,j*.88,.07,.86,.053);
        }
        b.col(wood).box(d*3.19,4.64,0,.19,.15,10);
    }
    b.col(wood).box(0,.02,4.965,1.94,3.1,.11);
    b.push().at(0,0,4.88).ry(PI);jamb(b);b.pop();
    for(const z of [-4.82,-2.17,.54,4.81])b.col(wood).box(0,4.51,z,9.17,.31,.17);
    if([3,8,10,15].includes(i)){
        // Constellations above the moon room and the garden.
        for(let j=0;j<55;j++){
            const x=3.6*sin(j*5.31),z=4.23*cos(j*12.17),r=.019+(j%4)*.012;
            b.col(glow).ball(x,4.72,z,r,r*.62,r,5);
        }
        for(const d of [-1,1])b.push().at(0,4.67,-.83).rx(PI/2).col(trim)
            .ring(0,0,0,1.55+.19*d,.023,0,PI*2,40,5).pop();
    }else if([1,2,6,7,13,18,19].includes(i)){
        for(const d of [-1,1])for(const z of [-.82,2.34]){
            b.col(wood).box(1.63*d,4.47,z,.37,.19,2.06);
            b.col(glow).box(1.63*d,4.44,z,.26,.058,1.91);
        }
    }else{
        for(const d of [-1,1])hangingLamp(b,1.02*d,.012,4.22,trim,wood,tint,i);
    }
    for(const d of [-1,1])hangingLamp(b,2.66*d,-2.48,4.1,trim,wood,tint,i+1);
}

export function buildRoom(R,app,index){
    const scene=createScene(R),plan=roomPlan();
    const {add,texture,dispose}=scene;
    const [name,...values]=themes[app.slug]||fallback;
    const furnish=values.pop();
    const [wall,wood,trim,cloth,tint]=values.map(c=>'#'+c);
    const tiles=['ppallae-mystery','black-white-chef','sowa-filter','jomooljomool'].includes(app.slug);
    const panel=(c,x,y,z,w,h,yaw=0,pick=0)=>{
        const tex=texture(c.canvas);
        add(b=>b.at(x,y,z).ry(yaw).quad([-w/2,-h/2,0],[w/2,-h/2,0],[w/2,h/2,0],[-w/2,h/2,0]),{tex,pick,glow:.78});
        return tex;
    };
    function print(text,x,y,z,w,h,yaw=0,fg='#ffe6a0',bg='#382135'){
        const c=canvas(Math.max(80,Math.min(1024,Math.round(w*220))),Math.max(48,Math.round(h*220)));
        const {width,height}=c.canvas;
        c.fillStyle=bg;c.fillRect(0,0,width,height);
        c.fillStyle=fg;c.textAlign='center';c.textBaseline='middle';
        c.font='bold '+Math.round(height*.67)+'px Pretendard,sans-serif';
        c.fillText(text,width/2,height*.53,width*.92);
        panel(c,x,y,z,w,h,yaw);
    }
    try{
        add(b=>shell(b,{wall,wood,trim,cloth,tint},index));
        add(b=>b.quad([-4.61,0,5.1],[4.61,0,5.1],[4.61,0,-5.1],[-4.61,0,-5.1],[0,0,2.35,2.6]),{tex:texture(boards(wood,tiles))});
        if(!tiles){
            add(b=>b.quad([-1.64,.006,2.96],[1.64,.006,2.96],[1.64,.006,-1.89],[-1.64,.006,-1.89]),
                {tex:texture(carpet(cloth,trim,index,app.slug))});
        }
        const exit=doorway(add,0,4.88,-1,index,91);
        print('골목으로',0,2.94,4.794,1.53,.34,PI,'#fff5c9',wood);
        print(app.name,0,3.7,4.818,3.46,.52,PI,trim,wood);
        // The lobby wall is a working gallery. Use the published images
        // only for this service, retaining a local placard if unavailable.
        for(const d of [-1,1]){
            const x=d*2.75;
            add(b=>{
                b.col(wood).box(x,.65,4.89,1.57,2.43,.13);
                b.col(trim).box(x,.715,4.81,1.41,2.31,.049);
                b.col(pane).box(x,.755,4.78,1.32,2.23,.038);
                b.col(trim).box(x,3.19,4.7,1.21,.068,.19);
                b.col(glow).box(x,3.15,4.68,1.13,.042,.12);
            },{pick:92});
            const c=canvas(360,660);
            c.fillStyle=wood;c.fillRect(0,0,360,660);
            c.fillStyle='#ffe5a9';c.textAlign='center';c.font='bold 42px Pretendard,sans-serif';
            c.fillText(d<0?app.name:name,180,410,338);
            c.font='120px serif';c.fillText('✦',180,294);
            const tex=panel(c,x,1.87,4.745,1.18,2.16,PI,92);
            const shot=app.shots?.[d>0?0:1],src=shot||app.icon;
            if(src){
                const img=new Image();img.src=src;
                img.decode().then(()=>{
                    if(!scene.active)return;
                    const scale=Math.min((shot?360:186)/img.width,(shot?660:186)/img.height);
                    const w=img.width*scale,h=img.height*scale;
                    if(shot){c.fillStyle=pane;c.fillRect(0,0,360,660);}
                    c.drawImage(img,180-w/2,(shot?330:243)-h/2,w,h);tex.up();
                }).catch(()=>{});
            }
        }
        const exhibits=[];
        function display(make,style){
            let builder;
            const part=add(b=>{builder=b;make(b);},{...style,pick:93});
            exhibits.push(exhibit(builder,part));
            return part;
        }
        const update=furnish(app.slug,{add:display,block:plan.block,print});
        const inspect=(eye,ray)=>approach(exhibits,plan,V.sub(eye,[0,1.5,0]),ray);
        const street=texture(lighting(plan,tint));
        const marker=add(b=>b.rx(-PI/2).col(glow).ring(0,0,0,.22,.014,0,PI*2,30,5));
        const lights=[];
        for(const d of [-1,1]){
            lights.push({p:[2.65*d,5.19,-2.45],r:5,c:[1,.69,.41]});
            lights.push({p:[3.96*d,3.71,3.17],r:4.8,c:[.56,.55,.89]});
        }
        lights.push({p:[0,4.92,.3],r:5.9,c:[1.19,.76,.44]});
        function animate(t,eye,target){
            update(t);
            marker.m=target?M.t(target.x,.025,target.z):M.t(0,-24,0);
        }
        const preview=texture(null);preview.portal=true;
        const gl=R.g;
        gl.texParameteri(gl.TEXTURE_2D,gl.TEXTURE_MIN_FILTER,gl.LINEAR);
        return {pieces:scene.pieces,plan,street,lights,animate,exit,preview,name,app,dispose,inspect};
    }catch(error){dispose();throw error;}
}
