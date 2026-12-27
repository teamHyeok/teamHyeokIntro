// The camera has two stable views on either side of the mast. Only the
// animation may enter the gap between them, never a gesture's target.
export const DECK_LIMIT=.89;
export const FOLLOW=.69;
export function deckZoom(){
    let pressure=0,last=0,stoppedAt=null,previous=0,direction=0,held=null;
    function reset(){
        pressure=0;stoppedAt=null;previous=0;direction=0;held=null;
    }
    function move(current,delta,now,pinch=null){
        if(!delta)return current;
        const sign=Math.sign(delta);
        const next=current*Math.exp(-delta);
        const gap=now-last;
        last=now;
        if(sign!==direction)reset();
        const outward=sign>0;
        if(outward ? current<=FOLLOW||next>DECK_LIMIT : current>=DECK_LIMIT||next<FOLLOW){
            reset();
            return next;
        }
        const stop=outward?DECK_LIMIT:FOLLOW;
        const amount=Math.abs(delta);
        if(stoppedAt===null){
            stoppedAt=now;
            held=pinch;
            direction=sign;
            previous=amount;
            return stop;
        }
        // Finger contact, not frame timing, defines one continuous pinch.
        // Only a wheel has momentum that can continue after release.
        const continuing=pinch?pinch===held:!held&&gap<155;
        if(continuing){
            if(pinch||amount>=previous*.98)pressure+=Math.min(.13,amount);
            else pressure*=.75;
            previous=amount;
            if(now-stoppedAt<115||pressure<.285)return stop;
        }
        reset();
        return outward?FOLLOW:DECK_LIMIT;
    }
    return {move,reset};
}
