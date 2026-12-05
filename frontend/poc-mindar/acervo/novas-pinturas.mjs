import {createViewer,createModel} from './runtime.mjs?v=20261205-cannon1';
import {protectedRegions} from './met-painting-motion.mjs?v=20261205-cannon1';
import {WebGLRenderer,Scene,Color,PerspectiveCamera,Vector3,SRGBColorSpace,ACESFilmicToneMapping} from 'three';
const $=id=>document.getElementById(id),manifest=await (await fetch('./novas-pinturas.json?v=20261205-cannon1')).json(),works=manifest.artworks;
let viewer,generation=0,busy=false;
async function open(){
  const token=++generation,work=works.find(w=>w.id===$('work').value);viewer?.dispose();viewer=null;
  for(const id of ['play','original','time','sample4','sample8'])$(id).disabled=true;
  $('preview').replaceChildren();$('status').textContent='Preparando '+work.titles['pt-BR']+'…';$('play').textContent='Reproduzir';$('time').value='0';
  $('title').textContent=work.titles['pt-BR'];$('artist').textContent=work.artist+' · '+(work.id==='gulf'?'1899; retrabalhada até 1906':work.date);
  $('description').textContent=work.note;$('history').textContent=work.context;$('source').href=work.sources[0];
  $('original-image').src='../'+work.image.path;$('original-image').alt=work.titles['en-US']+' — '+work.artist;
  try{
    const next=await createViewer($('preview'),work);if(token!==generation){next.dispose();return;}viewer=next;
    for(const id of ['play','original','time','sample4','sample8'])$(id).disabled=false;
    $('status').textContent='Pronto. Reproduza ou escolha um instante para comparar.';
  }catch(error){$('status').textContent='Falha ao carregar: '+error.message;console.error(error);}
}
function seek(time){if(!viewer||busy)return;viewer.art.setPlaying(false);viewer.art.seek(time);$('time').value=String(time);$('play').textContent='Reproduzir';}
$('work').onchange=open;
$('play').onclick=()=>{if(viewer&&!busy){viewer.art.setPlaying(!viewer.art.clock.playing);$('play').textContent=viewer.art.clock.playing?'Pausar':'Reproduzir';}};
$('original').onclick=()=>{if(!busy){viewer?.reset();$('time').value='0';$('play').textContent='Reproduzir';}};
$('time').oninput=()=>seek(Number($('time').value));$('sample4').onclick=()=>seek(4);$('sample8').onclick=()=>seek(8);
function tick(){if(viewer){$('time-value').textContent=viewer.art.clock.time.toFixed(1).replace('.',',')+' s';if(viewer.art.clock.playing)$('time').value=String(viewer.art.clock.time);}requestAnimationFrame(tick);}tick();

const W=640,H=460;
function difference(a,b,bounds=[0,0,W,H]){let pixels=0,maxRGBDifference=0;for(let y=bounds[1];y<bounds[3];y++)for(let x=bounds[0];x<bounds[2];x++){const i=(y*W+x)*4;let largest=0;for(let k=0;k<3;k++)largest=Math.max(largest,Math.abs(a[i+k]-b[i+k]));maxRGBDifference=Math.max(maxRGBDifference,largest);if(largest>=12)pixels++;}return {pixels,maxRGBDifference};}
$('verify').onclick=async()=>{
  if(busy)return;busy=true;$('verify').disabled=true;$('work').disabled=true;viewer?.art.setPlaying(false);$('play').textContent='Reproduzir';
  const renderer=new WebGLRenderer({antialias:true});renderer.setSize(W,H);renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new Scene();scene.background=new Color('#e8e5db');const camera=new PerspectiveCamera(38,W/H,.01,100),report={checkedOn:new Date().toISOString(),renderSize:[W,H],cameraTest:false,works:[]};
  try{
    for(const work of works){
      const art=await createModel(work);
      try{
        camera.position.set(0,art.height*.5,1.65);camera.lookAt(0,art.height*.5,0);camera.updateProjectionMatrix();scene.add(art.group);
        const frame=time=>{art.seek(time);renderer.render(scene,camera);const data=new Uint8Array(W*H*4),gl=renderer.getContext();gl.readPixels(0,0,W,H,gl.RGBA,gl.UNSIGNED_BYTE,data);return data;};
        const frames=[0,4,6,8,12,16].map(frame),motion=difference(frames[1],frames[2]),secondMotion=difference(frames[3],frames[4]),closure=difference(frames[0],frames[5]);
        // readPixels starts at the bottom. Use projected image coordinates.
        const region=([x1,y1,x2,y2])=>{const point=(x,y)=>new Vector3(x-.5,(1-y)*art.height,0).project(camera);const a=point(x1,y1),b=point(x2,y2);return [Math.ceil((a.x+1)*W/2),Math.ceil((b.y+1)*H/2),Math.floor((b.x+1)*W/2),Math.floor((a.y+1)*H/2)];};
        const fixed={};for(const [name,bounds] of Object.entries(protectedRegions[work.id]))fixed[name]=difference(frames[1],frames[2],region(bounds));
        report.works.push({id:work.id,motion,secondMotion,closure,fixedRegions:fixed,passed:motion.pixels>500&&secondMotion.pixels>500&&closure.maxRGBDifference===0&&Object.values(fixed).every(v=>v.maxRGBDifference===0)});
      }finally{art.dispose();}
    }
    report.passed=report.works.every(w=>w.passed);$('verification').textContent=JSON.stringify(report,null,2);
  }catch(error){$('verification').textContent='Falha: '+error.message;console.error(error);}
  finally{renderer.dispose();busy=false;$('verify').disabled=false;$('work').disabled=false;}
};
window.addEventListener('pagehide',()=>viewer?.dispose());await open();
