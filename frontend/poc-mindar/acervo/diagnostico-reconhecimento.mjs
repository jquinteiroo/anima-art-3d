import 'mindar-image-three';
import {C as Controller} from './vendor/controller-mGt1s8dJ.js';
import {MindARThree} from 'mindar-image-three';
import {AcervoARSession} from './runtime.mjs?v=20261205-visit1';
const $=id=>document.getElementById(id),canvas=$('input'),ctx=canvas.getContext('2d');
const timeout=(promise,label,ms=30000)=>new Promise((resolve,reject)=>{const timer=setTimeout(()=>reject(new Error('Tempo esgotado: '+label)),ms);promise.then(value=>{clearTimeout(timer);resolve(value);},error=>{clearTimeout(timer);reject(error);});});
$('run').onclick=async()=>{
  $('run').disabled=true;$('download').hidden=true;const results={checkedOn:new Date().toISOString(),input:[canvas.width,canvas.height],works:[]};let controller;
  try{
    const catalog=await (await fetch('./catalogo.json',{cache:'no-store'})).json();
    controller=new Controller({inputWidth:canvas.width,inputHeight:canvas.height});
    controller.worker.addEventListener('error',event=>{$('status').textContent='Falha no worker: '+event.message;});
    const data=await (await fetch(new URL(catalog.targetPath,new URL('../',location.href)),{cache:'no-store'})).arrayBuffer();
    const targets=controller.addImageTargetsFromBuffer(data);results.dimensions=targets.dimensions;
    for(const work of catalog.artworks){
      $('status').textContent='Detectando '+work.titles['pt-BR']+'…';
      const image=new Image();image.src=new URL(work.image.path,new URL('../',location.href));await image.decode();
      ctx.fillStyle='#888';ctx.fillRect(0,0,canvas.width,canvas.height);
      const scale=Math.min(420/image.width,360/image.height),width=image.width*scale,height=image.height*scale;
      ctx.drawImage(image,(canvas.width-width)/2,(canvas.height-height)/2,width,height);
      const detected=await controller.detect(canvas);
      const matched=await timeout(controller.match(detected.featurePoints,work.targetIndex),'match '+work.id);
      let tracked=null;
      if(matched.modelViewTransform){const points=await controller.track(canvas,matched.modelViewTransform,work.targetIndex);tracked={points:points.worldCoords.length,updated:Boolean(await timeout(controller.trackUpdate(matched.modelViewTransform,points),'track '+work.id))};}
      results.works.push({id:work.id,targetIndex:work.targetIndex,features:detected.featurePoints.length,matched:Boolean(matched.modelViewTransform),tracked});
      $('results').textContent=JSON.stringify(results,null,2);
      await new Promise(resolve=>requestAnimationFrame(resolve));
    }
    $('status').textContent='Concluído: '+results.works.filter(work=>work.matched&&work.tracked?.updated).length+'/8 imagens detectadas e rastreadas.';
  }catch(error){results.error=String(error.message||error);$('results').textContent=JSON.stringify(results,null,2);$('status').textContent='Falha: '+results.error;console.error(error);}
  finally{controller?.dispose();controller?.worker.terminate();$('run').disabled=false;const link=$('download');link.href=URL.createObjectURL(new Blob([JSON.stringify(results,null,2)],{type:'application/json'}));link.download='diagnostico-reconhecimento.json';link.hidden=false;}
};

$('session-run').onclick=async()=>{
  $('session-run').disabled=true;
  const orientation=$('orientation').value;
  const report={checkedOn:new Date().toISOString(),mode:'reference-video-with-local-models',orientation,works:[]};
  const source=document.createElement('canvas');source.width=orientation==='portrait'?480:640;source.height=orientation==='portrait'?640:480;report.input=[source.width,source.height];const context=source.getContext('2d');
  let session,stream,ar,found=null;
  const paint=image=>{context.fillStyle='#888';context.fillRect(0,0,source.width,source.height);if(image){const scale=Math.min(420/image.width,360/image.height);context.drawImage(image,(source.width-image.width*scale)/2,(source.height-image.height*scale)/2,image.width*scale,image.height*scale);}};
  // Timer-based waits keep the diagnostic advancing when a browser throttles rAF.
  const next=()=>new Promise(resolve=>setTimeout(resolve,30));
  try{
    const catalog=await (await fetch('./catalogo.json',{cache:'no-store'})).json();
    const images=await Promise.all(catalog.artworks.map(async work=>{const image=new Image();image.src=new URL(work.image.path,new URL('../',location.href));await image.decode();return image;}));
    paint();stream=source.captureStream(15);
    class FixtureAR extends MindARThree{
      async _startVideo(){
        report.modelsBeforeVideo=session.tracked.filter(tracked=>tracked.art).length;
        const video=this.video=document.createElement('video');video.muted=true;video.autoplay=true;video.playsInline=true;video.srcObject=stream;this.container.append(video);
        await video.play();video.width=video.videoWidth;video.height=video.videoHeight;
      }
    }
    session=new AcervoARSession({container:$('session-camera'),works:catalog.artworks.map(work=>({...work,model:{...work.model,localPath:work.model.localPath?new URL(work.model.localPath,new URL('../',location.href)).href:undefined,available:true}})),targetPath:new URL(catalog.targetPath,new URL('../',location.href)).href,
      createAR:options=>ar=new FixtureAR(options),onStatus:message=>$('session-status').textContent=message,
      onFound:(work,hasModel)=>{found={id:work.id,hasModel,time:performance.now()};},onLost:()=>{found=null;}});
    await timeout(session.start(),'iniciar sessão',120000);
    for(const [index,work] of catalog.artworks.entries()){
      paint();for(let frame=0;frame<35;frame++)await next();found=null;
      paint(images[index]);const started=performance.now();let frames=0;
      while(performance.now()-started<16000&&(found?.id!==work.id||!found?.hasModel)){frames++;await next();}
      report.works.push({id:work.id,recognized:found?.id===work.id,hasModel:found?.id===work.id&&found.hasModel,elapsedMs:Math.round(performance.now()-started),frames,loadedModels:session.tracked.filter(tracked=>tracked.art).length,trackingStates:ar.controller.trackingStates.map(state=>({showing:state.showing,isTracking:state.isTracking,trackCount:state.trackCount,trackMiss:state.trackMiss}))});
      $('session-results').textContent=JSON.stringify(report,null,2);$('session-status').textContent='Verificadas '+report.works.length+'/8 imagens.';
    }
    $('session-status').textContent='Concluído: '+report.works.filter(work=>work.recognized).length+'/8 reconhecidas pela sessão completa.';
  }catch(error){report.error=String(error.message||error);$('session-results').textContent=JSON.stringify(report,null,2);$('session-status').textContent='Falha: '+report.error;console.error(error);}
  finally{await session?.stop();stream?.getTracks().forEach(track=>track.stop());$('session-run').disabled=false;const link=$('session-download');link.href=URL.createObjectURL(new Blob([JSON.stringify(report,null,2)],{type:'application/json'}));link.download='diagnostico-sessao-'+orientation+'.json';link.hidden=false;}
};
