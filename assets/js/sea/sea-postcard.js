/** A print is made only from this frame. Neither the picture nor the
 * optional personal stamp is uploaded, attached to the log or cached. */
const stamps={
    giant:['삶','M-34 24L-9-14 1 2 12-20 34 24Z M-20 3l9-2 7 8 4-6 6 4 9-6 8 3M0-19v-9M-21-13l-8-7M22-17l5-6'],
    root:['소용돌이','M34 7C32 30-21 34-31 9S1-32 25-15 0 29-13 9 11-10 10 1 2 3 2 3 M-36-14q18-17 39-14'],
    snobs:['작은 섬','M-34 20Q-21 10-8 14T12 16T34 20M-2 14Q-7-2-19-11Q-1-9 3 15M-16-11Q-29-15-34 0M-16-11Q-17-27-31-26M-16-11Q-4-27 5-17M-16-11Q3-9 4 0 M19-20v15M12-13h14'],
    harbor:['서비스 항구','M-33 23Q-25 17-16 22T2 22T19 22T33 23M-12 14l3-24H9l3 24M-13-10h26M-7-12v-10H7v10M-10-22L0-31 10-22M-10 6L9-3M16-17l16-6M16-15l17 5M-16-17l-16-6M-16-15l-17 5'],
    frog:['개구리 해적단','M-31-1C-33-11-28-13-27-17Q-17-31-7-16H8Q23-30 28-14C48 24-32 40-31-1ZM-23-8Q-16-19-10-7Q-15 2-23-8ZM8-10Q16-21 24-11Q22 3 8-7ZM-29-4L29-14M-16 6Q0 19 17 5'],
    yusulga:['유술가들','M-34-20Q-14-25-11-14L0 6 12-15Q17-25 35-19L18-2 15 24H-15L-18-2Z M-18-21L4 9M19-21L-3 9M-16 12h32M-9 25l8-12 8 12'],
    whale:['번아웃 고래','M-33 9Q-15-14 13 0L25-3Q15-14 21-21L30-14L37-17L31-4C29 22-19 35-33 9Z M-30 11Q-14 15-8 11M-12 4h1M-7-11Q-12-25-22-19M-6-12Q-3-28 6-26'],
    jelly:['버그 해파리','M-26 3Q-26-23 0-23T26 3Q18 0 13 4Q8 0 0 4Q-6 0-14 4Q-18 0-26 3ZM-16-8Q-14-14-8-15M-13 11Q-19 19-11 26M-1 10Q7 18-2 27M13 11Q8 20 17 24'],
    shoal:['별빛 여울','M-34-19Q-23-10-5-13L0-17 6-13Q18-11 34-19Q27-2 13 0L0 10-13 0Q-28-2-34-19ZM0 11Q-4 27 11 28M-7-4L0-8 7-4L0 1Z'],
    sea:['바다 위에서','M-35 10L-24 22H22L34 10ZM0 2V-28L-29 2ZM7-19L24 2H7ZM-28 29q7-4 14 0t14 0t14 0t14 0'],
    tour:['달빛 유람','M5-30Q-7 1 28 5Q16 31-10 22Q-33 14-24-12Q-19-28 5-30ZM21-26l2 7 8 3-8 2-2 8-2-8-8-2 8-3Z']
};

export function printLabel(place,when=new Date()){
    const [name,art]=Object.hasOwn(stamps,place)?stamps[place]:stamps.sea;
    const day=new Date(+when+9*3600000).toISOString().slice(0,10);
    return {name,art,day};
}

export function paperBounds(w,h){
    const unit=Math.min(w,.6*w+.4*h,1.2*h)/1000;
    const edge=Math.round(unit*29),bottom=Math.round(unit*199);
    return {w:w+2*edge,h:h+edge+bottom,edge,bottom,unit};
}
const tau=2*Math.PI;
function circle(g,x,y,r){
    g.beginPath();g.arc(x,y,r,0,tau);g.stroke();
}
function typeArc(g,word,from,span){
    g.font='bold 11px Georgia, serif';
    [...word].forEach((c,i)=>{
        const a=from-span/2+span*(i/(word.length-1));
        g.save();g.rotate(a);g.fillText(c,0,-47);g.restore();
    });
}
function mark(g,x,y,r,art,paths,color){
    g.save();
    g.translate(x,y);g.rotate(-.174);
    g.scale(r/65,r/65);
    g.lineCap=g.lineJoin='round';g.strokeStyle=g.fillStyle=color;
    g.globalAlpha=.74;
    for(let i=-1;i<=1;i++){
        g.beginPath();
        g.moveTo(-171,12*i);
        g.bezierCurveTo(-144,12*i-11,-126,12*i+13,-104,12*i);
        g.bezierCurveTo(-88,12*i-8,-79,12*i+4,-72,12*i);
        g.lineWidth=1.8;g.stroke();
    }
    g.globalAlpha=.87;
    g.lineWidth=2.7;circle(g,0,0,63);
    g.lineWidth=1.3;circle(g,0,0,58);circle(g,0,0,40);
    g.textAlign='center';g.textBaseline='middle';
    typeArc(g,'TEAM HYEOK',0,2.16);
    typeArc(g,'VOYAGE',Math.PI,1.42);
    for(const side of [-1,1]){
        g.beginPath();
        for(let j=0;j<8;j++){
            const a=j*Math.PI/4,b=j%2?2.26:6;
            g.lineTo(side*49+b*Math.sin(a),b*Math.cos(a));
        }
        g.closePath();g.fill();
    }
    g.globalAlpha=.96;
    if(!paths){
        g.lineWidth=3.3;
        g.stroke(new Path2D(art));
    }else{
        g.lineWidth=1.96;
        for(const line of paths){
            g.beginPath();
            for(const [px,py] of line)g.lineTo((px-500)*.053,(py-500)*.053);
            g.stroke();
            for(let j=0;j<line.length;j+=3){
                const [px,py]=line[j];
                g.beginPath();g.arc((px-500)*.053,(py-500)*.053,2.61,0,tau);g.fill();
            }
        }
    }
    g.restore();
}

// Sparse fibres and slight variation in the ink are stable when the
// visitor switches paper colour or changes the stamp.
function flecks(g,box,colour){
    let seed=9906;
    const rand=()=>((seed=Math.imul(1664525,seed)+1013904223>>>0)/4294967296);
    g.fillStyle=colour;
    for(let i=0;i<14800;i++){
        const x=rand()*box.w,y=box.h-rand()*box.bottom;
        g.globalAlpha=.016+.046*rand();
        g.fillRect(x,y,Math.max(1,rand()*box.unit*2.4),1);
    }
    g.globalAlpha=1;
}

export function printCard(print,frame,label,blue,paths){
    const {width:w,height:h}=frame;
    const box=paperBounds(w,h);
    const {edge,bottom,unit}=box;
    print.width=box.w;print.height=box.h;
    const g=print.getContext('2d',{alpha:false});
    if(!g)throw Error('Print surface unavailable');
    const paper=blue?'#0b1a36':'#fff4d9',ink=blue?'#ffe6ad':'#142943';
    const copper=blue?'#f5b96d':'#a34f33';
    const wash=g.createLinearGradient(0,0,box.w,box.h);
    wash.addColorStop(0,blue?'#193453':'#efdbb7');wash.addColorStop(.62,paper);
    wash.addColorStop(1,blue?'#121e3a':'#faeccd');
    g.fillStyle=wash;g.fillRect(0,0,box.w,box.h);
    g.drawImage(frame,edge,edge);
    g.lineWidth=Math.max(1,1.31*unit);
    g.strokeStyle=blue?'#e7b359':'#957344';
    g.strokeRect(edge*.5,edge*.5,w+edge,h+bottom);
    g.save();
    g.translate(edge+unit*23,h+edge+bottom*.45);
    g.scale(unit,unit);
    g.fillStyle=ink;g.textAlign='left';g.textBaseline='middle';
    g.font='700 55px Pretendard,sans-serif';
    g.fillText(label.name,0,-17);
    g.font='600 29px Pretendard,sans-serif';
    g.globalAlpha=.84;
    g.fillText(label.day.replaceAll('-',' . '),1,42);
    g.restore();
    mark(g,box.w-142*unit,box.h-bottom*.514,77*unit,label.art,paths,blue?copper:label.ink??copper);
    flecks(g,box,blue?'#ffdfaf':'#391e0a');
    return print;
}

export function openPrint(root,canvas,meta,save){
    const frame=document.createElement('canvas');
    frame.width=canvas.width;frame.height=canvas.height;
    frame.getContext('2d',{alpha:false}).drawImage(canvas,0,0);
    const label=printLabel(meta.place);
    const box=document.createElement('dialog');
    box.className='sea-print';
    box.setAttribute('aria-label','항해 엽서');
    box.innerHTML=`
        <header><button data-close>돌아가기</button><h2>항해 엽서</h2><span></span></header>
        <div class="print-table"><canvas role="img"></canvas></div>
        <footer>
            <div><button data-paper aria-pressed="false">밤빛 종이</button>
            <select data-seal aria-label="엽서 도장"><option value="">장소 도장</option></select></div>
            <button data-download>엽서 저장</button>
        </footer>
        <span role="status"></span>`;
    const button=s=>box.querySelector('[data-'+s+']');
    const print=box.querySelector('canvas'),message=box.querySelector('[role=status]');
    print.setAttribute('aria-label',label.name+' · '+label.day);
    const seal=button('seal'),paper=button('paper');
    if(meta.paths.length)seal.add(new Option('내 별자리','stars'));
    for(const plate of meta.plates)seal.add(new Option(plate.title,plate.id));
    seal.hidden=seal.length<2;
    root.append(box);
    function paint(){
        const plate=meta.plates.find(p=>p.id===seal.value);
        const imprint=plate?{...label,art:plate.art,ink:plate.ink}:label;
        printCard(print,frame,imprint,paper.getAttribute('aria-pressed')==='true',
            seal.value==='stars'?meta.paths:null);
    }
    let writing=false;
    button('download').onclick=async()=>{
        if(writing)return;
        message.textContent='엽서를 만들고 있어요';writing=true;
        try{
            await save(print,label.name+'-'+label.day+'.jpg',()=>box.open);
            message.textContent='다운로드를 확인해 주세요';
        }catch{message.textContent='저장 실패 · 다시 시도해 주세요';}
        finally{writing=false;}
    };
    paper.onclick=()=>{
        paper.setAttribute('aria-pressed',String(paper.getAttribute('aria-pressed')!=='true'));
        message.textContent='';paint();
    };
    seal.onchange=()=>{message.textContent='';paint();};
    function close(){
        box.close();box.remove();
        frame.width=print.width=1;
    }
    button('close').onclick=close;
    box.oncancel=e=>{e.preventDefault();close();};
    box.onkeydown=e=>{
        e.stopPropagation();
        if(e.key==='Escape'){e.preventDefault();close();}
    };
    try{paint();box.showModal();}
    catch(e){close();throw e;}
    return {close,get active(){return box.open;}};
}
