// Short wayfinding captions. Names, icons, platforms and links all come from the catalogue.
const captions = {
    yesulgadeul: '공모전과 콩쿠르 마감 일정',
    'kkangtong-phone': '꼭 쓰는 앱만 남기는 글자 위젯',
    hyeokmyeonggadeul: '전국 집회와 행진 일정',
    sajupinggye: '생일로 읽는 오늘의 핑계와 사주',
    'study-timer': '자리 비운 시간을 빼 주는 공부 타이머',
    'sowa-filter': '필터를 입혀 찍는 카메라',
    yusulga: '주짓수·레슬링·유도 커뮤니티',
    'ppallae-mystery': '빨래방 사건을 푸는 무료 추리 게임',
    'please-sleep': '일어날 시간에 맞춘 수면 알람',
    donelog: '하루를 모아 보는 3초 영상 일기',
    'self-affirm': '나를 응원하는 문장 알림',
    'nyangnyang-tuner': '기타와 베이스 등 악기 조율',
    geuljaengideul: '한 장씩 넘겨 읽는 짧은 글',
    jomooljomool: '손끝으로 즐기는 말랑이 촉감 놀이',
    'sojung-filter': '사진과 영상에 입히는 필름 색감',
    dare30: '매일 습관을 기록하는 챌린지',
    'aeiou-kr': '손글씨와 발음으로 배우는 한글',
    'aeiou-jp': '히라가나부터 시작하는 일본어',
    jiujitsu: '달력과 지도로 찾는 주짓수 대회',
    'black-white-chef': '방송에 나온 셰프들의 식당 지도'
};
const filters = [
    ['전체', () => true],
    ['게임', a => a.category === 'GameApplication'],
    ['웹', a => /Web/i.test(a.platform)],
    ['iPhone', a => !!a.appStoreId],
    ['Android', a => !!a.androidUrl]
];
const icon = path => '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="' + path + '"/></svg>';
const node = (tag, cls, text) => {
    const el = document.createElement(tag);
    el.className = cls;
    if (text) el.textContent = text;
    return el;
};
const normalize = text => text.normalize('NFC').toLowerCase().replace(/[\s·-]/g, '');
const initials = text => text.replace(/[가-힣]/g, ch => 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor((ch.charCodeAt(0) - 44032) / 588)]);

// Safari can leave the layout viewport behind the keyboard. Track just the
// visible area for as long as the search field has focus.
function fitKeyboard(input, panel) {
    const vp = window.visualViewport;
    if (!vp) return;
    let afterTap;
    const fit = () => {
        if (vp.height + 90 < innerHeight && vp.scale === 1) {
            panel.classList.add('port-typing');
            panel.classList.toggle('port-compact', vp.height < 285);
            panel.style.setProperty('--port-visible', Math.floor(vp.height) + 'px');
            panel.style.setProperty('--port-top', Math.round(vp.offsetTop) + 'px');
        } else clear();
    };
    function clear() {
        panel.classList.remove('port-typing', 'port-compact');
        panel.style.removeProperty('--port-visible');
        panel.style.removeProperty('--port-top');
    }
    // Removing a focused input during navigation need not fire blur.
    const removal = new MutationObserver(() => {
        if (!input.isConnected) detach();
    });
    function detach() {
        removal.disconnect();
        vp.removeEventListener('resize', fit);
        vp.removeEventListener('scroll', fit);
        clearTimeout(afterTap);
        clear();
    }
    input.addEventListener('focus', () => {
        removal.observe(panel.querySelector('.sea__body'), {childList: true});
        clearTimeout(afterTap);
        fit();
        vp.addEventListener('resize', fit);
        vp.addEventListener('scroll', fit);
    });
    input.addEventListener('blur', () => {
        vp.removeEventListener('resize', fit);
        vp.removeEventListener('scroll', fit);
        // A tap on a result blurs the field before click. Keep the target
        // under the finger until the browser has dispatched that click.
        afterTap = setTimeout(detach, 250);
    });
}

export function ports(box, apps) {
    const panel = box.closest('.sea__panel');
    const top = node('div', 'port-tools');
    const title = node('div', 'port-title');
    const count = node('span', 'port-count');
    count.setAttribute('role', 'status');
    count.setAttribute('aria-atomic', 'true');
    title.innerHTML = icon('M12 8v13M7 11h10M3 15c1 4 5 6 9 6s8-2 9-6M2 18l1-4 4 2m10 0 4-2 1 4M15 5a3 3 0 1 1-6 0 3 3 0 0 1 6 0');
    title.append(box.querySelector('h2'), count);

    const search = node('div', 'port-search');
    search.innerHTML = icon('M17 17l5 5M19 11a8 8 0 1 1-16 0 8 8 0 0 1 16 0');
    const input = node('input', 'port-query');
    input.type = 'search';
    input.placeholder = '이름이나 용도로 찾기';
    input.setAttribute('aria-label', '서비스 이름이나 용도로 검색');
    input.autocomplete = 'off';
    input.enterKeyHint = 'search';
    input.spellcheck = false;
    const clear = node('button', 'port-clear');
    clear.type = 'button';
    clear.innerHTML = icon('M6 6l12 12M18 6 6 18');
    clear.setAttribute('aria-label', '검색어 지우기');
    search.append(input, clear);
    fitKeyboard(input, panel);

    const tabs = node('div', 'port-filters');
    tabs.setAttribute('role', 'group');
    tabs.setAttribute('aria-label', '서비스 필터');
    let selected = 0;
    filters.forEach(([text], i) => {
        const b = node('button', 'port-filter', text);
        b.type = 'button';
        b.onclick = () => { selected = i; update(); };
        tabs.append(b);
    });
    top.append(title, search, tabs);
    const grid = node('div', 'sea-shops');
    const rows = apps.map(app => {
        const a = document.createElement('a'), img = new Image();
        a.href = app.page;
        img.src = app.icon;
        img.alt = '';
        img.loading = 'lazy';
        const caption = captions[app.slug] || app.groupLabel || app.tagline;
        const label = node('span', 'port-info');
        label.append(node('strong', 'port-name', app.name), node('span', 'port-caption', caption));
        a.append(img, label);
        if (app.status === 'soon') a.append(node('small', 'port-soon', '출시 예정'));
        const external = a.origin !== location.origin;
        if (external) {
            a.target = '_blank';
            a.rel = 'noopener';
            a.append(node('span', 'port-reader', '새 창에서 열기'));
        }
        a.insertAdjacentHTML('beforeend', icon(external ? 'M6 18 18 6M6 6h12v12' : 'M9 5l7 7-7 7'));
        grid.append(a);
        const index = [app.name, initials(app.name), caption, app.slug, app.tagline, app.keywords, app.groupLabel].map(s => normalize(s || '')).join('|');
        return {app, a, index};
    });
    const empty = node('div', 'port-empty');
    const reset = node('button', 'port-reset', '모든 서비스 보기');
    reset.type = 'button';
    empty.append(node('p', 'port-none', '조건에 맞는 서비스가 없어요.'), reset);
    box.append(top, grid, empty);

    function update() {
        const words = input.value.trim().split(/\s+/).map(normalize);
        let total = 0;
        for (const {app, a, index} of rows) {
            a.hidden = !filters[selected][1](app) || !words.every(word => index.includes(word));
            if (!a.hidden) total++;
        }
        Array.from(tabs.children).forEach((b, i) => b.setAttribute('aria-pressed', String(selected === i)));
        count.textContent = total + '개';
        clear.hidden = !input.value;
        empty.hidden = !!total;
        panel.scrollTop = 0;
    }
    input.oninput = update;
    const clearQuery = () => { input.value = ''; update(); input.focus({preventScroll:true}); };
    input.onkeydown = e => {
        if (e.isComposing) return;
        if (e.key === 'Escape' && input.value) {
            e.preventDefault();
            clearQuery();
        } else if (e.key === 'Enter' || e.key === 'ArrowDown') {
            e.preventDefault();
            // A sticky search field can sit above the last row. Reveal
            // the first result before passing keyboard focus to it.
            panel.scrollTop = 0;
            (grid.querySelector('a:not([hidden])') || reset).focus({preventScroll:true});
        }
    };
    clear.onclick = clearQuery;
    reset.onclick = () => { input.value = ''; selected = 0; update(); tabs.firstElementChild.focus({preventScroll:true}); };
    update();
}
