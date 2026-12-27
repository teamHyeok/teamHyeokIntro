import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Renderer} from '../assets/js/sea/render.js';

// Control when shader linking finishes without depending on GPU speed.
function driver(t,{parallel=true,hidden=false,lost=false}={}){
    const events=[],programs=[];
    const extension={COMPLETION_STATUS_KHR:1};
    const gl={
        getExtension(name){
            assert.equal(name,'KHR_parallel_shader_compile');
            events.push('extension');
            return parallel?extension:null;
        },
        createShader(){return {};},shaderSource(){},compileShader(){},
        createProgram(){return {linked:false};},attachShader(){},
        linkProgram(p){programs.push(p);},
        flush(){events.push('flush');},
        isContextLost(){return lost;},
        getProgramParameter(p,what){
            assert.equal(what,extension.COMPLETION_STATUS_KHR);
            events.push('poll');
            p.checked=p.linked;
            return p.linked;
        }
    };
    const canvas={getContext:()=>gl};
    class Probe extends Renderer {
        setup(dots){events.push('setup');this.saved=dots;}
    }
    const doc=Object.getOwnPropertyDescriptor(globalThis,'document');
    Object.defineProperty(globalThis,'document',{value:{hidden},configurable:true});
    t.after(()=>{
        if(doc)Object.defineProperty(globalThis,'document',doc);
        else delete globalThis.document;
    });
    return {events,programs,create:opts=>new Probe(canvas,opts)};
}

test('boarding waits for the last program, then sets up once',async t=>{
    const {events,programs,create}=driver(t);
    const renderer=create({defer:true});
    assert.ok(programs.length>1);
    assert.deepEqual(events,['extension','flush','poll']);
    for(const program of programs)program.linked=true;
    await renderer.ready;
    assert.ok(programs.every(p=>p.checked));
    assert.equal(events.filter(e=>e==='setup').length,1);
    assert.equal(events.at(-1),'setup');
});

test('a recovered scene is rebuilt immediately with its original particles',t=>{
    const {events,create}=driver(t);
    const dots=new Float32Array([.4,.5,.2,.7]);
    const renderer=create({dots});
    assert.deepEqual(events,['setup']);
    assert.equal(renderer.saved,dots);
});

test('without parallel compilation, boarding uses normal program checks',t=>{
    const {events,create}=driver(t,{parallel:false});
    create({defer:true});
    assert.deepEqual(events,['extension','setup']);
});

for(const state of ['hidden','lost']){
    test('a '+state+' page never waits on a compile timer',async t=>{
        const {events,create}=driver(t,{[state]:true});
        await create({defer:true}).ready;
        assert.deepEqual(events,['extension','flush','setup']);
    });
}
