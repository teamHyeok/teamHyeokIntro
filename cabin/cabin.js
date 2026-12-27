import { sky, room } from './art.js';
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

let w, h, scale, water, portrait, award=false, animation=0, last=0, elapsed=0;
function decorate() {
    if (!w || !h) return;
    const targets = room($('#room'), w, h, scale, portrait, award);
    for (const [id,[x,y,width,height]] of Object.entries(targets)) {
        const ww=Math.max(44,width), hh=Math.max(44,height);
        Object.assign($('#' + id).style, {
            left: (x - ww / 2) + 'px', top: (y - hh / 2) + 'px',
            width: ww + 'px', height: hh + 'px'
        });
    }
}
function animate(ms) {
    if (ms-last>=47) {
        elapsed += last ? Math.min(.10,(ms-last)/1000) : 0;
        last=ms;
        water(elapsed);
    }
    animation=requestAnimationFrame(animate);
}
function resume() {
    cancelAnimationFrame(animation);
    last=0;
    if (water && !reduce.matches && !document.hidden && !collection.open && !letters.open)
        animation=requestAnimationFrame(animate);
}
function fit() {
    w=document.documentElement.clientWidth;
    h=document.documentElement.clientHeight;
    if(!w || !h) return;
    scale=Math.min(2,window.devicePixelRatio||1,Math.sqrt(2600000/(w*h)));
    for (const surface of document.querySelectorAll('canvas')) {
        surface.width=Math.ceil(w*scale);
        surface.height=Math.ceil(h*scale);
    }
    water=sky($('#sky'),w,h,scale);
    water(elapsed);
    decorate();
    resume();
}
let resize=0;
addEventListener('resize', () => {
    cancelAnimationFrame(resize);
    resize=requestAnimationFrame(fit);
});
document.addEventListener('visibilitychange',resume);
reduce.addEventListener('change',resume);
addEventListener('pageshow',resume);
addEventListener('pagehide',()=>cancelAnimationFrame(animation));
collection.onclose=letters.onclose=resume;
drawer.onclick=()=>{ letters.showModal(); resume(); };
frame.onclick=()=>{ collection.showModal(); resume(); show(index); };
fit();
document.fonts.load('750 20px Pretendard').then(decorate,()=>{});
growth.then(value=>{ if (value.firstSale) { award=true; decorate(); } });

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
    $('.medallion').replaceChildren(image);
    $('#display h3').textContent=name;
    $('#stamp').textContent=[date && '홈 첫 등록 '+date.replaceAll('-','. '),soon && '출시 예정'].filter(Boolean).join(' · ');
    $('#author').textContent=developers.join(' · ');
    if(image.tagName==='IMG') {
        // The framed work is visible even while the collection is closed.
        if(!image.src)image.src=image.dataset.src;
        portrait=image;
        if(image.complete) decorate();
        else image.addEventListener('load',decorate,{once:true});
    } else {
        portrait=null;
        decorate();
    }
    const badge=rack.children[index];
    for(const b of rack.children) b.setAttribute('aria-pressed',String(b===badge));
    if (collection.open) {
        rack.scrollLeft=badge.offsetLeft-rack.offsetLeft-(rack.clientWidth-badge.offsetWidth)/2;
    }
}
async function gather() {
    const archive=await catalogue;
    const dates=new Map();
    for(const snapshot of archive?.snapshots || []) {
        for(const slug of snapshot.apps) if(!dates.has(slug)) dates.set(slug,snapshot.date);
    }
    const active=archive?.snapshots?.at(-1);
    const ids=active?.apps || [...latest.keys()];
    projects=ids.map(slug=>{
        const app=latest.get(slug);
        const details=archive?.products[slug];
        const name=details?.name || app.name;
        const image=document.createElement(app?.icon ? 'img' : 'span');
        if (app?.icon) {
            image.alt='';
            image.decoding='async';
            image.dataset.src='../'+app.icon;
        } else image.textContent=name.charAt(0);
        return {
            image,name,date:dates.get(slug),
            soon:active ? active.soon.includes(slug) : app.status==='soon',
            developers:details?.developers || app.developer || []
        };
    }).reverse();
    for(const [n,item] of projects.entries()) {
        const b=document.createElement('button');
        b.setAttribute('aria-label',item.name);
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
