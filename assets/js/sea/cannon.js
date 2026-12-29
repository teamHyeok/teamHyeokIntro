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

// All times are measured from the fourth distinct hit. Its own voice and
// recoil finish first. Reduced motion shows a single reveal, then resumes.
export const islandFinale={start:1.25,flip:3.1,end:6.05,stillEnd:2.5};

export function cannonDialogue(){
    const count=islanders.length,full=(1<<count)-1;
    let answer=null, rootTurn=0, mask=0, curtain=-Infinity, resume=-Infinity;
    const struck=Array(count).fill(-Infinity);
    const finale=now=>now>=curtain&&now<resume?now-curtain:-1;
    const turnAge=(now,start)=>now-(answer?Math.max(answer.until+.28,resume):start+.1);
    return {
        struck,finale,
        hits(now){return finale(now)>=0?full:mask;},
        reset(){
            answer=null;
            mask=0;
            curtain=resume=-Infinity;
            struck.fill(-Infinity);
        },
        impact(key,i,now,still=false){
            if(key==='snobs'){
                if(finale(now)>=0)return answer;
                struck[i]=now;
                answer={key,i,text:islandCry,until:now+1.12};
                mask|=1<<i;
                if(mask===full){
                    curtain=now;
                    resume=now+(still?islandFinale.stillEnd:islandFinale.end);
                    mask=0;
                }
            }else if(key==='root'){
                const index=rootTurn++%rootReplies.length;
                answer={key,i:index,text:rootReplies[index],until:now+3.6};
            }
            return answer;
        },
        target(now,start){
            const first=answer?.key==='snobs'?(answer.i+1)%count:0;
            let age=Math.max(0,turnAge(now,start))%rotation;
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
            const age=answer?.key===key?turnAge(now,start):now-start-.1;
            if(age<0)return null;
            if(key==='root')return {key,i:age%7<2.4?0:1};
            // A manually selected target need not be the one speaking in flight.
            return {key,i:ball?.speaker??ball?.target??this.target(now,start)};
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
