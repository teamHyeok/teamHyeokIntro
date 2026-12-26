// Zoom ratios are logarithmic so a trackpad, a wheel and two fingers
// encounter the same stop at the widest on-deck focal length.
export const DECK_LIMIT=.89;
const FOLLOW=.69;
export function deckZoom(){
    let pressure=0,last=0,stoppedAt=null,previous=0;
    function reset(){
        pressure=0;stoppedAt=null;previous=0;
    }
    function move(current,delta,now){
        const next=current*Math.exp(-delta);
        const gap=now-last;
        last=now;
        if(delta<=0){
            reset();
            // A small reverse gesture should take us all the way back on
            // board, never leave the camera lodged inside the sail.
            if(current<DECK_LIMIT&&next>FOLLOW+.026)return Math.max(DECK_LIMIT,Math.min(1,next));
            return next;
        }
        if(current<DECK_LIMIT)return next;
        if(next>DECK_LIMIT)return next;
        if(stoppedAt===null){
            stoppedAt=now;
            previous=delta;
            return DECK_LIMIT;
        }
        // Let a separate gesture through. A continuous roll has to push
        // further, while a decaying inertial tail stays on deck.
        if(gap<155){
            if(delta>=previous*.98)pressure+=Math.min(.13,delta);
            else pressure*=.75;
            previous=delta;
            if(now-stoppedAt<115||pressure<.285)return DECK_LIMIT;
        }
        reset();
        return FOLLOW;
    }
    return {move,reset};
}
