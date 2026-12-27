// All positions are in the painting's coordinate system. The room stays
// stationary while reflected light, embers and distant stars move independently.
export function illuminate(canvas, reduce, blocked) {
    const ctx=canvas.getContext('2d'), surface=canvas.parentNode;
    const tall=matchMedia('(max-aspect-ratio: 9/10)');
    let frame=0,last=0,clock=0;
    function glow(x,y,r,color,amount) {
        const g=ctx.createRadialGradient(x,y,0,x,y,r);
        g.addColorStop(0,color);
        g.addColorStop(1,'transparent');
        ctx.globalAlpha=amount;
        ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);
    }
    function paint(){
        const p=tall.matches, w=canvas.width, h=canvas.height;
        if(!w||!h||!ctx)return;
        const t=clock, {sin,cos}=Math;
        ctx.clearRect(0,0,w,h);
        ctx.globalCompositeOperation='lighter';
        const fire=.65+.14*sin(4*t)+.1*cos(6*t)+.075*sin(13*t);
        const x=p?.772:.826, y=p?.511:.398, moon=p?.626:.622;
        glow(x*w,y*h,.13*w,'#ff7a27',.57*fire);
        glow(x*w,y*h,.041*w,'#fff2a3',.71*fire);
        glow(x*w,(p?.68:.74)*h,.25*w,'#ff7a25',fire*.21);
        glow(moon*w,h*(p?.225:.129),.12*w,'#ffdbc8',.13+.04*sin(t*.8));
        ctx.fillStyle='#ffdeb0';
        for(let i=0;i<38;i++){
            const u=i/38,phase=4.3*i+1.36*t;
            const sx=moon+.034*sin(i*15.39)*(.35+u)+.005*sin(phase);
            const sy=p?.395+u*.098:.381+u*.093;
            ctx.globalAlpha=.3*(.52+.48*sin(phase));
            ctx.fillRect(w*sx,h*sy,w*(.003+.012*u),1.1);
        }
        for(let i=1;i<=32;i++){
            const px=(i*.618+.014*sin(t*.45+i*11))%1;
            const py=.95-((i*.135+clock*.017)% .74);
            const strength=(.5+sin(i+t*.87)*.49)*.53;
            const r=Math.max(.7,w*.0012*(1+.46*sin(i)));
            glow(w*px,h*py,r*4,'#ffad50',strength*.4);
            ctx.fillStyle='#ffdd97';ctx.globalAlpha=strength;
            ctx.beginPath();ctx.arc(w*px,h*py,r,0,Math.PI*2);ctx.fill();
        }
        ctx.globalAlpha=1;
    }
    function step(ms){
        if(ms-last>56) {
            if(last)clock+=Math.min(100,ms-last)/1000;
            last=ms; paint();
        }
        frame=requestAnimationFrame(step);
    }
    function resume(){
        cancelAnimationFrame(frame);
        last=0;
        if(document.hidden||blocked())return;
        paint();
        if(!reduce.matches)frame=requestAnimationFrame(step);
    }
    function resize(){
        const r=surface.getBoundingClientRect();
        const scale=Math.min(1,1000/Math.max(r.width,r.height));
        canvas.width=Math.round(r.width*scale); canvas.height=Math.round(r.height*scale);
        resume();
    }
    new ResizeObserver(resize).observe(surface);
    document.addEventListener('visibilitychange',resume);
    reduce.addEventListener('change',resume);
    addEventListener('pagehide',()=>cancelAnimationFrame(frame));
    addEventListener('pageshow',resume);
    resize();
    return {resume};
}
