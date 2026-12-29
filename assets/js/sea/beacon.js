// The lighthouse quest belongs to this browser only. Keep a tab-local
// high-water mark even if storage is disabled or becomes read-only.
const key='sea.beacon.v1';
const stages=['key','beam','found'];
export function beaconProgress(storage){
    let stage=0;
    function current(){
        try{
            const saved=(storage??localStorage).getItem(key);
            stage=Math.max(stage,stages.indexOf(saved)+1);
        }catch{}
        return stage;
    }
    return {
        get key(){return current()>=1;},
        get beam(){return current()>=2;},
        get found(){return current()>=3;},
        unlock(name){
            const next=stages.indexOf(name)+1;
            if(next!==current()+1)return false;
            stage=next;
            try{(storage??localStorage).setItem(key,name);}catch{}
            return true;
        }
    };
}
export const beacon=beaconProgress();
