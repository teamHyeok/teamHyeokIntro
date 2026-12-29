import { beacon } from './beacon.js?v=tides1';

// Every detent points at an hour. The amber beam can cross a ring only
// through its glass notch. The next ring becomes live as the beam reaches it.
export function lenses(){
    const angles=[-60,120,-90];
    let active=0;
    return {
        angles,
        get active(){return active;},
        get lit(){return active===angles.length;},
        get hour(){return this.lit?12:((angles[active]/30)%12+12)%12||12;},
        rotate(degrees){
            if(this.lit||!Number.isFinite(degrees))return;
            angles[active]+=Math.round(degrees/30)*30;
            if(this.hour===12)active++;
        }
    };
}

const repeat=(n,make)=>Array.from({length:n},(_,i)=>make(i)).join('');
const star='M0-13Q1-1 10 0Q1 1 0 13Q-1 1-10 0Q-1-1 0-13';

// Distant headlands, warm window lights and broken reflections. These
// static contours sit behind the movable dial, not inside the WebGL loop.
function seaWindow(){
    let seed=1329;
    const random=()=>(seed=seed*16807%2147483647)/2147483647;
    const lights=repeat(35,()=>{
        const x=random()*118,y=424+x*.19+random()*18;
        return `<path d="M${x} ${y}v${1+random()*2.3}" stroke-width="2" stroke="#ffcd8f"/>`;
    });
    return `<svg class="lens-sea" viewBox="0 0 600 690" preserveAspectRatio="none" aria-hidden="true">
      ${repeat(104,()=>`<circle cx="${random()*600}" cy="${random()*425}" r="${random()*1.05+.35}" fill="#fff7e7" opacity="${.31+random()*.65}"/>`)}
      ${repeat(12,i=>`<path class="lens-glint" d="${star}" transform="translate(${i%2?600-random()*98:random()*98} ${65+random()*318}) scale(${.2+random()*.34})" fill="#fff1bf" style="animation-delay:-${i*.69}s"/>`)}
      <path d="M0 369 Q15 382 24 377 L58 399 64 395 79 402 112 407 181 437 427 430 457 417 467 418 515 385 571 371 600 345V470H0Z" fill="#675176"/>
      <path d="M0 382 16 389 45 408 81 411 126 437 200 443 475 444 506 434 569 391 600 387V470H0Z" fill="#352e5a"/>
      <g id="lens-shore">
        <path d="M0 399 55 426 64 424 125 449 147 463H0Z" fill="#211e41"/>
        ${lights}
      </g>
      <use href="#lens-shore" transform="translate(600 0) scale(-1 1)"/>
      ${repeat(155,i=>`<path stroke="${i%5?'#ffc2a0':'#ffe8a7'}" stroke-width="${.6+random()*1.3}" opacity="${.14+random()*.52}" d="M${i%2?600-random()*132:random()*132} ${463+random()**3*124}h${random()*18+.8}"/>`)}
    </svg>`;
}

const radii=[65,106,147];

// When the three beams meet the glass clears, giving a first glimpse of
// the actual shoal. Keep the telescope and twin piers on the horizon.
function shoal(){
    let seed=943;
    const random=()=>(seed=seed*16807%2147483647)/2147483647;
    const sparks=repeat(88,i=>{
        const x=Math.round(random()*315)-158,y=-Math.round(random()*158);
        return i%8?`<circle cx="${x}" cy="${y}" r="${i%2?.63:1}" opacity="${.24+.73*random()}"/>`:
            `<path class="lens-glint" d="${star}" transform="translate(${x} ${y}) scale(${.16+.24*random()})"/>`;
    });
    const shore=repeat(2,i=>`<g transform="scale(${i?-1:1} 1)">
        <path fill="#242453" d="M49 19L63 4 75 3 76-13 90-15 95-5 100-18 108-19 116-34 130-36 133-13 139-27 156-24 170-44V28H49Z"/>
        <path fill="#141942" d="M44 27L61 18 75 20 88 6 91-9 106-7 107 7 122-3 125-17 140-16 147-5 152-10 170-6V37L132 35 127 29Z"/>
        ${[52,68,117,146].map((x,j)=>`<g transform="translate(${x} ${j*2}) scale(${.74+j*.11})">
            <path d="M-8 28-7 17-5 15-4 ${-12-j*9}H4L5 15 7 17 8 28" fill="#222449" stroke="#455583" stroke-width="1.5"/>
            <path d="M0 13V${-7-j*9}" stroke="#ffc37f" stroke-width="1.5"/>
            <path d="M-7 ${-12-j*9}h14" stroke="#80fff0" stroke-width="3"/>
            <circle cy="${-18-j*9}" r="13" fill="url(#lens-halo)"/>
            <path d="${star}" transform="translate(0 ${-18-j*9}) scale(.41)" fill="#fff7c6"/>
        </g>`).join('')}
    </g>`);
    const water=repeat(122,i=>{
        const y=Math.round(random()**1.6*150),x=Math.round((random()-.5)*(i%4?332:44+1.02*y));
        return `<path d="M${x} ${y+17}h${2+Math.round(random()*16)}" opacity="${.13+.44*random()}" stroke="${i%4?'#52d7ed':'#ffdfa3'}"/>`;
    });
    return `<g class="lens-view">
      <defs>
        <clipPath id="lens-porthole"><circle r="166"/></clipPath>
        <linearGradient id="lens-sky" x2="0" y2="1">
          <stop stop-color="#080c33"/><stop offset=".29" stop-color="#1d357e"/><stop offset=".45" stop-color="#8663b2"/>
          <stop offset=".55" stop-color="#fbb39e"/><stop offset=".551" stop-color="#c47eb1"/>
          <stop offset=".65" stop-color="#315593"/><stop offset=".77" stop-color="#09487a"/><stop offset="1" stop-color="#061234"/>
        </linearGradient>
        <linearGradient id="lens-current" x2=".4" y2="1">
          <stop stop-color="#fff7be"/><stop offset=".57" stop-color="#72fff3"/><stop offset="1" stop-color="#3ddaf6"/>
        </linearGradient>
      </defs>
      <g clip-path="url(#lens-porthole)">
        <circle r="166" fill="url(#lens-sky)"/>
        <path fill="#81d9ff" opacity=".17" d="M-163-91Q-35 17 51-105Q-11-31-87-113L-43-174H27Q141-72 166-108V-51Q120-50 93-75Q-46 25-168-60Z"/>
        <path fill="none" stroke="#88fff6" opacity=".44" d="M-146-76Q-26 1 70-103M56-109Q-50-5-119-92"/>
        <g fill="#fffada">${sparks}</g>
        <path d="M-93-110l67 42" stroke="#acfdf7" stroke-width="1" opacity=".77"/>
        <path d="${star}" transform="translate(-26 -68) scale(.51)" fill="#e9ffff"/>
        <circle cy="-27" r="64" fill="url(#lens-halo)"/>
        <circle cy="-27" r="27" fill="#fff8d8"/>
        <circle cy="-1" r="47" fill="none" stroke="#ffebac" stroke-width="1.6"/>
        <circle cy="-1" r="43" fill="none" stroke="#ecb26f" stroke-dasharray="1.6 3.3" stroke-width="3"/>
        <path fill="#1e385a" stroke="#91ffe7" d="M-40-22Q-26-24-7-18Q0-23 6-17Q24-16 34-25Q23-7 9-8Q-4 1-10-10Q-25-12-40-22Z"/>
        <path stroke="#203454" stroke-width="1.6" d="M-1-9Q8 6-14 10"/>
        <path fill="#172957" d="M-166 34V17H166V31L43 20 12 18-25 20Z"/>
        ${shore}${water}
        <path d="M0 21C62 32 55 37 7 46S-81 63-2 74 114 98 44 134L-11 174H-100Q-97 151-5 129T-23 77C-94 62-43 51 3 44S50 30 0 21Z" fill="url(#lens-current)" opacity=".47"/>
        <path d="M0 22C62 36 19 38-20 48S-68 65 4 77 72 107 6 134Q-45 151-56 168" fill="none" stroke="url(#lens-current)" stroke-width="3" stroke-dasharray="1 7" stroke-linecap="round"/>
        <g transform="translate(-34 82) rotate(-7)">
          <path fill="#172044" stroke="#ffd687" stroke-width="1.7" d="M-24-3Q0 2 22-6L16 4Q-6 12-19 6Z"/>
          <path fill="#ffe6a8" d="M-3-6L-1-42Q-22-27-19-8ZM1-5V-36L17-8Z"/>
          <path fill="#ea625e" d="M-1-44V-52L-21-49Z"/>
          <circle cx="-10" r="18" fill="url(#lens-halo)"/>
        </g>
        <g fill="#dcffff">${repeat(17,i=>`<path d="${star}" transform="translate(${Math.round(random()*240)-120} ${Math.round(random()*93)+37}) scale(${.18+.24*(i%2)})"/>`)}</g>
      </g>
    </g>`;
}

function rotor(r){
    return `<g class="lens-ring">
        <circle r="${r}" fill="none" stroke="url(#lens-copper)" stroke-width="40"/>
        <circle r="${r}" fill="none" stroke="#12152c" stroke-width="36"/>
        <circle r="${r}" fill="none" class="lens-glass" stroke="url(#lens-glass)" stroke-width="33"/>
        <g class="lens-rotor">
          ${repeat(12,i=>`<g transform="rotate(${i*30}) translate(0 -${r})">
              <path d="M-2-14H2L0-8Z" fill="#f7c979"/>
              <path d="M-4 2L0-3 4 2 0 7Z" fill="#7fadd7" opacity=".49"/>
          </g>`)}
          <g transform="translate(0 -${r})">
            <path d="M-14-19H14L7 0 12 19H-12L-7 0Z" fill="#070d1a" stroke="url(#lens-copper)" stroke-width="2"/>
            <path class="lens-aperture" d="M0-18 8-12 5 0 8 12 0 18-8 12-5 0-8-12Z" fill="#7cb6ca"/>
            <path class="lens-flare" d="${star}" fill="#fff8d6"/>
          </g>
        </g>
    </g>`;
}

function mechanism(){
    return `<svg viewBox="-212 -212 424 424" class="lens-face" aria-hidden="true">
      <defs>
        <linearGradient id="lens-copper" x1=".15" x2=".8" y1="0" y2="1">
          <stop stop-color="#ffdb92"/><stop offset=".16" stop-color="#a45822"/><stop offset=".32" stop-color="#ffdb83"/>
          <stop offset=".41" stop-color="#fff0ba"/><stop offset=".6" stop-color="#ad5928"/><stop offset=".85" stop-color="#ffcb6c"/><stop offset="1" stop-color="#7e3e24"/>
        </linearGradient>
        <linearGradient id="lens-glass" x1="0" x2=".45" y1=".1" y2="1">
          <stop stop-color="#407482"/><stop offset=".18" stop-color="#143344"/><stop offset=".41" stop-color="#497994"/>
          <stop offset=".61" stop-color="#0c2940"/><stop offset="1" stop-color="#355479"/>
        </linearGradient>
        <radialGradient id="lens-lamp">
          <stop stop-color="#fff"/><stop offset=".3" stop-color="#fff7ca"/><stop offset=".69" stop-color="#ffbc53"/>
          <stop offset=".83" stop-color="#f99441"/><stop offset="1" stop-color="#c96327"/>
        </radialGradient>
        <radialGradient id="lens-halo"><stop stop-color="#fffbe7"/><stop offset=".34" stop-color="#ffdd76" stop-opacity=".68"/><stop offset="1" stop-color="#ff8548" stop-opacity="0"/></radialGradient>
        <g id="lens-pin">
          <circle r="6" fill="#120e1b"/>
          <circle cy="-1" r="4.6" fill="url(#lens-copper)"/>
          <path d="M-2 1L2-3" stroke="#693a26" stroke-width="1.6"/>
        </g>
      </defs>
      <circle r="197" fill="#2b1626" stroke="#efb876" stroke-width="1.5"/>
      <circle r="190" fill="#162136" stroke="url(#lens-copper)" stroke-width="10"/>
      <circle r="171" fill="#081427" stroke="url(#lens-copper)" stroke-width="3"/>
      ${repeat(60,i=>`<g transform="rotate(${i*6}) translate(0 -178)">
        ${i%15===0?'<path d="M-6-5H6L0 5Z" fill="#ffdb86"/>':i%5===0?'<use href="#lens-pin"/>':'<path d="M0-3V1" stroke="#ffd086" stroke-width="1.1"/>'}
      </g>`)}
      ${radii.map(rotor).join('')}
      <circle r="42" fill="url(#lens-copper)"/>
      <circle r="37" fill="#4e2e28"/>
      <circle r="33" fill="url(#lens-lamp)"/>
      <circle r="30" stroke="#ffdf8b" stroke-width="1.6" fill="none"/>
      <circle r="24" stroke="#fffcc6" stroke-width="1.4" fill="none"/>
      <circle r="19" stroke="#fff9cc" fill="none"/>
      <circle r="60" fill="url(#lens-halo)"/>
      <g class="lens-ray">
        <path class="lens-aura" stroke="#ffb940" stroke-width="13" opacity=".56"/>
        <path class="lens-core" stroke="#fff5ad" stroke-width="4"/>
      </g>
      <g transform="translate(0 -188)">
        <circle r="17" fill="#18253a" stroke="url(#lens-copper)" stroke-width="3"/>
        <circle r="32" fill="url(#lens-halo)"/>
        <path class="lens-star" d="${star}" fill="#fffdea" transform="scale(1.7)"/>
      </g>
      <g class="lens-lock">
        <circle r="167" fill="#080e1d99"/>
        <path d="M-29 5V-27A29 29 0 0 1 29-27V5" fill="none" stroke="#30142a" stroke-width="19"/>
        <path d="M-29 5V-27A29 29 0 0 1 29-27V5" fill="none" stroke="url(#lens-copper)" stroke-width="12"/>
        <rect x="-49" y="-14" width="98" height="74" rx="9" fill="url(#lens-copper)" stroke="#402431" stroke-width="4"/>
        <rect x="-41" y="-6" width="82" height="58" rx="4" fill="none" stroke="#994c24" stroke-width="1"/>
        <path d="M-5 24a11 11 0 1 1 10 0L9 41H-9Z" fill="#2d1a2b"/>
      </g>
    </svg>`;
}

function layout(){
    const arrow=sign=>`<svg viewBox="0 0 24 24" aria-hidden="true"><g transform="translate(12 12) scale(${sign} 1)"><path d="M-5 7a8.5 8.5 0 1 1 13-8M3-1H8V-6"/></g></svg>`;
    return `${seaWindow()}
        <button class="lens-close" aria-label="등대 창고 닫기"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M5 5l14 14M5 19 19 5"/></svg></button>
        <div class="lens-copy">
          <span>서쪽 등대</span>
          <h2 id="lens-title"></h2>
          <p id="lens-guide"></p>
        </div>
        <div class="lens-dial">${mechanism()}</div>
        <div class="lens-panel">
            <div class="lens-controls">
                <button aria-label="왼쪽으로 한 칸">${arrow(-1)}</button>
                <div class="lens-setting" role="status"></div>
                <button aria-label="오른쪽으로 한 칸">${arrow(1)}</button>
            </div>
            <button class="lens-go"></button>
            <button class="lens-replay">렌즈 다시 맞추기</button>
        </div>`;
}

export function lighthouse({ui,sound,findLaundry,onLight,sail}){
    const dialog=document.createElement('dialog');
    dialog.className='walk-lens';
    dialog.setAttribute('aria-labelledby','lens-title');
    dialog.setAttribute('aria-describedby','lens-guide');
    ui.append(dialog);
    let task=lenses(),drag,dial,go,left,right;
    const $=q=>dialog.querySelector(q);
    function release(){
        if(!drag)return;
        const id=drag.id;
        drag=null;
        dial.classList.remove('turning');
        if(dial.hasPointerCapture(id))dial.releasePointerCapture(id);
    }
    function close(){
        release();
        if(dialog.open)dialog.close();
    }
    function paint(){
        const locked=!beacon.key,lit=task.lit;
        const title=locked?'잠긴 창고':lit?'별빛 여울':'등대 렌즈';
        const guide=locked?'등대 열쇠를 주머니에 둔 채 작업복을 빨래방에 맡겼대요.':
            lit?(beacon.found?'등대 불빛이 다시 여울을 가리켜요.':'등대 불빛을 따라 해도에 새 뱃길이 열렸어요.'):
            '고리를 돌려 금빛 홈을 12시 별에 맞춰요.';
        dialog.dataset.mode=locked?'locked':lit?'lit':'align';
        $('#lens-title').textContent=title;
        $('#lens-guide').textContent=guide;
        dialog.querySelectorAll('.lens-ring').forEach((ring,i)=>{
            ring.classList.toggle('aligned',i<task.active);
            ring.classList.toggle('active',i===task.active);
            ring.querySelector('.lens-rotor').style.transform='rotate('+task.angles[i]+'deg)';
        });
        const length=lit?188:radii[task.active]-20;
        if(lit&&!$('.lens-view'))$('.lens-face').insertAdjacentHTML('beforeend',shoal());
        for(const beam of dialog.querySelectorAll('.lens-ray path'))beam.setAttribute('d','M0-12V-'+length);
        $('.lens-controls').hidden=locked||lit;
        go.hidden=!locked&&!lit;
        go.textContent=locked?'심야 빨래방으로 걷기':'별빛 여울로 출항';
        $('.lens-replay').hidden=!lit;
        if(!locked&&!lit){
            const label=['첫째','둘째','셋째'][task.active]+' 렌즈';
            const place=task.hour+'시 방향';
            dial.setAttribute('role','slider');
            dial.tabIndex=0;
            dial.setAttribute('aria-label',label);
            dial.setAttribute('aria-valuemin','1');
            dial.setAttribute('aria-valuemax','12');
            dial.setAttribute('aria-valuenow',task.hour);
            dial.setAttribute('aria-valuetext',place);
            dial.setAttribute('aria-describedby','lens-guide');
            $('.lens-setting').textContent=label+' · '+place;
        }else{
            for(const name of ['role','tabindex','aria-label','aria-valuemin','aria-valuemax','aria-valuenow','aria-valuetext','aria-describedby'])dial.removeAttribute(name);
        }
    }
    function rotate(degrees){
        if(task.lit||!beacon.key)return;
        const before=task.active;
        task.rotate(degrees);
        if(task.lit){
            beacon.unlock('beam');
            sound.play('chime');
            onLight();
        }else sound.play(before===task.active?'tap':'ok');
        paint();
        if(task.lit)go.focus({preventScroll:true});
    }
    function bind(){
        dialog.innerHTML=layout();
        dial=$('.lens-dial');go=$('.lens-go');
        [left,right]=dialog.querySelectorAll('.lens-controls button');
        left.onclick=()=>rotate(-30);
        right.onclick=()=>rotate(30);
        go.onclick=()=>{
            close();
            if(task.lit&&beacon.beam)sail();
            else findLaundry();
        };
        $('.lens-close').onclick=close;
        $('.lens-replay').onclick=()=>{
            task=lenses();
            paint();
            dial.focus({preventScroll:true});
        };
        dialog.oncancel=e=>{e.preventDefault();close();};
        dialog.onclick=e=>{
            if(e.target!==dialog)return;
            const r=dialog.getBoundingClientRect();
            if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
        };
        dialog.onkeydown=e=>{
            e.stopPropagation();
            if(e.repeat||drag||task.lit||!beacon.key)return;
            const keys={ArrowLeft:-30,ArrowRight:30,ArrowDown:-30,ArrowUp:30,Home:30-task.hour*30,End:360-task.hour*30};
            if(Object.hasOwn(keys,e.key)){
                e.preventDefault();
                rotate(keys[e.key]);
            }
        };
        // Integrate the signed angle between successive points. Crossing
        // twelve o'clock must never spin the dial back through a full turn.
        function angle(e){
            const x=e.clientX-drag.cx,y=e.clientY-drag.cy;
            return Math.hypot(x,y)<15?null:Math.atan2(x,-y)*180/Math.PI;
        }
        dial.onpointerdown=e=>{
            if(e.button!==0||drag||task.lit||!beacon.key)return;
            const box=dial.getBoundingClientRect();
            drag={id:e.pointerId,cx:box.left+box.width/2,cy:box.top+box.height/2,
                x:e.clientX,y:e.clientY,delta:0,ring:dialog.querySelector('.active .lens-rotor')};
            drag.last=angle(e);
            dial.setPointerCapture(e.pointerId);
            dial.classList.add('turning');
        };
        dial.onpointermove=e=>{
            if(drag?.id!==e.pointerId)return;
            const current=angle(e);
            if(current!=null&&drag.last!=null){
                drag.delta+=(current-drag.last+540)%360-180;
                drag.ring.style.transform='rotate('+(task.angles[task.active]+drag.delta)+'deg)';
            }
            drag.last=current;
        };
        dial.onpointerup=e=>{
            if(drag?.id!==e.pointerId)return;
            const tap=Math.hypot(e.clientX-drag.x,e.clientY-drag.y)<6&&Math.abs(drag.delta)<10;
            const change=tap?(e.clientX<drag.cx?-30:30):drag.delta;
            release();
            rotate(change);
        };
        dial.onlostpointercapture=dial.onpointercancel=e=>{
            if(drag?.id===e.pointerId){release();paint();}
        };
    }
    function open(){
        if(!dial)bind();
        if(beacon.beam)while(!task.lit)task.rotate(-task.angles[task.active]);
        if(beacon.key&&!task.lit)sound.play('latch');
        paint();
        dialog.showModal();
        (go.hidden?dial:go).focus({preventScroll:true});
    }
    return {open,close,get active(){return dialog.open;}};
}
