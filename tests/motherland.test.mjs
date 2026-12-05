import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {loadGLB,skinPose} from './helpers/glb.mjs';
const asset=await loadGLB(new URL('../frontend/poc-mindar/models/acervo/motherland.glb',import.meta.url));
test('Motherland retains attribution, original UVs and a detailed embedded 4K photograph',async()=>{
  const report=JSON.parse(await readFile(new URL('../docs/acervo/modelos/motherland-modelo.json',import.meta.url),'utf8'));
  assert.match(asset.doc.asset.extras.author,/Neo_minigan/);assert.match(asset.doc.asset.extras.license,/CC-BY-4.0/);
  assert.equal(createHash('sha256').update(asset.bytes).digest('hex'),report.sha256);
  assert.ok(asset.bytes.length<14_000_000);assert.ok(report.triangles<=180000);assert.equal(report.drawCalls,1);
  const primitive=asset.doc.meshes[0].primitives[0],uv=asset.array(primitive.attributes.TEXCOORD_0);
  assert.equal(primitive.attributes.COLOR_0,undefined,'vertex colours must not replace the original photograph');
  assert.equal(uv.length,asset.doc.accessors[primitive.attributes.POSITION].count*2);assert.ok(uv.every(Number.isFinite));
  const material=asset.doc.materials[primitive.material],texture=asset.doc.textures[material.pbrMetallicRoughness.baseColorTexture.index],image=asset.doc.images[texture.source];
  assert.ok(material.extensions.KHR_materials_unlit,'preserve the source scan’s baked lighting');assert.equal(image.mimeType,'image/jpeg');
  const view=asset.doc.bufferViews[image.bufferView],offset=28+asset.bytes.readUInt32LE(12)+(view.byteOffset||0),jpeg=asset.bytes.subarray(offset,offset+view.byteLength);
  assert.equal(createHash('sha256').update(jpeg).digest('hex'),report.textureSha256);assert.equal(jpeg.readUInt16BE(0),0xffd8);
  let dimensions;
  for(let p=2;p<jpeg.length;){
    assert.equal(jpeg[p++],0xff);const marker=jpeg[p++],length=jpeg.readUInt16BE(p);
    if(marker===0xc0||marker===0xc2){dimensions=[jpeg.readUInt16BE(p+5),jpeg.readUInt16BE(p+3)];break;}
    p+=length;
  }
  assert.deepEqual(dimensions,[4096,4096]);assert.deepEqual(report.textureSize,dimensions);
  assert.equal(report.simplification.uvMapping,'original vertices and charts preserved');
});
test('Motherland feet remain fixed during the gesture and every moving vertex returns to the source pose',()=>{
  const rest=skinPose(asset,0),poses=[1.5,3.2,4.2,6.6,8.6].map(time=>skinPose(asset,time)),end=skinPose(asset,10);let feet=0,maxMove=0,armMove=0,swordMove=0;
  for(let i=0;i<rest.positions.length/3;i+=13){
    const point=rest.vertex(i);assert.ok(point.distanceTo(end.vertex(i))<1e-8);
    for(const pose of poses){
      const moved=pose.vertex(i);assert.ok(moved.toArray().every(Number.isFinite));const distance=point.distanceTo(moved);
      if(rest.positions[i*3+1]<.55){assert.ok(distance<1e-6);feet++;}else maxMove=Math.max(maxMove,distance);
      if(rest.positions[i*3+1]>7.7)swordMove=Math.max(swordMove,distance);
      if(rest.joints[i*4]===2&&rest.weights[i*4]>.9)armMove=Math.max(armMove,distance);
    }
  }
  assert.ok(feet>20);assert.ok(maxMove>.9&&maxMove<1.6,`gesture displacement: ${maxMove}`);
  assert.ok(armMove>.8,`the open arm must visibly lift: ${armMove}`);
  assert.ok(swordMove>1,`the sword tip must visibly sweep: ${swordMove}`);
});
test('Motherland WebGL evidence confirms movement and exact original-pose closure',async()=>{
  const report=JSON.parse(await readFile(new URL('../docs/acervo/modelos/motherland-validacao-webgl.json',import.meta.url),'utf8'));
  assert.equal(report.glbSha256,createHash('sha256').update(asset.bytes).digest('hex'));
  assert.equal(report.passed,true);assert.ok(report.motion.pixels>6000);assert.ok(report.secondPose.pixels>5000);assert.equal(report.closure.maxRGBDifference,0);
});
