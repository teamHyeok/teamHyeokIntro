// Only public project metadata and two display settings cross this boundary.
export function commemorations(log, ornament = {}, now = Date.now()) {
    const latest = log.snapshots.at(-1);
    const first = log.snapshots[0].date;
    const today = new Date(now + 9*3600000).toISOString().slice(0,10);
    const years = +today.slice(0,4) - +first.slice(0,4) - Number(today.slice(5)<first.slice(5));
    return {
        products: latest.apps.length,
        crew: new Set(latest.apps.flatMap(id => log.products[id]?.developers || [])).size,
        years: Math.max(0,years),
        firstSale: ornament.firstSale===true,
        audienceTier: Math.min(5, Math.max(0, Math.floor(Number(ornament.audienceTier)||0)))
    };
}
async function read(name) {
    const url=new URL('../../data/'+name+'.json',import.meta.url);
    const res=await fetch(url,{cache:'no-cache'});
    if(!res.ok)throw Error(name);
    return res.json();
}
const empty={products:0,crew:0,years:0,firstSale:false,audienceTier:0};
export const catalogue = typeof document==='undefined' ? Promise.resolve(null) :
    read('voyage-log').catch(()=>null);
export const growth = typeof document==='undefined' ? Promise.resolve(empty) :
    Promise.all([catalogue,read('keepsakes').catch(()=>({}))])
        .then(([log,settings])=>log?commemorations(log,settings):empty).catch(()=>empty);
