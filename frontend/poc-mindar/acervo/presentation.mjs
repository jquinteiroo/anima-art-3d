// The same timeline is used in the viewer and by image tracking.
// Time zero always leaves the source model in its original pose.
export class PresentationClock {
  constructor({duration=12, motion='turn'}={}) {
    this.duration=duration; this.motion=motion; this.time=0; this.playing=false;
  }
  reset(playing=false) { this.time=0; this.playing=playing; return this.sample(); }
  update(delta) {
    if(this.playing && Number.isFinite(delta)) this.time=(this.time+Math.max(0,delta))%this.duration;
    return this.sample();
  }
  sample() {
    const p=Math.max(0,Math.min(1,(this.time-1)/(this.duration-2)));
    const smooth=p*p*(3-2*p);
    return {time:this.time, yaw:this.motion==='turn'?2*Math.PI*smooth:this.motion==='sway'?.10*Math.sin(2*Math.PI*p):0};
  }
}

export class TrackedArtwork {
  constructor(art, {onFound=()=>{},onLost=()=>{}}={}) {
    this.art=art;this.onFound=onFound;this.onLost=onLost;this.visible=false;this.disposed=false;
  }
  found() { if(this.disposed)return;this.visible=true;this.art?.reset(true);this.onFound(); }
  attach(art) { if(this.disposed){art.dispose();return false;}this.art=art;art.reset(this.visible);return true; }
  lost() { if(this.disposed)return;this.visible=false;this.art?.reset(false);this.onLost(); }
  update(delta, paused=false) { if(!this.disposed && this.visible && !paused)this.art?.update(delta); }
  dispose() { if(this.disposed)return;this.disposed=true;this.visible=false;this.art?.dispose(); }
}

// Original image -> gradual relief/motion -> original image before every loop.
export function paintingEnvelope(time,duration=16) {
  const fade=Math.max(0,Math.min(1,(time-1)/2,(duration-1-time)/2));
  return fade*fade*(3-2*fade);
}

export function nativePoseEnvelope(time,duration,fade=.4) {
  const amount=Math.max(0,Math.min(1,time/fade,(duration-time)/fade));
  return amount*amount*(3-2*amount);
}
