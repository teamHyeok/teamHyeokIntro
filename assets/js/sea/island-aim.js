import { M } from './geom.js';

const labels=['정장 입은 사람','모자 쓴 사람','골프채 든 사람','잔 든 사람'];

// Project the idle pose rather than a windmilling arm. A finger aiming
// at a recovering character should not hit the neighbour by accident.
export function footprints(people,vp,width,height){
    return people.map(p=>{
        const m=M.mul(vp,M.mul(p.on.m,p.at));
        const [fx,fy,,depth]=M.pt(m,[0,0,0]);
        const [hx,hy]=M.pt(m,[0,1.9,0]);
        const h=Math.max(1,(hy-fy)*height*.5);
        return {
            x:Math.round((1+(fx+hx)*.5)*width*.5),
            y:Math.round((1-fy)*height*.5),
            h:Math.round(h),w:Math.round(h*.37*p.wide),
            visible:depth>0&&Math.abs(fx)<1.1&&fy<1.1&&hy>-1.1
        };
    });
}

export function aimedAt(spots,x,y){
    let hit=-1,best=Infinity;
    for(const [i,s] of spots.entries()){
        if(!s.visible)continue;
        const dx=Math.abs(x-s.x),dy=Math.abs(y-s.y+s.h/2);
        if(dx>Math.max(23,s.w*.6)||dy>Math.max(23,s.h*.5+10))continue;
        // Prefer the closest column when projected targets overlap on a phone.
        const score=dx+dy*.08;
        if(score<best){best=score;hit=i;}
    }
    return hit;
}

export function reloading(now,last,still){
    // The next shot takes at least half a second to land. Reserve the
    // whole cry in reduced motion, where a shot lands immediately.
    return now-last<(still?1.12:.62);
}

export function islandAim(root,card,fire){
    const group=document.createElement('div');
    group.className='island-aim';
    group.hidden=true;
    const fireButton=card.querySelector('button');
    const label=document.createElement('span');
    const row=document.createElement('span');
    row.className='island-marks';
    row.setAttribute('aria-hidden','true');
    let spots=[],hover=-1,mode='',target=-1,score=-1;
    const actors=labels.map((text,i)=>{
        const b=document.createElement('button');
        b.type='button';
        b.setAttribute('aria-label',text+'에게 대포 쏘기');
        b.onclick=()=>fire(i);
        group.append(b);row.append(document.createElement('i'));
        return b;
    });
    root.insertBefore(group,card);
    function open(){
        group.hidden=false;
        fireButton.replaceChildren(label,row);
        fireButton.classList.add('island-fire');
    }
    function close(){
        group.hidden=true;
        hover=target=score=-1;mode='';spots=[];
        fireButton.classList.remove('island-fire');
        fireButton.removeAttribute('aria-disabled');
        fireButton.removeAttribute('aria-label');
    }
    function move(x,y){
        hover=aimedAt(spots,x,y);
        return hover>=0;
    }
    function update(people,vp,auto,shot,charging,curtain,mask){
        spots=footprints(people,vp,innerWidth,innerHeight);
        const focused=actors.indexOf(document.activeElement);
        const chosen=curtain?-1:shot??(focused>=0?focused:hover>=0?hover:auto);
        const state=curtain?'':shot!=null||charging?'장전 중':'대포 쏘기';
        for(const [i,b] of actors.entries()){
            const s=spots[i];
            if(b.hidden===s.visible)b.hidden=!s.visible;
            if(!s.visible)continue;
            const prev=b.spot;
            if(s.x!==prev?.x||s.y!==prev?.y)b.style.transform='translate('+s.x+'px,'+s.y+'px) translate(-50%,-100%)';
            if(s.w!==prev?.w)b.style.width=Math.max(20,s.w)+'px';
            if(s.h!==prev?.h)b.style.height=s.h+'px';
            b.spot=s;
            if(target!==chosen)b.classList.toggle('aimed',chosen===i);
            if(score!==mask)row.children[i].classList.toggle('lit',!!(mask&(1<<i)));
        }
        if(mode!==state||target!==chosen||score!==mask){
            const hit=actors.filter((_,i)=>mask&(1<<i)).length;
            label.textContent=state||'명중!';
            fireButton.setAttribute('aria-label',label.textContent+' · '+hit+'명 명중');
            const locked=String(curtain||shot!=null||charging);
            for(const b of [...actors,fireButton])b.setAttribute('aria-disabled',locked);
            group.classList.toggle('charging',locked==='true');
            score=mask;target=chosen;mode=state;
        }
    }
    return {open,close,move,update,at:(x,y)=>aimedAt(spots,x,y)};
}
