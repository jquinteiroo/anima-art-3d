import test from 'node:test';
import assert from 'node:assert/strict';
import {startCameraVideo,CAMERA_CONSTRAINTS,TrackingHealth} from '../frontend/poc-mindar/acervo/camera-source.mjs';
import {TrackedArtwork,PresentationClock} from '../frontend/poc-mindar/acervo/presentation.mjs';

function cameraFixture(){
  let stopped=0,played=0,options;
  const stream={getTracks:()=>[{stop(){stopped++;}}]};
  class Video extends EventTarget{
    style={};attributes=new Set();readyState=0;videoWidth=1280;videoHeight=720;removed=false;
    setAttribute(name){this.attributes.add(name);}
    set srcObject(value){this.stream=value;this.readyState=1;queueMicrotask(()=>this.dispatchEvent(new Event('loadedmetadata')));}
    async play(){played++;this.readyState=2;this.dispatchEvent(new Event('loadeddata'));}
    remove(){this.removed=true;}
  }
  const video=new Video(),container={appendChild(value){assert.equal(value,video);}};
  return {video,container,stream,dependencies:{createVideo:()=>video,mediaDevices:{async getUserMedia(value){options=value;return stream;}}},get stopped(){return stopped;},get played(){return played;},get options(){return options;}};
}

test('camera explicitly plays an inline muted video before returning usable dimensions',async()=>{
  const f=cameraFixture();assert.equal(await startCameraVideo(f.container,f.dependencies),f.video);
  assert.equal(f.played,1);assert.equal(f.video.width,1280);assert.equal(f.video.height,720);
  assert.ok(f.video.muted&&f.video.playsInline&&f.video.attributes.has('webkit-playsinline'));
  assert.equal(f.options,CAMERA_CONSTRAINTS);assert.equal(f.options.video.facingMode.ideal,'environment');assert.equal(f.options.video.width.max,1280);assert.equal(f.stopped,0);
});
test('camera permission resolving after cancellation releases the stream',async()=>{
  const f=cameraFixture();await assert.rejects(startCameraVideo(f.container,{...f.dependencies,isCancelled:()=>true}),/encerrada/);
  assert.equal(f.stopped,1);assert.equal(f.played,0);assert.ok(f.video.removed);
});
test('failed video playback releases the camera rather than reporting that tracking is ready',async()=>{
  const f=cameraFixture();f.video.play=async()=>{throw new Error('play failed');};
  await assert.rejects(startCameraVideo(f.container,f.dependencies),/play failed/);assert.equal(f.stopped,1);assert.ok(f.video.removed);
});
test('camera health distinguishes frozen video from a stalled image detector',()=>{
  const h=new TrackingHealth(0);assert.equal(h.sample(0,0),null);h.frame(1000);
  assert.equal(h.sample(7000,0),'video-stalled');assert.equal(h.sample(14000,1),'detector-stalled');
  h.frame(14000);assert.equal(h.sample(14001,2),null);
  assert.equal(h.sample(30000,2,true),null);assert.equal(h.sample(30001,2),null);
});
test('model arriving after recognition starts at the original pose and hidden models stay paused',()=>{
  const clock=new PresentationClock();let disposed=0;const art={reset:playing=>clock.reset(playing),update:delta=>clock.update(delta),dispose(){disposed++;}};
  const tracked=new TrackedArtwork(null);tracked.found();assert.equal(tracked.attach(art),true);
  assert.equal(clock.time,0);assert.equal(clock.playing,true);tracked.update(2);assert.equal(clock.time,2);
  tracked.lost();tracked.attach(art);assert.equal(clock.time,0);assert.equal(clock.playing,false);
  tracked.dispose();assert.equal(tracked.attach(art),false);assert.equal(disposed,2);
});
