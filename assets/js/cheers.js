// A private note to the captain. Only a voluntary submit leaves this page.
const envelope = `<svg class="cheer-mail" viewBox="0 0 44 40" aria-hidden="true">
  <g transform="rotate(-10 21 22)" stroke="none">
    <rect x="3" y="9" width="36" height="25" rx="3" fill="#f8c578"/>
    <path d="M4 33l15-14h4l15 14z" fill="#ffe3a6"/>
    <path d="M4 11l16 15q1.5 1 3 0l15-15" fill="#c88c45"/>
    <path d="M4 10q1-1 3-1h28q2 0 3 1L23 23q-2 2-4 0Z" fill="#fff4d3"/>
    <circle cx="21" cy="23" r="6" fill="#c84348"/>
    <path d="M21 26.5C12 20 20 18 21 22c1-4 9-2 0 4.5Z" fill="#fff1c1"/>
  </g>
  <path fill="#ffdb87" stroke="none" d="M35 0l1.6 5 5 1.6-5 1.5L35 13l-1.5-4.9-5-1.5 5-1.6zM6 2l.8 2.5L9 5.2l-2.2.7L6 8.3 5.2 6 3 5.2l2.2-.7z"/>
</svg>`;

const stamp = `<svg class="cheer-stamp" viewBox="0 0 118 88" aria-hidden="true">
  <defs><linearGradient id="letter-sunset" x2="0" y2="1"><stop stop-color="#534685"/><stop offset=".46" stop-color="#e88378"/><stop offset=".78" stop-color="#ffcf87"/></linearGradient></defs>
  <g transform="translate(50 4) rotate(7 31 39)">
    <path fill="#fffaf0" stroke="#c9b58e" stroke-width="2.8" stroke-dasharray="3 3" d="M0 0h61v77H0z"/>
    <path fill="url(#letter-sunset)" d="M5 5h51v67H5z"/>
    <circle cx="19" cy="35" r="10" fill="#fff0bb"/>
    <path fill="#e3af87" d="M5 42l11-3 10 4 13-5 17 4v6H5z"/>
    <path fill="#426389" d="M5 46h51v26H5z"/>
    <path fill="#172e59" d="M5 55l12 2 7-6 8-2 5-6 19 3v26H5z"/>
    <path fill="#fff1d9" d="M35 45l3-22h6l3 22z"/>
    <path fill="#db6351" d="M36 39l9-7 .5 5-10 7zm1.1-10 7-5 .4 4.5-8 6z"/>
    <path fill="#312940" d="M35 20h12v4H35zm.5-5L41 10l5.5 5z"/>
    <path fill="#fffabe" d="M38 15h6v5h-6z"/>
    <path fill="#ffe89b" opacity=".65" d="M38 16l-32 1v4l32-3z"/>
    <path fill="none" stroke="#fff5c9" d="M10 48h17m-13 3h8M9 54h10m-6 5h11m5-4h4m4-3h10"/>
    <path fill="#fff5c9" d="m16 9 1 3 3 1-3 1-1 3-1-3-3-1 3-1z"/>
    <text x="30" y="67" text-anchor="middle" font-family="serif" font-weight="bold" letter-spacing="1.5" fill="#ffe4a9" font-size="7.5">HYEOK</text>
  </g>
  <g fill="none" stroke="#745b41" stroke-width="1.3" opacity=".55" transform="rotate(-14 47 51)">
    <circle cx="47" cy="51" r="19"/><circle cx="47" cy="51" r="16" stroke-dasharray="1 2"/>
    <path d="M36 54q11 6 22 0M47 39v17m-8-5 6-9v9zm10 0v-7l6 7zM2 44q10-4 18 0t13 1M2 50q10-4 18 0t13 1M2 56q10-4 18 0t13 1"/>
  </g>
</svg>`;

function install() {
    const sea = window.thSea;
    const parent = document.querySelector(sea ? '#sea' : '.hero__content');
    if (!parent || !window.HTMLDialogElement || !crypto.randomUUID) return;
    const dock = document.createElement('div');
    dock.className = 'cheer-invite';
    dock.innerHTML = `
        <button type="button" class="cheer-write" aria-label="찬혁에게 응원 한 줄 쓰기" aria-haspopup="dialog" aria-controls="cheer-letter">${envelope}
            <span><span class="cheer-for">찬혁에게 </span><b>응원 한 줄</b><span class="cheer-ask"> 써 주실래요?</span></span>
        </button>
        <button type="button" class="cheer-hide" aria-label="응원 요청 일주일간 접기">×</button>`;
    const dialog = document.createElement('dialog');
    dialog.id = 'cheer-letter';
    dialog.setAttribute('aria-labelledby','cheer-title');
    dialog.innerHTML = `
      <div class="cheer-paper">
        <button class="cheer-close" type="button" aria-label="편지 닫기">×</button>
        <form autocomplete="off">
          <header>
            <span class="cheer-label">항해 우편</span>
            <h2 id="cheer-title">찬혁에게 보내는 <br>응원 한 줄</h2>${stamp}
          </header>
          <label for="cheer-text">어떤 말을 전하고 싶으세요?</label>
          <textarea id="cheer-text" placeholder="오늘도 찬혁님의 항해를 응원해요!" aria-describedby="cheer-info cheer-length" rows="3" maxlength="480" autofocus></textarea>
          <div class="cheer-meta"><span id="cheer-info">이름과 연락처는 적지 말아 주세요.</span><span id="cheer-length">0 / 120</span></div>
          <p id="cheer-error" role="alert" hidden></p>
          <button type="submit" class="cheer-send" disabled>응원 보내기</button>
          <p class="cheer-privacy">찬혁만 읽는 익명 편지예요. 최대 1년간 보관하며 바다에는 등불만 표시돼요.</p>
        </form>
        <div class="cheer-thanks" hidden>
          ${envelope}<h2 tabindex="-1" id="cheer-sent">편지가 도착했어요</h2>
          <p>응원 한 줄이 바다에 등불로 남아요.</p>
          <strong>찬혁 드림</strong>
          <button type="button" class="cheer-send">돌아가기</button>
        </div>
      </div>`;
    parent.append(dock);
    document.body.append(dialog);
    const write = dock.querySelector('.cheer-write');
    const hide = dock.querySelector('.cheer-hide');
    const form = dialog.querySelector('form');
    const input = dialog.querySelector('textarea');
    const counter = dialog.querySelector('#cheer-length');
    const error = dialog.querySelector('#cheer-error');
    const send = dialog.querySelector('button[type=submit]');
    const thanks = dialog.querySelector('.cheer-thanks');
    const vp = window.visualViewport;
    const quiet = 'th.letter.quietUntil';
    let attempt, closing = false, ownsHistory = false, sending = false, composing = false;
    let collapseTimer, quieted = false;

    function shrink() {
        dock.classList.add('is-folded');
        write.setAttribute('aria-label','찬혁에게 응원 한 줄 쓰기');
        write.title = '응원 한 줄 쓰기';
    }
    function snooze(days) {
        quieted = true;
        shrink();
        try { localStorage.setItem(quiet, String(Date.now() + days * 86400000)); } catch {}
    }
    try { quieted = Number(localStorage.getItem(quiet)) > Date.now(); } catch {}
    if (sea || quieted) shrink();
    // Leave the envelope accessible on entry. Offer a full invitation
    // after returning from a first stop, without interrupting a tour.
    if (sea) document.addEventListener('sea-landfall', () => {
        try { if (Number(localStorage.getItem(quiet)) > Date.now()) return; } catch {}
        if (quieted || dialog.open || document.hidden || dock.contains(document.activeElement)) return;
        dock.classList.remove('is-folded');
        visibility.unobserve(dock);
        visibility.observe(dock);
    }, {once:true});
    hide.onclick = () => { snooze(7); write.focus({preventScroll:true}); };
    // Make room as soon as a visitor takes the wheel or drags the view.
    if (sea) parent.addEventListener('pointerdown', function steer(event) {
        if (dock.classList.contains('is-folded') || !event.target.closest('.sea__canvas,.sea-helm') || !dock.getClientRects().length) return;
        shrink();
        parent.removeEventListener('pointerdown', steer, true);
    }, true);
    // Start the timeout only after the ship has actually left port.
    const visibility = new IntersectionObserver(entries => {
        clearTimeout(collapseTimer);
        if (!entries.at(-1).isIntersecting) return;
        collapseTimer = setTimeout(() => {
            if (!dock.contains(document.activeElement) && !dock.matches(':hover')) shrink();
        }, 15000);
    });
    visibility.observe(dock);
    let sent = false;
    const pause = active => document.dispatchEvent(new CustomEvent('team-letter',{detail:active}));
    function fit() {
        if (!vp || vp.scale !== 1) return;
        dialog.style.setProperty('--post-h', Math.floor(vp.height) + 'px');
        dialog.style.setProperty('--post-y', Math.round(vp.offsetTop) + 'px');
        dialog.classList.toggle('is-short', vp.height < 440);
    }
    function open(push = true) {
        if (closing || dialog.open) return;
        quieted = true;
        if (push) {
            try {
                history.pushState({...history.state, thLetter:true}, '');
                ownsHistory = true;
            } catch { ownsHistory = false; }
        } else ownsHistory = true;
        if (sea) pause(true);
        fit();
        vp?.addEventListener('resize', fit);
        vp?.addEventListener('scroll', fit);
        dialog.showModal();
        dialog.scrollTop = 0;
        if (!thanks.hidden) dialog.querySelector('#cheer-sent').focus();
    }
    function releaseLight() {
        // Wait for the letter's history entry to pop before dismissing the cabin.
        if (!sent || !sea || closing || dialog.open) return;
        sent=false;
        document.dispatchEvent(new Event('sea-letter-lit'));
    }
    function close(fromBack = false) {
        if (!dialog.open) return;
        dialog.close();
        vp?.removeEventListener('resize', fit);
        vp?.removeEventListener('scroll', fit);
        composing = false;
        if (!fromBack && ownsHistory && history.state?.thLetter) {
            closing = true;
            history.back();
        }
        ownsHistory = false;
        if (sea) pause(false);
        if (!thanks.hidden) {
            thanks.hidden = true;
            form.hidden = false;
            dialog.setAttribute('aria-labelledby', 'cheer-title');
            shrink();
        }
        releaseLight();
        if (!parent.querySelector('.sea-directory[open]')) write.focus({preventScroll:true});
    }
    addEventListener('popstate', event => {
        if (closing || dialog.open || event.state?.thLetter) {
            event.stopImmediatePropagation();
            if (closing) { closing = false; releaseLight(); }
            else if (dialog.open) close(true);
            else if (write.getClientRects().length) open(false);
        }
    },true);
    write.onclick = () => open();
    if (sea) window.addEventListener('sea-compose', () => {
        if (parent.querySelector('dialog.sea-directory.is-cabin[open]')) open();
    });
    if (new URLSearchParams(location.search).get('compose')==='1') {
        const here = new URL(location.href);
        here.searchParams.delete('compose');
        history.replaceState(history.state, '', here);
        open();
    }
    dialog.querySelector('.cheer-close').onclick = thanks.querySelector('button').onclick = () => close();
    for (const type of ['keydown','keyup','touchstart','touchmove','touchend','wheel'])
        dialog.addEventListener(type, event => event.stopPropagation());
    dialog.addEventListener('cancel', event => { event.preventDefault(); if (!composing) close(); });
    let outside = false;
    dialog.onpointerdown = e => { outside = e.target === dialog; };
    dialog.onclick = e => { if (outside && e.target === dialog) close(); };
    input.oncompositionstart = () => { composing = true; };
    input.oncompositionend = () => { composing = false; check(); };
    function message() { return input.value.normalize('NFC').trim().replace(/\s+/gu,' '); }
    function problem(text) { error.textContent = text; error.hidden = !text; }
    function check() {
        const text = message();
        const length = Array.from(text).length;
        const blank = !/[^\p{C}\p{M}\p{Z}\p{Default_Ignorable_Code_Point}\u2800]/u.test(text);
        counter.textContent = length + ' / 120';
        input.setAttribute('aria-invalid', String(length > 120));
        send.disabled = sending || blank || length > 120;
        problem(length > 120 ? '120자 안으로 줄여 주세요.' : '');
    }
    input.oninput = check;
    form.onsubmit = async event => {
        event.preventDefault();
        if (composing || sending || send.disabled) return;
        const text = message();
        if (!attempt || attempt.message !== text) attempt = {id:crypto.randomUUID(),message:text};
        const controller = new AbortController();
        const timer = setTimeout(() => controller.abort(), 12000);
        problem('');
        sending = true;
        input.readOnly = send.disabled = true;
        send.textContent = '보내는 중…';
        try {
            const response = await fetch('https://visits.teamhyeok.com/v1/cheers', {
                method:'POST',mode:'cors',credentials:'omit',referrerPolicy:'no-referrer',
                redirect:'error',headers:{'Content-Type':'application/json'},
                body:JSON.stringify(attempt),signal:controller.signal
            });
            if (response.status === 204) {
                attempt = null;
                input.value = '';
                check();
                snooze(30);
                sent=true;
                try { localStorage.setItem('sea.my-lantern',String(Date.now())); } catch {}
                releaseLight();
                form.hidden = true;
                thanks.hidden = false;
                dialog.setAttribute('aria-labelledby','cheer-sent');
                if (dialog.open) dialog.querySelector('#cheer-sent').focus();
                else write.setAttribute('aria-label', '편지가 도착했어요. 감사 인사 보기');
            } else if (response.status === 429) problem('잠시 쉬었다가 1분 뒤에 다시 보내 주세요.');
            else if (response.status === 400 || response.status === 413) problem('내용을 확인해 주세요. 일반 글자와 이모지로 120자까지 쓸 수 있어요.');
            else throw Error();
        } catch {
            problem('도착을 확인하지 못했어요. 쓴 글은 그대로 있으니 다시 보내 주세요.');
        } finally {
            clearTimeout(timer);
            sending = false;
            input.readOnly = false;
            send.disabled = !message();
            send.textContent = '응원 보내기';
        }
    };
}
if (window.top === window) install();
