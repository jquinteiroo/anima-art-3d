import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile,stat} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import path from 'node:path';
import {createHash} from 'node:crypto';
import {readdir} from 'node:fs/promises';
import {PresentationClock,TrackedArtwork} from '../frontend/poc-mindar/acervo/presentation.mjs';
const root=path.resolve(path.dirname(fileURLToPath(import.meta.url)),'../frontend/poc-mindar');

test('recognition always starts from the original pose, including reacquisition',()=>{
  const clock=new PresentationClock();
  const art={reset:playing=>clock.reset(playing),update:delta=>clock.update(delta),dispose(){}};
  const tracked=new TrackedArtwork(art);
  tracked.update(8);assert.equal(clock.time,0);
  tracked.found();tracked.update(3);assert.ok(clock.sample().yaw>0);
  tracked.lost();assert.equal(clock.time,0);assert.equal(clock.playing,false);
  tracked.update(4);assert.equal(clock.time,0);
  tracked.found();assert.equal(clock.time,0);assert.equal(clock.sample().yaw,0);assert.equal(clock.playing,true);
});
test('pause keeps the current pose and resume continues',()=>{
  const clock=new PresentationClock();const tracked=new TrackedArtwork({reset:p=>clock.reset(p),update:d=>clock.update(d),dispose(){}});
  tracked.found();tracked.update(3);const time=clock.time;tracked.update(5,true);assert.equal(clock.time,time);tracked.update(1,false);assert.equal(clock.time,time+1);
});
test('the presentation loop returns to the original orientation',()=>{
  const clock=new PresentationClock({duration:12});clock.reset(true);clock.update(12);assert.equal(clock.time,0);assert.equal(clock.sample().yaw,0);
  const diorama=new PresentationClock({duration:12,motion:'sway'});diorama.reset(true);diorama.update(11.8);assert.ok(Math.abs(diorama.sample().yaw)<1e-12);
});
test('disposed tracking cannot restart or update a released model',()=>{
  let disposed=0,updates=0,resets=0;const tracked=new TrackedArtwork({reset(){resets++;},update(){updates++;},dispose(){disposed++;}});
  tracked.found();tracked.dispose();tracked.dispose();tracked.found();tracked.lost();tracked.update(3);
  assert.equal(disposed,1);assert.equal(resets,1);assert.equal(updates,0);
});
test('catalog reference order, sources and local assets agree',async()=>{
  const catalog=JSON.parse(await readFile(path.join(root,'acervo/catalogo.json'),'utf8'));
  assert.deepEqual(catalog.artworks.map(w=>w.id),['babel','quarto','pensador','noite']);
  assert.ok(catalog.artworks.every(w=>w.model.localStatus==='ready'));
  for(const [index,work] of catalog.artworks.entries()){
    assert.equal(work.targetIndex,index);assert.ok(work.sources.length>=2);assert.ok(work.context['pt-BR'].length>400);assert.ok(work.context['en-US'].length>400);
    assert.ok((await stat(path.resolve(root,work.image.path))).size>10000);
    if(work.model.localStatus==='ready'){
      const file=await readFile(path.resolve(root,work.model.localPath));assert.equal(file.toString('ascii',0,4),'glTF');assert.equal(file.readUInt32LE(4),2);assert.equal(file.readUInt32LE(8),file.length);
      assert.equal(work.model.bytes,file.length);
    }
  }
  assert.equal(catalog.artworks[1].shortDate,'1889');
  assert.match(catalog.artworks[2].image.credit,/Frank Kovalchek/);
});


test('compiled tracking targets match the four exact reference images',async()=>{
  const manifest=JSON.parse(await readFile(path.join(root,'acervo/assets/alvos-manifesto.json'),'utf8'));
  const digest=async p=>createHash('sha256').update(await readFile(p)).digest('hex');
  assert.equal(manifest.format,2);assert.deepEqual(manifest.targets.map(t=>t.id),['babel','quarto','pensador','noite']);
  assert.equal(await digest(path.join(root,'acervo/assets/acervo.mind')),manifest.sha256);
  for(const target of manifest.targets)assert.equal(await digest(path.resolve(root,target.image)),target.sha256);
});

test('all vendored JavaScript imports resolve locally',async()=>{
  const vendor=path.join(root,'acervo/vendor');
  async function walk(folder){
    for(const entry of await readdir(folder,{withFileTypes:true})){
      const file=path.join(folder,entry.name);
      if(entry.isDirectory()){await walk(file);continue;}
      if(!/\.(js|mjs)$/.test(entry.name))continue;
      const source=await readFile(file,'utf8');
      for(const match of source.matchAll(/(?:from\s*|import\s*)["']([^"']+)["']/g)){
        const spec=match[1];let resolved;
        if(spec.startsWith('.'))resolved=path.resolve(path.dirname(file),spec);
        else if(spec==='three')resolved=path.join(vendor,'three.module.js');
        else if(spec.startsWith('three/addons/'))resolved=path.join(vendor,spec.slice('three/addons/'.length));
        else continue;
        assert.ok((await stat(resolved)).isFile(),file+' imports '+spec);
      }
    }
  }
  await walk(vendor);
});
