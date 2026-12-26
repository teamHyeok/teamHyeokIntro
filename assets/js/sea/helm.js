import { mapControls } from './atlas.js?v=20270122';
import { M } from './geom.js';

const lines={
    anchor:'M12 8v13M7 11h10M3 15c1 4 5 6 9 6s8-2 9-6M2 18l1-4 4 2m10 0 4-2 1 4M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0',
    list:'M3 4h18v13H3zM12 17v3M8 20h8M7 8h3M7 12h6',
    map:'M2 6l7-3 6 3 7-3v15l-7 3-6-3-7 3zM9 3v15M15 6v15',
    sun:'M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1 1m12 12 1 1M5 19l1-1M18 6l1-1',
    right:'M9 5l7 7-7 7',left:'M15 5l-7 7 7 7', back:'M20 12H4m7-7-7 7 7 7',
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
export function destinations(box,nav,places,name,touch,sail,release,photo){
    mapControls(box,nav,places,name,touch,sail,release,visited,photo);
}
export function controls(root,boat,actions){
    const $=s=>root.querySelector(s);
    $('.sea__bar').innerHTML=`
        <button class="sea__sound" aria-label="소리 끄기" aria-pressed="true">${icon('sound')}</button>
        <button class="sea-sky" aria-label="하늘 바꾸기">${icon('sun')}</button>
        <button class="sea-compass" aria-label="뱃머리 쪽 보기"><small></small><strong></strong><small></small></button>
        <button class="sea-shutter" aria-label="사진 모드" title="사진 모드">${icon('camera')}</button>
        <button class="sea-dock" aria-label="서비스 항구">${icon('anchor')}항구</button>
        <a href="#list">${icon('list')}목록</a>`;
    $('.sea__tags').innerHTML=`
        <button class="sea-marker" hidden>삶 ${icon('right')}</button>
        <div class="sea-route" hidden><b role="status"></b><span></span><button>건너뛰기</button></div>
        <div class="sea-controls">
          <button class="sea-port">${icon('anchor')}서비스 항구${icon('right')}</button>
          <button class="sea-map">${icon('map')}목적지</button>
          <button class="sea-helm" aria-label="키 조작" aria-describedby="helm-help">${wheel}</button>
        </div>
        <span id="helm-help" hidden>키를 좌우로 끌거나 A와 D 키로 조종하세요. 화면을 끌면 둘러보고 두 손가락으로 확대해요.</span>
        <div class="sea-pulse" hidden></div>`;
    const helm=$('.sea-helm'),marker=$('.sea-marker'),nav=$('.sea-route'),dial=$('.sea-compass');
    const keys=new Set();
    let guide=0,lastKey='',suggestion=null;
    let width=innerWidth,height=innerHeight,markerX,markerY;
    addEventListener('resize',()=>{width=innerWidth;height=innerHeight;});
    marker.style.left=marker.style.top='0';
    function suggest(){
        const id=recommendations.find(k=>!visited.has(k))||recommendations[guide++%recommendations.length];
        suggestion={id,until:performance.now()+5600};
    }
    function landmark(R,view,name,world,busy){
        if(view!=='bow'||busy||!actions.enabled()){
            if(!marker.hidden)marker.hidden=true;
            suggestion=null;return;
        }
        let pick=null;
        if(suggestion&&performance.now()<suggestion.until){
            pick={id:suggestion.id,x:0,y:-.02,cat:true};
        }else if(width<860){
            let best=.67;
            // One reversible cue at the waterline. Never stack labels along
            // the edges or put a control across the face of a character.
            for(const id of landmarks){
                const obj=id==='frog'?world.frog:id==='yusulga'?world.yusul:world.mons[id];
                const pos=obj.pos;
                const [x,y,,depth]=M.pt(R.VP,[pos[0],Math.max(0,pos[1]-30),pos[2]]);
                const score=Math.abs(x)+(id===lastKey?-.06:0);
                if(depth<12||Math.abs(x)>.70||y<-.17||y>.48||score>=best)continue;
                pick={id,x,y};best=score;
            }
        }
        const hidden=!pick;
        if(marker.hidden!==hidden)marker.hidden=hidden;
        if(!pick)return;
        const {id,x,y,cat}=pick;
        const label=(cat?'고양이 추천 · ':'')+name(id);
        if(marker.dataset.label!==label){
            marker.firstChild.textContent=label+' ';
            marker.dataset.label=label;
            marker.setAttribute('aria-label',label+' 자동 항해');
        }
        lastKey=id;
        const px=Math.round(clamp((1+x)*width/2,47,width-47));
        const py=Math.round(clamp((1-y)*height/2+Math.max(24,.05*height),88,height-124));
        if(px!==markerX||py!==markerY){
            // Percentages in translate use the label's own dimensions. Keep
            // the whole button in view without forcing layout after a rename.
            marker.style.translate=`clamp(12px, ${px}px - 50%, 100vw - 100% - 12px) calc(${py}px - 50%)`;
            markerX=px;markerY=py;
        }
    }
    let rudder=0,hold=null,dragged=false,prev='',last=-1,metres='';
    const steer=()=>rudder||Number(keys.has('d'))-Number(keys.has('a'));
    helm.onpointerdown=e=>{
        if(hold||e.button!==0||!actions.enabled())return;
        root.classList.remove('is-learning');
        // The point the thumb lands on is neutral. Ignore vertical drift.
        hold={id:e.pointerId,x:e.clientX,span:e.pointerType==='mouse'?56:44};
        dragged=false;
        helm.setPointerCapture(hold.id);
    };
    helm.onpointermove=e=>{
        if(hold?.id!==e.pointerId)return;
        if(e.pointerType==='mouse'&&!(e.buttons&1))return drop();
        const dx=e.clientX-hold.x;
        // Leave room for a full turn even when grabbing the outer edge.
        const edge=dx>0?innerWidth-hold.x:hold.x;
        const span=clamp(edge-6,14,hold.span);
        const amount=clamp((Math.abs(dx)-3)/(span-3),0,1);
        rudder=Math.sign(dx)*amount*(.5+.5*amount);
        if(rudder&&!dragged){
            dragged=true;
            actions.takeOver();
        }
    };
    function drop(){
        const id=hold?.id;
        hold=null;rudder=0;
        if(id!=null&&helm.hasPointerCapture(id))helm.releasePointerCapture(id);
    }
    helm.onlostpointercapture=helm.onpointercancel=helm.onpointerup=e=>{
        if(hold?.id===e.pointerId)drop();
    };
    helm.onclick=e=>{if(!e.detail||!dragged)actions.help();};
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
    marker.onclick=()=>actions.touch(lastKey);
    dial.onclick=actions.center;
    nav.querySelector('button').onclick=actions.skip;
    const reset=()=>{drop();keys.clear();};
    const keyName=e=>/^Key[ADWS]$/.test(e.code)?e.code[3].toLowerCase():e.key.toLowerCase();
    addEventListener('blur',reset);
    addEventListener('pagehide',reset);
    addEventListener('keydown',e=>{
        if(e.key==='Meta')keys.clear();
        if(e.metaKey||e.altKey||e.ctrlKey||e.isComposing)return;
        const code=keyName(e);
        if(e.target.closest?.('input,textarea,select,[contenteditable]')&&code!=='escape')return;
        if(code==='escape'&&!e.repeat)return actions.release();
        if(actions.camera()){
            if(code.startsWith('arrow')){e.preventDefault();keys.add(code);}
            return;
        }
        if(code==='p'&&!e.repeat&&actions.canShoot())return actions.photo();
        if(actions.enabled()&&!e.repeat){
            if(code==='m')return actions.touch('map');
            if(code==='h')return actions.touch('harbor');
            if(code==='l')return $('.sea__sound').click();
            if(code==='r')return actions.center();
        }
        if(!actions.enabled()||!['a','d','w','s','arrowleft','arrowright','arrowup','arrowdown'].includes(code))return;
        e.preventDefault();
        if(e.repeat)return;
        keys.add(code);
        if(code.length===1){
            actions.takeOver();
            if(code==='w'||code==='s')boat.throttle=code==='w'?2:0;
        }
    });
    addEventListener('keyup',e=>keys.delete(keyName(e)));
    let dialOffset,wheelAngle,steering=false;
    function update(R,view,name,world){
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
        landmark(R,view,name,world,status);
    }
    return {update,reset,suggest,keys,get steer(){return steer();}};
}
