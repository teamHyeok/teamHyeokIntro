import { beacon } from './beacon.js?v=tides1';

// The passport belongs to the visitor. It knows only which moments they
// triggered, never the order, dates, photos, sketches or messages.
const key='sea.passport.v1';
const codes=['fish','frog','whale','bird','crab','quiet','wave','key','ray'];
export function stampBook(storage,progress=beacon){
    const marks=new Set();
    let recent=null,local=false;
    function refresh(){
        try{
            const raw=(storage??localStorage).getItem(key);
            if(raw&&raw.length<256){
                const list=JSON.parse(raw);
                if(Array.isArray(list))for(const id of list)if(codes.includes(id))marks.add(id);
            }
        }catch{local=true;}
        if(progress.key)marks.add('key');
        if(progress.found)marks.add('ray');
    }
    return {
        get local(){return local;},
        get latest(){return recent;},
        collect(id){
            if(!codes.includes(id)||marks.has(id))return false;
            refresh();
            if(marks.has(id))return false;
            marks.add(id);
            recent=id;
            try{
                (storage??localStorage).setItem(key,JSON.stringify([...marks]));
                local=false;
            }catch{local=true;}
            return true;
        },
        read(){
            refresh();
            return codes.filter(id=>marks.has(id));
        }
    };
}
export const stamps=stampBook();

let sheet,seen,attempt=0;
export function passportButton(head,travel){
    const open=document.createElement('button');
    open.className='atlas-book';
    open.type='button';
    open.setAttribute('aria-haspopup','dialog');
    open.innerHTML='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 3 14 1v17H5ZM5 4 16 1v2M8 17h8"/><circle cx="12" cy="10.6" r="4"/><path d="M8 10.6h8M12 7q-3 4 0 7 3-3 0-7"/></svg>항해 여권';
    if(stamps.latest&&stamps.latest!==seen)open.classList.add('is-fresh');
    head.append(open);
    open.onclick=async()=>{
        if(sheet?.active||open.hasAttribute('aria-busy'))return;
        open.setAttribute('aria-busy','true');
        try{
            const {showBook}=await import('./pass-art.js?v=tides1'+(attempt?'&retry='+attempt:''));
            if(!open.isConnected||!open.getClientRects().length)return;
            sheet=showBook(head.closest('.sea'),stamps,beacon,travel);
            seen=stamps.latest;
            open.classList.remove('is-fresh');
        }catch{
            attempt++;
            if(open.isConnected)open.textContent='여권 다시 열기';
        }finally{open.removeAttribute('aria-busy');}
    };
}
export function putAway(){
    if(!sheet?.active)return false;
    sheet.close();return true;
}
