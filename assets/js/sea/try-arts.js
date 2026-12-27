// Local, fictional exercises. Only explicitly saved postcards survive a reload.
const shuffle=list=>{
    const a=list.slice();
    for(let i=a.length-1;i>0;i--){
        const j=Math.floor(Math.random()*(i+1));
        [a[i],a[j]]=[a[j],a[i]];
    }
    return a;
};
const button=(id,label,props='')=>`<button type="button" data-action="${id}" ${props}>${label}</button>`;
const pressed=value=>`aria-pressed="${value}"`;
const status=text=>`<p class="ta-note" role="status">${text}</p>`;
const row=(...items)=>`<div class="ta-row">${items.join('')}</div>`;
const primary='class="primary"';
const svg=(w,h,contents)=>`<svg aria-hidden="true" class="ta-art" viewBox="0 0 ${w} ${h}">${contents}</svg>`;

// Only trusted templates enter this layer. Written text goes to the canvas.
function surface({body,signal},act){
    const root=document.createElement('div');
    root.className='ta-stage';
    body.append(root);
    root.addEventListener('click',e=>{
        const key=e.target.closest('button')?.dataset.action;
        if(!key)return;
        const keyboard=e.detail===0;
        act(key);
        if(keyboard && !root.contains(document.activeElement)){
            const next=root.querySelector(`[data-action="${key}"]:enabled`) || root.querySelector('button.primary:enabled,button:enabled');
            next?.focus({preventScroll:true});
        }
    },{signal});
    return root;
}

function parade(env){
    const {state:s,fx,finish}=env;
    const names=['조개 마술','등불 행진','파도 극장','별빛 합창'];
    const clock=m=>Math.floor(m/60)+':'+String(m%60).padStart(2,'0');
    function reset(){
        s.start=60*(13+Math.floor(Math.random()*5));
        s.events=shuffle(names).map((name,i)=>({name,minute:s.start+[5,15,50,85][i]}));
        s.order=shuffle([0,1,2,3]);
        s.chosen=[];s.note='';
    }
    if(!s.events)reset();
    const root=surface(env,key=>{
        if(key==='new'){reset();fx('pop');}
        else if(key==='back'){s.chosen.pop();s.note='';fx('tap');}
        else {
            const i=Number(key),m=s.events[i].minute,earliest=ready()+10;
            if(m<earliest){
                s.note=`도착하면 ${clock(earliest)}예요. 더 늦은 공연을 고르거나 한 칸 물려요.`;
                fx('oops');
            }else{
                s.chosen.push(i);
                const left=s.events.filter(e=>e.minute>=m+30).length;
                const done=s.chosen.length===3;
                s.note=done?'축제 일정 완성! 마지막 공연은 '+clock(m+20)+'에 끝나요.':
                    left+s.chosen.length<3?'남은 공연이 부족해요. 한 칸 물려서 더 이른 공연을 골라요.':'';
                if(done)finish('세 공연 모두 제시간에 도착했어요.');
                else fx('ok');
            }
        }
        draw();
    });
    function ready(){return s.chosen.length?s.events[s.chosen.at(-1)].minute+20:s.start;}
    function draw(){
        const done=s.chosen.length===3;
        root.innerHTML=`<div class="ta-festival">
            <div class="ta-flags"></div>
            <small>가상 축제 · ${clock(s.start)} 출발</small>
            <div class="ta-stops">${[0,1,2].map(j=>{
                const e=s.events[s.chosen[j]];
                return `<div class="${e?'ta-on':''}"><b>${j+1}</b>${e?e.name:'빈 일정'}</div>`;
            }).join('')}</div></div>
            <div class="ta-grid">${s.order.map(i=>{
                const e=s.events[i];
                return button(i,`<strong>${e.name}</strong><small>${clock(e.minute)} – ${clock(e.minute+20)}</small>`,done||s.chosen.includes(i)?'disabled':'');
            }).join('')}</div>
            ${status(s.note||`걸어서 10분 뒤인 ${clock(ready()+10)}부터 볼 수 있어요.`)}
            ${row(button('back','한 칸 물리기',s.chosen.length&&!done?'':'disabled'),button('new',done?'다음 축제':'새 일정',done?primary:''))}`;
    }
    draw();
}

const elements=[
    ['木','나무','#80d4ae','작은 시작','아직 싹이 안 텄을 뿐이에요.'],
    ['火','불','#ff947a','열정','너무 뜨거워서 잠시 식히는 중이에요.'],
    ['土','흙','#eec170','안정','기초를 다지느라 조금 늦었어요.'],
    ['金','쇠','#efe5dd','결단','고민을 너무 반짝이게 닦았어요.'],
    ['水','물','#80bdf0','여유','물길을 따라 좀 돌아왔어요.']
];
function fortune(env){
    const {state:s,signal,fx,finish}=env;
    const topics=['일','관계','휴식'];
    const ideas=[
        ['5분만 먼저 해볼까요?','한 가지에 힘을 모아 봐요.','책상 한 칸을 비워 봐요.','할 일 하나만 남겨 봐요.','순서를 바꿔 봐요.'],
        ['먼저 안부를 물어봐요.','고마운 마음을 말로 전해 봐요.','약속 하나를 지켜 봐요.','부탁 하나를 정중히 거절해 봐요.','한 번 더 들어 봐요.'],
        ['창가의 초록을 찾아봐요.','좋아하는 노래에 맞춰 춤춰 봐요.','발밑의 감각에 집중해 봐요.','알림을 잠깐 꺼 봐요.','물 한 잔 마시고 쉬어 봐요.']
    ];
    s.topic??=0;
    let busy=false,timer;
    const root=surface(env,key=>{
        if(busy)return;
        if(key!=='spin'){
            s.topic=Number(key);fx('tap');render();return;
        }
        busy=true;
        const next=shuffle([0,1,2,3,4].filter(i=>i!==s.index))[0];
        const wheel=root.querySelector('.ta-wheel');
        const delay=env.still||matchMedia('(prefers-reduced-motion: reduce)').matches?0:1550;
        wheel.style.transition=`transform ${delay}ms cubic-bezier(.17,.68,.16,1)`;
        wheel.style.transform=`rotate(${1080-72*next}deg)`;
        for(const el of root.querySelectorAll('button'))el.setAttribute('aria-disabled','true');
        root.querySelector('.ta-note').textContent='오늘의 기운을 고르고 있어요…';
        fx('pop');
        timer=setTimeout(()=>{
            busy=false;s.index=next;render();
            finish(elements[next][1]+'의 기운을 뽑았어요.');
            root.querySelector('[data-action=spin]').focus({preventScroll:true});
        },delay);
    });
    signal.addEventListener('abort',()=>clearTimeout(timer),{once:true});
    function render(){
        const selected=elements[s.index];
        const points=elements.map((_,i)=>[110+74*Math.sin(i*2*Math.PI/5),110-74*Math.cos(i*2*Math.PI/5)]);
        const disc=svg(220,220,`<circle cx="110" cy="110" r="106" fill="#312245" stroke="#e3ae60" stroke-width="2"/>
            <circle cx="110" cy="110" r="99" stroke="#b38b65" stroke-dasharray="2 5" stroke-width="4"/>
            <polygon points="${[0,2,4,1,3].map(i=>points[i].join(',')).join(' ')}" fill="#714761" stroke="#e6bb73" stroke-width="2"/>
            <path d="M110 79L116 103L141 110L116 117L110 141L104 117L79 110L104 103Z" fill="#ffda8b"/>
            ${points.map(([x,y],i)=>`<g transform="translate(${x} ${y}) rotate(${i*72})"><circle r="21" fill="${elements[i][2]}"/><text y="8" text-anchor="middle" font-size="23" font-weight="bold" fill="#30213c">${elements[i][0]}</text></g>`).join('')}`);
        root.innerHTML=row(...topics.map((name,i)=>button(i,name,pressed(i===s.topic))))+
            `<div class="ta-divine"><div class="ta-wheel" style="transform:rotate(${-72*(s.index??0)}deg)">${disc}</div></div>`+
            status(selected?`<strong style="color:${selected[2]}">${selected[1]} · ${selected[3]}</strong>　${ideas[s.topic][s.index]}<br>오늘의 핑계　${selected[4]}`:'재미로 뽑는 오행이에요. 오늘은 어떤 핑계가 필요하세요?')+
            row(button('spin',selected?'다시 돌리기':'오행 돌리기',primary));
    }
    render();
}

const storageKey='teamhyeok.walk.postcards.v1';
const paints=[
    ['노을','#39264b','#ec805f','#ffd399','#653652'],
    ['달밤','#0b1838','#436199','#eba3a8','#253658'],
    ['새벽','#163748','#479c98','#ffc38e','#135266']
];
function paint(canvas,card){
    const c=canvas.getContext('2d'),[,top,mid,low,shore]=paints[card.color];
    const w=canvas.width,h=canvas.height,horizon=363;
    const gradient=c.createLinearGradient(0,0,0,h);
    gradient.addColorStop(0,top);gradient.addColorStop(.43,top);gradient.addColorStop(.752,mid);gradient.addColorStop(1,top);
    c.fillStyle=gradient;c.fillRect(0,0,w,h);
    const rect=(x,y,width,height,color)=>{c.fillStyle=color;c.fillRect(x,y,width,height);};
    for(let i=0;i<93;i++)rect((i*313)%w,(i*i*91)%311,i%4+1,2,'#ffffdd80');
    c.fillStyle=low;c.beginPath();c.arc(761,336,52,0,Math.PI*2);c.fill();
    for(let i=0;i<3;i++){
        c.fillStyle=[mid,shore,top][i];c.beginPath();c.moveTo(0,horizon);
        for(let x=0;x<=w;x+=10)c.lineTo(x,314+i*18+21*sinWave(x,i)+53*Math.sin(x/393));
        c.lineTo(w,horizon);c.fill();
    }
    rect(0,horizon,w,24,mid);
    for(let i=0;i<68;i++)rect(763+Math.sin(14*i)*(12+i*.63),horizon+i*1.66,44-i*.54,2,low+'99');
    for(let i=0;i<61;i++)rect((i*315)%w,366+i*1.77,16+i%24,2,'#ffe8b14d');
    c.fillStyle=top;c.beginPath();c.moveTo(0,312);c.lineTo(145,327);c.lineTo(369,410);c.lineTo(0,448);c.fill();
    rect(154,268,26,73,'#fbe8c8');rect(154,295,26,14,'#be5145');rect(149,255,36,19,low);
    rect(144,247,46,9,top);rect(161,237,11,11,top);
    c.strokeStyle='#ffdfa985';c.lineWidth=2;c.strokeRect(17,17,w-34,h-34);
    c.fillStyle='#fff6db';c.textAlign='center';c.font='bold 39px serif';
    const lines=[''];
    for(const ch of card.text){
        const prev=lines.at(-1);
        if(c.measureText(prev+ch).width>870)lines.push(ch);
        else lines[lines.length-1]+=ch;
    }
    lines.forEach((line,i)=>c.fillText(line.trim(),w/2,151+52*(i-(lines.length-1)/2),880));
    canvas.setAttribute('aria-label',card.text);
}
function sinWave(x,i){return .59*Math.cos(x/43+i)+Math.sin(x/81+4*i);}
function postcard(env){
    const {state:s,fx,finish}=env;
    s.color??=0;s.draft??='';s.view??=-1;
    if(!s.cards){
        s.cards=[];
        try{
            const data=JSON.parse(localStorage.getItem(storageKey));
            if(Array.isArray(data))s.cards=data.filter(c=>Number.isInteger(c?.color)&&paints[c.color]&&typeof c.text==='string'&&c.text.length<=48);
        }catch{ /* Private browsing can disable storage. */ }
    }
    const root=surface(env,key=>{
        fx('tap');
        if(key==='save'){
            if(!s.draft.trim())return;
            s.cards.unshift({text:s.draft.trim(),color:s.color});
            try{localStorage.setItem(storageKey,JSON.stringify(s.cards));}
            catch{
                s.cards.shift();
                root.querySelector('.ta-note').textContent='기기 저장 공간을 사용할 수 없어요. 문장은 그대로 두었어요.';
                return;
            }
            s.view=0;s.draft='';finish('이 브라우저에 엽서를 보관했어요.');
        }else if(key==='download'){
            const link=document.createElement('a');
            link.href=root.querySelector('canvas').toDataURL();link.download='항구-엽서.png';link.click();return;
        }else if(key==='remove'){
            s.confirm=true;
        }else if(key==='delete'){
            try{localStorage.setItem(storageKey,JSON.stringify(s.cards.filter((_,i)=>i!==s.view)));}
            catch{root.querySelector('.ta-note').textContent='삭제하지 못했어요.';return;}
            s.cards.splice(s.view,1);s.view=Math.min(s.view,s.cards.length-1);s.confirm=false;
        }else if(key==='cancel'){s.confirm=false;}
        else if(key==='write'){s.view=-1;}
        else if(key==='album'){s.view=0;}
        else if(key==='prev'||key==='next')s.view+=key==='next'?1:-1;
        else s.color=Number(key);
        draw();
    });
    function draw(){
        const count=s.cards.length,reading=s.view>=0;
        root.innerHTML=`<canvas class="ta-card" width="1000" height="480" role="img"></canvas>`+
            (reading?status(`내 엽서　${s.view+1} / ${count}　·　이 브라우저에만 보관`)+
                (s.confirm?row(button('cancel','취소'),button('delete','이 엽서 삭제',primary)):
                    row(button('prev','이전',s.view===0?'disabled':''),button('download','이미지 저장',primary),button('next','다음',s.view===count-1?'disabled':''))+
                    row(button('remove','삭제'),button('write','새로 쓰기'))):
                `<input class="ta-input" type="text" maxlength="48" autocomplete="off" aria-label="엽서에 쓸 한 줄" placeholder="한 줄을 써 보세요" spellcheck="false">`+
                row(...paints.map(([name],i)=>button(i,name,pressed(s.color===i))))+
                status('48자까지 · 이 브라우저에만 보관해요.')+
                row(count?button('album',`보관함 ${count}`):'',button('save','엽서 보관',primary)));
        const canvas=root.querySelector('canvas');
        if(reading){paint(canvas,s.cards[s.view]);return;}
        const input=root.querySelector('input');
        input.value=s.draft;
        input.oninput=()=>{
            s.draft=input.value;
            root.querySelector('[data-action=save]').disabled=!s.draft.trim();
            paint(canvas,{text:s.draft||'당신의 한 줄',color:s.color});
        };
        input.oninput();
    }
    draw();
}

// Standard Unicode Hangul L, V, T order, limited to familiar harbour words.
const letters=['ㄱㄴㄷㄹㅁㅂㅅㅇㅈㅊㅋㅌㅍㅎ','ㅏㅐㅑㅓㅔㅕㅗㅛㅜㅠㅡㅣ','·ㄱㄴㄹㅁㅂㅇ'];
const onset='ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ',vowel='ㅏㅐㅑㅒㅓㅔㅕㅖㅗㅘㅙㅚㅛㅜㅝㅞㅟㅠㅡㅢㅣ',tail='·ㄱㄲㄳㄴㄵㄶㄷㄹㄺㄻㄼㄽㄾㄿㅀㅁㅂㅄㅅㅆㅇㅈㅊㅋㅌㅍㅎ';
function hangul(env){
    const {state:s,fx,finish}=env;
    function reset(){
        s.words=shuffle(['배','별','달','섬','물','강','눈','밤','해','산','비','봄']).slice(0,3);
        s.round=0;start();
    }
    function start(){
        const n=s.words[s.round].charCodeAt(0)-44032;
        const answer=[onset[Math.floor(n/588)],vowel[Math.floor(n/28)%21],tail[n%28]];
        s.opts=answer.map((v,i)=>shuffle([v,...shuffle([...letters[i]].filter(c=>c!==v)).slice(0,2)]));
        s.parts=[];s.note='';
    }
    if(!s.words)reset();
    const syllable=()=>s.parts.filter(Boolean).length===3?
        String.fromCharCode(44032+588*onset.indexOf(s.parts[0])+28*vowel.indexOf(s.parts[1])+tail.indexOf(s.parts[2])):'?';
    const root=surface(env,key=>{
        if(key==='again'){reset();fx('pop');}
        else if(key==='test'){
            if(syllable()===s.words[s.round]){
                if(++s.round===3)finish('한글 세 글자를 조립했어요.');
                else {fx('ok');start();}
            }else{s.note='모양을 비교하고 다른 조각을 눌러 보세요.';fx('oops');}
        }else{
            const [i,j]=key.split('-');s.parts[i]=s.opts[i][j];s.note='';fx('tap');
        }
        draw();
    });
    function draw(){
        const done=s.round===3;
        root.innerHTML=`<div class="ta-board"><small>${done?'완성':(s.round+1)+' / 3　·　왼쪽 글자를 만들어요'}</small>
            <div>${done?s.words.join('　'):`${s.words[s.round]}　<span>→</span>　${syllable()}`}</div></div>`+
            (done?row(button('again','새 글자 조립하기',primary)):s.opts.map((opts,i)=>
                row(`<b>${['초성','중성','받침'][i]}</b>`,...opts.map((c,j)=>button(i+'-'+j,c==='·'?'없음':c,pressed(c===s.parts[i]))))).join('')+
                status(s.note||'각 줄에서 하나씩 골라요. 받침이 없으면 ‘없음’을 눌러요.')+
                row(button('test','맞춰 보기',primary+(syllable()==='?'?' disabled':''))));
    }
    draw();
}

function order(env){
    const {state:s,fx,finish}=env;
    const dishes=[['ラーメン','라멘'],['おにぎり','주먹밥'],['ぎょうざ','교자']];
    const words=[...dishes.map(([jp,kr],i)=>[jp+'を',kr+(i===2?'를':'을')]),['ひとつ','하나'],['ふたつ','둘'],['ください','주세요']];
    function reset(){
        const old=s.dish;
        s.dish=shuffle([0,1,2].filter(i=>i!==old))[0];s.number=3+Math.floor(Math.random()*2);
        s.chips=shuffle([0,1,2,3,4,5]);s.seq=[];s.note='';s.done=false;
    }
    if(!s.chips)reset();
    const root=surface(env,key=>{
        if(key==='new'){reset();fx('pop');}
        else if(key==='undo'){s.seq.pop();s.note='';fx('tap');}
        else if(key==='order'){
            s.done=s.seq.join()===[s.dish,s.number,5].join();
            if(s.done){finish('일본어로 주문했어요.');s.note='はい、どうぞ！　네, 여기 있습니다!';}
            else{s.note='메뉴, 수량, 주세요 순서로 주문해 보세요.';fx('oops');}
        }else{s.seq.push(+key);s.note='';fx('tap');}
        draw();
    });
    function draw(){
        const food=[
            '<ellipse cy="60" rx="49" ry="15" fill="#dc772d"/><path d="M-50 57Q0 79 50 57 Q40 99 0 95 Q-40 99-50 57" fill="#ca4934"/><path d="M-18 62q10 -28 21 0t21 0M6 57L54 17M6 55L51 9" stroke="#ffda87" stroke-width="4"/><circle cx="-21" cy="51" r="13" fill="#fff8df"/><circle cx="-21" cy="51" r="7" fill="#ffba36"/>',
            '<path d="M-14 21Q0 1 14 21L48 72Q55 94 30 95H-30Q-55 94-48 72Z" fill="#fff4d3"/><rect x="-18" y="49" width="36" height="46" rx="4" fill="#235247"/>',
            '<ellipse cy="79" rx="60" ry="17" fill="#56979b"/>'+[-26,0,26].map(x=>`<g transform="translate(${x},0)"><path d="M-25 76Q-17 11 26 61Q34 83-25 76" fill="#ffd68c" stroke="#ae5b37" stroke-width="2"/><path d="M-15 50L-12 63M-5 42L-1 59M6 43L10 60" stroke="#c3834f" stroke-width="3"/></g>`).join('')
        ][s.dish];
        root.innerHTML=`<div class="ta-yatai">${svg(140,104,'<g transform="translate(70 0)">'+food+'</g>')}<div><small>주문표</small>
          <strong>${dishes[s.dish][1]} ${words[s.number][1]} 주세요.</strong></div></div>
          <div class="ta-phrase" lang="ja">${s.seq.map(i=>words[i][0]).join('　')||'＿＿　＿＿　＿＿'}</div>
          <div class="ta-grid ta-menu">${s.chips.map(i=>button(i,`<span lang="ja">${words[i][0]}</span><small>${words[i][1]}</small>`,s.done||s.seq.includes(i)||s.seq.length===3?'disabled':'')).join('')}</div>`+
          status(s.note||'메뉴부터 골라 문장을 완성해 보세요.')+
          (s.done?row(button('new','다른 메뉴 주문',primary)):row(button('undo','한 칸 취소',s.seq.length?'':'disabled'),button('order','주문하기',primary+(s.seq.length===3?'':' disabled'))));
    }
    draw();
}

export const activities={
    hyeokmyeonggadeul:{title:'축제 일정 짜기',hint:'공연은 20분, 이동은 매번 10분. 세 공연을 처음부터 끝까지 보세요.',mount:parade},
    sajupinggye:{title:'오행 뽑기',hint:'관심사를 고르고 바퀴를 돌려 오늘의 핑계를 뽑아 보세요.',mount:fortune},
    geuljaengideul:{title:'한 줄 엽서 만들기',hint:'한 줄을 쓰고 바다의 색을 골라 나만의 엽서를 만드세요.',mount:postcard},
    'aeiou-kr':{title:'한글 조립하기',hint:'자음과 모음을 골라 세 글자를 완성해 보세요.',mount:hangul},
    'aeiou-jp':{title:'일본어로 주문하기',hint:'주문표를 보고 일본어 조각 세 개로 주문해 보세요.',mount:order}
};
