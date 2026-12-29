/** View the actual harbour through a separate lens. Time spent here
 * never feeds into the paused course, weather or encounters at sea. */
import { hex, V } from './geom.js';
import { PALETTES } from './sky.js?v=20270218';

const evening={
    ...PALETTES.night,top:hex('#050523'),mid:hex('#131848'),low:hex('#4c386c'),
    horF:hex('#d38082'),horB:hex('#81558f'),seaA:hex('#060e32'),seaB:hex('#272b58'),
    L:V.norm([-.36,.17,.92]),moonR:.047,fog:.00063
};

export function nightShow(root,{plate,earned,skyShow,still,refresh,close,sound,snap}){
    const show=skyShow(earned,plate,()=>sound.play('festival'));
    const dialog=document.createElement('dialog');
    dialog.className='sea-festival';
    dialog.setAttribute('aria-label',plate.title+' · 항구의 불꽃놀이');
    dialog.innerHTML=`
        <header><button data-leave>‹　여권으로</button><button data-shot>사진 저장</button></header>
        <button data-skyfire aria-label="${plate.title} 불꽃 쏘기"></button>
        <footer><span role="status">하늘을 눌러 보세요</span>
          <button data-replay hidden>다시 보기</button>
        </footer>`;
    const $=sel=>dialog.querySelector(sel);
    let time=still?3.16:0,paused=still;
    const replay=$('[data-replay]'),tip=$('footer span'),save=$('[data-shot]');
    $('[data-leave]').onclick=close;
    $('[data-skyfire]').onclick=e=>{
        const bounds=dialog.getBoundingClientRect();
        const x=e.detail?(e.clientX-bounds.left)/bounds.width:.5;
        const y=e.detail?(e.clientY-bounds.top)/bounds.height:.29;
        show.launch(time,x,y,paused);
        tip.hidden=true;
        refresh();
    };
    replay.onclick=()=>{
        show.begin();time=0;
        replay.hidden=true;
        $('[data-skyfire]').focus({preventScroll:true});
        refresh();
    };
    save.onclick=async()=>{
        if(save.hasAttribute('aria-busy'))return;
        save.setAttribute('aria-busy','true');
        try{
            await snap(dialog);
            save.textContent='저장 완료';
        }catch{save.textContent='다시 저장';}
        finally{save.removeAttribute('aria-busy');}
    };
    dialog.oncancel=e=>{e.preventDefault();close(e);};
    dialog.onkeydown=e=>{
        e.stopPropagation();
        if(e.key==='Escape'){e.preventDefault();if(!e.repeat)close(e);}
    };
    root.append(dialog);
    try{dialog.showModal();}
    catch(error){dialog.remove();throw error;}
    root.classList.add('is-festival');
    return {
        close(){
            root.classList.remove('is-festival');
            dialog.close();dialog.remove();
        },
        step(dt,reduced){
            if(!reduced)time+=dt;
        },
        draw(R,W,reduced){
            if(paused!==reduced){
                paused=reduced;time=reduced?3.16:0;show.begin();
            }
            const aspect=R.c.clientWidth/R.c.clientHeight,span=W.port.harbor.span;
            const distance=Math.max(175,Math.min(1040,span*Math.max(.57,.85/Math.max(aspect,1))+40));
            const cam={eye:[0,distance*.055,W.HZ-distance],dir:V.norm([0,.14,1]),fov:.88};
            const {ink,brilliance:k}=show.frame(time,cam,aspect,distance*1.42,paused);
            const pal={...evening,sun:[.88+k,.8+k*.7,.94+k*.56]};
            if(time>5&&!paused)tip.hidden=true;
            replay.hidden=paused||!show.done;
            W.port.harbor.step(time,paused);
            R.draw({port:W.port,pal,cam,still:paused,t:time,elapsed:time,signature:ink,
                giant:[6000,0,6000],go:[0,0],vortex:[6000,6000,1,0],warm:[span*.49,W.HZ-30,62,1],
                ships:[6000,6000,1,0,6000,6000,1,0,6000,6000,1,0],
                shipSizes:[0,29,8,0,0,29,8,0,0,29,8,0],spray:false,
                lights:[{p:[0,8,W.HZ-6],r:120,c:[.6+k,.32+k,.14+k]}],speed:0});
        }
    };
}
