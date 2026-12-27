// Stamp the stage and its figures together so the first frame and the guide
// always describe the same snapshot, even if the data request is slow.
import { lastStage } from '../assets/js/sea/stages.js';
import { readFileSync, writeFileSync } from 'node:fs';

const {audienceTier:tier,activeTier,uses30,uses,asOf}=JSON.parse(readFileSync('assets/data/keepsakes.json','utf8'));
if(!Number.isInteger(tier)||tier<0||tier>lastStage)throw Error('Invalid harbor stage');
let replacement='id="sea" data-harbor-tier="'+tier+'"';
if(activeTier!==undefined||uses30!==undefined||uses!==undefined||asOf!==undefined){
    if(!Number.isInteger(activeTier)||activeTier<0||activeTier>tier||
        !Number.isSafeInteger(uses)||uses<10000||uses%10000||
        (uses30!==undefined&&(!Number.isSafeInteger(uses30)||uses30<0||uses30%10000||uses30>uses))||
        typeof asOf!=='string'||!/^\d{4}-\d{2}-\d{2}$/.test(asOf))throw Error('Invalid harbor figures');
    replacement+=' data-active-tier="'+activeTier+'" data-uses="'+uses+'" data-as-of="'+asOf+'"';
    if(uses30!==undefined)replacement+=' data-uses30="'+uses30+'"';
}
const html=readFileSync('index.html','utf8');
const target=/\bid="sea"(?: data-harbor-tier="\d+")?(?: data-active-tier="\d+" data-uses="\d+" data-as-of="[\d-]+")?(?: data-uses30="\d+")?/g;
if(html.match(target)?.length!==1)throw Error('Expected a single home sea canvas container');
writeFileSync('index.html',html.replace(target,replacement));
