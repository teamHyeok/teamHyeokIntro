/**
 * sea.js — runs the voyage: the camera, the helm, what happens when something is touched.
 * Product texts and links come from assets/data/apps.js.
 */
import { deckZoom, DECK_LIMIT } from './zoom.js?v=20270122';
import { Renderer } from './render.js?v=rooms1';
import { highlights, threshold, stages } from './stages.js?v=10';
import { harborFrame } from './harbor.js?v=port10';
import { crossing, sternView } from './passage.js?v=1';
import { encounters } from './omens.js?v=1';
import { M, V } from './geom.js';
import { PALETTES } from './sky.js?v=20270122';
import { buildWorld } from './world.js?v=port10';
import { harborTier, ornament } from './progress.js?v=port10';
import { sound } from './sound.js?v=rooms1';
import { chart, voyage, bearing } from './navigation.js?v=20270122';
import { wildlife } from './wildlife.js?v=20270122';
import { fitDeck } from './deck.js?v=20270112';
import { cameraTools } from './photo.js?v=20270122';
import { directory } from './directory.js?v=mem1';
import { ports } from './port.js?v=20270122';
import { controls, destinations, visit } from './helm.js?v=20270122';

const PI = Math.PI, qs = new URLSearchParams(location.search), still = matchMedia('(prefers-reduced-motion: reduce)').matches;
const root = document.getElementById('sea'), $ = s => root.querySelector(s), canvas = $('.sea__canvas'), panel = $('.sea__panel'), tip = $('.sea__tip');
const LIST = TEAMHYEOK_APPS, APPS = Object.fromEntries(LIST.map(a => [a.slug, a]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, near = a => { a = a % (2 * PI); return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };

/* ---------- who lives out there ---------- */
const MONS = {
    giant: ['삶', '무지막지한 삶아 덤벼라', [0, 94, 834], 190, .98, 0, 1.27],
    whale: ['번아웃 고래', '크고 조용해요. 등에 타면 쉬었다 갈 수 있어요.', [40, -60, 175], 0, .8],
    jelly: ['버그 해파리', '한 마리를 잡으면 두 마리가 떠올라요.', [6, -30, 120], 10, .85],
    snobs: ['븅신들', '기차는 개가 짖어도 간다.', [42, 10.8, .9], 8.2, .92, 0, 1.55],
    root: ['역겨운 뿌리', '', [-126, 62, 13], 11, .82, 0, 1.3],
};
/* our own channels: pressing the guitar or the television opens these in the panel */
const CHANNELS = {
    guitar: { name: '찬혁이네 혼자방안', line: '기타 치고 노래하는 음악 일기장.', id: 'alonemannevergiveup', posts: [['Dg81HggSTLO', '수평선, 한국말로 불러 보기'], ['DhML4fWPw6a', '시한부는 죽지않아 EP1'], ['DfXY79JB15Q', '혼자 방 안에서']] },
    tv: { name: 'stopfuss', line: '호들갑 떨지 마. 영상 편집 연습 채널.', id: 'stopfuss.kr', posts: [['Dg8xft_zIFQ', '기타 치는 밤'], ['DgYfI-OTCbL', '멸치 칼국수로 알리오 올리오']] }
};
/* what they say when you look their way */
const SAYS = { snobs: ['적당히 살아 그냥..', '지팔자 지가 꼬네 ~', '그냥 하라는대로만 살면 탄탄대론데 ..', '뭐가 그렇게 하고 싶은게 많아 ..'], root: ['복수하고 싶지?', '이리 와서 복수해.'] };
const HITS = ['맞았는데 꿈쩍도 안 해요.', '이쪽을 봤어요.', '조금 물러났어요.', '화난 것 같아요.', '오늘은 봐준대요.'];

/* ---------- state ---------- */
let R,W,nav,boat,places,helm,showDeck,fauna,photo,omen;
let browser,courseView=null,savedView=null,tour=[],whaleRide=false,jellyLight=-10,rideStart=0;
const continuation=el('button','sea-btn sea-next');
continuation.hidden=true;
$('.sea__foot').append(continuation);
continuation.onclick=()=>sail(tour[0],tour.slice(1));
let state='intro',focus=null,focusT=0,t=0,last=0,yaw=0,pitch=0,zoom=1,wheelA=0;
let hourKey='dusk',pal,palFrom,palT=1,shoot=0,nextShoot=6,ball=null,hits=0;
let crossingAt=null, swell=null;
let launch=0,drag=null,hot=0,hoverAfter=0,view='ship',zoomGoal=1;
const flash={};
const cam={eye:[0,5,34],dir:[0,0,-1],up:[0,1,0],fov:1,ox:0,oy:0};
const portrait = () => innerWidth < innerHeight * .85, wide = () => innerWidth >= 860, dirOf = (y, p) => [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];

const mixPal = (a, b, k) => { const o = {}; for (const n in a) o[n] = Array.isArray(a[n]) ? a[n].map((v, i) => lerp(v, b[n][i], k)) : lerp(a[n], b[n], k); o.L = V.norm(o.L); return o; };
const WV = [[.03, .105, .62, .62], [-.12, .13, .3, 1.02], [.27, .21, .13, 1.5], [-.35, .42, .075, 2.1], [.62, -.2, .05, 2.3]];
const waveAt = (x, z) => { const k = Math.exp(-Math.hypot(x - cam.eye[0], z - cam.eye[2]) * .0032); let h = 0; for (const [a, b, c, w] of WV) h += c * Math.sin((x + nav.flow[0]) * a + (z + nav.flow[1]) * b + t * w); return h * pal.sea * k; };
/** sits a hull on the water */
const float = (x, z, a, L, w, amt = 1) => { const f = [Math.sin(-a), -Math.cos(-a)], r = [Math.cos(-a), Math.sin(-a)], q = L * .36, b = waveAt(x + f[0] * q, z + f[1] * q), s = waveAt(x - f[0] * q, z - f[1] * q), p = waveAt(x - r[0] * w, z - r[1] * w), o = waveAt(x + r[0] * w, z + r[1] * w); return M.mul(M.mul(M.t(x, (b + s) * .5 * amt, z), M.ry(a)), M.mul(M.rx(Math.atan2(b - s, q * 2) * amt), M.rz(Math.atan2(o - p, w * 2) * amt * .8))); };

/* ---------- camera shots ---------- */
// A wide view needs real parallax. Pull the camera up and behind the
// hull instead of stretching the deck with an extreme field of view.
const zoomTo=v=>{zoomGoal=clamp(v,coast?.fit??.18,3.2);};
const brake=deckZoom();
function adjustZoom(delta){
    if(!delta)return;
    const free=state==='free'&&!photo.view&&!boat.auto;
    zoomTo(free?brake.move(zoomGoal,delta,performance.now()):zoomGoal*Math.exp(-delta));
}
const pullback=()=>clamp((DECK_LIMIT-zoom)/(DECK_LIMIT-.18),0,1);
function deck(){
    const h=boat.heading,angle=h+yaw,compact=!wide(),tall=portrait();
    const rocking=still?0:.003*Math.sin(t*1.15);
    const out=pullback(), chase=view==='chase';
    const tilt=tall?.054:compact?-.05:.001;
    const deckEye=M.pt(W.me.m,compact?[0,4.52,1.18]:[-.38,4.73,7.25]).slice(0,3);
    const fov=(tall?1.22:1.1)/Math.max(zoom,DECK_LIMIT);
    if(photo.view==='sea'){
        return {eye:[boat.x,5.5+out*145,boat.z],dir:dirOf(angle,pitch+.065-out*.4),fov};
    }
    if(!chase&&!out)return {eye:deckEye,dir:dirOf(angle,pitch+tilt+rocking),fov};
    const u=chase?1:clamp(out*3.6,0,1),arm=u*u*(3-2*u);
    const boom=compact?arm:arm*(.54+.46*arm);
    const d=(tall?75:89)+out*out*192, height=(tall?25:33)+out*out*169;
    const aft=[boat.x-5*Math.cos(angle)-d*Math.sin(angle),height,
               boat.z-5*Math.sin(angle)+d*Math.cos(angle)];
    const eye=V.mix(deckEye,aft,boom);
    eye[1]+=12*boom*(1-boom);
    const down=lerp(tall?-.026:-.06,tall?-.25:-.262,out*out);
    return {eye,dir:dirOf(angle+.035*boom,lerp(tilt,down,boom)+pitch+rocking),
        fov:lerp(fov,(tall?1.14:1.01)/Math.max(1,zoom)+out*.11,boom)};
}
const harborZoom=$('.harbor-wide'),harborList=$('.harbor-open');
const stageTitle=$('.harbor-title'),stagePicker=$('#harbor-stages');
const guide=$('.harbor-guide');
let coast=null,comparison=null,preview=null;
function closeGuide(event,selecting=false){
    guide.close();
    if(event?.type==='popstate'){
        if(state==='focus'||boat.auto)remember();
    }else if(!selecting&&state==='free'&&!boat.auto)unwind();
    last=performance.now();
    if(!document.hidden&&!writing){cancelAnimationFrame(raf);raf=requestAnimationFrame(loop);}
}
function bindGuide(){
    const {tier,name}=W.harbor;
    const info=el('button','harbor-info');
    info.type='button';
    info.setAttribute('aria-label','현재 항구 '+tier+'단계 · '+name+' · 단계 기준 보기');
    info.setAttribute('aria-haspopup','dialog');
    info.setAttribute('aria-controls',guide.id);
    info.innerHTML='<span><b>항구 </b>'+tier+'단계</span><svg viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="10"/><path d="M12 11v6m0-10v.4"/></svg>';
    $('.sea__bar').append(info);
    guide.querySelector('h2').textContent=tier+'단계 · '+name;
    function showFigures(settings){
        const {monthly,usage,date}=highlights(settings);
        guide.querySelector('.harbor-monthly').textContent=monthly;
        guide.querySelector('.harbor-usage').textContent=usage;
        guide.querySelector('time').textContent=date;
    }
    const {activeTier,uses,asOf}=root.dataset;
    if(activeTier!==undefined&&uses!==undefined)showFigures({activeTier:+activeTier,uses:+uses,asOf});
    else ornament.then(showFigures);
    stages.forEach((stage,i)=>{
        const row=el('li'),button=el('button');
        button.type='button';
        const label=el('div','harbor-reward');
        label.append(el('b','',stage.name));
        button.append(el('span','',i+'단계'),label);
        if(tier===i){
            button.setAttribute('aria-current','true');
            label.append(el('small','','현재'));
        }
        label.append(el('span','',stage.detail));
        button.append(el('span','harbor-limit',threshold(i)));
        button.onclick=()=>{
            closeGuide(null,true);
            if(focus!=='harbor')touch('harbor');
            if(!comparison)stageTitle.click();
            compareTier(i);
            stagePicker.children[i].focus({preventScroll:true});
        };
        row.append(button);
        guide.querySelector('ol').append(row);
    });
    info.onclick=()=>{
        hot=0;hideTip();helm.reset();silence();remember();
        cancelAnimationFrame(raf);
        guide.showModal();
        guide.scrollTop=0;
    };
    guide.querySelector('header button').onclick=release;
    guide.oncancel=e=>{e.preventDefault();release();};
    guide.onclick=e=>{
        if(e.target!==guide)return;
        const r=guide.getBoundingClientRect();
        if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)release();
    };
}
function labelHarbor(){
    const {tier,name}=preview?.harbor??W.harbor;
    stageTitle.querySelector('span').textContent=(preview?'미리보기  ·  ':'')+tier+'단계  ·  '+name;
    stageTitle.querySelector('small').textContent=comparison?'비교 끝내기':'단계 비교';
    stageTitle.setAttribute('aria-expanded',String(!!comparison));
    stagePicker.hidden=!comparison;
    root.classList.toggle('is-comparing',!!comparison);
    for(const b of stagePicker.querySelectorAll('[data-stage]')){
        b.setAttribute('aria-pressed',String(+b.dataset.stage===tier));
    }
}
function compareTier(tier){
    if(preview?.harbor.tier===tier)return;
    if(preview)for(const p of preview.pieces)R.freeMesh(p.g);
    preview=comparison&&tier!==W.harbor.tier?W.createPort(tier):null;
    labelHarbor();
}
function endComparison(){
    if(!comparison)return;
    ({coast,zoom,zoomGoal}=comparison);
    comparison=null;
    compareTier(W.harbor.tier);
    stageTitle.focus({preventScroll:true});
}
function bindComparison(){
    stages.forEach(({name},tier)=>{
        const button=el('button','',String(tier));
        button.type='button';button.dataset.stage=tier;
        button.title=tier+'단계 · '+name+(W.harbor.tier===tier?' (현재)':'');
        button.setAttribute('aria-label',button.title);
        if(W.harbor.tier===tier)button.setAttribute('aria-current','true');
        button.onclick=()=>compareTier(tier);
        stagePicker.append(button);
    });
    stageTitle.onclick=()=>{
        if(comparison)return endComparison();
        hot=0;hideTip();
        comparison={coast,zoom,zoomGoal};
        // A shared lens makes the change in physical size visible at a glance.
        coast=null;
        zoom=zoomGoal=harborFrame(stages.at(-1),W.HZ,innerWidth/innerHeight,1).fit;
        harborCamera();
        labelHarbor();
        stagePicker.children[W.harbor.tier].focus({preventScroll:true});
    };
}
function harborCamera(){
    const last=coast;
    coast=harborFrame(comparison?stages.at(-1):W.harbor,W.HZ,innerWidth/innerHeight,zoom,last?.x,last?.y);
    zoomGoal=Math.max(coast.fit,zoomGoal);
    const near=coast.fit<.85?1:2.4;
    coast.wide=zoomGoal>coast.fit*1.06;
    coast.next=coast.wide?coast.fit:near;
    if(last?.wide!==coast.wide)harborZoom.textContent=coast.wide?'전경':'가까이';
    return coast;
}
const landButton=$('.harbor-land');
let walker=null,landing=false;
let shopSlug=qs.get('harbor')==='walk'?qs.get('shop'):null;
function reboard(direct){
    walker.dispose();walker=null;
    root.classList.remove('is-walking');
    if(direct)release();
    else landButton.focus({preventScroll:true});
}
async function land(){
    if(landing||walker||focus!=='harbor')return;
    landing=landButton.disabled=true;
    const label=landButton.innerHTML;
    landButton.textContent='내리는 중…';
    helm.reset();hot=0;hideTip();
    try{
        const {walk}=await import('./walk.js?v=rooms1');
        const active=()=>focus==='harbor'&&!comparison&&!guide.open&&panel.hidden&&!browser.active&&!writing;
        if(!active())return;
        const visit=await walk({root,R,W,apps:LIST,shopSlug,still,sky:nextSky,sound,open:openDirectory,leave:reboard,enabled:active});
        if(!active()){visit.dispose();return;}
        walker=visit;shopSlug=null;
        root.classList.add('is-walking');
        walker.step(0);walker.draw(PALETTES[hourKey]);
    }catch(error){
        if(walker)reboard(false);
        console.error(error);
        hint('산책길을 열지 못했어요. 다시 눌러 주세요.');
    }finally{
        landing=landButton.disabled=false;
        landButton.innerHTML=label;
    }
}
function openHarbor(){
    hot=0;hideTip();
    openPanel(box=>{
        box.append(el('h2','sea__name','서비스 항구'));
        ports(box,LIST);
    },null,'harbor');
}
const at = (eye, look, fov) => ({ eye, dir: V.norm(V.sub(look, eye)), fov, ox: 0 });
const views = {
    app: s => { const g = W.signs[s], k = portrait() ? 1.55 : 1; return at([g.x + 3, g.y + 1.5, g.z - 25 * k], [g.x, g.y - .6, g.z], .84); },
    ship: (o, h, d) => { const p = o.pos, n = V.norm([p[0], 0, p[2]]), k = portrait() ? 1.5 : 1, r = [-n[2], 0, n[0]]; return at([p[0] - n[0] * d * k + r[0] * d * .2, h * .62, p[2] - n[2] * d * k + r[2] * d * .2], [p[0], h, p[2]], .86); },
    mon: k => { const [, , off, up, f, , tall] = MONS[k], o = W.mons[k]; if (!off) return deck(); const p = o.pos, z = portrait() ? tall || 1.35 : 1; const x = tall ? z : 1;
        if(k==='whale'&&whaleRide){
            const m=o.m,eye=M.pt(m,[2,36,53]).slice(0,3);
            const target=V.add(W.mons.giant.pos,[0,198,0]);
            return at(eye,target,portrait()?1.14:.92);
        }
        if(k==='root')return at([p[0]-342,141,p[2]+85],[p[0]-12,6,p[2]],portrait()?1.21:.98);
        return at([p[0] + off[0] * x, Math.max(3, p[1] + off[1]), p[2] + off[2] * z], [p[0] + (MONS[k][5] || 0), p[1] + up, p[2]], f); }
};
/* ---------- panel ---------- */
const link = (href, text, main) => { const a = el('a', 'sea-btn' + (main ? ' sea-btn--main' : ''), text); a.href = href; if (/^https?:/.test(href)) { a.target = '_blank'; a.rel = 'noopener'; } return a; };
function linksOf(a) {
    const out = [], webFirst = /^Web\b/.test(a.platform || '');
    const store = a.appStoreId && ['https://apps.apple.com/kr/app/id' + a.appStoreId, 'App Store'], site = a.website && [a.website, a.websiteLabel || '사이트 열기'];
    if (a.status === 'soon') return [[a.page, '미리 보기']];
    if (webFirst && site) out.push(site);
    if (store) out.push(store);
    if (a.androidUrl) out.push([a.androidUrl, 'Google Play']);
    if (a.platform === 'Web' && a.page && !a.detail) out.unshift([a.page, '사이트 열기']);
    if (!webFirst && site) out.push(site);
    if (a.detail && a.page) out.push([a.page, '자세히 보기']);
    return out;
}
let back=null;
function openPanel(fill,again,kind='app'){
    const box=$('.sea__body');
    panel.dataset.kind=kind;
    box.replaceChildren();
    fill(box);
    panel.setAttribute('aria-label',box.querySelector('h2').textContent);
    const b=$('.sea__again');
    b.hidden=!again;
    b.textContent=again?again[0]:'';
    b.onclick=again?again[1]:null;
    if(panel.hidden)back=document.activeElement;
    panel.hidden=false;
    panel.scrollTop=0;
    panel.classList.add('is-open');
    root.classList.add('is-focus');
    $('.sea__close').focus({preventScroll:true});
}
function closePanel(){
    panel.classList.remove('is-open');
    panel.hidden=true;
    if(panel.dataset.kind==='media')sound.duck(false);
    $('.sea__body').replaceChildren();
    root.classList.remove('is-focus');
    if(back?.isConnected)back.focus({preventScroll:true});
    back=null;
}
function appPanel(a) { openPanel(box => { box.append(el('h2', 'sea__name', a.name), el('p', 'sea__line', a.tagline)); const act = el('div', 'sea__links'); linksOf(a).forEach(([h, x], i) => act.append(link(h, x, !i))); box.append(act); if (a.shots && a.shots.length) { const s = el('div', 'sea__shots'); a.shots.slice(0, 3).forEach((u, i) => { const im = el('img'); im.src = u; im.alt = (a.shotAlts || [])[i] || `${a.name} 화면 ${i + 1}`; im.loading = 'lazy'; s.append(im); }); box.append(s); } }); }
const insta = id => `https://www.instagram.com/${id}/`, num = n => n.toLocaleString('ko-KR');
function channelPanel(c) {
    openPanel(box => {
        const frame = el('div', 'sea__video'), list = el('div', 'sea__reels');
        const show = (code, title, b) => { const f = el('iframe'); f.src = `https://www.instagram.com/reel/${code}/embed/`; f.title = title; f.allow = 'autoplay; encrypted-media; fullscreen; picture-in-picture'; frame.replaceChildren(f); list.querySelectorAll('button').forEach(x => x.setAttribute('aria-pressed', String(x === b))); };
        c.posts.forEach(([code, title], i) => { const b = el('button', 'sea__reel'), im = el('img'); b.type = 'button'; im.src = `assets/images/sea/insta/${code}.webp`; im.alt = ''; b.append(im, el('span', '', title)); b.onclick = () => show(code, title, b); list.append(b); if (!i) show(code, title, b); });
        const act = el('div', 'sea__links'); act.append(link(insta(c.id), '인스타에서 보기', true)); box.append(el('h2', 'sea__name', c.name), el('p', 'sea__line', c.line), frame, list, act);
    }, null, 'media'); sound.duck(true);
}
/** public Instagram numbers only: see scripts/generate-insta.js */
let board = null, boardFailed = false;
function boardPanel(d) {
    openPanel(box => {
        const two = el('dl', 'sea__two'); [['조회·노출', d.views], ['팔로워', d.followers]].forEach(([k, v]) => { const g = el('div'); g.append(el('dt', '', k), el('dd', '', num(v))); two.append(g); }); const max = d.apps[0].followers, list = el('ul', 'sea__bars'), [, mo, da] = d.date.split('-').map(Number);
        d.apps.forEach(a => { const li = el('li'), head = el('div', 'sea__row'), bar = el('i'), ids = el('div', 'sea__ids'); head.append(el('b', '', a.name), el('span', '', num(a.followers))); bar.style.width = Math.max(.8, a.followers / max * 100) + '%'; a.accounts.forEach(x => { const l = el('a', '', '@' + x.handle); l.href = insta(x.handle); l.target = '_blank'; l.rel = 'noopener'; ids.append(l); }); if (a.views) ids.append(el('span', '', `조회 ${num(a.views)}`)); li.append(head, bar, ids); list.append(li); });
        const top = el('ol', 'sea__top'); d.top.forEach(t => { const li = el('li'), l = el('a'); l.href = t.url; l.target = '_blank'; l.rel = 'noopener'; l.append(el('span', '', t.text), el('small', '', `${t.name} · 좋아요 ${num(t.likes)}`)); li.append(l); top.append(li); });
        box.append(el('h2', 'sea__name', '인스타 성과판'), two, el('p', 'sea__line', `게시물 ${num(d.posts)}개 · 좋아요 ${num(d.likes)}개`), list, el('h3', 'sea__sub', '반응이 좋았던 글'), top, el('p', 'sea__note', `인스타에 공개된 숫자예요. 팔로워는 ${mo}월 ${da}일 기준이고, 조회와 좋아요는 그 전에 읽은 값일 수 있어요. 사진 글은 대부분 인스타가 조회수를 공개하지 않아서 합계에 없어요.`));
    }, null, 'board');
}
const card = $('.sea__card'), reaction = $('.sea__reaction'), pledge = $('.sea__pledge');
function showCard(name, line, act) {
    card.querySelector('h2').textContent = name;
    reaction.textContent = line;
    pledge.hidden = focus !== 'giant';
    if (!pledge.hidden) root.classList.add('is-life');
    const b = card.querySelector('button');
    b.hidden = !act;
    if (act) { b.textContent = act[0]; b.onclick = act[1]; }
    card.hidden = false;
    card.classList.remove('is-on');
    void card.offsetWidth;
    card.classList.add('is-on');
}
const hideCard = () => { card.hidden = true; card.classList.remove('is-on'); };

const NAMES = { harbor: '서비스 항구', frog: '개구리 해적단', yusulga: '유술가들', pc: '컴퓨터', cat: '고양이', wheel: '키', snobs: '작은 섬', root: '소용돌이', guitar: '기타', tv: 'TV', board: '인스타 성과판' };
const name=id=>NAMES[id]||MONS[id]?.[0];
let speakLine=null;
function silence(){
    if(speakLine)window.speechSynthesis?.cancel();
    speakLine=null;
}
function say(i){
    if(!sound.on||!window.speechSynthesis||document.hidden)return;
    const voices=speechSynthesis.getVoices().filter(v=>v.lang.startsWith('ko')&&v.localService);
    if(!voices.length)return;
    const line=new SpeechSynthesisUtterance(SAYS.snobs[i]);
    line.lang='ko-KR';line.voice=voices[i%voices.length];
    line.pitch=[1.04,.79,1.21,.94][i];line.rate=1.08;line.volume=.68;
    speakLine=line;speechSynthesis.speak(line);
}
function center(){brake.reset();yaw=pitch=0;zoom=zoomGoal=1;}
function rememberView(){
    courseView??={yaw,pitch,zoom,zoomGoal};
}
function restoreView(){
    if(courseView)({yaw,pitch,zoom,zoomGoal}=courseView);
    courseView=null;
}
function takePhoto(){
    if(crossingAt!==null||state==='intro'||browser.active||photo.view||(!panel.hidden&&focus!=='map'))return;
    if(focus==='map'){clearScene();mode('free');}
    savedView={yaw,pitch,zoom,zoomGoal,hourKey,palFrom,palT};
    remember();helm.reset();hideTip();silence();
    photo.open(state==='focus'?'hidden':boat.auto||launch?'chase':'bow');
}
function endPhoto(event){
    brake.reset();photo.close();
    ({yaw,pitch,zoom,zoomGoal,hourKey,palFrom,palT}=savedView);
    root.dataset.sky=hourKey;
    savedView=null;helm.reset();
    if(boat.auto||state==='focus'){
        if(event?.type==='popstate')remember();
    }else if(event?.type!=='popstate')unwind();
}
function mode(s){
    state=s;
    root.classList.toggle('is-free',s==='free');
    root.classList.toggle('is-away',s==='focus');
    if(s==='focus'&&panel.hidden&&!(focus==='harbor'&&document.activeElement===document.body))$('.sea__back').focus({preventScroll:true});
}
// At most one history entry per trip. Reopening a sheet while back() is
// pending must not make that delayed popstate dismiss the new sheet.
let unwinding=false,reopened=false;
function remember(){
    if(unwinding){reopened=true;return;}
    if(!history.state?.voyage)history.pushState({voyage:true},'');
}
function unwind(){
    reopened=false;
    if(!unwinding&&history.state?.voyage){
        unwinding=true;
        history.back();
    }
}
function clearScene(){
    endComparison();
    brake.reset();coast=null;
    root.classList.remove('is-learning','is-harbor');
    if(focus==='giant'){
        crossingAt=swell=null;
        sound.shore(false);
        root.classList.remove('is-life','is-passage');
    }
    launch=0;hot=0;hideTip();silence();hideCard();
    continuation.hidden=true;whaleRide=false;jellyLight=-10;
    if(!panel.hidden)closePanel();
    focus=null;ball=null;W.shot.hide=true;
    $('.sea__hint').classList.remove('is-on');
}
function release(event){
    if(guide.open)return closeGuide(event);
    if(browser.active)return dismissDirectory(event);
    if(walker){
        if(!walker.back())reboard(false);
        if(event?.type==='popstate')remember();
        return;
    }
    if(state==='intro')return;
    if(photo.view)return endPhoto(event);
    if(comparison){
        endComparison();
        if(event?.type==='popstate')remember();
        return;
    }
    if(focus==='harbor'&&!panel.hidden){
        closePanel();
        if(event?.type==='popstate')remember();
        harborList.focus({preventScroll:true});
        return;
    }
    const was=focus;
    const resume=!!(boat.auto&&was);
    if(!resume){
        tour=[];
        nav.depart();
        restoreView();
    }
    clearScene();mode('free');
    if(resume){
        if(event?.type==='popstate')remember();
    }else if(event?.type!=='popstate')unwind();
    if(was&&!document.activeElement.closest('.sea__bar,.sea-controls'))$('.sea-map').focus({preventScroll:true});
}
function takeOver(){
    if(root.classList.contains('is-learning'))root.classList.remove('is-learning');
    if(!takeOver.used){
        try { localStorage.setItem('sea.learned','1'); } catch {}
        takeOver.used=true;
    }
    if(boat.auto||launch){
        nav.stopRoute();tour=[];courseView=null;launch=0;
        unwind();
    }
    if(!boat.throttle)boat.throttle=1;
}
function skip(){
    if(boat.auto)arrive(nav.skip());
    else launch=0;
}
function sail(key,rest=[]){
    if(!nav.sail(key)){hint('항로를 찾을 수 없어요');return;}
    rememberView();tour=rest;
    clearScene();remember();mode('free');
    yaw=pitch=0;
    zoom=zoomGoal=Math.min(1,courseView.zoomGoal);
    sound.play('bell');
    if(still)skip();
}
function arrive(id){
    if(places[id]&&!boat.auto){rememberView();center();}
    clearScene();remember();helm.reset();focus=id;focusT=t;
    if(places[id])visit(id);
    if(id==='harbor'){
        sound.play('gull');
        root.classList.add('is-harbor');
        labelHarbor();
        harborCamera();
    }else if(id==='map'){
        openPanel(box=>{
            box.append(el('h2','sea__name','목적지'));
            destinations(box,nav,places,name,touch,sail,release,takePhoto);
        },null,'map');
    }else if(id==='frog'){
        sound.play('horn');
        showCard('개구리 해적단','우리 옆을 나란히 가요. 노래는 저쪽이 더 잘해요.',['인사하기',()=>{
            sound.play('frog');flash.frog=.5;W.frog.hop=t;
        }]);
    }else if(id==='yusulga'||id.startsWith('app:')){
        sound.play('horn');appPanel(APPS[id==='yusulga'?id:id.slice(4)]);
    }else if(CHANNELS[id]){
        sound.play(id==='guitar'?'strum':'boot');channelPanel(CHANNELS[id]);
    }else if(id==='board'){
        sound.play('bell');
        if(board)boardPanel(board);
        else openPanel(box=>box.append(el('h2','sea__name','인스타 성과판'),el('p','sea__line',boardFailed?'성과판을 불러오지 못했어요.':'공개된 숫자를 불러오는 중이에요.')),null,'board');
    }else if(MONS[id]){
        if(id==='giant')sound.shore(true);
        else sound.play(({whale:'whale',jelly:'whale',snobs:'scoff',root:'abyss'})[id]||'roar');
        let action=['대포 쏘기',()=>fire(id)];
        if(id==='giant')action=['정면으로 나아가기',()=>{
            if(crossingAt!==null)return;
            crossingAt=t;
            hideCard();
            root.classList.add('is-passage');
            $('.sea__back').focus({preventScroll:true});
            if(!still)sound.breaker();
        }];
        if(id==='whale')action=['등에 타기',()=>{
            whaleRide=!whaleRide;rideStart=t;
            sound.play('whale');
            card.querySelector('button').textContent=whaleRide?'고래 바라보기':'등에 타기';
        }];
        if(id==='jelly')action=['불 밝혀 보기',()=>{
            jellyLight=t;shoot=.001;sound.play('chime');
        }];
        showCard(MONS[id][0],MONS[id][1],action);
    }
    if(tour.length&&panel.hidden){
        continuation.textContent='다음 · '+name(tour[0])+' ›';
        continuation.hidden=false;
    }
    mode('focus');
}
function touch(id){
    if(!id||state==='intro'||photo.view)return;
    hot=0;hideTip();
    if(id==='pc')return openDirectory('./#list');
    if(id==='cat'){sound.play('meow');W.cat.t=t;helm.suggest();return;}
    if(id==='wheel'){help();return;}
    if(id==='harbor')return focus===id?openHarbor():arrive(id);
    if(places[id]?.reach)return sail(id);
    if(id==='map'||CHANNELS[id]||id==='board'||(id.startsWith('app:')&&APPS[id.slice(4)])){
        arrive(id);
    }
}
function help(){hint('키를 좌우로 끌어 배를 돌려요');}
function fire(key) {
    if (ball) return; const o = W.mons[key], to = o ? V.add(o.pos, [0, (MONS[key][3] || 6) * .8, 0]) : V.add(cam.eye, V.mul(cam.dir, 90)); sound.play('cannon'); const a = V.add(cam.eye, V.add(V.mul(cam.dir, 6), [2.5, -4, 0])); ball = { a, to, key, t, d: clamp(V.len(V.sub(to, a)) / 190, .5, 1.5) };
}
function hint(s) { const h = $('.sea__hint'); h.textContent = s; h.classList.add('is-on'); clearTimeout(hint.t); hint.t = setTimeout(() => h.classList.remove('is-on'), 4200); }
function hideTip() { tip.hidden = true; }
/* ---------- voices ---------- */
const says = [];
function buildSays() {
    const box = el('div', 'sea__says'); root.insertBefore(box, card);
    SAYS.snobs.forEach((x, i) => says.push({ k: 'snobs', i, at: () => { const p = W.cast.people[i], m = W.mons.snobs.m; return M.pt(m, p.mouth).slice(0, 3); } })); SAYS.root.forEach((x, i) => says.push({ k: 'root', i, at: () => M.pt(W.mons.root.m, W.cast.mouth.root).slice(0, 3) }));
    says.forEach(q => { q.b = el('p', 'sea__say sea__say--' + q.k, SAYS[q.k][q.i]); q.b.style.visibility = 'hidden'; box.append(q.b); });
}
/** Alternate the speakers so their balloons remain distinct when zoomed out. */
function speak() {
    const w = innerWidth, h = innerHeight; for (const q of says) {
        const n = SAYS[q.k].length, here = focus === q.k, s = here ? t - focusT - .1 : t; let on = false;
        if (here) on = s > 0 && (q.k === 'root' && s > 2 ? q.i === (s % 7 < 2.4 ? 0 : 1) : Math.floor(s / 2.4) % n === q.i);
        if (on) { const p = q.at(), v = M.pt(R.VP, p); let x = (v[0] * .5 + .5) * w, y = (.5 - v[1] * .5) * h; on = v[3] > 0 && x > 30 && x < w - 30 && y > 60 && y < h;
            if (on) { const bw = q.bw || (q.bw = q.b.offsetWidth), lift = q.k==='snobs'?24:14, X = clamp(x - bw / 2, 10, w - bw - 10); q.b.style.setProperty('--tail', clamp(x - X, 18, bw - 18) + 'px'); q.b.style.setProperty('--long', lift + 'px'); q.b.style.transform = `translate(${X}px,${Math.max(70, y - q.b.offsetHeight - lift)}px)`; } }
        if (on !== q.on) { if (on && q.k === "snobs") say(q.i); q.on = on; q.b.style.visibility = on ? '' : 'hidden'; q.b.classList.toggle('is-on', on); }
    }
}

/* ---------- hands ---------- */
const keyAt = (x, y, radius=0) => { const n = R.pick(x, y, radius, W.picks.indexOf("me")+1); return n ? W.picks[n - 1] : null; };
const moonAt = (x, y) => { const r = canvas.getBoundingClientRect(), nx = (x - r.left) / r.width * 2 - 1, ny = 1 - (y - r.top) / r.height * 2, i = M.inv(R.VP), p = M.pt(i, [nx, ny, 1]), d = V.norm(V.sub(p, cam.eye)); return Math.acos(clamp(V.dot(d, pal.L), -1, 1)) < pal.moonR * 1.1; };
const HOURS = ['dusk', 'night', 'day'];
function nextSky() { palFrom = pal; hourKey = HOURS[(HOURS.indexOf(hourKey) + 1) % 3]; palT = still || photo.view ? 1 : 0; sound.play('chime'); root.dataset.sky = hourKey; }
// One history entry per overlay. A list opened from a panel or an
// auto-route can be dismissed without also closing the underlying trip.
function openDirectory(url,source){
    if(browser.active)return;
    remember();helm.reset();hideTip();silence();
    browser.open(url,source);
    sound.pause(true);
    cancelAnimationFrame(raf);
}
function dismissDirectory(event){
    if(!browser.active)return;
    browser.close();sound.pause(document.hidden);
    if(state==='focus'||boat.auto){
        if(event?.type==='popstate')remember();
    }else if(event?.type!=='popstate')unwind();
    if(!document.hidden){last=performance.now();raf=requestAnimationFrame(loop);}
}
let writing = false;
function bind(){
    document.addEventListener('team-letter', event=>{
        writing=event.detail===true;
        cancelAnimationFrame(raf);
        helm.reset();hot=0;hideTip();
        sound.pause(writing||document.hidden||browser.active);
        if(!writing&&!document.hidden&&!browser.active){
            last=performance.now();raf=requestAnimationFrame(loop);
        }
    });
    document.addEventListener('sea-letter-lit',()=>{
        if(root.querySelector('.sea-directory.is-cabin[open]'))dismissDirectory();
        W.memories.light(yaw);
    });
    root.addEventListener('click',e=>{
        const a=e.target.closest('a[href]');
        if(!a||e.defaultPrevented||a.target==='_blank'||a.hasAttribute('download')||
           e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.origin!==location.origin)return;
        e.preventDefault();
        openDirectory(a.hash==='#list'?'./#list':a.href,a);
    });
    const fingers=new Map(),pulse=$('.sea-pulse');
    const span=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
    canvas.onpointerdown=e=>{
        if(state==='intro')return;
        const x=e.clientX,y=e.clientY;
        canvas.setPointerCapture(e.pointerId);
        fingers.set(e.pointerId,{x,y});
        if(fingers.size===1){
            drag={moved:0};
            pulse.hidden=false;pulse.style.left=x+'px';pulse.style.top=y+'px';
            pulse.animate([{opacity:1,scale:'.6'},{opacity:0,scale:'1.4'}],{duration:still?0:320});
        }else{
            drag.multi=true;
            drag.span=Math.max(span(),1);
        }
        hideTip();root.classList.add('is-drag');
    };
    canvas.onpointermove=e=>{
        const p=fingers.get(e.pointerId);
        if(!drag||!p){
            hot=e.pointerType==='mouse'&&(state==='free'||(focus==='harbor'&&!comparison&&panel.hidden))?[e.clientX,e.clientY]:0;
            if(hot){hoverAfter=performance.now()+85;if(!tip.hidden)hideTip();}
            return;
        }
        const dx=e.clientX-p.x,dy=e.clientY-p.y;
        p.x=e.clientX;p.y=e.clientY;
        if(!panel.hidden)return;
        if(fingers.size>=2){
            const width=Math.max(1,span());
            adjustZoom(Math.log(drag.span/width));
            drag.span=width;
            return;
        }
        drag.moved+=Math.hypot(dx,dy);
        if(drag.moved<6||drag.multi)return;
        if(focus==='harbor'&&!photo.view){
            coast.x+=dx*coast.frame/innerHeight;
            coast.y+=dy*coast.frame/innerHeight;
            return;
        }
        if(state!=='free'&&!photo.view)return;
        const k=cam.fov/innerHeight*1.15;
        yaw=near(yaw-dx*k);
        pitch=clamp(pitch+dy*k,-.75,.95);
    };
    canvas.onlostpointercapture=e=>{
        if(fingers.delete(e.pointerId)&&!fingers.size){
            drag=null;root.classList.remove('is-drag');
        }
    };
    canvas.onpointerup=canvas.onpointercancel=e=>{
        fingers.delete(e.pointerId);
        if(fingers.size||!drag)return;
        const d=drag;drag=null;root.classList.remove('is-drag');
        if(e.type==='pointercancel'||d.multi||d.moved>=6)return;
        if(photo.view)return;
        if(focus==='harbor'&&panel.hidden){
            if(comparison)return;
            const id=W.picks[R.pick(e.clientX,e.clientY,e.pointerType==='mouse'?3:9,W.picks.indexOf('harbor')+1)-1];
            if(id?.startsWith('app:'))return openDirectory(APPS[id.slice(4)].page,harborList);
            if(keyAt(e.clientX,e.clientY)==='harbor')openHarbor();
            return;
        }
        if(state==='focus')return panel.hidden?undefined:release();
        if(boat.auto||launch)return skip();
        const id=keyAt(e.clientX,e.clientY,e.pointerType==='mouse'?5:22);
        if(id)touch(id);
        else if(moonAt(e.clientX,e.clientY))nextSky();
    };
    canvas.onpointerleave=()=>{hot=0;hideTip();canvas.style.cursor='grab';};
    root.addEventListener('wheel',e=>{
        if(walker||guide.open||browser.active||!panel.hidden||state==='intro')return;
        e.preventDefault();
        hideTip();hot=0;
        const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
        adjustZoom(pixels*(e.ctrlKey?.009:.0015));
    },{passive:false});
    let swipe;
    panel.addEventListener('touchstart',e=>{
        swipe=panel.scrollTop<=0&&e.touches.length===1?e.touches[0]:null;
    },{passive:true});
    panel.addEventListener('touchend',e=>{
        if(!swipe)return;
        const end=e.changedTouches[0],dy=end.clientY-swipe.clientY;
        if(dy>56&&dy>Math.abs(end.clientX-swipe.clientX)*1.4)release();
        swipe=null;
    },{passive:true});
    panel.addEventListener('keydown',e=>{
        if(e.key!=='Tab')return;
        const focusable=[...panel.querySelectorAll('button,a,input,iframe')].filter(b=>!b.disabled&&b.getClientRects().length);
        const first=focusable[0],last=focusable.at(-1);
        if(e.shiftKey&&e.target===first){e.preventDefault();last.focus();}
        else if(!e.shiftKey&&e.target===last){e.preventDefault();first.focus();}
    });
    bindComparison();bindGuide();
    landButton.onclick=land;
    harborList.onclick=openHarbor;
    harborZoom.onclick=()=>{
        if(!coast)return;
        coast.x=coast.y=0;
        zoomTo(coast.next);
    };
    $('.sea__enter').onclick=enter;
    $('.sea__back').onclick=$('.sea__close').onclick=release;
    addEventListener('popstate',e=>{
        if(location.hash)return;
        if(unwinding){
            unwinding=false;
            if(reopened){reopened=false;remember();}
        }else if(!e.state?.voyage)release(e);
    });
    const unlock=()=>{sound.unlock();sound.sea();};
    addEventListener('pointerdown',unlock,{once:true});
    addEventListener('keydown',unlock,{once:true});
    document.addEventListener('visibilitychange',()=>{
        if(writing)return;
        sound.pause(document.hidden||browser.active);
        if(browser.active)return;
        if(document.hidden){
            cancelAnimationFrame(raf);helm.reset();silence();
            if(!panel.hidden&&panel.dataset.kind==='media'){
                const frame=$('.sea__video');
                const play=el('button','sea-btn','영상 다시 열기');
                play.onclick=()=>$('.sea__reel[aria-pressed=true]').click();
                frame.replaceChildren(play);
            }
        }else{
            last=performance.now();raf=requestAnimationFrame(loop);
        }
    });
}
function enter(){
    root.classList.add('is-in');
    launch=still||qs.has('skip')?0:2.65;
    if(launch){
        let first=true;
        try { first=!localStorage.getItem('sea.learned'); } catch {}
        if(first){
            root.classList.add('is-learning');
            setTimeout(()=>root.classList.remove('is-learning'),7500);
        }
    }
    mode('free');
}
function hover(){
    const inPort=focus==='harbor'&&panel.hidden&&!comparison;
    if(!hot||drag||(!inPort&&(state!=='free'||launch||boat.auto))||photo.view){
        canvas.style.cursor=drag?'grabbing':'grab';
        return;
    }
    const k=keyAt(...hot);
    const title=NAMES[k]||MONS[k]?.[0]||(k?.startsWith('app:')&&APPS[k.slice(4)].name)||
        (!k&&!inPort&&moonAt(...hot)?(hourKey==='day'?'해':'달'):null);
    canvas.style.cursor=title?'pointer':'grab';
    if(!title||(inPort&&k==='harbor'))return hideTip();
    tip.textContent=title;
    tip.hidden=false;
    const x=Math.min(hot[0]+16,innerWidth-tip.offsetWidth-10);
    tip.style.transform='translate('+x+'px,'+(hot[1]+18)+'px)';
}
const set = (o, m) => { o.m = m; };
function step(dt){
    if(walker)return walker.step(dt);
    const cameraTime=dt;
    if(crossingAt!==null){
        swell=crossing(t-crossingAt,still);
        if(swell.done)release();
    }
    if(still||Math.abs(zoomGoal-zoom)<.001)zoom=zoomGoal;
    else if(focus==='harbor')zoom=lerp(zoom,Math.max(coast.fit,zoomGoal),1-Math.exp(-dt*10));
    else if(Math.min(zoom,zoomGoal)<DECK_LIMIT){
        const change=(zoomGoal-zoom)*(1-Math.exp(-dt*10));
        // Keep some travel time for the move past the mast even when
        // a second large wheel event has already requested the horizon.
        const rate=zoom>.68&&zoom<.92 ? .59 : 1.35;
        zoom+=clamp(change,-rate*dt,rate*dt);
    }else zoom=lerp(zoom,zoomGoal,1-Math.exp(-dt*17));
    if(photo.view)dt=0;
    const target=PALETTES[hourKey];
    palT=Math.min(1,palT+dt/1.8);
    const base=palT<1?mixPal(palFrom,target,ease(palT)):target;
    if(state==='free'||photo.view){
        const k=helm.keys;
        const x=Number(k.has('arrowright'))-Number(k.has('arrowleft'));
        const y=Number(k.has('arrowup'))-Number(k.has('arrowdown'));
        yaw=near(yaw+x*cameraTime*1.1);
        pitch=clamp(pitch+y*cameraTime*.8,-.75,.95);
        const id=dt?nav.tick(dt,helm.steer):null;
        if(id)arrive(id);
        launch=Math.max(0,launch-dt);
    }
    view=swell?'chase':state==='intro'?'ship':boat.auto||launch?'chase':(places[focus]||focus?.startsWith('app:'))?'hidden':'bow';
    if(photo.view)view=photo.view==='sea'?'hidden':photo.view;
    if(view==='bow'&&pullback()>.07)view='wide';
    showDeck(view==='wide'||(view==='bow'&&wide())||focus==='root'?'ship':view);
    pal={...base,L:dirOf(bearing(boat,places.giant),lerp(.223,.41,clamp(1-base.night,0,1))),fog:.00122};
    if(focus==='harbor'){
        pal.fog=.00056*Math.min(1,940/Math.max(1,W.HZ-(coast?.eye[2]??0)));
        pal.moonR*=.62;
        // The player can arrive on any bearing. Light the seafront consistently.
        pal.L=V.norm([.78,.46,-.49]);
        pal.sun=V.mix(base.sun,[.78,.66,.81],Math.min(1,base.night)*.7);
    }
    wheelA=lerp(wheelA,boat.turn*1.5,1-Math.exp(-dt*7));
    const amt=still?0:1;
    const hull=float(boat.x,boat.z,-boat.heading,27,3.4,amt*(view==='bow'?.32:1));
    W.me.m=M.mul(hull,M.mul(M.t(0,.15,0),M.rz(-boat.turn*.03*amt)));
    if(swell){
        W.me.m=M.mul(M.t(0,swell.lift,0),M.mul(W.me.m,M.rx(swell.trim)));
        nav.flow[0]+=Math.sin(boat.heading)*dt*19*swell.trail;
        nav.flow[1]-=Math.cos(boat.heading)*dt*19*swell.trail;
    }
    W.mainSail.base=swell?M.mul(W.yard,M.s(1,swell.cloth,1)):W.yard;
    const hop = W.frog.hop ? Math.max(0, Math.sin(Math.min(1, (t - W.frog.hop) / .9) * PI)) * 3 : 0; W.frog.m = M.mul(M.t(0, hop, 0), float(...[W.frog.pos[0], W.frog.pos[2]], W.frog.yaw, 44, 5, amt)); W.yusul.m = float(W.yusul.pos[0], W.yusul.pos[2], W.yusul.yaw, 52, 6, amt);
    (preview??W.port).boats.forEach(b => { const [x, z, a] = b.boat; b.m = float(x, W.HZ + z, a, 11, 1.6, amt * .6); });
    for (const o of Object.values(W.mons)) { const bob = Math.sin(t * .5 + o.pos[0]) * (o.key === 'whale' ? 6 : o.key === 'giant' ? 2 : o.key === 'jelly' ? 2 : 1.1) * (still ? 0 : 1); let [x, y, z] = o.pos, a = o.yaw;
        if(o.key==='whale'&&whaleRide){
            const phase=still?0:(t-rideStart)*.27;
            const heading=bearing(places.whale,places.giant);
            const glide=100*(1-Math.cos(phase*.55));
            a=-heading+.09*Math.sin(phase);
            x+=glide*Math.sin(heading);z-=glide*Math.cos(heading);
            y+=12*Math.sin(phase);
            pal.L=dirOf(heading,.11+glide*.00065);
        }
        if (o.key === 'whale' && !still) { x += Math.sin(t * .04) * 8; a += Math.cos(t * .04) * .12; } o.m = M.mul(M.t(x, y + bob, z), M.ry(a)); if (o.s) o.m = M.mul(o.m, M.s(o.s, o.s, o.s)); }
    if (W.mons.whale) W.whaleNow = W.mons.whale.m;
    W.jl.forEach(o => { o.hide = focus === 'giant';
        const lit=t-jellyLight-(still?0:o.j[1]*.017);
        o.glow=lit>0&&lit<2?Math.sin(lit*PI/2)*1.6:0;
        const [x, y, z, s] = o.j, k = Math.sin(t * 1.3 + o.ph); o.base = M.mul(M.t(x, y + Math.sin(t * .4 + o.ph) * 4 + k * 1.2, z), M.s(s * (1 + k * .05), s * (1 - k * .07), s * (1 + k * .05))); });
    W.tail.base = M.mul(M.t(0, 9, 74), M.rx(Math.sin(t * .9) * .26 * (still ? 0 : 1)));
    W.cast.step(t, still, flash);
    for (const p of W.parts) if (p.on) p.m = M.mul(p.on.m, p.base); else if (!p.boat && !p.fin) p.m = p.base;
    for(const [i,lights] of W.lanterns.entries()){
        const phase=still?0:t*(i?.15:.11);
        const lift=(hourKey==='day'?400:-250)*(1-Math.min(1,base.night));
        lights.hide=base.night<.02;
        lights.m=M.t(boat.x+8*Math.sin(phase),6*Math.sin(phase*.8)+lift,boat.z);
    }
    fauna(t,dt,boat,view,still,boat.auto?.points[0]);
    W.memories.step(t,dt,boat,view,pal.night,still,float,waveAt,state==='free'||photo.view==='bow');
    set(W.wheel, M.mul(W.me.m, M.mul(M.mul(M.t(0, 3.06, 5), M.s(.84, .84, .84)), M.mul(M.rx(-.2), M.rz(-wheelA)))));
    const ct = W.cat.t ? t - W.cat.t : 9, nod = ct < 1 ? Math.sin(ct * PI) : 0; set(W.cat.head, M.mul(W.me.m, M.mul(W.cat.m, M.mul(M.t(0, .4 + nod * .02, .02), M.mul(M.ry(Math.sin(t * .3) * .3 * (1 - nod)), M.rx(-nod * .45))))));
    (preview??W.port).harbor.step(t,still);
    W.fins.forEach(f => { const [x, z, i] = f.fin, a = t * (.12 + i * .02) + i * 2, r = 9 + i * 2.4, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; const dip=clamp((35-Math.hypot(X-boat.x,Z-boat.z))/13,0,1); f.m = M.mul(M.t(X, waveAt(X, Z) - .4-6*dip, Z), M.ry(-a - PI / 2)); });
    for (const p of W.parts) if (p.key && flash[p.key]) p.flash = flash[p.key]; else p.flash = 0; for (const k in flash) { flash[k] -= dt * 1.6; if (flash[k] <= 0) delete flash[k]; }
    // a cannonball
    if (ball) { const k = (t - ball.t) / ball.d; if (k >= 1) { sound.play('hit'); flash[ball.key] = 1; const s = HITS[hits++ % HITS.length]; if (!card.hidden && !SAYS[ball.key]) reaction.textContent = s; ball = null; W.shot.hide = true; } else { const p = V.mix(ball.a, ball.to, k); p[1] += Math.sin(k * PI) * V.len(V.sub(ball.to, ball.a)) * .12; W.shot.hide = false; W.shot.m = M.mul(M.t(...p), M.s(.7 + k * 1.4, .7 + k * 1.4, .7 + k * 1.4)); } }
    // shooting stars
    nextShoot -= dt; if (nextShoot < 0) { nextShoot = 9 + Math.random() * 12; shoot = .001; } if (shoot) { shoot += dt * 1.1; if (shoot > 1) shoot = 0; }
    const c=swell?sternView(boat,swell,portrait()):state==='intro'?introView():focus==='harbor'?harborCamera():
        focus==='frog'?views.ship(W.frog,16,52):focus==='yusulga'?views.ship(W.yusul,17,66):
        focus?.startsWith('app:')?views.app(focus.slice(4)):MONS[focus]?views.mon(focus):deck();
    if(!swell&&state==='focus'&&panel.hidden&&focus!=='harbor'&&places[focus]){
        // Pull back along the same sightline. The subject stays centred
        // even with a very narrow portrait viewport.
        const out=pullback();
        if(out){
            const subject=places[focus],range=Math.hypot(c.eye[0]-subject.x,c.eye[2]-subject.z);
            c.eye=V.sub(c.eye,V.mul(c.dir,Math.min(360,range*1.55)*out));
        }
        c.fov/=Math.max(.94,zoom);
    }
    if(photo.view==='hidden'){
        const angle=Math.atan2(c.dir[0],-c.dir[2])+yaw;
        c.dir=dirOf(angle,clamp(Math.asin(c.dir[1])+pitch,-1.4,1.4));
    }
    cam.eye=c.eye;cam.dir=c.dir;cam.fov=c.fov;cam.ox=cam.oy=0;
    omen.step(dt,boat,cam,pal,hourKey,still,state==='free'&&!boat.auto);
    omen.breaker=swell?.breaker||0;
    omen.range=swell?.range||0;
    const r=W.me.m;
    cam.up=view==='bow'&&!still?V.norm([r[4]*.18,1,r[6]*.18]):[0,1,0];
}
const introView = () => { const k = Math.min(1, t / 9), p = portrait(); const e = p ? [-4 + k * 2, 5.4, 44 - k * 5] : [-10.5 + k * 2.4, 5.2, 35 - k * 4]; return { eye: e, dir: dirOf(p ? .02 : -.04 + k * .02, p ? .1 : .14), fov: p ? 1.02 : .92, ox: 0 }; };
function draw(){
    if(walker)return walker.draw(PALETTES[hourKey]);
    const h=boat.heading,s=[boat.x,boat.z,Math.cos(h),-Math.sin(h)],z=[3.7,29,8,swell?swell.trail:view==='hidden'?0:clamp(boat.speed/3.8,0,1)];
    for(const o of [W.frog,W.yusul]){
        s.push(o.pos[0],o.pos[2],Math.cos(o.yaw),Math.sin(o.yaw));z.push(...o.size,1);
    }
    const n=pal.night>.5?1:.4;
    const local=p=>M.pt(W.me.m,p).slice(0,3);
    const lights=[-1,1].map(side=>({p:local([side*2,3.8,-5.4]),r:4,c:[.85*n,.36*n,.14*n]}));
    if(view!=='bow'){
        for(const side of [-1,1])lights.push({p:local([side*2.5,4.8,14.45]),r:6,c:[.94*n,.43*n,.14*n]});
    }
    lights.push({p:[0,8,W.HZ-6],r:120,c:[.6,.32,.14]});
    const harbor=focus==='harbor';
    if(harbor){
        // The panorama is independent of the boat and passing encounters.
        for(let i=0;i<s.length;i+=4){s[i]=s[i+1]=6000;s[i+2]=1;s[i+3]=0;}
        lights.splice(0,lights.length-1);
    }
    R.draw({port:harbor?(preview??W.port):null,omen,giant:harbor?[6000,0,6000]:W.mons.giant.pos,still,t,cam,pal,go:nav.flow,
        vortex:harbor?[6000,6000,1,0]:W.cast.vortex,ships:s,shipSizes:z,
        lights,warm:[(preview??W.port).harbor.span*.49,W.HZ-30,62,n*.9],shoot:pal.night>.5?shoot:0,fade:0,fadeC:[1,1,1],dots:1,
        spray:swell?swell.trail>.15:view!=='hidden'&&boat.speed>1});
    helm.update(R,view,name,W);speak();
}
let slow=16.7,n=0,raf=0,resizeAfter=0;
function loop(ms){
    if(writing||guide.open||document.hidden||browser.active)return;
    const raw=ms-last,dt=clamp(raw/1000,0,.066);
    // Read the completed pick buffer just once when the pointer settles.
    // Taps and clicks always use keyAt immediately.
    if(hot&&ms>=hoverAfter){hover();hot=0;}
    last=ms;if(!walker&&!photo.view)t+=dt;step(dt);draw();
    if(++n>25&&raw>0&&raw<300){
        slow=lerp(slow,raw,.05);
        // Resizing every intermediate texture is expensive. Use a long
        // recovery window and leave resolution alone during gestures.
        if(n%60===0&&ms>=resizeAfter&&!drag&&!launch&&zoomGoal===zoom&&!photo.view&&
            !(qs.has('debug')&&qs.has('scale'))){
            const ceiling=R.small?1.1:1;
            if(slow>22){
                R.scale=Math.max(.58,R.scale*.87);
                resizeAfter=ms+1100;
            }else if(slow<18&&R.scale<ceiling){
                R.scale=Math.min(ceiling,R.scale+.16);
                resizeAfter=ms+1800;
            }
        }
    }
    raf=requestAnimationFrame(loop);
}
export async function start(){
    const small=Math.min(screen.width,screen.height)<700;
    const fonts=Promise.all(['700 40px "Gmarket Sans"','600 20px Pretendard'].map(x=>document.fonts.load(x,'팀혁')));
    R=new Renderer(canvas,{small});
    // Pages embeds the stage from this release's keepsakes file. A local
    // checkout can still load that file directly without a build step.
    const stage=root.dataset.harborTier;
    const rank=/^\d+$/.test(stage)&&stages[Number(stage)]?Number(stage):harborTier();
    const [tier]=await Promise.all([rank,Promise.race([fonts,new Promise(r=>setTimeout(r,600))])]);
    W=buildWorld(R,LIST,tier);W.shot.hide=true;
    // Keep the full ship separate from the close-up bow added by fitDeck.
    W.vessel=W.parts.filter(p=>p.on===W.me);
    W.mainSail=W.vessel.find(p=>p.cloth===2);
    W.yard=W.mainSail.base;
    const initialScale=qs.has('skip')||still ? .94 : .84;
    R.scale=qs.has('debug')&&+qs.get('scale')?clamp(+qs.get('scale'),.58,1.15):(small?initialScale:1);
    if(PALETTES[qs.get('sky')])hourKey=qs.get('sky');
    places=chart(W,wide());nav=voyage(places,still);boat=nav.boat;showDeck=fitDeck(W,R);
    fauna=wildlife(W,R,waveAt);
    omen=encounters(W,R,qs.has('debug')?qs.get('omen'):null);
    try { sound.set(localStorage.getItem('sea.sound')!=='off'); } catch {}
    browser=directory(root,dismissDirectory);
    photo=cameraTools(root,canvas,{
        close:release,sky:nextSky,reset:center,
        zoom:k=>zoomTo(zoomGoal*k),
        paint:()=>{step(0);draw();}
    });
    helm=controls(root,boat,{
        photo:takePhoto,camera:()=>photo.view,canShoot:()=>!walker&&panel.hidden&&!guide.open,
        name,touch,skip,release,takeOver,center,help,sky:nextSky,
        enabled:()=>state==='free'&&!browser.active&&!guide.open,
        audible:()=>sound.on,
        sound:()=>{
            sound.unlock();sound.set(!sound.on);
            if(!sound.on)silence();
            try { localStorage.setItem('sea.sound',sound.on?'on':'off'); } catch {}
            return sound.on;
        }
    });
    buildSays();bind();W.pictures();
    writing=!!document.querySelector('#cheer-letter[open]');
    if(writing)sound.pause(true);
    fetch('assets/data/insta.json?v=20261229').then(r=>r.json()).then(d=>{
        board=d;W.drawBoard(d);if(focus==='board')boardPanel(d);
    }).catch(()=>{boardFailed=true;if(focus==='board')$('.sea__line').textContent='성과판을 불러오지 못했어요.';});
    if(!qs.has('intro')||qs.has('skip')||qs.has('harbor')||still)enter();
    if(qs.has('harbor'))touch('harbor');
    step(0);draw();
    root.classList.add('is-ready');
    last=performance.now();raf=requestAnimationFrame(loop);
    if(qs.get('harbor')==='walk'&&!writing)land();
    if(qs.get('harbor')==='guide'&&!writing)$('.harbor-info').click();
    canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();location.hash='list';});
    if(qs.has('debug'))window.__sea={
        R,W,cam,touch,release,enter,nextSky,boat,places,sail,skip,omen,
        get walk(){return walker?.player;},get state(){return state;},get focus(){return focus;},get view(){return view;},
        look(y,p){yaw=y;pitch=p;},fps:()=>1000/slow,set zoom(v){zoomTo(v);zoom=zoomGoal;},
        advance(dt){cancelAnimationFrame(raf);if(!dt)step(0);while(dt>0){const d=Math.min(dt,1/60);t+=d;step(d);dt-=d;}draw();}
    };
}
