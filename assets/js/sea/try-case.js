// Three self-contained side cases, independent of the printable mystery.
// Times are minutes after 23:00, in order of machine number.
export const cases=[
    {
        title:'뒤바뀐 가방',story:'빨래를 꺼내자마자 내 가방을 잘못 들고 간 손님은?',
        source:'CCTV',note:'화면에는 23:36. 카메라 시계는 실제보다 2분 느리다. 그 순간 세탁이 끝난 기계는 한 대뿐이었다.',
        logs:[[9,25],[18,20],[15,30]],
        names:['소라','지후','단비'],claims:['가장 먼저 끝났어요.','30분 코스를 돌렸어요.','20분 코스였어요.'],
        rule:'end',minute:38,owners:[0,2,1],
        help:'느린 시계에 2분을 더하고, 각 기계의 시작 시각에 코스 시간을 더해 보세요.',
        why:'실제 시각은 23:38. 23:18에 시작한 20분 코스만 이때 끝났어요. 가방은 다음 배가 뜨기 전에 돌아왔어요.'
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
function investigate({body,state:s,hotspot,finish,fx}){
    function reset(number){
        Object.assign(s,{number,seen:[],machine:null,person:null,solved:false,message:''});
    }
    if(s.number==null)reset(0);
    if(hotspot&&!s.solved){
        const i=+hotspot.at(-1);
        if(!s.seen.includes(i))s.seen.push(i);
    }
    body.innerHTML=`<div class="tc-case">
        <div class="tc-file"><span></span><b></b><button class="tc-help">힌트</button></div>
        <div class="tc-story"></div>
        <div class="tc-row tc-wash">${[0,1,2].map(i=>`<button>
            <span class="tc-model">0${i+1}<i></i></span>
            <span class="tc-drum"></span><strong></strong></button>`).join('')}</div>
        <div class="tc-paper"></div>
        <div class="tc-row tc-people">${[0,1,2].map(()=>'<button><b></b><span></span></button>').join('')}</div>
        <div class="tc-status" role="status"></div>
        <button class="tc-check primary"></button>
    </div>`;
    const $=q=>body.querySelector(q);
    const machines=[...body.querySelectorAll('.tc-wash button')];
    const people=[...body.querySelectorAll('.tc-people button')];
    const check=$('.tc-check'),help=$('.tc-help'),status=$('.tc-status');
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
        status.textContent=s.message||(left?'세탁기 '+left+'대의 기록을 더 확인하세요.':'해당하는 세탁기와 손님을 하나씩 고르세요.');
        check.textContent=s.solved?(s.number===2?'처음부터 다시 풀기':'다음 사건 열기'):
            (s.machine!=null?s.machine+1+'호':'세탁기')+' · '+(c.names[s.person]||'손님')+'　추리 확인';
        check.disabled=!s.solved&&(left>0||s.machine==null||s.person==null);
    }
    machines.forEach((b,i)=>b.onclick=()=>{
        if(!s.seen.includes(i))s.seen.push(i);
        s.machine=i;s.message='';fx('tap');show();
    });
    people.forEach((b,i)=>b.onclick=()=>{s.person=i;s.message='';fx('tap');show();});
    help.onclick=()=>{s.message=cases[s.number].help;show();};
    check.onclick=()=>{
        if(s.solved){reset((s.number+1)%cases.length);show();machines[0].focus();return;}
        const c=cases[s.number];
        if(matchLog(c,s.machine)&&c.owners[s.machine]===s.person){
            s.solved=true;s.message=c.why;fx('ok');
            finish(s.number===2?'사건 세 건을 모두 해결했어요':c.title+' · 해결');
        }else{
            s.message=matchLog(c,s.machine)?'기계는 맞아요. 손님 세 명의 진술을 다시 읽어 보세요.':'시간이 맞지 않아요. 운전 기록을 다시 대조해 보세요.';
            fx('oops');
        }
        show();
        status.scrollIntoView({block:'nearest'});
    };
    show();
}
export const activities={
    'ppallae-mystery':{title:'빨래방 사건 풀기',hint:'외전 3편 · 세탁기를 눌러 시작 시각과 코스 시간을 확인하세요. 세 손님의 말은 모두 사실이에요.',mount:investigate}
};
