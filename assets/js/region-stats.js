(() => {
    const onSite = origin => origin === 'https://teamhyeok.com' || origin === 'https://www.teamhyeok.com';
    if (window.top !== window || !onSite(location.origin) || navigator.webdriver) return;
    if (/(?:^|[?&#/])(debug|feedback)(?:[=&#/]|$)/i.test(location.search + location.hash)) return;

    function count() {
        if (document.prerendering || document.visibilityState !== 'visible') return;
        document.removeEventListener('visibilitychange', count);
        document.removeEventListener('prerenderingchange', count);
        if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1') return;
        try {
            if (localStorage.getItem('th-region-stats-off') === '1') return;
            const internal = document.referrer && onSite(new URL(document.referrer).origin);
            fetch('https://visits.teamhyeok.com/v1/count', {
                method: 'POST', mode: 'cors', credentials: 'omit', referrerPolicy: 'no-referrer',
                keepalive: true, redirect: 'error', headers: { 'Content-Type': 'text/plain' },
                body: internal ? 'view' : 'entry'
            }).catch(() => {});
        } catch {
            // Skip this page if the privacy preference cannot be read.
        }
    }
    document.addEventListener('visibilitychange', count);
    document.addEventListener('prerenderingchange', count);
    count();
})();
