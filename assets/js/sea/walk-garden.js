// Quayside garden, in metres. The stonework stays put while the spray,
// the compass and the reflected light have independent motion.
import { M, STRIDE } from './geom.js';

const { PI, cos, sin }=Math;
const turn=2*PI, iron='#253449', bronze='#a26340', brass='#ffc56b', stone='#f5d3ae';
const deep='#355575', sea='#168c9a', jade='#26c6c0', aqua=[.67,1.91,2.09];
const milk=[1.78,2.33,2.57], amber=[2.41,1.43,.42], sun=[2.61,2.14,1.21];

function star(b,r,depth,c) {
    const p=Array.from({length:16},(_,j)=>{
        const d=r*(j%2 ? .217 : j%4 ? .56 : 1);
        return [cos(j*PI/8)*d,sin(j*PI/8)*d];
    });
    b.col(c).slab(p,depth);
}

function bench(b) {
    const wood=['#b45732','#cb7541','#9a482f'];
    // Slightly dished seat, reclined back, rolled ends on the iron arms.
    for(let j=0;j<5;j++){
        const z=.122*(j-2);
        b.col(wood[j%3]).box(0,.388+z*z*.24,z,2.29,.063,.113);
    }
    for(let j=0;j<4;j++){
        const y=.52+.133*j,z=-.24-j*.022;
        b.push().at(0,y,z).rx(-.159);
        b.col(wood[(j+1)%3]).box(0,0,0,2.23,.112,.056);
        for(const s of [-1,1])b.col(brass).ball(s*.99,.056,.031,.019,.019,.011,4);
        b.pop();
    }
    b.col(iron).box(0,.235,0,2,.065,.065);
    for(const s of [-1,1]){
        b.push().at(s*.99,0,0);
        for(const k of [-1,1]){
            b.col(iron).tube([[0,.37,0],[0,.28,k*.146],[0,.08,k*.216],[0,.04,k*.266]],.047,5);
            b.col(bronze).cyl(0,0,k*.25,.079,.06,.069,7);
        }
        b.col(iron).box(0,.324,0,.096,.071,.591);
        b.col(iron).tube([[0,.35,-.226],[0,.52,-.27],[0,1.06,-.336]],.038,6);
        b.col(brass).ball(0,1.084,-.336,.049,.069,.049,6);
        b.col(iron).tube([[0,.478,.139],[0,.615,.24],[0,.711,.23],[0,.749,.176],[0,.76,-.21]],.034,6);
        b.col(wood[1]).box(0,.764,-.021,.113,.043,.399);
        b.push().at(0,.589,-.043).ry(PI/2);
        b.col(iron).ring(0,0,0,.131,.021,0,turn,16,4);
        b.col(brass).slab([[0,-.135],[.042,0],[0,.135],[-.042,0]],.035);
        b.pop().pop();
    }
    b.push().at(0,.794,-.237);
    b.col(iron).slab([[-.159,0],[0,-.173],[.159,0],[0,.173]],.026);
    b.at(0,0,.021);
    star(b,.13,.012,brass);
    b.pop();
}

function tree(b,{x,z,size},i) {
    const spring=(i%5===0 || i%7===2);
    const leaves=spring ? ['#a74764','#dc6481','#fc95a3','#ffc8be']
        : ['#154c4a','#24755b','#45a366','#9ecb5e'];
    const flowers=spring?'#fff1cd':i%2?'#ff7789':'#ffb443';
    b.push().at(x,0,z);
    // Keep every planter inside the same walking footprint, even for tall trees.
    b.col(deep).cyl(0,0,0,.616,.095,.61,10,false,false);
    b.col(stone).lathe(0,0,0,[[.608,.095],[.53,.147],[.58,.361]],10);
    b.col(bronze).lathe(0,0,0,[[.58,.361],[.63,.385],[.63,.443]],10);
    b.col('#548544').cyl(0,.443,0,.623,.042,.56,10,true,false);
    b.fuse(()=>{
        for(let j=0;j<8;j++){
            const a=turn*j/8;
            b.push().ry(a).at(0,.48,.426);
            b.col(j%2?'#65a747':'#368658').ball(0,.018,0,.224,.114,.157,4);
            b.col(j%3?flowers:stone).ball(.043,.112,.039,.091,.076,.092,4);
            b.pop();
        }
    });

    b.ry(i*2.4).sc(size);
    b.col('#643837').tube([[0,.22,0],[.075,1.13,0],[-.041,1.94,.076],[.19,3.41,-.083]],t=>.218-.145*t,7);
    for(let j=0;j<5;j++){
        const a=turn*j/5,h=2.8+.26*sin(i+j*4.47);
        b.push().ry(a);
        b.col('#82453a').tube([[0,1.34+j*.126,0],[.53,h-.56,.05],[.938,h,.033]],t=>.123-.063*t,5);
        b.fuse(()=>{
            b.col(leaves[j%2]).ball(.923,h,0,.813,.614,.72,5);
            b.col(leaves[2+j%2]).ball(.8,h+.37,0,.803,.517,.699,5);
            b.push().at(1.423,h-.034,.279).rz(.37*sin(2*j+i)).rx(.52);
            b.col(leaves[2]).ball(0,0,0,.384,.358,.37,5).pop();
            for(let k=0;k<2;k++){
                const y=h-.369+.126*k,z=.24-k*.242;
                b.col(k===1?amber:flowers).ball(1.464,y,z,.073,.086,.07,4);
            }
        });
        b.pop();
    }
    b.col(leaves[1]).ball(0,3.33,0,1.25,1.025,1.192,7);
    b.col(leaves[2]).ball(.27,3.86,.037,.943,.681,.892,6);
    b.pop();
}

function fountain(b) {
    // Dark blue glaze inside cut limestone. A raised bronze lip frames
    // the pool and a smaller fluted cup carries eight water spouts.
    b.col(deep).lathe(0,0,0,[[1.77,0],[1.77,.098],[1.62,.154],[1.53,.303],[1.62,.408]],32);
    b.col(stone).lathe(0,0,0,[[1.74,.087],[1.741,.132],[1.629,.162]],32);
    b.col(brass).cyl(0,.286,0,1.558,.05,1.61,32,false,false);
    b.col(stone).lathe(0,0,0,[[1.61,.34],[1.68,.41],[1.68,.485],[1.61,.54],[1.472,.54],[1.45,.416]],32);
    b.col(jade).cyl(0,.4,0,1.474,.047,1.475,32,true,false);
    b.col(deep).lathe(0,0,0,[[.609,.432],[.574,.585],[.369,.688],[.185,1.263],[.42,1.393],[.65,1.536]],16);
    b.col(brass).cyl(0,.644,0,.482,.08,.42,16);
    b.col(stone).lathe(0,0,0,[[.61,1.483],[.694,1.547],[.716,1.67],[.627,1.697]],24);
    b.col(amber).cyl(0,1.535,0,.705,.045,.708,24,false,false);
    b.col(sea).cyl(0,1.685,0,.635,.034,.64,24,true,false);
    b.col(bronze).lathe(0,0,0,[[.316,1.7],[.262,1.805],[.105,1.91],[.096,2.034]],12);
    b.col(sun).ball(0,2.014,0,.124,.153,.124,8);
    for(let i=0;i<8;i++){
        b.push().ry(turn*i/8);
        b.col(brass).tube([[0,.692,.43],[0,1.207,.214],[0,1.414,.464]],.034,4);
        b.col(amber).lathe(0,1.012,.32,[[0,-.226],[.077,0],[0,.222]],5);
        b.col(brass).ball(0,1.688,.551,.102,.131,.1,6);
        b.col(bronze).ball(0,.246,1.568,.092,.102,.053,6);
        b.col(amber).ball(0,.246,1.603,.052,.059,.063,5);
        b.push().at(0,.544,1.557).rx(PI/2);
        star(b,.084,.008,bronze);
        b.pop().pop();
    }
}

// Ballistic arc in a vertical plane. Droplets travel at constant horizontal
// speed and hit the outer basin when u=1. The spray never enters the path.
const stream=u=>[0,1.8+1.68*u-3.033*u*u,.55+.789*u];
function jets(b) {
    for(let i=0;i<8;i++){
        b.push().ry(turn*i/8);
        b.col(aqua).tube(Array.from({length:12},(_,j)=>stream(j/11)),u=>.044-.022*u,5);
        b.push().at(...stream(1)).rx(PI/2);
        b.col(milk).ring(0,0,-.012,.091,.013,0,turn,11,3);
        b.col(aqua).ring(0,0,-.005,.149,.008,.91,5.56,12,3);
        for(let j=0;j<4;j++){
            const a=j*PI/2+i*.183;
            b.col(milk).ball(.078*cos(a),.078*sin(a),-.081-.034*(j%2),.019,.019,.034,4);
        }
        b.pop().pop();
    }
}

function compass(b) {
    b.col(brass).ring(0,0,0,.758,.034,0,turn,40,5);
    b.col(amber).ring(0,0,0,.673,.012,0,turn,36,4);
    star(b,.741,.081,bronze);
    star(b,.63,.107,sun);
    b.col(aqua).ball(0,0,0,.195,.195,.164,12);
    for(let j=0;j<8;j++){
        b.push().rz(j*PI/4);
        b.col(j%2?aqua:amber).lathe(0,.758,0,[[0,-.074],[.054,0],[0,.123]],5);
        b.pop();
    }
}

// Two tiers of flowers on the front rim, in the same order as the stamp
// book. One draw call, and no rendering work until the first flower opens.
function flowerbed(part,plan){
    const {x,z}=plan.fountain,ends=[0];
    const blooms=part(b=>{
        b.push().at(x,0,z);
        for(let i=0;i<30;i++){
            const high=i%2,j=Math.floor(i/2),slot=Math.ceil(j/2)*(j%2?1:-1);
            const a=(slot+(high?.46:0))*.192,h=(high?.995:.739)+.029*sin(1.6*i);
            const r=high?1.47:1.64;
            b.push().ry(a);
            b.fuse(k=>{
                k.col('#458560').tube([[0,.505,1.555],[.024,.61,r],[0,h,r]],.018,5);
                for(const side of [-1,1]){
                    k.push().at(0,h-.184,r).rz(-.83*side);
                    k.col(side===1?'#8abc63':'#55ac78').ball(0,.079,0,.047,.11,.039,5).pop();
                }
                k.at(0,h,r).ry(-.43*a).rx(-.42).rz(sin(2.5*i));
                k.col(['#ff8362','#ffc441','#f89abe','#fffed0'][i%4]);
                for(let n=0;n<5;n++){
                    k.push().rz(n*turn/5).rx(.28).ball(0,.077,0,.055,.077,.037,6).pop();
                }
                k.col(amber).ball(0,0,.053,.06,.06,.044,7);
            });
            b.pop();
            ends.push(b.d.length/STRIDE);
        }
        b.pop();
    });
    let count;
    return ()=>{
        if(count===plan.flowers)return;
        count=plan.flowers;
        blooms.vertices=ends[count]??0;
    };
}

export function garden(add,plan) {
    add(b=>plan.trees.forEach((p,i)=>tree(b,p,i)));
    plan.benches.forEach(({x,z},i)=>add(b=>{
        b.push().at(x,0,z);
        bench(b);
        b.pop();
    },{pick:41+i}));
    const {x,z}=plan.fountain, origin=M.t(x,0,z);
    const part=fn=>add(fn,{pick:44});
    part(b=>{
        b.push().at(x,0,z);
        fountain(b);
        jets(b);
        b.pop();
    });
    const rose=part(compass);
    let bloom;
    const reflections=part(b=>{
        b.fuse(()=>{
            for(let i=0;i<22;i++){
                const r=.671+.026*i, a=2.4*i;
                b.col(i%3?sea:aqua).grid((u,v)=>{
                    const d=r+.021*v,t=a+u*(.15+.13*(i%4));
                    return [d*cos(t),.45,d*sin(t)];
                },6,1);
            }
        });
    });
    // One transform per wave of beads, shared by all eight spouts.
    const waves=Array.from({length:4},()=>part(b=>{
        for(let j=0;j<8;j++){
            b.push().ry(j*PI/4);
            b.col(milk).ball(0,0,1,.046,.056,.041,5);
            b.col(aqua).ball(.043,.077,1.019,.017,.021,.021,4);
            b.pop();
        }
    }));
    const animate=t=>{
        if(!bloom&&plan.flowers)bloom=flowerbed(part,plan);
        bloom?.();
        rose.m=M.mul(M.t(x,2.894+.044*sin(t*1.8),z),M.mul(M.ry(.43*sin(t*.87)),M.rz(t*.32)));
        reflections.m=M.mul(origin,M.ry(.23*t));
        waves.forEach((part,i)=>{
            const u=(t*1.27+i/4)%1, [,y,r]=stream(u);
            part.m=M.mul(M.t(x,y,z),M.s(r,1,r));
        });
    };
    animate(0);
    return animate;
}
