// First appearance on the public home, even after a relisting or reordering.
export function firstListings(archive) {
    const dates=new Map();
    for(const s of [...(archive?.snapshots || [])].sort((a,b)=>a.date.localeCompare(b.date))) {
        for(const id of s.apps) if(!dates.has(id))dates.set(id,s.date);
    }
    return dates;
}
