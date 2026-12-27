// Only public project metadata and coarse display settings cross this boundary.
import { lastStage } from './stages.js?v=10';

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
        audienceTier: Math.min(lastStage, Math.max(0, Math.floor(Number(ornament.audienceTier)||0)))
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
// The small decoration file is sufficient to build the city, even if the log
// takes longer. Never keep the sailing screen waiting for a missing request.
export const ornament = typeof document==='undefined' ? Promise.resolve({}) :
    read('keepsakes').catch(()=>({}));
export async function harborTier(){
    let timer;
    try {
        const config=await Promise.race([ornament,new Promise(r=>{timer=setTimeout(()=>r(null),2500);})]);
        const value=config?.audienceTier;
        if(Number.isInteger(value)&&value>=0&&value<=lastStage){
            try{localStorage.setItem('sea.harbor-tier',String(value));}catch{}
            return value;
        }
        try {return Math.max(0,Math.min(lastStage,parseInt(localStorage.getItem('sea.harbor-tier'),10)||0));}
        catch {return 0;}
    }finally{clearTimeout(timer);}
}
export const growth = typeof document==='undefined' ? Promise.resolve(empty) :
    Promise.all([catalogue,ornament])
        .then(([log,settings])=>log?commemorations(log,settings):empty).catch(()=>empty);
