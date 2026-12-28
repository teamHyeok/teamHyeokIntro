import { illuminate } from './lamplight.js?v=lamp1';
import { firstListings } from './order.js';
import { catalogue, growth } from '../assets/js/sea/progress.js?v=2';

const $ = selector => document.querySelector(selector);
const frame = $('#frame');
const drawer = $('#drawer');
const collection = $('#collection');
const letters = $('#letters');
const rack = $('#rack');
const reduce = matchMedia('(prefers-reduced-motion: reduce)');
let mounted = false;
try {
    mounted = parent !== window && parent.location.origin === location.origin;
} catch { /* A third-party embed never gets access to the host. */ }
document.body.classList.toggle('framed', mounted);
$('.home').hidden = mounted;
// This preference only displays the shortcut. No request to the local viewer
// happens until the captain clicks it, and this site cannot read the inbox.
const enableInbox = !mounted && location.hash === '#captain';
const inbox = $('[data-inbox]');
try {
    if (enableInbox) localStorage.setItem('sea.captain-link', '1');
    inbox.hidden = localStorage.getItem('sea.captain-link') !== '1';
} catch { inbox.hidden = !enableInbox; }
if (enableInbox) {
    history.replaceState(null, '', location.pathname);
    letters.showModal();
}
if (mounted) {
    // A native button bypasses the parent directory's link navigation.
    const action = document.createElement('button');
    action.id = 'compose';
    action.textContent = $('#compose').textContent;
    $('#compose').replaceWith(action);
    action.onclick = () => {
        letters.close();
        parent.dispatchEvent(new CustomEvent('sea-compose'));
    };
}
for (const modal of [collection, letters]) {
    modal.querySelector('.close').onclick = () => modal.close();
    modal.addEventListener('click', e => {
        if (e.target !== modal) return;
        const { top, bottom, left, right } = modal.getBoundingClientRect();
        if (e.clientX < left || e.clientX > right || e.clientY < top || e.clientY > bottom) modal.close();
    });
}

const room = illuminate($('#light'), reduce, () => collection.open || letters.open);
growth.then(value=>{ $('#coin').hidden=!value.firstSale; });
collection.onclose=letters.onclose=room.resume;
drawer.onclick=()=>{ letters.showModal(); room.resume(); };
frame.onclick=()=>{ collection.showModal(); room.resume(); show(0); };
// The parent can reveal the room before this module finishes loading.
frame.hidden=drawer.hidden=false;

// A souvenir represents a public project. The displayed date is the first
// listing on the site, and an unavailable archive never produces a guessed date.
let projects=[], index=0;
const latest = new Map((window.TEAMHYEOK_APPS || []).map(a=>[a.slug,a]));
function show(n) {
    if (!projects.length) {
        $('#display h3').textContent='작품을 불러오는 중…';
        return;
    }
    index=(n+projects.length)%projects.length;
    if(collection.open){
        for(const badge of rack.querySelectorAll('img[data-src]')){
            badge.src=badge.dataset.src;
            delete badge.dataset.src;
        }
    }
    const {image,name,developers,date,soon}=projects[index];
    $('#folio').textContent=String(index+1).padStart(2,'0')+'  /  '+String(projects.length).padStart(2,'0');
    $('.medallion').replaceChildren(image);
    $('#display h3').textContent=name;
    $('#stamp').textContent=[date && '홈 첫 등록 '+date.replaceAll('-','. '),soon && '출시 예정'].filter(Boolean).join(' · ');
    $('#author').textContent=developers.join(' · ');
    if(image.tagName==='IMG' && !image.src) image.src=image.dataset.src;
    if(collection.open && !reduce.matches) {
        const seal=$('.medallion');
        seal.getAnimations().forEach(a=>a.cancel());
        seal.animate([{transform:'rotateY(-55deg) translateZ(-18px)',opacity:.38},
            {transform:'rotateY(7deg)',offset:.78},{transform:'rotateY(0deg)'}],
            {duration:490,easing:'cubic-bezier(.16,.7,.21,1)'});
    }
    const badge=rack.children[index];
    for(const b of rack.children) b.setAttribute('aria-pressed',String(b===badge));
    if (collection.open) {
        rack.scrollLeft=badge.offsetLeft-rack.offsetLeft-(rack.clientWidth-badge.offsetWidth)/2;
    }
}
async function gather() {
    const archive=await catalogue;
    const dates=firstListings(archive);
    const active=archive?.snapshots?.at(-1);
    const ids=active ? [...dates.keys()].filter(id=>active.apps.includes(id)) : [...latest.keys()];
    projects=ids.map(slug=>{
        const app=latest.get(slug);
        const details=archive?.products[slug];
        const name=details?.name || app?.name || slug;
        const image=document.createElement(app?.icon ? 'img' : 'span');
        if (app?.icon) {
            image.alt='';
            image.decoding='async';
            image.dataset.src='../'+app.icon;
        } else image.textContent=name.charAt(0);
        return {
            image,name,date:dates.get(slug),
            soon:active ? active.soon.includes(slug) : app.status==='soon',
            developers:details?.developers || app?.developer || []
        };
    });
    for(const [n,item] of projects.entries()) {
        const b=document.createElement('button');
        b.setAttribute('aria-label',item.name);
        b.title=item.name;
        b.append(item.image.cloneNode());
        if(item.image.tagName!=='IMG') b.textContent=item.name.charAt(0);
        b.onclick=()=>show(n);
        rack.append(b);
    }
    if(!projects.length) {
        $('#display h3').textContent='작품을 불러오지 못했어요.';
        $('#previous').disabled=$('#next').disabled=true;
        return;
    }
    show(0);
}
$('#previous').onclick=()=>show(index-1);
$('#next').onclick=()=>show(index+1);
collection.addEventListener('keydown',e=>{
    if(e.altKey || e.ctrlKey || e.metaKey || !['ArrowLeft','ArrowRight'].includes(e.key)) return;
    e.preventDefault();
    show(index+(e.key==='ArrowLeft'?-1:1));
    if(rack.contains(document.activeElement)) rack.children[index]?.focus({preventScroll:true});
});
// The parent reveals the room at load. Never make it wait for the artwork.
if(document.readyState==='complete')gather();
else addEventListener('load',gather,{once:true});

let gesture;
const display=$('#display');
display.addEventListener('pointerdown',e=>{
    if(!e.isPrimary)return;
    gesture=[e.clientX,e.clientY,e.pointerId];
    display.setPointerCapture(e.pointerId);
});
display.addEventListener('pointercancel',()=>gesture=null);
display.addEventListener('pointerup',e=>{
    if(gesture?.[2]!==e.pointerId)return;
    const dx=e.clientX-gesture[0],dy=e.clientY-gesture[1];
    gesture=null;
    if(Math.abs(dx)>36 && Math.abs(dx)>Math.abs(dy)*1.5) show(index+(dx<0?1:-1));
});
collection.addEventListener('keydown',e=>{
    if(e.key==='Home'||e.key==='End'){
        e.preventDefault(); show(e.key==='Home'?0:projects.length-1);
    }
});
