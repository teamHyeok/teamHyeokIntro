import { M, V } from './geom.js';
import { passage, outsideDoor } from './walk-door.js?v=tides1';
import { activities, workshops, atExhibit } from './try-hall.js?v=quiet1';
import { townPlan, doorInView, harbourChart } from './walk-map.js?v=tides1';
import { buildTown, rebuildTown } from './walk-town.js?v=tides1';
import { beacon } from './beacon.js?v=tides1';
import { lighthouse } from './walk-lens.js?v=quiet1';

const {sin,cos,atan2,hypot,PI}=Math;
const delta=a=>atan2(sin(a),cos(a));
const distance=(a,b)=>hypot(a.x-b.x,a.z-b.z);
const limit=(v,m)=>Math.max(-m,Math.min(m,v));
const icons={
    paw:'M6 15q6-9 12 0c4 6-1 7-6 5-5 2-10 1-6-5ZM10 6a2 2.7 0 1 1-4 0 2 2.7 0 1 1 4 0M18 6a2 2.7 0 1 1-4 0 2 2.7 0 1 1 4 0M5 11a1.7 2 0 1 1-3.4 0 1.7 2 0 1 1 3.4 0M22.4 11a1.7 2 0 1 1-3.4 0 1.7 2 0 1 1 3.4 0',
    key:'M12 15a5 5 0 1 1-5-5 5 5 0 0 1 5 5ZM11 12l9-9m-2 2 3 3m-6 0 3 3',
    lens:'M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0ZM12 5l1.5 5.5L19 12l-5.5 1.5L12 19l-1.5-5.5L5 12l5.5-1.5Z',
    door:'M3 21h18M5 21V4h12v17M6 4l8-2v20l-8-1M11 12v1M18 12h5m-2-2 2 2-2 2',
    ship:'M12 2v12M12 4L5 12h7M15 6l4 6h-4M2 15h20l-4 5H6z',
    sun:'M12 1v2m0 18v2M1 12h2m18 0h2M4 4l1.5 1.5m13 13L20 20M4 20l1.5-1.5m13-13L20 4M17 12a5 5 0 1 1-10 0 5 5 0 1 1 10 0',
    map:'M2 5l7-2 6 2 7-2v16l-7 2-6-2-7 2zM9 3v16m6-14v16',
    close:'M5 5l14 14M5 19L19 5',
    frame:'M3 9V4h5m8 0h5v5M3 15v5h5m8 0h5v-5',
    sound:'M2 9h5l5-5v16l-5-5H2zM16 8q4 4 0 8m3-11q6 7 0 14',
    mute:'M2 9h5l5-5v16l-5-5H2zM16 9l6 6m0-6-6 6',
    back:'M14 5l-7 7 7 7'
};
const icon=k=>'<svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linejoin="round" stroke-linecap="round" aria-hidden="true"><path d="'+icons[k]+'"/></svg>';
function chart(ui,plan,walkTo,reset,visitPlace){
    const dialog=ui.querySelector('dialog');
    const list=dialog.querySelector('.walk-shops'),places=dialog.querySelector('.walk-places');
    const svg=dialog.querySelector('.walk-chart');
    const clue=dialog.querySelector('.walk-clue');
    clue.onclick=()=>{
        dialog.close();
        visitPlace(beacon.key?'lighthouse':'ppallae-mystery');
    };
    const plot=harbourChart(svg,plan);
    const laundryDoor=plan.shops.find(s=>s.entries.some(a=>a.slug==='ppallae-mystery'))?.door;
    const destination=()=>beacon.beam?null:beacon.key?plan.lighthouse:laundryDoor;
    let previous;
    const go=(where,label)=>{dialog.close();walkTo(where,label);};
    svg.onclick=e=>{
        const p=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse());
        const pt={x:p.x,z:p.y};
        const pin=destination();
        if(pin&&distance(pin,pt)<3.5)return clue.click();
        if(distance(plan.consoleAt,pt)<(pin===plan.lighthouse?3.5:2))return go(plan.lighthouse,plan.lighthouse.name);
        const shop=plan.shops.find(s=>Math.abs(s.x-p.x)<3&&Math.abs(s.z-1.5*s.face-p.y)<1.6);
        const target=plan.places.find(item=>distance(item,pt)<1.9);
        if(shop?.app)return go({...shop.door,enter:shop,app:shop.app},shop.app.name);
        if(target)return go(target,target.name);
        if(plan.free(p.x,p.y))go(pt);
    };
    function choice(parent,label,to,app){
        const b=document.createElement('button');
        if(to===plan.lighthouse)b.className='walk-beacon';
        if(app){b.dataset.shop=app.slug;b.dataset.name=app.name;}
        if(app?.icon){
            const img=document.createElement('img');img.src=app.icon;img.alt='';b.append(img);
        }
        if(app&&activities[app.slug]){
            const text=document.createElement('span'),sub=document.createElement('small');
            sub.textContent=activities[app.slug].title;
            text.append(label,sub);b.append(text);
        }else b.append(label);
        b.onclick=()=>go({...to,app},label);parent.append(b);
    }
    for(const p of plan.places)choice(places,p.name,p);
    if(!plan.places.includes(plan.lighthouse))choice(places,plan.lighthouse.name,plan.lighthouse);
    for(const s of plan.shops)for(const app of s.entries)choice(list,app.name,{...s.door,enter:s},app);
    dialog.querySelector('button').onclick=()=>dialog.close();
    dialog.oncancel=e=>{e.preventDefault();dialog.close();};
    dialog.onkeydown=e=>e.stopPropagation();
    dialog.onclick=e=>{if(e.target===dialog)dialog.close();};
    return player=>{
        reset();
        clue.hidden=beacon.beam;
        dialog.querySelector('.walk-beacon').textContent=beacon.beam?'등대 산책길 · 별빛 여울':'등대 산책길';
        clue.querySelector('span').textContent=beacon.key?(plan.keyUsed?'렌즈 맞추기':'등대 창고 열기'):'잠긴 등대 창고';
        clue.querySelector('small').textContent=beacon.key?'등대 산책길로 걷기':'심야 빨래방에서 열쇠 찾기';
        const next=destination();
        plot(player,next);
        dialog.showModal();
        if(next!==previous)dialog.querySelector('.walk-pages').scrollTop=0;
        previous=next;
    };
}

export async function walk({root,R,W,apps,still,sky,sound,open,leave,enabled,current,shopSlug,outdoorSky,onBeaconSail}){
    const plan=townPlan(W.harbor.tier,apps);
    let world=await buildTown(R,W,plan);
    if(current&&!current()){world.dispose();return null;}
    const ui=document.createElement('div');ui.className='walk-ui';
    ui.innerHTML=`
        <div class="walk-look" tabindex="-1"></div>
        <div class="walk-left">
            <button class="walk-out" aria-label="항구 전경으로 돌아가기">${icon('back')}</button>
            <button class="walk-about" hidden>소개</button>
            <button class="walk-home">${icon('ship')}배로</button>
        </div>
        <strong class="walk-name"></strong>
        <div class="walk-right">
            <button class="walk-sound"></button>
            <button class="walk-sky" aria-label="시간대 바꾸기">${icon('sun')}</button>
            <button class="walk-map" aria-haspopup="dialog">${icon('map')}지도</button>
        </div>
        <div class="walk-stick" aria-hidden="true"><i></i></div>
        <button class="walk-clean" aria-label="풍경만 보기">${icon('frame')}</button>
        <div class="walk-tip" role="status"></div>
        <button class="walk-use" hidden></button>
        <button class="walk-pet" aria-label="고양이 쓰다듬기" aria-keyshortcuts="P" title="고양이 쓰다듬기 (P)" hidden>${icon('paw')}쓰다듬기</button>
        <dialog aria-label="항구 산책 지도">
            <section><header><strong>산책 지도</strong><button aria-label="지도 닫기">${icon('close')}</button></header>
                <div class="walk-pages"><div>
                    <p>가게를 고르면 자동으로 걸어가요. 안에서 금빛 버튼을 눌러 체험해 보세요.</p>
                    <button class="walk-clue" hidden>${icon('key')}<span></span><small></small></button>
                    <svg class="walk-chart" role="img" aria-label="내 위치와 산책길"></svg>
                    <div class="walk-places"></div>
                </div><div><h3>상점 골목</h3><div class="walk-shops"></div></div></div>
            </section>
        </dialog>`;
    const $=s=>ui.querySelector(s), look=$('.walk-look'),stick=$('.walk-stick'),tip=$('.walk-tip');
    const action=$('.walk-use'),stroke=$('.walk-pet'),name=$('.walk-name'),map=$('dialog');
    const player={x:0,z:14.94,yaw:0,pitch:.104};
    const keys=new Set(),events=new AbortController();
    const door=passage(R,world,player,sound,still,room=>{
        reset();stop();bob=0;
        ui.classList.remove('walk-crossing');
        ui.classList.toggle('walk-inside',!!room);
        if(room)outdoorSky()?.clear();
        $('.walk-about').hidden=!room;
        // On narrow screens bring the piano into view beside the canvas.
        if(room?.app.slug==='yesulgadeul'&&innerWidth/innerHeight<.72){
            turn={yaw:.235,pitch:.005};
        }
        $('.walk-out').innerHTML=icon('back')+(room?'골목으로':'');
        $('.walk-out').setAttribute('aria-label',room?'골목으로 나가기':'항구 전경으로 돌아가기');
        nearby();
    });
    function area(){return door.room?.plan??plan;}
    function exitRoom(done){walkTo({...outsideDoor,done},'출구');}
    function enterShop(s,app=s.app){
        walkTo({...s.door,enter:s,app},app.name);
    }
    function info(){
        reset();stop();
        open(door.room.app.page,$('.walk-about'));
    }
    function cross(to){
        reset();stop();use('');say('');
        ui.classList.add('walk-crossing');
        try{door.start(to);}
        catch(error){
            ui.classList.remove('walk-crossing');
            console.error(error);say('문을 열지 못했어요. 다시 시도해 주세요.');
        }
    }
    let crossing=still?0:1;
    let time=0,pace=0,stride=0,bob=0,seat,restore,drag,thumb,side=0,forward=0;
    let course,turn,timeout,peek=false,actionFn,eye,quiet=0,lastPet=-5;
    const say=msg=>{
        clearTimeout(timeout);tip.textContent=msg;
        timeout=setTimeout(()=>{tip.textContent='';},4900);
    };
    function releaseStick(){
        thumb=null;side=forward=0;
        stick.classList.remove('walk-gripped');
        stick.firstChild.style.transform='';
    }
    function reset(){
        keys.clear();drag=null;releaseStick();
    }
    function stop(){course=turn=null;}
    function stand(){
        if(!seat)return;
        stroke.hidden=true;
        seat=null;Object.assign(player,restore);
    }
    function sit(b){
        reset();stop();restore={...player};seat=b;
        const cocoa=plan.cocoa&&b===plan.benches[1];
        Object.assign(player,{x:b.x,z:b.z+.04,yaw:atan2(-5.2-b.x,b.z-20),pitch:cocoa?(innerWidth<innerHeight?.015:.104):.165});
        stroke.hidden=!cocoa;
        say(cocoa?'':'드래그해서 바다를 둘러보세요');
    }
    function pet(){
        if(!plan.cocoa||seat!==plan.benches[1]||time-lastPet<3)return;
        lastPet=time;
        say('');
        sound.play('meow');
    }
    function walkTo(to,label){
        crossing=0;stand();reset();stop();say('');
        const path=area().route(player,to);
        if(!path.length)return say('골목이나 길 위를 눌러 주세요');
        course={path,to,label,freeLook:false};
    }
    let suggestedDoor=null;
    function use(label,fn,shopName='',glyph='door'){
        if(action.dataset.point!==glyph)action.dataset.point=glyph;
        if(shopName){
            if(action.dataset.door!==shopName||action.dataset.label!==label){
                action.dataset.label=label;
                action.dataset.door=shopName;
                action.setAttribute('aria-keyshortcuts','E');
                action.innerHTML='<span class="walk-knob">'+icon(glyph)+'</span><span class="walk-door-copy"><small></small><strong></strong></span>';
                action.querySelector('small').textContent=shopName+' ';
                action.querySelector('strong').textContent=label;
            }
        }else{
            suggestedDoor=null;
            if(action.dataset.door){
                delete action.dataset.door;
                delete action.dataset.label;
                action.removeAttribute('aria-keyshortcuts');
            }
            if(action.textContent!==label)action.textContent=label;
        }
        if(action.hidden!==!label)action.hidden=!label;
        actionFn=fn;
    }
    function muted(){
        const b=$('.walk-sound');
        b.innerHTML=icon(sound.on?'sound':'mute');
        b.setAttribute('aria-label',sound.on?'소리 끄기':'소리 켜기');
    }
    function clean(){
        peek=!peek;ui.classList.toggle('walk-bare',peek);
        $('.walk-clean').setAttribute('aria-label',peek?'조작 표시하기':'풍경만 보기');
    }
    function guideTo(to,label){
        if(door.room){
            if(to.app===door.room.app)return;
            exitRoom(()=>walkTo(to,label));
        }else walkTo(to,label);
    }
    function syncLight(){plan.signal=beacon.beam?2:beacon.key?1:0;}
    function visitPlace(where){
        syncLight();
        const point=where==='lighthouse'?plan.lighthouse:where==='fountain'?plan.places[3]:where==='bench'?plan.places[1]:null;
        if(point)return guideTo(point,point.name);
        const shop=plan.shops.find(s=>s.entries.some(a=>a.slug===where));
        if(!shop)return;
        const app=shop.entries.find(a=>a.slug===where);
        if(app===door.room?.app)return play();
        if(where==='sowa-filter')hall.frameFlowers();
        guideTo({...shop.door,enter:shop,app},app.name);
    }
    const chartDialog=chart(ui,plan,guideTo,reset,visitPlace);
    const hall=workshops({ui,sound,icon,still,capture,visitPlace,setFlowers:n=>plan.flowers=n,setCocoa:on=>plan.cocoa=on});
    const lens=lighthouse({ui,sound,findLaundry:()=>visitPlace('ppallae-mystery'),onLight:syncLight,sail:onBeaconSail});
    syncLight();
    on('storage',syncLight);
    $('.try-hall').addEventListener('close',syncLight);
    function inspectLens(){
        reset();stop();say('');
        syncLight();
        if(plan.signal===1)plan.keyUsed=true;
        lens.open();
    }
    function play(hotspot){
        reset();stop();say('');
        hall.start(door.room.app,hotspot);
    }
    $('.walk-about').onclick=info;
    function showMap(){
        if(!door.moving)chartDialog(door.shop?.door??(seat?restore:player));
    }
    $('.walk-map').onclick=showMap;
    $('.walk-out').onclick=()=>door.room?exitRoom():leave(false);
    $('.walk-home').onclick=()=>leave(true);
    $('.walk-sky').onclick=sky;
    $('.walk-sound').onclick=()=>{root.querySelector('.sea__sound').click();muted();};
    $('.walk-clean').onclick=clean;
    action.onclick=()=>actionFn?.();
    stroke.onclick=pet;
    muted();
    function district(){
        const {x,z}=player;
        if(door.room)return door.room.name;
        if(seat)return '바다 벤치';
        if(z>6.59)return '달빛 부두';
        const landmark=plan.places.find(p=>distance(player,p)<1.56);
        if(landmark&&!landmark.seat)return landmark.name;
        if(x>16&&z<-5&&plan.tier>=4)return '관람차 길';
        if(z<-23&&Math.abs(x)>plan.width-12)return '꽃등 회랑';
        if(z<-26)return '시계탑 정원';
        if(z<-18)return '분수 광장';
        if(z<0)return '등불 골목';
        return '바닷가 상점길';
    }
    function nearby(){
        const here=district();
        if(name.textContent!==here)name.textContent=here;
        if(seat)return use('일어나기',stand);
        if(course)return use((course.label?course.label+'  ·  ':'')+'걷기 멈추기',stop);
        if(door.room){
            if(Math.abs(player.x)<1.36&&player.z>1.34&&cos(player.yaw)<-.62)
                return use('문 열고 나가기',()=>exitRoom(),'상점 골목');
            const game=activities[door.room.app.slug];
            return game?use(game.title,()=>play()):use(door.room.app.name+' 소개',info);
        }
        const d=distance(player,plan.consoleAt);
        if(d<4.2&&((plan.consoleAt.x-player.x)*sin(player.yaw)+(player.z-plan.consoleAt.z)*cos(player.yaw)>.51*d)){
            const locked=plan.signal===1&&!plan.keyUsed;
            const label=['잠긴 창고 살펴보기',locked?'황동 열쇠로 열기':'렌즈 맞추기','별빛 여울 보기'][plan.signal];
            return use(label,inspectLens,'등대 산책길',locked?'key':'lens');
        }
        if(Math.abs(player.x)<1.6&&distance(player,plan.fountain)<5.8&&cos(player.yaw)>.62){
            return plan.flowers?use('꽃 엽서 찍으러 가기',()=>visitPlace('sowa-filter'),'','flower'):
                use('습관 정원에 꽃 심기',()=>visitPlace('dare30'),'','flower');
        }
        const bench=plan.benches.find(b=>distance(b,player)<2.55);
        const s=doorInView(plan.shops,player,suggestedDoor);
        // Leave the bench available when looking at it from the waterfront.
        const facingBench=bench&&(bench.x-player.x)*sin(player.yaw)+(player.z-bench.z)*cos(player.yaw)>=.66*distance(player,bench);
        if(s&&(!facingBench||Math.abs(player.z-s.z)<4.31)){
            suggestedDoor=s;
            return use('문 열기',()=>enterShop(s),s.app.name);
        }
        if(bench)return use('벤치에 앉기',()=>sit(bench));
        if(player.z>10&&cos(player.yaw)<.46&&sin(player.yaw)<-.2)return use('배에 오르기',()=>leave(true));
        use('');
    }
    function tap(e){
        if(R.retired)return;
        if(peek)return clean();
        const hit=R.pick(e.clientX,e.clientY,3);
        if(seat){
            if(hit===49)pet();
            return;
        }
        const id=hit===49?42:hit;
        if(door.room){
            if(id===91)return exitRoom();
            if(id===92)return info();
        }
        const entrance=plan.shops[id-61];
        if(entrance?.app)return enterShop(entrance);
        if(id>=45&&id<=47){
            if(quiet<31){sound.play('meow');quiet=33;}
            return;
        }
        const s=plan.shops[id-1];
        if(s){
            if(distance(s,player)<5.4&&s.app)return enterShop(s);
            return walkTo(s.stop,s.app?.name);
        }
        const bench=plan.benches[id-41];
        if(bench)return distance(bench,player)<2.65?sit(bench):walkTo({...bench.stop,seat:bench},'바다 벤치');
        if(id===43)return walkTo({...plan.places[0],yaw:-1.9,pitch:.24},'내 배');
        if(id===44)return walkTo(plan.places[3],'분수 광장');
        if(id===48)return distance(player,plan.consoleAt)<4.2?inspectLens():visitPlace('lighthouse');
        const r=look.getBoundingClientRect();
        const p=M.pt(M.inv(R.VP),[2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height,.2]);
        const ray=V.sub(p,eye);
        if(door.room&&(id===93||!id)){
            const spot=door.room.inspect(eye,ray);
            if(spot){
                const hotspot=atExhibit(door.room.app.slug,spot.hit);
                if(hotspot)return play(hotspot);
                // A second tap from right beside an exhibit starts the activity.
                if(id===93&&hypot(player.x-spot.hit[0],player.z-spot.hit[2])<1.91&&activities[door.room.app.slug])return play();
                return walkTo(spot);
            }
        }
        if(ray[1]>=0||id===93)return;
        const [x,,z]=V.add(eye,V.mul(ray,(1.5-eye[1])/ray[1]));
        if(area().free(x,z))walkTo({x,z});
        else if(course)stop();
    }

    look.onpointerdown=e=>{
        if(door.moving||drag||e.button!==0)return;
        crossing=0;drag={id:e.pointerId,x:e.clientX,y:e.clientY,total:0};
        look.setPointerCapture(e.pointerId);
    };
    look.onpointermove=e=>{
        if(drag?.id!==e.pointerId)return;
        const right=e.clientX-drag.x,up=drag.y-e.clientY;
        drag.total+=hypot(right,up);drag.x=e.clientX;drag.y=e.clientY;
        if(drag.total<5)return;
        if(course)course.freeLook=true;
        turn=null;
        const k=Math.min(.006,2.5/Math.min(look.clientHeight,look.clientWidth));
        player.yaw=delta(player.yaw+right*k);
        player.pitch=limit(player.pitch+up*k*.76,1.22);
    };
    look.onpointerup=e=>{
        if(drag?.id!==e.pointerId)return;
        if(drag.total<6)tap(e);
        drag=null;
    };
    look.onpointercancel=look.onlostpointercapture=e=>{if(e.pointerId===drag?.id)drag=null;};
    stick.onpointerdown=e=>{
        if(door.moving||thumb!=null)return;
        // Standing up must not move the centre out from under a held thumb.
        if(!stroke.hidden)stick.classList.add('walk-gripped');
        thumb=e.pointerId;stick.setPointerCapture(thumb);stick.onpointermove(e);
    };
    stick.onpointermove=e=>{
        if(e.pointerId!==thumb)return;
        const r=stick.getBoundingClientRect(),x=e.clientX-r.left-r.width/2,y=e.clientY-r.top-r.height/2;
        const d=Math.max(r.width*.35,hypot(x,y));
        side=x/d;forward=-y/d;
        stick.firstChild.style.transform='translate('+side*r.width*.29+'px,'+(-forward*r.width*.29)+'px)';
    };
    stick.onlostpointercapture=stick.onpointerup=stick.onpointercancel=e=>{
        if(e.pointerId===thumb)releaseStick();
    };
    function on(type,fn){window.addEventListener(type,fn,{signal:events.signal});}
    on('blur',reset);
    on('keyup',e=>keys.delete(e.code));
    on('keydown',e=>{
        if(!enabled()||door.moving||map.open||hall.active||lens.active||e.ctrlKey||e.altKey||e.metaKey||e.isComposing)return;
        if(e.code==='KeyM'&&!e.repeat)return showMap();
        if(e.code==='KeyE'&&!e.repeat)return actionFn?.();
        if(e.code==='KeyP'&&!e.repeat)return pet();
        if(/^Key[WASD]$|^Arrow|^Shift/.test(e.code)){keys.add(e.code);e.preventDefault();}
    });
    const key=k=>Number(keys.has(k));
    function face(yaw,pitch,dt){
        const da=delta(yaw-player.yaw),dp=pitch-player.pitch;
        const a=still?1:1-Math.exp(-dt*6.5);
        player.yaw=delta(player.yaw+limit(da*a,still?PI:dt*3));
        player.pitch+=dp*a;
        if(Math.abs(da)+Math.abs(dp)<.012)turn=null;
    }
    function step(dt){
        if(map.open||hall.active||lens.active)return;
        time+=dt;
        if(plan.cocoa){
            const age=time-lastPet;
            plan.wake=age>=3?0:still?1:Math.min(1,age/.24,(3-age)/.45);
        }
        if(door.moving){door.step(dt);return;}
        if(crossing>0){
            const old=crossing;
            crossing=Math.max(0,crossing-dt/2.15);
            if(Math.floor(crossing*4.4)!==Math.floor(old*4.4))sound.play('plank');
        }
        if(!still&&!crossing&&!door.room&&enabled())outdoorSky()?.step(dt);
        const x=side+key('KeyD')-key('KeyA'),z=forward+key('KeyW')-key('KeyS')+key('ArrowUp')-key('ArrowDown');
        const spin=key('ArrowRight')-key('ArrowLeft');
        const len=hypot(x,z);
        if(len>.095||spin){
            crossing=0;
            if(len>.095)stand();
            stop();player.yaw=delta(player.yaw+spin*dt*1.55);
        }
        const before={x:player.x,z:player.z};
        if(len>.095){
            const v=(key('ShiftLeft')||key('ShiftRight')?3.85:2.04)*dt/Math.max(1,len);
            area().move(player,(sin(player.yaw)*z+cos(player.yaw)*x)*v,(sin(player.yaw)*x-cos(player.yaw)*z)*v);
        }else if(course){
            const {path,to,freeLook}=course;
            const pt=path[0],dx=pt.x-player.x,dz=pt.z-player.z,d=hypot(dx,dz);
            if(!freeLook&&d>.12)face(atan2(dx,-dz),.012,dt);
            const v=Math.min(1,dt*2.62/Math.max(.001,d));
            area().move(player,dx*v,dz*v);
            if(distance(pt,player)<.05){
                player.x=pt.x;player.z=pt.z;
                if(path.shift()===to){
                    course=null;
                    if(to.enter||to.exit)return cross(to);
                    if(to.seat)sit(to.seat);
                    else if(to.yaw!=null)turn={yaw:to.yaw,pitch:to.pitch??.07};
                }
            // A partial frame may itself request less movement than the
            // collision tolerance. Only stop for a blocked, measurable step.
            }else if(d*v>.00001&&distance(before,player)<.00001)stop();
        }else if(turn)face(turn.yaw,turn.pitch,dt);
        const walked=distance(before,player);
        if(walked<.45){
            pace+=walked;stride+=walked;
            if(stride>.86){stride%=.86;sound.play(player.z>7||door.room?'plank':'step');}
        }
        bob+=((walked>.0001&&!still ? .025 : 0)-bob)*(1-Math.exp(-dt*12));
        quiet-=dt;
        if(!door.room&&quiet<=0&&Math.abs(player.z-5.25)<1.25&&Math.abs(player.x)<2.6){
            sound.play('meow');quiet=33;
        }
        nearby();
    }
    const ships=Array(3).fill([6000,6000,1,0]).flat(),shipSizes=Array(3).fill([3.7,29,8,0]).flat();
    // WebGL doesn't preserve the framebuffer. Copy during the same task,
    // only on request, and restore the player's view after a location shot.
    let palette;
    function capture(view){
        const canvas=document.createElement('canvas');
        const scale=Math.min(1,1024/Math.max(R.c.width,R.c.height));
        canvas.width=Math.round(R.c.width*scale);canvas.height=Math.round(R.c.height*scale);
        draw(palette,view??{});
        canvas.getContext('2d').drawImage(R.c,0,0,canvas.width,canvas.height);
        if(view)draw(palette,{});
        return canvas;
    }
    function draw(base,shot){
        if(R.retired||(!shot&&(map.open||hall.active||lens.active)))return;
        palette=base;
        if(shot?.eye)return render(world,shot.eye,shot.yaw,shot.pitch);
        if(door.moving)return door.draw(render);
        let {x,z,yaw,pitch}=player;
        // Step across the gangplank before looking up the street. Inputs
        // skip the landing, so steering never fights the camera.
        const u=crossing*crossing*(3-2*crossing);
        x-=3.46*u;z+=.29*u;
        yaw+=1.09*u;pitch-=.29*u;
        eye=[x,1.5+(seat?1.23:1.64)+bob*sin(pace*7.3)+.32*u+.025*sin(26*crossing),z];
        render(door.room??world,eye,yaw,pitch);
        function render(scene,eye,yaw,pitch,preview=null,clip=0){
            const indoor=scene!==world;
            const tall=innerWidth<innerHeight;
            const cam={eye,dir:[sin(yaw)*cos(pitch),sin(pitch),-cos(yaw)*cos(pitch)],fov:tall?1.435:1.055};
            if(shot?.square)cam.fov=2*Math.atan(Math.tan(shot.square/2)*Math.max(1,R.c.height/R.c.width));
            else if(!tall&&seat===plan.benches[1]&&plan.cocoa)cam.fov+=.13;
            // Frame both the dial and the top of the lighthouse as the
            // player turns west at the end of the lane.
            if(!indoor&&!shot&&yaw<0){
                const approach=Math.max(0,1-hypot(eye[0]-plan.lighthouse.x,eye[2]-plan.lighthouse.z)/5);
                cam.fov+=approach*sin(yaw)**4*(tall?.19:.4);
            }
            const pal={...base,L:V.norm([.48,.7,.36]),fog:.014,sea:.43,moonR:base.night ? .12 : .068,
                shade:base.night?[.55,.49,.75]:base.shade,sun:base.night>1?[.69,.76,1]:base.sun};
            const t=still?0:time;
            if(indoor){
                pal.fog=.006;
                pal.shade=[.64,.55,.73];pal.sun=[1,.91,.86];
            }
            scene.animate(t,eye,course?.path[0]);
            const skyLight=!still&&!crossing&&!indoor&&!door.moving&&!shot&&enabled()
                ?outdoorSky()?.frame(cam,R.c.width/R.c.height,pal.night):null;
            R.draw({walk:true,indoor,preview,clip,signature:skyLight,port:scene,street:scene.street,cam,still,pal,t,go:[0,0],giant:[6000,0,6000],
                vortex:[6000,6000,1,0],lights:scene.lights,warm:[0,12,30,.87],ships,shipSizes,spray:false,dots:0});
        }
    }
    function back(){
        if(lens.active)lens.close();
        else if(hall.active)hall.close();
        else if(map.open)map.close();
        else if(peek)clean();
        else if(seat)stand();
        else if(door.moving)door.skip();
        else if(course)stop();
        else if(door.room)exitRoom();
        else return false;
        return true;
    }
    function dispose(){
        lens.close();hall.close();events.abort();clearTimeout(timeout);ui.remove();door.dispose();world.dispose();
    }
    root.append(ui);
    look.focus({preventScroll:true});
    const destination=plan.shops.find(s=>s.entries.some(a=>a.slug===shopSlug));
    if(destination){
        crossing=0;
        Object.assign(player,destination.door,{pitch:0});
        enterShop(destination,destination.entries.find(a=>a.slug===shopSlug));
    }else say(matchMedia('(pointer:coarse)').matches?'왼쪽 원으로 걷고, 화면을 끌어 둘러보세요':'WASD로 걷기  ·  드래그로 둘러보기  ·  E로 상호작용');
    function rebuild(renderer,scene){
        reset();
        R=renderer;W=scene;
        world=rebuildTown(R,W,plan);
        door.rebuild(R,world);
        // Repaint the background even when a dialog has paused walking.
        draw(palette,{});
    }
    function setMotion(reduce){
        still=reduce;door.setMotion(reduce);
        if(reduce)crossing=bob=0;
    }
    return {player,back,dispose,draw,step,rebuild,setMotion};
}
