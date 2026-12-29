import { beacon } from './beacon.js?v=tides1';

// Keep the original local key for visitors' postcard and firework artwork.
// Store only the designs, never dates, photos, sketches or messages.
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
