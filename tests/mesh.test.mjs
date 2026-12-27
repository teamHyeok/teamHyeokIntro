import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Builder, STRIDE} from '../assets/js/sea/geom.js';
import {indexMesh} from '../assets/js/sea/render.js';

function expand({vertices,indices}){
    if(!indices)return vertices;
    const result=new Float32Array(indices.length*STRIDE);
    indices.forEach((v,i)=>result.set(vertices.subarray(v*STRIDE,(v+1)*STRIDE),i*STRIDE));
    return result;
}

test('indexed triangles preserve draw order and all vertex attributes',()=>{
    const build=new Builder();
    build.col('#fff099').box(0,0,0,3,4,5);
    build.col('#4488ff').ring(1,2,3,4,.8).ball(0,1,2,2);
    const source=new Float32Array(build.d),mesh=indexMesh(source.slice());
    assert.ok(mesh.indices instanceof Uint16Array);
    assert.ok(mesh.vertices.byteLength+mesh.indices.byteLength<source.byteLength/2);
    assert.deepEqual(expand(mesh),source);
});

test('equal positions stay separate across normals, UVs, colours and ink seams',()=>{
    const source=new Float32Array(60*STRIDE);
    for(let i=0;i<STRIDE;i++)source[i*STRIDE+i]=1;
    source[STRIDE*STRIDE]=-0;
    const backing=new Float32Array(source.length+6).fill(42);
    const view=backing.subarray(3,-3);
    view.set(source);
    const mesh=indexMesh(view);
    assert.equal(mesh.vertices.length,(STRIDE+2)*STRIDE);
    assert.deepEqual(expand(mesh),source);
    assert.equal(backing[2],42);
    assert.equal(backing.at(-3),42);
});

test('small and unshared triangle lists do not add an index buffer',()=>{
    for(const n of [0,3,6,120]){
        const source=Float32Array.from({length:n*STRIDE},(_,i)=>i);
        const mesh=indexMesh(source.slice());
        assert.equal(mesh.indices,null);
        assert.deepEqual(mesh.vertices,source);
    }
});

test('large meshes never use the 16-bit restart index for a vertex',()=>{
    const source=new Float32Array(65538*STRIDE);
    for(let i=0;i<65536;i++)source[i*STRIDE]=i;
    const {indices}=indexMesh(source);
    assert.ok(indices instanceof Uint32Array);
    assert.deepEqual([...indices.slice(-4)],[65534,65535,0,0]);
});
