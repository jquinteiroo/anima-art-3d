export function recordedNarrationSource(work,locale){
  const narration=work?.narration?.[locale];
  return narration?.status==='ready'&&typeof narration.path==='string'?narration.path:null;
}

// One player owns story and AR audio. Pause retains position; stop releases the
// source and invalidates pending play promises.
export class NarrationPlayer{
  constructor({createAudio=()=>new Audio(),speech=globalThis.speechSynthesis,createUtterance=text=>new SpeechSynthesisUtterance(text),onState=()=>{}}={}){
    Object.assign(this,{createAudio,speech,createUtterance,onState});
    this.generation=0;this.attempt=0;this.audio=null;this.work=null;this.locale=null;this.state='idle';this.wantsPlayback=false;this.listeners=new Set();
  }
  subscribe(listener){this.listeners.add(listener);return()=>this.listeners.delete(listener);}
  notify(){this.onState(this.state);for(const listener of this.listeners)listener(this.state);}
  setState(state){this.state=state;this.notify();}
  matches(work,locale){return Boolean(this.work&&(this.work===work||(work?.id&&this.work.id===work.id))&&this.locale===locale);}
  stop(){
    this.generation++;this.attempt++;this.wantsPlayback=false;this.speech?.cancel();
    if(this.audio){
      const audio=this.audio;this.audio=null;
      audio.onended=audio.onerror=audio.onplaying=audio.onpause=audio.ontimeupdate=audio.onloadedmetadata=null;
      audio.pause();audio.removeAttribute('src');audio.load();
    }
    this.work=null;this.locale=null;this.setState('idle');
  }
  pause(){
    if(!['playing','loading'].includes(this.state))return;
    this.wantsPlayback=false;this.attempt++;
    if(this.audio)this.audio.pause();else this.speech?.pause();
    this.setState('paused');
  }
  async resume(){
    if(!this.work)return;
    if(this.audio){await this.startAudio();return;}
    this.wantsPlayback=true;this.speech?.resume();this.setState('playing');
  }
  async toggle(work,locale){
    if(this.matches(work,locale)){
      if(['playing','loading'].includes(this.state)){this.pause();return;}
      if(this.state==='paused'){await this.resume();return;}
    }
    await this.play(work,locale);
  }
  async startAudio(){
    const audio=this.audio,generation=this.generation,attempt=++this.attempt;
    this.wantsPlayback=true;this.setState('loading');
    try{
      await audio.play();
      if(generation===this.generation&&attempt===this.attempt&&this.wantsPlayback)this.setState('playing');
    }catch{
      // Safari may reject an in-flight play() when pause() interrupts loading.
      if(generation===this.generation&&attempt===this.attempt&&this.wantsPlayback){this.stop();this.setState('error');}
    }
  }
  async play(work,locale){
    this.stop();this.work=work;this.locale=locale;
    const generation=this.generation,source=recordedNarrationSource(work,locale);
    if(source){
      const audio=this.audio=this.createAudio();audio.preload='none';audio.src=source;
      audio.onplaying=()=>{if(generation===this.generation&&this.wantsPlayback)this.setState('playing');};
      audio.onpause=()=>{if(generation===this.generation&&this.wantsPlayback)this.pause();};
      audio.ontimeupdate=audio.onloadedmetadata=()=>{if(generation===this.generation)this.notify();};
      audio.onended=()=>{if(generation===this.generation)this.stop();};
      audio.onerror=()=>{if(generation===this.generation){this.stop();this.setState('error');}};
      await this.startAudio();return;
    }
    // Preserve the current browser reading only until a recorded file is ready.
    if(!this.speech){this.setState('error');return;}
    const utterance=this.createUtterance(work.context[locale]);utterance.lang=locale;utterance.rate=.95;
    utterance.onend=()=>{if(generation===this.generation)this.stop();};
    utterance.onerror=()=>{if(generation===this.generation){this.stop();this.setState('error');}};
    this.wantsPlayback=true;this.setState('playing');this.speech.speak(utterance);
  }
}
