// The flight and the reactions all use the sailing clock. Leaving an encounter
// cancels a shot, while pausing the scene also pauses the reply.
export const islandCry='으악!';
export const rootReplies=['그래 .. 넌 나랑 똑같아','역시 내 아들이야.'];

export function cannonDialogue(count){
    let answer=null, rootTurn=0;
    const struck=Array(count).fill(-Infinity);
    return {
        struck,
        reset(){
            answer=null;
            struck.fill(-Infinity);
        },
        impact(key,i,now){
            if(key==='snobs'){
                struck[i]=now;
                answer={key,i,text:islandCry,until:now+1.12};
            }else if(key==='root'){
                const index=rootTurn++%rootReplies.length;
                answer={key,i:index,text:rootReplies[index],until:now+3.6};
            }
            return answer;
        },
        target(now,start){
            if(answer?.key==='snobs'){
                const turns=Math.floor(Math.max(0,now-answer.until-.28)/2.4);
                return (answer.i+1+turns)%count;
            }
            return Math.floor(Math.max(0,now-start-.1)/2.4)%count;
        },
        line(key,now,start,ball){
            if(key!=='snobs'&&key!=='root')return null;
            if(answer?.key===key&&now<answer.until)return answer;
            const age=answer?.key===key?now-answer.until-.28:now-start-.1;
            if(age<0)return null;
            if(key==='root')return {key,i:age%7<2.4?0:1};
            // Lock the speaker during flight, even across a change of turn.
            return {key,i:ball?.target??this.target(now,start)};
        }
    };
}

// Decode only when the vortex is visited with audio enabled. A late load
// must never speak over another hit or follow the visitor back on deck.
export function whirlpoolVoice(){
    const cache=[];
    let pending=0,playing=null;
    function load(ctx,i){
        return cache[i]??=fetch(new URL('../../audio/sea/root-'+(i+1)+'.mp3',import.meta.url))
            .then(r=>{if(!r.ok)throw Error('Voice unavailable');return r.arrayBuffer();})
            .then(data=>ctx.decodeAudioData(data))
            .catch(()=>cache[i]=null);
    }
    function stop(){
        pending++;
        if(playing)playing.stop();
        playing=null;
    }
    return {
        stop,
        warm(output){
            if(output)rootReplies.forEach((_,i)=>load(output.ctx,i));
        },
        async play(output,i,fallback){
            stop();
            if(!output)return fallback();
            const token=pending,{ctx,bus}=output;
            const buffer=await load(ctx,i);
            if(token!==pending)return;
            if(!buffer)return fallback();
            const node=ctx.createBufferSource();
            node.buffer=buffer;
            node.connect(bus);
            node.onended=()=>{if(playing===node)playing=null;node.disconnect();};
            playing=node;
            node.start();
        }
    };
}
