import { M, Builder } from './geom.js';
import { doorLeaf } from './walk-shops.js?v=2';

// Each visit owns only its own meshes and textures. The outdoor scene
// stays alive while the room borrows the canvas and camera.
export function createScene(R){
    const pieces=[],meshes=[],textures=[];
    let disposed=false;
    const texture=c=>{const tex=R.texture(c);textures.push(tex);return tex;};
    function add(make,style={}){
        const b=new Builder();make(b);
        const g=R.mesh(b);meshes.push(g);
        // All builders work in quay coordinates; the bay is 1.5 m lower.
        const q={g,m:M.t(0,1.5,0),...style};
        pieces.push(q);
        let local=M.id();
        return {
            set hide(v){q.hide=v;},
            set tex(v){q.tex=v;},
            // Draw a prefix of a static mesh without rebuilding it for
            // every flower. Indexed and non-indexed draws share this count.
            set vertices(v){q.g.n=v;q.hide=!v;},
            get m(){return local;},
            set m(v){local=v;q.m=v.slice();q.m[13]+=1.5;}
        };
    }
    function dispose(){
        disposed=true;
        for(const g of meshes)R.freeMesh(g);
        for(const tex of textures)R.g.deleteTexture(tex.t);
    }
    return {pieces,add,texture,dispose,get active(){return !disposed;}};
}

export function doorway(add,x,z,face,index,pick){
    const origin=M.mul(M.t(x,0,z),M.ry(face===1?0:Math.PI));
    const gate=add(b=>b.fuse(k=>k.quad([-.664,.14,.054],[.664,.14,.054],[.664,2.29,.054],[-.664,2.29,.054])
        .grid((u,v)=>[(u-.5)*1.328,2.28+v*(.36*Math.sin(Math.PI*u)+.003),.054],20,1)),{pick});
    const leaf=add(b=>doorLeaf(b,index),{pick});
    function swing(angle,preview){
        gate.hide=!preview;
        gate.tex=preview;
        const hinge=M.mul(M.t(-.665,0,.06),M.mul(M.ry(-angle),M.t(.665,0,-.06)));
        leaf.m=M.mul(origin,hinge);
    }
    gate.m=origin;
    swing(0,null);
    return swing;
}
