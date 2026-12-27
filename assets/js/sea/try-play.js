// Four self-contained activities. Only serialisable progress lives in state.
// DOM nodes, pointer capture and the timing loop all belong to one visit.
const random=n=>Math.floor(Math.random()*n);
function shuffled(n){
    const ids=Array.from({length:n},(_,i)=>i);
    for(let i=n-1;i>0;i--){
        const j=random(i+1);
        [ids[i],ids[j]]=[ids[j],ids[i]];
    }
    return ids;
}
const svg=(box,s)=>'<svg aria-hidden="true" viewBox="'+box+'" xmlns="http://www.w3.org/2000/svg">'+s+'</svg>';
const circle=(x,y,r,c)=>'<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+c+'"/>';
const dots=(n,count)=>'<span class="tp-dots" aria-hidden="true">'+Array.from({length:n},(_,i)=>'<i class="'+(i<count?'tp-lit':'')+'"></i>').join('')+'</span>';
const replay='<button type="button" class="primary tp-again">한 번 더</button>';

function grappler(home){
    const color=home?'#89e3e2':'#fe9376', shade=home?'#3e84ad':'#bc4155';
    return `<g class="tp-${home?'blue':'red'}"><g transform="${home?'':'translate(420 0) scale(-1 1)'}" stroke="#221b37" stroke-width="3.6" stroke-linejoin="round" stroke-linecap="round">
        <path d="M145 101L162 122 169 149H196L196 142 184 137 181 111 157 87Z" fill="${shade}"/>
        <path d="M140 85L120 118 81 138 72 134 65 142 78 152 135 138 164 103Z" fill="${color}"/>
        <path d="M86 135l4 13m76-10h17" fill="none"/>
        <path d="M169 50Q141 51 132 75L121 100 166 117 170 99 196 63Z" fill="${color}"/>
        <path d="M137 70L174 91 169 100 132 84Z" fill="${shade}" stroke="none"/>
        <path d="M133 82l36 15M156 92l-3 20m5-18 9 16" stroke-width="7"/>
        <path d="M181 60l-7 20" stroke="#fff0dc" stroke-width="7"/>
        <path d="M168 50q-2-33 26-26 13 6 9 29l-9 11q-17 0-26-14" fill="#fabf91"/>
        <path d="M163 47l-2-19q9-17 26-10l-3-6q27 3 21 21l-19 1-8 14-4-5-3 8Z" fill="#362535"/>
        <path d="M162 34l39-11" stroke="${color}" stroke-width="6"/>
        <path d="M190 42l9 3m-4 3v2" fill="none"/>
        <path d="M161 59q-20 6-11 21l22 11 36-15-7-16-30 10Z" fill="${color}"/>
        <path d="M201 62l9-6 8 7-3 8-9 3Z" fill="#ffc393"/>
        <path d="M190 65l6 15" stroke="${shade}" stroke-width="5"/>
    </g></g>`;
}

function match({body,state:s,signal,fx,finish}){
    const slow=matchMedia('(prefers-reduced-motion: reduce)').matches;
    if(s.you==null)Object.assign(s,{you:0,other:0,wins:0,slow});
    body.innerHTML=`<div class="tp-game">
        <div class="tp-score"></div>
        <div class="tp-arena">${svg('0 0 420 170',`
            <path fill="#342344" d="M0 16Q210 74 420 16V170H0Z"/>
            <path d="M0 0Q210 75 420 0" fill="none" stroke="#b78274" stroke-width="2"/>
            ${Array.from({length:19},(_,i)=>circle(10+i*22,4+34*(1-((i-9)/9)**2),3.5,'#ffdc90')).join('')}
            <ellipse cx="210" cy="143" rx="249" ry="45" fill="#42728a"/>
            <ellipse cx="210" cy="143" rx="173" ry="28" fill="#33556a" stroke="#ffdc9c" stroke-width="3"/>
            <ellipse cx="210" cy="148" rx="137" ry="10" fill="#212142" opacity=".55"/>
            ${grappler(true)+grappler(false)}`)}</div>
        <div class="tp-track"><div></div><i></i></div>
        <div class="tp-say" role="status"></div>
        <div class="tp-actions"><button type="button" class="tp-speed"></button><button type="button" class="primary tp-grip"></button></div>
    </div>`;
    const el=c=>body.querySelector('.tp-'+c);
    const over=()=>s.you===3||s.other===3;
    let frame=0,start=performance.now(),pause=0,position=0,target=.5;
    const width=()=>s.slow ? .325 : .215;
    function score(){
        el('score').innerHTML='<span>나 '+dots(3,s.you)+'</span><small>통산 '+s.wins+'승</small><span>'+dots(3,s.other)+' 상대</span>';
        el('score').setAttribute('aria-label','나 '+s.you+'점, 상대 '+s.other+'점');
        el('grip').textContent=over()?'다시 겨루기':'기술 걸기';
        el('speed').textContent=s.slow?'보통 속도로':'천천히';
        el('speed').hidden=over();
        if(over())el('say').textContent=s.you===3?'한판승!  '+s.you+' 대 '+s.other:'아쉬운 패배  '+s.you+' 대 '+s.other;
    }
    function round(now){
        start=now;
        target=.33+Math.random()*.34;
        const zone=el('track').firstElementChild;
        zone.style.width=(width()*100)+'%';
        zone.style.left=((target-width()/2)*100)+'%';
        position=0;
        el('track').lastElementChild.style.left='0%';
    }
    function tick(now){
        if(over()||signal.aborted)return;
        if(now>=start){
            position=1-Math.abs((now-start)/(s.slow?2150:1250-80*s.you)%2-1);
            el('track').lastElementChild.style.left=(position*100)+'%';
        }
        frame=requestAnimationFrame(tick);
    }
    el('speed').onclick=()=>{
        s.slow=!s.slow;
        round(performance.now());
        score();
        fx('tap');
    };
    el('grip').onclick=()=>{
        const now=performance.now();
        if(now<pause)return;
        if(over()){
            s.you=s.other=0;
            cancelAnimationFrame(frame);
            tick(now);
            el('say').textContent='먼저 세 번 성공하면 승리!';
            fx('tap');
        }else{
            const ok=Math.abs(position-target)<=width()/2;
            if(ok)s.you++;else s.other++;
            fx(ok?'ok':'oops');
            const arena=el('arena');
            arena.className='tp-arena';
            void arena.offsetWidth;
            arena.classList.add(ok?'tp-win':'tp-slip');
            el('say').textContent=ok?['균형 빼앗기 성공!','넘기기 성공!','한판승!'][s.you-1]:'상대가 반격했어요. 금빛 구간을 노려 보세요.';
            pause=now+470;
            if(s.you===3){s.wins++;finish('매트 위 한판승!');}
        }
        score();
        if(!over())round(Math.max(now,pause));
    };
    el('say').textContent='먼저 세 번 성공하면 승리!';
    score();
    round(start);
    tick(start);
    signal.addEventListener('abort',()=>cancelAnimationFrame(frame),{once:true});
}

function jelly({body,state:s,fx,finish}){
    if(!s.popped)Object.assign(s,{popped:[],cycle:0});
    const themes=[['복숭아','#ff9895','#d95d90'],['청포도','#b9f49b','#4dbca0'],['라벤더','#dcc1ff','#996ad8']];
    body.innerHTML=`<div class="tp-game">
        <div class="tp-score"><span class="tp-fruit"></span><span class="tp-total" role="status"></span></div>
        <div class="tp-tray">
            <button type="button" aria-label="말랑이 주무르기" class="tp-squish">
                <span class="tp-gum"><i></i><b></b><b></b><em></em></span>
            </button>
        </div>
        <div class="tp-bubbles">${Array.from({length:6},(_,i)=>'<button type="button" aria-label="'+(i+1)+'번 버블" class="tp-bubble"></button>').join('')}</div>
        <div class="tp-actions"><button type="button" class="tp-reset">다시 부풀리기</button><button type="button" class="tp-switch">향 바꾸기</button></div>
    </div>`;
    const el=c=>body.querySelector('.tp-'+c), toy=el('squish'),gum=el('gum');
    const bubbles=Array.from(body.querySelectorAll('.tp-bubble'));
    function draw(){
        const [name,a,b]=themes[s.cycle%themes.length];
        el('game').style.setProperty('--tp-a',a);
        el('game').style.setProperty('--tp-b',b);
        el('fruit').textContent=name+' 말랑이';
        el('total').textContent=s.popped.length===6?'모두 톡!':'톡 '+s.popped.length+' / 6';
        bubbles.forEach((button,i)=>button.setAttribute('aria-pressed',String(s.popped.includes(i))));
    }
    function burst(i){
        if(s.popped.includes(i)){
            s.popped=s.popped.filter(n=>n!==i);
            fx('tap');
        }else{
            s.popped.push(i);
            fx('pop');
            if(s.popped.length===6)finish('말랑이 버블 여섯 개를 모두 터뜨렸어요.');
        }
        draw();
    }
    function reset(){s.popped=[];draw();}
    bubbles.forEach((button,i)=>button.onclick=()=>burst(i));
    el('reset').onclick=()=>{fx('tap');reset();};
    el('switch').onclick=()=>{s.cycle++;fx('tap');draw();};
    let active=null,x=0,y=0;
    function press(dx,dy){
        const a=Math.max(-1,Math.min(1,dx/85)),v=Math.max(-1,Math.min(1,dy/78));
        gum.classList.add('tp-down');
        gum.style.transform=`translate(${a*18}px,${v*9}px) rotate(${a*13}deg) scale(${1.17+.13*v},${.69-.17*v})`;
    }
    function release(){
        active=null;
        gum.classList.remove('tp-down');
        gum.style.transform='';
    }
    function squeeze(){
        if(s.popped.length===6)reset();
        burst(bubbles.findIndex((_,i)=>!s.popped.includes(i)));
    }
    toy.onpointerdown=e=>{
        if(active!==null||e.button!==0)return;
        active=e.pointerId;
        toy.setPointerCapture(active);
        x=e.clientX;y=e.clientY;
        press(0,0);
    };
    toy.onpointermove=e=>{if(e.pointerId===active)press(e.clientX-x,e.clientY-y);};
    toy.onpointerup=e=>{if(e.pointerId===active){release();squeeze();}};
    toy.onlostpointercapture=toy.onpointercancel=e=>{if(e.pointerId===active)release();};
    toy.onkeydown=e=>{
        if(![' ','Enter'].includes(e.key))return;
        if(e.repeat)e.preventDefault();
        else press(0,0);
    };
    toy.onkeyup=toy.onblur=release;
    toy.onclick=e=>{if(!e.detail)squeeze();};
    draw();
}

const fighters=[
    ['바람 토끼','삼각 조르기','#ffdec8'],['여울 여우','허리 후리기','#ff955e'],
    ['달밤 곰','어깨로 메치기','#cc906e'],['바위 판다','가로누르기','#fff4de'],
    ['파도 물개','다리 걸기','#a3cce2'],['모래 사자','발목 잡기','#ffbd56'],
    ['솔잎 고양이','빗당겨 치기','#abb4ee'],['별빛 코알라','팔가로누워꺾기','#b3c7c9']
];
function animal(id){
    const c=fighters[id][2],ink='#302137',cream='#fff5df';
    const ear=[
        '<ellipse cx="34" cy="24" rx="10" ry="21" fill="'+c+'"/><ellipse cx="34" cy="23" rx="5" ry="15" fill="#f8a9ab"/>',
        '<path d="M19 50L14 16Q14 11 20 15L47 31Z" fill="'+c+'"/><path d="M22 36L21 22 33 29Z" fill="'+ink+'"/>',
        circle(27,32,15,c)+circle(27,32,9,ink),
        circle(27,32,16,ink),'',circle(25,33,12,c),
        '<path d="M19 45L19 14 48 30Z" fill="'+c+'"/><path d="M24 35L24 23 34 28Z" fill="#ffc3c8"/>',
        circle(22,37,20,c)+circle(22,37,13,cream)
    ][id];
    const mirror=s=>s+'<g transform="translate(120) scale(-1 1)">'+s+'</g>';
    return svg('0 0 120 110',`
        ${id===5?Array.from({length:10},(_,i)=>circle(60+35*cosTurn(i),54+33*sinTurn(i),16,'#b45039')).join(''):''}
        ${mirror(ear)}
        <path d="M18 110L26 89Q60 65 94 89L102 110Z" fill="${id%2?'#498bc9':'#f8efdf'}"/>
        <path d="M34 86L64 109M86 86L57 109" stroke="#19243f" stroke-width="8"/>
        <path d="M21 55Q28 23 60 24Q97 23 100 60Q103 91 60 91Q15 89 21 55" fill="${c}"/>
        ${id===3?mirror(circle(42,57,13,ink)):''}
        ${id===1?mirror('<path d="M21 57Q45 58 60 80V91Q20 88 21 57" fill="'+cream+'"/>'):''}
        ${id===6?mirror('<path d="M54 27L55 44 48 29Z" fill="#6569ab"/>'):''}
        ${mirror(circle(42,56,5,ink)+circle(43,54,1.75,'white')+circle(34,66,4,'#ef9b86'))}
        ${mirror(circle(52,71,11,cream))}
        <ellipse fill="${ink}" cx="60" cy="66" rx="${id===7?9:5}" ry="${id===7?11:4}"/>
        <path d="M60 67V72Q55 77 51 72M60 72Q66 77 69 72" fill="none" stroke="${ink}" stroke-width="2.6" stroke-linecap="round"/>
        ${[4,6].includes(id)?mirror('<path d="M38 71L14 68M38 75L13 80" stroke="'+ink+'" stroke-width="2"/>'):''}
    `);
}
const cosTurn=i=>Math.cos(i*Math.PI/5),sinTurn=i=>Math.sin(i*Math.PI/5);
function cup({body,state:s,fx,finish}){
    function reset(){s.seeds=shuffled(8);s.picks=[];}
    if(!s.seeds)reset();
    function draw(focus){
        const list=s.seeds.concat(s.picks), n=s.picks.length;
        const stage=n===7?'우승':n===6?'결승':n>=4?'4강 '+(n-3)+'경기':'8강 '+(n+1)+'경기';
        const pair=list.slice(2*n,2*n+2);
        function half(side){
            const spot=i=>'<span class="'+((i===2*n||i===2*n+1)&&n<7?'tp-hot':'')+'">'+(list[i]==null?'·':fighters[list[i]][0].split(' ')[1])+'</span>';
            const a=side*4;
            return `<div class="tp-half"><div>${[a,a+1,a+2,a+3].map(spot).join('')}</div><div>${spot(8+a/2)+spot(9+a/2)}</div><div>${spot(12+side)}</div></div>`;
        }
        body.innerHTML=`<div class="tp-game">
            <div class="tp-score"><strong aria-live="polite">${stage}</strong>${dots(7,n)}</div>
            <div class="tp-tree">${half(0)}<span>♛</span>${half(1)}</div>
            <div class="tp-pair ${n===7?'tp-champion':''}">${pair.map(id=>n===7?
                '<section>'+animal(id)+'<strong>'+fighters[id][0]+' 우승!</strong></section>':
                '<button type="button" class="tp-pick">'+animal(id)+'<strong>'+fighters[id][0]+'</strong><small>'+fighters[id][1]+'</small></button>').join('')}</div>
            <div class="tp-actions"><button type="button" class="tp-back" ${n?'':'disabled'}>선택 취소</button>
            <button type="button" class="tp-redraw">새 대진 뽑기</button></div>
        </div>`;
        const buttons=body.querySelectorAll('.tp-pick');
        buttons.forEach((b,i)=>b.onclick=e=>{
            s.picks.push(pair[i]);
            if(n===6)finish(fighters[pair[i]][0]+' 우승!');
            fx(n===6?'ok':'tap');
            draw(!e.detail);
        });
        body.querySelector('.tp-back').onclick=e=>{s.picks.pop();fx('tap');draw(!e.detail);};
        const redraw=body.querySelector('.tp-redraw');
        redraw.onclick=e=>{reset();fx('tap');draw(!e.detail);};
        if(focus)(buttons[0]||redraw).focus({preventScroll:true});
    }
    draw(false);
}

const places=[
    ['달빛옥','온국수',7,'#b94143','<path d="M9 26H51Q46 48 30 48Q14 46 9 26" fill="#e66759"/><ellipse cx="30" cy="26" rx="21" ry="6" fill="#ffcf76"/><path d="M15 25Q26 20 33 27T46 25M26 26V12M31 26V12" stroke="#fff4ca" stroke-width="3" fill="none"/><path d="M20 15L50 7M20 15L50 14" stroke="#844731" stroke-width="2"/>'],
    ['푸른뜰','딸기 케이크',6,'#167867','<path fill="#fff7d5" d="M9 23L42 12 52 25V44H9Z"/><path d="M9 34H52M9 25H52" stroke="#fb9398" stroke-width="5"/>'+circle(31,16,8,'#e43a51')+'<path stroke="#008766" stroke-width="4" d="M25 8L31 12 38 7"/>'],
    ['솔잎집','버섯 만두',5,'#255c8a','<ellipse cx="30" cy="36" rx="25" ry="10" fill="#6b989d"/>'+[6,23,14].map((x,i)=>'<g transform="translate('+x+' '+(i===2?25:14)+')"><path d="M0 14Q8-10 28 13Q16 24 0 14" fill="#fff1be" stroke="#bb8150" stroke-width="2"/><path d="M8 11L10 5M15 10V4M20 11L18 6" stroke="#cd9152" stroke-width="2"/></g>').join('')],
    ['소금여울','새우 초밥',9,'#cb5343','<ellipse cx="30" cy="40" rx="26" ry="8" fill="#526886"/><rect x="11" y="23" width="34" height="17" rx="7" fill="#fffde4"/><path d="M6 28Q10 5 40 19L56 11 52 21 56 29 41 24Q24 18 6 28" fill="#f57952"/><path d="M19 17L22 23M26 16L29 22M33 17L36 22" stroke="#ffe5ae" stroke-width="4"/>'],
    ['별다방','꿀 토스트',4,'#a86132','<path d="M11 42V23Q1 7 30 7Q59 7 49 23V42Z" fill="#ffdc91" stroke="#a36034" stroke-width="4"/><rect x="16" y="18" width="29" height="18" rx="8" fill="#e99029"/><path d="M23 23L33 19 38 28 28 32Z" fill="#fff6ae"/>'],
    ['숯불담','숯불 스테이크',12,'#7d3652','<ellipse cx="30" cy="33" rx="26" ry="15" fill="#47546c"/><path d="M13 17Q30 4 46 24T23 38Q3 36 13 17" fill="#ac563d"/><path stroke="#5f3131" stroke-width="3" d="M17 18L13 27M27 17L18 34M34 21L25 37M41 25L33 39"/>'+circle(46,15,6,'#4b9558')]
];
const orders=[
    [0,'서쪽에서 6닢 넘는 따뜻한 한 그릇'],
    [1,'동쪽에서 6닢 이하로 먹는 과일 디저트'],
    [2,'서쪽에서 정확히 5닢인 한 끼'],
    [3,'동쪽에서 10닢 안에 먹는 해산물 요리'],
    [4,'서쪽에서 가장 저렴한 달콤한 간식'],
    [5,'동쪽에서 가장 비싼 불맛 나는 요리']
];

function hunt({body,state:s,fx,finish}){
    function reset(){s.orders=shuffled(6).slice(0,3);s.completed=0;s.tries=0;}
    if(!s.orders)reset();
    function draw(){
        const done=s.completed===3;
        body.innerHTML=`<div class="tp-game">
            <div class="tp-score"><strong>가상의 식당 지도</strong>${dots(3,s.completed)}</div>
            <div class="tp-order" role="status"></div>
            <div class="tp-map">
                <span>서쪽 부두</span><span>동쪽 부두</span>
                ${places.map(([name,dish,price,color,art])=>`<button type="button" class="tp-house" style="--tp-roof:${color}">
                    ${svg('0 0 60 54',art)}<span><strong>${name}</strong><small>${dish} · ${price}닢</small></span></button>`).join('')}
            </div>
            <div class="tp-note" aria-live="polite"></div>
        </div>`;
        const note=body.querySelector('.tp-note'),order=body.querySelector('.tp-order');
        const houses=body.querySelectorAll('.tp-house');
        const prompt=()=>{
            order.textContent=(s.completed+1)+'번째 주문  ·  '+orders[s.orders[s.completed]][1];
        };
        const result=()=>{
            houses.forEach(h=>h.disabled=true);
            order.textContent='주문 세 건 완료!  '+s.tries+'번 만에 찾았어요.';
            note.innerHTML=replay;
            note.firstChild.onclick=()=>{fx('tap');reset();draw();body.querySelector('.tp-house').focus({preventScroll:true});};
        };
        if(done){result();return;}
        prompt();
        houses.forEach((house,i)=>house.onclick=()=>{
            const wanted=orders[s.orders[s.completed]][0];
            s.tries++;
            if(i!==wanted){
                fx('oops');
                note.textContent=(i%2!==wanted%2?'다리 건너편을 살펴보세요.':'같은 부두에서 메뉴와 가격을 다시 살펴보세요.');
                return;
            }
            fx('ok');
            s.completed++;
            body.querySelector('.tp-score span').outerHTML=dots(3,s.completed);
            if(s.completed===3){
                result();
                finish('항구 식당 세 곳을 찾았어요!');
                note.firstChild.focus({preventScroll:true});
            }else{
                note.textContent=places[i][0]+' 주문 완료!';
                prompt();
            }
        });
    }
    draw();
}

export const activities={
    yusulga:{title:'매트 위 한판',hint:'흰 선이 금빛 구간에 들어오면 기술을 거세요.',mount:match},
    jomooljomool:{title:'말랑이 작업실',hint:'말랑이를 꾹 눌러 당기거나 버블 여섯 개를 톡톡 터뜨려 보세요.',mount:jelly},
    jiujitsu:{title:'나만의 우승 대진표',hint:'여덟 선수 중 매 경기 승자를 골라 우승자를 정해 보세요.',mount:cup},
    'black-white-chef':{title:'항구 식당 탐정',hint:'주문에 맞는 식당을 지도에서 세 번 찾아보세요.',mount:hunt}
};
