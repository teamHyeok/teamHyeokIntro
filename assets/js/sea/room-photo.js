import { M } from './geom.js';

const {PI,sin,cos}=Math;
const ink='#2a2037',cream='#fff0cc',brass='#f6bb6c',pearl=[2.4,2.1,1.4];
const rainbow=['#ea628a','#ff985f','#f8ce55','#63d6bd','#6390cd','#af8de1'];

function portrait(b,x,y,z,i){
    b.push().at(x,y,z);
    const sky=['#76559e','#ff946a','#44a5b2','#af4963','#3e588c'][i%5];
    b.col(cream).box(0,-.53,0,.84,1.06,.032);
    b.col(sky).box(0,-.317,.025,.737,.773,.018);
    const side=i%2?1:-1;
    b.col(pearl).ball(side*.11,.208,.043,.122,.122,.009,18);
    b.col('#602f58').ball(-.16,-.07,.046,.204,.18,.013,9);
    b.col('#253760').ball(.185,-.067,.051,.179,.112,.012,9);
    b.col(ink).box(0,-.317,.055,.738,.205,.01);
    for(let j=0;j<4;j++)b.col(brass).box(.11*side,-.16-.039*j,.067,.16-.03*j,.018,.009);
    b.col(brass).box(0,.44,.036,.056,.171,.066);
    b.pop();
}

function vintage({add,block,print}){
    const rose=[2.7,.61,.41];
    const photos=[],spools=[];
    add(b=>{
        for(const x of [-2.88,-1.35,.18,1.71,3.24]){
            b.col('#4b2231').box(x,.12,-4.46,1.48,.92,.86);
            for(const y of [.23,.64]){
                b.col('#954137').box(x,y,-4,1.36,.315,.056);
                b.col(brass).box(x,y+.14,-3.94,.36,.055,.065);
            }
        }
        b.col(ink).box(.15,1.04,-4.43,7.76,.124,1.12);
        b.col(rose).box(.15,1.16,-4.38,7.53,.03,.96);
        for(let j=0;j<9;j++){
            const x=-3.14+.81*j;
            b.col(ink).cyl(x,1.2,-4.32,.144,.37,.144,11);
            b.col(rainbow[j%6]).cyl(x,1.26,-4.32,.149,.22,.149,11);
            b.col('#c28447').cyl(x,1.57,-4.32,.153,.04,.153,11);
        }
        const line=Array.from({length:17},(_,j)=>[j*.5-4,3.68-.45*sin(j*PI/16),-4.37]);
        b.col(ink).tube(line,.018,5);
        // Bellows camera with a cloth hood and a long segmented lens.
        b.push().at(-2.11,0,-.48).ry(.68);
        for(let j=0;j<3;j++)b.push().ry(2*PI*j/3).col('#a15435')
            .tube([[0,1.48,0],[.73,.03,0]],.061,6).col(brass).cyl(.73,0,0,.091,.095,.09,6).pop();
        b.col('#a25436').box(0,1.46,0,1.35,1.02,.39);
        b.col(ink).box(0,1.53,.21,1.22,.88,.106);
        for(let j=0;j<6;j++)b.col(j%2?'#45213b':'#693044')
            .box(0,1.54+j*.018,.29+.08*j,1.04-j*.047,.83-j*.036,.096);
        b.col(brass).box(0,1.65,.766,.86,.614,.068);
        b.push().at(0,1.96,.81).rx(PI*.5);
        for(let i=0;i<6;i++)b.col(i%2?ink:brass).cyl(0,i*.062,0,.277,.067,.27,20);
        b.col('#2f6380').ball(0,.38,0,.211,.061,.211,16);
        b.col(pearl).ball(.072,.435,.061,.049,.011,.029,7);b.pop().pop();
        // Film perforations, enlarger stand, two illuminated trays.
        for(const d of [-1,1])for(const y of [1.21,3.19]){
            b.col(ink).box(d*4.432,y,-1.51,.061,.76,5.78);
            for(let n=0;n<28;n++)for(const dy of [.044,.62])
                b.col(cream).box(d*4.393,y+dy,1.22-n*.206,.024,.06,.109);
        }
        b.col('#572634').box(3.42,0,-.26,1.47,1.03,3.16);
        b.col(brass).box(3.42,1.035,-.26,1.52,.065,3.22);
        for(const z of [-1.16,.47])b.col(ink).box(3.34,1.1,z,1.23,.115,1.34)
            .col(rose).box(3.34,1.21,z,1.14,.034,1.23).col(cream).box(3.29,1.25,z,.64,.012,.81);
    });
    block(.15,-4.4,7.8,1.12);block(-2.06,-.38,1.8,1.88);block(3.42,-.26,1.55,3.22);
    print('필 름   현 상 소',0,4.01,-4.92,3.1,.5,0,'#ffcb93','#542336');
    for(let i=-3;i<=3;i++){
        const part=add(b=>portrait(b,0,-.50,0,i+3));
        photos.push({part,x:i*1.12});
    }
    for(const z of [-1.29,.24]){
        const reel=add(b=>{
            b.col(ink).cyl(0,0,0,.138,.17,.138,14);
            for(let j=0;j<6;j++)b.push().ry(j*PI/3).col(brass).box(.28,.014,0,.52,.08,.083).pop();
            b.rx(PI/2).col(brass).ring(0,0,0,.57,.052,0,2*PI,24,6);
        });
        spools.push({reel,z});
    }
    return t=>{
        for(const {part,x} of photos)part.m=M.mul(M.t(x,3.68-.45*cos(x*PI/8),-4.37),M.rz(.074*sin(t+x)));
        for(const {reel,z} of spools)reel.m=M.mul(M.t(4.15,2.62,z),M.mul(M.rz(PI/2),M.ry(t*.63)));
    };
}
function candy({add,block,print}){
    const camera=add(b=>{
        b.col('#f78faa').box(0,-.82,0,3.31,1.91,1.06);
        for(const x of [-1.26,1.26])b.col('#f78faa').ball(x,.143,0,.77,.96,.52,14);
        b.col(cream).box(0,-.45,.548,3.31,.87,.08);
        b.col(ink).box(.97,.65,.58,.69,.33,.12);
        b.col(pearl).box(.97,.69,.66,.53,.246,.044);
        b.col(cream).cyl(-1.01,1.09,0,.253,.161,.253,14);
        for(let j=0;j<6;j++)b.col(rainbow[j]).box(-1.52+.083*j,-.45,.616,.079,.87,.066);
        b.push().rx(PI/2);
        for(let i=0;i<5;i++)b.col([cream,ink,brass,ink,'#6c529c'][i]).cyl(0,.61+.076*i,0,.815-.053*i,.09,.815-.053*i,36);
        b.col('#382957').ball(0,1.01,0,.48,.13,.48,18);
        b.col(pearl).ball(-.19,1.15,-.19,.114,.031,.114,12).ball(-.034,1.15,-.3,.042,.017,.043,8);
        b.pop();
    });
    const sparkles=[];
    add(b=>{
        for(let i=0;i<6;i++)b.col(rainbow[i]).ring(0,.64,-4.69,3.58-.157*i,.106,0,PI,48,8);
        for(const d of [-1,1]){
            for(let i=0;i<6;i++)b.col(i%2?cream:'#ffd4e6').ball(d*(2.18+(i%3)*.698),1.04+.66*(i/3|0),-4.36,.67,.67,.53,8);
            b.col('#bc659a').cyl(2.89*d,0,-.51,.86,1,.73,21);
            b.col(cream).cyl(2.89*d,1,-.51,.94,.083,.94,23);
            for(let j=-1;j<=1;j++){
                const x=d*2.89+.46*j;
                b.col(brass).cyl(x,1.08,-.56,.036,.85,.036,6);
                b.col(rainbow[j+1+(d>0?3:0)]).ball(x,2.12+.28*cos(j*2),-.56,.31,.46,.32,10);
            }
            for(let i=0;i<3;i++){
                b.push().at(d*4.18,2.19,.06-1.56*i).ry(-d*PI/2).sc(1.48);
                portrait(b,0,0,0,i+Number(d===1)*2);b.pop();
            }
        }
        b.col(cream).cyl(0,0,-3.23,1.68,.23,1.68,38);
        b.col('#9f457c').cyl(0,.23,-3.23,1.49,.41,1.39,32);
        b.col(brass).cyl(0,.63,-3.23,1.48,.112,1.48,32);
    });
    for(let j=0;j<11;j++)sparkles.push(add(b=>b.col(j%2?pearl:[2.33,1.27,1.93])
        .slab([[0,.22],[.051,.048],[.19,0],[.051,-.04],[0,-.22],[-.051,-.04],[-.19,0],[-.051,.048]],.062)));
    for(const d of [-1,1])block(d*2.89,-.51,1.86,1.86);
    block(0,-3.33,4.1,3.24);
    print('찰 칵',0,3.04,-4.55,1.12,.32,0,'#922764','#ffdbb0');
    return t=>{
        camera.m=M.mul(M.t(0,1.69+.06*sin(t*1.87),-3.45),M.ry(.13*sin(t)));
        sparkles.forEach((q,i)=>{
            const a=.13+2.87*i/10;
            q.m=M.mul(M.t(3.23*cos(a),1.57+2.46*sin(a)+.17*cos(i+t*1.68),-2.73),M.ry(i+t*1.1));
        });
    };
}
export function furnish(slug,kit){
    return slug==='sowa-filter'?candy(kit):vintage(kit);
}
