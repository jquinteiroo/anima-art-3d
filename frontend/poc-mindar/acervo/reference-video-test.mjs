// Explicit diagnostic input for testing the real gallery callbacks and controls
// without physical camera access: acervo.html?test-input=reference-video.
import {MindARThree} from 'mindar-image-three';

export async function referenceVideoFactory(works){
  document.getElementById('reference-video-controls')?.remove();
  const source=document.createElement('canvas');source.width=480;source.height=640;
  const context=source.getContext('2d');
  const images=await Promise.all(works.map(async work=>{const image=new Image();image.src=work.image.path;await image.decode();return image;}));
  const paint=index=>{
    context.fillStyle='#888';context.fillRect(0,0,source.width,source.height);
    const image=images[index];if(!image)return;
    const scale=Math.min(420/image.width,360/image.height);
    context.drawImage(image,(source.width-image.width*scale)/2,(source.height-image.height*scale)/2,image.width*scale,image.height*scale);
  };
  const panel=document.createElement('label');panel.id='reference-video-controls';panel.textContent='TESTE · Vídeo de referência ';
  Object.assign(panel.style,{position:'absolute',top:'112px',left:'20px',zIndex:20,background:'#fff',color:'#123',padding:'8px',fontSize:'12px'});
  const select=document.createElement('select');select.setAttribute('aria-label','Imagem do vídeo de teste');
  select.add(new Option('Sem imagem','-1'));
  works.forEach((work,index)=>select.add(new Option(work.titles['pt-BR'],String(index))));
  select.onchange=()=>paint(Number(select.value));panel.append(select);document.getElementById('ar-view').append(panel);paint(-1);
  return options=>new class extends MindARThree{
    async _startVideo(){
      const video=this.video=document.createElement('video');video.muted=true;video.autoplay=true;video.playsInline=true;
      video.srcObject=source.captureStream(15);this.container.append(video);await video.play();video.width=video.videoWidth;video.height=video.videoHeight;
    }
    stop(){panel.remove();super.stop();}
  }(options);
}
