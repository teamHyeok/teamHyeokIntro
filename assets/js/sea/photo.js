// Capture only the locally rendered sea. The HTML controls and framing
// guides never enter the image. Only an explicit tap opens system sharing.
export function cameraTools(root,canvas,actions){
    const el=document.createElement('div');
    el.className='sea-camera';
    el.setAttribute('role','dialog');
    el.setAttribute('aria-label','사진 모드');
    el.hidden=true;
    el.innerHTML=`
        <div class="sea-camera-top">
          <button data-close>돌아가기</button>
          <button data-print><svg aria-hidden="true" width="20" height="18" viewBox="0 0 24 22" fill="none" stroke="currentColor" stroke-width="1.6">
            <rect x="1.5" y="3" width="21" height="16" rx="2"/><path d="M13 6v10m2-4h5m-5 3h4M4 15l3-5 4 5"/><circle cx="9.5" cy="8" r="1"/></svg>엽서</button>
          <button data-share hidden aria-label="사진 공유" title="사진 공유"><svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M12 15V2m-5 5 5-5 5 5M7 10H4v11h16V10h-3"/></svg></button>
          <button data-grid aria-pressed="false" aria-label="구도선" title="구도선"><svg aria-hidden="true" viewBox="0 0 24 24">
            <path d="M8 3v18M16 3v18M3 8h18M3 16h18"/></svg></button>
          <button data-time><span>하늘 바꾸기</span></button>
        </div>
        <div class="sea-camera-bottom">
          <div class="sea-camera-lens">
            <button data-view="bow">갑판</button><button data-view="chase">배 전체</button><button data-view="sea">풍경</button>
          </div>
          <div class="sea-camera-capture"><button aria-label="축소" data-out>−</button>
          <button data-save aria-label="사진 저장"><span>사진 </span>저장</button><button aria-label="확대" data-in>+</button></div>
          <span role="status">화면을 끌어 구도를 잡아 보세요</span>
        </div>`;
    root.append(el);
    const $=s=>el.querySelector(s);
    const save=$('[data-save]'),status=$('[role=status]');
    const postcard=$('[data-print]'),grid=$('[data-grid]'),share=$('[data-share]');
    const hint=()=>el.classList.contains('has-grid')?'구도선은 사진에 찍히지 않아요':'화면을 끌어 구도를 잡아 보세요';
    try{
        share.hidden=!(navigator.share&&navigator.canShare?.({
            files:[new File(['jpg'],'photo.jpg',{type:'image/jpeg'})]
        }));
    }catch{ /* File sharing is optional even in secure contexts. */ }
    grid.onclick=()=>{
        const on=el.classList.toggle('has-grid');
        grid.setAttribute('aria-pressed',String(on));
        status.textContent=hint();
    };
    function busy(on){
        for(const b of [save,share,postcard]){
            if(on)b.setAttribute('aria-disabled','true');
            else b.removeAttribute('aria-disabled');
        }
    }
    let view=null,from=null,session=0,print,attempt=0;
    el.addEventListener('keydown',event=>{
        if(event.key!=='Tab')return;
        const first=$('[data-close]'),last=$('[data-in]');
        if(event.shiftKey&&event.target===first){event.preventDefault();last.focus();}
        if(!event.shiftKey&&event.target===last){event.preventDefault();first.focus();}
    });
    function select(id){
        view=id;
        for(const b of el.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===id);
    }
    for(const b of el.querySelectorAll('[data-view]'))b.onclick=()=>{select(b.dataset.view);actions.reset(view);};
    $('[data-in]').onclick=()=>actions.zoom(1.18);
    $('[data-out]').onclick=()=>actions.zoom(1/1.18);
    $('[data-close]').onclick=actions.close;
    $('[data-time]').onclick=actions.sky;
    async function capture(image,active){
        const jpg=await new Promise(resolve=>image.toBlob(resolve,'image/jpeg',.96));
        if(!active())return;
        if(!jpg||jpg.size<128)throw Error('Capture unavailable');
        return jpg;
    }
    async function download(image,filename,active,host){
        const jpg=await capture(image,active);
        if(!jpg||!active())return;
        const a=document.createElement('a');
        const url=URL.createObjectURL(jpg);
        a.href=url;a.download=filename;
        try{(host??image.closest('dialog')??el).append(a);a.click();}
        finally{
            a.remove();
            setTimeout(()=>URL.revokeObjectURL(url),10000);
        }
    }
    postcard.onclick=async()=>{
        if(!view||print?.active||postcard.hasAttribute('aria-disabled'))return;
        const shot=session;
        busy(true);
        status.textContent='엽서를 준비하고 있어요';
        try{
            const meta=actions.meta(),suffix=attempt?'&retry='+attempt:'';
            const [{openPrint},art]=await Promise.all([
                import('./sea-postcard.js?v=tides1'+suffix),
                meta.badges.length?import('./pass-art.js?v=quiet1'+suffix).catch(()=>null):null
            ]);
            if(shot!==session)return;
            meta.plates=art?.plates.filter(p=>meta.badges.includes(p.id))??[];
            actions.paint();
            print=openPrint(root,canvas,meta,download);
            status.textContent=hint();
        }catch{
            attempt++;
            if(shot===session)status.textContent='엽서를 열지 못했어요. 다시 눌러 주세요.';
        }finally{
            if(shot===session)busy(false);
        }
    };
    async function exportPhoto(sharing){
        if(!view||save.hasAttribute('aria-disabled'))return;
        const shot=session;
        const active=()=>shot===session;
        busy(true);
        status.textContent='사진을 만들고 있어요';
        try {
            // Snapshot the WebGL buffer in the draw task, before it is cleared.
            actions.paint();
            const filename='teamhyeok-'+Date.now()+'.jpg';
            if(sharing){
                const jpg=await capture(canvas,active);
                if(!jpg||!active())return;
                const file=new File([jpg],filename,{type:jpg.type});
                await navigator.share({files:[file]});
            }else await download(canvas,filename,active);
            if(active())status.textContent=sharing?hint():'다운로드를 확인해 주세요';
        }catch(e){
            if(active())status.textContent=sharing
                ?(e.name==='AbortError'?hint():'공유를 열 수 없어요. 사진을 저장해 주세요')
                :'저장 실패 · 다시 시도해 주세요';
        }finally{
            if(active())busy(false);
        }
    }
    save.onclick=()=>exportPhoto(false);
    share.onclick=()=>exportPhoto(true);
    return {
        snap(host){
            actions.paint();
            return download(canvas,'항구의 불꽃-'+Date.now()+'.jpg',()=>host.open,host);
        },
        get printing(){return !!print?.active;},
        closePrint(){print?.close();},
        get view(){return view;},
        open(id,trigger){
            from=trigger??document.activeElement;
            select(id);
            busy(false);
            $('.sea-camera-lens').hidden=id==='hidden';
            el.hidden=false;
            root.classList.add('is-camera');
            status.textContent=hint();
            $('[data-close]').focus({preventScroll:true});
        },
        close(){
            if(print?.active)print.close();
            print=null;
            session++;
            view=null;el.hidden=true;root.classList.remove('is-camera');
            if(from?.isConnected)from.focus({preventScroll:true});
        }
    };
}
