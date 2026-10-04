import type { StreetController } from './street-scene';
import { mountQuickLook } from './quick-look';
import { transitionTo } from './transitions';

const projects = [
  {id:'sarkar',title:'Sarkar',kind:'Fragrance experience',description:'Turn the bottle, lift the cap, and explore the product.',href:'/main/sarkar/'},
  {id:'solstice',title:'Solstice',kind:'Architectural storytelling',description:'A cinematic journey from the poolside to the rooms within.',href:'/main/solstice/'},
  {id:'maison-rostand',title:'Maison Rostand',kind:'Interactive restaurant menu',description:'An illustrated menu with turning pages and a movable magnifying glass.',href:'/main/menu/'},
  {id:'labverse',title:'LabVerse',kind:'Interactive laboratory',description:'Look closer at the equipment in an explorable laboratory.',href:'/main/lab/'},
];
const stage=document.querySelector<HTMLElement>('#street-stage')!;
const title=document.querySelector<HTMLElement>('#project-title')!;
const kind=document.querySelector<HTMLElement>('#project-kind')!;
const description=document.querySelector<HTMLElement>('#project-description')!;
const open=document.querySelector<HTMLAnchorElement>('#project-open')!;
const status=document.querySelector<HTMLElement>('#street-status')!;
const buttons=[...document.querySelectorAll<HTMLButtonElement>('[data-project]')];
let selected=-1, controller:StreetController|undefined, failed=false;

// The quick look reads the street's own camera, so it can sit on the sign.
const quickLook=mountQuickLook({
  onStepInside(project,origin){stepInside(projects.findIndex(p=>p.id===project.id),origin);},
});

// The way in, from the card's button or from a second tap on a sign: the camera
// pushes towards the billboard while the iris opens over it, so the handoff
// comes out of the street instead of covering a frozen frame of it.
function stepInside(index:number,origin:{x:number;y:number}){
  const project=projects[index];
  if(!project)return;
  controller?.pushIn(index);
  transitionTo(project.href,project.title,project.kind,origin);
}

function select(index:number,instant=false,writeHash=true){
  selected=index;
  const project=projects[index];
  title.textContent=project?.title??'After hours';
  kind.textContent=project?.kind??'Websites & interactive experiences';
  description.textContent=project?.description??'Drag the street or choose a project.';
  open.hidden=!project;
  if(project){open.href=project.href;open.setAttribute('aria-label',`View ${project.title}`);}
  buttons.forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
  document.body.dataset.project=index<0?'overview':projects[index].id;
  controller?.select(index,instant);
  // Choosing a project raises its card, however it was chosen — pointer, picker,
  // keyboard or a link with a fragment. Returning to the street puts it away.
  if(project) quickLook.show(project,()=>controller?.anchor(index));
  else quickLook.hide();
  if(writeHash) history.replaceState(null,'',project?`#${project.id}`:location.pathname);
}
function step(direction:number,instant=false){select(selected<0?(direction>0?0:3):(selected+direction+4)%4,instant);}
buttons.forEach((b,i)=>b.addEventListener('click',e=>select(i,(e as MouseEvent).detail===0)));
document.querySelector('#project-prev')!.addEventListener('click',e=>step(-1,(e as MouseEvent).detail===0));
document.querySelector('#project-next')!.addEventListener('click',e=>step(1,(e as MouseEvent).detail===0));
document.querySelector('#street-overview')!.addEventListener('click',e=>select(-1,(e as MouseEvent).detail===0));
window.addEventListener('keydown',e=>{
  if(e.altKey||e.ctrlKey||e.metaKey||/INPUT|TEXTAREA|SELECT/.test((e.target as HTMLElement).tagName))return;
  if(e.key==='ArrowRight'||e.key==='ArrowLeft'){e.preventDefault();step(e.key==='ArrowRight'?1:-1,true);buttons[selected].focus({preventScroll:true});}
  if(e.key==='Escape'){select(-1,true);document.querySelector<HTMLButtonElement>('#street-overview')!.focus({preventScroll:true});}
});
function readHash(){let id=location.hash.slice(1);try{id=decodeURIComponent(id);}catch{}select(projects.findIndex(p=>p.id===id),true,false);}
window.addEventListener('hashchange',readHash);readHash();

let gesture:{x:number;y:number;id:number;moved:boolean}|null=null;
stage.addEventListener('pointerdown',e=>{
  if(e.button!==0)return;
  gesture={x:e.clientX,y:e.clientY,id:e.pointerId,moved:false};
  stage.setPointerCapture(e.pointerId);
});
stage.addEventListener('pointermove',e=>{
  if(!gesture)return;
  const dx=e.clientX-gesture.x,dy=e.clientY-gesture.y;
  if(Math.abs(dy)>Math.abs(dx)&&Math.abs(dy)>16){endGesture(e,true);return;}
  if(Math.abs(dx)>8){gesture.moved=true;stage.classList.add('is-dragging');controller?.drag(Math.max(-1,Math.min(1,dx/stage.clientWidth)));}
});
function endGesture(e:PointerEvent,cancel=false){
  const g=gesture;gesture=null;stage.classList.remove('is-dragging');
  if(stage.hasPointerCapture(e.pointerId))stage.releasePointerCapture(e.pointerId);
  if(!g)return;
  if(cancel){controller?.select(selected);return;}
  const dx=e.clientX-g.x;
  if(g.moved){if(Math.abs(dx)>45)step(dx<0?1:-1);else controller?.select(selected);}
  else {
    const hit=controller?.pick(e.clientX,e.clientY);
    if(hit!==undefined){
      // A tap on a sign brings it forward and raises its card. A second tap on
      // the sign already in front of you is the way in; if the card was closed,
      // the tap brings it back rather than taking you somewhere unasked.
      if(hit!==selected) select(hit);
      else if(quickLook.isOpen()) stepInside(hit,{x:e.clientX,y:e.clientY});
      else quickLook.show(projects[hit],()=>controller?.anchor(hit));
    }
  }
}
stage.addEventListener('pointerup',e=>endGesture(e));stage.addEventListener('pointercancel',e=>endGesture(e,true));

function showFallback(){
  failed=true;controller=undefined;document.body.classList.remove('scene-ready');
  status.textContent='Street preview. Choose a project to explore.';
}
import('./street-scene').then(async({createStreet})=>{
  controller=await createStreet(document.querySelector<HTMLCanvasElement>('#street-canvas')!,showFallback);
  if(failed){controller=undefined;return;}
  // Re-run the selection now that there is a camera to frame it and a sign for
  // the card to sit on: a link with a fragment is read before the scene lands.
  select(selected,true,false);status.textContent='';
  document.body.classList.add('scene-ready');
}).catch(showFallback);
