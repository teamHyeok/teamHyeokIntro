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
const emblem='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="m5 3 14 1v17H5ZM5 4 16 1v2M8 17h8"/><circle cx="12" cy="10.6" r="4"/><path d="M8 10.6h8M12 7q-3 4 0 7 3-3 0-7"/></svg>';

// Share the ship's existing tools, so the invitation moves aside during a tour,
// camera use or steering. Check storage on a return, never per animation frame.
let previous=[],fresh,deck;
export function deckPassport(root,open){
    deck=document.createElement('button');
    deck.type='button';
    deck.className='deck-passport';
    deck.setAttribute('aria-haspopup','dialog');
    deck.innerHTML=emblem+'<span><span class="deck-prefix">항해 </span>여권</span><b aria-hidden="true"></b>';
    deck.onclick=()=>open(deck);
    root.querySelector('.sea-journal-tools').append(deck);
    previous=stamps.read();
    refreshPassport();
    window.addEventListener('storage',refreshPassport);
}
export function refreshPassport(){
    if(!deck)return;
    const earned=stamps.read();
    const latest=earned.find(id=>!previous.includes(id));
    if(latest)fresh=latest;
    const count=earned.length+'/'+codes.length;
    const badge=deck.querySelector('b');
    if(badge.textContent!==count)badge.textContent=count;
    deck.classList.toggle('is-new',!!fresh);
    deck.setAttribute('aria-label','항해 여권 열기, '+(fresh?'새 도장, ':'')+'도장 '+codes.length+'개 중 '+earned.length+'개');
    previous=earned;
}
export function collectStamp(id){
    if(stamps.collect(id))refreshPassport();
}
export function passportButton(head,travel,release){
    const open=document.createElement('button');
    open.className='atlas-book';
    open.type='button';
    open.setAttribute('aria-haspopup','dialog');
    open.innerHTML=emblem+'항해 여권';
    if(fresh||stamps.latest&&stamps.latest!==seen)open.classList.add('is-fresh');
    head.append(open);
    open.onclick=()=>show();
    async function show(selected,fromDeck=false){
        if(sheet?.active||open.hasAttribute('aria-busy'))return;
        open.setAttribute('aria-busy','true');
        try{
            const {showBook}=await import('./pass-art.js?v=trail1'+(attempt?'&retry='+attempt:''));
            if(!open.isConnected||!open.getClientRects().length)return;
            sheet=showBook(head.closest('.sea'),stamps,beacon,travel,{
                selected:selected??fresh,fromDeck,release
            });
            fresh=null;
            refreshPassport();
            seen=stamps.latest;
            open.classList.remove('is-fresh');
        }catch{
            attempt++;
            if(open.isConnected)open.textContent='여권 다시 열기';
        }finally{open.removeAttribute('aria-busy');}
    }
    return show;
}
export function putAway(){
    if(!sheet?.active)return false;
    const current=sheet;sheet=null;
    current.close();
    // A deck shortcut has no intermediate chart to go back to.
    return !current.fromDeck;
}
