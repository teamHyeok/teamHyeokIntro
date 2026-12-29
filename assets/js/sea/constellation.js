/** A private sky drawing is just a few quantized polylines. The editor
 * only commits on explicit save. No timestamps, photo or pointer data. */
import { V } from './geom.js';
import { moonTrails } from './moon-trails.js?v=tides1';

const key='sea.constellation.v1';
export const maxPoints=168,maxPaths=12;
export const pointsIn=paths=>paths.reduce((n,line)=>n+line.length,0);
export function validSketch(paths){
    return Array.isArray(paths)&&paths.length>0&&paths.length<=maxPaths&&
        paths.every(line=>Array.isArray(line)&&line.length&&line.length<=maxPoints&&
            line.every(pt=>Array.isArray(pt)&&pt.length===2&&
                pt.every(n=>Number.isInteger(n)&&n>=0&&n<=1000)))&&pointsIn(paths)<=maxPoints;
}
export function skyBook(storage){
    let paths=[],persisted=false;
    try{
        const raw=(storage??localStorage).getItem(key);
        if(raw&&raw.length<=2800){
            const lines=JSON.parse(raw);
            if(validSketch(lines)){paths=lines;persisted=true;}
        }
    }catch{}
    return {
        read(){return paths.map(line=>line.map(pair=>pair.slice()));},
        get filled(){return !!paths.length;},
        write(lines){
            if(!validSketch(lines))return false;
            paths=lines.map(line=>line.map(pair=>pair.slice()));
            try{(storage??localStorage).setItem(key,JSON.stringify(paths));persisted=true;return true;}
            catch{return false;}
        },
        erase(){
            // A tab-only drawing can still be cleared if storage was
            // completely blocked. Don't claim to have erased a saved copy
            // when the browser refused removal.
            try{(storage??localStorage).removeItem(key);}catch{if(persisted)return false;}
            paths=[];persisted=false;return true;
        }
    };
}

const gold=[1,.68,.28],pale=[.76,.95,1],blue=[.22,.71,1];
export function trace(ink,paths,at,size,t,opacity=1){
    let i=0;
    for(const line of paths){
        let head;
        for(const pt of line){
            const next=at(pt);
            if(head)ink.line(head,next,size*.0078,pale,.69*opacity);
            const major=!head||pt===line.at(-1)||i%6===0;
            const alpha=(major?1.48:.91)*(.88+.12*Math.cos(t*1.68+i*2.33));
            if(major)ink.star(next,size*.066,i%2?blue:gold,alpha*opacity);
            else ink.dot(next,size*.021,pale,alpha*opacity);
            head=next;i++;
        }
    }
}

// Project onto a plane perpendicular to the chosen sky direction. This
// preserves the silhouette across rotation and different camera apertures.
export function skyPlane(eye,dir,range,size){
    const right=V.norm(V.cross(dir,[0,1,0])),up=V.cross(right,dir);
    const centre=V.add(eye,V.mul(dir,range));
    return ([x,y])=>V.add(centre,V.add(V.mul(right,(x*.001-.5)*size),V.mul(up,(.5-y*.001)*size)));
}

export function privateSky(book){
    let paths=book.read(),ink,anchor,start=0,launch=false,apparentSize=.21;
    function summon(){
        paths=book.read();
        launch=!!paths.length;
    }
    function frame(cam,aspect,now,still,night,sun,height,cove=false){
        if(!paths.length)return null;
        if(!ink)ink=moonTrails();
        if(launch){
            // Choose the darker shoulder of the sky. A thin star line
            // disappears in the lunar disc, especially on phone screens.
            const right=V.norm(V.cross(cam.dir,[0,1,0])),up=V.cross(right,cam.dir);
            const side=V.dot(sun,right)>0?-1:1;
            const aperture=Math.tan(cam.fov*.5);
            // Clear the second row of deck controls in phone landscape.
            // In the narrow cove the dark sky above the arch is unobstructed.
            const above=cove&&aspect<.69&&height>470;
            const short=height<476;
            const rise=above?Math.min(.68,1-134/height):short?(cove?.407:.30):Math.min(.435,1-230/height-.235);
            const shoulder=short?-.43*aspect:side*Math.min(1.35,aspect)*.52;
            const across=above?[0,0,0]:V.mul(right,shoulder*aperture);
            anchor=V.norm(V.add(cam.dir,V.add(across,V.mul(up,rise*aperture))));
            apparentSize=Math.min(height<410?.248:.32,.335*aspect)*2*aperture*V.dot(anchor,cam.dir);
            start=now;launch=false;
        }
        const age=now-start;
        const current=anchor&&age<10;
        if(!current&&night<.5)return null;
        const dir=current?anchor:V.norm([-.49,.42,-1]);
        if(V.dot(dir,cam.dir)<.28)return null;
        // A summoned drawing comes forward, ahead of the distant
        // monsters and the horizon. The night sky stays at infinity.
        const r=current?40:465;
        const size=(current?apparentSize:.21)*r;
        const reveal=still?1:Math.min(1,age*1.22);
        const fade=current?(still?1:Math.min(1,(10-age)*1.62)):.62;
        const at=skyPlane(cam.eye,dir,r,size);
        ink.reset();
        trace(ink,paths,at,size,still?0:age,fade*(current?1.45:1)*reveal);
        if(current&&!still&&age<2.7){
            const first=paths[0][0];
            ink.thread((t,out)=>{
                const a=Math.max(0,1-t/1.1);
                const position=at([first[0]+470*a*Math.sin(t*4),first[1]+a*a*1600]);
                for(let i=0;i<3;i++)out[i]=position[i];
            },age,1.52,.102*size,gold,Math.min(1,2.7-age));
        }
        return {draw:(R,vp,c)=>ink.draw(R,vp,c,current?.62*fade:.17)};
    }
    return {summon,frame,showing:now=>!!(paths.length&&anchor&&now-start<10)};
}
