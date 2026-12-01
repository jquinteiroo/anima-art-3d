import * as THREE from 'three';
import {createModel} from './runtime.mjs?v=20261201-motion2';
const $=id=>document.getElementById(id),W=400,H=360;
const catalog=await (await fetch('./catalogo.json',{cache:'no-store'})).json(),works=catalog.artworks.filter(w=>w.model.renderer==='painting');
$('work').replaceChildren(...works.map(work=>new Option(work.titles['pt-BR'],work.id)));
const renderer=new THREE.WebGLRenderer({antialias:true,preserveDrawingBuffer:true});renderer.setPixelRatio(1);renderer.setSize(W,H);
renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
const scene=new THREE.Scene();scene.background=new THREE.Color('#e8e5db');
const camera=new THREE.PerspectiveCamera(38,W/H,.01,100);
let pair=null,time=0,playing=false,busy=false,previous=performance.now(),generation=0;
const contexts=[$('before').getContext('2d'),$('after').getContext('2d')];
async function loadPair(work){
  const beforeWork=structuredClone(work);delete beforeWork.model.motionProfile;
  const before=await createModel(beforeWork);
  try{return {work,before,after:await createModel(work)};}catch(error){before.dispose();throw error;}
}
function describe(art){let info={};art.group.traverse(node=>{if(node.isMesh){const field=node.geometry.getAttribute('aField');info={program:node.material.customProgramCacheKey(),fieldSum:field?Array.from(field.array).reduce((sum,n,i)=>sum+n*((i%17)+1),0):null};}});return info;}
function disposePair(value){value?.before.dispose();value?.after.dispose();}
function positionCamera(value){camera.position.set(0,value.after.height*.5,1.8);camera.lookAt(0,value.after.height*.5,0);camera.updateProjectionMatrix();}
function renderArt(art,stamp){
  art.clock.playing=false;art.clock.time=stamp;art.update(0);scene.add(art.group);renderer.render(scene,camera);scene.remove(art.group);
}
function draw(){if(!pair||busy)return;positionCamera(pair);[pair.before,pair.after].forEach((art,index)=>{renderArt(art,time);contexts[index].drawImage(renderer.domElement,0,0);});$('time').value=String(time);$('time-value').textContent=time.toLocaleString('pt-BR',{minimumFractionDigits:1,maximumFractionDigits:1})+' s';}
async function select(){const token=++generation;playing=false;$('play').textContent='Reproduzir';$('status').textContent='Carregando a pintura…';const created=await loadPair(works.find(w=>w.id===$('work').value));if(token!==generation){disposePair(created);return;}disposePair(pair);pair=created;$('after-label').textContent=created.work.model.motionProfile?'Atual — movimento reforçado':'Atual — animação aprovada preservada';time=0;draw();$('status').textContent='Pronto. Reproduza ou escolha um instante para comparar.';}
$('work').onchange=()=>void select().catch(showError);
$('play').onclick=()=>{if(busy||!pair)return;playing=!playing;previous=performance.now();$('play').textContent=playing?'Pausar':'Reproduzir';};
function jump(value){playing=false;$('play').textContent='Reproduzir';time=value;draw();}
$('original').onclick=()=>jump(0);$('time').oninput=()=>jump(Number($('time').value));for(const seconds of [4,8,12])$('sample'+seconds).onclick=()=>jump(seconds);
function tick(now){const delta=Math.min(.08,(now-previous)/1000);previous=now;if(playing&&!busy){time=(time+delta)%16;draw();}requestAnimationFrame(tick);}requestAnimationFrame(tick);
function snapshot(art,stamp){renderArt(art,stamp);const canvas=document.createElement('canvas');canvas.width=W;canvas.height=H;const ctx=canvas.getContext('2d',{willReadFrequently:true});ctx.drawImage(renderer.domElement,0,0);return {canvas,pixels:ctx.getImageData(0,0,W,H).data};}
function rect(height,[x1,y1,x2,y2]=[0,0,1,1]){const point=(x,y)=>{const p=new THREE.Vector3(x-.5,(1-y)*height,0).project(camera);return [(p.x+1)*W/2,(1-p.y)*H/2];};const a=point(x1,y1),b=point(x2,y2);return [Math.max(0,Math.ceil(a[0])),Math.max(0,Math.ceil(a[1])),Math.min(W,Math.floor(b[0])),Math.min(H,Math.floor(b[1]))];}
function difference(a,b,bounds=[0,0,W,H]){let n=0,changed=0,total=0,max=0;for(let y=bounds[1];y<bounds[3];y++)for(let x=bounds[0];x<bounds[2];x++){const p=(y*W+x)*4,dr=Math.abs(a[p]-b[p]),dg=Math.abs(a[p+1]-b[p+1]),db=Math.abs(a[p+2]-b[p+2]),largest=Math.max(dr,dg,db);n++;total+=(dr+dg+db)/3;max=Math.max(max,largest);if(largest>=12)changed++;}return {changedPercent:n?changed/n*100:0,meanRGBDifference:n?total/n:0,maxRGBDifference:max};}
const mean=values=>values.reduce((a,b)=>a+b,0)/values.length;
function download(id,data,type,name){const link=$(id);if(link.dataset.url)URL.revokeObjectURL(link.dataset.url);const url=URL.createObjectURL(new Blob([data],{type}));link.dataset.url=url;link.href=url;link.download=name;link.hidden=false;}
function showError(error){console.error(error);$('status').textContent='Falha: '+error.message;}
const fixedRegions={onda:{fuji:[.56,.63,.615,.695]},campo:{montanhas:[.30,.59,.57,.64]},danca:{rosto:[.30,.31,.425,.44],pes:[.255,.91,.44,.98]}};
$('verify').onclick=async()=>{
  if(busy)return;busy=true;playing=false;$('play').textContent='Reproduzir';$('verify').disabled=true;$('work').disabled=true;
  const report={createdAt:new Date().toISOString(),renderer:'Actual WebGL frames using the gallery createModel factory',renderSize:[W,H],pixelChangeThreshold:12,steadyTimes:[4,6,8,10,12],cameraTest:false,works:[]};
  const sheet=document.createElement('canvas');sheet.width=W*4;sheet.height=(H+32)*works.length;const sheetContext=sheet.getContext('2d');sheetContext.fillStyle='#f6f3e9';sheetContext.fillRect(0,0,sheet.width,sheet.height);
  try{
    for(const [row,work] of works.entries()){
      $('status').textContent='Verificando '+work.titles['pt-BR']+'…';await new Promise(requestAnimationFrame);
      const current=await loadPair(work);positionCamera(current);
      try{
        const times=[4,6,8,10,12],before=times.map(t=>snapshot(current.before,t)),after=times.map(t=>snapshot(current.after,t)),bounds=rect(current.after.height);
        const legacyMotion=before.slice(1).map((frame,i)=>difference(before[i].pixels,frame.pixels,bounds));
        const currentMotion=after.slice(1).map((frame,i)=>difference(after[i].pixels,frame.pixels,bounds));
        const start=snapshot(current.after,0),end=snapshot(current.after,16);
        const fixed={};for(const [name,region] of Object.entries(fixedRegions[work.id]||{})){const area=rect(current.after.height,region);fixed[name]={sourceRegion:region,...difference(after[0].pixels,after[1].pixels,area)};}
        report.works.push({id:work.id,title:work.titles['pt-BR'],profile:work.model.motionProfile||'legacy',programs:{before:describe(current.before),after:describe(current.after)},legacy:{changedPercent:mean(legacyMotion.map(x=>x.changedPercent)),meanRGBDifference:mean(legacyMotion.map(x=>x.meanRGBDifference))},current:{changedPercent:mean(currentMotion.map(x=>x.changedPercent)),meanRGBDifference:mean(currentMotion.map(x=>x.meanRGBDifference))},originalPoseClosure:difference(start.pixels,end.pixels),sameFrameDifferenceFromLegacy:Math.max(...after.map((frame,i)=>difference(frame.pixels,before[i].pixels).maxRGBDifference)),fixedRegions:fixed});
        [before[1],after[0],after[1],after[3]].forEach((frame,column)=>{sheetContext.drawImage(frame.canvas,column*W,row*(H+32)+32);sheetContext.fillStyle='#173b33';sheetContext.font='14px system-ui';sheetContext.fillText(work.titles['pt-BR']+' · '+['anterior 6 s','atual 4 s','atual 6 s','atual 10 s'][column],column*W+10,row*(H+32)+22);});
      }finally{disposePair(current);}
    }
    $('results').innerHTML='<table><tr><th>Obra</th><th>Pixels em movimento — anterior</th><th>Atual</th><th>Retorno à imagem original</th></tr>'+report.works.map(w=>`<tr><td>${w.title}</td><td>${w.legacy.changedPercent.toFixed(2)}%</td><td>${w.current.changedPercent.toFixed(2)}%</td><td>${w.originalPoseClosure.maxRGBDifference===0?'Idêntico':'Diferença: '+w.originalPoseClosure.maxRGBDifference}</td></tr>`).join('')+'</table>';
    download('report-download',JSON.stringify(report,null,2),'application/json','revisao-pinturas.json');const blob=await new Promise(resolve=>sheet.toBlob(resolve,'image/png'));download('sheet-download',blob,'image/png','revisao-pinturas.png');
    $('status').textContent='Concluído: quatro pinturas comparadas. Inspecione os quadros e o relatório.';
  }catch(error){showError(error);}finally{busy=false;$('verify').disabled=false;$('work').disabled=false;draw();}
};
window.addEventListener('pagehide',()=>{disposePair(pair);renderer.dispose();});
await select().catch(showError);
