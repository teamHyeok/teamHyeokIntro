import { buildRoom } from './walk-interior.js?v=tides1';

const {PI,sin,cos,atan2}=Math;
const smooth=v=>{v=Math.min(1,Math.max(0,v));return v*v*(3-2*v);};
const front=4.88;
export const outsideDoor={x:0,z:2.18,yaw:PI,exit:true};

// Two connected spaces share a threshold. During the swing, render the far
// side first from a matched viewpoint. The leaf masks it as the door opens.
// After the camera crosses the sill only the destination scene is needed.
export function passage(R,world,player,sound,still,arrived){
    let room,shop,change;
    function finish(cancel=false){
        const {entering,done}=change;
        const inside=entering!==cancel;
        world.doors[shop.i](0,null);
        room.exit(0,null);
        if(inside){
            Object.assign(player,{x:0,z:3.55,yaw:0,pitch:.044});
        }else{
            Object.assign(player,{x:shop.door.x,z:shop.z+shop.face*1.66,yaw:shop.door.yaw+PI,pitch:0});
            room.dispose();room=null;shop=null;
        }
        change=null;
        arrived(inside?room:null);
        if(!cancel)done?.();
    }
    function start(to){
        const entering=!!to.enter;
        if(entering){
            shop=to.enter;
            room=buildRoom(R,to.app,shop.i);
        }
        const heading=entering?shop.door.yaw:PI;
        const a=player.yaw-heading;
        const angle=atan2(sin(a),cos(a));
        change={entering,done:to.done,heading,angle,pitch:player.pitch,
            time:-Math.max(0,Math.abs(angle)*.29-.43)};
        if(still){sound.play('bell');finish();}
    }
    function step(dt){
        const c=change;
        const last=c.time;c.time+=dt;
        if(last<.45&&c.time>=.45)sound.play('latch');
        if(last<1.51&&c.time>=1.51)sound.play('bell');
        if(c.time>=2.47)finish();
    }
    function draw(render){
        const {time,entering,heading,angle,pitch}=change;
        const a=1-smooth(1-(.48-time)/Math.max(.48,.05+.29*Math.abs(angle)));
        const turn=smooth((time-.46)/.65);
        const distance=2.7-(entering?4.03:4.36)*smooth((time-.97)/1.50);
        const y=3.14+.026*sin(17*time)*sin(PI*smooth((time-.97)/1.50));
        const swing=entering?world.doors[shop.i]:room.exit;
        const near=entering?world:room, far=entering?room:world;
        const eye=entering?[shop.door.x,y,shop.z+distance*shop.face]:[0,y,front-distance];
        const other=entering?[0,y,front+distance]:[shop.door.x,y,shop.z-distance*shop.face];
        const away=entering?0:shop.door.yaw+PI;
        const clip=Math.max(.045,distance+.53);
        if(distance<.21){
            render(far,other,away,0,null,clip);
        }else{
            if(turn>0)render(far,other,away,0,room.preview,clip);
            swing(turn*1.61,turn>0?room.preview:null);
            render(near,eye,heading+angle*a,pitch*a);
        }
    }
    function dispose(){
        if(room){world.doors[shop.i](0,null);room.dispose();}
    }
    function rebuild(renderer,town){
        R=renderer;world=town;
        if(room)room=buildRoom(R,room.app,shop.i);
    }
    return {start,step,draw,dispose,rebuild,setMotion:v=>{still=v;},skip:()=>finish(change.entering),
        get moving(){return !!change;},get room(){return room;},get shop(){return shop;}};
}
