// Capture only the locally rendered sea. The HTML controls, accounts and
// embedded media never enter the image or leave the device.
export function cameraTools(root,canvas,actions){
    const el=document.createElement('div');
    el.className='sea-camera';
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
          <button data-save>사진 저장</button><button aria-label="확대" data-in>+</button></div>
          <span role="status">화면을 끌어 구도를 잡아 보세요</span>
        </div>`;
    root.append(el);
    const $=s=>el.querySelector(s);
    let view=null,from=null,captured=false;
    function select(id){
        view=id;
        for(const b of el.querySelectorAll('[data-view]'))b.setAttribute('aria-pressed',b.dataset.view===id);
    }
    for(const b of el.querySelectorAll('[data-view]'))b.onclick=()=>{select(b.dataset.view);actions.reset();};
    $('[data-in]').onclick=()=>actions.zoom(1.18);
    $('[data-out]').onclick=()=>actions.zoom(1/1.18);
    $('[data-close]').onclick=actions.close;
    $('[data-time]').onclick=actions.sky;
    $('[data-save]').onclick=()=>{
        const status=$('[role=status]');
        try {
            actions.paint();
            const jpg=canvas.toDataURL('image/jpeg',.96);
            if(jpg.length<128)throw Error('Capture unavailable');
            const a=document.createElement('a');
            a.href=jpg;
            a.download='teamhyeok-'+Date.now()+'.jpg';
            el.append(a);a.click();a.remove();
            status.textContent='사진을 만들었어요. 다운로드를 확인해 주세요.';
            captured=true;
        }catch{
            status.textContent='이 브라우저에서는 저장할 수 없어요.';
        }
    };
    return {
        get view(){return view;},
        open(id){
            from=document.activeElement;
            select(id);
            captured=false;
            $('.sea-camera-lens').hidden=id==='hidden';
            el.hidden=false;
            root.classList.add('is-camera');
            $('[role=status]').textContent='화면을 끌어 구도를 잡아 보세요';
            $('[data-close]').focus({preventScroll:true});
        },
        close(){
            view=null;el.hidden=true;root.classList.remove('is-camera');
            if(from?.isConnected)from.focus({preventScroll:true});
            return captured;
        }
    };
}
