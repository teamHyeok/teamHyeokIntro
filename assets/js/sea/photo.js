// Capture only the locally rendered sea. The HTML controls, accounts and
// embedded media never enter the image or leave the device.
export function cameraTools(root,canvas,actions){
    const el=document.createElement('div');
    el.className='sea-camera';
    el.setAttribute('role','dialog');
    el.setAttribute('aria-label','사진 모드');
    el.hidden=true;
    el.innerHTML=`
        <div class="sea-camera-top">
          <button data-close>돌아가기</button>
          <button data-time>하늘 바꾸기</button>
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
    let view=null,from=null,session=0;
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
    save.onclick=async()=>{
        if(!view||save.hasAttribute('aria-disabled'))return;
        const shot=session;
        save.setAttribute('aria-disabled','true');
        status.textContent='사진을 만들고 있어요';
        try {
            // Snapshot the WebGL buffer in the draw task, before it is cleared.
            actions.paint();
            const jpg=await new Promise(resolve=>canvas.toBlob(resolve,'image/jpeg',.96));
            if(!jpg||jpg.size<128)throw Error('Capture unavailable');
            const a=document.createElement('a');
            const url=URL.createObjectURL(jpg);
            a.href=url;
            a.download='teamhyeok-'+Date.now()+'.jpg';
            try { el.append(a);a.click(); }
            finally {
                a.remove();
                // Let the browser start reading the file before releasing it.
                setTimeout(()=>URL.revokeObjectURL(url),10000);
            }
            if(shot===session)status.textContent='다운로드를 확인해 주세요';
        }catch{
            if(shot===session)status.textContent='저장 실패 · 다시 시도해 주세요';
        }finally{
            if(shot===session)save.removeAttribute('aria-disabled');
        }
    };
    return {
        get view(){return view;},
        open(id,trigger){
            from=trigger??document.activeElement;
            select(id);
            save.removeAttribute('aria-disabled');
            $('.sea-camera-lens').hidden=id==='hidden';
            el.hidden=false;
            root.classList.add('is-camera');
            status.textContent='화면을 끌어 구도를 잡아 보세요';
            $('[data-close]').focus({preventScroll:true});
        },
        close(){
            session++;
            view=null;el.hidden=true;root.classList.remove('is-camera');
            if(from?.isConnected)from.focus({preventScroll:true});
        }
    };
}
