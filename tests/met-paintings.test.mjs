import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {MET_PROFILE,getMetPaintingMotion,metField,protectedRegions} from '../frontend/poc-mindar/acervo/met-painting-motion.mjs';
const root=new URL('../frontend/poc-mindar/',import.meta.url);
const manifest=JSON.parse(await readFile(new URL('acervo/novas-pinturas.json',root),'utf8'));

test('Met preview uses the two chosen images, preserves provenance and stays outside compiled targets',async()=>{
  assert.deepEqual(manifest.artworks.map(w=>w.id),['gulf','cannon']);assert.equal(manifest.status,'studio-preview');
  for(const work of manifest.artworks){
    const image=await readFile(new URL(work.image.path,root));
    assert.equal(createHash('sha256').update(image).digest('hex'),work.image.sha256);assert.ok(image.length<2_000_000);
    assert.ok(work.image.width>=1800&&work.image.width<=2560);assert.match(work.image.credit,/Public Domain/);
    assert.ok(getMetPaintingMotion(work.id,work.model.motionProfile));assert.equal(getMetPaintingMotion(work.id,undefined),null);
  }
  const catalog=JSON.parse(await readFile(new URL('acervo/catalogo.json',root),'utf8'));
  assert.equal(catalog.artworks.length,8);assert.ok(catalog.artworks.every(w=>!['gulf','cannon'].includes(w.id)));
});

test('Met fields protect the person, vessel and landscape landmarks across their full reference regions',()=>{
  for(const [id,regions] of Object.entries(protectedRegions))for(const bounds of Object.values(regions)){
    for(let i=0;i<=12;i++)for(let j=0;j<=12;j++){
      const x=bounds[0]+(bounds[2]-bounds[0])*i/12,y=bounds[1]+(bounds[3]-bounds[1])*j/12;
      assert.deepEqual(metField(id,x,y),[0,0,0,0]);
    }
  }
  assert.ok(metField('gulf',.15,.65)[1]>.9);assert.ok(metField('gulf',.83,.12)[3]>.9);
  assert.ok(metField('cannon',.4,.65)[1]>.9);assert.ok(metField('cannon',.36,.345)[2]>.9);
});

test('Met fields are finite, bounded and fixed at the painting border; old profiles remain separate',()=>{
  for(const id of ['gulf','cannon']){
    for(let i=0;i<=50;i++)for(let j=0;j<=50;j++)assert.ok(metField(id,i/50,j/50).every(n=>Number.isFinite(n)&&n>=0&&n<=1));
    for(const [x,y] of [[0,.5],[1,.5],[.5,0],[.5,1]])assert.deepEqual(metField(id,x,y),[0,0,0,0]);
  }
  for(const id of ['campo','onda','iris','danca'])assert.equal(getMetPaintingMotion(id,MET_PROFILE),null);
});

test('Met WebGL evidence verifies visible motion, fixed regions and exact image closure for current sources',async()=>{
  const evidence=JSON.parse(await readFile(new URL('../docs/acervo/validacao-novas-pinturas.json',import.meta.url),'utf8'));
  assert.equal(evidence.passed,true);assert.deepEqual(evidence.works.map(w=>w.id),['gulf','cannon']);
  for(const [file,hash] of Object.entries(evidence.sourceSha256)){
    const text=(await readFile(new URL(file,root),'utf8')).replace(/\r\n/g,'\n');assert.equal(createHash('sha256').update(text).digest('hex'),hash);
  }
  for(const work of evidence.works){
    assert.ok(work.motion.pixels>500&&work.secondMotion.pixels>500);assert.equal(work.closure.maxRGBDifference,0);
    for(const region of Object.values(work.fixedRegions))assert.equal(region.maxRGBDifference,0);
  }
});
