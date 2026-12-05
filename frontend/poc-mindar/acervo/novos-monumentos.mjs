import {createViewer,createModel} from './runtime.mjs?v=20261205-visit1';
import {WebGLRenderer,Scene,Color,HemisphereLight,DirectionalLight,PerspectiveCamera,SRGBColorSpace,ACESFilmicToneMapping} from 'three';
const $=id=>document.getElementById(id);
const works={
  pisa:{id:'pisa',titles:{'pt-BR':'Torre de Pisa'},image:{aspect:1.5},model:{renderer:'gltf',localPath:new URL('../models/acervo/pisa.glb?v=20261205-pisa2',location.href).href,clip:'Balanco_Elastico_Pisa',motion:'none',initialYaw:0,camera:[.95,.47,1.85],previewShadows:true}},
  motherland:{id:'motherland',titles:{'pt-BR':'Motherland Calls'},image:{aspect:1.5},model:{renderer:'gltf',localPath:new URL('../models/acervo/motherland.glb?v=20261205-gesture1',location.href).href,clip:'Gesto_de_Convocacao',motion:'none',initialYaw:0,camera:[.65,.35,1.75]}}
};
let viewer,work,generation=0;
async function open(){
  const current=++generation;work=works[$('work').value];viewer?.dispose();viewer=null;
  for(const id of ['play','original','time'])$(id).disabled=true;
  $('preview').replaceChildren();$('status').textContent='Preparando '+work.titles['pt-BR']+'…';$('play').textContent='Reproduzir';$('time').value='0';$('verification').textContent='';
  $('studio-title').textContent=work.id==='pisa'?'Pisa com balanço elástico.':'Motherland Calls em movimento.';
  $('studio-description').textContent=work.id==='pisa'?'Arraste para observar. A base fica firme enquanto a estrutura balança e o topo acompanha com atraso. O ciclo retorna à inclinação original.':'Arraste para observar. Ela ergue o braço aberto, movimenta a espada e vira a cabeça em um gesto de convocação. O vestido acompanha com atraso, os pés ficam apoiados e o ciclo retorna à pose original.';
  $('model-download').href=work.model.localPath;$('model-download').download=work.id+'.glb';
  try{
    const next=await createViewer($('preview'),work);if(current!==generation){next.dispose();return;}viewer=next;
    for(const id of ['play','original','time'])$(id).disabled=false;$('time').max=String(viewer.art.clock.duration);
    $('status').textContent='Pronto. A apresentação começa e termina na pose original.';
  }catch(error){if(current===generation)$('status').textContent='Não foi possível carregar o modelo: '+String(error.message||error);console.error(error);}
}
$('work').onchange=open;await open();
$('play').onclick=()=>{if(viewer){viewer.art.setPlaying(!viewer.art.clock.playing);$('play').textContent=viewer.art.clock.playing?'Pausar':'Reproduzir';}};
$('original').onclick=()=>{viewer?.reset();$('play').textContent='Reproduzir';$('time').value='0';};
$('time').oninput=()=>{if(viewer){viewer.art.setPlaying(false);viewer.art.seek($('time').value);$('play').textContent='Reproduzir';}};
function tick(){if(viewer){$('time-value').textContent=viewer.art.clock.time.toFixed(1).replace('.',',')+' s';if(viewer.art.clock.playing)$('time').value=String(viewer.art.clock.time);}requestAnimationFrame(tick);}tick();
window.addEventListener('pagehide',()=>viewer?.dispose());

$('verify').onclick=async()=>{
  $('verify').disabled=true;$('work').disabled=true;let art,renderer;
  try{
    art=await createModel(work);renderer=new WebGLRenderer({antialias:true});renderer.setSize(400,400);renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    const scene=new Scene();scene.background=new Color('#e8e5db');scene.add(new HemisphereLight(0xfff8e6,0x58655d,2.2));const sun=new DirectionalLight(0xfff5de,2.4);sun.position.set(-2,4,3);scene.add(sun);
    const camera=new PerspectiveCamera(38,1,.01,100),position=work.model.camera;camera.position.set(position[0],position[1]+art.height*.25,position[2]);camera.lookAt(0,art.height*.5,0);
    const frame=()=>{renderer.render(scene,camera);const pixels=new Uint8Array(400*400*4),gl=renderer.getContext();gl.readPixels(0,0,400,400,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return pixels;};
    const changed=(a,b)=>{let count=0,max=0;for(let i=0;i<a.length;i+=4){let delta=0;for(let k=0;k<3;k++){const d=Math.abs(a[i+k]-b[i+k]);delta+=d;max=Math.max(max,d);}if(delta>18)count++;}return {pixels:count,maxRGBDifference:max};};
    const background=frame();scene.add(art.group);art.reset(false);const initial=frame();art.seek(work.id==='pisa'?1.2:3);const tilted=frame();art.seek(work.id==='pisa'?2.8:6.5);const upright=frame();art.seek(art.clock.duration);const final=frame();
    const visible=changed(background,initial),motion=changed(initial,tilted),closure=changed(initial,final);
    const report={checkedOn:new Date().toISOString(),id:work.id,visible,motion,secondPose:changed(initial,upright),closure,duration:art.clock.duration,passed:visible.pixels>1000&&motion.pixels>100&&closure.pixels===0};
    $('verification').textContent=JSON.stringify(report,null,2);
  }catch(error){$('verification').textContent=String(error.message||error);console.error(error);}
  finally{art?.dispose();renderer?.dispose();$('verify').disabled=false;$('work').disabled=false;}
};
