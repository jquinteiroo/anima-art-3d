import {createViewer,createModel} from './runtime.mjs?v=20261205-visit1';
import {WebGLRenderer,Scene,Color,HemisphereLight,DirectionalLight,PerspectiveCamera,SRGBColorSpace,ACESFilmicToneMapping} from 'three';
const $=id=>document.getElementById(id);
const work={id:'pisa',titles:{'pt-BR':'Torre de Pisa'},image:{aspect:1.5},model:{renderer:'gltf',localPath:new URL('../models/acervo/pisa.glb',location.href).href,clip:'Equilibrio_de_Pisa',motion:'none',initialYaw:0,camera:[.95,.47,1.65],previewShadows:true}};
let viewer;
try{
  viewer=await createViewer($('preview'),work);
  for(const id of ['play','original','time'])$(id).disabled=false;
  $('status').textContent='Pronto. A apresentação começa e termina na inclinação original.';
}catch(error){$('status').textContent='Não foi possível carregar a torre: '+String(error.message||error);console.error(error);}
$('play').onclick=()=>{if(viewer){viewer.art.setPlaying(!viewer.art.clock.playing);$('play').textContent=viewer.art.clock.playing?'Pausar':'Reproduzir';}};
$('original').onclick=()=>{viewer?.reset();$('play').textContent='Reproduzir';$('time').value='0';};
$('time').oninput=()=>{if(viewer){viewer.art.setPlaying(false);viewer.art.seek($('time').value);$('play').textContent='Reproduzir';}};
function tick(){if(viewer){$('time-value').textContent=viewer.art.clock.time.toFixed(1).replace('.',',')+' s';if(viewer.art.clock.playing)$('time').value=String(viewer.art.clock.time);}requestAnimationFrame(tick);}tick();
window.addEventListener('pagehide',()=>viewer?.dispose());

$('verify').onclick=async()=>{
  $('verify').disabled=true;let art,renderer;
  try{
    art=await createModel(work);renderer=new WebGLRenderer({antialias:true});renderer.setSize(400,400);renderer.outputColorSpace=SRGBColorSpace;renderer.toneMapping=ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
    const scene=new Scene();scene.background=new Color('#e8e5db');scene.add(new HemisphereLight(0xfff8e6,0x58655d,2.2));const sun=new DirectionalLight(0xfff5de,2.4);sun.position.set(-2,4,3);scene.add(sun);
    const camera=new PerspectiveCamera(38,1,.01,100);camera.position.set(.95,.47+art.height*.25,1.65);camera.lookAt(0,art.height*.5,0);
    const frame=()=>{renderer.render(scene,camera);const pixels=new Uint8Array(400*400*4),gl=renderer.getContext();gl.readPixels(0,0,400,400,gl.RGBA,gl.UNSIGNED_BYTE,pixels);return pixels;};
    const changed=(a,b)=>{let count=0,max=0;for(let i=0;i<a.length;i+=4){let delta=0;for(let k=0;k<3;k++){const d=Math.abs(a[i+k]-b[i+k]);delta+=d;max=Math.max(max,d);}if(delta>18)count++;}return {pixels:count,maxRGBDifference:max};};
    const background=frame();scene.add(art.group);art.reset(false);const initial=frame();art.seek(2.4);const tilted=frame();art.seek(4.4);const upright=frame();art.seek(8);const final=frame();
    const visible=changed(background,initial),motion=changed(initial,tilted),closure=changed(initial,final);
    const report={checkedOn:new Date().toISOString(),id:'pisa',visible,motion,upright:changed(initial,upright),closure,duration:art.clock.duration,passed:visible.pixels>1000&&motion.pixels>100&&closure.pixels===0};
    $('verification').textContent=JSON.stringify(report,null,2);
  }catch(error){$('verification').textContent=String(error.message||error);console.error(error);}
  finally{art?.dispose();renderer?.dispose();$('verify').disabled=false;}
};
