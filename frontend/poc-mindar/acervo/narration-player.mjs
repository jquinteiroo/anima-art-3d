export function recordedNarrationSource(work,locale){
  const narration=work?.narration?.[locale];
  return narration?.status==='ready'&&typeof narration.path==='string'?narration.path:null;
}

// A single player owns the audio. Changing work/language or closing the details
// cancels pending playback so two narrations can never overlap.
export class NarrationPlayer{
  constructor({createAudio=()=>new Audio(),speech=globalThis.speechSynthesis,createUtterance=text=>new SpeechSynthesisUtterance(text),onState=()=>{}}={}){
    Object.assign(this,{createAudio,speech,createUtterance,onState});this.generation=0;this.audio=null;this.state='idle';
  }
  setState(state){this.state=state;this.onState(state);}
  stop(){
    this.generation++;this.speech?.cancel();
    if(this.audio){const audio=this.audio;this.audio=null;audio.onended=audio.onerror=audio.onplaying=null;audio.pause();audio.removeAttribute('src');audio.load();}
    this.setState('idle');
  }
  async play(work,locale){
    this.stop();const generation=this.generation,source=recordedNarrationSource(work,locale);
    if(source){
      const audio=this.audio=this.createAudio();audio.preload='none';audio.src=source;
      audio.onplaying=()=>{if(generation===this.generation)this.setState('playing');};
      audio.onended=()=>{if(generation===this.generation)this.stop();};
      audio.onerror=()=>{if(generation===this.generation){this.stop();this.setState('error');}};
      this.setState('loading');
      try{await audio.play();if(generation===this.generation)this.setState('playing');}
      catch{if(generation===this.generation){this.stop();this.setState('error');}}
      return;
    }
    // Preserve the current browser reading only until a recorded file is ready.
    if(!this.speech){this.setState('error');return;}
    const utterance=this.createUtterance(work.context[locale]);utterance.lang=locale;utterance.rate=.95;
    utterance.onend=()=>{if(generation===this.generation)this.stop();};
    utterance.onerror=()=>{if(generation===this.generation){this.stop();this.setState('error');}};
    this.setState('playing');this.speech.speak(utterance);
  }
}
