// Start the rear camera explicitly. Safari may resolve loadedmetadata before
// autoplay has produced a usable frame for the image detector.
export const CAMERA_CONSTRAINTS={audio:false,video:{facingMode:{ideal:'environment'},width:{ideal:1280,max:1280},height:{ideal:720,max:1280},frameRate:{ideal:30,max:30}}};

export async function startCameraVideo(container,{mediaDevices=navigator.mediaDevices,createVideo=()=>document.createElement('video'),isCancelled=()=>false}={}){
  const video=createVideo();video.autoplay=true;video.muted=true;video.playsInline=true;
  for(const attribute of ['autoplay','muted','playsinline','webkit-playsinline'])video.setAttribute(attribute,'');
  Object.assign(video.style,{position:'absolute',top:'0px',left:'0px',zIndex:'-2'});container.appendChild(video);
  let stream;
  try{
    stream=await mediaDevices.getUserMedia(CAMERA_CONSTRAINTS);
    if(isCancelled())throw new Error('A câmera foi encerrada.');
    await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{cleanup();reject(new Error('A câmera não enviou a imagem. Encerre e abra novamente.'));},15000);
      const cleanup=()=>{clearTimeout(timer);video.removeEventListener('loadedmetadata',ready);video.removeEventListener('error',failed);};
      const ready=()=>{cleanup();resolve();},failed=()=>{cleanup();reject(new Error('Não foi possível ler o vídeo da câmera.'));};
      video.addEventListener('loadedmetadata',ready);video.addEventListener('error',failed);video.srcObject=stream;
      if(video.readyState>=1)ready();
    });
    await video.play();
    if(video.readyState<2)await new Promise((resolve,reject)=>{
      const timer=setTimeout(()=>{cleanup();reject(new Error('A câmera abriu, mas o vídeo não iniciou. Toque em abrir câmera novamente.'));},10000);
      const cleanup=()=>{clearTimeout(timer);video.removeEventListener('loadeddata',ready);video.removeEventListener('error',failed);};
      const ready=()=>{cleanup();resolve();},failed=()=>{cleanup();reject(new Error('O vídeo da câmera foi interrompido.'));};
      video.addEventListener('loadeddata',ready);video.addEventListener('error',failed);if(video.readyState>=2)ready();
    });
    if(isCancelled())throw new Error('A câmera foi encerrada.');
    if(!video.videoWidth||!video.videoHeight)throw new Error('A câmera não informou o tamanho da imagem.');
    video.width=video.videoWidth;video.height=video.videoHeight;
    return video;
  }catch(error){stream?.getTracks().forEach(track=>track.stop());video.remove();throw error;}
}

// A ready message is only valid once frames have actually reached the detector.
export class TrackingHealth{
  constructor(now=performance.now()){this.lastProcessed=now;this.lastVideoTime=-1;this.lastVideoAdvance=now;this.processed=0;}
  frame(now){this.lastProcessed=now;this.processed++;}
  sample(now,videoTime,hidden=false){
    if(hidden){this.lastProcessed=now;this.lastVideoAdvance=now;this.lastVideoTime=videoTime;return null;}
    if(videoTime!==this.lastVideoTime){this.lastVideoTime=videoTime;this.lastVideoAdvance=now;}
    if(now-this.lastVideoAdvance>6000)return 'video-stalled';
    if(now-this.lastProcessed>12000)return 'detector-stalled';
    return null;
  }
}
