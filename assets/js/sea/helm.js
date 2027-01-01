import { mapControls } from './atlas.js?v=jan1';
import { M } from './geom.js';

const lines={
    anchor:'M12 8v13M7 11h10M3 15c1 4 5 6 9 6s8-2 9-6M2 18l1-4 4 2m10 0 4-2 1 4M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    list:'M3 4h18v13H3zM12 17v3M8 20h8M7 8h3M7 12h6',
    map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15',
    day:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    dusk:'M12 3v2M4.5 6.5l1.6 1.6m11.8 0 1.6-1.6M6.5 14a5.5 5.5 0 0 1 11 0M2 14h20M5 17.5h14M9 21h6',
    night:'M11 3a9.1 9.1 0 1 0 10 11A8.1 8.1 0 0 1 11 3ZM18 3v5m-2.5-2.5h5',
    paw:'M4.8 17C5 14 9 10.5 12 10.5S19 14 19.2 17C19.4 22 14.6 19.6 12 19.6S4.6 22 4.8 17ZM4 7.4a2 2.8-20 1 1-.1 0M9 2a2 3-8 1 1-.1 0M15 2a2 3 8 1 1-.1 0M20 7.4a2 2.8 20 1 1-.1 0',
    right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7', back:'M20 12H4m7-7-7 7 7 7',
    port:'M18 19v-3a8 8 0 0 0-8-8H4m5-5L4 8l5 5',
    starboard:'M6 19v-3a8 8 0 0 1 8-8h6m-5-5 5 5-5 5',
    island:'M2 20q9-6 20 0M11 17q3-7-2-10M2 10q1-6 7-3 6-6 11 0-6-1-11 0-6-7-5-1m5 1q7-1 8 5-5 0-8-5',
    whirl:'M21 7C16 1 2 5 3 12c1 9 20 8 18-1-1-5-14-6-14 1 0 4 10 4 10 0 0-2-4-2-5-1m-7 7q6 4 12 2',
    life:'M4 2l7 5h2l7-5-2 8-2 1v6l-4 5-4-5v-6l-2-1zM8 12l3 2m2 0 3-2',
    boat:'M3 16h18l-4 5H7zM12 2v11H4zM15 6v7h5z',
    close:'M5 5l14 14M5 19 19 5'
};
const icon=name=>`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${lines[name]}"/></svg>`;
const wheel=`<svg viewBox="-24 -24 48 48" aria-hidden="true"><circle r="15"/><circle r="12.5"/>${Array.from({length:8},(_,i)=>`<path transform="rotate(${45*i})" d="M0 0v-21m0 1v2"/>`).join('')}<circle r="4" fill="currentColor"/></svg>`;
lines.sound='M3 9h4l5-4v14l-5-4H3zM16 8q4 4 0 8M19 5q7 7 0 14';
lines.mute='M3 9h4l5-4v14l-5-4H3zM16 9l6 6m0-6-6 6';
const skies={day:'낮',dusk:'노을',night:'밤하늘'};
// Show what a press will reveal, including a temporary change in the camera.
export function skyButtons(root,current,next){
    root.dataset.sky=current;
    for(const button of root.querySelectorAll('.sea-sky,.sea-camera [data-time]')){
        button.title=skies[current]+'에서 '+skies[next]+(next==='day'?'으로':'로');
        button.setAttribute('aria-label','하늘 바꾸기, '+button.title);
        button.querySelector('svg')?.remove();
        button.insertAdjacentHTML('afterbegin',icon(next));
    }
}
const compass=['N','NE','E','SE','S','SW','W','NW'];
const landmarks=['giant','snobs','root','frog','yusulga','whale','jelly'];
const recommendations=['frog','whale','jelly','snobs','giant','root'];
lines.camera='M3 7h4l2-3h6l2 3h4v13H3z M16 13a4 4 0 1 1-8 0 4 4 0 0 1 8 0';
const clamp=(x,a,b)=>Math.max(a,Math.min(b,x));
const key='sea.visited.v1';
const visited=new Set();
try { for(const id of JSON.parse(localStorage.getItem(key)||'[]'))visited.add(id); } catch {}
export function visit(id){
    visited.add(id);
    try { localStorage.setItem(key,JSON.stringify([...visited])); } catch {}
}
export function destinations(box,nav,places,name,actions){
    mapControls(box,nav,places,name,visited,actions);
}
// A short drag can begin and end between two frames. Count only time
// actually consumed by the boat, never a read for the wheel animation.
export function wheelDrag(origin,width,mouse){
    let power=0,active=false,cancelled=false,remaining=.115;
    function move(x,dy=0){
        if(cancelled)return;
        const dx=x-origin;
        // An upward swipe can start on the wheel. Lock out the rest of
        // that swipe before lateral drift can take over an automatic trip.
        if(!mouse&&!active&&Math.abs(dy)>=14&&Math.abs(dy)>1.5*Math.abs(dx)){
            cancelled=true;
            return;
        }
        if(!active&&Math.abs(dx)<(mouse?4:8))return;
        // Leave room for a full turn even when grabbing the outer edge.
        const edge=dx>0?width-origin:origin;
        const span=clamp(edge-6,14,mouse?56:44);
        const amount=clamp((Math.abs(dx)-3)/(span-3),0,1);
        const next=Math.sign(dx)*amount*(.5+.5*amount);
        if(active&&power*next<=0)remaining=0;
        power=next;active=true;
    }
    return {
        move,get active(){return active;},get cancelled(){return cancelled;},get remaining(){return remaining;},
        read(dt=0){
            if(active)remaining=Math.max(0,remaining-dt);
            return power;
        }
    };
}
// Use the overlay clock instead of leaving a timer running behind a dialog.
// Return true only for the input that brought the controls back.
export function helmIdle(root){
    let deadline=0,hidden=false,mouseMoved=false;
    function wake(){
        deadline=0;mouseMoved=false;
        if(!hidden)return false;
        hidden=false;
        root.classList.remove('is-helm-idle');
        return true;
    }
    function update(ready,now){
        // A mouse move can be immediately followed by a press at the same
        // coordinates. Restore hit targets on the next paint, not mid-click.
        if(!ready||mouseMoved)return wake();
        if(hidden)return;
        if(!deadline)deadline=now+3000;
        if(now<deadline)return;
        // Pointer focus can linger after a tap. Keep keyboard focus visible.
        if(root.querySelector(':focus-visible,button:active,a:active'))return wake();
        hidden=true;
        root.classList.add('is-helm-idle');
    }
    return {wake,update,move(){mouseMoved=true;}};
}
export function controls(root,boat,actions){
    const idle=helmIdle(root);
    const $=s=>root.querySelector(s);
    $('.sea__bar').innerHTML=`
        <button class="sea__sound" aria-label="소리 끄기" aria-pressed="true">${icon('sound')}</button>
        <button class="sea-sky" aria-label="하늘 바꾸기"></button>
        <button class="sea-compass" aria-label="갑판에서 정면 보기" title="갑판에서 정면 보기 (R)" aria-keyshortcuts="R"><small></small><strong></strong><small></small></button>
        <button class="sea-shutter" aria-label="사진 모드" title="사진 모드">${icon('camera')}</button>
        <button class="sea-dock" aria-label="서비스 항구">${icon('anchor')}항구</button>
        <a href="#list">${icon('list')}목록</a>`;
    $('.sea__tags').innerHTML=`
        <button class="sea-marker" hidden>${icon('paw')}<span>삶</span>${icon('right')}</button>
        <div class="sea-route" hidden><b role="status"></b><span></span><button>건너뛰기</button></div>
        <div class="sea-controls">
          <button class="sea-port">${icon('anchor')}서비스 항구${icon('right')}</button>
          <button class="sea-map">${icon('map')}목적지</button>
          <button class="sea-helm" aria-label="키 조작" aria-describedby="helm-help" aria-expanded="false" aria-controls="helm-tools">${wheel}</button>
          <div id="helm-tools" role="group" aria-label="항해 조작" hidden>
            <div>
              <button data-turn="-1" aria-label="배를 왼쪽으로 돌리기" aria-describedby="turn-help">${icon('port')}</button>
              <button data-speed aria-keyshortcuts="Space" title="자유 항해 멈춤·출발 (스페이스바)">멈춤</button>
              <button data-turn="1" aria-label="배를 오른쪽으로 돌리기" aria-describedby="turn-help">${icon('starboard')}</button>
            </div>
            <div>
              <button data-zoom="-1" aria-label="축소" aria-keyshortcuts="-">−</button>
              <button data-zoom="1" aria-label="확대" aria-keyshortcuts="Plus">+</button>
            </div>
          </div>
        </div>
        <span id="helm-help" hidden>자유 항해 중 화면을 좌우로 끌거나 좌우 방향키를 누르면 배가 시선을 따라 돌아요. 키를 누르면 조작 버튼이 열려요. A와 D 키로 직접 조종하고, 스페이스바로 멈추거나 원래 속도로 출발해요. 두 손가락이나 더하기와 빼기 키로 확대하고 축소해요.</span>
        <span id="turn-help" hidden>짧게 누르면 조금 돌고, 길게 누르면 손을 뗄 때까지 돌아요.</span>
        <div class="sea-pulse" hidden></div>`;
    const helm=$('.sea-helm'),marker=$('.sea-marker'),nav=$('.sea-route'),dial=$('.sea-compass');
    const tools=$('#helm-tools'),speed=tools.querySelector('[data-speed]');
    const keys=new Set(),arrows=new Set();
    // Count a tap that began and ended between frames exactly once. Held
    // keys use elapsed time so a long pan is independent of the frame rate.
    function panTime(key,dt){
        if(!dt)return 0;
        const fresh=arrows.delete(key);
        return keys.has(key)?dt:fresh?.04:0;
    }
    let guide=0,lastKey='',suggestion=null,markerPress=null;
    let width=innerWidth,height=innerHeight,markerX,markerY;
    addEventListener('resize',()=>{width=innerWidth;height=innerHeight;markerPress=null;});
    // Touch browsers may delay :active until the finger lifts. Keep the
    // target still while pressed, letting native slide-off cancel the tap.
    marker.onpointerdown=e=>{if(e.isPrimary&&e.button===0)markerPress=e.pointerId;};
    marker.onpointerleave=marker.onpointerup=marker.onpointercancel=marker.onlostpointercapture=e=>{
        if(e.pointerId===markerPress)markerPress=null;
    };
    // A single, optional first sail. Reuse the cat's recommendation slot
    // and never change the helm or start a route on a timer.
    function invite(focus=false){
        if(suggestion||guide||visited.size||!tools.hidden||!actions.enabled()||root.querySelector('.sea-journal-tools:is(:focus-within,:hover)'))return;
        try{
            if(localStorage.getItem('sea.moon-invite.v1'))return;
            localStorage.setItem('sea.moon-invite.v1','1');
        }catch{}
        suggestion={id:'moonlight',focus,until:performance.now()+8200};
        return true;
    }
    function suggest(focus){
        // Prefer places the visitor has yet to find. Asking again can offer
        // a different stop without redirecting a voyage already in progress.
        const choices=recommendations.slice(guide).concat(recommendations.slice(0,guide))
            .filter(k=>k!==boat.auto?.key);
        const id=choices.find(k=>!visited.has(k))||choices[0];
        guide=(recommendations.indexOf(id)+1)%recommendations.length;
        suggestion={id,focus,until:performance.now()+5600};
    }
    function dismissSuggestion(){
        if(!suggestion)return false;
        suggestion=null;markerPress=null;
        if(document.activeElement===marker)$('.sea-map').focus({preventScroll:true});
        marker.hidden=true;
        return true;
    }
    function landmark(R,view,name,world,busy){
        if(!tools.hidden||!actions.enabled()){
            if(!marker.hidden)marker.hidden=true;
            suggestion=null;markerPress=null;return;
        }
        if(markerPress!==null)return;
        let pick=null;
        // The sea can move between Space down and up. Keep the chosen
        // landmark while it is in view, even if another moves closer.
        const focused=document.activeElement===marker;
        const pinned=!marker.hidden&&focused;
        if(suggestion&&!pinned&&performance.now()>=suggestion.until)suggestion=null;
        if(suggestion){
            pick={id:suggestion.id,x:0,y:-.02,cat:true};
        }else if(!busy&&view==='bow'&&width<860){
            let best=.67;
            // One reversible cue at the waterline. Never stack labels along
            // the edges or put a control across the face of a character.
            for(const id of landmarks){
                if(pinned&&id!==lastKey)continue;
                const obj=id==='frog'?world.frog:id==='yusulga'?world.yusul:world.mons[id];
                const pos=obj.pos;
                const [x,y,,depth]=M.pt(R.VP,[pos[0],Math.max(0,pos[1]-30),pos[2]]);
                const score=Math.abs(x)+(id===lastKey?-.06:0);
                if(depth<12||Math.abs(x)>.70||y<-.17||y>.48||score>=best)continue;
                pick={id,x,y};best=score;
            }
        }
        const signal=world.signal;
        if(!busy&&!suggestion&&signal&&!signal.star.hide&&(!pinned||lastKey==='shoal')){
            const [x,y,,depth]=M.pt(R.VP,signal.pos);
            if(depth>6&&Math.abs(x)<.74&&y>-.24&&y<.59&&(!pick||Math.abs(x)<=Math.abs(pick.x)+.12)){
                pick={id:'shoal',x,y};
            }
        }
        const hidden=!pick;
        if(hidden&&focused)$('.sea-map').focus({preventScroll:true});
        if(marker.hidden!==hidden)marker.hidden=hidden;
        if(!pick)return;
        const {id,x,y,cat}=pick;
        const label=(cat?'고양이 추천 · ':'')+name(id);
        if(marker.dataset.label!==label){
            marker.querySelector('span').textContent=label;
            marker.dataset.label=label;
            marker.setAttribute('aria-label',label+' 자동 항해');
            marker.toggleAttribute('data-guide',!!cat);
            // A recommendation has no anchor in the world. Dock it below
            // the course instead of laying it across the sail.
            if(cat){
                marker.style.translate='';
                markerX=markerY=undefined;
            }
        }
        lastKey=id;
        if(cat){
            if(suggestion.focus){
                suggestion.focus=false;
                marker.focus({preventScroll:true});
            }
            return;
        }
        const px=Math.round(clamp((1+x)*width/2,47,width-47));
        const py=Math.round(clamp((1-y)*height/2+Math.max(15,.05*height),88,height-124));
        if(px!==markerX||py!==markerY){
            // Percentages in translate use the label's own dimensions. Keep
            // the whole button in view without forcing layout after a rename.
            marker.style.translate=`clamp(12px, ${px}px - 50%, 100vw - 100% - 12px) calc(${py}px - 50%)`;
            markerX=px;markerY=py;
        }
    }
    let hold=null,dragged=false,prev='',last=-1,metres='';
    let turnTime=0,turnPower=0,cruise=1,press=null;
    function pulse(power,duration){
        turnPower=power;turnTime=duration;
    }
    // A new pan supersedes the tail of a tap. Held controls still win.
    function cancelPulse(){turnTime=0;}
    // Keep a quick tap cancellable until release. Once a hold becomes
    // deliberate, steer continuously with at least one tap's worth of turn.
    function steer(dt=0){
        if(dt&&press&&!press.active){
            press.elapsed+=dt;
            if(press.elapsed>=.18){
                press.active=true;
                press.button.classList.add('is-held');
                actions.takeOver();
                pulse(press.dir,.28);
            }
        }
        const input=hold?.drag.read(dt)||(press?.active?press.dir:0)||Number(keys.has('d'))-Number(keys.has('a'));
        if(!turnTime)return input;
        const span=turnTime;
        turnTime=Math.max(0,span-dt);
        return input||turnPower*(dt>span?span/dt:1);
    }
    function endPress(cancel){
        if(!press)return;
        const {button,id,active}=press;
        press=null;
        if(active&&cancel)turnTime=0;
        button.classList.remove('is-held');
        if(button.hasPointerCapture(id))button.releasePointerCapture(id);
    }
    function insidePress(e){
        const r=press.rect;
        return e.clientX>=r.left&&e.clientX<=r.right&&e.clientY>=r.top&&e.clientY<=r.bottom;
    }
    function reflectSpeed(){
        const text=boat.auto||boat.throttle?'멈춤':'출발';
        if(speed.textContent!==text)speed.textContent=text;
    }
    function showTools(open){
        if(open===!tools.hidden)return;
        if(open){
            root.classList.remove('is-learning');
            marker.hidden=true;
            reflectSpeed();
        }else{
            endPress(true);
            if(tools.contains(document.activeElement))helm.focus({preventScroll:true});
        }
        tools.hidden=!open;
        helm.setAttribute('aria-expanded',String(open));
    }
    function toggleTools(){showTools(tools.hidden);}
    function interact(){
        actions.activity();
        idle.wake();
    }
    // A touch browser can keep :active after the finger lifts. Track the
    // actual press, even when it ends outside the original button.
    let contact=null;
    function releaseContact(e){
        if(contact!==e.pointerId)return;
        contact=null;
        interact();
    }
    function outside(e){
        if(e.type==='pointerdown'&&e.isPrimary)contact=e.pointerId;
        interact();
        if(!tools.hidden&&!tools.contains(e.target)&&!helm.contains(e.target))showTools(false);
    }
    root.addEventListener('pointerdown',outside);
    root.addEventListener('focusin',outside);
    root.addEventListener('pointermove',e=>{
        if(e.pointerType==='mouse'&&(e.movementX||e.movementY)){
            actions.activity();
            idle.move();
        }
    });
    addEventListener('pointerup',releaseContact,true);
    addEventListener('pointercancel',releaseContact,true);
    root.addEventListener('wheel',interact,{passive:true});

    for(const button of tools.querySelectorAll('[data-turn]')){
        const dir=Number(button.dataset.turn);
        let skipClick=false;
        button.onpointerdown=e=>{
            skipClick=true;
            if(press||hold||e.button!==0||!e.isPrimary||!actions.enabled())return;
            press={button,dir,id:e.pointerId,elapsed:0,active:false,rect:button.getBoundingClientRect()};
            button.setPointerCapture(e.pointerId);
        };
        button.onpointermove=e=>{
            if(press?.id!==e.pointerId)return;
            if(!insidePress(e)||(e.pointerType==='mouse'&&!(e.buttons&1)))endPress(true);
        };
        button.onpointerup=button.onpointercancel=button.onlostpointercapture=e=>{
            if(press?.id!==e.pointerId)return;
            const cancel=e.type!=='pointerup'||!insidePress(e);
            skipClick=cancel||press.active;
            endPress(cancel);
        };
        button.onclick=e=>{
            if(e.detail&&skipClick)return;
            actions.takeOver();
            pulse(dir,Math.min(.56,.28+(turnPower===dir?turnTime:0)));
        };
    }
    function changeSpeed(gear){
        if(boat.throttle)cruise=boat.throttle;
        actions.takeOver();
        if(!gear)turnTime=0;
        boat.throttle=gear;
        reflectSpeed();
    }
    const toggleSpeed=()=>changeSpeed(boat.auto||boat.throttle?0:cruise);
    speed.onclick=toggleSpeed;
    for(const button of tools.querySelectorAll('[data-zoom]'))button.onclick=()=>actions.stepZoom(Number(button.dataset.zoom));
    helm.onpointerdown=e=>{
        if(hold||e.button!==0||!actions.enabled()||(e.pointerType==='touch'&&!e.isPrimary))return;
        root.classList.remove('is-learning');
        // The point the thumb lands on is neutral. Ignore vertical drift.
        hold={id:e.pointerId,y:e.clientY,drag:wheelDrag(e.clientX,innerWidth,e.pointerType==='mouse')};
        dragged=false;
        helm.setPointerCapture(hold.id);
    };
    helm.onpointermove=e=>{
        if(hold?.id!==e.pointerId)return;
        if(e.pointerType==='mouse'&&!(e.buttons&1))return drop();
        hold.drag.move(e.clientX,e.clientY-hold.y);
        if(hold.drag.cancelled){dragged=true;return drop();}
        if(hold.drag.active&&!dragged){
            dragged=true;turnTime=0;
            showTools(false);
            actions.takeOver();
        }
    };
    function drop(){
        const id=hold?.id;
        hold=null;
        if(id!=null&&helm.hasPointerCapture(id))helm.releasePointerCapture(id);
    }
    helm.onlostpointercapture=helm.onpointercancel=helm.onpointerup=e=>{
        if(hold?.id!==e.pointerId)return;
        if(e.type==='pointerup'&&dragged)pulse(hold.drag.read(),hold.drag.remaining);
        drop();
    };
    root.addEventListener('pointerdown',e=>{
        if(e.pointerType==='touch'&&!e.isPrimary&&hold&&!dragged){
            dragged=true;drop();
        }
    });
    helm.onclick=e=>{if(!e.detail||!dragged)toggleTools();};
    function reflectSound(on){
        const b=$('.sea__sound');
        b.innerHTML=icon(on?'sound':'mute');
        b.setAttribute('aria-pressed',on);b.setAttribute('aria-label',on?'소리 끄기':'소리 켜기');
    };
    reflectSound(actions.audible());
    $('.sea__sound').onclick=()=>reflectSound(actions.sound());
    $('.sea-sky').onclick=actions.sky;
    $('.sea-shutter').onclick=actions.photo;
    $('.sea-dock').onclick=$('.sea-port').onclick=()=>actions.touch('harbor');
    $('.sea-map').onclick=()=>actions.touch('map');
    marker.onclick=()=>{suggestion=null;actions.touch(lastKey);};
    dial.onclick=actions.center;
    nav.querySelector('button').onclick=actions.skip;
    const releaseInput=()=>{contact=null;drop();endPress(true);keys.clear();arrows.clear();turnTime=0;};
    const reset=()=>{idle.wake();releaseInput();suggestion=null;markerPress=null;showTools(false);};
    // Use the same physical shortcuts with a Korean keyboard layout.
    const keyName=e=>/^Key[ADWSMHPLR]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase();
    addEventListener('blur',reset);
    addEventListener('pagehide',reset);
    addEventListener('keydown',e=>{
        interact();
        if(e.key==='Meta'){keys.clear();arrows.clear();}
        if(e.defaultPrevented||e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return;
        const code=keyName(e);
        if(e.target.closest?.('input,textarea,select,[contenteditable]')&&code!=='escape')return;
        if(code==='escape'&&!e.repeat){
            if(!tools.hidden)return showTools(false);
            if(!dismissSuggestion())actions.release();
            return;
        }
        if((code==='+'||code==='='||code==='-')&&actions.canZoom()){
            e.preventDefault();
            if(!e.repeat)actions.stepZoom(code==='-'?-1:1);
            return;
        }
        if(code.startsWith('arrow')&&(actions.camera()||actions.enabled())){
            e.preventDefault();
            if(!e.repeat){keys.add(code);arrows.add(code);}
            return;
        }
        if(actions.camera())return;
        // Only a bare deck owns Space. Leave focused controls and all
        // automatic courses alone, including a held key across transitions.
        if(code===' '&&!e.shiftKey&&e.target===document.body&&!boat.auto&&actions.enabled()){
            e.preventDefault();
            if(!e.repeat)toggleSpeed();
            return;
        }
        if(code==='p'&&!e.repeat&&actions.canShoot())return actions.photo();
        if(actions.enabled()&&!e.repeat){
            if(code==='m')return actions.touch('map');
            if(code==='h')return actions.touch('harbor');
            if(code==='l')return $('.sea__sound').click();
            if(code==='r')return actions.center();
        }
        if(!actions.enabled()||!['a','d','w','s'].includes(code))return;
        e.preventDefault();
        if(e.repeat)return;
        keys.add(code);
        if(code==='w'||code==='s')return changeSpeed(code==='w'?2:0);
        actions.takeOver();
        // A short key press can begin and end between two frames.
        pulse(Number(keys.has('d'))-Number(keys.has('a')),.115);
    });
    addEventListener('keyup',e=>keys.delete(keyName(e)));
    let dialOffset,wheelAngle,steering=false;
    function update(R,view,name,world,watching=false){
        if(!tools.hidden)reflectSpeed();
        const bearing=Math.round(boat.heading/(Math.PI/4))+8;
        if(last!==bearing){
            Array.from(dial.children).forEach((n,i)=>n.textContent=compass[(bearing+i-1)%8]);
            last=bearing;
        }
        const offset=Math.round((boat.heading*4/Math.PI-bearing+8)*-120)/4;
        if(offset!==dialOffset){
            dial.style.setProperty('--angle',offset+'px');
            dialOffset=offset;
        }
        const input=steer(),active=!!hold||!!input;
        if(active!==steering){
            helm.classList.toggle('is-steering',active);
            steering=active;
        }
        const angle=Math.round((active?input*1.2:boat.turn*.9)*1000)/1000;
        if(angle!==wheelAngle){
            helm.style.setProperty('--rudder',angle+'rad');
            wheelAngle=angle;
        }
        const route=boat.auto;
        const status=route?name(route.key):view==='chase'?'출항 중':'';
        if(status!==prev){
            nav.hidden=!status;nav.firstElementChild.textContent=status;
            prev=status;
        }
        const left=route?Math.ceil(route.remaining)+' m':'';
        if(left!==metres){nav.children[1].textContent=left;metres=left;}
        landmark(R,view,name,world,status||watching);
        idle.update(actions.canFade()&&contact===null&&tools.hidden&&!active&&!press&&!keys.size&&
            markerPress===null&&!suggestion,performance.now());
    }
    return {update,reset,wake:idle.wake,releaseInput,suggest,invite,get inviting(){return suggestion?.id==='moonlight';},dismissSuggestion,panTime,get panning(){return !!(keys.size||arrows.size);},
        get pressing(){return contact!==null;},get holdingTurn(){return !!press;},steer,cancelPulse,toggleTools};
}
