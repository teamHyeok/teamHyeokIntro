// Five pocket-sized activities. Only the visitor's garden survives a page reload.
const series=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('');
const pad=n=>String(n).padStart(2,'0');
const clock=minutes=>pad(Math.floor(minutes/60))+':'+pad(minutes%60);
const dateKey=d=>[d.getFullYear(),pad(d.getMonth()+1),pad(d.getDate())].join('-');
function layout(body,name,markup){
    body.innerHTML=`<section class="td-app td-${name}">${markup}</section>`;
    return selector=>body.querySelector(selector);
}
function every(signal,ms,fn){
    const id=setInterval(fn,ms);
    signal.addEventListener('abort',()=>clearInterval(id),{once:true});
}
const buttons=(items,prefix)=>items.map((s,i)=>`<button type="button" data-${prefix}="${i}">${s}</button>`).join('');
const stars=(n,w,h)=>series(n,i=>`<path transform="translate(${(i*83+37)%w} ${(i*29+13)%h}) scale(${.38+.29*(i%4)})" fill="#ffeabb" d="M0-4 1-1 4 0 1 1 0 4-1 1-4 0-1-1Z"/>`);

function phone({body,state,fx,finish,signal}){
    const tools=['메모','시계','날짜','전등','뽑기','계수기'], themes=['세이지','종이','밤바다'];
    state.apps??=[0,1];
    state.tint??=0;
    const $=layout(body,'pocket',`
      <div class="td-handset">
        <div class="td-glass">
          <div class="td-status"><i></i><span></span><b></b></div>
          <div class="td-contents"></div>
        </div>
        <button class="td-home" aria-label="위젯으로 돌아가기">홈</button>
      </div>
      <div class="td-editor">
        <div class="td-sub">화면 색</div>
        <div class="td-paints">${buttons(themes,'paint')}</div>
        <div class="td-sub">앱 <span class="td-count"></span></div>
        <div class="td-picks">${buttons(tools,'pick')}</div>
        <div class="td-note" role="status">목록을 누른 순서로 놓여요.</div>
      </div>`);
    const glass=$('.td-glass'), content=$('.td-contents'), note=$('.td-note');
    function tick(){
        const d=new Date(), time=clock(d.getHours()*60+d.getMinutes());
        $('.td-status span').textContent=time;
        if($('.td-watch'))$('.td-watch').textContent=time+':'+pad(d.getSeconds());
    }
    function home(){
        glass.dataset.tint=state.tint;
        glass.classList.remove('td-lit');
        $('.td-count').textContent=state.apps.length+' / 3';
        body.querySelectorAll('[data-pick]').forEach((b,i)=>b.setAttribute('aria-pressed',state.apps.includes(i)));
        body.querySelectorAll('[data-paint]').forEach((b,i)=>b.setAttribute('aria-pressed',state.tint===i));
        content.innerHTML=state.apps.map(i=>`<button type="button" data-open="${i}">${tools[i]}</button>`).join('');
    }
    function launch(i){
        const d=new Date();
        content.innerHTML=[
            '<textarea class="td-jot" maxlength="120" aria-label="한 줄 메모" placeholder="메모 쓰기"></textarea>',
            '<b class="td-watch"></b>',
            `<b>${d.getMonth()+1}월 ${d.getDate()}일</b><small>${'일월화수목금토'[d.getDay()]}요일</small>`,
            '<button type="button" data-light>빛 켜기</button>',
            '<b class="td-dice"></b><button type="button" data-roll>주사위 굴리기</button>',
            `<b class="td-number">${state.n||0}</b><button type="button" data-plus>하나 더</button>`
        ][i];
        if(i===0){
            const area=$('.td-jot');
            area.value=state.memo||'';
            area.oninput=()=>{state.memo=area.value;};
        }
        if(i===4)roll();
        tick();
        (content.querySelector('textarea,button')||$('.td-home')).focus({preventScroll:true});
        note.textContent='아래 홈 버튼을 누르면 위젯으로 돌아와요.';
        finish(tools[i]+' 열기 성공');
    }
    function roll(){ $('.td-dice').textContent=String(1+Math.floor(Math.random()*6)); }
    $('.td-pocket').onclick=e=>{
        const b=e.target.closest('button');
        if(!b)return;
        fx('tap');
        if(b.hasAttribute('data-open'))return launch(+b.dataset.open);
        if(b.hasAttribute('data-light')){
            b.textContent=glass.classList.toggle('td-lit')?'빛 끄기':'빛 켜기';
            return;
        }
        if(b.hasAttribute('data-roll'))return roll();
        if(b.hasAttribute('data-plus')){
            state.n=(state.n||0)+1;
            $('.td-number').textContent=String(state.n);
            return;
        }
        note.textContent='왼쪽 위젯의 앱 이름을 눌러 보세요.';
        if(b.hasAttribute('data-paint'))state.tint=+b.dataset.paint;
        if(b.hasAttribute('data-pick')){
            const i=+b.dataset.pick, k=state.apps.indexOf(i);
            if(k>=0&&state.apps.length===1){note.textContent='앱 하나는 남겨 주세요.';return;}
            if(k<0&&state.apps.length>=3){note.textContent='먼저 앱 하나를 빼 주세요.';return;}
            if(k<0)state.apps.push(i);
            else state.apps.splice(k,1);
        }
        home();
    };
    home();tick();every(signal,1000,tick);
}

function timer({body,state,fx,finish,signal}){
    const times=[10,30,60];
    state.duration??=10;
    state.left??=state.duration*1000;
    const $=layout(body,'focus',`
      <div class="td-dial">
        <svg class="td-art" viewBox="0 0 240 240" aria-hidden="true">
          <circle cx="120" cy="120" r="110" fill="#422939" stroke="#b77142" stroke-width="5"/>
          <circle cx="120" cy="120" r="102" fill="#103c42" stroke="#ffd384" stroke-width="6"/>
          <circle cx="120" cy="120" r="94" stroke="#e4ac67" stroke-width="1"/>
          ${series(60,i=>`<path d="M120 31v${i%5?5:11}" transform="rotate(${i*6} 120 120)" stroke="${i%5?'#9fbab1':'#ffda94'}" stroke-width="${i%5?1:3}"/>`)}
          <circle cx="120" cy="120" r="70" stroke="#225b5e" stroke-width="5"/>
          <circle class="td-progress" pathLength="1" cx="120" cy="120" r="70" stroke="#8ee4cb" stroke-width="5" transform="rotate(-90 120 120)"/>
          <path class="td-hand" fill="#ff7b63" d="M120 24 125 46H115Z"/>
        </svg>
        <div class="td-read"><span></span><strong role="timer"></strong><small></small></div>
      </div>
      <div class="td-row">${buttons(['10초','30초','1분'],'seconds')}</div>
      <div class="td-row"><button class="td-run primary"></button><button class="td-reset">처음으로</button></div>
      <div class="td-note" role="status"></div>`);
    let end=0;
    const run=$('.td-run'), note=$('.td-note'), choices=body.querySelectorAll('[data-seconds]');
    function paint(){
        const seconds=Math.ceil(state.left/1000), fraction=state.left/(state.duration*1000);
        $('.td-progress').setAttribute('stroke-dasharray',fraction+' 1');
        $('.td-hand').setAttribute('transform','rotate('+(1-fraction)*360+' 120 120)');
        $('.td-read strong').textContent=clock(seconds);
        $('.td-read span').textContent=end?'집중 중':!seconds?'집중 완료':state.left<state.duration*1000?'잠시 멈춤':'순공 시간';
        $('.td-read small').textContent='누적 '+(state.total||0)+'초';
        run.textContent=end?'일시 정지':!seconds?'다시 시작':state.left<state.duration*1000?'이어 하기':'집중 시작';
        choices.forEach((b,i)=>{
            b.disabled=!!end;
            b.setAttribute('aria-pressed',state.duration===times[i]);
        });
    }
    function pause(){
        if(!end)return;
        state.left=Math.max(1,end-performance.now());
        end=0;
    }
    const reminder='다른 탭으로 가거나 체험을 닫으면 멈춰요.';
    function reset(){
        end=0;state.left=state.duration*1000;
        note.textContent=reminder;
        paint();
    }
    choices.forEach((b,i)=>b.onclick=()=>{state.duration=times[i];reset();fx('tap');});
    $('.td-reset').onclick=()=>{reset();fx('tap');};
    run.onclick=()=>{
        fx('tap');
        if(end)pause();
        else if(!document.hidden){
            if(!state.left)reset();
            note.textContent=reminder;
            end=performance.now()+state.left;
        }
        paint();
    };
    document.addEventListener('visibilitychange',()=>{
        if(document.hidden&&end){pause();note.textContent='화면을 떠나서 멈췄어요. 이어서 집중해 보세요.';paint();}
    },{signal});
    signal.addEventListener('abort',pause,{once:true});
    every(signal,80,()=>{
        if(!end)return;
        state.left=Math.max(0,end-performance.now());
        if(!state.left){
            end=0;
            state.total=(state.total||0)+state.duration;
            fx('ok');finish(state.duration+'초 집중을 마쳤어요');
        }
        paint();
    });
    note.textContent=reminder;paint();
}

const modDay=m=>(m+1440)%1440;
function bedtime({body,state,fx,finish}){
    const rounds=[450,510,390,480];
    state.round??=0;
    state.wake??=420;
    state.bed??=1320;
    const $=layout(body,'night',`
      <div class="td-scene">
        <svg class="td-art" viewBox="0 0 480 146" aria-hidden="true">
          <defs><linearGradient id="td-sky" x2="0" y2="1">
          <stop stop-color="#171539"/><stop offset=".57" stop-color="#695387"/><stop offset="1" stop-color="#ffab91"/>
          </linearGradient></defs>
          <rect width="480" height="146" fill="url(#td-sky)"/>${stars(41,480,83)}
          <path d="M44 91Q240 -48 436 91" stroke="#ffe4b8" stroke-dasharray="3 7" opacity=".7"/>
          <g class="td-moon"><circle r="19" fill="#ffebaa"/><path fill="#e8ba86" d="M-11 3a5 5 0 1 0 .01 0M7-11a3 3 0 1 0 .01 0M5 7a2 2 0 1 0 .01 0"/></g>
          <path d="M0 68 36 53 83 86 127 74 203 99 211 103 299 94 347 71 383 84 408 54 480 80V115H0Z" fill="#614165"/>
          <path d="M0 83 41 70 89 98 145 90 216 106 300 105 359 92 422 85 480 64V119H0Z" fill="#332847"/>
          <path d="M0 107H480V146H0Z" fill="#19274b"/>
          ${series(48,i=>`<path d="M${(i*39)%466} ${111+i*13%36}h${5+i%10}" stroke="${i%4?'#705282':'#c58988'}"/>`)}
          <g transform="translate(380,97)">
            <path fill="#fff2db" d="M-8 0-5-29H5L8 0Z"/><path fill="#d24a52" d="M-7-6 6-11 5-17-6-12ZM-9-35 0-43 9-35Z"/>
            <rect x="-5" y="-35" width="10" height="7" fill="#ffe688"/>
            <path fill="#ffe6a1" opacity=".38" d="M-5-35-126-47-126-21-5-30Z"/>
          </g>
          <g class="td-skiff"><path d="M-28 0H28L17 10H-18Z" fill="#cf6b49" stroke="#ffc56b"/>
          <path d="M0-40V0" stroke="#e1a460" stroke-width="2"/><path d="M-2-37-23-4H-2ZM3-31 18-4H3Z" fill="#fff0b3"/>
          <path d="M0-40H15L0-34Z" fill="#fa6a69"/></g>
        </svg>
      </div>
      <div class="td-voyage"><div><small>꿈속 항해</small><b></b></div>
        <label><small>기상 시각</small><select aria-label="기상 시각">${series(48,i=>`<option value="${i*30}">${clock(i*30)}</option>`)}</select></label>
      </div>
      <div class="td-row"><button data-adjust="-15">−15분</button><div class="td-set"><small>잠들 시각</small><b></b></div><button data-adjust="15">+15분</button></div>
      <input class="td-slide" type="range" min="0" max="1425" step="15" aria-label="잠들 시각 조절">
      <div class="td-note" role="status"></div>
      <button class="primary td-check">알람 맞춰 보기</button>
      <small>시각 맞히기 놀이예요. 실제 알람은 울리지 않아요.</small>`);
    const check=$('.td-check'), slide=$('.td-slide'), note=$('.td-note');
    const length=()=>rounds[state.round%rounds.length];
    const error=()=>modDay(state.bed+length()-state.wake+720)-720;
    function update(){
        const n=length(),u=.5+error()/1440;
        const x=44+392*u,y=91-278*u*(1-u);
        $('.td-moon').setAttribute('transform',`translate(${x} ${y})`);
        $('.td-skiff').setAttribute('transform',`translate(${x} 115)`);
        $('.td-voyage b').textContent=Math.floor(n/60)+'시간'+(n%60?' '+n%60+'분':'');
        $('.td-set b').textContent=clock(state.bed);
        slide.value=state.bed;
        slide.setAttribute('aria-valuetext',clock(state.bed));
        note.textContent=state.won?'제시간에 도착했어요!':'이대로 출항하면 '+clock(modDay(state.bed+n))+'에 도착해요.';
        check.textContent=state.won?'다음 항해':'알람 맞춰 보기';
    }
    $('select').value=state.wake;
    $('select').onchange=e=>{state.wake=+e.target.value;state.won=false;update();fx('tap');};
    slide.oninput=()=>{state.bed=+slide.value;state.won=false;update();};
    body.querySelectorAll('[data-adjust]').forEach(b=>b.onclick=()=>{
        state.bed=modDay(state.bed+Number(b.dataset.adjust));state.won=false;update();fx('tap');
    });
    check.onclick=()=>{
        if(state.won){state.round++;state.won=false;update();fx('tap');return;}
        const n=error();
        if(n){
            note.textContent='잠들 시각을 '+Math.abs(n)+'분 더 '+(n>0?'앞당겨':'늦춰')+' 보세요.';
            fx('oops');return;
        }
        state.won=true;update();fx('ok');finish('달빛 항해를 마쳤어요');
    };
    update();
}

function mirror({body,state,fx,finish}){
    const $=layout(body,'ritual',`
      <div class="td-reflection">
        <svg class="td-art" viewBox="0 0 440 238" aria-hidden="true">
          <defs><linearGradient id="td-haze" x2="0" y2="1"><stop stop-color="#613e6c"/><stop offset="1" stop-color="#f69075"/></linearGradient>
          <clipPath id="td-frame"><ellipse cx="220" cy="120" rx="154" ry="97"/></clipPath></defs>
          <g transform="translate(220 120) scale(1.57 1)">
          ${series(60,i=>`<path fill="#d88851" d="M-3 95H3L0 ${i%2?111:119}Z" transform="rotate(${6*i})"/>`)}
          </g>
          <ellipse cx="220" cy="120" rx="163" ry="105" stroke="#f2bd72" stroke-width="2" fill="#994e4b"/>
          <g clip-path="url(#td-frame)">
            <rect width="440" height="238" fill="url(#td-haze)"/>${stars(38,440,220)}
            <g class="td-sun"><circle r="88" fill="#ffe8b4" opacity=".17"/><circle r="60" fill="#ffeabf" opacity=".29"/><circle r="41" fill="#ffda91"/></g>
            <path fill="#6c3758" d="M30 154 77 119 131 160 169 150 223 175 288 139 316 160 385 105V233H30Z"/>
            <path fill="#442b4d" d="M43 146 123 167 203 176 300 160 398 136V230H43Z"/>
            ${series(16,i=>`<path d="M${117+(i*71)%174} ${186+i%3*5}h16" stroke="#d4936d"/>`)}
          </g>
          <ellipse cx="220" cy="120" rx="154" ry="97" stroke="#ffcf84" stroke-width="5"/>
          ${series(2,j=>`<g transform="translate(${j?376:64} 144)">
            ${series(5,i=>`<ellipse cx="0" cy="-12" rx="10" ry="14" fill="#ec7278" transform="rotate(${72*i})"/>`)}
            <circle r="7" fill="#ffe597"/></g>`)}
          ${series(3,i=>`<path class="td-gem" transform="translate(${190+30*i} 209)" stroke="#fff0c0" d="M0-9 8 0 0 9-8 0Z"/>`)}
        </svg>
        <div class="td-words"></div>
      </div>
      <input class="td-input" aria-label="내 다짐" maxlength="32" autocomplete="off" placeholder="기억하고 싶은 한 문장">
      <div class="td-note" role="status"></div>
      <button class="primary td-say"></button>`);
    state.step??=0;
    const input=$('input'), say=$('.td-say');
    input.value=state.phrase||'';
    function paint(){
        $('.td-words').textContent=input.value.trim()||'나에게 건네는 말';
        $('.td-sun').style.transform='translate(220px,'+(197-32*state.step)+'px)';
        body.querySelectorAll('.td-gem').forEach((g,i)=>g.setAttribute('fill',i<state.step?'#fff593':'#582d4e'));
        say.disabled=!input.value.trim();
        say.textContent=['마음에 새기기','한 번 더 새기기','마지막 빛 켜기','다시 시작'][state.step];
        $('.td-note').textContent=['내 문장을 읽고 아래를 눌러 보세요.','첫 번째 빛이 켜졌어요. 천천히 다시 읽어 보세요.','마지막으로 나에게 들려주세요.','세 개의 빛이 모두 켜졌어요.'][state.step];
    }
    input.oninput=()=>{state.phrase=input.value;state.step=0;paint();};
    say.onclick=()=>{
        state.step=(state.step+1)%4;
        paint();fx(state.step===3?'ok':'tap');
        if(state.step===3)finish('다짐을 거울에 새겼어요');
    };
    paint();
}

const gardenKey='teamhyeok:walk:garden:v1';
function readGarden(storage){
    const d=JSON.parse((storage??localStorage).getItem(gardenKey)||'null');
    if(!d||typeof d.habit!=='string'||!Array.isArray(d.days))return null;
    return {habit:d.habit.slice(0,26),days:[...new Set(d.days.filter(s=>typeof s==='string'&&/^\d{4}-\d\d-\d\d$/.test(s)))].slice(0,30)};
}
// Only a count crosses from the visitor's private notebook into the square.
export function flowerCount(storage){
    try{return readGarden(storage)?.days.length??0;}catch{return 0;}
}
function garden({body,state,fx,finish,signal,bloom,walkTo}){
    const $=layout(body,'garden',`
      <div class="td-row td-sow">
        <input class="td-input" maxlength="26" placeholder="매일 해낼 일 한 가지" aria-label="내 습관" autocomplete="off">
        <button class="primary">심기</button>
      </div>
      <div class="td-row td-crop"><strong></strong><button>새 습관</button></div>
      <div class="td-beds"></div>
      <div class="td-row td-counter"><span></span><b></b></div>
      <div class="td-plant"><button class="primary">오늘 해냈어요</button></div>
      <button class="td-square" hidden>분수 광장에 핀 꽃 보러 가기</button>
      <div class="td-confirm">
        <div class="td-note">현재 정원과 도장을 지우고 다시 시작할까요?</div>
        <div class="td-row"><button>취소</button><button>지우고 시작</button></div>
      </div>
      <small class="td-store" role="status"></small>`);
    const input=$('input'), sow=$('.td-sow button'), stamp=$('.td-plant button');
    let local=!state.memoryOnly,today='';
    function restore(){
        if(!local)return;
        try{state.garden=readGarden();}catch{local=false;state.memoryOnly=true;}
    }
    function save(data){
        state.garden=data;
        if(!local)return;
        try{
            if(data)localStorage.setItem(gardenKey,JSON.stringify(data));
            else localStorage.removeItem(gardenKey);
        }catch{local=false;state.memoryOnly=true;}
    }
    function paint(){
        const d=state.garden, days=d?.days||[];
        bloom(days.length);
        $('.td-square').hidden=!days.length;
        today=dateKey(new Date());
        $('.td-sow').hidden=!!d;
        $('.td-crop').hidden=!d;
        $('.td-crop strong').textContent=d?.habit||'';
        $('.td-confirm').hidden=true;
        $('.td-plant').hidden=!d;
        $('.td-store').textContent=local?'이 브라우저에만 저장돼요. 기기 날짜로 하루 한 번 찍을 수 있어요.':'저장소를 사용할 수 없어 이 화면을 새로 고칠 때까지 남아요.';
        $('.td-beds').innerHTML=series(30,i=>days[i]?
            `<div class="td-shoot" role="img" aria-label="${days[i]} 도장" title="${days[i]}">
              <svg class="td-art" viewBox="0 0 46 48" aria-hidden="true">
                <ellipse cx="23" cy="41" rx="15" ry="4" fill="#274631"/>
                <path d="M23 41V16" stroke="#b4cd53" stroke-width="3"/>
                <path d="M22 36Q6 34 6 21Q23 22 22 36M25 39Q40 38 41 26Q26 26 25 39" fill="#92ce60"/>
                ${series(5,j=>`<ellipse cx="23" cy="8" rx="5" ry="7" transform="rotate(${72*j} 23 15)" fill="${['#ff9174','#ffd76f','#f2b1c9','#f7ffe1'][i%4]}"/>`)}
                <circle cx="23" cy="15" r="5" fill="#ffb43b"/>
              </svg></div>`:`<div>${i+1}</div>`);
        $('.td-counter span').textContent=today.slice(5).replace('-','월 ')+'일';
        $('.td-counter b').textContent=days.length+' / 30일';
        stamp.disabled=days.includes(today)||days.length===30;
        stamp.textContent=days.length===30?'서른 송이 완성':stamp.disabled?'오늘 도장 완료':'오늘 해냈어요';
        sow.disabled=!input.value.trim();
    }
    $('.td-square').onclick=()=>walkTo('fountain');
    input.oninput=()=>{sow.disabled=!input.value.trim();};
    input.onkeydown=e=>{if(!e.isComposing&&e.key==='Enter'){e.preventDefault();sow.click();}};
    sow.onclick=()=>{
        if(!input.value.trim())return;
        save({habit:input.value.trim(),days:[]});
        input.value='';paint();fx('pop');stamp.focus({preventScroll:true});
    };
    stamp.onclick=()=>{
        const date=dateKey(new Date()), d=state.garden;
        if(!d||d.days.includes(date)||d.days.length>=30)return;
        save({...d,days:[...d.days,date]});paint();fx('ok');
        finish(d.days.length===29?'서른 송이를 모두 피웠어요':'오늘의 꽃이 피었어요');
    };
    $('.td-crop button').onclick=()=>{
        $('.td-plant').hidden=true;$('.td-confirm').hidden=false;
        $('.td-square').hidden=true;
        $('.td-confirm button').focus({preventScroll:true});
    };
    $('.td-confirm button').onclick=paint;
    $('.td-confirm button:last-child').onclick=()=>{save(null);paint();input.focus();};
    window.addEventListener('storage',e=>{
        if(local&&(e.key===gardenKey||e.key===null)){restore();paint();}
    },{signal});
    const refresh=()=>{if(dateKey(new Date())!==today)paint();};
    document.addEventListener('visibilitychange',refresh,{signal});
    every(signal,15000,refresh);
    restore();paint();
}

export const activities={
    'kkangtong-phone':{title:'내 폰 꾸미기',hint:'화면 색과 앱을 고르고 위젯에서 앱 이름을 눌러 보세요.',mount:phone},
    'study-timer':{title:'집중 시작하기',hint:'짧은 시간을 정하고 초침이 멈출 때까지 한 가지에 집중하세요.',mount:timer},
    'please-sleep':{title:'달빛 알람 맞추기',hint:'잠들 시각을 조절해 기상 시각에 맞춰 배를 도착시키세요.',mount:bedtime},
    'self-affirm':{title:'거울에 다짐 남기기',hint:'내가 쓴 한 문장을 세 번 읽으며 거울을 밝혀 보세요.',mount:mirror},
    dare30:{title:'습관 정원 가꾸기',hint:'해낸 날마다 도장을 찍으면 분수 광장에도 한 송이씩 피어요. 습관 내용은 여기에서만 보여요.',mount:garden}
};
