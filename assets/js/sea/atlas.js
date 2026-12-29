import { moonStops as stops } from './moonlight.js?v=tides1';
import { passportButton } from './passport.js?v=trail1';
import { beacon } from './beacon.js?v=tides1';
import { bearing, wrap } from './navigation.js?v=look3';

// Distort long stretches of open water so the chart stays readable on a phone.
const width=340,height=238;
// Keep the small western cove clear of the island and compass labels.
const project=p=>p.key==='shoal'?[44,49]:[
    170+128*Math.tanh(p.x/(102+Math.max(0,-p.z-400)*.36)),
    p.z<0?140+98*Math.tanh(p.z/392):140+59*Math.tanh(p.z/167)
];
const islands={
    giant:`<circle cy="2" r="17" fill="#fcd98a" stroke="none"/><circle cy="2" r="20" stroke="#d8aa62" stroke-dasharray="2 3"/>
    <path fill="#17172d" d="m-23-15 12 8 7 1 4-8 4 8 7-1 12-8-6 13-6 4 2 12L0 20l-13-6 2-12-6-4Z"/>
    <path stroke="#ffca66" fill="#ca5041" d="m-3-1 3-5 3 5-3 5Z M-9 3l6 3-5 1Z M9 3 3 6l5 1Z"/>
    <path d="m-4 11 1 4m3-5v7m4-6-1 4M-24 14h7m34 0h7"/> `,
    snobs:`<path fill="#32605e" d="M-29 14q5-6 10-5 6-17 11-7 4 7 12 1 9-6 15 3l9 8Z"/>
    <path d="M3 8Q9-6 3-13M-13 6q-3-8 0-12M-31 17h13m5 0h23m8 0h5m-28 3h18"/>
    <path fill="#74b499" d="M3-12q-13-9-16 3 7-4 16-3-12 1-9 10l9-9q12 3 11 7 4-9-9-9 8-4 16 0-4-11-17-2-3-9-10-5Z M-13-6q-9-8-12 1l10-1-6 5 8-5 5 4q1-6-5-4Z"/>`,
    root:`<g fill="none" stroke="#9de4ec"><path d="M-28-1C-26-19 13-24 27-4 16-14-18-12-20 0-23 15 18 16 22 1 25-10-14-12-15 1-16 11 11 11 11 2 11-5-5-5-6 0-6 4 2 5 3 1"/><path d="M-29 4Q-25 17-3 19M0 16Q23 17 29 2M-8-15Q5-18 17-13"/></g>
    <path stroke="#ffd08c" d="M-5-1q2 6 5 2l5-2-5-12-3 9-6 2Zm24 13 6 4m-42-29-3-4"/>`,
    harbor:`<path fill="#774b47" d="M-25 13v-7l6-4 5 4v6h3V1l6-5 5 5v10h5L7-9h7l3 21h7v3h-50z"/>
    <path fill="#c78055" d="M4-10v-7l6-5 6 5v7Z"/><path fill="#ffdf8b" d="M8-15h5v5H8z"/>
    <path d="M3-13l-22 8m37-8 11 4M-21 5h3m10-2h3m-25 15h13m6 0h19m5 0h17m-32 3h9"/>`
};
const icons={
    frog:'M2 9h20l-3 10H5ZM4 9C0 3 9 1 9 7h6c0-6 9-4 5 2M8 14q4 4 8 0M7 10v1m10-1v1',
    yusulga:'M3 15h18l-5 6H8ZM11 2v11H3ZM14 5v8h6Z',
    whale:'M2 10q2-5 11-1l5 3q-2-5 4-6v6c0 10-22 10-20-2Zm4 2v1M10 6q-1-5-5-3m6 2q1-4 4-3',
    jelly:'M3 12a9 9 0 0 1 18 0ZM6 13q-3 4 0 7m4-8q-3 5 1 10m3-10q4 4 1 8m3-8q-2 4 2 7'
};
const star=(x,y,r)=>`<path fill="#ffe3aa" d="M${x-r} ${y}l${r*.76} -1 ${r*.24} -${r*1.4} 1 ${r*1.4} ${r-1} 1 -${r-1} 1 -1 ${r*1.4} -1 -${r*1.4}Z"/>`;
// Slide the ship only as far as it takes to clear the lettering and the
// active stop. A thin tether still points to the actual position.
function shipSpot(px,py,places,pin,drawings){
    const avoid=Object.keys(drawings).map(id=>[...project(places[id]),51]);
    if(pin)avoid.push([...pin,38]);
    const xs=[px],ys=[py];
    for(const [cx,cy,r] of avoid){
        xs.push(cx-r,cx+r);ys.push(cy-r,cy+r);
    }
    let best=Infinity,spot=[px,py];
    for(const x of xs)for(const y of ys){
        if(x<16||x>width-16||y<16||y>height-16)continue;
        const d=(x-px)**2+(y-py)**2;
        if(d>=best||avoid.some(([u,v,r])=>Math.abs(x-u)<r-.01&&Math.abs(y-v)<r-.01))continue;
        best=d;spot=[x,y];
    }
    return spot;
}
function chartArt(boat,plans,visited,places,pin,drawings){
    const [px,py]=project(boat),[x,y]=shipSpot(px,py,places,pin,drawings);
    const active=boat.auto;
    const nearRose=u=>Math.hypot(x-u,y-39)<40||pin&&Math.hypot(pin[0]-u,pin[1]-39)<46;
    const [roseX,roseY]=nearRose(302)?[38,202]:[302,39];
    const waves=Array.from({length:16},(_,i)=>
        `<path d="M${(i*193+61)%315} ${(i*89+42)%214}q4-4 8 0t8 0t8 0"/>`).join('');
    const arcs=Object.keys(drawings).filter(id=>id!==active?.key&&plans[id]).map(id=>{
        const points=plans[id].points.map(p=>project(p).join(',')).join(' ');
        return `<polyline points="${x},${y} ${points}" stroke="${visited.has(id)?'#89e4c0':'#ffd994'}" />`;
    }).join('');
    const bends=active?active.points.slice(0,-1).map(project):[];
    const leg=active?[[x,y],...bends,pin||project(places[active.key])].join(' '):'';
    const labels=Object.keys(drawings).map(id=>{
        const [u,v]=project(places[id]);
        return `<rect x="${u-32}" y="${v}" width="64" height="37" rx="6" fill="black"/>`;
    }).join('');
    return `<svg aria-hidden="true" viewBox="0 0 340 238" class="atlas-art" preserveAspectRatio="none">
        <defs>
          <pattern id="sea-grid" width="29" height="29" patternUnits="userSpaceOnUse"><path d="M0 29V0H29" stroke="#afccda" stroke-width=".7"/></pattern>
          <radialGradient id="sea-wash"><stop stop-color="#235774"/><stop offset="1" stop-color="#101e39"/></radialGradient>
          <mask id="atlas-text" maskUnits="userSpaceOnUse" x="0" y="0" width="340" height="238">
            <rect width="340" height="238" fill="white"/>${labels}
          </mask>
        </defs>
        <path fill="url(#sea-wash)" d="M0 0h340v238H0z"/><path opacity=".18" fill="url(#sea-grid)" d="M0 0h340v238H0z"/>
        <g fill="none" stroke="#9dddea" opacity=".28" stroke-width="1">${waves}
           <circle cx="${x}" cy="${y}" r="52"/><circle cx="${x}" cy="${y}" r="93"/>
           <path d="M-6 72Q36 93 19 133T8 181T-6 214M-2 77Q29 90 15 130T5 180T-8 209M243-5Q275 36 314 38T349 66M241 0Q268 39 311 42T347 71"/>
        </g>
        <g transform="translate(${roseX} ${roseY})" stroke="#ddc492" stroke-width=".85" fill="none">
          <circle r="17"/><circle r="21" stroke-dasharray="1 3"/>
          <path d="M0-22 4-4 21 0 4 4 0 22-4 4-21 0-4-4ZM-12-12 12 12m0-24-24 24"/>
          <path fill="#ffd695" d="M0-22V0l-4-4Z M21 0H0l4 4Z M0 22V0l4 4ZM-21 0H0l-4-4Z"/>
        </g>
        <text fill="#ffdd99" x="${roseX}" y="${roseY-25}" text-anchor="middle" font-size="10" font-family="serif">N</text>
        ${(active?'':star(257,43,5)+star(269,52,2)+star(84,89,3))+star(223,186,3)+star(40,181,2)}
        <g mask="url(#atlas-text)">
        <g fill="none" stroke-dasharray="2 5" stroke-width="1.5" opacity="${active?.27:.7}">${arcs}</g>
        <path stroke="#98efde" stroke-width="1.25" d="M${px} ${py} L${x} ${y}"/>
        ${active?`<g fill="none" stroke="#ffde90">
          <polyline points="${leg}" opacity=".15" stroke-width="6"/>
          <polyline class="atlas-leg" points="${leg}" stroke-width="2.2" stroke-dasharray="5 4"/>
          ${bends.map(([a,b])=>`<circle cx="${a}" cy="${b}" r="3" fill="#132540" stroke-width="1.5"/>`).join('')}
        </g>`:''}
        </g>
        <g transform="translate(${x} ${y}) rotate(${boat.heading*180/Math.PI})">
          <circle r="13" fill="#76ebea" opacity=".17"/><circle r="10" stroke="#b5fff1" fill="#152a46"/>
          <path fill="#afffef" d="M0-8 6 6 0 3-6 6Z"/>
        </g>
    </svg>`;
}
function button(text,fn){
    const b=document.createElement('button');
    b.type='button';b.textContent=text;b.onclick=fn;
    return b;
}
export function startMoonlight(sail,resume){
    const leg=Math.max(0,stops.indexOf(resume));
    sail(stops[leg],stops.slice(leg+1));
}
const uncharted={...islands,
    shoal:`<circle stroke-dasharray="1.5 3" stroke="#94ffe4" r="20"/>
      <path d="M-26-8Q-15-8-5-4L0-7L5-4Q15-8 26-8Q19 1 10 2L0 11L-10 2Q-19 1-26-8Z" fill="#268da4" stroke="#a2fffc"/>
      <path d="M0 10Q0 19 10 17M-16-4L-5 0M16-4L5 0"/>${star(0,-2,6)}`
};
function place(b,[x,y]){
    b.style.left=x/width*100+'%';
    b.style.top=y/height*100+'%';
    return b;
}
export function mapControls(box,nav,places,name,visited,{touch,sail,release,photo,celebrate,followTrail,chartSpeed,beginMoonlight,moonStop,touring}){
    const {boat}=nav,active=boat.auto;
    const unlocked=beacon.beam;
    const drawings=unlocked?uncharted:islands;
    const destinations=[...Object.keys(drawings),...Object.keys(icons)];
    const plans=Object.fromEntries(destinations.map(id=>[id,id===active?.key?active:nav.course(id)]));
    const pin=active&&icons[active.key]?project(places[active.key]):null;
    // The two ships sit just above the larger island labels.
    if(pin&&['whale','yusulga'].includes(active.key))pin[0]=102;
    if(pin&&active.key==='frog')pin[1]=68;
    const map=document.createElement('div');
    map.className='atlas';
    // Reserve the same patch of chart for the clue and the actual cove.
    // Until the beacon is lit it has no route, distance or visit checkmark.
    map.innerHTML=chartArt(boat,plans,visited,places,pin,uncharted);
    for(const [id,path] of Object.entries(drawings)){
        const b=place(button('',()=>sail(id)),project(places[id]));
        b.dataset.to=id;
        const label=id==='harbor'?'항구':name(id);
        b.innerHTML=`<svg aria-hidden="true" viewBox="-32 -23 64 46">${path}</svg><span>${label}</span>`;
        map.append(b);
    }
    const leg=touring?stops.indexOf(active?.key):-1;
    const resume=leg>=0?leg:stops.indexOf(moonStop);
    const tour=button('',()=>leg>=0?release():beginMoonlight());
    tour.className='atlas-tour';
    const labels=['개구리 해적단','고래','해파리'];
    const itinerary=resume<0?labels.join(' → '):
        `${resume+1}/${stops.length} · ${name(stops[resume])}`;
    tour.innerHTML=`<span>${resume<0?'달빛 유람':'유람 이어가기'}</span><small>${itinerary}</small><b aria-hidden="true">›</b>`;
    if(resume>=0)tour.setAttribute('aria-label',`달빛 유람 이어가기, ${stops.length}곳 중 ${resume+1}번째, ${name(stops[resume])}`);
    const grid=document.createElement('div');
    grid.className='atlas-list';
    for(const id of Object.keys(icons)){
        const b=button(name(id),()=>sail(id));
        b.dataset.to=id;
        b.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id]}"/></svg>`);
        grid.append(b);
    }
    for(const b of [...map.querySelectorAll('button'),...grid.children]){
        const id=b.dataset.to,plan=plans[id];
        if(!plan){b.disabled=true;b.append(' · 항로 없음');continue;}
        const angle=wrap(bearing(boat,plan.points[0])-boat.heading);
        const current=active===plan,seen=visited.has(id);
        const d=current?Math.ceil(active.remaining):Math.round(plan.total);
        if(current)b.setAttribute('aria-current','step');
        b.insertAdjacentHTML('beforeend',`<small><i aria-hidden="true" style="transform:rotate(${angle}rad)">↑</i> ${d} m</small>`);
        if(seen)b.insertAdjacentHTML('beforeend','<em aria-hidden="true">✓</em>');
        b.setAttribute('aria-label',name(id)+', '+d+'미터'+(seen?', 다녀온 곳':'')+(current?', 항해 계속하기':', 자동 항해'));
    }
    if(pin){
        const target=place(button('',release),pin);
        target.className='atlas-pin';
        target.setAttribute('aria-label',name(active.key)+' 항해 계속하기');
        target.innerHTML=`<svg aria-hidden="true" viewBox="-10 -10 44 44">
          <circle cx="12" cy="12" r="19" stroke-dasharray="1 5" stroke-width="1.25"/>
          <circle cx="12" cy="12" r="15.5" fill="#192442" stroke-width="1.5"/>
          <path d="${icons[active.key]}" stroke-width="2"/></svg>`;
        map.append(target);
    }
    const throttle=document.createElement('div'),deck=document.createElement('div');
    throttle.className='atlas-speed';deck.className='atlas-deck';
    throttle.setAttribute('role','group');
    throttle.setAttribute('aria-label',active?'자동 항해를 끝내고 직접 조종':'항해 속도');
    if(active)throttle.innerHTML='<span aria-hidden="true">직접 조종</span>';
    ['정지','순항','전속'].forEach((v,i)=>{
        const b=button(v,()=>chartSpeed(i));
        b.setAttribute('aria-pressed',!active&&boat.throttle===i);
        throttle.append(b);
    });
    for(const id of ['pc','board','guitar','tv','cat']){
        const b=button(name(id),event=>{if(id==='cat')release();touch(id,event);});
        b.dataset.deck=id;deck.append(b);
    }
    const shoot=button('사진 찍기',photo);shoot.className='atlas-photo';deck.prepend(shoot);
    const describe=document.createElement('p');
    describe.className='atlas-legend';
    const status=leg>=0?`달빛 유람 ${leg+1}/${stops.length}`:'자동 항해';
    describe.textContent=active?`${status} · ${name(active.key)}까지 ${Math.ceil(active.remaining)} m`:'장소를 누르면 자동으로 항해해요';
    const title=box.querySelector('h2'),head=document.createElement('div');
    head.className='atlas-heading';
    title.replaceWith(head);head.append(title);
    const found=destinations.filter(id=>visited.has(id)).length;
    if(found){
        const count=document.createElement('span');
        count.textContent=`다녀온 곳 ${found}/${destinations.length}`;
        head.append(count);
    }
    const showBook=passportButton(head,(id,detail)=>{
        if(id==='festival')return celebrate(detail);
        if(id==='harbor'&&detail)return followTrail(detail);
        if(id==='sea')chartSpeed(boat.throttle);
        else sail(id);
    },release);
    if(!unlocked){
        const clue=place(button('',()=>showBook('ray')),project(places.shoal));
        clue.className='atlas-cove';
        clue.setAttribute('aria-haspopup','dialog');
        clue.innerHTML=`<svg viewBox="-32 -23 64 46" aria-hidden="true">
            <circle r="20" fill="#0e2942" stroke="#8deedc" stroke-dasharray="2 3"/>
            <path d="M-14 7q7-4 14 0t14 0M-8 12q4-2 8 0t8 0" stroke="#8deedc"/>
            ${star(0,-4,10)}${star(10,-11,3)}${star(-10,-8,2)}</svg>
            <span>별빛 여울</span><small>${beacon.key?'열쇠 쓰기':'단서 보기'} ›</small>`;
        map.append(clue);
    }
    box.append(describe,map,tour,throttle,grid,deck);
    return showBook;
}
