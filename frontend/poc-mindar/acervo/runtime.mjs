import * as THREE from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {OrbitControls} from 'three/addons/controls/OrbitControls.js';
import {MeshoptDecoder} from './vendor/meshopt_decoder.mjs';
import {PresentationClock,TrackedArtwork,paintingEnvelope,nativePoseEnvelope} from './presentation.mjs';
import {createArtwork} from '../estudos/art-scene.mjs?v=20261201-motion2';
import {createAnchoredPresentation} from './anchor-placement.mjs';
import {getPaintingMotion} from './painting-motion.mjs?v=20261201-motion2';

export function disposeObject(object) {
  const geometry=new Set(),materials=new Set(),textures=new Set();
  object.traverse(node=>{
    if(node.geometry)geometry.add(node.geometry);
    for(const material of Array.isArray(node.material)?node.material:[node.material]) {
      if(!material)continue;materials.add(material);
      for(const value of Object.values(material))if(value?.isTexture)textures.add(value);
    }
  });
  geometry.forEach(g=>g.dispose());textures.forEach(t=>{t.source?.data?.close?.();t.dispose();});materials.forEach(m=>m.dispose());
}

async function createPainting(work) {
  const painting=await createArtwork({id:work.model.fieldId,file:work.model.fieldId+'.jpg'},{segments:120,motionDefinition:getPaintingMotion(work.model.fieldId,work.model.motionProfile)});
  const group=new THREE.Group();painting.group.position.y=painting.height*.5;group.add(painting.group);
  const clock=new PresentationClock({duration:16,motion:'none'});
  let disposed=false;
  function apply(){const amount=paintingEnvelope(clock.time,clock.duration);painting.update(clock.time,{motion:.8*amount,depth:amount,original:amount===0});}
  const art={group,height:painting.height,depth:.1,clock,
    reset(playing=false){clock.reset(playing);apply();},
    setPlaying(value){clock.playing=value;},
    update(delta){if(disposed)return;clock.update(delta);apply();},
    dispose(){if(disposed)return;disposed=true;painting.dispose();group.removeFromParent();}
  };
  art.reset(false);return art;
}

export async function createModel(work) {
  if(work.model.renderer==='painting')return createPainting(work);
  const loader=new GLTFLoader().setMeshoptDecoder(MeshoptDecoder);
  const gltf=await loader.loadAsync(work.model.localPath);
  const source=gltf.scene;source.traverse(node=>{if(node.isSkinnedMesh)node.frustumCulled=false;});source.updateMatrixWorld(true);
  const box=new THREE.Box3().setFromObject(source),dim=box.getSize(new THREE.Vector3());
  const extent=Math.max(dim.x,dim.y,dim.z);
  if(!Number.isFinite(extent)||extent<=0){disposeObject(source);throw new Error('Dimensões inválidas no modelo.');}
  const scale=1/extent,center=box.getCenter(new THREE.Vector3());
  const normalized=new THREE.Group();normalized.add(source);normalized.scale.setScalar(scale);
  normalized.position.set(-center.x*scale,-box.min.y*scale,-center.z*scale);
  const group=new THREE.Group();group.add(normalized);
  group.rotation.y=work.model.initialYaw||0;
  const initialYaw=group.rotation.y;
  const clips=work.model.clip?gltf.animations.filter(clip=>clip.name===work.model.clip):gltf.animations;
  const clock=new PresentationClock({motion:clips.length?'none':work.model.motion||'sway',duration:clips.length?Math.max(...clips.map(clip=>clip.duration)):12});
  const mixer=gltf.animations.length?new THREE.AnimationMixer(source):null;
  const actions=clips.map(clip=>mixer.clipAction(clip).setLoop(THREE.LoopRepeat,Infinity));
  let disposed=false;
  function apply(){group.rotation.y=initialYaw+clock.sample().yaw;}
  function applyNativePose(){if(!mixer)return;const weight=work.model.fadeNativePose?nativePoseEnvelope(clock.time,clock.duration):1;actions.forEach(a=>a.setEffectiveWeight(weight));mixer.setTime(clock.time);mixer.update(0);}
  const art={group,height:dim.y*scale,depth:dim.z*scale,clock,
    reset(playing=false){
      clock.reset(playing);
      if(mixer){actions.forEach(a=>a.reset().play());applyNativePose();}
      apply();
    },
    setPlaying(value){clock.playing=value;},
    update(delta){if(disposed)return;clock.update(delta);if(clock.playing)applyNativePose();apply();},
    dispose(){if(disposed)return;disposed=true;mixer?.stopAllAction();mixer?.uncacheRoot(source);disposeObject(source);group.removeFromParent();}
  };
  art.reset(false);return art;
}

function lights(scene,shadows=false) {
  scene.add(new THREE.HemisphereLight(0xfff8e6,0x58655d,shadows ? .65 : 2.2));
  const sun=new THREE.DirectionalLight(0xfff5de,2.4);sun.position.set(-2,4,3);
  if(shadows){sun.castShadow=true;sun.shadow.mapSize.set(1024,1024);Object.assign(sun.shadow.camera,{left:-1,right:1,top:1,bottom:-1,near:.1,far:10});sun.shadow.normalBias=.002;sun.shadow.bias=-.00002;}
  scene.add(sun);
  const fill=new THREE.DirectionalLight(0xc8e0ef,shadows ? .2 : .8);fill.position.set(3,1,-1);scene.add(fill);
}

export async function createViewer(container,work) {
  const renderer=new THREE.WebGLRenderer({antialias:true,alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));renderer.outputColorSpace=THREE.SRGBColorSpace;
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#e8e5db');
  const shadows=Boolean(work.model.previewShadows);renderer.shadowMap.enabled=shadows;renderer.shadowMap.type=THREE.PCFSoftShadowMap;lights(scene,shadows);
  const camera=new THREE.PerspectiveCamera(38,1,.01,100);
  container.append(renderer.domElement);
  let art;
  try{art=await createModel(work);}catch(error){renderer.dispose();renderer.domElement.remove();throw error;}
  if(shadows)art.group.traverse(node=>{if(node.isMesh){node.castShadow=true;node.receiveShadow=true;}});
  scene.add(art.group);
  const target=new THREE.Vector3(0,art.height*.5,0);
  const position=work.model.camera||[1.1,.8,1.9];
  camera.position.set(position[0],position[1]+art.height*.25,position[2]);camera.lookAt(target);
  const controls=new OrbitControls(camera,renderer.domElement);controls.target.copy(target);
  controls.enableDamping=true;controls.enablePan=false;controls.minDistance=.65;controls.maxDistance=4;controls.update();
  if(work.model.limitedView){
    const azimuth=controls.getAzimuthalAngle(),polar=controls.getPolarAngle();
    controls.minAzimuthAngle=azimuth-.25;controls.maxAzimuthAngle=azimuth+.25;
    controls.minPolarAngle=Math.max(.1,polar-.20);controls.maxPolarAngle=Math.min(Math.PI-.1,polar+.20);
  }
  const observer=new ResizeObserver(()=>{
    const w=container.clientWidth,h=container.clientHeight;if(!w||!h)return;
    renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();
  });observer.observe(container);
  let previous=performance.now(),disposed=false;
  renderer.setAnimationLoop(stamp=>{
    if(disposed)return;const dt=Math.min(.08,Math.max(0,(stamp-previous)/1000));previous=stamp;
    if(!document.hidden)art.update(dt);controls.update();renderer.render(scene,camera);
  });
  return {art,reset(){art.reset(false);camera.position.set(position[0],position[1]+art.height*.25,position[2]);controls.target.copy(target);controls.update();},
    dispose(){if(disposed)return;disposed=true;observer.disconnect();renderer.setAnimationLoop(null);controls.dispose();art.dispose();renderer.dispose();renderer.domElement.remove();}};
}

export class AcervoARSession {
  constructor({container,works,targetPath,onStatus=()=>{},onFound=()=>{},onLost=()=>{}}) {
    Object.assign(this,{container,works,targetPath,onStatus,onFound,onLost});
    this.cancelled=false;this.tracked=[];this.ar=null;this.paused=false;this.placements=new Map();
  }
  async start() {
    const {MindARThree}=await import('mindar-image-three');if(this.cancelled)return;
    const ar=this.ar=new MindARThree({container:this.container,imageTargetSrc:this.targetPath,maxTrack:1,uiLoading:'no',uiScanning:'no'});
    ar.renderer.setPixelRatio(Math.min(devicePixelRatio||1,1.5));ar.renderer.outputColorSpace=THREE.SRGBColorSpace;lights(ar.scene);
    for(const work of this.works){
      this.onStatus('Preparando '+work.titles['pt-BR']+'…');
      let art=null;
      if(work.model.available){
        try{art=await createModel(work);}catch(error){console.warn(work.id,error);}
      }
      if(this.cancelled){art?.dispose();return;}
      const anchor=ar.addAnchor(work.targetIndex);
      if(art){const placement=createAnchoredPresentation(art,work);this.placements.set(work.id,placement);anchor.group.add(placement.group);}
      const tracked=new TrackedArtwork(art,{onFound:()=>this.onFound(work,Boolean(art)),onLost:()=>this.onLost(work)});
      this.tracked.push(tracked);anchor.onTargetFound=()=>tracked.found();anchor.onTargetLost=()=>tracked.lost();
    }
    if(this.cancelled)return;
    this.onStatus('Abrindo câmera…');await ar.start();
    if(this.cancelled){await ar.stop();return;}
    let previous=performance.now();
    ar.renderer.setAnimationLoop(stamp=>{
      if(this.cancelled)return;const dt=Math.min(.08,Math.max(0,(stamp-previous)/1000));previous=stamp;
      for(const tracked of this.tracked)tracked.update(dt,this.paused||document.hidden);
      ar.renderer.render(ar.scene,ar.camera);
    });if(!this.tracked.some(tracked=>tracked.visible))this.onStatus('Enquadre uma das imagens da coleção.');
  }
  getPresentationSettings(id){const p=this.placements.get(id);return p?{scale:p.scale,orientation:p.orientation}:null;}
  setScale(id,value){return this.placements.get(id)?.setScale(value);}
  setOrientation(id,value){return this.placements.get(id)?.setOrientation(value);}
  restart(){for(const tracked of this.tracked)if(tracked.visible)tracked.found();}
  async stop(){
    if(this.cancelled)return;this.cancelled=true;
    if(this.ar){this.ar.renderer.setAnimationLoop(null);try{await this.ar.stop();}catch(error){console.warn(error);}this.ar.renderer.dispose();}
    this.tracked.forEach(t=>t.dispose());this.tracked=[];this.placements.forEach(p=>p.dispose());this.placements.clear();this.container.replaceChildren();
  }
}
