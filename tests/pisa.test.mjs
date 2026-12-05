import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
const bytes=await readFile(new URL('../frontend/poc-mindar/models/acervo/pisa.glb',import.meta.url));
const jsonLength=bytes.readUInt32LE(12),doc=JSON.parse(bytes.toString('utf8',20,20+jsonLength)),binaryOffset=28+jsonLength;
function floats(index){const a=doc.accessors[index],v=doc.bufferViews[a.bufferView],width={SCALAR:1,VEC3:3,VEC4:4}[a.type];assert.equal(a.componentType,5126);const data=[];for(let i=0;i<a.count*width;i++)data.push(bytes.readFloatLE(binaryOffset+(v.byteOffset||0)+(a.byteOffset||0)+i*4));return data;}
test('Pisa balance begins and ends in the authored lean, while its pedestal remains static',()=>{
  assert.equal(bytes.toString('ascii',0,4),'glTF');assert.equal(bytes.readUInt32LE(8),bytes.length);
  const animation=doc.animations.find(a=>a.name==='Equilibrio_de_Pisa');assert.ok(animation);
  const sampler=animation.samplers[0],times=floats(sampler.input),q=floats(sampler.output);
  assert.equal(times[0],0);assert.equal(times.at(-1),8);assert.deepEqual(q.slice(0,4),q.slice(-4));
  const channel=animation.channels[0],moving=doc.nodes[channel.target.node],base=doc.nodes.find(n=>n.name==='Pedestal_imovel');
  assert.deepEqual(moving.rotation,q.slice(0,4));assert.equal(channel.target.path,'rotation');assert.ok(doc.scenes[0].nodes.includes(doc.nodes.indexOf(base)));
  assert.ok(animation.channels.every(c=>c.target.node!==doc.nodes.indexOf(base)));
  const angles=Array.from({length:times.length},(_,i)=>2*Math.atan2(q[i*4+2],q[i*4+3])*180/Math.PI);
  assert.ok(Math.abs(angles[0]+4)<1e-5);assert.ok(Math.min(...angles)<-8.9);assert.ok(Math.max(...angles)>.4);
  for(let i=0;i<q.length;i+=4)assert.ok(Math.abs(Math.hypot(...q.slice(i,i+4))-1)<1e-6);
});
test('Pisa geometry is finite, within the mobile asset budget, and its WebGL validation closes exactly',async()=>{
  assert.ok(bytes.length<3_000_000);assert.ok(doc.meshes.reduce((sum,m)=>sum+m.primitives.length,0)<=8);
  for(const mesh of doc.meshes)for(const primitive of mesh.primitives){const values=floats(primitive.attributes.POSITION);assert.ok(values.every(Number.isFinite));}
  const report=JSON.parse(await readFile(new URL('../docs/acervo/modelos/pisa-validacao-webgl.json',import.meta.url),'utf8'));
  assert.equal(report.passed,true);assert.ok(report.motion.pixels>100);assert.ok(report.visible.pixels>1000);assert.equal(report.closure.maxRGBDifference,0);
});
