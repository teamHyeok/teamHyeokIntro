// A page load contributes one to the site's daily total. No URL, referrer or identifier.
(() => {
    if (navigator.webdriver || /(?:^|[?&#/])(debug|feedback)(?:[=&#/]|$)/i.test(location.search + location.hash)) return;
    let counted = false;
    function count() {
        if (counted || document.prerendering || document.visibilityState !== 'visible') return;
        counted = true;
        document.removeEventListener('visibilitychange', count);
        document.removeEventListener('prerenderingchange', count);
        try {
            if (navigator.globalPrivacyControl || navigator.doNotTrack === '1' || window.doNotTrack === '1' ||
                localStorage.getItem('th-region-stats-off') === '1') return;
            fetch('https://visits.teamhyeok.com/v1/work-view', {
                method:'POST', mode:'cors', credentials:'omit', referrerPolicy:'no-referrer',
                keepalive:true, redirect:'error', headers:{'Content-Type':'text/plain'}, body:'view'
            }).catch(() => {});
        } catch { /* Stats must never interfere with the work. */ }
    }
    document.addEventListener('visibilitychange', count);
    document.addEventListener('prerenderingchange', count);
    count();
})();
