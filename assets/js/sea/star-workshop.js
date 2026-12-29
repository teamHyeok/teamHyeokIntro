import { M, V } from './geom.js';
import { maxPaths, maxPoints, pointsIn, skyPlane, trace } from './constellation.js?v=tides1';
import { moonTrails } from './moon-trails.js?v=tides1';

// Remove the least significant interior points when a long, fast stroke
// reaches the mesh limit. Keep sharp corners and both endpoints.
export function prune(paths,keep){
    let count=pointsIn(paths);
    while(count>keep){
        let line,index,least=Infinity;
        for(const stroke of paths){
            for(let i=1;i<stroke.length-1;i++){
                const [a,b]=stroke[i-1],[x,y]=stroke[i],[c,d]=stroke[i+1];
                const area=Math.abs((x-a)*(d-b)-(y-b)*(c-a));
                const importance=area+.09*((c-a)**2+(b-d)**2);
                if(importance<least){line=stroke;index=i;least=importance;}
            }
        }
        if(!line)break;
        line.splice(index,1);count--;
    }
}
function cat(){
    return [
        [[220,503],[203,174],[410,317],[590,317],[797,174],[780,503],[832,660],[690,773],[500,820],[310,773],[168,660],[220,503]],
        [[359,546]],[[641,546]],
        [[440,629],[500,650],[560,629]],
        [[278,613],[69,587]],[[283,670],[80,712]],
        [[722,613],[931,587]],[[717,670],[920,712]]
    ];
}

export function starDesk(root,{book,refresh,finish,play}){
    const view=document.createElement('dialog');
    view.className='sky-desk';
    view.setAttribute('aria-labelledby','sky-heading');
    view.innerHTML=`
      <div class="sky-caption"><h2 id="sky-heading">나의 별자리</h2>
        <p role="status">점을 찍거나 선을 그어 보세요.</p>
      </div>
      <button data-cancel>돌아가기</button>
      <div class="sky-paper" role="application" tabindex="0" aria-label="별자리 그리기. 방향키로 이동, 스페이스로 점 찍기, 엔터로 선 끝내기">
        <i hidden></i>
      </div>
      <div class="sky-kit">
        <div><button data-sample>고양이 예시</button><button data-undo>한 획 취소</button><button data-clear>비우기</button></div>
        <button data-save>별로 남기기</button>
        <small>이 브라우저에만 저장돼요</small>
      </div>`;
    root.append(view);
    const $=s=>view.querySelector(s),pad=$('.sky-paper'),cursor=$('i');
    const note=$('[role=status]'),save=$('[data-save]');
    const ink=moonTrails();
    let paths=[],stroke=null,id=null,bounds,keyboard=[500,500],changed=false;
    function controls(){
        $('[data-undo]').disabled=$('[data-clear]').disabled=!paths.length;
        save.disabled=!changed||(!paths.length&&!book.filled);
        save.textContent=paths.length||!book.filled?'별로 남기기':'저장한 별 지우기';
        refresh();
    }
    function end(){
        stroke=null;id=null;
    }
    function begin(point){
        if(paths.length>=maxPaths){
            note.textContent='열두 획을 다 썼어요. 한 획을 취소할 수 있어요.';
            return false;
        }
        stroke=[point];paths.push(stroke);
        changed=true;
        note.textContent='점을 찍거나 선을 그어 보세요.';
        if(pointsIn(paths)>maxPoints)prune(paths,maxPoints-16);
        play('chime');
        controls();return true;
    }
    function append(point,spacing){
        const last=stroke.at(-1);
        if(Math.hypot(point[0]-last[0],point[1]-last[1])<spacing)return;
        stroke.push(point);
        if(pointsIn(paths)>maxPoints)prune(paths,maxPoints-16);
        refresh();
    }
    function position(e){
        const q=n=>Math.round(1000*Math.max(0,Math.min(1,n)));
        return [q((e.clientX-bounds.left)/bounds.width),q((e.clientY-bounds.top)/bounds.height)];
    }
    pad.onpointerdown=e=>{
        if(e.button||!e.isPrimary||id!==null)return;
        cursor.hidden=true;end();bounds=pad.getBoundingClientRect();
        if(!begin(position(e)))return;
        id=e.pointerId;
        pad.setPointerCapture(id);
    };
    pad.onpointermove=e=>{if(e.pointerId===id)append(position(e),32);};
    pad.onpointerup=e=>{
        if(e.pointerId!==id)return;
        append(position(e),16);end();
    };
    pad.onpointercancel=pad.onlostpointercapture=e=>{if(id===e.pointerId)end();};
    pad.onblur=()=>{if(id===null){cursor.hidden=true;end();}};
    pad.onkeydown=e=>{
        if(id!==null)return;
        const vector={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowUp:[0,-1],ArrowDown:[0,1]}[e.key];
        if(!vector&&![' ','Enter'].includes(e.key))return;
        e.preventDefault();cursor.hidden=false;
        if(vector)keyboard=keyboard.map((x,i)=>Math.min(1000,Math.max(0,x+vector[i]*(e.shiftKey?10:50))));
        else if(e.key==='Enter')end();
        else if(e.repeat)return;
        else if(stroke)append(keyboard,2);
        else if(!begin(keyboard))return;
        cursor.style.left=keyboard[0]*.1+'%';cursor.style.top=keyboard[1]*.1+'%';
        const label=vector?'스페이스로 점 찍기 · 엔터로 선 끝내기':
            e.key==='Enter'?paths.length+'획 완성':paths.length+'번째 획 · 점 '+stroke.length+'개';
        if(note.textContent!==label)note.textContent=label;
    };
    const measure=()=>{
        const next=pad.getBoundingClientRect();
        // The initial observer notification can arrive after the first
        // keyboard point or pointerdown. Only an actual move ends a line.
        if(bounds&&['width','height','left','top'].some(k=>bounds[k]!==next[k]))end();
        bounds=next;refresh();
    };
    const resize=new ResizeObserver(measure);
    function edit(lines){
        end();paths=lines;changed=true;
        note.textContent='점을 찍거나 선을 그어 보세요.';
        controls();
    }
    function close(result){
        if(!view.open)return;
        end();resize.disconnect();
        view.close();root.classList.remove('is-sketching');
        finish(result);
    }
    view.oncancel=e=>{e.preventDefault();close();};
    view.onkeydown=e=>{
        if(e.key==='Escape'){e.preventDefault();if(!e.repeat)close();}
        e.stopPropagation();
    };
    $('[data-cancel]').onclick=()=>close();
    $('[data-sample]').onclick=()=>edit(cat());
    $('[data-clear]').onclick=()=>edit([]);
    $('[data-undo]').onclick=()=>edit(paths.slice(0,-1));
    save.onclick=()=>{
        if(!paths.length){
            if(book.erase())close('erased');
            else note.textContent='이 브라우저에서 지우지 못했어요.';
            return;
        }
        const stored=book.write(paths);
        play('chime');close(stored?'saved':'local');
    };
    function open(){
        if(view.open)return;
        paths=book.read();changed=false;
        note.textContent='점을 찍거나 선을 그어 보세요.';
        root.classList.add('is-sketching');
        keyboard=[500,500];cursor.hidden=true;
        view.showModal();measure();resize.observe(pad);controls();
    }

    function sketch(cam,time,still){
        const range=64;
        const size=range*2*Math.tan(cam.fov*.5)*bounds.width/innerHeight;
        const at=skyPlane(cam.eye,cam.dir,range,size);
        ink.reset();
        const now=still?0:time;
        trace(ink,paths,at,size,now);
        // A young ray swims around the latest mark without covering the
        // pen. A stationary ray settles above it for reduced motion.
        const [x,y]=paths.at(-1)?.at(-1)??[500,458];
        const side=x>716?-1:1;
        const q=[x+side*(104+39*Math.cos(now*1.76)),y-75-31*Math.sin(now*1.76)];
        const p=at(q);
        const scale=size*.0058;
        const spin=M.mul(M.ry(.42*side),M.mul(M.rx(.15),M.rz(.39*side+.22*Math.sin(now))));
        const m=M.mul(M.t(...p),M.mul(spin,M.s(scale,scale,scale)));
        return {m,phase:now*2.76,draw:ink.draw};
    }
    return {open,close,sketch,get active(){return view.open;}};
}
