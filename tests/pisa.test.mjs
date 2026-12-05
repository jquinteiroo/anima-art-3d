import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadGLB,skinPose} from './helpers/glb.mjs';
import {Vector3} from '../frontend/poc-mindar/acervo/vendor/three.module.js';
const asset=await loadGLB(new URL('../frontend/poc-mindar/models/acervo/pisa.glb',import.meta.url));
const bytes=await readFile(new URL('../frontend/poc-mindar/models/acervo/pisa.glb',import.meta.url));
const jsonLength=bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,20+jsonLength)),binaryOffset=28+jsonLength;
function floats(index){const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],width={SCALAR:1,VEC3:3,VEC4:4}[a.type];assert.equal(a.componentType,5126);const data=[];for(let i=0;i<a.count*width;i++)data.push(bytes.readFloatLE(binaryOffset+(v.byteOffset||0)+(a.byteOffset||0)+i*4));return data;}
test('Pisa balance begins and ends in the authored lean, while its pedestal remains static',()=>{
  assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(8),bytes.length);
  const animation=doc.animations.find(a=>a.name==='Balanco_Elastico_Pisa');assert.ok(animation);
  const sampler=animation.samplers[0],times=floats(sampler.input),q=floats(sampler.output);
  assert.equal(times[0],0);assert.equal(times.at(-1),6);assert.deepEqual(q.slice(0,4),q.slice(-4));
  const channel=animation.channels[0],base=doc.nodes.find(n=>n.name==='Pedestal_imovel');
  assert.equal(channel.target.path,'rotation');assert.ok(doc.scenes[0].nodes.includes(doc.nodes.indexOf(base)));
  assert.ok(animation.channels.every(c=>c.target.node!==doc.nodes.indexOf(base)));
  const root=doc.nodes.find(n=>n.name==='Inclinacao_original');assert.ok(Math.abs(2*Math.atan2(root.rotation[2],root.rotation[3])*180/Math.PI+4)<1e-5);
  for(let i=0;i<q.length;i+=4)assert.ok(Math.abs(Math.hypot(...q.slice(i,i+4))-1)<1e-6);
});
test('Pisa geometry is finite, within the mobile asset budget, and its WebGL validation closes exactly',async()=>{
  assert.ok(bytes.length<4_100_000);assert.ok(doc.meshes.reduce((sum,m)=>sum+m.primitives.length,0)<=8);
  for(const mesh of doc.meshes)for(const primitive of mesh.primitives){const values=floats(primitive.attributes.POSITION);assert.ok(values.every(Number.isFinite));}
  const report=JSON.parse(await readFile(new URL('../docs/acervo/modelos/pisa-validacao-webgl.json',import.meta.url),'utf8'));
  assert.equal(report.glbSha256,createHash('sha256').update(bytes).digest('hex'));
  assert.equal(report.passed,true);assert.ok(report.motion.pixels>100);assert.ok(report.visible.pixels>1000);assert.equal(report.closure.maxRGBDifference,0);
});
test('elastic Pisa fixes the lower structure, moves its top by a visible amount and closes its skin pose',()=>{
  const rest=skinPose(asset,0),end=skinPose(asset,6),sample=skinPose(asset,1.2);let topMovement=0,lowerCount=0;
  const angle=4*Math.PI/180;
  for(let i=0;i<rest.positions.length/3;i+=17){
    const point=new Vector3().fromArray(rest.positions,i*3),height=Math.sin(angle)*point.x+Math.cos(angle)*point.y;
    assert.ok(rest.vertex(i).distanceTo(end.vertex(i))<1e-8);
    if(height<1.4){assert.ok(rest.vertex(i).distanceTo(sample.vertex(i))<1e-5);lowerCount++;}
    if(height>6.3)topMovement=Math.max(topMovement,rest.vertex(i).distanceTo(sample.vertex(i)));
  }
  assert.ok(lowerCount>10);assert.ok(topMovement>1.2,`top displacement: ${topMovement}`);
});
