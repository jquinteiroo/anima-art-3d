import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {getPaintingMotion,expressiveField,EXPRESSIVE_PROFILE} from '../frontend/poc-mindar/acervo/painting-motion.mjs';
import {field} from '../frontend/poc-mindar/estudos/fields.mjs';
const root=new URL('../frontend/poc-mindar/',import.meta.url);
const moving=(id,x,y)=>expressiveField(id,x,y).slice(1);

test('stronger motion is opt-in and Iris always keeps the approved animation',()=>{
  for(const id of ['campo','onda','danca']){
    assert.equal(getPaintingMotion(id,undefined),null);
    assert.equal(getPaintingMotion(id,EXPRESSIVE_PROFILE).id,EXPRESSIVE_PROFILE);
  }
  assert.equal(getPaintingMotion('iris',EXPRESSIVE_PROFILE),null);
  for(const [x,y] of [[.2,.3],[.5,.5],[.45,.8]])assert.deepEqual(expressiveField('iris',x,y,[.1,.2,.8]),field('iris',x,y,[.1,.2,.8]));
});
test('dance motion targets cloth and preserves faces and planted feet',()=>{
  for(const [x,y] of [[.35,.37],[.39,.34],[.30,.94],[.41,.95],[.88,.42]])assert.deepEqual(moving('danca',x,y),[0,0,0]);
  assert.ok(moving('danca',.39,.72)[0]>.5);
  assert.ok(moving('danca',.65,.49)[1]>.5);
});
test('wind and waves preserve their landmarks while moving the foreground',()=>{
  assert.deepEqual(moving('campo',.4,.61),[0,0,0]);
  assert.ok(moving('campo',.55,.89)[1]>.8);
  assert.ok(moving('campo',.86,.3)[2]>.5);
  assert.ok(moving('onda',.585,.665).every(value=>value<1e-5));
  assert.ok(moving('onda',.55,.9)[2]>.5);
});
test('expressive fields remain finite, bounded and fixed at the painting edges',()=>{
  for(const id of ['campo','onda','danca']){
    for(let x=0;x<=30;x++)for(let y=0;y<=30;y++)for(const value of expressiveField(id,x/30,y/30))assert.ok(Number.isFinite(value)&&value>=0&&value<=1);
    for(const [x,y] of [[0,.5],[1,.5],[.5,0],[.5,1]])assert.deepEqual(expressiveField(id,x,y),[0,0,0,0]);
  }
});
test('saved WebGL evidence covers the current shaders, visible movement and original-pose closure',async()=>{
  const evidence=JSON.parse(await readFile(new URL('../docs/acervo/validacao-pinturas-2026-12-01.json',import.meta.url),'utf8'));
  for(const [name,expected] of Object.entries(evidence.sourceSha256)){
    const source=(await readFile(new URL(name,root),'utf8')).replace(/\r\n/g,'\n');
    assert.equal(createHash('sha256').update(source).digest('hex'),expected,'Rerun the browser comparison after changing '+name);
  }
  const catalog=JSON.parse(await readFile(new URL('acervo/catalogo.json',root),'utf8'));
  const profiles=Object.fromEntries(catalog.artworks.filter(w=>w.model.renderer==='painting').map(w=>[w.id,w.model.motionProfile||'legacy']));
  assert.deepEqual(profiles,evidence.selectedProfiles);
  for(const work of evidence.works)assert.equal(work.originalPoseClosure.maxRGBDifference,0);
  const works=Object.fromEntries(evidence.works.map(w=>[w.id,w]));
  assert.equal(works.iris.sameFrameDifferenceFromLegacy,0);
  for(const [id,ratio] of Object.entries({campo:1.4,onda:1.15,danca:2.5})){
    assert.equal(works[id].programs.before.program,id+':legacy');
    assert.equal(works[id].programs.after.program,id+':'+EXPRESSIVE_PROFILE);
    assert.ok(works[id].current.meanRGBDifference>works[id].legacy.meanRGBDifference*ratio);
  }
  assert.equal(works.danca.fixedRegions.rosto.maxRGBDifference,0);
  assert.equal(works.danca.fixedRegions.pes.maxRGBDifference,0);
  assert.equal(works.campo.fixedRegions.montanhas.maxRGBDifference,0);
  assert.ok(works.onda.fixedRegions.fuji.maxRGBDifference<=3);
});
