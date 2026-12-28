// The flight and the reactions all use the sailing clock. Leaving an encounter
// cancels a shot, while pausing the scene also pauses the reply.
export const islandCry='으악!';
export const rootReplies=['그래 .. 넌 나랑 똑같아','역시 내 아들이야.'];

// Leave a short beat after each recording. The same clock drives the
// speech bubble, the next speaker and the cannon's aim.
export const islanders=[
    {text:'적당히 살아 그냥..',seconds:2.4},
    {text:'지팔자 지가 꼬네 ~',seconds:2.75},
    {text:'그냥 하라는대로만 살면 탄탄대론데 ..',seconds:3.5},
    {text:'뭐가 그렇게 하고 싶은게 많아 ..',seconds:3.05}
].map((actor,i)=>({...actor,talk:'island-'+(i+1)+'-talk',cry:'island-'+(i+1)+'-cry'}));
const rotation=islanders.reduce((sum,actor)=>sum+actor.seconds,0);
const clips={
    snobs:islanders.flatMap(actor=>[actor.talk,actor.cry]),
    root:rootReplies.map((_,i)=>'root-'+(i+1))
};

export function cannonDialogue(){
    const count=islanders.length;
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
            const hit=answer?.key==='snobs';
            const first=hit?(answer.i+1)%count:0;
            let age=Math.max(0,now-(hit?answer.until+.28:start+.1))%rotation;
            for(let n=0;n<count;n++){
                const i=(first+n)%count;
                if(age<islanders[i].seconds)return i;
                age-=islanders[i].seconds;
            }
            return first;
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

// Fetch only the cast of the current destination. A late response must
// never speak over another hit or follow the visitor back on deck.
export function encounterVoice(){
    const cache=new Map();
    let pending=0,playing=null;
    function load(ctx,clip){
        if(!cache.has(clip)){
            const request=fetch(new URL('../../audio/sea/'+clip+'.mp3',import.meta.url))
                .then(r=>{if(!r.ok)throw Error('Voice unavailable');return r.arrayBuffer();})
                .then(data=>ctx.decodeAudioData(data))
                .catch(()=>{cache.delete(clip);return null;});
            cache.set(clip,request);
        }
        return cache.get(clip);
    }
    function stop(){
        pending++;
        if(playing)playing.stop();
        playing=null;
    }
    return {
        stop,
        warm(output,key){
            if(output)clips[key]?.forEach(clip=>load(output.ctx,clip));
        },
        async play(output,line,fallback){
            stop();
            if(!output)return;
            const token=pending,{ctx,bus}=output;
            const clip=line.key==='root'?clips.root[line.i]:islanders[line.i][line.text?'cry':'talk'];
            const buffer=await load(ctx,clip);
            if(token!==pending)return;
            if(!buffer)return fallback?.();
            const node=ctx.createBufferSource();
            node.buffer=buffer;
            node.connect(bus);
            node.onended=()=>{if(playing===node)playing=null;node.disconnect();};
            playing=node;
            node.start();
        }
    };
}
