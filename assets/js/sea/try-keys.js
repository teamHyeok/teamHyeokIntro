// A live instrument. There is no score. Record only notes played in this visit.
const labels=['도','도♯','레','레♯','미','파','파♯','솔','솔♯','라','라♯','시'];
const shortcuts='AWSEDFTGYHUJKOLP;\'';
const codes=Array.from(shortcuts,k=>({';':'Semicolon',"'":'Quote'})[k]||'Key'+k);
const pitch=n=>labels[n%12]+(4+Math.floor(n/12));
export const hz=n=>440*2**((n-9)/12);

// Each hammer excites a pair of slightly detuned strings. The bright attack
// decays faster than the fundamental. A separate damper handles early release.
function strike(output,f,velocity=1){
    if(!output)return ()=>{};
    const {ctx,bus}=output,t=ctx.currentTime;
    const damper=ctx.createGain(),sources=[];
    damper.connect(bus);
    for(const [ratio,amp,life] of [[1,.17,4.1],[1.0017,.079,3.6],[2.001,.085,1.85],[3.005,.055,.94],[5.017,.026,.27],[7.052,.018,.082]]){
        const osc=ctx.createOscillator(),env=ctx.createGain();
        osc.frequency.value=f*ratio;
        const end=t+life*Math.min(1.35,(330/f)**.48);
        env.gain.setValueAtTime(0,t);
        env.gain.linearRampToValueAtTime(amp*velocity,t+.006);
        env.gain.exponentialRampToValueAtTime(.00005,end);
        osc.connect(env).connect(damper);
        osc.start(t);osc.stop(end+.02);
        sources.push(osc);
    }
    return ()=>{
        const now=ctx.currentTime;
        damper.gain.setTargetAtTime(0,now,.035);
        for(const osc of sources)osc.stop(now+.19);
    };
}
function keyboard({body,signal,state,voice,finish,still},wrap,award){
    wrap.innerHTML=`<div class="tk-console">
        <div class="tk-sky"><div class="tk-notes">✦</div><span class="tk-line"></span></div>
        <div class="tk-keys" aria-label="피아노 건반"></div>
    </div>
    <div class="tk-controls">
        <button class="tk-oct">높은음</button>
        <button class="tk-pedal">페달</button>
        <button class="tk-record">● 녹음</button>
        <button class="tk-listen">다시 듣기</button>
    </div>
    <div class="tk-guide" role="status"></div>`;
    const $=s=>wrap.querySelector(s);
    const board=$('.tk-keys'),display=$('.tk-notes'),guide=$('.tk-guide');
    const pedal=$('.tk-pedal'),record=$('.tk-record'),listen=$('.tk-listen'),oct=$('.tk-oct');
    const compact=matchMedia('(max-width:550px)');
    const held=new Map(),ringing=[],timers=new Set();
    let high=false,recording=false,playing=false,start=0,recordTimeout,count=0,last='';
    const take=()=>state.take;
    function sync(){
        pedal.setAttribute('aria-pressed',!!state.sustain);
        oct.setAttribute('aria-pressed',high);
        listen.disabled=recording||!take()?.length;
        listen.textContent=playing?'■ 멈춤':'다시 듣기';
        record.setAttribute('aria-pressed',recording);
        record.textContent=recording?'■ 정지':'● 녹음';
        guide.textContent=recording?'녹음 중 · 최대 20초':playing?'내 연주를 듣고 있어요':
            take()?.length?'이 상점에서 다시 들을 수 있어요. 새 녹음은 이전 연주를 덮어써요.':
            compact.matches?'여러 손가락으로 화음을 연주해 보세요.':'건반에 적힌 키로 연주해 보세요. 페달을 켜면 소리가 길게 울려요.';
    }
    const index=b=>Number(b.dataset.note)+(high?12:0);
    function build(){
        stopAll();
        high=false;oct.hidden=!compact.matches;
        const whites=compact.matches?8:15;
        board.replaceChildren();
        let w=0;
        for(let n=0;n<=(compact.matches?12:24);n++){
            const b=document.createElement('button');
            const black=labels[n%12].includes('♯');
            b.className=black?'tk-black':'tk-white';
            b.style.width=100*(black ? .62 : 1)/whites+'%';
            b.style.left=100*(black?w-.31:w++)/whites+'%';
            b.dataset.note=n;
            b.setAttribute('aria-label',pitch(n));
            b.textContent=compact.matches?(black?'':labels[n%12]):shortcuts[n]||labels[n%12];
            b.onclick=e=>{if(!e.detail)shortNote(index(b));};
            board.append(b);
        }
        sync();
    }
    function light(){
        const set=new Set([...held.values()].map(v=>v.n));
        for(const b of board.children)b.classList.toggle('tk-down',set.has(index(b)));
        display.textContent=set.size?[...set].sort((a,b)=>a-b).map(pitch).join('  ·  '):last||'✦';
    }
    function hit(id,n,velocity=1){
        if(held.get(id)?.n===n)return;
        up(id);
        const output=voice();
        if(!output)guide.textContent='위쪽 스피커 버튼을 눌러 소리를 켜 주세요.';
        const release=strike(output,hz(n),velocity);
        let event;
        if(recording){
            event={n,velocity,time:performance.now()-start};
            take().push(event);
        }
        held.set(id,{n,release,event});last=pitch(n);light();
        if(!playing&&++count===5&&award&&!state.played){
            state.played=true;finish('피아노 체험 도장을 받았어요');
        }
        if(!still&&innerHeight>510){
            const star=document.createElement('i');
            star.textContent='✦';star.style.left=(4+(n-(high?12:0))/(compact.matches?12:24)*92)+'%';
            $('.tk-sky').append(star);star.onanimationend=()=>star.remove();
        }
    }
    function up(id){
        const v=held.get(id);
        if(!v)return;
        if(v.event)v.event.duration=Math.max(65,performance.now()-start-v.event.time);
        if(state.sustain){
            ringing.push(v.release);
            if(ringing.length>12)ringing.shift()();
        }else v.release();
        held.delete(id);light();
    }
    function later(fn,ms){
        const timer=setTimeout(()=>{timers.delete(timer);fn();},ms);
        timers.add(timer);
    }
    function stopAll(){
        for(const id of held.keys())up(id);
        for(const release of ringing.splice(0))release();
        for(const timer of timers)clearTimeout(timer);
        timers.clear();clearTimeout(recordTimeout);
        recording=playing=false;
        sync();
    }
    function shortNote(n){
        if(playing)stopAll();
        const id=Symbol();
        hit(id,n);later(()=>up(id),330);
    }
    function press(e){
        const key=document.elementFromPoint(e.clientX,e.clientY)?.closest('[data-note]');
        if(!key||!board.contains(key))return up(e.pointerId);
        const r=key.getBoundingClientRect();
        hit(e.pointerId,index(key),.68+.48*(e.clientY-r.top)/r.height);
    }
    board.onpointerdown=e=>{
        if(e.button!==0)return;
        e.preventDefault();
        if(playing)stopAll();
        board.setPointerCapture(e.pointerId);press(e);
    };
    board.onpointermove=e=>{if(board.hasPointerCapture(e.pointerId))press(e);};
    board.onpointerup=board.onpointercancel=board.onlostpointercapture=e=>up(e.pointerId);
    const dialog=body.closest('dialog');
    dialog.addEventListener('keydown',e=>{
        if(e.metaKey||e.ctrlKey||e.altKey||wrap.hidden)return;
        const n=codes.indexOf(e.code);
        if(n<0||n>=board.children.length||e.isComposing)return;
        e.preventDefault();
        if(e.repeat)return;
        if(playing)stopAll();
        hit(e.code,index(board.children[n]));
    },{signal});
    dialog.addEventListener('keyup',e=>up(e.code),{signal});
    window.addEventListener('blur',stopAll,{signal});
    document.addEventListener('visibilitychange',()=>{if(document.hidden)stopAll();},{signal});
    signal.addEventListener('abort',stopAll,{once:true});
    compact.addEventListener('change',build,{signal});
    pedal.onclick=()=>{
        state.sustain=!state.sustain;
        if(!state.sustain)for(const release of ringing.splice(0))release();
        sync();
    };
    oct.onclick=()=>{
        stopAll();high=!high;
        for(const b of board.children)b.setAttribute('aria-label',pitch(index(b)));
        sync();
    };
    record.onclick=()=>{
        if(recording)return stopAll();
        stopAll();start=performance.now();recording=true;state.take=[];
        recordTimeout=setTimeout(stopAll,20000);sync();
    };
    listen.onclick=()=>{
        if(playing)return stopAll();
        stopAll();playing=true;sync();
        let length=0;
        for(const {n,time,velocity,duration} of take()){
            const id=Symbol(),delay=time-take()[0].time;
            later(()=>hit(id,n,velocity),delay);
            later(()=>up(id),delay+duration);
            length=Math.max(length,delay+duration);
        }
        later(stopAll,length+(state.sustain?1100:220));
    };
    build();
    return stopAll;
}

function tuner(args){
    const {body,hotspot,state,signal,voice,finish,fx}=args;
    const strings=[['6번 줄 · 미',82.407],['5번 줄 · 라',110],['4번 줄 · 레',146.832]];
    state.stage??=0;
    state.cents??=-31;
    body.innerHTML=`<div class="tk-tabs"><button>기타 조율</button><button>피아노</button></div>
        <div class="tk-instrument">
            <div class="tk-dial">
                <svg viewBox="0 0 300 122" aria-hidden="true">
                <path fill="#422841" stroke="#f8c990" stroke-width="2" d="M48 116 L46 14 Q46 6 54 10 L98 36 Q150 15 202 36 L246 10 Q254 6 254 15 L252 116"/>
                <path fill="#f19399" d="M55 23L80 38L55 60M245 23L220 38L245 60"/>
                <path fill="#ffe6ba" d="M54 116A98 81 0 0 1 246 116"/>
                <path fill="none" stroke="#945456" stroke-dasharray="2 11" stroke-width="7" d="M70 110A83 77 0 0 1 230 110"/>
                <path fill="#3f9a88" d="M143 41H157L150 75Z"/>
                <path class="tk-needle" fill="#b32152" d="M146 113L150 46L154 113Z"/>
                <g fill="#452236"><circle cx="150" cy="111" r="8"/><circle cx="110" cy="99" r="4"/><circle cx="190" cy="99" r="4"/></g>
                <path stroke="#f7ce9f" stroke-width="2" d="M34 85L7 79M34 96L5 100M266 85L293 79M266 96L295 100"/>
                </svg>
                <b></b><span></span>
            </div>
            <div class="tk-tools"><button>기준음</button><button>내 소리</button></div>
            <div class="tk-tools"><button aria-label="1센트 낮추기">−</button>
            <input type="range" min="-50" max="50" aria-label="음높이 미세 조정">
            <button aria-label="1센트 올리기">＋</button></div>
            <button class="primary tk-test"></button>
        </div><div class="tk-extra" hidden></div>`;
    const $=s=>body.querySelector(s);
    const pane=$('.tk-instrument'),extra=$('.tk-extra'),range=$('input'),test=$('.tk-test');
    const [ref,own,minus,plus]=body.querySelectorAll('.tk-tools button');
    const tabs=body.querySelectorAll('.tk-tabs button');
    const hint=body.closest('dialog').querySelector('#try-hint');
    const tuningHint=hint.textContent;
    const stop=keyboard(args,extra,false);
    let release;
    function select(piano){
        stop();release?.();
        pane.hidden=piano;extra.hidden=!piano;
        hint.textContent=piano?activities.yesulgadeul.hint:tuningHint;
        tabs[0].setAttribute('aria-pressed',!piano);
        tabs[1].setAttribute('aria-pressed',piano);
    }
    tabs[0].onclick=()=>select(false);
    tabs[1].onclick=()=>select(true);
    select(hotspot==='keys');
    const freq=()=>strings[Math.min(2,state.stage)][1];
    const value=()=>freq()*2**(state.cents/1200);
    const tuned=()=>Math.abs(state.cents)<=3;
    function show(){
        const complete=state.stage===3;
        $('.tk-needle').style.transform='rotate('+state.cents*1.26+'deg)';
        $('.tk-dial b').textContent=complete?'세 줄 모두 조율 완료':strings[state.stage][0]+'　'+value().toFixed(1)+' Hz';
        $('.tk-dial span').textContent=complete?'✦　✦　✦':(state.cents>0?'+':'')+state.cents+' ¢　'+(tuned()?'정확해요':state.cents>0?'음이 높아요':'음이 낮아요');
        range.value=state.cents;
        for(const b of [ref,own,minus,plus,range])b.disabled=complete;
        test.textContent=complete?'다시 조율하기':'조율 확인　'+(state.stage+1)+' / 3';
    }
    function play(f){release?.();release=strike(voice(),f,1.3);}
    ref.onclick=()=>play(freq());own.onclick=()=>play(value());
    range.oninput=()=>{state.cents=+range.value;show();};
    range.onchange=own.onclick;
    minus.onclick=()=>{range.stepDown();range.oninput();own.onclick();};
    plus.onclick=()=>{range.stepUp();range.oninput();own.onclick();};
    test.onclick=()=>{
        if(state.stage<3&&!tuned()){fx('oops');return;}
        if(state.stage===3)state.stage=0;
        else{play(freq());state.stage++;}
        if(state.stage===3)finish('기타 조율을 마쳤어요');
        state.cents=[-31,24,-18,0][state.stage];
        show();
    };
    signal.addEventListener('abort',()=>release?.(),{once:true});
    show();
}
export const activities={
    yesulgadeul:{title:'피아노 연주하기',hint:'건반을 누르거나 옆으로 훑어 보세요. 녹음한 연주는 산책을 마치면 사라져요.',instrument:true,mount(args){keyboard(args,args.body,true);}},
    'nyangnyang-tuner':{title:'고양이와 조율하기',hint:'기준음과 내 소리를 듣고 바늘을 가운데에 맞춰 보세요. 오차는 ±3센트까지예요.',instrument:true,mount:tuner}
};
