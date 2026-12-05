const $=id=>document.getElementById(id);
let works=[],index=0,loadGeneration=0;
function show(next){
  index=Math.max(0,Math.min(works.length-1,next));const work=works[index];if(!work)return;
  const generation=++loadGeneration,image=$('reference-image');
  // Hide the previous image while loading; never show two targets together.
  image.hidden=true;$('reference-status').textContent='Carregando '+work.titles['pt-BR']+'…';
  image.onload=()=>{if(generation!==loadGeneration)return;image.hidden=false;$('reference-status').textContent='Pronta para reconhecer.';};
  image.onerror=()=>{if(generation===loadGeneration)$('reference-status').textContent='Não foi possível carregar a imagem. Tente selecioná-la novamente.';};
  image.src=new URL(work.image.path,new URL('../',location.href)).href;image.alt=work.image.alt?.['pt-BR']||work.titles['pt-BR'];
  $('reference-title').textContent=work.titles['pt-BR'];$('reference-credit').textContent=work.artist+' · '+work.shortDate;
  $('reference-count').textContent=(index+1)+' / '+works.length;$('reference-choice').value=work.id;
  $('reference-previous').disabled=index===0;$('reference-next').disabled=index===works.length-1;
  $('reference-download').href=image.src;$('reference-download').download=work.id+image.src.slice(image.src.lastIndexOf('.'));
  const url=new URL(location.href);url.searchParams.set('obra',work.id);history.replaceState(null,'',url);
}
$('reference-choice').onchange=()=>show(works.findIndex(work=>work.id===$('reference-choice').value));
$('reference-previous').onclick=()=>show(index-1);$('reference-next').onclick=()=>show(index+1);
document.addEventListener('keydown',event=>{
  if(event.key==='Escape'&&stage.classList.contains('reference-focused')){setFocusMode(false);return;}
  if(event.target.closest('select,input')||!works.length||event.altKey||event.ctrlKey||event.metaKey)return;
  if(!['ArrowLeft','ArrowRight','Home','End'].includes(event.key))return;event.preventDefault();
  show(event.key==='Home'?0:event.key==='End'?works.length-1:index+(event.key==='ArrowLeft'?-1:1));
});
$('print').onclick=()=>window.print();
const stage=$('reference-stage');
function setFocusMode(value){
  stage.classList.toggle('reference-focused',value);document.body.classList.toggle('reference-focused-page',value);$('reference-exit-fullscreen').hidden=!value;
  document.querySelector('.reference-header').inert=value;document.querySelector('.reference-tools').inert=value;
  (value?$('reference-exit-fullscreen'):$('reference-fullscreen')).focus();
}
$('reference-fullscreen').onclick=async()=>{
  if(stage.requestFullscreen){try{await stage.requestFullscreen();return;}catch{}}
  // Browsers without the Fullscreen API still get a distraction-free page view.
  setFocusMode(true);
};
$('reference-exit-fullscreen').onclick=()=>{if(document.fullscreenElement)void document.exitFullscreen();setFocusMode(false);};
document.addEventListener('fullscreenchange',()=>{$('reference-exit-fullscreen').hidden=document.fullscreenElement!==stage&&!stage.classList.contains('reference-focused');});
try{
  const response=await fetch('./catalogo.json',{cache:'no-store'});if(!response.ok)throw Error('Não foi possível abrir o acervo.');
  works=(await response.json()).artworks;
  $('reference-choice').replaceChildren(...works.map(work=>new Option(work.titles['pt-BR'],work.id)));$('reference-choice').disabled=false;
  const chosen=new URLSearchParams(location.search).get('obra');show(Math.max(0,works.findIndex(work=>work.id===chosen)));
}catch(error){$('reference-status').textContent=String(error.message||error);}
