// Walking coordinates are metres. The stone quay is at y=0, inland is -Z.
// Scenery, wayfinding and collision all use this single plan.
export function townPlan(tier,apps){
    const width=24+tier*1.5, back=-26-tier*2.5;
    const shops=[], blocks=[], trees=[], lamps=[], benches=[], places=[], arbors=[];
    const block=(x,z,w,d)=>blocks.push([x-w/2-.31,z-d/2-.31,x+w/2+.31,z+d/2+.31]);
    const shopOrder=[-7,7,-13,13,-19,19];
    const rows=[[0,1,6],[-6,-1,6],[-12,1,4],[-18,-1,4]];
    for(const [z,face,n] of rows){
        for(const x of shopOrder.slice(0,n)){
            const i=shops.length;
            shops.push({x,z,face,i,app:apps[i]});
            block(x,z-1.21*face,6,3.58);
        }
    }
    // New catalogue entries share a shop until the town gains more space.
    shops.forEach(s=>{
        s.entries=apps.filter((a,i)=>i%shops.length===s.i);
        s.door={x:s.x+s.face*(s.i%2?-1:1)*1.846,z:s.z+s.face*2.7,yaw:s.face===1?0:Math.PI};
        s.stop={x:s.x,z:s.z+s.face*3.92,yaw:s.face===1?0:Math.PI,pitch:.22};
    });
    const plant=(x,z,size=1)=>{trees.push({x,z,size});block(x,z,1.26,1.26);};
    const lamp=(x,z)=>{lamps.push({x,z});block(x,z,.38,.38);};
    for(const side of [-1,1]){
        const x=8*side,z=5.27;
        benches.push({x,z,stop:{x:x-1.85*side,z:z-.25,yaw:side*1.94}});
        block(x,z,2.36,.67);
        plant(side*10.28,5.42,1.13);
        plant(side*19.3,5.43);
        plant(side*18.5,-14.3,1.32);
        plant(side*19.4,-20.2,1.06);
        plant(side*4.85,-21.45,1.05);
        if(tier>=2)plant(side*(width-1.9),-4.4,1.3);
        for(let i=0;i<tier;i+=2)plant(side*(9+4*(i%4===0?1:0)),-25-i*2.5,1.21);
        // Each new stretch of the gardens gets a columned walk. Only its
        // supports are solid, so guests can stroll through the flowers.
        for(let z=-25.6;z>back+3;z-=5.8){
            const x=side*(width-8.3);
            arbors.push({x,z});
            for(const dx of [-2,2])for(const dz of [-2.46,2.46])block(x+dx,z+dz,.37,.37);
        }
        for(const z of [7.15,12.5,18.8])lamp(side*2.01,z);
        for(const x of [4.46,15.74,22.25])lamp(x*side,5.97);
        for(const z of [-1.15,-5.15,-12.85,-17.25])lamp(side*3.58,z);
        lamp(side*22.48,-7.7);
        lamp(side*16.95,-18.42);
        for(let z=-23;z>back+2;z-=6)lamp(side*6.6,z);
    }
    block(-4.27,1.78,.8,.8);
    block(13,6.9,1.65,.67);
    const fountain={x:0,z:-22.6};
    block(0,fountain.z,3.55,3.55);
    // The tower lies beyond the sea wall. Its keyed lens controls are
    // on the quay, just off the centre line of the lane between shops.
    const consoleAt={x:-18.12,z:-9};
    const lighthouse={name:'등대 산책길',x:-14.74,z:-9,yaw:-1.555,pitch:.28};
    block(consoleAt.x,consoleAt.z,.97,1.32);
    places.push({name:'달빛 부두',x:0,z:14,yaw:0,pitch:.13},
        {name:'바다 벤치',...benches[1].stop,seat:benches[1]},
        {name:'등불 골목',x:0,z:-8.8,yaw:tier>=4?1.57:-1.57,pitch:.19},
        {name:'분수 광장',x:0,z:-17.57,yaw:0,pitch:0});
    if(tier>=1)places.push(lighthouse);
    if(tier>=2)places.push({name:'시계탑 정원',x:1.6,z:Math.min(-25.5,back+7),yaw:-.12,pitch:.79});
    if(tier>=3)places.push({name:'노을 해안',x:-width+3,z:5,yaw:-2.97,pitch:.14});
    if(tier>=4)places.push({name:'관람차 길',x:19,z:-9,yaw:1.57,pitch:.65});
    for(let i=5;i<=tier;i++){
        places.push({name:['다리 전망길','쌍둥이 등대길','천공 산책길','구름 정원','별빛 테라스'][i-5],
            x:(i%2?1:-1)*(width-3),z:-21-i*2.5,yaw:[-.46,.17,-.98,1.15,-.48][i-5],pitch:[.55,.62,.66,.53,.79][i-5]});
    }
    function free(x,z){
        if(!Number.isFinite(x+z)||z<back+.6||Math.abs(x)>width-.63||z>19.52)return false;
        if(z>6.59&&Math.abs(x)>1.67)return false;
        for(const b of blocks)if(x>b[0]&&x<b[2]&&z>b[1]&&z<b[3])return false;
        return true;
    }
    return {width,back,tier,arbors,shops,blocks,benches,places,trees,lamps,fountain,flowers:0,consoleAt,lighthouse,...paths(width,back,20,free,2)};
}

// Draw the harbour to scale, in the same metres used for taps and steering.
// Only the arrow and the dotted route change when the chart is reopened.
export function harbourChart(svg,plan){
    const {width:w,back}=plan;
    svg.setAttribute('viewBox',[-w-1,back-2,2*w+2,24-back].join(' '));
    const use=(name,x,z)=>`<use href="#walk-${name}" transform="translate(${x} ${z})"/>`;
    const place=(list,draw)=>list.map(draw).join('');
    const shore=`M-${w} ${back+3}q0-3 3-3H${w-3}q3 0 3 3V4q0 3-3 3H-${w-3}q-3 0-3-3Z`;
    const roofs=['#d87457','#339998','#906298','#be5269'];
    svg.innerHTML=`<defs>
        <linearGradient id="walk-stone" x2=".25" y2="1">
          <stop stop-color="#875164"/><stop offset=".67" stop-color="#cc906f"/><stop offset="1" stop-color="#f0b777"/>
        </linearGradient>
        <pattern id="walk-tide" width="18" height="14" patternUnits="userSpaceOnUse" fill="none" stroke="#7bd6db" stroke-width=".3" stroke-linecap="round">
          <path d="M3 4q1.5-1 3 0t3 0M6 5.4h2M12 11q1.1-.7 2 0t2 0" opacity=".44"/>
        </pattern>
        <g id="walk-tree">
          <circle cy=".33" r="1.42" fill="#634557"/>
          <circle r="1.31" fill="#277772"/>
          <circle cx="-.29" cy="-.29" r=".86" fill="#74cb9a"/>
        </g>
        <g id="walk-roof" stroke-linejoin="round">
          <rect x="-2.84" y="-1.3" rx=".5" width="5.68" height="2.97" fill="#5a364a"/>
          <path d="M-2.9.54l.54-1.99h4.72L2.9.54Z" stroke="#ffe7a7" stroke-width=".24"/>
          <path d="M-1.9.62h1.3v.78h-1.3zm2.7 0H2v.78H.8Z" fill="#ffdf8c"/>
        </g>
        <g id="walk-pin">
          <circle r="1.84" fill="#372246" stroke="#ffdd88" stroke-width=".32"/>
          <path d="M0-2.6.56-.54 2.6 0 .56.54 0 2.6-.56.54-2.6 0-.56-.54Z" fill="#ffeaa6"/>
        </g>
      </defs>
      <rect x="-150" y="-100" width="300" height="150" fill="url(#walk-tide)"/>
      <path d="${shore}" fill="none" stroke="#3997a5" stroke-width="3.2"/>
      <path d="${shore}" fill="url(#walk-stone)" stroke="#f6c68c" stroke-width=".63"/>
      <path fill="none" stroke="#fdd496" stroke-width="2.8" d="M0-22.6V7M-21 3H21M-21-9H21M-16-21H16" opacity=".63"/>
      <path d="M0 7v13" stroke="#815342" stroke-width="4.8"/>
      <path d="M0 7v13" stroke="#dd995d" stroke-width="4.3" stroke-dasharray=".93 .17"/>
      <path d="M-5 10Q-9 16-6.5 20H-3.5Q-1 16-5 10" fill="#572b48" stroke="#f8c579" stroke-width=".4"/>
      <path d="M-5 11.6V18H-7ZM-4.6 14V18H-3Z" fill="#fff0ca"/>
      ${place(plan.arbors,a=>`<rect x="${a.x-2}" y="${a.z-2.5}" width="4" height="5" rx=".64" fill="#714968" stroke="#ffa4ad" stroke-width=".53"/>`)}
      ${place(plan.shops,s=>`<g fill="${roofs[s.i%4]}" transform="translate(${s.x} ${s.z-1.5*s.face}) scale(1 ${s.face})">${use('roof',0,0)}</g>`)}
      ${place(plan.trees,p=>use('tree',p.x,p.z))}
      <circle cx="0" cy="-22.6" r="2.18" fill="#2698bd" stroke="#fce7bc" stroke-width=".53"/>
      <circle cx="0" cy="-22.6" r="1.24" fill="#7ae3f2"/>
      ${place(plan.places,p=>`<circle cx="${p.x}" cy="${p.z}" r=".81" fill="#fff8d3" stroke="#7d435c" stroke-width=".32"/>`)}
      ${use('pin',plan.consoleAt.x,plan.consoleAt.z)}
      <path class="walk-track" fill="none" stroke="#563041" stroke-width=".96" stroke-linecap="round" stroke-dasharray=".28 1.47"/>
      <g class="walk-target"><circle r="3.5" stroke-width=".42" fill="none" stroke="#ffeaa6"/>${use('pin',0,0)}</g>
      <path class="walk-loc" d="M0-3L2.1 2 0 1-2.1 2Z" fill="white" stroke="#442238" stroke-width=".48"/>`;
    const pointer=svg.querySelector('.walk-loc'),track=svg.querySelector('.walk-track'),pin=svg.querySelector('.walk-target');
    return (player,destination)=>{
        pointer.setAttribute('transform',`translate(${player.x} ${player.z}) rotate(${player.yaw*180/Math.PI})`);
        const path=destination?plan.route(player,destination):[];
        track.setAttribute('d',path.length?'M'+[player,...path].map(p=>p.x+' '+p.z).join('L'):'');
        pin.setAttribute('display',destination?'inline':'none');
        const marker=destination===plan.lighthouse?plan.consoleAt:destination;
        if(marker)pin.setAttribute('transform',`translate(${marker.x} ${marker.z})`);
    };
}

// Shop fronts are six metres across, but each handle is off centre. Keep
// the whole shopfront usable up close. From the street, prefer the door
// in the line of sight. A little margin avoids flicker while steering.
export function doorInView(shops,player,previous){
    const dx=Math.sin(player.yaw),forward=Math.cos(player.yaw);
    let best=null,score=Infinity;
    for(const s of shops){
        if(!s.app)continue;
        const keep=s===previous;
        const front=(player.z-s.z)*s.face,reach=keep ? 7 : 6.4;
        if(front<=0||front>reach||forward*s.face<(keep ? .04 : .12))continue;
        const side=s.door.x-player.x;
        const range=Math.hypot(side,front);
        const aim=(side*dx+front*forward*s.face)/range;
        const close=front<=(keep ? 4.8 : 4.31)&&Math.abs(player.x-s.x)<(keep ? 3.18 : 3);
        if(!close&&(range>reach||aim<(keep ? .72 : .82)))continue;
        const rank=(1-aim)*5+range*.38+Math.abs(player.x-s.x)*.16-(keep ? .38 : 0);
        if(rank<score){best=s;score=rank;}
    }
    return best;
}

// Finer routing indoors for the narrow spaces between furniture.
export function roomPlan(){
    const blocks=[];
    function block(x,z,w,d){
        blocks.push([x-w/2-.25,z-d/2-.25,x+w/2+.25,z+d/2+.25]);
    }
    function free(x,z){
        return Number.isFinite(x+z)&&Math.abs(x)<4.16&&Math.abs(z)<4.48&&
            !blocks.some(([l,t,r,b])=>x>l&&x<r&&z>t&&z<b);
    }
    return {block,blocks,...paths(5,-5,5,free,4)};
}
function paths(width,back,front,free,scale){
    function move(p,dx,dz){
        // Substeps stop a missed frame from skipping across a narrow fence.
        const steps=Math.max(1,Math.ceil(Math.hypot(dx,dz)/.10));
        for(let n=0;n<steps;n++){
            if(free(p.x+dx/steps,p.z))p.x+=dx/steps;
            if(free(p.x,p.z+dz/steps))p.z+=dz/steps;
        }
    }
    function clear(a,b){
        const n=Math.ceil(Math.hypot(a.x-b.x,a.z-b.z)*12);
        for(let i=1;i<=n;i++)if(!free(a.x+(b.x-a.x)*i/n,a.z+(b.z-a.z)*i/n))return false;
        return true;
    }
    let open;
    const w=2*scale*width+1,h=scale*(front-back)+1;
    const point=k=>({x:(k%w)/scale-width,z:Math.floor(k/w)/scale+back});
    // Search only after a destination tap, then remove unnecessary grid turns.
    function route(from,to){
        if(!free(to.x,to.z))return [];
        if(clear(from,to))return [to];
        if(!open)open=Uint8Array.from({length:w*h},(_,k)=>{
            const {x,z}=point(k);return free(x,z)?1:0;
        });
        function nearest(p){
            const key=Math.round(scale*(p.z-back))*w+Math.round(scale*(p.x+width));
            for(const d of [0,1,-1,w,-w,w+1,w-1,1-w,-1-w])
                if(open[key+d]&&clear(p,point(key+d)))return key+d;
            return -1;
        }
        const start=nearest(from),end=nearest(to);
        if(start<0||end<0)return [];
        const queue=new Int32Array(open.length),parent=new Int32Array(open.length).fill(-1);
        queue[0]=start;parent[start]=start;
        let read=0,tail=1;
        const dirs=[1,-1,w,-w];
        while(read<tail&&parent[end]<0){
            const k=queue[read++];
            for(const d of dirs)if(open[k+d]&&parent[k+d]<0){
                parent[k+d]=k;queue[tail++]=k+d;
            }
        }
        if(parent[end]<0)return [];
        const reverse=[to];
        for(let k=end;k!==start;k=parent[k])reverse.push(point(k));
        reverse.push(point(start));
        const path=[];
        let current=from;
        for(let i=reverse.length-1;i>=0;){
            let next=i;
            while(next>0&&clear(current,reverse[next-1]))next--;
            current=reverse[next];path.push(current);i=next-1;
        }
        return path;
    }
    return {free,move,route};
}
