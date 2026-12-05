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
      if(rest.positions[i*3]>1.2&&rest.positions[i*3+1]>4.35)armMove=Math.max(armMove,distance);
    }
  }
  assert.ok(feet>20);assert.ok(maxMove>.6&&maxMove<1,`gesture displacement: ${maxMove}`);
  assert.ok(armMove>.3,`the open forearm must visibly lift: ${armMove}`);
  assert.ok(swordMove>.6,`the sword tip must visibly sweep: ${swordMove}`);
});
test('Motherland face and torso have no moving weights, and the blade moves as one rigid piece',()=>{
  const rest=skinPose(asset,0),poses=[1.5,3.2,4.2,6.6,8.6].map(time=>skinPose(asset,time));let face=0,body=0,blade=0;
  assert.ok(asset.doc.animations[0].channels.every(channel=>channel.target.path==='rotation'),'no animated body scaling');
  for(let i=0;i<rest.positions.length/3;i++){
    const x=rest.positions[i*3],y=rest.positions[i*3+1],isFace=x>=-.8&&x<=-.02&&y>=4.55&&y<=5.2;
    const isBody=y<4.15||(x>=-.8&&x<=.4&&y<=5.2);
    if(isFace||isBody){
      assert.equal(rest.joints[i*4],0);assert.equal(rest.weights[i*4],1);
      for(let k=1;k<4;k++)assert.equal(rest.weights[i*4+k],0);
      if(isFace)face++;if(isBody)body++;
      if(i%13===0)for(const pose of poses)assert.ok(rest.vertex(i).distanceTo(pose.vertex(i))<1e-8);
    }
    if(y>5.3){
      let swordWeight=0;for(let k=0;k<4;k++)if(rest.joints[i*4+k]===2)swordWeight+=rest.weights[i*4+k];
      assert.equal(swordWeight,1);blade++;
    }
  }
  assert.ok(face>1000&&body>50000&&blade>1000,'protect the complete regions, not a few selected vertices');
});
test('Motherland WebGL evidence confirms movement and exact original-pose closure',async()=>{
  const report=JSON.parse(await readFile(new URL('../docs/acervo/modelos/motherland-validacao-webgl.json',import.meta.url),'utf8'));
  assert.equal(report.glbSha256,createHash('sha256').update(asset.bytes).digest('hex'));
  assert.equal(report.passed,true);assert.ok(report.motion.pixels>1500);assert.ok(report.secondPose.pixels>1500);assert.equal(report.closure.maxRGBDifference,0);
});
