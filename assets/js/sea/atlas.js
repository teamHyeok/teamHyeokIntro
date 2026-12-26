import { bearing, wrap } from './navigation.js?v=20270121';

// Distort long stretches of open water so the chart stays readable on a phone.
const width=340,height=238;
const project=p=>[
    170+128*Math.tanh(p.x/(102+Math.max(0,-p.z-400)*.36)),
    p.z<0?140+98*Math.tanh(p.z/392):140+59*Math.tanh(p.z/167)
];
const drawings={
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
    jelly:'M3 12a9 9 0 0 1 18 0ZM6 13q-3 4 0 7m4-8q-3 5 1 10m3-10q4 4 1 8m3-8q-2 4 2 7',
    kraken:'M7 13Q2 2 12 2t5 11m-9 0q-8 0-5 6m7-6q-6 5-1 9m5-9q5 4 0 9m3-9q6 0 4 6M8 8l2 1m6-1-2 1',
    serpent:'M2 18q3-5 8-1t9-1q4-4-3-7l-5-1-1-4 7-2 2 3-2 4M3 21q3-4 7-1t11-1M14 5h1',
    angler:'M2 11q5-7 13-1l7-3-2 6 2 5-7-2q-10 6-13-1l5-2Zm11-3Q9-2 4 5M9 11h1'
};
const star=(x,y,r)=>`<path fill="#ffe3aa" d="M${x-r} ${y}l${r*.76} -1 ${r*.24} -${r*1.4} 1 ${r*1.4} ${r-1} 1 -${r-1} 1 -1 ${r*1.4} -1 -${r*1.4}Z"/>`;
function chartArt(boat,plans,visited,places){
    const [px,py]=project(boat);
    let x=px,y=py;
    // Keep the controls stationary. Offset the heading arrow from its
    // bearing line at close range so the landmark is still tappable.
    for(const id in drawings){
        const [cx,cy]=project(places[id]);
        if(Math.abs(x-cx)<44&&Math.abs(y-cy)<48){
            if(id==='giant')y=cy+48;
            else if(id==='harbor')y=cy-51;
            else x=cx+(id==='snobs'?49:-49);
        }
    }
    const waves=Array.from({length:16},(_,i)=>
        `<path d="M${(i*193+61)%315} ${(i*89+42)%214}q4-4 8 0t8 0t8 0"/>`).join('');
    const arcs=Object.keys(drawings).map(id=>{
        const points=plans[id].points.map(p=>project(p).join(',')).join(' ');
        return `<polyline points="${x},${y} ${points}" stroke="${visited.has(id)?'#89e4c0':'#ffd994'}" />`;
    }).join('');
    return `<svg aria-hidden="true" viewBox="0 0 340 238" class="atlas-art" preserveAspectRatio="none">
        <defs>
          <pattern id="sea-grid" width="29" height="29" patternUnits="userSpaceOnUse"><path d="M0 29V0H29" stroke="#afccda" stroke-width=".7"/></pattern>
          <radialGradient id="sea-wash"><stop stop-color="#235774"/><stop offset="1" stop-color="#101e39"/></radialGradient>
        </defs>
        <path fill="url(#sea-wash)" d="M0 0h340v238H0z"/><path opacity=".18" fill="url(#sea-grid)" d="M0 0h340v238H0z"/>
        <g fill="none" stroke="#9dddea" opacity=".28" stroke-width="1">${waves}
           <circle cx="${x}" cy="${y}" r="52"/><circle cx="${x}" cy="${y}" r="93"/>
           <path d="M-6 72Q36 93 19 133T8 181T-6 214M-2 77Q29 90 15 130T5 180T-8 209M243-5Q275 36 314 38T349 66M241 0Q268 39 311 42T347 71"/>
        </g>
        <g transform="translate(38 39)" stroke="#ddc492" stroke-width=".85" fill="none">
          <circle r="17"/><circle r="21" stroke-dasharray="1 3"/>
          <path d="M0-22 4-4 21 0 4 4 0 22-4 4-21 0-4-4ZM-12-12 12 12m0-24-24 24"/>
          <path fill="#ffd695" d="M0-22V0l-4-4Z M21 0H0l4 4Z M0 22V0l4 4ZM-21 0H0l-4-4Z"/>
        </g>
        <text fill="#ffdd99" x="38" y="14" text-anchor="middle" font-size="10" font-family="serif">N</text>
        <g fill="none" stroke-dasharray="2 5" stroke-width="1.5" opacity=".7">${arcs}</g>
        ${star(257,43,5)+star(269,52,2)+star(84,89,3)+star(223,186,3)+star(40,181,2)}
        <path stroke="#98efde" stroke-width="1.25" d="M${px} ${py} L${x} ${y}"/>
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
const stops=['frog','whale','jelly'];
export function mapControls(box,nav,places,name,touch,sail,release,visited,photo){
    const {boat}=nav;
    const plans=Object.fromEntries(Object.keys(places).map(id=>[id,nav.course(id)]));
    const map=document.createElement('div');
    map.className='atlas';
    map.innerHTML=chartArt(boat,plans,visited,places);
    for(const [id,path] of Object.entries(drawings)){
        const b=button('',()=>sail(id)),[x,y]=project(places[id]);
        b.dataset.to=id;
        b.style.left=x/width*100+'%';
        b.style.top=y/height*100+'%';
        const label=id==='harbor'?'항구':name(id);
        b.innerHTML=`<svg aria-hidden="true" viewBox="-32 -23 64 46">${path}</svg><span>${label}</span>`;
        map.append(b);
    }
    const tour=button('',()=>sail(stops[0],stops.slice(1)));
    tour.className='atlas-tour';
    tour.innerHTML='<span>달빛 유람</span><small>개구리 해적단 → 고래 → 해파리</small><b aria-hidden="true">›</b>';
    const grid=document.createElement('div');
    grid.className='atlas-list';
    for(const id of Object.keys(icons)){
        const b=button(name(id),()=>sail(id));
        b.dataset.to=id;
        b.insertAdjacentHTML('afterbegin',`<svg aria-hidden="true" viewBox="0 0 24 24"><path d="${icons[id]}"/></svg>`);
        grid.append(b);
    }
    for(const b of [...map.querySelectorAll('button'),...grid.children]){
        const id=b.dataset.to,plan=plans[id],angle=wrap(bearing(boat,plan.points[0])-boat.heading);
        const d=Math.round(plan.total),seen=visited.has(id);
        b.insertAdjacentHTML('beforeend',`<small><i aria-hidden="true" style="transform:rotate(${angle}rad)">↑</i> ${d} m</small>`);
        if(seen)b.insertAdjacentHTML('beforeend','<em aria-hidden="true">✓</em>');
        b.setAttribute('aria-label',name(id)+', '+d+'미터'+(seen?', 다녀온 곳':'')+', 자동 항해');
    }
    const throttle=document.createElement('div'),deck=document.createElement('div');
    throttle.className='atlas-speed';deck.className='atlas-deck';
    ['정지','순항','전속'].forEach((v,i)=>{
        const b=button(v,()=>{
            boat.throttle=i;
            if(boat.auto)nav.stopRoute();
            release();
        });
        b.setAttribute('aria-pressed',boat.throttle===i);
        throttle.append(b);
    });
    for(const id of ['pc','board','guitar','tv','cat']){
        const b=button(name(id),()=>{if(id==='cat')release();touch(id);});
        b.dataset.deck=id;deck.append(b);
    }
    const shoot=button('사진 찍기',photo);shoot.className='atlas-photo';deck.prepend(shoot);
    const describe=document.createElement('p');
    describe.className='atlas-legend';describe.textContent='장소를 누르면 자동으로 항해해요';
    box.append(describe,map,tour,throttle,grid,deck);
}
