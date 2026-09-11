import './style.css';
import {collection,projectPath} from './collection.js';
import {profile} from './profile';
const root=document.documentElement;
// The gallery is always animated; preferences from the retired toggle are ignored.
let navigating=false;
const destination=document.querySelector<HTMLElement>('#transition-destination');
export function navigateToProject(id:string){const p=collection.find(p=>p.id===id);if(p)navigate(projectPath(id),p.title)}
function navigate(path:string,title:string){
 if(navigating)return;navigating=true;
 if(destination)destination.textContent=title;
 root.classList.add('leaving');document.body.setAttribute('aria-busy','true');
 try{sessionStorage.setItem('portfolio-arrival',title)}catch{}
 // Cover the old scene while the browser starts fetching the destination.
 const link=document.createElement('link');link.rel='prefetch';link.href=path;document.head.append(link);
 setTimeout(()=>location.assign(path),200);
}
document.addEventListener('click',e=>{
 const a=(e.target as Element).closest<HTMLAnchorElement>('a[href]');if(!a||e.defaultPrevented||e.metaKey||e.ctrlKey||e.shiftKey||e.altKey||e.button!==0||a.target==='_blank'||a.hasAttribute('download'))return;
 const url=new URL(a.href,location.href);if(url.origin!==location.origin||url.hash||url.pathname===location.pathname)return;
 if(url.pathname==='/'||url.pathname.startsWith('/main/')){e.preventDefault();navigate(url.pathname,collection.find(p=>projectPath(p.id)===url.pathname)?.title||'The collection')}
});
addEventListener('portfolio-open',e=>navigateToProject((e as CustomEvent).detail));
addEventListener('pageshow',e=>{if(e.persisted){navigating=false;root.classList.remove('leaving','arriving');document.body.removeAttribute('aria-busy');try{sessionStorage.removeItem('portfolio-arrival')}catch{}}});
try{const title=sessionStorage.getItem('portfolio-arrival');if(title&&destination)destination.textContent=title}catch{}
for(const a of document.querySelectorAll<HTMLAnchorElement>('[data-email]')){if(profile.email){a.href='mailto:'+profile.email;a.hidden=false}}
const projectId=document.body.dataset.project;
if(projectId){const live=profile.projectUrls[projectId];if(live&&/^https:\/\//.test(live))document.querySelectorAll<HTMLAnchorElement>('[data-live]').forEach(a=>{a.href=live;a.hidden=false})}
const controls=document.querySelector('.detail-controls');
controls?.addEventListener('click',e=>{const b=(e.target as Element).closest<HTMLButtonElement>('button');if(!b)return;
 if(b.dataset.turn)document.dispatchEvent(new CustomEvent('portfolio-turn',{detail:Number(b.dataset.turn)}));
 if(b.hasAttribute('data-cap')){const open=b.getAttribute('aria-pressed')!=='true';b.setAttribute('aria-pressed',String(open));b.textContent=open?'Close cap':'Lift cap';document.dispatchEvent(new CustomEvent('portfolio-cap',{detail:open}))}
 if(b.dataset.screen){document.dispatchEvent(new CustomEvent('portfolio-screen',{detail:Number(b.dataset.screen)}));controls.querySelectorAll('[data-screen]').forEach(el=>el.setAttribute('aria-pressed',String(el===b)))}
});
let frameRequest=0;const frames=new Map<number,HTMLImageElement>();
const slider=document.querySelector<HTMLInputElement>('#walkthrough');
slider?.addEventListener('input',()=>{const n=Number(slider.value),request=++frameRequest;const show=()=>{if(request===frameRequest){document.querySelector<HTMLImageElement>('.detail-preview .poster')!.src=frames.get(n)!.src;const output=document.querySelector('output');if(output)output.textContent=`${Math.round(n/49*100)}%`}};
 if(frames.get(n)?.complete){show();return}const img=new Image();frames.set(n,img);img.onload=show;img.src='/assets/villa/'+String(n).padStart(2,'0')+'.jpg';if(frames.size>15)frames.delete(frames.keys().next().value!);
});
const sceneHost=document.querySelector<HTMLElement>('#gallery, .detail-preview[data-scene]');
const sceneReady=sceneHost?import('./gallery').then(m=>m.startGallery(sceneHost)).catch(()=>{sceneHost.querySelector('.gallery-loading')?.remove();const fallback=sceneHost.querySelector<HTMLElement>('.gallery-fallback');if(fallback)fallback.hidden=false;sceneHost.classList.add('scene-failed')}):Promise.resolve();
const menu=document.querySelector<HTMLIFrameElement>('.menu-preview');
const imagesReady=Promise.allSettled(Array.from(document.querySelectorAll<HTMLImageElement>('.detail-preview .poster')).map(img=>img.decode()));
const menuReady=menu?new Promise<void>(resolve=>{if(menu.contentDocument?.readyState==='complete')resolve();else menu.addEventListener('load',()=>resolve(),{once:true})}):Promise.resolve();
Promise.race([Promise.allSettled([sceneReady,menuReady,imagesReady,document.fonts.ready]),new Promise(resolve=>setTimeout(resolve,10000))]).then(()=>{
 root.classList.remove('arriving');document.body.removeAttribute('aria-busy');try{sessionStorage.removeItem('portfolio-arrival')}catch{}
});
// If a navigation is cancelled or restored, the cover must not trap the visitor.
addEventListener('pagehide',()=>{navigating=false});
