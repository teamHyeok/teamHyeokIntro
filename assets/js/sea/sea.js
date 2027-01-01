/**
 * sea.js — runs the voyage: the camera, the helm, what happens when something is touched.
 * Product texts and links come from assets/data/apps.js.
 */
import { deckZoom, DECK_LIMIT, FOLLOW } from './zoom.js?v=20270128';
import { sightline, waterContact, waveElevation } from './surface.js?v=swell1';
import { skyBird, meteorPath } from './stars.js?v=tides1';
import { Renderer } from './render.js?v=tides1';
import { sternWake } from './wake.js?v=20270228';
import { M, V } from './geom.js';
import { PALETTES } from './sky.js?v=20270218';
import { buildWorld, driftJellies, positionParts } from './world.js?v=scenic1';
import { stamps } from './passport.js?v=quiet1';
import { parting } from './parting.js?v=tides1';
import { privateSky, skyBook } from './constellation.js?v=tides1';
import { reef, lightship } from './signal.js?v=tides1';
import { beacon } from './beacon.js?v=tides1';
import { islandAim, reloading } from './island-aim.js?v=tides1';
import { cannonDialogue, encounterVoice, islanders, islandFinale } from './cannon.js?v=tides1';
import { sound } from './sound.js?v=glow1';
import { chart, voyage, bearing } from './navigation.js?v=scenic1';
import { wildlife } from './wildlife.js?v=20270211';
import { fitDeck, cameraPath, followFrame, bowFrame } from './deck.js?v=helm1';
import { cameraTools } from './photo.js?v=jan1';
import { directory, restorePanelFocus } from './directory.js?v=quay1';
import { ports } from './port.js?v=20270309';
import { controls, destinations, skyButtons, visit } from './helm.js?v=jan1';
import { startMoonlight } from './atlas.js?v=jan1';
import { moonStops, moonStopover, moonJourney, moonlightEffects, frogView, whaleView, jellyView, frameJellies, bellAt, jellyBird } from './moonlight.js?v=jan1';
import { highlights, threshold, stages } from './stages.js?v=harborStats1';
import { harborFrame } from './harbor.js?v=port10';
import { crossing, sternView } from './passage.js?v=1';
import { encounters } from './omens.js?v=passage1';
import { passageLight } from './passage-light.js?v=tides1';
import { harborTier, ornament } from './progress.js?v=port10';

const PI = Math.PI, qs = new URLSearchParams(location.search);
const motion=matchMedia('(prefers-reduced-motion: reduce)');
let still=motion.matches;
const root = document.getElementById('sea'), $ = s => root.querySelector(s), canvas = $('.sea__canvas'), panel = $('.sea__panel'), tip = $('.sea__tip');
const LIST = TEAMHYEOK_APPS, APPS = Object.fromEntries(LIST.map(a => [a.slug, a]));
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), lerp = (a, b, t) => a + (b - a) * t, ease = t => t < .5 ? 4 * t * t * t : 1 - Math.pow(-2 * t + 2, 3) / 2, near = a => { a = a % (2 * PI); return a > PI ? a - 2 * PI : a < -PI ? a + 2 * PI : a; };
const el = (t, c, x) => { const e = document.createElement(t); if (c) e.className = c; if (x) e.textContent = x; return e; };

/* ---------- who lives out there ---------- */
const MONS = {
    giant: ['삶', '무지막지한 삶아 덤벼라', [0, 94, 834], 190, .98, 0, 1.27],
    whale: ['번아웃 고래', '등에 올라 파란 불빛을 만나 보세요.'],
    jelly: ['버그 해파리', '해파리를 누르면 빛이 둘로 갈라져요.'],
    snobs: ['븅신들', '기차는 개가 짖어도 간다.', [42, 10.8, .9], 8.2, .92, 0, 1.55],
    root: ['역겨운 뿌리', '', [-126, 62, 13], 11, .82, 0, 1.3],
};
/* our own channels: pressing the guitar or the television opens these in the panel */
const CHANNELS = {
    guitar: { name: '찬혁이네 혼자방안', line: '기타 치고 노래하는 음악 일기장.', id: 'alonemannevergiveup', posts: [['Dg81HggSTLO', '수평선, 한국말로 불러 보기'], ['DhML4fWPw6a', '시한부는 죽지않아 EP1'], ['DfXY79JB15Q', '혼자 방 안에서']] },
    tv: { name: 'stopfuss', line: '호들갑 떨지 마. 영상 편집 연습 채널.', id: 'stopfuss.kr', posts: [['Dg8xft_zIFQ', '기타 치는 밤'], ['DgYfI-OTCbL', '멸치 칼국수로 알리오 올리오']] }
};
/* what they say when you look their way */
const SAYS = { snobs: islanders.map(actor=>actor.text), root: ['복수하고 싶지?', '이리 와서 복수해.'] };
const HITS = ['맞았는데 꿈쩍도 안 해요.', '이쪽을 봤어요.', '조금 물러났어요.', '화난 것 같아요.', '오늘은 봐준대요.'];

/* ---------- state ---------- */
let R,W,nav,boat,places,helm,showDeck,fauna,photo,omen;
let frameDirty=true;
const refreshFrame=()=>{frameDirty=true;};
// An empty itinerary is the final leg. Null means a standalone trip.
let browser,courseView=null,savedView=null,tour=null,whaleRide=false,jellyLight=-10,rideStart=0;
const journey=moonJourney(),fireflies=moonlightEffects();
let tourSky=null,skyChosen=qs.has('sky');
const continuation=el('button','sea-btn sea-next');
const nextLabel=el('span'),countdown=el('small');
countdown.setAttribute('aria-hidden','true');
continuation.append(nextLabel,countdown);
const pause=el('button','sea-btn sea-pause');
const replay=el('button','sea-btn sea-replay','처음부터 다시');
const stopover=moonStopover(seconds=>{
    const paused=seconds===null;
    countdown.textContent=paused?'자동 출발 멈춤':seconds+'초 뒤 자동 출발';
    pause.title=paused?'자동 출발 재개':'자동 출발 잠시 멈추기';
    pause.setAttribute('aria-label',pause.title);
    pause.classList.toggle('is-paused',paused);
    continuation.setAttribute('aria-description',paused?'지금 출발합니다.':stopover.duration+'초 동안 조작하지 않으면 자동으로 출발합니다.');
},continueTour);
const finale=moonStopover(()=>{},()=>lightJelly(0,true),6);
pause.hidden=continuation.hidden=replay.hidden=true;
$('.sea__foot').append(pause,continuation,replay);
pause.onclick=()=>stopover.toggle(elapsed);
continuation.onclick=stopover.leave;
replay.onclick=()=>startMoonlight(sail,null);
let state='intro',focus=null,focusT=0,t=0,elapsed=0,last=0,yaw=0,pitch=0,zoom=1,wheelA=0;
let bird=null,ripple=null;
let fish=null,schoolReady,fishTap,fishAttempts=0,fishUntil=-1;
function callFish(contact){
    fishUntil=elapsed+(still?4.5:3.4);
    if(fish){
        stamps.collect('fish');
        if(still)fish.clear();
        fish.summon(contact,cam);refreshFrame();return;
    }
    // Optional scene. An offline or interrupted load leaves the original
    // ripple intact. A later tap may retry without reloading the sea.
    fishTap={contact,dir:cam.dir.slice()};
    if(schoolReady)return;
    schoolReady=import('./ribbon-fish.js?v=tides1'+(fishAttempts?'&retry='+fishAttempts:'')).then(({ribbonFish})=>{
        fish=ribbonFish();
        if(fishTap&&t-fishTap.contact.time<.9){
            stamps.collect('fish');
            fish.summon(fishTap.contact,fishTap);
            refreshFrame();
        }
        fishTap=null;
    }).catch(()=>{schoolReady=null;fishAttempts++;});
}
let wake=sternWake();
const voyageLight=passageLight();
let meteor=null,meteorCount=0;
let hourKey='dusk',pal,palFrom,palT=1,shoot=0,nextShoot=6,ball=null,hits=0;
let crossingAt=null, swell=null;
let launch=0,drag=null,hot=0,hoverAfter=0,view='ship',zoomGoal=1;
const hullVisible=()=>view!=='hidden'||focus==='root';
const flash={},noHit={};
const cam={eye:[0,5,34],dir:[0,0,-1],up:[0,1,0],fov:1,ox:0,oy:0};
const portrait = () => innerWidth < innerHeight * .85, wide = () => innerWidth >= 860, dirOf = (y, p) => [Math.sin(y) * Math.cos(p), Math.sin(p), -Math.cos(y) * Math.cos(p)];

const mixPal = (a, b, k) => { const o = {}; for (const n in a) o[n] = Array.isArray(a[n]) ? a[n].map((v, i) => lerp(v, b[n][i], k)) : lerp(a[n], b[n], k); o.L = V.norm(o.L); return o; };
const waveAt = (x,z) => waveElevation(x+nav.flow[0],z+nav.flow[1],t,
    pal.sea*Math.exp(-Math.hypot(x-cam.eye[0],z-cam.eye[2])*.0032));
/** sits a hull on the water */
const float = (x, z, a, L, w, amt = 1) => { const f = [Math.sin(-a), -Math.cos(-a)], r = [Math.cos(-a), Math.sin(-a)], q = L * .36, b = waveAt(x + f[0] * q, z + f[1] * q), s = waveAt(x - f[0] * q, z - f[1] * q), p = waveAt(x - r[0] * w, z - r[1] * w), o = waveAt(x + r[0] * w, z + r[1] * w); return M.mul(M.mul(M.t(x, (b + s) * .5 * amt, z), M.ry(a)), M.mul(M.rx(Math.atan2(b - s, q * 2) * amt), M.rz(Math.atan2(o - p, w * 2) * amt * .8))); };

/* ---------- camera shots ---------- */
// A wide view needs real parallax. Pull the camera up and behind the
// hull instead of stretching the deck with an extreme field of view.
const BOARD_TIME=.9,RAIL=1/3,MAX_FOV=1.79;
let deckTravel=0,boarding=0,passSide=1;
// The boat can drift forward on entry. Only intentional steering should
// carry the camera past the clickable deck, never the initial throttle.
let steering=false,pilotView=0;
const currentBow=()=>bowFrame(innerWidth,innerHeight,pilotView*pilotView*(3-2*pilotView));
const photoInTransit=()=>photo?.view&&deckTravel>0&&deckTravel<1;
function zoomTo(v){
    // Bound input as well as the image so one opposite tap always responds.
    if(photoInTransit()){
        const lens=cam.fov*zoom;
        zoomGoal=clamp(v,Math.max(.18,lens/MAX_FOV),Math.min(3.2,lens/.31));
    }else if(photo?.view==='bow'){
        zoomGoal=clamp(v,Math.max(.74,currentBow().fov/MAX_FOV),3.2);
    }else zoomGoal=clamp(v,coast?.fit??.18,3.2);
}
const brake=deckZoom();
const canZoom=()=>!festival&&!photo?.printing&&!shoal?.desk.active&&!walker&&!guide.open&&!writing&&!R.retired&&!browser.active&&panel.hidden&&state!=='intro';
function adjustZoom(delta,time,pinch){
    if(!delta)return;
    const free=state==='free'&&!photo.view&&!boat.auto;
    zoomTo(free?brake.move(zoomGoal,delta,time,pinch):zoomGoal*Math.exp(-delta));
}
function stepZoom(sign){
    // Each button press is a new gesture, even when tapped rapidly.
    hot=0;hideTip();
    adjustZoom(-sign*Math.log(1.25),performance.now(),{});
}
const pullback=(scale=zoom)=>clamp((DECK_LIMIT-scale)/(DECK_LIMIT-.18),0,1);
function deck(){
    const h=boat.heading,angle=h+yaw,compact=!wide(),tall=portrait();
    const rocking=still?0:.003*Math.sin(t*1.15);
    // An exposure taken alongside the mast keeps its exact vantage point.
    // Zoom optically there until the photographer picks a different lens.
    const midPass=photoInTransit();
    const scale=midPass?savedView.zoom:zoom;
    const out=pullback(scale);
    const bow=currentBow();
    const tilt=bow.tilt;
    const deckEye=M.pt(W.me.m,bow.eye).slice(0,3);
    const fov=Math.min(MAX_FOV,bow.fov/Math.max(scale,photo.view==='bow'&&!deckTravel ? .74 : DECK_LIMIT));
    if(photo.view==='sea'){
        return {eye:[boat.x,5.5+out*145,boat.z],dir:dirOf(angle,pitch+.065-out*.4),fov:(tall?1.22:1.1)/Math.max(scale,DECK_LIMIT)};
    }
    if(!deckTravel)return {eye:deckEye,dir:dirOf(angle,pitch+tilt+rocking),fov};
    const {boom,lift,side}=cameraPath(deckTravel,yaw,tall,compact);
    const {d,height,down,fov:follow}=followFrame(out,tall,innerHeight);
    const aft=[boat.x-5*Math.cos(angle)-d*Math.sin(angle),height,
               boat.z-5*Math.sin(angle)+d*Math.cos(angle)];
    const eye=V.mix(deckEye,aft,boom);
    eye[0]-=passSide*side*Math.cos(angle);
    eye[2]-=passSide*side*Math.sin(angle);
    eye[1]=lerp(deckEye[1],height,lift);
    const aperture=lerp(fov,follow/Math.max(1,scale),boom);
    return {eye,dir:dirOf(angle+.035*boom,lerp(tilt,down,boom)+pitch+rocking),
        fov:midPass?clamp(aperture*scale/zoom,.31,MAX_FOV):aperture};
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
    syncPlayback();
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
        const {monthly,traffic,usage,date}=highlights(settings);
        for(const [key,text] of Object.entries({monthly,traffic,usage})){
            const field=guide.querySelector('.harbor-'+key);
            const cut=text.indexOf(' ');
            if(/^\d/.test(text)&&cut>0)field.replaceChildren(text.slice(0,cut),el('small','',text.slice(cut)));
            else field.textContent=text;
        }
        guide.querySelector('time').textContent=date;
    }
    const {activeTier,uses30,uses,asOf}=root.dataset;
    if(activeTier!==undefined&&uses30!==undefined&&uses!==undefined)
        showFigures({activeTier:+activeTier,uses30:+uses30,uses:+uses,asOf});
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
    refreshFrame();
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
let walker=null,landing=null;
function cancelLanding(){
    if(!landing)return;
    landButton.innerHTML=landing.label;
    landButton.disabled=false;landing=null;
}
let shopSlug=qs.get('harbor')==='walk'?qs.get('shop'):null;
function locateShoal(){
    if(!W.signal&&beacon.beam)W.signal=lightship(R,W);
    if(!starCrew&&stamps.read().includes('ray'))starCrew=true;
}
function reboard(direct){
    locateShoal();
    walker.dispose();walker=null;harborSky?.clear();refreshFrame();
    root.classList.remove('is-walking');
    if(direct)release();
    else landButton.focus({preventScroll:true});
}
async function land(){
    if(landing||walker||!harborReady())return;
    pendingShow=null;
    const ticket=landing={label:landButton.innerHTML};
    landButton.disabled=true;
    landButton.textContent='내리는 중…';
    helm.reset();hot=0;hideTip();
    try{
        const {walk}=await import('./walk.js?v=glow1');
        const renderer=R;
        // Validate this request while it loads. After boarding the quay,
        // walk.rebuild can change renderers without ending the visit.
        const active=harborReady;
        const current=()=>ticket===landing&&renderer===R&&active();
        if(!current())return;
        const visit=await walk({root,R,W,apps:LIST,shopSlug,still,sky:nextSky,sound,open:openDirectory,leave:reboard,enabled:active,current,outdoorSky:()=>harborSky,
            onBeaconSail(){
                if(!walker||!beacon.beam||!active())return;
                reboard(false);
                sail('shoal');
            }});
        if(!visit||!current()){visit?.dispose();return;}
        walker=visit;shopSlug=null;
        harborSky?.clear();
        root.classList.add('is-walking');
        walker.step(0);walker.draw(PALETTES[hourKey]);
    }catch(error){
        if(ticket!==landing)return;
        if(walker)reboard(false);
        console.error(error);
        hint('산책길을 열지 못했어요. 다시 눌러 주세요.');
    }finally{
        if(ticket===landing)cancelLanding();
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
// Use the incoming layout even on the first frame after rotation. Under
// reduced motion there may be no second draw after the canvas resizes.
const moonAspect=()=>R.displaySize?.height?R.displaySize.width/R.displaySize.height:innerWidth/innerHeight;
const views = {
    app: s => { const g = W.signs[s], k = portrait() ? 1.55 : 1; return at([g.x + 3, g.y + 1.5, g.z - 25 * k], [g.x, g.y - .6, g.z], .84); },
    ship: (o, h, d) => { const p = o.pos, n = V.norm([p[0], 0, p[2]]), k = portrait() ? 1.5 : 1, r = [-n[2], 0, n[0]]; return at([p[0] - n[0] * d * k + r[0] * d * .2, h * .62, p[2] - n[2] * d * k + r[2] * d * .2], [p[0], h, p[2]], .86); },
    mon: k => {
        const [, , off, up, f, , tall]=MONS[k],o=W.mons[k];
        const p=o.pos;
        if(k==='jelly')return jellyView(p,moonAspect());
        if(k==='whale'&&whaleRide){
            const m=o.m,eye=M.pt(m,[0,36,53]).slice(0,3);
            const target=V.add(W.mons.giant.pos,[0,198,0]);
            return at(eye,target,portrait()?1.14:.92);
        }
        if(k==='whale')return whaleView(p,moonAspect(),pal);
        if(!off)return deck();
        if(k==='root')return at([p[0]-342,141,p[2]+85],[p[0]-12,6,p[2]],portrait()?1.21:.98);
        // Leave space above the islanders for speech on a short screen.
        const headroom=k==='snobs'?clamp((510-innerHeight)*.016,0,3.5):0;
        const extra=k==='snobs'?.16*clamp((540-innerHeight)/150,0,1):0;
        const z=portrait()?tall||1.35:1+extra;
        const x=tall?z:1;
        return at([p[0]+off[0]*x,Math.max(3,p[1]+off[1]),p[2]+off[2]*z],
            [p[0]+(MONS[k][5]||0),p[1]+up+headroom,p[2]],f);
    }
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

const NAMES = { moonlight: '달빛 유람', shoal: '별빛 여울', harbor: '서비스 항구', frog: '개구리 해적단', yusulga: '유술가들', pc: '컴퓨터', cat: '고양이', wheel: '키', snobs: '작은 섬', root: '소용돌이', guitar: '기타', tv: 'TV', board: '인스타 성과판' };
const name=id=>NAMES[id]||MONS[id]?.[0];
const dialogue=cannonDialogue(), voices=encounterVoice();
const aim=islandAim(root,card,i=>fire('snobs',i));
let quietWake=null,rootFired=false,answerUntil=-Infinity;
let speakLine=null, lastCue=null, lastIslandHit=-Infinity, flipped=false;
function silence(){
    voices.stop();
    if(speakLine)window.speechSynthesis?.cancel();
    speakLine=null;
}
// Preserve the whirlpool's local fallback if its recording is unavailable.
function sayRoot(text){
    if(!sound.on||document.hidden)return;
    const voice=window.speechSynthesis?.getVoices().find(v=>v.lang.startsWith('ko')&&v.localService);
    if(!voice||!window.SpeechSynthesisUtterance)return;
    const line=new SpeechSynthesisUtterance(text);
    line.lang='ko-KR';line.voice=voice;
    line.pitch=.72;line.rate=.89;line.volume=.87;
    line.onend=line.onerror=()=>{if(speakLine===line)speakLine=null;};
    speakLine=line;speechSynthesis.speak(line);
}
function center(){refreshFrame();brake.reset();yaw=pitch=0;zoom=zoomGoal=1;}
function pan(right,up){
    yaw=near(yaw+right);
    pitch=clamp(pitch+up,-.75,.95);
    if(right&&!photo.view&&!boat.auto){
        if(Math.abs(right)>=Math.abs(up)*.5)learnedSteering();
        helm.cancelPulse();
        nav.face(near(boat.heading+yaw));
    }
}
function sailFrame(dt){
    if(still&&boat.auto)return nav.skip();
    const rudder=helm.steer(dt);
    if(boat.auto)return nav.tick(dt,rudder);
    const target=boat.targetHeading;
    nav.tick(dt,rudder);
    // Keep the horizon fixed as the bow catches up. A direct turn instead
    // brings the camera back behind the wheel without pulling the boat back.
    if(target!==null&&!rudder)yaw=near(target-boat.heading);
    else if(yaw){
        yaw-=clamp(yaw*(1-Math.exp(-dt*9)),-3*dt,3*dt);
        if(Math.abs(yaw)<.0004)yaw=0;
    }
}
function rememberView(){
    if(courseView)return;
    courseView={yaw,pitch,zoom,zoomGoal,wake};
    wake=sternWake();
}
function restoreView(){
    if(courseView)({yaw,pitch,zoom,zoomGoal,wake}=courseView);
    courseView=null;
}
function takePhoto(event){
    if(shoal?.desk.active)return;
    if(crossingAt!==null||walker||guide.open||state==='intro'||browser.active||photo.view||(!panel.hidden&&focus!=='map'))return;
    cancelLanding();
    const chartScroll=focus==='map'?panel.scrollTop:null;
    savedView={yaw,pitch,zoom,zoomGoal,deckTravel,hourKey,palFrom,palT,chartScroll};
    zoomGoal=zoom;
    if(chartScroll!==null){
        // Preserve the chart, its scroll position and its navigation entry.
        panel.hidden=true;root.classList.remove('is-focus');
    }
    refreshFrame();
    remember();helm.reset();cancelGesture();silence();
    const subject=state==='focus'&&chartScroll===null;
    photo.open(subject?'hidden':deckTravel>RAIL?'chase':'bow',event?.currentTarget);
}
function endPhoto(event){
    cancelGesture();photo.close();
    refreshFrame();
    ({yaw,pitch,zoom,zoomGoal,deckTravel,hourKey,palFrom,palT}=savedView);
    skyButtons(root,hourKey,NEXT_SKY[hourKey]);
    if(savedView.chartScroll!==null){
        panel.hidden=false;root.classList.add('is-focus');
        panel.scrollTop=savedView.chartScroll;
        restorePanelFocus($('.atlas-photo'));
    }
    savedView=null;helm.reset();linger();
    syncMotion();
    if(boat.auto||state==='focus'){
        if(event?.type==='popstate')remember();
    }else if(event?.type!=='popstate')unwind();
}
function mode(s){
    refreshFrame();
    state=s;
    root.classList.toggle('is-free',s==='free');
    root.classList.toggle('is-away',s==='focus');
    const watching=(focus==='harbor'||atMoonStop())&&document.activeElement===document.body;
    if(s==='focus'&&panel.hidden&&!watching)$('.sea__back').focus({preventScroll:true});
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
    pendingShow=null;
    cancelLanding();
    if(focus==='shoal'){shoalVisit++;revealAt=null;}
    if(bird?.finale)bird=null;
    quietWake=null;
    if(focus==='frog'){W.frog.hop=null;W.frog.closeup=0;}
    if(focus==='root'){
        rootFired=false;answerUntil=-Infinity;
        card.querySelector('button').removeAttribute('aria-disabled');
    }
    if(focus==='jelly'||focus==='shoal')canvas.style.cursor='grab';
    fireflies.reset(elapsed);
    endComparison();
    brake.reset();coast=null;
    root.classList.remove('is-learning','is-harbor','is-shoal','is-moon-stop');
    if(focus==='snobs'){
        aim.close();lastIslandHit=-Infinity;flipped=false;
        canvas.style.cursor='grab';
    }
    if(focus==='giant'){
        crossingAt=swell=null;
        sound.shore(false);
        root.classList.remove('is-life','is-passage');
    }
    ripple=fishTap=null;fish?.clear();fishUntil=-1;
    if(!boat.auto)boarding=0;
    launch=0;hot=0;hideTip();silence();hideCard();
    stopover.cancel();finale.cancel();
    pause.hidden=continuation.hidden=replay.hidden=true;
    whaleRide=false;jellyLight=-10;
    if(!panel.hidden)closePanel();
    focus=null;ball=null;W.shot.hide=true;
    dialogue.reset();lastCue=null;delete flash.root;delete flash.snobs;
    $('.sea__hint').classList.remove('is-on');
}
let festival=null,pendingShow=null,showAttempt=0,harborSky=null;
const loadFireworks=()=>import('./firework-light.js?v=glow1'+(showAttempt?'&retry='+showAttempt:''));
function prepareHarborSky(){
    if(harborSky){harborSky.reset();return;}
    if(still)return;
    // Optional scenery must not hold up entering the harbour or its shops.
    loadFireworks().then(({harborFireworks})=>{
        harborSky??=harborFireworks(()=>sound.play('distantFirework'));
    }).catch(()=>{showAttempt++;});
}
function harborReady(){
    return focus==='harbor'&&!festival&&!R.retired&&!photo.view&&!comparison&&!guide.open&&panel.hidden&&!browser.active&&!writing;
}
async function celebrate(){
    if(pendingShow||landing||walker||!harborReady())return;
    const ticket=pendingShow={renderer:R};
    const current=()=>ticket===pendingShow&&R===ticket.renderer&&!landing&&!walker&&harborReady();
    const suffix=showAttempt?'&retry='+showAttempt:'';
    try{
        const [{nightShow},{skyShow},{plates}]=await Promise.all([
            import('./festival.js?v=quiet1'+suffix),loadFireworks(),
            import('./pass-art.js?v=quiet1'+suffix)
        ]);
        if(!current()||drag)return;
        // Use the sail motif on a first visit without awarding a souvenir.
        const earned=stamps.read();
        const plate=plates.find(p=>p.id===(stamps.latest??earned[0]??'bird'));
        hot=0;hideTip();
        festival=nightShow(root,{plate,earned:earned.length?earned:[plate.id],skyShow,still,
            refresh:refreshFrame,close:release,sound,snap:host=>photo.snap(host)});
        refreshFrame();
    }catch{
        showAttempt++;
        if(current())hint('불꽃놀이를 열지 못했어요. 하늘을 다시 눌러 주세요.');
    }finally{
        if(ticket===pendingShow)pendingShow=null;
    }
}
function release(event){
    if(festival){
        const current=festival;festival=null;
        current.close();harborSky?.reset(true);refreshFrame();
        if(event?.type==='popstate')remember();
        return;
    }
    if(shoal?.desk.active){
        shoal.desk.close();
        if(event?.type==='popstate')remember();
        return;
    }
    if(guide.open)return closeGuide(event);
    if(browser.active)return dismissDirectory(event);
    if(walker){
        if(!walker.back())reboard(false);
        if(event?.type==='popstate')remember();
        return;
    }
    if(state==='intro')return;
    if(photo.printing){
        photo.closePrint();
        if(event?.type==='popstate')remember();
        return;
    }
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
    const was=focus,opener=back;
    const resume=!!(boat.auto&&was);
    if(!resume){
        endTour();
        nav.depart();
        restoreView();
    }
    if(was==='root'&&!rootFired)stamps.collect('quiet');
    const silent=was==='root'&&!rootFired&&!still;
    clearScene();mode('free');
    if(silent)quietWake=parting(boat,t);
    if(!resume&&places[was])document.dispatchEvent(new Event('sea-landfall'));
    if(resume){
        if(event?.type==='popstate')remember();
    }else if(event?.type!=='popstate')unwind();
    // The controls are visible again only after returning to free sailing.
    if(opener?.isConnected&&opener!==document.body&&opener.getClientRects().length){
        opener.focus({preventScroll:true});
    }else if(was&&!document.activeElement.closest('.sea__bar,.sea-controls')){
        $(was==='harbor'?'.sea-port':'.sea-map').focus({preventScroll:true});
    }
}
function learnedSteering(){
    if(!steering)helm.dismissSuggestion();
    steering=true;
    if(root.classList.contains('is-learning'))root.classList.remove('is-learning');
    if(!learnedSteering.used){
        try { localStorage.setItem('sea.learned','1'); } catch {}
        learnedSteering.used=true;
    }
}
// Taking the wheel changes who steers. Keep the speed the visitor chose,
// including a deliberate stop and the reduced-motion starting position.
function takeOver(){
    learnedSteering();
    if(boat.auto||launch){
        // Never leave a manual camera parked halfway through the rigging.
        if(boat.auto&&zoomGoal>FOLLOW&&zoomGoal<DECK_LIMIT){
            zoomGoal=FOLLOW;
            brake.reset();
        }
        if(launch)boarding=Math.min(launch,BOARD_TIME);
        nav.stopRoute();endTour();courseView=null;launch=0;
        unwind();
    }
}
function skip(){
    if(boat.auto)arrive(nav.skip());
    else launch=0;
}
function chartSpeed(gear){
    // Close the chart while the active route still owns the camera.
    // Taking the wheel then follows the same path as steering on deck.
    release();
    boat.throttle=gear;
    steering=!!gear;
    if(boat.auto)takeOver();
}
// Only the itinerary has a next leg. A standalone visit or the final
// jellyfish scene can stay on screen indefinitely.
const atMoonStop=()=>tour!==null&&!boat.auto&&moonStops.includes(focus);
function continueTour(){
    if(!tour?.length||continuation.hidden||!atMoonStop()||photo.view)return;
    sail(tour[0],tour.slice(1));
}
function linger(){
    if(!continuation.hidden)stopover.wait(elapsed);
}
function beginMoonlight(){
    if(tour!==null&&boat.auto){
        if(focus==='map')release();
        return;
    }
    startMoonlight(sail,journey.pending);
}
function endTour(){
    if(tourSky)setSky(tourSky);
    tourSky=tour=null;
}
function setTour(key,rest){
    if(rest===null)return endTour();
    // A daylight departure can cross twilight before the sky whale.
    // Preserve a deliberately selected sky, including shared photo links.
    if(tour===null&&!skyChosen)tourSky=hourKey;
    if(tourSky)setSky(key==='frog'&&tourSky!=='night'?'dusk':'night');
    tour=rest;
    journey.sail(key);
}
let shoal=null,shoalLoading,shoalVisit=0,shoalAttempt=0,starCrew=stamps.read().includes('ray');
const skyNotes=skyBook(),signature=privateSky(skyNotes);
let catCalledAt=-Infinity;
let pendingSky=false,editorZoom,revealAt=null;
function leaveDesk(result){
    if(editorZoom)({zoom,zoomGoal}=editorZoom);
    editorZoom=null;
    if(result){
        signature.summon();
        pendingSky=skyNotes.filled;
        reaction.textContent=result==='local'?'이 탭에서만 볼 수 있어요.':
            result==='erased'?'저장한 별자리를 지웠어요.':'갑판 고양이를 누르면 별자리가 떠요.';
    }
    if(focus==='shoal')card.querySelector('button').focus({preventScroll:true});
    refreshFrame();
}
function loadShoal(){
    // Module fetching overlaps the crossing. A skipped or motion-reduced
    // crossing can finish first. Never reopen it after the visitor leaves.
    if(!shoalLoading){
        // WebKit can cache a failed module fetch for the whole page. Retry
        // every lazily loaded dependency with a fresh URL on the next tap.
        const suffix=shoalAttempt?'&retry='+shoalAttempt:'';
        shoalLoading=Promise.all([
            import('./shoal.js?v=tides1'+suffix),import('./star-workshop.js?v=tides1'+suffix),
            import('./shoal-life.js?v=tides1'+suffix),import('./shoal-scape.js?v=tides1'+suffix)
        ]).then(([{starShoal},{starDesk},{migration,tip},{scenery}])=>{
            shoal=starShoal(root,{
                book:skyNotes,refresh:refreshFrame,finish:leaveDesk,play:s=>sound.play(s)
            },{starDesk,migration,tip,scenery});
        }).catch(error=>{
            shoalLoading=null;
            shoalAttempt++;
            throw error;
        });
    }
    return shoalLoading;
}
function openShoal(){
    if(focus!=='shoal')return;
    root.classList.add('is-shoal');
    if(!shoal){
        showCard('별빛 여울','별을 찾는 중…');
        const visit=++shoalVisit;
        loadShoal().then(()=>{if(visit===shoalVisit)openShoal();},()=>{
            if(visit===shoalVisit&&focus==='shoal')showCard('별빛 여울','여울을 불러오지 못했어요.',['다시 열기',openShoal]);
        });
        return;
    }
    shoal.reset(elapsed);
    showCard('별빛 여울','물 위의 별 세 개를 눌러 보세요.',['별 밝히기',()=>lightStar()]);
    refreshFrame();
}
function showGift(){
    revealAt=null;
    reaction.textContent='별가오리가 고양이에게 별을 남겼어요.';
}
function lightStar(index){
    if(focus!=='shoal'||!shoal||photo.view)return;
    if(shoal.done){
        if(revealAt!==null)showGift();
        editorZoom={zoom,zoomGoal};
        zoom=zoomGoal=1;
        cancelGesture();
        shoal.desk.open();
        return;
    }
    const n=shoal.light(elapsed,index);
    if(!n)return;
    if(n===3){
        // A direct sail earns the ray without advancing either harbour puzzle.
        stamps.collect('ray');
        if(beacon.beam)beacon.unlock('found');
        starCrew=true;
        sound.play('whale');
        revealAt=elapsed+2.26;
        reaction.textContent='수면 아래서 무언가 올라와요.';
        if(still)showGift();
        card.querySelector('button').textContent='별자리 그리기';
    }else{
        sound.play('chime');
        reaction.textContent=n===1?'별 두 개가 남았어요.':'마지막 별을 밝혀 보세요.';
    }
    refreshFrame();
}
function starAt(e){
    return shoal?.at(R.VP,canvas.getBoundingClientRect(),e.clientX,e.clientY)??-1;
}
let pirates,crewLoading,crewAttempt=0;
function welcomeCrew(){
    if(pirates||crewLoading)return;
    crewLoading=import('./frog-crew.js?v=tides1'+(crewAttempt?'&retry='+crewAttempt:'')).then(art=>{
        pirates=art;
        if(focus==='frog')refreshFrame();
    }).catch(()=>{crewLoading=null;crewAttempt++;});
}
function greet(){
    if(focus!=='frog'||photo.view)return;
    if(W.frog.hop!=null&&elapsed-W.frog.hop<.82)return;
    welcomeCrew();
    W.frog.closeup=pirates&&W.frog.hop!=null?pirates.greetDepth(elapsed-W.frog.hop,W.frog.closeup):0;
    stamps.collect('frog');
    sound.play('frog');W.frog.hop=elapsed;
    fireflies.greet(elapsed);refreshFrame();
    journey.light('frog',tour!==null);
}
function piratesView(){
    const aspect=moonAspect();
    const c=frogView(W.frog.pos,aspect,pal);
    if(!pirates||W.frog.hop==null)return c;
    return pirates.greetCamera(c,W.frog,elapsed-W.frog.hop,aspect,still);
}
function sail(key,rest=null){
    if(key==='frog')welcomeCrew();
    if(key==='shoal'&&!shoal)loadShoal().catch(()=>{});
    if(focus==='map'&&key===boat.auto?.key){
        if(rest)setTour(key,rest);
        return release();
    }
    if(!nav.sail(key)){hint('항로를 찾을 수 없어요');return;}
    if(launch)boarding=Math.min(launch,BOARD_TIME);
    rememberView();setTour(key,rest);
    clearScene();remember();mode('free');
    yaw=pitch=0;
    zoom=zoomGoal=Math.min(1,courseView.zoomGoal);
    sound.play('bell');
    if(SAYS[key])voices.warm(sound.voice(),key);
    if(still)skip();
}
function arrive(id){
    if(places[id]&&!boat.auto){rememberView();center();}
    clearScene();remember();helm.reset();focus=id;focusT=elapsed;
    if(places[id])visit(id);
    if(tour!==null)journey.arrive(id);
    if(id==='harbor'){
        sound.play('gull');
        prepareHarborSky();
        root.classList.add('is-harbor');
        labelHarbor();
        harborCamera();
    }else if(id==='map'){
        openPanel(box=>{
            box.append(el('h2','sea__name','목적지'));
            destinations(box,nav,places,name,{touch,sail,release,photo:takePhoto,chartSpeed,beginMoonlight,moonStop:journey.pending,touring:tour!==null});
        },null,'map');
    }else if(id==='shoal'){
        openShoal();
    }else if(id==='frog'){
        sound.play('horn');welcomeCrew();
        showCard('개구리 해적단','인사하면 금빛 등불이 배를 따라와요.',['인사하기',greet]);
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
        else if(id!=='snobs')sound.play(({whale:'whale',jelly:'whale',root:'abyss'})[id]||'roar');
        if(SAYS[id])voices.warm(sound.voice(),id);
        let action=['대포 쏘기',()=>fire(id)];
        if(id==='giant')action=['정면으로 나아가기',()=>{
            if(crossingAt!==null)return;
            crossingAt=elapsed;
            hideCard();
            root.classList.add('is-passage');
            $('.sea__back').focus({preventScroll:true});
            if(!still)sound.breaker();
        }];
        if(id==='whale')action=['등에 타기',()=>{
            whaleRide=!whaleRide;rideStart=t;refreshFrame();
            if(whaleRide){
                stamps.collect('whale');
                fireflies.ride(elapsed);
                journey.light('whale',tour!==null);
            }
            sound.play('whale');
            reaction.textContent=whaleRide?'고래 등에 파란 불빛이 켜졌어요.':MONS.whale[1];
            card.querySelector('button').textContent=whaleRide?'고래 바라보기':'등에 타기';
        }];
        if(id==='jelly')action=['불 밝혀 보기',()=>lightJelly(0)];
        const line=id==='jelly'&&still?'해파리를 누르면 돛 문양이 떠올라요.':MONS[id][1];
        showCard(MONS[id][0],line,action);
        if(id==='snobs')aim.open();
    }
    if(atMoonStop()&&panel.hidden){
        root.classList.add('is-moon-stop');
        if(tour.length){
            nextLabel.textContent='다음 · '+name(tour[0])+' ›';
            pause.hidden=continuation.hidden=false;
            linger();
        }else if(id==='jelly'){
            replay.hidden=false;
            finale.wait(elapsed);
        }
    }
    mode('focus');
}
function lightJelly(index,automatic=false){
    if(index<0||elapsed-jellyLight<.16)return;
    finale.cancel();
    // End the itinerary for spectators too, but reserve the stamp for a tap.
    if(!automatic)stamps.collect('bird');
    jellyLight=elapsed;
    fireflies.light(elapsed,index,tour!==null?journey.lamps:journey.roaming);
    journey.light('jelly',tour!==null);
    bird=jellyBird(cam,moonAspect(),elapsed,still,innerWidth);
    if(!still&&pal.night>.55&&!meteor)nextShoot=0;
    reaction.textContent='하늘에서 돛에 그려진 새를 찾아보세요.';
    card.querySelector('button').textContent='다시 밝히기';
    sound.play('chime');
    refreshFrame();
}
function touch(id,event){
    if(!id||state==='intro'||photo.view)return;
    hot=0;hideTip();
    if(id==='moonlight')return beginMoonlight();
    if(id==='pc')return openDirectory('./#list',event?.currentTarget);
    if(id==='cat'){
        sound.play('meow');
        if(!still)W.cat.t=elapsed;
        if(skyNotes.filled&&elapsed-catCalledAt>5.6){
            // A second tap still asks for a destination while the sketch is up.
            catCalledAt=elapsed;
            helm.dismissSuggestion();signature.summon();refreshFrame();
        }
        else if(!helm.invite(event?.detail===0))helm.suggest(event?.detail===0);
        return;
    }
    if(id==='wheel')return helm.toggleTools();
    if(id==='harbor')return focus===id?openHarbor():arrive(id);
    if(places[id]?.reach)return sail(id);
    if(id==='map'||CHANNELS[id]||id==='board'||(id.startsWith('app:')&&APPS[id.slice(4)])){
        arrive(id);
    }
}
function impact(key,target){
    sound.play('hit');
    flash[key]=1;
    if(key==='snobs')lastIslandHit=elapsed;
    if(SAYS[key]){
        const reply=dialogue.impact(key,target,elapsed,still);
        if(key==='root')answerUntil=reply.until;
        if(key==='snobs'&&dialogue.finale(elapsed)>=0)stamps.collect('crab');
    }
    else if(!card.hidden)reaction.textContent=HITS[hits++%HITS.length];
}
function rootReply(){
    return sound.on&&elapsed<answerUntil;
}
function fire(key,picked=null){
    if(ball||key!==focus||photo.view||still&&flash[key])return;
    if(key==='root'){
        if(rootReply())return;
        rootFired=true;
    }
    if(key==='snobs'&&(dialogue.finale(elapsed)>=0||reloading(elapsed,lastIslandHit,still)))return;
    const target=key==='snobs'?(picked??dialogue.target(elapsed,focusT)):null;
    if(still)return impact(key,target);
    const o=W.mons[key];
    const to=target!==null?M.pt(W.cast.people[target].m,[0,1.12,.15]).slice(0,3):
        o?V.add(o.pos,[0,(MONS[key][3]||6)*.8,0]):V.add(cam.eye,V.mul(cam.dir,90));
    sound.play('cannon');
    const a=V.add(cam.eye,V.add(V.mul(cam.dir,6),[2.5,-4,0]));
    const speaker=key==='snobs'?dialogue.target(elapsed,focusT):null;
    ball={a,to,key,target,speaker,start:elapsed,d:clamp(V.len(V.sub(to,a))/190,.5,1.5)};
}
function hint(s) { const h = $('.sea__hint'); h.textContent = s; h.classList.add('is-on'); clearTimeout(hint.t); hint.t = setTimeout(() => h.classList.remove('is-on'), 4200); }
function hideTip() { tip.hidden = true; }
/* ---------- voices ---------- */
let balloon;
function buildSays(){
    const box=el('div','sea__says');
    balloon=el('p','sea__say');
    balloon.hidden=true;
    box.append(balloon);
    root.insertBefore(box,card);
}
function speak(){
    const line=dialogue.line(focus,elapsed,focusT,ball);
    // Match the actual turn, not balloon visibility. Panning the camera
    // cannot restart a line, and repeated hits still have distinct replies.
    const cue=line?.text?line:line?.key==='snobs'?islanders[line.i]:null;
    if(cue!==lastCue){
        lastCue=cue;
        if(!cue||speakLine)silence();
        if(cue&&sound.on){
            const fallback=line.key==='root'?()=>sayRoot(line.text):line.text?()=>sound.play('oops'):null;
            voices.play(sound.voice(),line,fallback);
        }
    }
    if(!line){
        if(!balloon.hidden)balloon.hidden=true;
        return;
    }
    const {key,i}=line, text=line.text||SAYS[key][i];
    const mouth=key==='root'?M.pt(W.mons.root.m,W.cast.mouth.root):
        M.pt(W.cast.people[i].head.m,[0,1.95,.04]);
    const [u,v,,depth]=M.pt(R.VP,mouth);
    const w=innerWidth,h=innerHeight;
    let x=Math.round((1+u)*w)/2,y=Math.round((1-v)*h)/2;
    if(depth<=0||(!line.text&&(x<30||x>w-30||y<60||y>h))){
        balloon.hidden=true;return;
    }
    // Keep the outcry readable even if the character jumps out of a tight zoom.
    x=clamp(x,36,w-36);y=clamp(y,60,h*.72);
    if(balloon.hidden||balloon.textContent!==text){
        balloon.textContent=text;
        balloon.className='sea__say sea__say--'+key+' is-on'+(key==='snobs'&&line.text?' is-cry':'');
        balloon.hidden=false;
    }
    if(x!==balloon.x){balloon.x=x;balloon.style.setProperty('--mouth-x',x+'px');}
    if(y!==balloon.y){balloon.y=y;balloon.style.setProperty('--mouth-y',y+'px');}
}

/* ---------- hands ---------- */
function hitAt(x,y,radius=0){
    const hit={};
    if(R.retired)return hit;
    const n=R.pick(x,y,radius,W.picks.indexOf('me')+1,hit);
    hit.key=n?W.picks[n-1]:null;
    // Taps on the narrow strip of open water above the deck shouldn't
    // open the TV or computer. Thin rigging and distant creatures retain
    // a little extra reach. Hits on solid objects still get full padding.
    if(hit.behind&&!hit.behind.sky&&hit.gap>(['pc','tv','board'].includes(hit.key)?0:10)){
        hit.key=null;hit.surface=hit.behind;
    }
    return hit;
}
const lunar=ray=>V.dot(ray,pal.L)>Math.cos(pal.moonR*1.1);
function touchSurface(sample){
    if(!sample)return;
    const ray=sightline(sample,cam.eye,R.VP);
    if(!sample.sky){
        if(ripple&&t-ripple.time<.16)return;
        const contact=waterContact(sample,ray,cam,canvas.width/canvas.height,nav.flow,W.cast.vortex,t);
        if(contact){
            if(!still)ripple=contact;
            sound.play('water');
            if(!boat.auto&&!launch)callFish(contact);
        }
        return;
    }
    if(lunar(ray))return nextSky();
    if(ray[1]<.12||hourKey==='day'||(bird&&elapsed>=bird.time&&elapsed-bird.time<.4))return;
    bird=skyBird(ray,cam.fov,canvas.width/canvas.height,elapsed);
    refreshFrame();
    sound.play('bell');
}
const NEXT_SKY={dusk:'night',night:'day',day:'dusk'};
const lanternsHidden=sky=>sky.night<.02;
function setSky(key){
    if(key===hourKey)return;
    refreshFrame();
    // Relaunch below the horizon only after the last lights have vanished.
    // A second tap during dawn keeps the height we actually reached.
    const from=pal??PALETTES[hourKey];
    palFrom=lanternsHidden(from)?{...from,lanternY:-250}:from;
    hourKey=key;
    palT=still||photo.view?1:0;
    skyButtons(root,hourKey,NEXT_SKY[hourKey]);
}
function nextSky(){
    setSky(NEXT_SKY[hourKey]);
    sound.play('chime');
    if(photo.view)return;
    skyChosen=true;tourSky=null;
    if(bird?.finale)return;
    bird=null;
    // Demonstrate the mark once the night sky has opened. The controls,
    // the moon and the centre of the sail need clear space around them.
    if(hourKey==='night'&&!still&&!focus&&!boat.auto&&!launch){
        const box=canvas.getBoundingClientRect();
        const aim=portrait()?{nx:.02,ny:.63}:{nx:.46,ny:.47};
        const ray=sightline(aim,cam.eye,R.VP);
        // Keep the centre clear of the moon even at the extremes of
        // the deck roll. The two long tail stars may skim the halo.
        if(ray[1]>.18&&V.dot(ray,pal.L)<Math.cos(PALETTES.night.moonR+.05)){
            bird=skyBird(ray,cam.fov,box.width/box.height,elapsed+1.2);
        }
    }
}
const fingers=new Map();
let swipe=null;
function cancelGesture(){
    for(const id of fingers.keys()){
        if(canvas.hasPointerCapture(id))canvas.releasePointerCapture(id);
    }
    fingers.clear();
    swipe=drag=null;hot=0;
    root.classList.remove('is-drag');
    brake.reset();hideTip();
}
// Keep the itinerary, camera, open sheets and simulation clock in JS. Only
// rebuild the scene when the GPU is back and the visitor can see the sea.
let chartWide,restoreTimer,portRank;
function* buildScene(){
    const old=W;
    W=yield* buildWorld(R,LIST,portRank);
    W.vessel=W.parts.filter(p=>p.on===W.me);
    W.mainSail=W.vessel.find(p=>p.cloth===2);
    W.yard=W.mainSail.base;
    omen=encounters(W,R,qs.has('debug')?qs.get('omen'):null);
    if(preview)preview=W.createPort(preview.harbor.tier);
    W.shot.hide=true;
    // chart positions the meshes. Keep the original layout even if the
    // phone rotated while a service was open.
    if(!old)chartWide=wide();
    const layout=chart(W,chartWide);
    layout.shoal=reef;
    locateShoal();
    places??=layout;
    showDeck=fitDeck(W,R);
    if(old){
        W.cat.t=old.cat.t;
        W.frog.hop=old.frog.hop;W.frog.closeup=old.frog.closeup;
        fauna.attach(W,R);
        if(board)W.drawBoard(board);
    }else fauna=wildlife(W,R,waveAt);
    W.pictures().then(refreshFrame);
}
function recoverScene(){
    if(R.g.isContextLost()){
        // Preserve the original list fallback on permanent loss. Do not
        // interrupt a service visit or spend this timeout in a hidden tab.
        restoreTimer=setTimeout(()=>location.replace('#list'),8000);
        return;
    }
    const {small,scale,dots}=R;
    try{
        R=new Renderer(canvas,{small,dots});
        R.scale=scale;
        // Restore atomically. No input may reach a half-rebuilt scene.
        const stages=buildScene();
        while(!stages.next().done){}
        R.stormReady.then(refreshFrame);
        if(walker){
            positionParts(W.parts);
            walker.rebuild(R,W);
        }
        step(0);draw();
        root.classList.add('is-ready');
    }catch(error){
        console.error(error);
        R.retired=true;
        location.replace('#list');
    }
}
// A tab can finish loading in the background with its first frame still
// pending. Startup, tab changes and directory visits share one frame request.
function syncPlayback(){
    linger();
    cancelAnimationFrame(raf);
    clearTimeout(restoreTimer);
    const away=document.hidden||browser.active||writing||guide.open;
    if(R.retired&&!away)recoverScene();
    const paused=away||R.retired;
    sound.pause(paused);
    if(paused){
        cancelGesture();helm.reset();silence();
        return;
    }
    refreshFrame();
    last=performance.now();
    raf=requestAnimationFrame(loop);
}
// One history entry per overlay. A list opened from a panel or an
// auto-route can be dismissed without also closing the underlying trip.
function openDirectory(url,source){
    if(browser.active)return;
    remember();
    browser.open(url,source);
    syncPlayback();
}
function dismissDirectory(event){
    if(!browser.active)return;
    browser.close();
    if(state==='focus'||boat.auto){
        if(event?.type==='popstate')remember();
    }else if(event?.type!=='popstate')unwind();
    syncPlayback();
}
function syncMotion(){
    // A photo already holds a single frame. Keep that exact composition
    // through capture, and apply the new preference when it closes.
    if(photo.view||still===motion.matches)return;
    still=motion.matches;
    walker?.setMotion(still);
    if(focus==='harbor')prepareHarborSky();
    refreshFrame();
    fish?.clear();fishTap=null;fishUntil=-1;
    if(!still)return;
    helm.releaseInput();
    nav.halt();
    wake=sternWake();
    if(courseView)courseView.wake=sternWake();
    launch=boarding=wheelA=0;
    palT=1;
    shoot=0;meteor=ripple=null;
    if(bird?.finale)bird.time=elapsed;
    else bird=null;
    root.classList.remove('is-learning');
}
let writing = false;
function bind(){
    if(motion.addEventListener)motion.addEventListener('change',syncMotion);
    else motion.addListener(syncMotion);
    syncMotion();
    canvas.addEventListener('webglcontextlost',event=>{
        event.preventDefault();
        R.retired=true;
        $('.sea__boarding span').textContent='항해 화면을 복구하고 있어요';
        root.classList.remove('is-ready');
        syncPlayback();
    });
    canvas.addEventListener('webglcontextrestored',syncPlayback);
    document.addEventListener('team-letter', event=>{
        writing=event.detail===true;
        syncPlayback();
    });
    document.addEventListener('sea-letter-lit',()=>{
        if(root.querySelector('.sea-directory.is-cabin[open]'))dismissDirectory();
        W.memories.light(yaw);refreshFrame();
    });
    root.addEventListener('click',e=>{
        const a=e.target.closest('a[href]');
        if(!a||e.defaultPrevented||a.target==='_blank'||a.hasAttribute('download')||
           e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||a.origin!==location.origin)return;
        e.preventDefault();
        openDirectory(a.hash==='#list'?'./#list':a.href,a);
    });
    const resize=()=>{R.displaySize=null;refreshFrame();};
    addEventListener('resize',resize);
    window.visualViewport?.addEventListener('resize',resize);
    // Dynamic browser bars can change 100dvh without a window resize.
    if(window.ResizeObserver)new ResizeObserver(([entry])=>{
        R.displaySize=entry.contentRect;
        refreshFrame();
    }).observe(canvas);
    addEventListener('blur',cancelGesture);
    const pulse=$('.sea-pulse');
    // A second finger can land on the wheel while the first is on the
    // water, or vice versa. Neither release should skip the current trip.
    root.addEventListener('pointerdown',e=>{
        if(drag&&e.pointerType==='touch'&&!e.isPrimary)drag.multi=true;
    });
    const span=()=>{const [a,b]=fingers.values();return Math.hypot(a.x-b.x,a.y-b.y);};
    canvas.onpointerdown=e=>{
        if(e.button!==0||state==='intro'||fingers.size>=2)return;
        const x=e.clientX,y=e.clientY;
        canvas.setPointerCapture(e.pointerId);
        fingers.set(e.pointerId,{x,y});
        if(fingers.size===1){
            // A tap on the clear view only restores the controls. Keep the
            // pointer captured so the very same gesture can still pan or zoom.
            drag={moved:0,woke:helm.wake()};
            pulse.hidden=false;pulse.style.left=x+'px';pulse.style.top=y+'px';
            pulse.animate([{opacity:1,scale:'.6'},{opacity:0,scale:'1.4'}],{duration:still?0:320});
        }else{
            drag.moved=0;
            drag.pinch={};
            drag.span=Math.max(span(),1);
        }
        hideTip();root.classList.add('is-drag');
    };
    // A browser may synthesize a click on the newly revealed button under
    // the finger. Cancel that default only on a wake-up touch, not the drag.
    canvas.addEventListener('touchstart',e=>{
        if(drag?.woke&&e.cancelable)e.preventDefault();
    },{passive:false});
    canvas.onpointermove=e=>{
        const p=fingers.get(e.pointerId);
        if(!drag||!p){
            if(focus==='shoal'&&!photo.view&&e.pointerType==='mouse'){
                canvas.style.cursor=starAt(e)>=0?'pointer':'grab';
                return;
            }
            if(focus==='jelly'&&!photo.view&&e.pointerType==='mouse'){
                canvas.style.cursor=bellAt(W.jl,R.VP,canvas.getBoundingClientRect(),e.clientX,e.clientY,4)>=0?'pointer':'grab';
                return;
            }
            if(focus==='snobs'&&!photo.view&&e.pointerType==='mouse'){
                canvas.style.cursor=aim.move(e.clientX,e.clientY)?'crosshair':'grab';
                return;
            }
            hot=e.pointerType==='mouse'&&(state==='free'||(focus==='harbor'&&!comparison&&panel.hidden))?[e.clientX,e.clientY]:0;
            if(hot){hoverAfter=performance.now()+85;if(!tip.hidden)hideTip();}
            return;
        }
        // Look toward the drag, matching the arrow keys. Screen Y increases downward.
        const right=e.clientX-p.x,up=p.y-e.clientY;
        p.x=e.clientX;p.y=e.clientY;
        // A drag behind a sheet must not be interpreted as a tap to close.
        if(fingers.size===1)drag.moved+=Math.hypot(right,up);
        if(!panel.hidden)return;
        if(fingers.size>=2){
            const width=Math.max(1,span());
            adjustZoom(Math.log(drag.span/width),e.timeStamp,drag.pinch);
            drag.span=width;
            return;
        }
        if(drag.moved<6)return;
        if(focus==='harbor'&&!photo.view){
            if(drag.pinch||comparison)return;
            // The waterfront faces +Z, so screen right is world -X.
            coast.x-=right*coast.frame/innerHeight;
            coast.y+=up*coast.frame/innerHeight;
            refreshFrame();
            return;
        }
        // Let the remaining finger frame a photo after a pinch. Retain
        // the pinch marker so lifting it can never count as a tap.
        if(!photo.view&&(drag.pinch||drag.multi||state!=='free'))return;
        // Keep a swipe's turning angle steady as the field of view opens up.
        const sensitivity=!photo.view&&view==='bow'?(portrait()?1.22:1.1)/Math.max(zoom,DECK_LIMIT):cam.fov;
        const k=sensitivity/innerHeight*1.15;
        refreshFrame();
        pan(right*k,up*k);
    };
    canvas.onlostpointercapture=e=>{
        if(fingers.delete(e.pointerId)&&!fingers.size){
            drag=null;root.classList.remove('is-drag');
        }
    };
    canvas.onpointerup=canvas.onpointercancel=e=>{
        const p=fingers.get(e.pointerId);
        if(!p)return;
        fingers.delete(e.pointerId);
        if(fingers.size||!drag)return;
        const d=drag;drag=null;root.classList.remove('is-drag');
        if(e.type==='pointercancel'||d.woke||d.pinch||d.multi||d.moved+Math.hypot(e.clientX-p.x,e.clientY-p.y)>=6)return;
        if(photo.view)return;
        if(focus==='harbor'&&panel.hidden){
            if(comparison)return;
            const id=W.picks[R.pick(e.clientX,e.clientY,e.pointerType==='mouse'?3:9,W.picks.indexOf('harbor')+1)-1];
            if(id?.startsWith('app:'))return openDirectory(APPS[id.slice(4)].page,harborList);
            const hit=hitAt(e.clientX,e.clientY);
            if(hit.key==='harbor')return openHarbor();
            if(!id&&!hit.key&&hit.surface?.sky)celebrate();
            return;
        }
        if(focus==='shoal'){
            const index=starAt(e);
            if(index>=0)lightStar(index);
            return;
        }
        if(focus==='frog'){
            const id=R.pick(e.clientX,e.clientY,e.pointerType==='mouse'?4:13);
            if(W.picks[id-1]==='frog')greet();
            return;
        }
        if(focus==='jelly'){
            lightJelly(bellAt(W.jl,R.VP,canvas.getBoundingClientRect(),e.clientX,e.clientY,e.pointerType==='mouse'?4:14));
            return;
        }
        if(focus==='snobs'){
            const actor=aim.at(e.clientX,e.clientY);
            if(actor>=0)fire('snobs',actor);
            return;
        }
        if(state==='focus')return panel.hidden?undefined:release();
        const dismissed=helm.dismissSuggestion();
        if(dismissed&&(boat.auto||launch))return;
        const {key,surface}=hitAt(e.clientX,e.clientY,e.pointerType==='mouse'?5:22);
        // Skipping belongs to the labelled control. A curious tap in the
        // water must never consume the rest of a voyage.
        if(boat.auto||launch){
            if(!key)touchSurface(surface);
            return;
        }
        if(key)touch(key);
        else touchSurface(surface);
    };
    canvas.onpointerleave=()=>{if(focus==='snobs')aim.move(-Infinity,0);hot=0;hideTip();canvas.style.cursor='grab';};
    root.addEventListener('wheel',e=>{
        if(!canZoom())return;
        e.preventDefault();
        hideTip();hot=0;
        const pixels=e.deltaY*(e.deltaMode===1?16:e.deltaMode===2?innerHeight:1);
        adjustZoom(pixels*(e.ctrlKey?.009:.0015),e.timeStamp);
    },{passive:false});
    panel.addEventListener('touchcancel',()=>{swipe=null;},{passive:true});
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
    landButton.onclick=()=>land();
    harborList.onclick=openHarbor;
    $('.harbor-sky').onclick=celebrate;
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
        syncPlayback();
        if(!document.hidden&&!R.retired)locateShoal();
        if(document.hidden&&!panel.hidden&&panel.dataset.kind==='media'){
            const frame=$('.sea__video');
            const play=el('button','sea-btn','영상 다시 열기');
            play.onclick=()=>$('.sea__reel[aria-pressed=true]').click();
            frame.replaceChildren(play);
        }
    });
}
function enter(direct=false){
    root.classList.add('is-in');
    launch=direct===true||still||qs.has('skip')?0:2.65;
    if(launch){
        let first=true;
        try { first=!localStorage.getItem('sea.learned'); } catch {}
        if(first){
            root.classList.add('is-learning');
            setTimeout(()=>root.classList.remove('is-learning'),7500);
        }
    }
    mode('free');
    if(!direct&&!qs.has('skip')&&!qs.has('harbor')){
        setTimeout(()=>{
            if(state==='free'&&!boat.auto&&!focus&&!photo.view&&!browser.active&&!writing&&
                !drag&&!steering&&!pilotView&&!document.hidden&&!helm.panning&&!root.querySelector('button:focus-visible')){
                if(helm.invite()&&!still){W.cat.t=elapsed;refreshFrame();}
            }
        },still?3600:7800);
    }
}
function hover(){
    const inPort=focus==='harbor'&&panel.hidden&&!comparison;
    if(!hot||drag||(!inPort&&(state!=='free'||launch||boat.auto))||photo.view){
        canvas.style.cursor=drag?'grabbing':'grab';
        return;
    }
    const {key,surface}=hitAt(...hot);
    const moon=!inPort&&surface?.sky&&lunar(sightline(surface,cam.eye,R.VP));
    const label=key&&(NAMES[key]||MONS[key]?.[0]||(key.startsWith('app:')&&APPS[key.slice(4)].name))
        ||(inPort&&surface?.sky?'불꽃놀이':moon?(hourKey==='day'?'해':'달'):null);
    canvas.style.cursor=label?'pointer':'grab';
    if(!label||(inPort&&key==='harbor'))return hideTip();
    tip.textContent=label;tip.hidden=false;
    tip.style.transform=`translate(${Math.min(hot[0]+16,innerWidth-tip.offsetWidth-10)}px,${hot[1]+18}px)`;
}
const set = (o, m) => { o.m = m; };
function step(dt){
    if(festival)return;
    if(walker)return walker.step(dt);
    if(!still&&harborSky&&!landing&&!pendingShow&&harborReady())harborSky.step(dt);
    const cameraTime=dt;
    if(crossingAt!==null){
        swell=crossing(elapsed-crossingAt,still);
        if(swell.done){stamps.collect('wave');release();}
    }
    // Preserve all touch targets after a pinch, resize or camera return.
    // Photo mode alone may crop the actors and stars for close-ups.
    if(!photo.view&&(focus==='snobs'||focus==='shoal')){
        const max=portrait()?1.1:1.24;
        zoomGoal=clamp(zoomGoal,.44,max);
        zoom=clamp(zoom,.44,max);
    }
    if(still||Math.abs(zoomGoal-zoom)<.001)zoom=zoomGoal;
    else if(focus==='harbor')zoom=lerp(zoom,Math.max(coast.fit,zoomGoal),1-Math.exp(-dt*10));
    else if(Math.min(zoom,zoomGoal)<DECK_LIMIT){
        const change=(zoomGoal-zoom)*(1-Math.exp(-dt*10));
        // Keep some travel time for the move past the mast even when
        // a second large wheel event has already requested the horizon.
        const rate=zoom>.68&&zoom<.92 ? .34 : 1.35;
        zoom+=clamp(change,-rate*dt,rate*dt);
    }else zoom=lerp(zoom,zoomGoal,1-Math.exp(-dt*17));
    if(photo.view)dt=0;
    const target=PALETTES[hourKey];
    palT=Math.min(1,palT+dt/1.8);
    const base=palT<1?mixPal(palFrom,target,ease(palT)):target;
    if(state==='free'||photo.view){
        if(helm.panning){
            const x=helm.panTime('arrowright',cameraTime)-helm.panTime('arrowleft',cameraTime);
            const y=helm.panTime('arrowup',cameraTime)-helm.panTime('arrowdown',cameraTime);
            pan(x*1.1,y*.8);
        }
        // Finish an interrupted voyage only on a live sailing frame.
        // A chart, photo or service window can still be covering it.
        const id=dt?sailFrame(dt):null;
        if(!photo.view&&!boat.auto){
            if(!boat.throttle)steering=false;
            const target=steering?1:0;
            pilotView=still?target:pilotView+clamp(target-pilotView,-dt/.92,dt/.92);
        }
        if(dt&&!still)wake.step(boat,nav.flow,dt);
        if(id)arrive(id);
        else if(boat.auto?.key==='shoal')shoal?.prepare(R);
        launch=Math.max(0,launch-dt);
        boarding=clamp(boarding+(boat.auto?dt:-dt),0,BOARD_TIME);
    }
    if(!photo.view){
        // Commit to one side for the entire crossing, even if the user
        // pans across the stern or reverses zoom halfway through.
        if(deckTravel===0||deckTravel===1)passSide=wide()&&yaw>PI/2?-1:1;
        const manual=clamp((DECK_LIMIT-zoom)/(DECK_LIMIT-FOLLOW),0,1);
        const pilot=Math.min(1,Math.max(launch,boarding)/BOARD_TIME);
        deckTravel=lerp(manual,1,pilot);
    }
    view=swell?'chase':state==='intro'?'ship':boat.auto||launch?'chase':(places[focus]||focus?.startsWith('app:'))?'hidden':'bow';
    if(photo.view)view=photo.view==='sea'?'hidden':photo.view;
    if(view==='bow'&&deckTravel>RAIL)view='wide';
    const aboard=!swell&&(view==='bow'||view==='chase')&&deckTravel<=RAIL;
    showDeck(aboard?'bow':hullVisible()?'ship':'hidden');
    pal={...base,L:dirOf(bearing(boat,places.giant),lerp(.223,.41,clamp(1-base.night,0,1))),fog:.00122};
    voyageLight.step(boat.auto,boat.auto&&state!=='free'?0:dt,still,pal);
    if(focus==='harbor'){
        pal.fog=.00056*Math.min(1,940/Math.max(1,W.HZ-(coast?.eye[2]??0)));
        pal.moonR*=.62;
        // The player can arrive on any bearing. Light the seafront consistently.
        pal.L=V.norm([.78,.46,-.49]);
        pal.sun=V.mix(base.sun,[.78,.66,.81],Math.min(1,base.night)*.7);
    }
    wheelA=still?boat.turn*1.5:lerp(wheelA,boat.turn*1.5,1-Math.exp(-dt*7));
    const amt=still?0:1;
    const hull=float(boat.x,boat.z,-boat.heading,27,3.4,amt*(aboard?.32:1));
    W.me.m=M.mul(hull,M.mul(M.t(0,.15,0),M.rz(-boat.turn*.03*amt)));
    if(swell){
        W.me.m=M.mul(M.t(0,swell.lift,0),M.mul(W.me.m,M.rx(swell.trim)));
        nav.flow[0]+=Math.sin(boat.heading)*dt*19*swell.trail;
        nav.flow[1]-=Math.cos(boat.heading)*dt*19*swell.trail;
    }
    W.mainSail.base=swell?M.mul(W.yard,M.s(1,swell.cloth,1)):W.yard;
    const piratesAge=W.frog.hop==null?null:elapsed-W.frog.hop;
    const hop=!still&&piratesAge!=null?.61*Math.sin(Math.min(1,piratesAge/1.2)*PI):0;
    W.frog.m=M.mul(M.t(0,hop,0),float(W.frog.pos[0],W.frog.pos[2],W.frog.yaw,44,5,amt));
    if(focus==='frog'&&pirates)W.frog.crew??=pirates.frogCrew(R,W);
    W.frog.crew?.step(focus==='frog',t,piratesAge,still);
    W.yusul.m=float(W.yusul.pos[0],W.yusul.pos[2],W.yusul.yaw,52,6,amt);
    (preview??W.port).boats.forEach(b => { const [x, z, a] = b.boat; b.m = float(x, W.HZ + z, a, 11, 1.6, amt * .6); });
    for (const o of Object.values(W.mons)) { const bob = Math.sin(t * .5 + o.pos[0]) * (o.key === 'whale' ? 6 : o.key === 'giant' ? 2 : o.key === 'jelly' ? 2 : o.key === 'snobs' ? .08 : 1.1) * (still ? 0 : 1); let [x, y, z] = o.pos, a = o.yaw;
        if(o.key==='whale'&&whaleRide){
            const phase=still?0:(t-rideStart)*.27;
            const heading=bearing(places.whale,places.giant);
            const glide=100*(1-Math.cos(phase*.55));
            a=-heading+.035*Math.sin(phase);
            x+=glide*Math.sin(heading);z-=glide*Math.cos(heading);
            y+=12*Math.sin(phase);
            pal.L=dirOf(heading,.11+glide*.00065);
        }
        if (o.key === 'whale' && !still) { x += Math.sin(t * .04) * 8; if(!whaleRide)a += Math.cos(t * .04) * .12; } o.m = M.mul(M.t(x, y + bob, z), M.ry(a)); if (o.s) o.m = M.mul(o.m, M.s(o.s, o.s, o.s)); }
    if (W.mons.whale) W.whaleNow = W.mons.whale.m;
    driftJellies(W.jl,t,elapsed-jellyLight,still,focus==='giant');
    if(focus==='jelly')frameJellies(W,pal,moonAspect());
    W.tail.base = M.mul(M.t(0, 9, 74), M.rx(Math.sin(t * .9) * .26 * (still ? 0 : 1)));
    const finale=dialogue.finale(elapsed);
    W.cast.step(t,still,still?noHit:flash,elapsed,dialogue.struck,finale,focus==='snobs');
    if(finale<0)flipped=false;
    else if(!flipped&&finale>=(still?islandFinale.start:islandFinale.flip)){
        flipped=true;
        sound.play('pop');
    }
    positionParts(W.parts);
    for(const [i,lights] of W.lanterns.entries()){
        const phase=still?0:t*(i?.15:.11);
        lights.hide=lanternsHidden(base);
        lights.m=M.t(boat.x+8*Math.sin(phase),6*Math.sin(phase*.8)+base.lanternY,boat.z);
    }
    // The camera can change lenses without advancing or resetting the flock.
    if(!photo.view)fauna(t,dt,boat,view,still,boat.auto?.points[0]);
    W.memories.step(t,dt,boat,view,pal.night,still,float,waveAt,state==='free'||photo.view==='bow'||photo.view==='chase');
    set(W.wheel, M.mul(W.me.m, M.mul(M.mul(M.t(0, 3.06, 5), M.s(.84, .84, .84)), M.mul(M.rx(-.2), M.rz(-wheelA)))));
    W.signal?.step(t,boat,!focus||focus==='map');
    const age=still||W.cat.t==null?Infinity:elapsed-W.cat.t;
    const nod=age<1?Math.sin(age*PI)**2:0;
    const guide=helm.inviting&&!still?.51:0;
    const gaze=M.mul(M.ry(.26*Math.sin(t*.3)*(1-nod)-guide),M.rx(-.21-.2*nod+guide*.77));
    const head=M.mul(M.t(0,.342+.017*nod,.025),nod?M.mul(gaze,M.rz(.29*nod)):gaze);
    set(W.cat.head,M.mul(W.cat.body.m,head));
    const charm=W.cat.charm;
    charm.hide=!starCrew||W.cat.body.hide;
    if(!charm.hide){
        const angle=still?0:.093*Math.sin(t*1.3)+nod*.48;
        set(charm,M.mul(W.cat.body.m,M.mul(M.t(.3,.47+.031*Math.sin(2*t)+.13*nod,-.04),M.rz(angle))));
    }
    (preview??W.port).harbor.step(t,still);
    W.fins.forEach(f => { const [x, z, i] = f.fin, a = t * (.12 + i * .02) + i * 2, r = 9 + i * 2.4, X = x + Math.cos(a) * r, Z = z + Math.sin(a) * r; const dip=clamp((35-Math.hypot(X-boat.x,Z-boat.z))/13,0,1); f.m = M.mul(M.t(X, waveAt(X, Z) - .4-6*dip, Z), M.ry(-a - PI / 2)); });
    for(const p of W.parts){
        if(p.key==='snobs'){
            // Flash the hit jacket only, never the whole island or its neighbours.
            p.flash=p.i==null||still?0:Math.max(0,.62-(elapsed-dialogue.struck[p.i])*4.1);
        }else p.flash=p.key&&flash[p.key]?flash[p.key]*(still?.36:1):0;
    }
    for(const k in flash){
        flash[k]-=dt*1.6;
        if(flash[k]<=0)delete flash[k];
    }
    if(ball){
        const k=(elapsed-ball.start)/ball.d;
        if(still||k>=1){
            impact(ball.key,ball.target);ball=null;W.shot.hide=true;
        }else{
            const p=V.mix(ball.a,ball.to,k);
            p[1]+=Math.sin(k*PI)*V.len(V.sub(ball.to,ball.a))*.12;
            W.shot.hide=false;
            const size=ball.key==='snobs'?.28+.49*k:.7+k*1.4;
            W.shot.m=M.mul(M.t(...p),M.s(size,size,size));
        }
    }
    const c=swell?sternView(boat,swell,portrait()):state==='intro'?introView():focus==='harbor'?harborCamera():
        focus==='shoal'&&shoal?shoal.camera(canvas.width/canvas.height):
        focus==='frog'?piratesView():focus==='yusulga'?views.ship(W.yusul,17,66):
        focus?.startsWith('app:')?views.app(focus.slice(4)):MONS[focus]?views.mon(focus):deck();
    if(!swell&&state==='focus'&&panel.hidden&&focus!=='harbor'&&places[focus]){
        // Pull back along the same sightline. The subject stays centred
        // even with a very narrow portrait viewport.
        const out=pullback();
        if(out&&focus==='shoal')c.eye=V.sub(c.eye,V.mul(c.dir,38*out));
        else if(out){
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
    omen.step(dt,boat,cam,pal,hourKey,still,state==='free'&&!boat.auto,voyageLight.progress);
    omen.breaker=swell?.breaker||0;
    omen.range=swell?.range||0;
    const r=W.me.m;
    cam.up=aboard&&!still?V.norm([r[4]*.18,1,r[6]*.18]):[0,1,0];
    if(dt&&!still){
        if(base.night>.55){
            nextShoot-=dt;
            if(nextShoot<=0&&!meteor&&(!bird||focus==='jelly')){
                meteor=meteorPath(cam,canvas.width/canvas.height,meteorCount++%2===1);
                nextShoot=9+Math.random()*12;
            }
        }
        if(meteor){
            shoot+=dt/1.55;
            if(shoot>=1){shoot=0;meteor=null;}
        }
    }
}
const introView = () => { const k = Math.min(1, t / 9), p = portrait(); const e = p ? [-4 + k * 2, 5.4, 44 - k * 5] : [-10.5 + k * 2.4, 5.2, 35 - k * 4]; return { eye: e, dir: dirOf(p ? .02 : -.04 + k * .02, p ? .1 : .14), fov: p ? 1.02 : .92, ox: 0 }; };
function draw(){
    if(festival)return festival.draw(R,W,still);
    if(walker)return walker.draw(PALETTES[hourKey]);
    if(focus==='shoal'&&shoal){
        const aspect=canvas.width/canvas.height;
        const scene=shoal.frame(R,elapsed,still,aspect,pal,cam);
        R.draw({port:scene.port,shoal:scene,pal:scene.pal,cam,still,t,elapsed,
            signature:!shoal.desk.active&&shoal.done?signature.frame(cam,aspect,t,still,pal.night,scene.pal.L,canvas.clientHeight,true):null,
            giant:[6000,0,6000],go:[0,0],vortex:[6000,6000,1,0],warm:[0,0,1,0],
            ships:[6000,6000,1,0,6000,6000,1,0,6000,6000,1,0],
            shipSizes:[0,29,8,0,0,29,8,0,0,29,8,0],spray:false,lights:[],speed:0});
        updateOverlay();return;
    }
    const h=boat.heading,s=[boat.x,boat.z,Math.cos(h),-Math.sin(h)];
    const z=[hullVisible()?3.7:0,29,8,swell?swell.trail:view==='hidden'?0:clamp(boat.speed/3.8,0,1)];
    for(const o of [W.frog,W.yusul]){
        s.push(o.pos[0],o.pos[2],Math.cos(o.yaw),Math.sin(o.yaw));z.push(...o.size,1);
    }
    const n=pal.lamps;
    const local=p=>M.pt(W.me.m,p).slice(0,3);
    const lights=hullVisible()?[-1,1].map(side=>({p:local([side*2,3.8,-5.4]),r:4,c:[.85*n,.36*n,.14*n]})):[];
    // The chase view starts while the eye is still on deck. Ease the
    // reflected light away as the camera clears the railing.
    if((view==='bow'||view==='chase')&&deckTravel<RAIL){
        const u=1-deckTravel/RAIL,warm=n*u*u*(3-2*u);
        lights.push({p:local([-.35,3.38,-2.4-6*pilotView]),r:4.2,c:[.92*warm,.63*warm,.36*warm]});
    }else if(hullVisible()){
        for(const side of [-1,1])lights.push({p:local([side*2.5,4.8,14.45]),r:6,c:[.94*n,.43*n,.14*n]});
    }
    lights.push({p:[0,8,W.HZ-6],r:120,c:[.6*n,.32*n,.14*n]});
    const harbor=focus==='harbor';
    if(harbor){
        // The panorama is independent of the boat and passing encounters.
        for(let i=0;i<s.length;i+=4){s[i]=s[i+1]=6000;s[i+2]=1;s[i+3]=0;}
        lights.splice(0,lights.length-1);
    }
    if(bird?.finale&&!photo.view&&bird.aspect!==moonAspect()){
        bird=jellyBird(cam,moonAspect(),bird.time,true,innerWidth);
    }
    const showBird=bird&&elapsed>=bird.time&&(bird.finale?focus==='jelly':pal.night>.55&&(!focus||focus==='map'));
    const moonlight=photo.view==='sea'?null:fireflies.frame(W,cam,{
        focus,route:boat.auto,now:elapsed,lamps:tour!==null?journey.lamps:journey.roaming,
        riding:whaleRide,bird,still,lights,travel:deckTravel
    });
    if(ripple){
        ripple.wave[2]=(t-ripple.time)/2.35;
        if(ripple.wave[2]>=1)ripple=null;
    }
    const freeSky=!focus&&!boat.auto&&state==='free';
    if(freeSky&&pendingSky){signature.summon();pendingSky=false;}
    const partingLight=freeSky&&!still&&quietWake?quietWake.frame(t):null;
    if(!partingLight)quietWake=null;
    const shoaling=freeSky?fish?.frame(R,t+(still?.98:0),nav.flow,waveAt):null;
    const aspect=canvas.width/canvas.height;
    const skyLight=freeSky?signature.frame(cam,aspect,t,still,pal.night,pal.L,canvas.clientHeight):
        harbor&&!still&&panel.hidden&&!comparison?harborSky?.frame(cam,aspect,pal.night,W.HZ-cam.eye[2]):null;
    R.draw({shoaling,partingLight,signature:skyLight,
        port:harbor?(preview??W.port):null,omen,giant:harbor?[6000,0,6000]:W.mons.giant.pos,
        marine:harbor?null:voyageLight.marine,
        wake:harbor||view==='hidden'?null:wake,ripple:ripple?.wave,bird:showBird?bird:null,moonlight,still,t,elapsed,cam,pal,go:nav.flow,
        vortex:harbor?[6000,6000,1,0]:W.cast.vortex,ships:s,shipSizes:z,
        strand:!harbor&&Math.hypot(cam.eye[0]-places.snobs.x,cam.eye[2]-places.snobs.z)<160
            ?[places.snobs.x,places.snobs.z,19.1,1]:null,
        lights,warm:[(preview??W.port).harbor.span*.49,W.HZ-30,62,n*.9],meteor,shoot:!still&&pal.night>.3?shoot:0,fade:0,fadeC:[1,1,1],dots:1,
        hull:harbor?null:W.me,
        bowSpeed:swell?swell.trail*1.8:clamp(boat.speed/3.8,0,1.8),
        speed:!still&&!harbor&&!photo.view&&state==='free'?boat.speed:0,
        glides:W.glides,spray:swell?swell.trail>.15:view!=='hidden'&&boat.speed>1});
    updateOverlay();
}
function updateOverlay(){
    helm.update(R,view,name,W,fishUntil>elapsed);speak();
    if(innerHeight<476||root.classList.contains('is-stargazing')){
        root.classList.toggle('is-stargazing',innerHeight<476&&!focus&&!boat.auto&&signature.showing(t));
    }
    if(focus==='root'&&!photo.view){
        const button=card.querySelector('button');
        const status=ball?'장전 중':rootReply()?'대답 듣는 중':still&&flash.root?'명중!':'';
        const label=status||'대포 쏘기';
        if(button.textContent!==label){
            button.textContent=label;
            button.setAttribute('aria-disabled',String(!!status));
        }
    }
    if(revealAt!==null&&!photo.view&&(still||elapsed>=revealAt))showGift();
    if(focus==='snobs'&&!photo.view){
        aim.update(W.cast.people,R.VP,dialogue.target(elapsed,focusT),ball?.target,
            reloading(elapsed,lastIslandHit,still),dialogue.finale(elapsed)>=0,dialogue.hits(elapsed));
    }
}
// Dialogue and deliberate interactions keep their timing even when the
// waves, sky and idle characters are motionless. A photo holds both clocks.
function advanceTime(dt){
    if(festival)return festival.step(dt,still);
    if(photo.view||walker)return;
    elapsed+=dt;
    if(!still)t+=dt;
    // Use visible scene time, including when reduced motion stops the waves.
    if(!continuation.hidden)stopover.step(elapsed,drag||helm.pressing);
    else if(!replay.hidden)finale.step(elapsed,drag||helm.pressing);
    if(fishUntil>=0&&elapsed>=fishUntil){
        fishUntil=-1;fishTap=null;
        fish?.clear();refreshFrame();
    }
    if(bird&&!(bird.finale&&still)&&elapsed-bird.time>=7){
        if(bird.finale&&focus==='jelly')reaction.textContent='다른 해파리도 눌러 보세요.';
        bird=null;refreshFrame();
    }
}
function animating(){
    if(festival)return !still;
    if(walker)return true;
    if(photo.view)return false;
    if(!still)return true;
    if(crossingAt!==null)return true;
    if(state==='free'&&(boat.auto||boat.throttle||boat.turn||boat.speed||yaw||boat.targetHeading!==null||helm.holdingTurn||helm.steer()))return true;
    return !!ball||dialogue.finale(elapsed)>=0||Object.keys(flash).length>0;
}
let slow=16.7,n=0,raf=0,resizeAfter=0;
function loop(ms){
    if(writing||guide.open||document.hidden||browser.active||R.retired)return;
    const raw=ms-last,dt=clamp(raw/1000,0,.066);
    // Read the completed pick buffer just once when the pointer settles.
    // Taps and clicks always use hitAt immediately.
    if(hot&&ms>=hoverAfter){hover();hot=0;}
    last=ms;
    advanceTime(dt);
    const moving=animating();
    // Leave a settled frame on screen while still updating dialogue,
    // control labels and focus without issuing any WebGL draw calls.
    if(!moving&&!frameDirty&&zoomGoal===zoom&&!helm.panning){
        if(!festival&&!photo.view)updateOverlay();
        raf=requestAnimationFrame(loop);return;
    }
    step(dt);draw();
    frameDirty=moving;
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
async function loadWorld(){
    const fonts=Promise.allSettled(['700 40px "Gmarket Sans"','600 20px Pretendard'].map(x=>document.fonts.load(x,'팀혁')));
    const stage=root.dataset.harborTier;
    const rank=/^\d+$/.test(stage)&&stages[Number(stage)]?Number(stage):harborTier();
    [portRank]=await Promise.all([rank,Promise.race([fonts,new Promise(r=>setTimeout(r,600))])]);
    if(R.g.isContextLost())throw Error('WebGL unavailable at startup');
    // Let the boarding screen paint and its directory link respond while
    // building the meshes. Background tabs may have their timers suspended.
    const scene=buildScene();
    let batch=performance.now();
    while(!scene.next().done){
        if(document.hidden||performance.now()-batch<10)continue;
        if(globalThis.scheduler?.yield)await scheduler.yield();
        else await new Promise(resolve=>setTimeout(resolve,0));
        if(R.g.isContextLost())throw Error('WebGL unavailable during boarding');
        batch=performance.now();
    }
}
export async function start(){
    const small=Math.min(screen.width,screen.height)<700;
    R=new Renderer(canvas,{small,defer:true});
    // Meshes and lettering do not need linked shader programs. Wait for
    // both before the first draw or accepting input on the voyage.
    await Promise.all([R.ready,loadWorld()]);
    if(R.g.isContextLost())throw Error('WebGL unavailable at startup');
    R.stormReady.then(refreshFrame);
    const initialScale=qs.has('skip')||still ? .94 : .84;
    R.scale=qs.has('debug')&&+qs.get('scale')?clamp(+qs.get('scale'),.58,1.15):(small?initialScale:1);
    const moonlight=qs.get('tour')==='moonlight'&&!qs.has('harbor');
    if(Object.hasOwn(NEXT_SKY,qs.get('sky')))hourKey=qs.get('sky');
    else if(moonlight)hourKey='night';
    nav=voyage(places,still);boat=nav.boat;
    try { sound.set(localStorage.getItem('sea.sound')!=='off'); } catch {}
    browser=directory(root,dismissDirectory,LIST);
    photo=cameraTools(root,canvas,{
        meta:()=>({place:focus&&focus!=='map'?focus:tour!==null?'tour':'sea',paths:skyNotes.read(),badges:stamps.read()}),
        close:release,sky:nextSky,reset:id=>{center();deckTravel=id==='chase'?1:0;},
        zoom:k=>zoomTo(zoomGoal*k),
        paint:()=>{
            if(R.retired||R.g.isContextLost())throw Error('WebGL unavailable');
            // Resolve a still at canvas resolution even on a slow device.
            // The next live draw reuses the adaptive preview scale.
            const scale=R.scale;
            try{
                R.scale=Math.max(1,scale);
                step(0);draw();
                if(R.g.isContextLost())throw Error('Capture interrupted');
            }finally{R.scale=scale;}
        }
    });
    helm=controls(root,boat,{
        photo:takePhoto,camera:()=>photo.view,canShoot:()=>!festival&&!walker&&!guide.open&&!R.retired&&panel.hidden,
        name,touch,skip,release,takeOver,canZoom,stepZoom,sky:nextSky,
        center:()=>{steering=false;nav.face(null);center();},
        enabled:()=>state==='free'&&!browser.active&&!guide.open&&!R.retired,
        activity:linger,
        // A cruise can start from rest and pause at each destination.
        canFade:()=>!photo.view&&!drag&&(atMoonStop()||
            (state==='free'&&!launch&&(!!boat.auto||steering&&boat.throttle))),
        audible:()=>sound.on,
        sound:()=>{
            sound.unlock();sound.set(!sound.on);
            if(!sound.on)silence();
            else if(SAYS[focus])voices.warm(sound.voice(),focus);
            try { localStorage.setItem('sea.sound',sound.on?'on':'off'); } catch {}
            return sound.on;
        }
    });
    skyButtons(root,hourKey,NEXT_SKY[hourKey]);
    buildSays();bind();
    writing=!!document.querySelector('#cheer-letter[open]');
    if(writing)sound.pause(true);
    fetch('assets/data/insta.json?v=20261229').then(r=>r.json()).then(d=>{
        board=d;W.drawBoard(d);refreshFrame();if(focus==='board')boardPanel(d);
    }).catch(()=>{boardFailed=true;if(focus==='board')$('.sea__line').textContent='성과판을 불러오지 못했어요.';});
    if(!qs.has('intro')||qs.has('skip')||qs.has('harbor')||still||moonlight)enter(moonlight);
    if(qs.has('harbor'))touch('harbor');
    else if(moonlight)beginMoonlight();
    step(0);
    if(!document.hidden)draw();
    root.classList.add('is-ready');
    syncPlayback();
    if(qs.get('harbor')==='walk'&&!writing)land();
    if(qs.get('harbor')==='guide'&&!writing)$('.harbor-info').click();
    if(qs.has('debug'))window.__sea={
        get R(){return R;},get W(){return W;},
        cam,touch,release,enter,nextSky,boat,places,sail,skip,
        get marine(){return voyageLight.marine;},get omen(){return omen;},get walk(){return walker?.player;},get state(){return state;},get focus(){return focus;},get view(){return view;},
        look(y,p){yaw=y;pitch=p;},fps:()=>1000/slow,set zoom(v){zoomTo(v);zoom=zoomGoal;},
        advance(dt){cancelAnimationFrame(raf);if(!dt)step(0);while(dt>0){const d=Math.min(dt,1/60);advanceTime(d);step(d);dt-=d;}draw();}
    };
}
