import test from 'node:test';
import assert from 'node:assert/strict';
import {readFile} from 'node:fs/promises';
import {createHash} from 'node:crypto';
import {NarrationPlayer,recordedNarrationSource} from '../frontend/poc-mindar/acervo/narration-player.mjs';
const work={context:{'pt-BR':'Texto português','en-US':'English text'},narration:{'pt-BR':{status:'ready',path:'./acervo/audio/iris-pt-BR.mp3'},'en-US':{status:'ready',path:'./acervo/audio/iris-en-US.mp3'}}};
function fixture(play=()=>Promise.resolve()){
  const audios=[],spoken=[];let cancelled=0;
  const player=new NarrationPlayer({createAudio:()=>{const audio={pauseCount:0,play,paused:false,pause(){this.pauseCount++;this.paused=true;},load(){},removeAttribute(name){delete this[name];}};audios.push(audio);return audio;},speech:{cancel(){cancelled++;},speak(value){spoken.push(value);}},createUtterance:text=>({text})});
  return {player,audios,spoken,get cancelled(){return cancelled;}};
}
test('recorded narration selects the correct locale and ignores planned audio files',()=>{
  assert.equal(recordedNarrationSource(work,'en-US'),work.narration['en-US'].path);
  assert.equal(recordedNarrationSource({narration:{'pt-BR':{status:'pending',path:'not-generated.mp3'}}},'pt-BR'),null);
});
test('recorded audio plays without speech synthesis and changing language releases the old audio',async()=>{
  const f=fixture();await f.player.play(work,'pt-BR');assert.equal(f.audios[0].src,work.narration['pt-BR'].path);assert.equal(f.player.state,'playing');assert.equal(f.spoken.length,0);
  await f.player.play(work,'en-US');assert.equal(f.audios[0].pauseCount,1);assert.equal(f.audios[0].src,undefined);assert.equal(f.audios[1].src,work.narration['en-US'].path);
  f.audios[1].onended();assert.equal(f.player.state,'idle');assert.equal(f.player.audio,null);
});
test('closing details during loading prevents an old promise from restarting narration',async()=>{
  let resolve;const pending=new Promise(r=>resolve=r),f=fixture(()=>pending);
  const playing=f.player.play(work,'pt-BR');assert.equal(f.player.state,'loading');f.player.stop();resolve();await playing;
  assert.equal(f.player.state,'idle');assert.equal(f.player.audio,null);assert.equal(f.audios[0].pauseCount,1);
});
test('recorded audio failure is reported and does not silently switch the requested voice',async()=>{
  const f=fixture(()=>Promise.reject(new Error('offline')));await f.player.play(work,'pt-BR');assert.equal(f.player.state,'error');assert.equal(f.spoken.length,0);assert.equal(f.player.audio,null);
});
test('existing browser reading remains available while no ElevenLabs file has been generated',async()=>{
  const f=fixture();await f.player.play({context:work.context},'en-US');assert.equal(f.audios.length,0);assert.equal(f.spoken[0].text,'English text');assert.equal(f.spoken[0].lang,'en-US');f.spoken[0].onend();assert.equal(f.player.state,'idle');
});

test('pause and resume keep the same recorded audio and position',async()=>{
  let plays=0;const f=fixture(()=>{plays++;return Promise.resolve();});
  await f.player.toggle(work,'pt-BR');const audio=f.audios[0];audio.currentTime=18.5;
  await f.player.toggle(work,'pt-BR');assert.equal(f.player.state,'paused');assert.equal(audio.currentTime,18.5);assert.ok(audio.src);
  await f.player.toggle(work,'pt-BR');assert.equal(f.player.state,'playing');assert.equal(f.audios.length,1);assert.equal(audio.currentTime,18.5);assert.equal(plays,2);
});

test('pausing while loading ignores late playing events and rejected play promises',async()=>{
  let reject;const f=fixture(()=>new Promise((_,r)=>reject=r));
  const playing=f.player.play(work,'pt-BR');f.player.pause();f.audios[0].onplaying();
  reject(new Error('AbortError'));await playing;assert.equal(f.player.state,'paused');assert.ok(f.player.audio);
});

test('switching language while resume is pending cannot restore the old narration',async()=>{
  let resolve;let calls=0;const f=fixture(()=>++calls===2?new Promise(r=>resolve=r):Promise.resolve());
  await f.player.play(work,'pt-BR');f.player.pause();const resuming=f.player.resume();
  await f.player.play(work,'en-US');resolve();await resuming;
  assert.equal(f.player.locale,'en-US');assert.equal(f.player.audio,f.audios[1]);assert.equal(f.audios[0].src,undefined);assert.equal(f.player.state,'playing');
});
test('the 16 bilingual scripts preserve the catalog text and ready audio refers to the verified bytes',async()=>{
  const root=new URL('../frontend/poc-mindar/',import.meta.url);
  const catalog=JSON.parse(await readFile(new URL('acervo/catalogo.json',root),'utf8'));
  const manifest=JSON.parse(await readFile(new URL('acervo/audio/narracoes.json',root),'utf8'));
  assert.equal(manifest.entries.length,16);assert.equal(new Set(manifest.entries.map(e=>e.workId+e.locale)).size,16);
  for(const entry of manifest.entries){
    const work=catalog.artworks.find(work=>work.id===entry.workId);assert.ok(['pt-BR','en-US'].includes(entry.locale));
    assert.equal(entry.text,work.context[entry.locale]);assert.equal(createHash('sha256').update(entry.text).digest('hex'),entry.textSha256);
    assert.equal((await readFile(new URL(`acervo/audio/roteiros/${entry.workId}-${entry.locale}.txt`,root),'utf8')).trimEnd(),entry.text);
    if(entry.status==='ready'){
      const audio=await readFile(new URL(entry.audioPath,root));assert.ok(audio.length>1000);assert.equal(createHash('sha256').update(audio).digest('hex'),entry.sha256);
      assert.equal(recordedNarrationSource(work,entry.locale),entry.audioPath);
    }else assert.equal(recordedNarrationSource(work,entry.locale),null);
  }
});
