import { beacon } from './beacon.js?v=tides1';

// Three side cases, independent of the printable mystery.
// Times are minutes after 23:00, in order of machine number.
export const cases=[
    {
        title:'뒤바뀐 가방',story:'빨래를 꺼내자마자 내 가방을 잘못 들고 간 손님은?',
        source:'CCTV',note:'화면에는 23:36. 카메라 시계는 실제보다 2분 느리다. 그 순간 세탁이 끝난 기계는 한 대뿐이었다.',
        logs:[[9,25],[18,20],[15,30]],
        names:['소라','지후','단비'],claims:['가장 먼저 끝났어요.','30분 코스를 돌렸어요.','20분 코스였어요.'],
        rule:'end',minute:38,owners:[0,2,1],
        help:'느린 시계에 2분을 더하고, 각 기계의 시작 시각에 코스 시간을 더해 보세요.',
        why:'실제 시각은 23:38. 23:18에 시작한 20분 코스만 이때 끝났어요. 되찾은 가방 안에서 등대지기의 정비 수첩을 발견했어요.'
    },{
        title:'등대 창고 열쇠',story:'열쇠가 주머니에 든 채 돌아갔다. 누구의 빨래를 찾아야 할까?',
        source:'정비 수첩',note:'23:32에 금속 소리가 났다. 이 모델은 마지막 4분만 탈수한다. 그때 탈수 중인 기계에서 난 소리다.',
        logs:[[10,20],[12,30],[9,25]],
        names:['시우','겨울','은재'],claims:['제 기계는 1호예요.','시우보다 먼저 시작했죠.','가장 늦게 끝났어요.'],
        rule:'spin',minute:32,owners:[0,2,1],
        help:'23:32에 이미 끝난 기계는 빼세요. 끝나기까지 남은 시간이 4분 이내인 기계를 찾으세요.',
        why:'3호는 23:34에 끝나서 23:30부터 탈수 중이었어요. 시우가 23:10에 시작했으니 그보다 빠른 23:09는 겨울뿐이에요.'
    },{
        title:'익명의 선물',story:'누군가 야간 근무자에게 따뜻한 코코아를 두고 갔다. 누구에게 답장을 보낼까?',
        source:'매점 영수증',note:'코코아 결제 23:41. 영수증 뒤에 적힌 한 줄. “남은 세탁 시간 7분. 정전으로 세 대 모두 3분씩 멈춘 것까지 합해서.”',
        logs:[[20,25],[19,30],[18,20]],
        names:['하람','유리','바다'],claims:['유리 바로 왼쪽 기계였죠.','맨 오른쪽에서 돌렸어요.','30분 코스는 아니었어요.'],
        rule:'pause',minute:48,owners:[2,0,1],
        help:'23:41에 7분이 남았다면 23:48에 끝나요. 운전 기록에는 정전 3분이 빠져 있어요. 기계는 왼쪽부터 1, 2, 3호예요.',
        why:'1호는 23:20에 시작해 25분을 돌고 정전으로 3분 더 걸려 23:48에 끝났어요. 3호는 유리, 2호는 하람이니 1호는 바다예요.'
    }
];
export function matchLog(c,i){
    const [start,duration]=c.logs[i];
    const left=start+duration+(c.rule==='pause'?3:0)-c.minute;
    return c.rule==='spin'?left>0&&left<=4:left===0;
}
// Earlier visits saved a shop stamp as soon as the first case was solved.
// Only the number solved belongs on disk, never a guess or a witness.
export const laundry='ppallae-mystery';
const book='harbor.laundry.v1';
let solvedThisVisit=0;
export function caseCount(stamped,storage,keeper=beacon){
    let saved=0;
    try{
        const value=(storage??localStorage).getItem(book);
        if(/^[1-3]$/.test(value))saved=Number(value);
    }catch{}
    return Math.max(saved,keeper.key?2:stamped?1:0,storage==null?solvedThisVisit:0);
}
export function recordCase(number,previous=0,storage,keeper=beacon){
    const count=Math.max(previous,caseCount(false,storage,keeper));
    if(number!==count||number>=cases.length)return count;
    if(number===1)keeper.unlock('key');
    if(storage==null)solvedThisVisit=count+1;
    try{(storage??localStorage).setItem(book,String(count+1));}catch{}
    return count+1;
}

function investigate({body,state:s,hotspot,finish,fx,walkTo}){
    s.completed??=caseCount(false);
    function reset(number){
        Object.assign(s,{number,seen:[],machine:null,person:null,solved:false,help:false,message:''});
    }
    if(s.number==null||s.solved&&s.completed<cases.length){
        if(s.completed===cases.length){
            reset(cases.length-1);
            const c=cases[s.number];
            s.seen=c.logs.map((_,i)=>i);
            s.machine=s.seen.find(i=>matchLog(c,i));
            s.person=c.owners[s.machine];
            s.solved=true;s.message=c.why;
        }else reset(s.completed);
    }
    if(hotspot&&!s.solved){
        const i=+hotspot.at(-1);
        if(!s.seen.includes(i))s.seen.push(i);
    }
    body.innerHTML=`<div class="tc-case">
        <div class="tc-file"><span></span><b></b><button class="tc-help" aria-controls="tc-clue">힌트</button></div>
        <div class="tc-story"></div>
        <div class="tc-clue" id="tc-clue" hidden></div>
        <div class="tc-row tc-wash">${[0,1,2].map(i=>`<button>
            <span class="tc-model">0${i+1}<i></i></span>
            <span class="tc-drum"></span><strong></strong></button>`).join('')}</div>
        <div class="tc-paper"></div>
        <div class="tc-row tc-people">${[0,1,2].map(()=>'<button><b></b><span></span></button>').join('')}</div>
        <div class="tc-status" role="status"></div>
        <button class="tc-walk tc-lighthouse" hidden>
            <svg viewBox="0 0 56 40" aria-hidden="true">
              <g transform="translate(14 27) rotate(-29)">
                <g fill="none" stroke="currentColor">
                  <circle r="10" stroke-width="4"/><circle r="5"/>
                  <path d="M10 0H40M31 1V9M38 1V7M15-4V4" stroke-width="4"/>
                </g>
                <path d="M0-4 1-1 4 0 1 1 0 4-1 1-4 0-1-1Z"/>
              </g>
            </svg>
            <span><small></small>등대 산책길로 걷기</span>
        </button>
        <button class="tc-walk tc-bench" hidden>
            <svg viewBox="0 0 56 40" aria-hidden="true" fill="none" stroke="currentColor" stroke-linecap="round" stroke-width="3">
                <path d="M10 15H41Q41 33 30 33H21Q10 33 10 15ZM41 16C56 13 53 28 39 28M6 37H44"/>
                <path d="M18 11C13 7 20 6 17 3M26 11C21 7 28 6 25 3M34 11C29 7 36 6 33 3" stroke-width="2"/>
            </svg>
            <span><small>바다가 놓고 간 코코아</small>바다 벤치에 앉기</span>
        </button>
        <button class="tc-check primary"></button>
    </div>`;
    const $=q=>body.querySelector(q);
    const machines=[...body.querySelectorAll('.tc-wash button')];
    const people=[...body.querySelectorAll('.tc-people button')];
    const check=$('.tc-check'),help=$('.tc-help'),clue=$('.tc-clue'),status=$('.tc-status'),go=$('.tc-lighthouse');
    go.onclick=()=>walkTo('lighthouse');
    $('.tc-bench').onclick=()=>walkTo('bench');
    function show(){
        const c=cases[s.number],left=3-s.seen.length;
        $('.tc-file span').textContent='사건 0'+(s.number+1);
        $('.tc-file b').textContent=c.title;
        $('.tc-story').textContent=c.story;
        machines.forEach((b,i)=>{
            const [t,m]=c.logs[i];
            const text=s.seen.includes(i)?'23:'+String(t).padStart(2,'0')+' · '+m+'분':'기록 열기';
            b.querySelector('strong').textContent=text;
            b.setAttribute('aria-label',(i+1)+'호 '+text);
            b.setAttribute('aria-pressed',s.machine===i);
            b.classList.toggle('tc-read',s.seen.includes(i));
            b.disabled=s.solved;
        });
        $('.tc-paper').innerHTML='<b>'+c.source+'</b> '+c.note;
        people.forEach((b,i)=>{
            b.firstElementChild.textContent=c.names[i];
            b.lastElementChild.textContent=c.claims[i];
            b.setAttribute('aria-pressed',s.person===i);
            b.disabled=s.solved;
        });
        help.hidden=s.solved;
        help.textContent=s.help?'접기':'힌트';
        help.setAttribute('aria-expanded',s.help);
        clue.hidden=!s.help;
        clue.textContent=s.help?c.help:'';
        status.textContent=s.message||(left?'세탁기 '+left+'대의 기록을 더 확인하세요.':'해당하는 세탁기와 손님을 하나씩 고르세요.');
        const cocoa=s.solved&&s.number===cases.length-1;
        const key=s.completed>=2&&!beacon.beam&&!cocoa;
        $('.tc-bench').hidden=!cocoa;
        go.hidden=!key;
        go.querySelector('small').textContent=s.number===1&&s.solved?'겨울의 주머니에서 찾은 황동 열쇠':'황동 열쇠를 쓸 곳';
        check.classList.toggle('primary',!cocoa&&(!key||!s.solved));
        check.textContent=s.solved?['다음 사건 · 등대 창고 열쇠','다음 사건 · 익명의 선물','처음부터 다시 풀기'][s.number]:
            (s.machine!=null?s.machine+1+'호':'세탁기')+' · '+(c.names[s.person]||'손님')+'　추리 확인';
        check.disabled=!s.solved&&(left>0||s.machine==null||s.person==null);
    }
    machines.forEach((b,i)=>b.onclick=()=>{
        if(!s.seen.includes(i))s.seen.push(i);
        s.machine=i;s.message='';fx('tap');show();
    });
    people.forEach((b,i)=>b.onclick=()=>{s.person=i;s.message='';fx('tap');show();});
    help.onclick=()=>{
        s.help=!s.help;
        show();
        if(s.help)clue.scrollIntoView({block:'nearest'});
    };
    check.onclick=()=>{
        if(s.solved){
            reset((s.number+1)%cases.length);show();
            body.closest('.try-scroll').scrollTop=0;
            machines[0].focus({preventScroll:true});
            return;
        }
        const c=cases[s.number];
        if(matchLog(c,s.machine)&&c.owners[s.machine]===s.person){
            s.solved=true;s.help=false;s.message=c.why;
            s.completed=recordCase(s.number,s.completed);
            fx(s.number===1?'bell':'ok');
            finish();
        }else{
            s.message=matchLog(c,s.machine)?'기계는 맞아요. 손님 세 명의 진술을 다시 읽어 보세요.':'시간이 맞지 않아요. 운전 기록을 다시 대조해 보세요.';
            fx('oops');
        }
        show();
        check.scrollIntoView({block:'nearest'});
    };
    show();
    // The workshop opens scrolled to the top, even on a return visit.
    if(s.solved)check.scrollIntoView({block:'nearest'});
    else if(s.help)clue.scrollIntoView({block:'nearest'});
    else if(s.message)status.scrollIntoView({block:'nearest'});
}
export const activities={
    [laundry]:{title:'빨래방 사건 풀기',hint:'세탁기 세 대의 기록을 열어 보세요. 세 손님의 말은 모두 사실이에요.',mount:investigate}
};
