// Run in the Pages staging directory. Keep the published and embedded
// stages in sync without adding a second source of truth to the repository.
import { lastStage } from '../assets/js/sea/stages.js';
import { readFileSync, writeFileSync } from 'node:fs';

const {audienceTier:tier}=JSON.parse(readFileSync('assets/data/keepsakes.json','utf8'));
if(!Number.isInteger(tier)||tier<0||tier>lastStage)throw Error('Invalid harbor stage');
const html=readFileSync('index.html','utf8');
const target=/\bid="sea"(?: data-harbor-tier="\d+")?/g;
if(html.match(target)?.length!==1)throw Error('Expected a single home sea canvas container');
writeFileSync('index.html',html.replace(target,'id="sea" data-harbor-tier="'+tier+'"'));
