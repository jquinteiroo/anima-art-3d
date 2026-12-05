import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadGLB,skinPose} from './helpers/glb.mjs';
const asset=await loadGLB(new URL('../frontend/poc-mindar/models/acervo/motherland.glb',import.meta.url));
test('Motherland retains source attribution and fits the optimized mobile budget',async()=>{
  const report=JSON.parse(await readFile(new URL('../docs/acervo/modelos/motherland-modelo.json',import.meta.url),'utf8'));
  assert.match(asset.doc.asset.extras.author,/Neo_minigan/);assert.match(asset.doc.asset.extras.license,/CC-BY-4.0/);
  assert.equal(createHash('sha256').update(asset.bytes).digest('hex'),report.sha256);
  assert.ok(asset.bytes.length<7_500_000);assert.ok(report.triangles<=180000);assert.equal(report.drawCalls,1);
  const primitive=asset.doc.meshes[0].primitives[0];assert.ok(asset.array(primitive.attributes.COLOR_0).every(Number.isFinite));
});
test('Motherland feet remain fixed during the gesture and every moving vertex returns to the source pose',()=>{
  const rest=skinPose(asset,0),moving=skinPose(asset,3),end=skinPose(asset,10);let feet=0,maxMove=0;
  for(let i=0;i<rest.positions.length/3;i+=13){
    const point=rest.vertex(i);assert.ok(point.distanceTo(end.vertex(i))<1e-8);
    const distance=point.distanceTo(moving.vertex(i));
    if(rest.positions[i*3+1]<.55){assert.ok(distance<1e-6);feet++;}else maxMove=Math.max(maxMove,distance);
  }
  assert.ok(feet>20);assert.ok(maxMove>.12&&maxMove<1,`gesture displacement: ${maxMove}`);
});
test('Motherland WebGL evidence confirms movement and exact original-pose closure',async()=>{
  const report=JSON.parse(await readFile(new URL('../docs/acervo/modelos/motherland-validacao-webgl.json',import.meta.url),'utf8'));
  assert.equal(report.glbSha256,createHash('sha256').update(asset.bytes).digest('hex'));
  assert.equal(report.passed,true);assert.ok(report.motion.pixels>100);assert.equal(report.closure.maxRGBDifference,0);
});
