const time=value=>{const seconds=Math.max(0,Math.floor(Number(value)||0));return Math.floor(seconds/60)+':'+String(seconds%60).padStart(2,'0');};

// Model loading can repeat onFound. Retain playback through that callback and
// retain the paused position through brief tracking interruptions.
export class ARNarrationControls{
  constructor({root,player,locale='pt-BR',onLanguage=()=>{}}){
    Object.assign(this,{root,player,locale,onLanguage});this.work=null;this.visible=false;
    this.button=root.querySelector('#ar-narration-play');this.language=root.querySelector('#ar-narration-language');
    this.status=root.querySelector('#ar-narration-status');this.progress=root.querySelector('#ar-narration-time');
    this.button.onclick=()=>{if(this.visible&&this.work)void this.player.toggle(this.work,this.locale);};
    this.language.onchange=()=>{this.setLanguage(this.language.value);this.onLanguage(this.locale);};
    this.unsubscribe=player.subscribe(()=>this.render());this.render();
  }
  found(work){
    if(this.work?.id!==work.id)this.player.stop();
    this.work=work;this.visible=true;this.render();
  }
  lost(work){if(this.work?.id===work.id){this.visible=false;this.player.pause();this.render();}}
  stop(){this.visible=false;this.work=null;this.player.stop();this.render();}
  setLanguage(locale){
    if(!['pt-BR','en-US'].includes(locale))return;
    if(locale!==this.locale){this.locale=locale;this.player.stop();}
    this.render();
  }
  render(){
    const pt=this.locale==='pt-BR',text=(a,b)=>pt?a:b;
    const state=this.player.matches(this.work,this.locale)?this.player.state:this.player.state==='error'?'error':'idle';
    this.language.value=this.locale;this.language.setAttribute('aria-label',text('Idioma da narração','Narration language'));
    this.progress.setAttribute('aria-label',text('Tempo da narração','Narration time'));
    this.root.querySelector('#ar-narration-label').textContent=text('Narração','Narration');
    this.button.disabled=!this.work||!this.visible;
    const label=state==='playing'?text('Pausar narração','Pause narration'):state==='loading'?text('Pausar carregamento','Pause loading'):state==='paused'?text('Continuar narração','Resume narration'):text('Ouvir narração','Play narration');
    this.button.textContent=['playing','loading'].includes(state)?'Ⅱ':'▶';
    this.button.setAttribute('aria-label',label);this.button.title=label;
    this.button.setAttribute('aria-pressed',String(state==='playing'||state==='loading'));
    this.status.textContent=state==='error'?text('Não foi possível tocar o áudio. Toque para tentar novamente.','Could not play audio. Tap to retry.'):state==='paused'?text('Pausado','Paused'):state==='loading'?text('Carregando áudio…','Loading audio…'):'';
    this.progress.textContent=time(this.player.matches(this.work,this.locale)?this.player.audio?.currentTime:0);
  }
}
