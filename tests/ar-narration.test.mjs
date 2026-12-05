import test from 'node:test';
import assert from 'node:assert/strict';
import {ARNarrationControls} from '../frontend/poc-mindar/acervo/ar-narration.mjs';
import {NarrationPlayer} from '../frontend/poc-mindar/acervo/narration-player.mjs';
const work={id:'iris',narration:{'pt-BR':{status:'ready',path:'iris-pt.mp3'},'en-US':{status:'ready',path:'iris-en.mp3'}}};
function fixture(){
  const elements=new Map(),audios=[];
  const root={querySelector(id){if(!elements.has(id))elements.set(id,{setAttribute(){}});return elements.get(id);}};
  const player=new NarrationPlayer({speech:null,createAudio:()=>{const audio={currentTime:0,play:async()=>{},pause(){},load(){},removeAttribute(name){delete this[name];}};audios.push(audio);return audio;}});
  let selected;const controls=new ARNarrationControls({root,player,onLanguage:value=>selected=value});
  return {controls,player,audios,button:root.querySelector('#ar-narration-play'),get selected(){return selected;}};
}
test('recognition and delayed model readiness do not interrupt active narration',async()=>{
  const f=fixture();f.controls.found(work);f.button.onclick();await Promise.resolve();
  f.audios[0].currentTime=12;f.controls.found({...work});
  assert.equal(f.player.state,'playing');assert.equal(f.audios.length,1);assert.equal(f.player.audio.currentTime,12);
});
test('lost tracking pauses; reacquisition resumes on a tap from the retained position',async()=>{
  const f=fixture();f.controls.found(work);await f.player.play(work,'pt-BR');f.audios[0].currentTime=23;
  f.controls.lost(work);assert.equal(f.player.state,'paused');assert.equal(f.button.disabled,true);
  f.controls.found(work);assert.equal(f.button.disabled,false);assert.equal(f.player.state,'paused');
  f.button.onclick();await Promise.resolve();assert.equal(f.player.audio.currentTime,23);assert.equal(f.audios.length,1);
});
test('another work, another language and leaving AR release the previous audio',async()=>{
  const f=fixture();f.controls.found(work);await f.player.play(work,'pt-BR');
  f.controls.found({...work,id:'babel'});assert.equal(f.player.audio,null);assert.equal(f.audios[0].src,undefined);
  f.button.onclick();await Promise.resolve();f.controls.language.value='en-US';f.controls.language.onchange();
  assert.equal(f.player.state,'idle');assert.equal(f.selected,'en-US');f.button.onclick();await Promise.resolve();assert.equal(f.player.audio.src,'iris-en.mp3');
  f.controls.stop();assert.equal(f.player.audio,null);assert.equal(f.button.disabled,true);
});
