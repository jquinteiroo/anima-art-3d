import {createViewer,createModel} from './runtime.mjs?v=20261201-monuments3';
import {Box3,Vector3,WebGLRenderer,Scene,Color,HemisphereLight,DirectionalLight,PerspectiveCamera,SRGBColorSpace,ACESFilmicToneMapping} from 'three';
const $=id=>document.getElementById(id);let viewer,generation=0,catalog;
async function open(){
  const current=++generation;viewer?.dispose();viewer=null;$('status').textContent='Preparando…';
  const original=catalog.artworks.find(work=>work.id===$('work').value),work={...original,model:{...original.model,localPath:new URL(original.model.localPath,new URL('../',location.href)).href}};
  try{
    const next=await createViewer($('preview'),work);if(current!==generation){next.dispose();return;}viewer=next;
    $('time').max=String(viewer.art.clock.duration);$('time').value='0';$('play').textContent='Reproduzir';$('note').textContent=work.model.note['pt-BR'];
    const dimensions=new Box3().setFromObject(viewer.art.group).getSize(new Vector3());
    $('details').textContent=JSON.stringify({id:work.id,duration:viewer.art.clock.duration,dimensions:dimensions.toArray(),presentation:viewer.art.presentationInfo||null},null,2);$('status').textContent='Pronto. Arraste para observar ou reproduza a animação.';
  }catch(error){$('status').textContent=String(error.message||error);console.error(error);}
}
function seek(time){if(!viewer)return;viewer.art.setPlaying(false);if(viewer.art.seek)viewer.art.seek(time);else{viewer.art.clock.time=Math.min(viewer.art.clock.duration,Number(time));viewer.art.update(0);}$('time').value=String(viewer.art.clock.time);$('play').textContent='Reproduzir';}
$('work').onchange=open;$('play').onclick=()=>{if(viewer){viewer.art.setPlaying(!viewer.art.clock.playing);$('play').textContent=viewer.art.clock.playing?'Pausar':'Reproduzir';}};
$('original').onclick=()=>{viewer?.reset();$('time').value='0';$('play').textContent='Reproduzir';};$('time').oninput=()=>seek($('time').value);
for(const time of [4,8,12])$('sample'+time).onclick=()=>seek(time);
function tick(){if(viewer){$('time-value').textContent=viewer.art.clock.time.toFixed(1).replace('.',',')+' s';if(viewer.art.clock.playing)$('time').value=String(viewer.art.clock.time);}requestAnimationFrame(tick);}tick();
catalog=await (await fetch('./catalogo.json',{cache:'no-store'})).json();await open();
window.addEventListener('pagehide',()=>viewer?.dispose());

$('verify').onclick=async()=>{
  $('verify').disabled=true;const report={checkedOn:new Date().toISOString(),mode:'actual-WebGL-frames',works:[]};
  const renderer=new WebGLRenderer({antialias:true});renderer.setSize(400,400);renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const frame=()=>{renderer.render(scene,camera);const pixels=new Uint8Array(400*400*4);renderer.getContext().readPixels(0,0,400,400,renderer.getContext().RGBA,renderer.getContext().UNSIGNED_BYTE,pixels);return pixels;};
  const difference=(a,b)=>{let changed=0,max=0;for(let i=0;i<a.length;i+=4){let delta=0;for(let k=0;k<3;k++){const d=Math.abs(a[i+k]-b[i+k]);max=Math.max(max,d);delta+=d;}if(delta>18)changed++;}return {changedPixels:changed,maxRGBDifference:max};};
  let scene,camera,art;
  try{
    for(const id of ['babel','pensador','liberdade']){
      $('verify-status').textContent='Verificando '+id+'…';
      const original=catalog.artworks.find(work=>work.id===id),work={...original,model:{...original.model,localPath:new URL(original.model.localPath,new URL('../',location.href)).href}};
      art=await createModel(work);scene=new Scene();scene.background=new Color('#e8e5db');scene.add(new HemisphereLight(0xfff8e6,0x58655d,2.2));const sun=new DirectionalLight(0xfff5de,2.4);sun.position.set(-2,4,3);scene.add(sun);
      camera=new PerspectiveCamera(38,1,.01,100);const pos=work.model.camera;camera.position.set(pos[0],pos[1]+art.height*.25,pos[2]);camera.lookAt(0,art.height*.5,0);
      const background=frame();scene.add(art.group);art.reset(false);const initial=frame();art.seek(id==='liberdade'?8:4);const animated=frame();art.seek(art.clock.duration);const final=frame();
      const closure=difference(initial,final),motion=difference(initial,animated),visible=difference(background,initial);
      report.works.push({id,visiblePixels:visible.changedPixels,motionPixels:motion.changedPixels,originalPoseClosure:closure,presentation:art.presentationInfo||null,passed:visible.changedPixels>100&&motion.changedPixels>30&&closure.changedPixels===0});
      art.dispose();art=null;await new Promise(resolve=>requestAnimationFrame(resolve));
    }
    $('verify-status').textContent=report.works.every(work=>work.passed)?'Concluído: três modelos visíveis, animados e de volta à pose original.':'A revisão encontrou uma diferença; consulte o relatório.';
  }catch(error){report.error=String(error.message||error);$('verify-status').textContent='Falha: '+report.error;console.error(error);}
  finally{art?.dispose();renderer.dispose();$('verify-result').textContent=JSON.stringify(report,null,2);$('verify').disabled=false;const link=$('report');link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));link.download='validacao-monumentos.json';link.hidden=false;}
};
