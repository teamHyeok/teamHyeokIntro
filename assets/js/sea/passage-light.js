import { hex, V } from './geom.js';

const smooth=(a,b,x)=>{
    const t=Math.max(0,Math.min(1,(x-a)/(b-a)));
    return t*t*(3-2*t);
};
// Tint the water, both sides of the horizon and the reflection in concert.
// Keep the chosen hour and the position of the real sky light underneath.
function theme(deep,face,crest,low,horizon,moon,aurora,rain,glitter){
    return {
        colors:{seaA:hex(deep),seaB:hex(face),seaC:hex(crest),low:hex(low),
            horF:hex(horizon),horB:V.mix(hex(low),hex(horizon),.49),moon:hex(moon)},
        aurora,rain,glitter
    };
}
const themes={
    frog:   theme('#132455','#166f80','#ffda84','#c35b85','#ffac57','#fff2ae',.16,.68,.62),
    whale:  theme('#061d46','#08747e','#8effed','#226695','#84e6d6','#d9fffc',1,.28,.8),
    jelly:  theme('#191546','#4c4aa0','#efadfe','#734fb9','#f393cd','#fff0ff',.56,1,1),
    harbor: theme('#201741','#6a4277','#ffc278','#d6657b','#ffb667','#ffe9a5',.12,.77,.85),
    giant:  theme('#161744','#563668','#ffe6b2','#ad526c','#ff985b','#ffeab0',.54,.9,.48),
    root:   theme('#100e36','#34278a','#b2a9ff','#533889','#be81c7','#f1ebff',.88,.22,.85),
    snobs:  theme('#09274e','#108f96','#b3ffe9','#2e7ea0','#ffbd83','#ffd6ad',.25,.65,.72),
    shoal:  theme('#080d3e','#124278','#57f4ef','#5c3f9e','#ffbb80','#fff0d6',1,.87,1),
    yusulga:theme('#080e33','#1e438d','#a1d3ff','#484fa5','#a4c6ff','#edecff',.76,.63,.7)
};

export function passageLight(){
    let leg=null,age=0,fade=0,progress=0;
    const marine=[0,0,0,0];
    return {
        marine,
        get progress(){return progress;},
        step(route,dt,still,pal){
            marine.fill(0);
            if(still){
                leg=null;age=fade=progress=0;
                return;
            }
            if(route&&leg!==route){
                leg=route;age=progress=0;fade=1;
            }
            if(!leg)return;
            if(!route){
                fade=Math.max(0,fade-dt*1.8);
                if(!fade){leg=null;progress=0;return;}
            }
            age+=dt;
            if(route&&leg.total>0){
                // Do not restart the show at a waypoint, or during a turn.
                progress=Math.min(1,Math.max(progress,1-leg.remaining/leg.total));
            }
            const look=themes[leg.key];
            if(!look||leg.total<3)return;
            const level=fade*smooth(0,1.5,age)*(1-smooth(.81,1,progress));
            const dark=smooth(.32,1,pal.night);
            const color=level*(.33+.43*dark);
            for(const field in look.colors){
                pal[field]=V.mix(pal[field],look.colors[field],color);
            }
            // Let the aurora spread first. The shower peaks as the last
            // stretch opens up, before the focus shifts to the destination.
            const curtain=1-.55*smooth(.6,.93,progress);
            marine[0]=look.aurora*level*curtain*dark;
            marine[1]=look.rain*level*smooth(.12,.47,progress)*dark;
            marine[2]=look.glitter*level;
            marine[3]=age;
        }
    };
}
