// The voyage owns browser history. All movement inside this window replaces
// the frame's current document, including jumps between sections of the list.
export function directory(root,onDismiss){
    const dialog=document.createElement('dialog');
    dialog.className='sea-directory';
    dialog.setAttribute('aria-labelledby','directory-title');
    dialog.innerHTML=`
        <header>
            <button type="button" aria-label="목록으로 돌아가기" hidden>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M14 5l-7 7 7 7"/></svg>
            </button>
            <h2 id="directory-title" aria-live="polite"></h2>
            <button type="button" aria-label="닫기" autofocus>
                <svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M6 18L18 6"/></svg>
            </button>
        </header>
        <p role="status">불러오는 중…</p>`;
    root.append(dialog);
    const [back,dismiss]=dialog.querySelectorAll('button');
    const title=dialog.querySelector('h2'), status=dialog.querySelector('p');
    const home=new URL('./',document.baseURI);
    const isList=url=>url.pathname===home.pathname||url.pathname===home.pathname+'index.html';
    let frame,opener,bookmark,returnCabin;
    const cabinUrl = new URL('cabin/',home);
    const logUrl = new URL('log/',home);

    function escape(e){
        if(e.key!=='Escape'||e.isComposing)return;
        e.preventDefault();e.stopPropagation();
        if(!e.repeat)onDismiss();
    }
    dialog.addEventListener('cancel',e=>{e.preventDefault();onDismiss();});
    dialog.addEventListener('keydown',e=>{e.stopPropagation();escape(e);});
    // A touch on the deck computer opens us on pointerup. Its synthetic
    // click must not be mistaken for a new tap on the backdrop.
    let outside=false;
    dialog.addEventListener('pointerdown',e=>{outside=e.target===dialog;});
    dialog.addEventListener('click',e=>{
        if(outside&&e.target===dialog)onDismiss();
        outside=false;
    });
    dismiss.onclick=()=>onDismiss();
    const listView=()=>open(bookmark?.url||'./#apps');
    back.onclick=()=>returnCabin?open(cabinUrl):listView();

    function section(url){
        const w=frame.contentWindow,doc=w.document;
        w.history.replaceState(null,'',url);
        if(isList(url)){
            title.textContent=url.hash==='#apps'?'서비스 목록':url.hash==='#about'?'팀혁 소개':'팀혁';
            frame.title=title.textContent;
        }
        const id=url.hash.slice(1);
        const el=id&&doc.getElementById(id);
        if(el)el.scrollIntoView({block:'start'});
        else w.scrollTo(0,0);
    }
    function follow(e){
        const link=e.target.closest('a[href],[data-jump]');
        if(!link||link.hasAttribute('download')||link.hasAttribute('data-inbox'))return;
        e.preventDefault();e.stopPropagation();
        if(link.matches('.nav__sea'))return onDismiss();
        const w=frame.contentWindow,here=new URL(w.location.href);
        const url=new URL(link.href||'#'+link.dataset.jump,here);
        if(!/^https?:$/.test(url.protocol))return;
        if(url.origin!==home.origin||(!isList(url)&&link.target==='_blank')){
            window.open(url,'_blank','noopener');
            return;
        }
        if(url.pathname===here.pathname&&url.search===here.search){
            if(isList(url)&&!url.hash)url.hash='list';
            return section(url);
        }
        if(isList(here)){
            bookmark={url:here.href,y:w.scrollY,filter:w.document.querySelector('.filter-chip.is-active')?.dataset.filter,
                card:link.href,group:link.className};
        }
        if(isList(url)&&(!url.hash||url.hash==='#apps'))return listView();
        open(url);
    }
    function ready(){
        const doc=frame?.contentDocument;
        if(!doc||doc.URL==='about:blank')return;
        const url=new URL(doc.URL);
        status.hidden=true;
        frame.removeAttribute('aria-busy');
        // Nested views consume Escape before the frame closes the entire journal.
        frame.contentWindow.addEventListener('keydown',event=>{
            if(!event.defaultPrevented&&!doc.querySelector('dialog[open]'))escape(event);
        });
        doc.addEventListener('click',follow,true);
        if(isList(url)){
            section(url);
            if(bookmark?.url===url.href){
                const {filter,y,card,group}=bookmark;
                if(filter)doc.querySelector(`[data-filter="${filter}"]`)?.click();
                frame.contentWindow.scrollTo(0,y);
                [...doc.links].find(a=>a.href===card&&a.className===group)?.focus({preventScroll:true});
            }
            bookmark=null;
        }else{
            title.textContent=doc.title.split(/ [—|·] /)[0]||'서비스 소개';
            frame.title=title.textContent;
        }
    }
    function open(path='./#list',source){
        const url=new URL(path,home);
        if(url.origin!==home.origin){
            if(/^https?:$/.test(url.protocol))window.open(url,'_blank','noopener');
            return;
        }
        const list=isList(url);
        if(list&&!url.hash)url.hash='list';
        const current=frame?.contentWindow.location;
        if(current?.pathname===url.pathname&&current.search===url.search)return section(url);
        const log=url.pathname===logUrl.pathname, cabin=url.pathname===cabinUrl.pathname;
        returnCabin=log&&current?.pathname===cabinUrl.pathname;
        back.setAttribute('aria-label',returnCabin?'선실로 돌아가기':'목록으로 돌아가기');
        dialog.classList.toggle('is-log',log);
        dialog.classList.toggle('is-cabin',cabin);
        back.hidden=list||((log||cabin)&&!bookmark&&!returnCabin);
        title.textContent=list?'팀혁':log?'항해일지':cabin?'선실':'서비스 소개';
        status.hidden=false;
        if(!dialog.open){
            opener=source||document.activeElement;
            dialog.showModal();
            frame=document.createElement('iframe');
            frame.name='sea-directory';
            frame.onload=ready;
            frame.src=url.href;
            dialog.append(frame);
        }else{
            dismiss.focus({preventScroll:true});
            frame.contentWindow.location.replace(url.href);
        }
        frame.title=title.textContent;
        frame.setAttribute('aria-busy','true');
    }
    function close(){
        if(!dialog.open)return;
        outside=false;
        frame.onload=null;
        frame.remove();
        frame=bookmark=null;
        dialog.close();
        dialog.classList.remove('is-log','is-cabin');
        returnCabin=false;
        const target=opener?.isConnected&&opener!==document.body?opener:root.querySelector('.sea__bar a');
        target?.focus({preventScroll:true});
        opener=null;
    }
    return {get active(){return dialog.open;},open,close};
}
