import { projects, profile } from './projects.js';
const $ = s => document.querySelector(s);
const motionQuery=matchMedia('(prefers-reduced-motion: reduce)');
let reduce=motionQuery.matches, selected=null, viewerCleanup=null, detailGeneration=0, lastTrigger=null;
const dialog=$('#project-dialog');
const asset=name=>new URL(`./assets/${name}`,import.meta.url).href;
const featured=projects.slice(0,5);
$('#project-stories').innerHTML=featured.map((p,i)=>`<article class="project-story" id="${p.id}" aria-labelledby="title-${p.id}"><div class="story-inner"><div class="project-copy"><p class="project-number">${String(i+1).padStart(2,'0')} / ${String(featured.length).padStart(2,'0')}</p><h2 class="project-title" id="title-${p.id}">${p.title}</h2><p class="project-subtitle">${p.category}</p><p class="project-description">${p.description}</p><button class="text-link" data-project="${p.id}">Explore project <span aria-hidden="true">↗</span></button><div class="project-tags">${p.tags.map(t=>`<span>${t}</span>`).join('')}</div></div><div class="project-stage stage-${p.id}"><div class="stage-word" aria-hidden="true">${p.word}</div><img class="stage-image" src="${asset(p.image)}" alt="${p.id==='namarupa'?'Namarupa app presentation showing the portrait selection screen':p.id==='labverse'?'An analytical balance model from LabVerse':p.id==='rouge'?'Original dish artwork from the ROUGE menu concept':p.id==='sarkar'?'The blue Sarkar Orion bottle model':'A rendered view of Solstice Villa'}" loading="lazy" decoding="async">${p.id==='rouge'?`<img class="cloud" src="${asset('cloud.png')}" alt="" loading="lazy">`:''}<span class="stage-caption">${p.caption}</span><button class="stage-open" data-project="${p.id}" aria-label="Explore ${p.title}">↗</button><div class="story-progress" aria-hidden="true"><span></span></div></div></div></article>`).join('');
$('#experiments').innerHTML=projects.slice(5).map(p=>`<button class="experiment" data-project="${p.id}"><div class="experiment-visual experiment-${p.id==='landings'?'earth':p.id}">${p.image?`<img src="${asset(p.image)}" alt="${p.id==='virat'?'Virat Kohli portrait from the independent concept':'Earth texture from the landing page experiment'}" loading="lazy">`:`<div id="meadow-preview" class="mini-scene" aria-hidden="true"></div><span class="botanical-fallback">A study in<br>growing things.</span>`}</div><div class="experiment-info"><h3 class="experiment-title">${p.title}</h3><span aria-hidden="true">↗</span></div><p>${p.short}</p></button>`).join('');
$('#year').textContent=new Date().getFullYear();
if(profile.email){$('#contact-action').innerHTML=`<a class="contact-button" href="mailto:${profile.email}">${profile.email} <span aria-hidden="true">↗</span></a>`;}
let graphicsPromise, ticking=false;
const villaCache=new Map();let villaRequested=-1;
function updateVilla(n,img){
 if(n===villaRequested)return;villaRequested=n;
 let pending=villaCache.get(n);
 if(!pending){pending=new Promise(resolve=>{const image=new Image();image.onload=()=>resolve(image.src);image.onerror=()=>resolve(null);image.src=asset(`villa/${String(n).padStart(2,'0')}.jpg`);});villaCache.set(n,pending);if(villaCache.size>12)villaCache.delete(villaCache.keys().next().value);}
 pending.then(src=>{if(src&&villaRequested===n)img.src=src;});
}
function graphics(){return graphicsPromise??=import('./scene.js');}
window.portfolioMotion=()=>reduce;
function setMotion(value){reduce=value;document.body.classList.toggle('reduce-motion',reduce);$('#motion-toggle').textContent=reduce?'Motion off':'Motion on';$('#motion-toggle').setAttribute('aria-pressed',String(reduce));document.documentElement.style.scrollBehavior=reduce?'auto':'smooth';window.dispatchEvent(new Event('portfolio-motion'));updateStories();}
setMotion(reduce);
$('#motion-toggle').addEventListener('click',()=>setMotion(!reduce));
motionQuery.addEventListener('change',e=>setMotion(e.matches));
function updateStories(){
 const mobile=innerWidth<=700;
 document.querySelectorAll('.project-story').forEach((el,i)=>{
  const rect=el.getBoundingClientRect();
  if(rect.bottom<0||rect.top>innerHeight)return;
  const t=Math.max(0,Math.min(1,(innerHeight*.5-rect.top)/(rect.height*.65)));
  const img=el.querySelector('.stage-image');
  if(i===1&&!reduce)updateVilla(Math.round(t*49),img);
  if(reduce||mobile){img.style.transform=i===3?'rotate(-8deg)':'none';}
  else if(i===0)img.style.transform=`translateY(${(1-t)*65}px) rotate(${-14+22*t}deg) scale(${.88+t*.12})`;
  else if(i===1)img.style.transform=`scale(${1.1-t*.1})`;
  else if(i===2)img.style.transform=`translateY(${(1-t)*100}px) rotate(${-6+t*6}deg)`;
  else if(i===3)img.style.transform=`translateY(${(1-t)*60}px) rotate(${-15+t*9}deg)`;
  else img.style.transform=`translateY(${(1-t)*45}px) scale(${.9+t*.1})`;
  el.querySelector('.story-progress span').style.transform=`scaleX(${t})`;
 });ticking=false;
}
addEventListener('scroll',()=>{if(!ticking){requestAnimationFrame(updateStories);ticking=true;}},{passive:true});
addEventListener('resize',updateStories);updateStories();

function cleanupViewer(){detailGeneration++;viewerCleanup?.();viewerCleanup=null;}
async function mountViewer(type,host,extra={}){
 const generation=detailGeneration;
 try{const g=await graphics();if(generation!==detailGeneration||!dialog.open)return;const clean=await g.createViewer(host,type,{...extra,onReady:()=>{if(generation===detailGeneration&&dialog.open)extra.onReady?.();}});if(generation!==detailGeneration||!dialog.open)clean();else viewerCleanup=clean;}
 catch(e){if(generation!==detailGeneration)return;const note=document.createElement('p');note.className='viewer-error';note.textContent='The interactive preview is unavailable on this device. The project details and available imagery remain accessible.';host.append(note);}
}
function still(name,alt){return `<img class="detail-still" src="${asset(name)}" alt="${alt}">`;}
function renderMedia(p){
 cleanupViewer();const media=$('#detail-media');media.replaceChildren();media.dataset.project=p.id;media.style.background=p.background;
 if(['sarkar','labverse'].includes(p.id)){
  media.innerHTML=still(p.image,`${p.title} project asset`)+`<div class="viewer-canvas" id="detail-canvas"></div><p class="viewer-hint">Drag to rotate. Explore every angle.</p><div class="viewer-keyboard"><button id="rotate-left" aria-label="Rotate object left">↶</button><button id="rotate-right" aria-label="Rotate object right">↷</button></div>${p.id==='sarkar'?'<div class="detail-controls"><button id="cap-toggle" aria-pressed="false">Lift the cap</button><button id="reset-object">Reset view</button></div>':''}`;
  mountViewer(p.id,$('#detail-canvas'),{left:$('#rotate-left'),right:$('#rotate-right'),cap:$('#cap-toggle'),reset:$('#reset-object'),onReady:()=>{media.querySelector('.detail-still')?.setAttribute('hidden','');}});
 }else if(p.id==='solstice'){
  media.innerHTML=still('villa/00.jpg','Solstice rendered walkthrough')+'<div class="detail-controls"><label for="villa-progress">Explore the residence</label><input id="villa-progress" type="range" min="0" max="49" value="0" aria-label="Walkthrough position"><span id="villa-position" aria-live="off">01 / 50</span></div>';
  const image=media.querySelector('img'),range=$('#villa-progress');let request=0;
  range.addEventListener('input',()=>{const n=Number(range.value);$('#villa-position').textContent=`${String(n+1).padStart(2,'0')} / 50`;const token=++request;const next=new Image();next.onload=()=>{if(request===token)image.src=next.src;};next.src=asset(`villa/${String(n).padStart(2,'0')}.jpg`);});
 }else if(p.id==='namarupa'){
  media.innerHTML=still('app-1.png','Namarupa app presentation, screen 1')+`<div class="detail-controls" role="group" aria-label="App screens">${[1,2,3,4,5].map(n=>`<button data-screen="${n}" aria-label="View app screen ${n}" aria-pressed="${n===1}">${n}</button>`).join('')}</div>`;
  media.querySelectorAll('[data-screen]').forEach(b=>b.addEventListener('click',()=>{media.querySelector('img').src=asset(`app-${b.dataset.screen}.png`);media.querySelector('img').alt=`Namarupa app presentation, screen ${b.dataset.screen}`;media.querySelectorAll('[data-screen]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}));
 }else if(p.id==='rouge'||p.id==='virat'){
  const isFood=p.id==='rouge',files=isFood?['dish.png','pasta.png']:['virat.png','virat-helmet.png'];
  media.innerHTML=still(files[0],isFood?'Original ROUGE dish artwork':'Virat Kohli concept portrait')+`<div class="detail-controls" role="group" aria-label="${isFood?'Featured dishes':'Portraits'}"><button data-variant="0" aria-pressed="true">${isFood?'First course':'Portrait one'}</button><button data-variant="1" aria-pressed="false">${isFood?'Second course':'Portrait two'}</button></div>`;
  media.querySelectorAll('[data-variant]').forEach(b=>b.addEventListener('click',()=>{media.querySelector('img').src=asset(files[Number(b.dataset.variant)]);media.querySelectorAll('[data-variant]').forEach(x=>x.setAttribute('aria-pressed',String(x===b)));}));
 }else{
  media.innerHTML=`<div class="viewer-canvas" id="detail-canvas"></div><p class="viewer-hint">Drag to rotate ${p.id==='meadow'?'the botanical study':'the globe'}.</p><div class="viewer-keyboard"><button id="rotate-left" aria-label="Rotate left">↶</button><button id="rotate-right" aria-label="Rotate right">↷</button></div>${p.id==='landings'?'<div class="detail-controls"><button id="earth-switch" aria-pressed="true">Earth</button><button id="winter-switch" aria-pressed="false">Winter</button></div>':''}`;
  mountViewer(p.id,$('#detail-canvas'),{left:$('#rotate-left'),right:$('#rotate-right')});
  if(p.id==='landings'){
   $('#winter-switch').addEventListener('click',()=>{cleanupViewer();$('#detail-canvas').innerHTML=still('winter.jpg','Mountain artwork from the winter landing page');$('#earth-switch').setAttribute('aria-pressed','false');$('#winter-switch').setAttribute('aria-pressed','true');media.querySelector('.viewer-hint').hidden=true;media.querySelector('.viewer-keyboard').hidden=true;});
   $('#earth-switch').addEventListener('click',()=>renderMedia(p));
  }
 }
}
function openProject(id,trigger){
 const p=projects.find(p=>p.id===id);if(!p)return;
 selected=p;lastTrigger=trigger??lastTrigger;
 $('#detail-title').textContent=p.title;$('#detail-category').textContent=p.category;$('#detail-status').textContent=p.id==='namarupa'?'Independent app project':'Independent project / concept';$('#detail-lead').textContent=p.lead;
 $('#detail-body').innerHTML=p.blocks.map(([title,copy])=>`<section class="detail-block"><h3>${title}</h3><p>${copy}</p></section>`).join('');
 const url=profile.projectUrls[p.id];if(url){const a=document.createElement('a');a.href=url;a.target='_blank';a.rel='noopener';a.className='text-link';a.textContent='Visit the full project ↗';$('#detail-body').append(a);}
 if(!dialog.open){dialog.showModal();document.body.classList.add('dialog-open');}
 dialog.scrollTop=0;renderMedia(p);history.replaceState(null,'',`#project/${id}`);$('#close-dialog').focus({preventScroll:true});
}
document.addEventListener('click',e=>{const button=e.target.closest('button[data-project]');if(button)openProject(button.dataset.project,button);});
window.addEventListener('portfolio-open',e=>openProject(e.detail));
function closeProject(){if(dialog.open)dialog.close();}
$('#close-dialog').addEventListener('click',closeProject);
$('#dialog-home').addEventListener('click',closeProject);
dialog.addEventListener('close',()=>{cleanupViewer();document.body.classList.remove('dialog-open');history.replaceState(null,'',`#${selected&&featured.includes(selected)?selected.id:'play'}`);lastTrigger?.focus({preventScroll:true});});
$('#next-project').addEventListener('click',()=>openProject(projects[(projects.indexOf(selected)+1)%projects.length].id));
function openFromHash(){const match=location.hash.match(/^#project\/(\w+)$/);if(match)openProject(match[1]);}
addEventListener('hashchange',openFromHash);openFromHash();
graphics().then(g=>g.createHero($('#hero-scene'),id=>openProject(id))).then(()=>$('.hero').classList.add('scene-ready')).catch(()=>$('.hero').classList.add('scene-failed'));
const meadow=$('#meadow-preview');let meadowLoaded=false;
const meadowObserver=new IntersectionObserver(async entries=>{if(!entries.some(e=>e.isIntersecting)||meadowLoaded)return;meadowLoaded=true;try{const g=await graphics();await g.createViewer(meadow,'meadow',{preview:true,onReady:()=>meadow.parentElement.querySelector('.botanical-fallback').hidden=true});}catch{}},{rootMargin:'150px'});meadowObserver.observe(meadow);
