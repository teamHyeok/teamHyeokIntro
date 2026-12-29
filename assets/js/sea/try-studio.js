// Studio negatives live only as long as the open dialog. Location buttons
// sample the WebGL scene once, then every preview works from that snapshot.
const views=[
    ['항구',{eye:[0,3.3,10],yaw:0,pitch:.07}],
    ['분수',{eye:[0,2.92,-16.85],yaw:0,pitch:.062}],
    ['범선',{eye:[0,3.1,14],yaw:-1.9,pitch:0}],
    ['실내',undefined],
    ['벤치',{eye:[8,2.73,5.31],yaw:-2.41,pitch:.166,square:.99}]
];
const action=(id,text,cls='')=>`<button type="button" class="${cls}" data-ts="${id}">${text}</button>`;
const choices=(names,group)=>`<div class="ts-pills" role="group" aria-label="${group}">${names.map((n,i)=>action(i,n)).join('')}</div>`;
const places=cocoa=>choices((cocoa?views:views.slice(0,-1)).map(v=>v[0]),'촬영 장소');
const message='<div class="ts-status" role="status"></div>';
const canvas=(w,h)=>{
    const el=document.createElement('canvas');
    el.width=w;el.height=h;return el;
};
function display(env,name,html){
    const div=document.createElement('div');
    div.className='ts-stage ts-'+name;
    div.innerHTML=html;
    env.body.append(div);
    const $=s=>div.querySelector(s);
    const press=(selector,index)=>{
        $(selector).querySelectorAll('button').forEach((btn,i)=>btn.setAttribute('aria-pressed',String(index===i)));
    };
    return {$,press,note:text=>$('.ts-status').textContent=text};
}

function save(source,filename){
    const link=document.createElement('a');
    link.href=source.toDataURL('image/jpeg',.94);
    link.download=filename+'.jpg';
    link.click();
}
function fit(source,max){
    const width=source.naturalWidth||source.width,height=source.naturalHeight||source.height;
    const k=Math.min(1,max/Math.max(width,height));
    const el=canvas(Math.max(1,Math.round(k*width)),Math.max(1,Math.round(k*height)));
    const g=el.getContext('2d');
    g.fillStyle='#151324';g.fillRect(0,0,el.width,el.height);
    g.drawImage(source,0,0,el.width,el.height);
    return el;
}

// A tall phone has a lot of floor and sky. Frame the central harbour as
// a square on that screen, but always preserve a visitor's own photo.
function viewfinder(source){
    if(source.height<=source.width)return source;
    const w=source.width,out=canvas(w,w);
    out.getContext('2d').drawImage(source,0,(source.height-w)/2,w,w,0,0,w,w);
    return out;
}

const lenses=['올드폰','디카','네온'];
// Digital emulations: a small colour display, separate RGB channels under
// a central flash, and a five-colour night print with ordered dithering.
function digital(source,lens){
    const image=fit(source,lens===0?254:940),w=image.width,h=image.height;
    const c=image.getContext('2d'),frame=c.getImageData(0,0,w,h),d=frame.data;
    const neon=[[22,15,63],[74,50,149],[240,91,143],[255,216,156],[202,251,234]];
    const dots=[-8,14,-13,9];
    for(let y=0;y<h;y++)for(let x=0;x<w;x++){
        const i=4*(y*w+x),r=d[i],g=d[i+1],b=d[i+2];
        const l=.285*r+.615*g+.10*b;
        const radius=(x/w-.5)**2+(y/h-.5)**2;
        if(lens===0){
            const dim=(y%2?4:-4)-radius*43;
            d[i]=Math.round((r*.73+l*.21)/15)*15+dim+19;
            d[i+1]=Math.round((g*.81+l*.2)/14)*14+dim+16;
            d[i+2]=Math.round((b*.7+l*.2)/17)*17+dim+24;
        }else if(lens===1){
            const flash=Math.max(0,.31-radius)*107-16-radius*67;
            d[i]=d[x<w-2?i+8:i]*1.17+flash;
            d[i+1]=g*1.11+flash;
            d[i+2]=b*1.17+flash+11;
        }else{
            const n=Math.min(4,Math.max(0,Math.floor((l+dots[x%2+2*(y%2)])/52)));
            d[i]=neon[n][0];d[i+1]=neon[n][1];d[i+2]=neon[n][2];
        }
    }
    c.putImageData(frame,0,0);
    return image;
}

function stamp(image,s){
    const ratio=image.width/image.height;
    const w=Math.round(Math.min(1100,1120*ratio)),h=Math.round(w/ratio);
    const out=canvas(w+48,h+112),c=out.getContext('2d');
    c.fillStyle='#fff1d8';c.fillRect(0,0,out.width,out.height);
    c.imageSmoothingEnabled=s.lens!==0;
    c.drawImage(image,24,24,w,h);
    c.fillStyle='#42283b';c.font='bold 31px serif';
    c.fillText('✦  '+views[s.location][0]+'  /  '+lenses[s.lens],27,h+79,w*.53);
    c.textAlign='right';c.fillStyle='#a1432c';c.font='bold 26px monospace';
    c.fillText(new Date().toLocaleDateString('sv-SE').replaceAll('-','.'),w+24,h+79,w*.39);
    return out;
}

function camera(env){
    const {capture,state:s,fx,finish}=env;
    s.location??=env.flowers?1:0;s.lens??=0;
    let raw,image,postcard;
    const {$,press,note}=display(env,'snap',`
        <div class="ts-locations">${places(env.cocoa)}</div>
        <div class="ts-glass"><div class="ts-image"></div><span class="ts-focus"></span><small></small></div>
        <div class="ts-presets">${choices(lenses,'디지털 효과')}</div>
        <div class="ts-tools">${action('snap','찰칵','primary ts-shutter')}${action('save','엽서 저장')}</div>${message}`);
    const saveButton=$('[data-ts=save]');
    function preview(){
        image=digital(raw,s.lens);
        $('.ts-image').replaceChildren(image);
        image.setAttribute('aria-label',views[s.location][0]+' · '+lenses[s.lens]+' 촬영 미리보기');
        $('.ts-glass small').textContent=['픽셀 모드','중앙 플래시','5색 인쇄'][s.lens];
        $('.ts-glass').classList.remove('ts-shot');
        press('.ts-locations',s.location);press('.ts-presets',s.lens);
        saveButton.disabled=true;postcard=null;
        note(s.location===1&&env.flowers?'습관 정원에서 피운 꽃도 함께 찍혀요.':'');
        $('[data-ts=snap]').textContent='찰칵';
    }
    function point(i){
        raw=viewfinder(capture(views[i][1]));s.location=i;preview();
    }
    $('.ts-locations').onclick=e=>{
        const btn=e.target.closest('button');
        if(btn){point(+btn.dataset.ts);fx('tap');}
    };
    $('.ts-presets').onclick=e=>{
        const btn=e.target.closest('button');
        if(btn){s.lens=+btn.dataset.ts;preview();fx('tap');}
    };
    $('[data-ts=snap]').onclick=()=>{
        if(postcard){point(s.location);fx('tap');return;}
        postcard=stamp(image,s);
        $('.ts-image').replaceChildren(postcard);
        $('.ts-glass').classList.add('ts-shot');
        saveButton.disabled=false;
        $('[data-ts=snap]').textContent='다시 찍기';
        finish('항구 엽서를 찍었어요.');
    };
    saveButton.onclick=()=>{if(postcard)save(postcard,'항구-'+views[s.location][0]);};
    point(s.location);
}

const moods=[
    ['산책',1.05,-3,8,2],['여름',1.14,-13,4,22],['소중',.92,34,9,-4],
    ['기억',.78,43,28,14],['새벽',.89,1,4,38]
];
const controls=[['mix','강도',0,100,83],['grain','입자',0,50,13],['light','밝기',-45,45,4],['warm','색온도',-50,50,0]];

function film(source,target,s){
    const w=source.width,h=source.height;
    if(target.width!==w||target.height!==h){target.width=w;target.height=h;}
    const g=target.getContext('2d',{willReadFrequently:true});
    g.drawImage(source,0,0);
    const frame=g.getImageData(0,0,w,h),d=frame.data;
    const [,contrast,r,gain,b]=moods[s.mood];
    const mix=s.mix/100, slope=1+(contrast-1)*mix;
    const base=108*(1-slope)+s.light;
    // Uniformly repeat the same grain pattern on every slider movement.
    let seed=83;
    for(let i=0;i<d.length;i+=4){
        seed=(Math.imul(seed,1664525)+1013904223)>>>0;
        const bias=base+(seed/4294967296-.5)*s.grain;
        d[i]=d[i]*slope+bias+r*mix+s.warm*.58;
        d[i+1]=d[i+1]*slope+bias+gain*mix;
        d[i+2]=d[i+2]*slope+bias+b*mix-s.warm*.58;
    }
    g.putImageData(frame,0,0);
}

function darkroom(env){
    const {state:s,finish,fx,signal,capture}=env;
    s.mood??=2;
    for(const [id,,,,value] of controls)s[id]??=value;
    const {$,press,note}=display(env,'film',`
        <div class="ts-compare">
            <div class="ts-negative">
                <div class="ts-original"></div><canvas class="ts-print" aria-label="현상 미리보기"></canvas>
                <span class="ts-split"></span>
                <input type="range" aria-label="원본 비교선" value="42" min="0" max="100">
            </div>
            <small>원본</small><small>현상</small>
        </div>
        ${choices(moods.map(row=>row[0]),'필름 무드')}
        <div class="ts-settings">${controls.map(([id,label,min,max])=>
            `<label>${label}<input type="range" data-control="${id}" min="${min}" max="${max}" value="${s[id]}"><output></output></label>`).join('')}</div>
        <input type="file" accept="image/jpeg,image/png,image/webp,image/avif" hidden>
        <div class="ts-tools">${action('load','내 사진')}${action('develop','현상하기','primary')}${action('save','저장')}</div>
        ${message}`);
    const file=$('[type=file]'),compare=$('.ts-compare input'),split=$('.ts-compare'),saveButton=$('[data-ts=save]');
    let master,preview,raf=0,job=0;
    const adjusted=$('.ts-print');
    function divide(){
        split.style.setProperty('--cut',compare.value+'%');
        $('.ts-compare small:first-of-type').hidden=compare.value==='0';
        $('.ts-compare small:last-of-type').hidden=compare.value==='100';
    }
    function refresh(){
        press('.ts-pills',s.mood);
        saveButton.disabled=true;
        note('비교선을 좌우로 밀어 보세요. 사진은 기기 안에서만 처리해요.');
        if(!raf)raf=requestAnimationFrame(()=>{raf=0;film(preview,adjusted,s);});
    }
    function negative(source){
        master=source;preview=fit(master,720);
        $('.ts-original').replaceChildren(preview);
        split.style.setProperty('--photo-ratio',preview.width/preview.height);
        compare.value=42;divide();refresh();
    }
    compare.oninput=divide;
    $('.ts-pills').onclick=e=>{
        const btn=e.target.closest('button');
        if(btn){s.mood=+btn.dataset.ts;fx('tap');refresh();}
    };
    for(const [id] of controls){
        const input=$('[data-control='+id+']');
        const value=input.nextElementSibling;
        value.textContent=s[id];
        input.oninput=()=>{value.textContent=input.value;s[id]=+input.value;refresh();};
    }
    $('[data-ts=load]').onclick=()=>file.click();
    file.onchange=async()=>{
        const item=file.files[0];file.value='';
        if(!item)return;
        if(item.size>16*1024*1024||!/^image\/(jpeg|webp|avif|png)$/.test(item.type)){
            note('16MB 이하 JPG, PNG, WebP, AVIF 사진을 골라 주세요.');return;
        }
        const current=++job,url=URL.createObjectURL(item),img=new Image();
        try{
            img.src=url;await img.decode();
            if(!signal.aborted&&job===current)negative(fit(img,1600));
        }catch{if(!signal.aborted)note('사진을 읽지 못했어요. 다른 사진을 골라 주세요.');}
        finally{URL.revokeObjectURL(url);}
    };
    $('[data-ts=develop]').onclick=()=>{
        compare.value=0;divide();
        saveButton.disabled=false;
        note('완성 · 긴 쪽 최대 1,600픽셀 JPEG로 저장해요.');
        finish(moods[s.mood][0]+' 필름으로 현상했어요.');
    };
    saveButton.onclick=()=>{
        const out=canvas(master.width,master.height);
        film(master,out,s);
        save(out,'소중필터-'+moods[s.mood][0]);
    };
    signal.addEventListener('abort',()=>cancelAnimationFrame(raf),{once:true});
    negative(viewfinder(capture(views[0][1])));
}

// Three one-second cuts. Cache only locations used by the current edit.
function logbook(env){
    const {state:s,fx,finish,signal,capture,still}=env;
    s.clips??=[];s.caption??='';
    let cursor=s.clips.length%3,raf=0,playing=false;
    const cache=new Map();
    const {$,press,note}=display(env,'log',`
        <div class="ts-cinema"><canvas width="864" height="416" aria-label="세 장면 미리보기"></canvas>
            <small class="ts-time"></small><div class="ts-progress"></div></div>
        <div class="ts-strip">${[1,2,3].map(i=>action(i-1,'＋ '+i+'초')).join('')}</div>
        <div class="ts-locations">${places(env.cocoa)}</div>
        <div class="ts-tools"><input type="text" maxlength="20" placeholder="오늘 내가 해낸 일" autocomplete="off" aria-label="영상 제목">${action('play','▶ 재생','primary')}</div>
        ${message}`);
    const screen=$('canvas'),w=screen.width,h=screen.height,c=screen.getContext('2d');
    const title=$('input'),play=$('[data-ts=play]');
    title.value=s.caption;
    function frame(i,k){
        const view=s.clips[i];
        const progress=(i+k)/3;
        if(view==null){
            c.fillStyle='#161429';c.fillRect(0,0,w,h);
            for(let j=0;j<24;j++){
                c.fillStyle='#d69f5a';
                for(const y of [17,h-35])c.fillRect(10+j*36,y,19,18);
            }
            c.strokeStyle='#8b7299';c.lineWidth=3;
            c.beginPath();c.arc(w/2,h/2,141,0,Math.PI*2);c.stroke();
            c.fillStyle='#ffe3a2';c.textAlign='center';c.font='bold 146px serif';
            c.fillText(i+1,w/2,245);
        }else{
            // The wide film strip trims the top and bottom of a phone's
            // view. Aim lower for subjects on the rail or fountain rim.
            const closeup=view===4||view===1&&env.flowers;
            const shot=views[view][1];
            if(!cache.has(view))cache.set(view,fit(capture(closeup?{...shot,pitch:-.106,square:.94}:shot),864));
            const image=cache.get(view);
            const motion=still?0:i===1?1-k:k;
            const scale=Math.max(w/image.width,h/image.height)*(1+.112*motion);
            const dw=image.width*scale,dh=image.height*scale;
            c.drawImage(image,(w-dw)*(.46+.08*motion),(h-dh)*(closeup?.5:.46),dw,dh);
            const veil=c.createLinearGradient(0,h*.48,0,h);
            veil.addColorStop(0,'#100a2300');veil.addColorStop(1,'#100a23cc');
            c.fillStyle=veil;c.fillRect(0,0,w,h);
            c.fillStyle='#fff6d9';c.textAlign='center';c.font='bold 44px sans-serif';
            c.fillText(s.caption.trim()||views[view][0]+'에서',w/2,h-55,w-96);
        }
        $('.ts-time').textContent=(3*progress).toFixed(1)+' / 3.0초';
        $('.ts-progress').style.transform='scaleX('+progress+')';
    }
    function timeline(){
        const buttons=$('.ts-strip').querySelectorAll('button');
        buttons.forEach((btn,i)=>{
            btn.textContent=(i+1)+'　'+(views[s.clips[i]]?.[0]??'＋');
            btn.disabled=i>s.clips.length||playing;
        });
        press('.ts-strip',cursor);
        press('.ts-locations',s.clips[cursor]);
        for(const btn of $('.ts-locations').querySelectorAll('button'))btn.disabled=playing;
        title.disabled=playing;
        play.disabled=s.clips.length!==3;
        play.textContent=playing?'■ 정지':'▶ 재생';
        if(!playing)note(s.clips.length<3?`${cursor+1}번째 장면의 장소를 고르세요.`:'장면 번호를 눌러 바꾸거나 3초 영상을 재생하세요.');
    }
    function stop(){
        cancelAnimationFrame(raf);playing=false;timeline();
    }
    $('.ts-locations').onclick=e=>{
        const button=e.target.closest('button');
        if(!button||playing)return;
        const appending=cursor===s.clips.length;
        s.clips[cursor]=+button.dataset.ts;
        for(const id of cache.keys())if(!s.clips.includes(id))cache.delete(id);
        frame(cursor,0);fx('pop');
        if(appending&&cursor<2)cursor++;
        timeline();
    };
    $('.ts-strip').onclick=e=>{
        const button=e.target.closest('button');
        if(!button||playing)return;
        cursor=+button.dataset.ts;frame(cursor,0);fx('tap');timeline();
    };
    title.oninput=()=>{s.caption=title.value;frame(Math.max(0,Math.min(s.clips.length-1,cursor)),0);};
    play.onclick=()=>{
        if(playing){stop();frame(cursor,0);return;}
        // Warm the three sources before measuring the playback time.
        for(let i=0;i<3;i++)frame(i,0);
        playing=true;cursor=0;timeline();fx('tap');note('세 장면을 이어서 상영하고 있어요.');
        let start;
        function step(now){
            start??=now;
            const seconds=Math.min(3,(now-start)/1000);
            const index=Math.min(2,Math.floor(seconds));
            if(cursor!==index){cursor=index;press('.ts-strip',cursor);}
            frame(index,seconds-index);
            if(seconds<3)raf=requestAnimationFrame(step);
            else{stop();finish('나의 3초 브이로그를 완성했어요.');}
        }
        raf=requestAnimationFrame(step);
    };
    signal.addEventListener('abort',()=>{cancelAnimationFrame(raf);cache.clear();},{once:true});
    timeline();frame(0,0);
}

export const activities={
    'sowa-filter':{title:'항구 엽서 찍기',hint:'촬영 장소와 디지털 효과를 고른 뒤 셔터를 누르세요.',mount:camera},
    'sojung-filter':{title:'필름 현상하기',hint:'다섯 무드 중 하나를 골라 색과 입자를 조절해 보세요.',mount:darkroom},
    donelog:{title:'3초 브이로그 만들기',hint:'장소를 세 번 골라 오늘의 기록을 남기고 재생해 보세요.',mount:logbook}
};
