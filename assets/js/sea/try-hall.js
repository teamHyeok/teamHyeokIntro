import { activities as arts } from './try-arts.js';
import { activities as daily, flowerCount } from './try-daily.js?v=tides1';
import { activities as play } from './try-play.js';
import { activities as keys } from './try-keys.js';
import { activities as mystery, laundry, caseCount } from './try-case.js?v=tides1';
import { activities as studio } from './try-studio.js?v=tides1';
import { beacon } from './beacon.js?v=tides1';

export const activities={...arts,...daily,...play,...keys,...mystery,...studio};

// Coordinates are local to the exhibits. Everywhere else tapping still
// brings the visitor closer, including the walls behind these instruments.
export function atExhibit(slug,[x,y,z]){
    if(slug==='yesulgadeul'&&x>1.65&&x<4.05&&y<1.85&&z>-3.18&&z<-1.96)return 'keys';
    if(slug==='nyangnyang-tuner'&&Math.abs(x)<2.1&&y<1.55&&z>-4.15&&z<-2.54)return 'keys';
    if(slug==='ppallae-mystery'&&Math.abs(x)<3.28&&y<2.32&&z>-4.85&&z<-2.85)
        return 'washer'+(Math.round(x/2.21)+1);
}

const book='harbor.experiences.v1';
export function passport(storage){
    const stamps=new Set();
    try{
        const saved=JSON.parse((storage??localStorage).getItem(book));
        if(Array.isArray(saved))for(const slug of saved)if(typeof slug==='string'&&Object.hasOwn(activities,slug))stamps.add(slug);
    }catch{}
    return stamps;
}

export function workshops({ui,sound,icon,still,capture,visitPlace,setFlowers,setCocoa}){
    if(!document.querySelector('link[data-workshop]')){
        for(const suffix of ['','-arts','-daily','-play','-studio']){
            const link=document.createElement('link');
            link.rel='stylesheet';link.dataset.workshop='';
            link.href=new URL('../../css/try'+suffix+'.css?v=tides1',import.meta.url);
            document.head.append(link);
        }
    }
    const dialog=document.createElement('dialog');
    dialog.className='try-hall';
    dialog.setAttribute('aria-labelledby','try-title');
    dialog.setAttribute('aria-describedby','try-hint');
    dialog.innerHTML=`<div class="try-head">
        <div><small></small><strong id="try-title"></strong></div>
        <button class="try-volume"></button><button class="try-close" aria-label="체험 닫기">${icon('close')}</button>
    </div><div class="try-scroll"><p id="try-hint"></p><div class="try-body"></div></div>
    <div class="try-toast" role="status"></div>`;
    ui.append(dialog);
    const $=s=>dialog.querySelector(s);
    const volume=$('.try-volume'),toast=$('.try-toast'),states=new Map(),stamps=passport();
    const file={completed:caseCount(stamps.has(laundry))};
    if(file.completed)stamps.add(laundry);
    if(file.completed>=2&&!beacon.key)beacon.unlock('key');
    states.set(laundry,file);
    const progress=()=>'사건 '+file.completed+' / 3';
    let flowers=flowerCount();
    function bloom(count){
        flowers=count;
        setFlowers(count);
    }
    bloom(flowers);
    let visit,timeout;
    const total=Object.keys(activities).length;
    function mark(){
        setCocoa(file.completed===3);
        ui.querySelector('.walk-pages h3').textContent='상점 골목　✦ 체험 '+stamps.size+' / '+total;
        ui.querySelectorAll('.walk-shops button').forEach(b=>{
            const done=stamps.has(b.dataset.shop);
            b.classList.toggle('stamped',done);
            if(b.dataset.shop===laundry&&done){
                b.title=progress()+(file.completed===3?' 해결':' · 이어서 풀기');
                b.querySelector('small').textContent=b.title;
            }else b.title=(activities[b.dataset.shop]?.title||'')+(done?' · 체험 완료':'');
            b.setAttribute('aria-label',b.dataset.name+' '+b.title);
        });
    }
    mark();
    function refresh(){
        volume.innerHTML=icon(sound.on?'sound':'mute');
        volume.setAttribute('aria-label',sound.on?'소리 끄기':'소리 켜기');
        dialog.classList.toggle('try-muted',!sound.on);
    }
    volume.onclick=()=>{ui.querySelector('.walk-sound').click();refresh();};
    function close(){
        if(!visit)return;
        visit.abort();visit=null;
        clearTimeout(timeout);toast.textContent='';
        if(dialog.dataset.instrument==='yes')sound.duck(false);
        dialog.close();
        // A fresh root also removes delegated listeners left on the old body.
        const body=$('.try-body');
        body.replaceWith(Object.assign(document.createElement('div'),{className:'try-body'}));
    }
    $('.try-close').onclick=close;
    dialog.oncancel=e=>{e.preventDefault();close();};
    dialog.onkeydown=e=>e.stopPropagation();
    dialog.onclick=e=>{
        if(e.target!==dialog)return;
        const r=dialog.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)close();
    };
    function start({slug,name},hotspot){
        const game=activities[slug];
        if(!game||visit)return;
        visit=new AbortController();
        const {signal}=visit;
        if(!states.has(slug))states.set(slug,{});
        const badge=()=>{
            const done=stamps.has(slug);
            $('small').textContent=slug===laundry?progress()+' 해결'+(done?'　✦ 도장 획득':''):name+(done?'   ✦ 체험 완료':'');
        };
        function finish(msg){
            if(signal.aborted)return;
            const first=!stamps.has(slug);
            if(first){
                for(const s of passport())stamps.add(s);
                stamps.add(slug);
                try{localStorage.setItem(book,JSON.stringify([...stamps]));}catch{}
            }
            mark();badge();
            if(!msg)return;
            clearTimeout(timeout);
            toast.textContent=msg+(first?'　✦ '+stamps.size+'/'+total:'');
            timeout=setTimeout(()=>{toast.textContent='';},2500);
        }
        badge();refresh();
        $('#try-title').textContent=game.title;
        $('#try-hint').textContent=game.hint;
        dialog.showModal();$('.try-scroll').scrollTop=0;
        $('.try-close').focus({preventScroll:true});
        dialog.dataset.instrument=game.instrument?'yes':'no';
        if(game.instrument)sound.duck(true);
        game.mount({body:$('.try-body'),state:states.get(slug),signal,still,hotspot,capture,flowers,bloom,cocoa:file.completed===3,
            walkTo:where=>{close();visitPlace(where);},
            fx:name=>sound.play(name),voice:()=>sound.voice(),finish});
    }
    // A visitor can walk here from the flowerbed after having framed a
    // different scene earlier. Honour that new destination on the next shot.
    function frameFlowers(){
        const camera=states.get('sowa-filter');
        if(camera)camera.location=1;
    }
    return {start,close,frameFlowers,get active(){return dialog.open;}};
}
