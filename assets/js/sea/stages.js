// A stage describes the highest monthly activity milestone reached so far.
// Individual product figures never enter the public bundle.
export const stages = [
    {min:0,       name:'작은 어촌', detail:'네 채의 집과 작은 부두',   span:112,  height:27,  boats:2},
    {min:10,      name:'등대 마을', detail:'등대와 언덕 위 풍차',   span:184,  height:43,  boats:3},
    {min:100,     name:'언덕 항구', detail:'계단식 상점과 시계탑',   span:316,  height:77,  boats:4},
    {min:1000,    name:'무역항', detail:'조선소와 대형 범선',      span:412,  height:97,  boats:5},
    {min:10000,   name:'항구 도시', detail:'관람차와 돔 궁전',   span:526,  height:132, boats:7},
    {min:100000,  name:'해상 수도', detail:'현수교와 금빛 천구의',   span:706,  height:166, boats:7},
    {min:500000,  name:'대양의 관문', detail:'쌍둥이 등대와 불꽃', span:910,  height:196, boats:7},
    {min:1000000, name:'천공 항구', detail:'공중 섬과 비행선',   span:1120, height:269, boats:7},
    {min:5000000, name:'구름 군도', detail:'하늘다리와 비행선 탑', span:1410, height:324, boats:7},
    {min:10000000,name:'별빛 왕도', detail:'별을 품은 천문 궁전', span:1740, height:442, boats:7}
];
export const lastStage=stages.length-1;

function amount(n){
    return n>=10000?(n/10000).toLocaleString('ko-KR')+'만':n.toLocaleString('ko-KR');
}

export function threshold(tier){
    const n=stages[tier].min;
    return n?amount(n)+' 이상':stages[1].min+' 미만';
}

// Monthly activity can fall below the highest stage the harbor has reached.
export function highlights({activeTier,uses30,uses,asOf}){
    const stage=Number.isInteger(activeTier)&&stages[activeTier];
    const traffic=n=>Number.isSafeInteger(n)&&n>=0&&n%10000===0?
        (n?amount(n)+' 회 이상':'1만 회 미만'):'집계 대기';
    return {
        monthly:stage?(stage.min?amount(stage.min)+' 명 이상':'10 명 미만'):'집계 대기',
        traffic:traffic(uses30),
        usage:uses>0?traffic(uses):'집계 대기',
        date:typeof asOf==='string'&&/^\d{4}-\d{2}-\d{2}$/.test(asOf)?asOf.replaceAll('-','. ')+' 기준':''
    };
}
