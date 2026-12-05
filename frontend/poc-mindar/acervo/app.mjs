import {NarrationPlayer,recordedNarrationSource} from './narration-player.mjs?v=20261204-ar-audio1';
import {ARNarrationControls} from './ar-narration.mjs?v=20261204-hud2';
const $=id=>document.getElementById(id);
const escape=value=>String(value??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const text=(pt,en)=>lang==='pt-BR'?pt:en;
let lang=localStorage.getItem('anima-art-language')||'pt-BR',catalog,works=[],current=null,viewer=null,viewerGeneration=0,session=null,sessionGeneration=0,recognized=null,selectedCollection='pinturas';
let recognizedHasModel=false;
let storyFromAR=false,storyHistoryKey=null;
const referenceVideoTest=new URLSearchParams(location.search).get('test-input')==='reference-video';
if(!['pt-BR','en-US'].includes(lang))lang='pt-BR';
$('language').value=lang;
async function exists(path){try{const r=await fetch(path,{method:'HEAD',cache:'no-store'});return r.ok&&!(r.headers.get('content-type')||'').includes('text/html');}catch{return false;}}
function notice(title,message,action=false){$('notice-title').textContent=title;$('notice-text').textContent=message;$('notice-action').hidden=!action;$('notice').showModal();}
$('close-notice').onclick=()=>$('notice').close();

function renderCards(){
  const labels={'pinturas':text('Pinturas','Paintings'),'monumentos':text('Monumentos e Esculturas','Monuments & Sculptures')};
  for(const key of ['pinturas','monumentos']){const tab=$('collection-'+key);tab.textContent=labels[key]+' · '+works.filter(w=>w.collectionId===key).length;tab.setAttribute('aria-selected',String(selectedCollection===key));tab.tabIndex=selectedCollection===key?0:-1;}
  $('cards').setAttribute('aria-labelledby','collection-'+selectedCollection);
  $('cards').innerHTML=works.filter(w=>w.collectionId===selectedCollection).map((w,i)=>`<article class="card"><button class="card-image" data-open="${escape(w.id)}" aria-label="${escape(w.titles[lang])}"><img src="${escape(w.image.path)}" alt="${escape(w.image.alt?.[lang]||w.titles[lang])}" loading="lazy"><span>${escape(w.category[lang])}</span></button><div class="card-copy"><small>0${i+1} / ${escape(w.artist)}</small><h3><button data-open="${escape(w.id)}">${escape(w.titles[lang])}</button></h3><p>${escape(w.shortDescription[lang])}</p><div class="card-bottom"><button data-open="${escape(w.id)}">${text('Conhecer a obra','Explore the artwork')} ↗</button><span class="availability">${w.model.renderer==='painting'?text('Pintura animada','Animated painting'):w.model.available?text('3D no acervo','Local 3D'):text('3D online','Online 3D')}</span></div></div></article>`).join('');
  document.querySelectorAll('[data-open]').forEach(button=>button.onclick=()=>void openWork(works.find(w=>w.id===button.dataset.open)));
  $('asset-status').innerHTML=works.map(w=>`<p><b>${escape(w.titles[lang])}</b><span class="${w.model.available?'ready':'pending'}">${w.model.available?text('Arquivo local pronto','Local file ready'):text('Arquivo local pendente · prévia online disponível','Local file pending · online preview available')}</span></p>`).join('');
  $('asset-status').insertAdjacentHTML('beforeend',`<p><b>${text('Reconhecimento das oito imagens','Eight-image tracking')}</b><span id="target-status">${text('Verificando…','Checking…')}</span></p>`);
  exists(catalog.targetPath).then(ready=>{$('target-status').textContent=ready?text('Alvos preparados','Targets ready'):text('Compilar em “Preparar reconhecimento”','Compile in “Prepare tracking”');$('target-status').className=ready?'ready':'pending';});
}

function narrationLabel(){return current&&recordedNarrationSource(current,lang)?text('Ouvir narração','Listen to narration'):text('Ouvir no aparelho','Listen on this device');}
const narrationPlayer=new NarrationPlayer({onState:state=>{
  $('speak').textContent=state==='loading'?text('Carregando áudio… · Pausar','Loading audio… · Pause'):state==='playing'?text('Pausar narração','Pause narration'):state==='paused'?text('Continuar narração','Resume narration'):narrationLabel();
  $('narration-status').textContent=state==='error'?text('O áudio não pôde ser reproduzido. Toque novamente para tentar.','The audio could not be played. Tap again to retry.'):'';
}});
const arNarration=new ARNarrationControls({root:$('ar-narration'),player:narrationPlayer,locale:lang,onLanguage:changeLanguage});
function stopSpeech(){narrationPlayer.stop();}
function storyContent(work){
  $('dialog-kicker').textContent=work.category[lang];$('work-meta').textContent=work.artist+' · '+work.shortDate;
  $('work-title').textContent=work.titles[lang];$('work-summary').textContent=work.shortDescription[lang];
  $('history-text').textContent=work.context[lang];
  $('facts').innerHTML=work.curiosities.map(f=>`<li>${escape(f[lang])}</li>`).join('');
  $('story-look').innerHTML=`<h3>${text('Perguntas para o seu olhar','Questions for your own looking')}</h3>`+work.education.map(q=>`<details><summary>${escape(lang==='pt-BR'?q.questionPt:q.questionEn)}</summary><p>${escape(lang==='pt-BR'?q.guidancePt:q.guidanceEn)}</p></details>`).join('');
  const dimensions=work.dimensions.displayPt?text(work.dimensions.displayPt,work.dimensions.displayEn):`${work.dimensions.heightCm} × ${work.dimensions.widthCm} cm`;
  $('story-sources').innerHTML=`<dl><dt>${text('Técnica','Medium')}</dt><dd>${escape(work.technique[lang])}</dd><dt>${text('Dimensões','Dimensions')}</dt><dd>${escape(dimensions)}</dd><dt>${text('Acervo de referência','Reference collection')}</dt><dd>${escape(work.collection)}</dd></dl><p class="version-note">${escape(work.referenceVersion)}</p><h3>${text('Fontes históricas','Historical sources')}</h3><ul>${work.sources.map(s=>`<li><a href="${escape(s.url)}" target="_blank" rel="noopener">${escape(s.institution)} — ${escape(s.title)}</a></li>`).join('')}</ul><h3>${text('Imagem de referência','Reference image')}</h3><p>${escape(work.image.credit)}</p><p>${work.image.sourcePage?`<a href="${escape(work.image.sourcePage)}" target="_blank" rel="noopener">${escape(work.image.license)}</a>`:escape(work.image.license||'')}</p><h3>${text('Interpretação em 3D','3D interpretation')}</h3><p>${escape(work.model.credit)}</p><p>${escape(work.model.note[lang])}</p><p><a href="${escape(work.model.source)}" target="_blank" rel="noopener">${escape(work.model.license||text('Origem do modelo','Model source'))} ↗</a></p>`;
  $('tab-history').textContent=text('História','History');$('tab-look').textContent=text('Olhe de perto','Look closer');$('tab-sources').textContent=text('Ficha e fontes','Details & sources');
  $('work-reference').textContent=text('Ver imagem de reconhecimento ↗','View recognition image ↗');
  $('reset-model').textContent=text('Pose original','Original pose');$('play-model').textContent=text('Reproduzir apresentação','Play presentation');stopSpeech();
}
function selectTab(tab){
  for(const key of ['history','look','sources']){const active=tab===key;$('tab-'+key).setAttribute('aria-selected',String(active));$('tab-'+key).tabIndex=active?0:-1;$('story-'+key).hidden=!active;}
}
for(const key of ['history','look','sources']){
  $('tab-'+key).onclick=()=>selectTab(key);
  $('tab-'+key).onkeydown=event=>{if(!['ArrowRight','ArrowLeft','Home','End'].includes(event.key))return;event.preventDefault();const tabs=['history','look','sources'];let next=event.key==='Home'?0:event.key==='End'?2:(tabs.indexOf(key)+(event.key==='ArrowRight'?1:2))%3;selectTab(tabs[next]);$('tab-'+tabs[next]).focus();};
}

async function openWork(work,{fromAR=false}={}){
  if(!work)return;storyFromAR=fromAR;current=work;const generation=++viewerGeneration;viewer?.dispose();viewer=null;
  if(fromAR&&session)session.suspended=true;
  $('work-visual').hidden=fromAR;$('work-layout').classList.toggle('story-only',fromAR);
  $('close-work').classList.toggle('camera-return',fromAR);
  $('close-work').textContent=fromAR?text('← Voltar à câmera','← Back to camera'):'×';
  $('close-work').setAttribute('aria-label',fromAR?text('Voltar à câmera','Back to camera'):text('Fechar ficha','Close details'));
  storyContent(work);selectTab('history');$('model-toolbar').hidden=false;$('play-model').hidden=false;
  $('play-model').disabled=true;$('reset-model').disabled=true;$('model-caption').textContent='';
  $('model-view').replaceChildren();$('model-view').textContent=text('Preparando a visualização…','Preparing the view…');
  if(!$('work-dialog').open){
    storyHistoryKey=Date.now()+'-'+generation;history.pushState({...history.state,auroraStory:storyHistoryKey},'', '#historia-'+work.id);$('work-dialog').showModal();
  }
  $('work-reference').href='./acervo/alvos.html?obra='+encodeURIComponent(work.id);
  if(fromAR)return;
  if(!work.model.available){onlineViewer(work);return;}
  try{
    const {createViewer}=await import('./runtime.mjs?v=20261205-visit1');if(generation!==viewerGeneration)return;
    $('model-view').replaceChildren();const created=await createViewer($('model-view'),work);
    if(generation!==viewerGeneration){created.dispose();return;}viewer=created;$('play-model').disabled=false;$('reset-model').disabled=false;
    $('model-caption').textContent=work.model.renderer==='painting'?text('Arraste para observar o relevo. A apresentação começa e termina na imagem original.','Drag to explore depth. The presentation starts and ends with the original image.'):work.model.limitedView?text('Arraste para observar a profundidade. O ângulo é limitado para preservar o cenário.','Drag to explore depth. The viewing angle is limited to preserve the scene.'):text('Arraste para observar. A apresentação começa na pose original.','Drag to explore. The presentation starts from the original pose.');
  }catch(error){if(generation!==viewerGeneration)return;console.warn(error);onlineViewer(work,true);}
}
function onlineViewer(work,failed=false){
  $('model-view').replaceChildren();const iframe=document.createElement('iframe');
  iframe.src=`https://sketchfab.com/models/${work.model.uid}/embed?autostart=1&autospin=0&dnt=1&ui_infos=0&ui_watermark_link=0`;
  iframe.title=text('Modelo 3D de ','3D model of ')+work.titles[lang];iframe.allow='autoplay; fullscreen';iframe.allowFullscreen=true;$('model-view').append(iframe);
  $('play-model').hidden=true;$('reset-model').disabled=false;$('model-caption').textContent=failed?text('A versão local não carregou. Esta é a visualização online oficial do autor.','The local version did not load. This is the author’s official online viewer.'):text('Visualização online do autor. O arquivo local para a câmera ainda está em preparação.','The author’s online viewer. The local camera asset is still being prepared.');
}
function closeWork(){
  viewerGeneration++;viewer?.dispose();viewer=null;stopSpeech();$('model-view').replaceChildren();current=null;
  if(storyFromAR&&session){session.suspended=false;if(recognized){arNarration.found(recognized);renderRecognizedWork();$('ar-story').focus();}else $('exit-ar').focus();}
  storyFromAR=false;
  const key=storyHistoryKey;storyHistoryKey=null;if(key&&history.state?.auroraStory===key)history.back();
}
window.addEventListener('popstate',()=>{if($('work-dialog').open&&history.state?.auroraStory!==storyHistoryKey)$('work-dialog').close();});
$('close-work').onclick=()=>$('work-dialog').close();$('work-dialog').addEventListener('close',closeWork);
$('play-model').onclick=()=>{if(!viewer)return;const playing=!viewer.art.clock.playing;viewer.art.setPlaying(playing);$('play-model').textContent=playing?text('Pausar','Pause'):text('Reproduzir apresentação','Play presentation');};
$('reset-model').onclick=()=>{if(viewer){viewer.reset();$('play-model').textContent=text('Reproduzir apresentação','Play presentation');}else{const iframe=$('model-view').querySelector('iframe');if(iframe)iframe.src=iframe.src;}};
$('speak').onclick=()=>{if(current)void narrationPlayer.toggle(current,lang);};

function syncPlacementControls(work,hasModel){
  const enabled=hasModel&&work.model.renderer!=='painting';$('ar-placement-controls').hidden=!enabled;
  if(!enabled)return;
  const settings=session?.getPresentationSettings(work.id);if(!settings)return;
  $('ar-scale').value=String(settings.scale);$('ar-scale-value').textContent=settings.scale.toLocaleString(lang,{maximumFractionDigits:2})+'×';
  $('ar-orientation').value=settings.orientation;
}
$('ar-scale').oninput=()=>{if(!recognized||!session)return;const size=session.setScale(recognized.id,Number($('ar-scale').value));if(size!==undefined)$('ar-scale-value').textContent=size.toLocaleString(lang,{maximumFractionDigits:2})+'×';};
$('ar-orientation').onchange=()=>{if(recognized)session?.setOrientation(recognized.id,$('ar-orientation').value);};

async function startAR(){
  if(session)return;
  if(!isSecureContext||(!referenceVideoTest&&!navigator.mediaDevices?.getUserMedia)){notice(text('A câmera precisa de uma conexão segura','The camera needs a secure connection'),text('Abra a versão HTTPS no celular ou use localhost no computador.','Open an HTTPS version on your phone or localhost on your computer.'));return;}
  if(!await exists(catalog.targetPath)){notice(text('Vamos preparar as imagens','Let’s prepare the images'),text('Os alvos desta coleção precisam ser compilados uma vez. A página de preparação usa as oito imagens locais.','The collection targets need to be compiled once. The preparation page uses the eight local images.'),true);return;}
  $('ar-info').classList.remove('compact');$('ar-collapse').textContent=text('Recolher','Collapse');$('ar-collapse').setAttribute('aria-expanded','true');
  stopSpeech();$('ar-pause').textContent=text('Pausar animação','Pause animation');
  const generation=++sessionGeneration;$('ar-view').hidden=false;document.body.classList.add('camera-open');$('ar-info').hidden=true;
  try{
    const {AcervoARSession}=await import('./runtime.mjs?v=20261205-visit1');if(generation!==sessionGeneration)return;
    const createAR=referenceVideoTest?await (await import('./reference-video-test.mjs?v=20261204-ar-audio1')).referenceVideoFactory(works):undefined;
    if(generation!==sessionGeneration)return;
    const created=new AcervoARSession({container:$('camera'),works,targetPath:catalog.targetPath,
      ...(createAR?{createAR}:{}),
      onStatus:message=>{if(generation===sessionGeneration)$('ar-status').textContent=message;},
      onFound:(work,hasModel)=>{if(generation!==sessionGeneration)return;recognized=work;recognizedHasModel=hasModel;if(!$('work-dialog').open)arNarration.found(work);$('ar-info').hidden=false;renderRecognizedWork();},
      onLost:work=>{if(generation===sessionGeneration&&recognized?.id===work.id){if(!$('work-dialog').open)arNarration.lost(work);recognized=null;$('ar-info').hidden=true;$('ar-status').textContent=text('Enquadre uma das imagens da coleção.','Frame one of the collection images.');}}});
    session=created;await created.start();if(generation!==sessionGeneration)await created.stop();
  }catch(error){if(generation!==sessionGeneration)return;console.warn(error);await stopAR();notice(text('Não foi possível abrir a câmera','Could not open the camera'),String(error.message||error));}
}
function renderRecognizedWork(){
  if(!recognized)return;
  $('ar-title').textContent=recognized.titles[lang];$('ar-description').textContent=recognized.shortDescription[lang];syncPlacementControls(recognized,recognizedHasModel);
  $('ar-model-note').textContent=recognizedHasModel?text('Preso à imagem. Mova o celular devagar, mantendo a referência visível.','Anchored to the image. Move your phone slowly while keeping the reference visible.'):text('Imagem reconhecida. Preparando o modelo…','Image recognized. Preparing the model…');
  $('ar-status').textContent=text('Obra reconhecida','Artwork recognized');
}
async function stopAR(){sessionGeneration++;const old=session;session=null;recognized=null;arNarration.stop();if(old)await old.stop();$('ar-view').hidden=true;document.body.classList.remove('camera-open');$('ar-info').hidden=true;}
$('ar-collapse').onclick=()=>{const compact=$('ar-info').classList.toggle('compact');$('ar-collapse').textContent=compact?text('Controles','Controls'):text('Recolher','Collapse');$('ar-collapse').setAttribute('aria-expanded',String(!compact));};
$('start-ar').onclick=()=>void startAR();$('exit-ar').onclick=()=>void stopAR();
$('ar-restart').onclick=()=>session?.restart();$('ar-pause').onclick=()=>{if(session){session.paused=!session.paused;syncARLabels();}};
$('ar-story').onclick=()=>{if(recognized){arNarration.lost(recognized);void openWork(recognized,{fromAR:true});}};
document.addEventListener('visibilitychange',()=>{if(document.hidden)narrationPlayer.pause();else session?.restart();});
window.addEventListener('pagehide',()=>{stopSpeech();viewer?.dispose();void stopAR();});
function syncARLabels(){
  $('ar-recognized').textContent=text('OBRA RECONHECIDA','ARTWORK RECOGNIZED');
  $('ar-restart').textContent=text('Recomeçar animação','Restart animation');
  $('ar-pause').textContent=session?.paused?text('Continuar animação','Resume animation'):text('Pausar animação','Pause animation');
  $('ar-story').textContent=text('Ler história','Read story');$('exit-ar').textContent=text('Encerrar ×','Close ×');
  $('ar-collapse').textContent=$('ar-info').classList.contains('compact')?text('Controles','Controls'):text('Recolher','Collapse');
}
function changeLanguage(value){
  lang=value;$('language').value=lang;localStorage.setItem('anima-art-language',lang);document.documentElement.lang=lang;
  arNarration.setLanguage(lang);renderCards();if(current)storyContent(current);renderRecognizedWork();syncARLabels();
}
$('language').onchange=()=>changeLanguage($('language').value);
syncARLabels();

for(const key of ['pinturas','monumentos']){
  const tab=$('collection-'+key);
  tab.onclick=()=>{selectedCollection=key;renderCards();};
  tab.onkeydown=event=>{if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();selectedCollection=event.key==='Home'?'pinturas':event.key==='End'?'monumentos':key==='pinturas'?'monumentos':'pinturas';renderCards();$('collection-'+selectedCollection).focus();};
}

try{
  const response=await fetch('./acervo/catalogo.json',{cache:'no-store'});if(!response.ok)throw Error('O catálogo não pôde ser carregado.');
  catalog=await response.json();works=catalog.artworks;
  await Promise.all(works.map(async w=>{w.model.available=w.model.renderer==='painting'?await exists(w.image.path):await exists(w.model.localPath);}));renderCards();
}catch(error){$('cards').textContent=String(error.message||error);}
