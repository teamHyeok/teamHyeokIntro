// A rotation can move the same card several screens away. Leave a
// visible card where it was, otherwise reveal it below the sticky bar.
function revealCard(card,scroller,top,bottom){
    const rect=card.getBoundingClientRect();
    if(rect.top>=top-1&&rect.bottom<=bottom+1)return;
    const margin=Math.max(8,(bottom-top-rect.height)/2);
    scroller.scrollBy(0,rect.top-top-margin);
}
export function restorePanelFocus(target){
    if(!target)return;
    const panel=target.closest('.sea__panel');
    const bar=panel?.querySelector('.port-tools,.atlas-heading');
    if(bar&&target.closest('.sea-shops,.atlas-deck')){
        revealCard(target,panel,bar.getBoundingClientRect().bottom,panel.getBoundingClientRect().bottom);
    }
    target.focus({preventScroll:true});
}

// The voyage owns browser history. Each page opens in a fresh frame, and
// jumps within a page replace its current history entry.
export function directory(root,onDismiss,apps){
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
        <div class="directory-notice">
            <p role="status"></p>
            <button type="button" class="directory-retry" hidden>다시 불러오기</button>
        </div>`;
    root.append(dialog);
    const [back,dismiss,retry]=dialog.querySelectorAll('button');
    const title=dialog.querySelector('h2'),status=dialog.querySelector('p');
    const notice=dialog.querySelector('.directory-notice');
    const home=new URL('./',document.baseURI);
    const isList=url=>url.pathname===home.pathname||url.pathname===home.pathname+'index.html';
    const cabinUrl = new URL('cabin/',home);
    const logUrl = new URL('log/',home);
    const names=new Map(apps.filter(a=>a.page).map(a=>[new URL(a.page,home).href,a.name]));
    const previewCSS=document.querySelector('link[href*="/css/directory.css"]');
    let frame,opener,bookmark,checkTimer,returnCabin,innerDialog;
    const controls = dialog.querySelector('header');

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

    function section(url,keyboard=false){
        const w=frame.contentWindow,doc=w.document;
        w.history.replaceState(null,'',url);
        if(isList(url)){
            title.textContent=url.hash==='#apps'?'서비스 목록':url.hash==='#about'?'팀혁 소개':'팀혁';
            frame.title=title.textContent;
        }
        const id=url.hash.slice(1);
        const el=id&&doc.getElementById(id);
        if(!el)return w.scrollTo(0,0);
        el.scrollIntoView({block:'start'});
        if(!keyboard)return;
        // replaceState does not move the tab sequence like a native jump.
        const target=el.querySelector('h1,h2,h3')||el;
        if(target.tabIndex<0&&!target.hasAttribute('tabindex')){
            target.tabIndex=-1;
            target.addEventListener('blur',()=>target.removeAttribute('tabindex'),{once:true});
        }
        target.focus({preventScroll:true});
    }
    function follow(e){
        const link=e.target.closest('a[href],[data-jump]');
        if(!link||e.defaultPrevented||link.hasAttribute('download')||link.hasAttribute('data-inbox'))return;
        // Leave contact links to the device and explicit tab/window gestures
        // to the browser. Other non-web schemes still stay out of the frame.
        if(link.protocol==='mailto:'||link.protocol==='tel:')return;
        if((e.metaKey||e.ctrlKey||e.shiftKey||e.altKey)&&/^https?:$/.test(link.protocol)){
            // The list's own card handler would cancel the browser shortcut.
            e.stopPropagation();
            return;
        }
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
            return section(url,e.detail===0);
        }
        if(isList(here)){
            bookmark={url:here.href,y:w.scrollY,width:w.innerWidth,height:w.innerHeight,
                filter:w.document.querySelector('.filter-chip.is-active')?.dataset.filter,
                card:link.href,group:link.parentElement.id};
        }
        if(isList(url)&&(!url.hash||url.hash==='#apps'))return listView();
        open(url);
    }
    function ready(doc){
        const url=new URL(doc.URL);
        if(document.activeElement===retry)dismiss.focus({preventScroll:true});
        notice.hidden=true;
        frame.removeAttribute('aria-busy');
        // Nested views consume Escape before the frame closes the entire journal.
        frame.contentWindow.addEventListener('keydown',event=>{
            if(!event.defaultPrevented&&!doc.querySelector('dialog[open]'))escape(event);
        });
        doc.addEventListener('click',follow,true);
        // While a book or keepsake is open, only its own close control is
        // reachable. The two close buttons otherwise overlap on small screens.
        if (url.pathname === logUrl.pathname || url.pathname === cabinUrl.pathname) {
            const sync = () => {
                if (frame?.contentDocument !== doc) return;
                controls.style.visibility = doc.querySelector('dialog[open]') ? 'hidden' : '';
            };
            innerDialog = new MutationObserver(sync);
            for (const modal of doc.querySelectorAll('dialog')) {
                innerDialog.observe(modal, {attributes:true, attributeFilter:['open']});
            }
            sync();
        }
        if(isList(url)){
            section(url);
            if(bookmark?.url===url.href){
                const {filter,y,card,group}=bookmark;
                if(filter)doc.querySelector(`[data-filter="${filter}"]`)?.click();
                frame.contentWindow.scrollTo(0,y);
                // A service can be featured and listed. Reveal classes change
                // as the frame scrolls, but the containing grid stays the same.
                const item=[...doc.links].find(a=>a.href===card&&a.parentElement.id===group);
                const w=frame.contentWindow;
                if(item&&(bookmark.width!==w.innerWidth||bookmark.height!==w.innerHeight)){
                    const bar=doc.querySelector('.top-bar');
                    revealCard(item,w,bar?.getBoundingClientRect().bottom||0,w.innerHeight);
                }
                item?.focus({preventScroll:true});
            }
            bookmark=null;
        }else{
            // A PDF viewer cannot be inspected like a service document.
            // Keep the paper handout link native and the case page open.
            for(const link of doc.querySelectorAll('a[href$=".pdf" i]:not([target],[download])')){
                if(link.origin===home.origin)link.download='';
            }
            // Scope compact service layouts to this sheet. Keep the public
            // pages and their own templates intact outside the voyage.
            if(previewCSS&&doc.querySelector('main.detail,main.service-main')){
                const css=doc.createElement('link');
                css.rel='stylesheet';
                css.href=previewCSS.href;
                doc.documentElement.classList.add('in-service');
                doc.head.append(css);
            }
            title.textContent=names.get(url.origin+url.pathname)||doc.title.split(/ [—|·] /)[0]||'서비스 소개';
            frame.title=title.textContent;
        }
    }
    function discardFrame(){
        clearTimeout(checkTimer);
        innerDialog?.disconnect();
        innerDialog = null;
        controls.style.visibility = '';
        if(!frame)return;
        frame.onload=null;
        frame.remove();
        frame=null;
    }
    function loadPage(url){
        discardFrame();
        notice.hidden=false;
        status.textContent='불러오는 중…';
        retry.hidden=true;
        retry.onclick=()=>loadPage(url);
        const page=frame=document.createElement('iframe');
        page.name='sea-directory';
        page.title=title.textContent;
        page.setAttribute('aria-busy','true');
        const deadline=performance.now()+5000;
        // A frame can fire load even on network failure. A readable, parsed
        // document is enough to start browsing while its images finish.
        function check(loaded=false){
            if(page!==frame)return;
            clearTimeout(checkTimer);
            const doc=page.contentDocument;
            if(doc&&doc.URL!=='about:blank'&&doc.readyState!=='loading'){
                if(doc.body&&doc.title&&!doc.title.startsWith('404 —')){
                    page.onload=null;
                    return ready(doc);
                }
                loaded=true;
            }
            if(loaded||performance.now()>=deadline){
                status.textContent=loaded?'페이지를 불러오지 못했어요.':'평소보다 조금 더 걸리고 있어요.';
                retry.hidden=false;
                // A slow response can still finish while the visitor waits.
                if(loaded)discardFrame();
            }else checkTimer=setTimeout(check,180);
        }
        page.onload=()=>check(true);
        page.src=url.href;
        dialog.append(page);
        checkTimer=setTimeout(check,180);
    }
    function open(path='./#list',source=document.activeElement){
        const url=new URL(path,home);
        if(url.origin!==home.origin){
            if(/^https?:$/.test(url.protocol))window.open(url,'_blank','noopener');
            return;
        }
        const list=isList(url);
        if(list&&!url.hash)url.hash='list';
        const current=frame?.contentDocument?.location;
        if(notice.hidden&&current?.pathname===url.pathname&&current.search===url.search)return section(url);
        const log=url.pathname===logUrl.pathname, cabin=url.pathname===cabinUrl.pathname;
        returnCabin=log&&current?.pathname===cabinUrl.pathname;
        back.setAttribute('aria-label',returnCabin?'선실로 돌아가기':'목록으로 돌아가기');
        dialog.classList.toggle('is-log',log);
        dialog.classList.toggle('is-cabin',cabin);
        back.hidden=list||((log||cabin)&&!bookmark&&!returnCabin);
        title.textContent=list?'팀혁':log?'항해일지':cabin?'선실':names.get(url.origin+url.pathname)||'서비스 소개';
        if(!dialog.open){
            opener=source;
            dialog.showModal();
        }else dismiss.focus({preventScroll:true});
        loadPage(url);
    }
    function close(){
        if(!dialog.open)return;
        outside=false;
        discardFrame();
        bookmark=retry.onclick=null;
        dialog.close();
        dialog.classList.remove('is-log','is-cabin');
        returnCabin=false;
        const target=opener!==document.body&&opener?.getClientRects().length?opener:
            root.querySelector('.sea__panel:not([hidden]) .sea__close')||root.querySelector('.sea__bar a');
        restorePanelFocus(target);
        opener=null;
    }
    return {get active(){return dialog.open;},open,close};
}
