import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import {collection} from './collection.js';
import {profile} from './profile';
const tau=Math.PI*2;
const material=(color:number,roughness=.4,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
export async function startGallery(host:HTMLElement){
 const isCollection=host.id==='gallery',mobile=matchMedia('(max-width:767px)').matches;
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'high-performance'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.5:2));renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=.95;
 renderer.shadowMap.enabled=!mobile;renderer.shadowMap.type=T.PCFSoftShadowMap;renderer.setClearColor(0x050505,0);host.append(renderer.domElement);
 const scene=new T.Scene(),camera=new T.PerspectiveCamera(34,1,.1,80);
 const room=new RoomEnvironment(),pmrem=new T.PMREMGenerator(renderer),env=pmrem.fromScene(room,.04);scene.environment=env.texture;scene.environmentIntensity=.65;pmrem.dispose();room.dispose();
 scene.add(new T.HemisphereLight(0xf4eee6,0x21121b,.8));
 const key=new T.DirectionalLight(0xfff4e7,3.1);key.position.set(-4,8,7);key.castShadow=!mobile;key.shadow.mapSize.set(2048,2048);key.shadow.camera.left=-8;key.shadow.camera.right=8;key.shadow.camera.top=7;key.shadow.camera.bottom=-7;key.shadow.normalBias=.02;key.shadow.bias=-.0002;scene.add(key);
 const fill=new T.DirectionalLight(0xd5e4ff,1.15);fill.position.set(5,3,6);scene.add(fill);
 const edge=new T.DirectionalLight(0xd54d6c,.9);edge.position.set(2,5,-6);scene.add(edge);
 const draco=new DRACOLoader();draco.setDecoderPath('/vendor/draco/');draco.setWorkerLimit(2);const loader=new GLTFLoader();loader.setDRACOLoader(draco);
 const textures:T.Texture[]=[];const textureLoader=new T.TextureLoader();
 async function texture(url:string){const t=await textureLoader.loadAsync(url);t.colorSpace=T.SRGBColorSpace;t.anisotropy=renderer.capabilities.getMaxAnisotropy();textures.push(t);return t}
 const models=new Map<string,T.Group>(),lifts=new Map<string,{y:number,v:number}>();const spinGroup=new T.Group();scene.add(spinGroup);
 function rounded(w:number,h:number,d:number,r:number,m:T.Material){return new T.Mesh(new RoundedBoxGeometry(w,h,d,4,r),m)}
 async function phone(){
  const g=new T.Group(),body=rounded(1.18,2.42,.12,.13,material(0x212026,.24,.9));body.position.y=1.21;g.add(body);
  const glass=rounded(1.08,2.29,.016,.1,material(0x101016,.16,.15));glass.position.set(0,1.21,.073);g.add(glass);
  if(profile.phoneImages.length){const t=await texture(profile.phoneImages[0]);const face=new T.Mesh(new T.PlaneGeometry(1.04,2.23),new T.MeshBasicMaterial({map:t}));face.position.set(0,1.21,.085);g.add(face);g.userData.screen=face}
  else{const icon=new T.Mesh(new T.PlaneGeometry(.55,.55),new T.MeshBasicMaterial({map:await texture('/assets/namarupa-icon.png')}));icon.position.set(0,1.37,.088);g.add(icon)}
  const island=rounded(.34,.07,.02,.03,material(0x030305,.35));island.position.set(0,2.23,.098);g.add(island);g.userData.height=2.42;return g;
 }
 async function menu(){
  const g=new T.Group(),paper=material(0xe4d5c0,.82),leather=material(0x341018,.48);
  const cover=rounded(2.5,1.14,.09,.03,leather);cover.position.y=.61;g.add(cover);
  const pages=rounded(2.44,1.1,.04,.015,paper);pages.position.set(0,.61,.06);g.add(pages);
  const spread=await texture('/assets/menu-spread.webp');spread.repeat.set(.897,.567);spread.offset.set(.051,.22);const face=new T.Mesh(new T.PlaneGeometry(2.42,1.08),new T.MeshStandardMaterial({map:spread,roughness:.8}));face.position.set(0,.61,.091);g.add(face);g.userData.height=1.2;return g;
 }
 async function model(id:string){
  let g:T.Group;
  if(id==='namarupa')g=await phone();else if(id==='rouge')g=await menu();else{
   const p=collection.find(x=>x.id===id)!;const raw=(await loader.loadAsync('/assets/'+p.model)).scene;
   const b=new T.Box3().setFromObject(raw),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   raw.position.sub(center);raw.position.y+=size.y/2;
   g=new T.Group();g.add(raw);const target=id==='sarkar'?2.65:id==='solstice'?3.45:2.15;const scale=target/(id==='solstice'?Math.max(size.x,size.z):size.y);g.scale.setScalar(scale);g.userData.baseScale=scale;g.userData.height=size.y*scale;
  }
  g.userData.baseScale??=1;g.userData.id=id;
  g.traverse(o=>{o.userData.project=id;if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(m instanceof T.MeshPhysicalMaterial&&m.name.includes('Physical pool water')){m.color.set(0x73b1b9);m.transmission=.5;m.thickness=.4;m.roughness=.17;m.attenuationColor.set(0x327d8a);m.attenuationDistance=1.2;}for(const val of Object.values(m))if(val instanceof T.Texture)val.anisotropy=renderer.capabilities.getMaxAnisotropy();}}});
  models.set(id,g);lifts.set(id,{y:0,v:0});scene.add(g);return g;
 }
 const platformTop=-1.55;
 if(isCollection){
  const plinth=new T.Mesh(new T.CylinderGeometry(4.75,4.78,.35,128),new T.MeshPhysicalMaterial({color:0x30000a,metalness:.12,roughness:.47,clearcoat:.14,clearcoatRoughness:.38}));plinth.position.y=platformTop-.175;plinth.receiveShadow=true;spinGroup.add(plinth);
  const rim=new T.Mesh(new T.TorusGeometry(4.71,.013,8,160),material(0xb96876,.34,.65));rim.rotation.x=Math.PI/2;rim.position.y=platformTop+.015;spinGroup.add(rim);
  // Subtle radial inlays make the rotation readable even between the objects.
  for(let i=0;i<5;i++){const mark=new T.Mesh(new T.BoxGeometry(.025,.012,.35),material(0xa05061,.5,.35));const a=i*tau/5;mark.position.set(Math.sin(a)*4.42,platformTop+.01,Math.cos(a)*4.42);mark.rotation.y=a;spinGroup.add(mark)}
 }
 let hovered='',focused='',dragging=false,pointerInside=false,disposed=false,visible=true,angle=.2,angularVelocity=0,lastX=0,dragDistance=0,targetTurn=0,turn=0,capOpen=false,capLift=0,lastTime=0,raf=0,slow=0,introScale=1,introY=0;
 const pointer=new T.Vector2(10,10),ray=new T.Raycaster();const offsets:Record<string,number>={sarkar:0,solstice:tau/5,rouge:tau*2/5,namarupa:tau*3/5,labverse:tau*4/5};
 const info=document.querySelector<HTMLElement>('.project-peek');
 function setHover(id:string){if(hovered===id)return;hovered=id;host.classList.toggle('is-hovering',!!id);const p=collection.find(x=>x.id===id);info?.classList.toggle('active',!!p);
  if(info){info.querySelector('.peek-kind')!.textContent=p?.kind||'A collection to explore';info.querySelector('.peek-title')!.textContent=p?.title||'Take a closer look.';info.querySelector('.peek-description')!.textContent=p?.description||(mobile?'Drag the platform to explore. Tap any object or project name to enter.':'Hover over an object to discover it. Select it to step inside the project.')}
  document.querySelectorAll<HTMLElement>('[data-project-link]').forEach(a=>a.classList.toggle('is-active',a.dataset.projectLink===id));
 }
 function hit(){ray.setFromCamera(pointer,camera);const intersections=ray.intersectObjects(Array.from(models.values()),true);return intersections[0]?.object.userData.project||''}
 function updatePointer(e:PointerEvent){const r=renderer.domElement.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1)}
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{if(dragging||e.button!==0)return;dragging=true;lastX=e.clientX;dragDistance=0;angularVelocity=0;updatePointer(e);canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{updatePointer(e);pointerInside=true;if(dragging){const delta=e.clientX-lastX;dragDistance+=Math.abs(delta);if(isCollection){angle+=delta*.005;angularVelocity=delta*.04}else targetTurn+=delta*.008;lastX=e.clientX}else if(e.pointerType==='mouse'&&isCollection)setHover(hit())});
 canvas.addEventListener('pointerup',e=>{if(!dragging)return;dragging=false;updatePointer(e);if(dragDistance<6&&isCollection){const id=hit();if(id)dispatchEvent(new CustomEvent('portfolio-open',{detail:id}))}if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId);if(e.pointerType!=='mouse'){pointerInside=false;setHover(focused)}});
 canvas.addEventListener('pointercancel',()=>{dragging=false;angularVelocity=0;pointerInside=false;setHover(focused)});
 canvas.addEventListener('pointerleave',()=>{pointerInside=false;if(!dragging)setHover(focused)});
 for(const link of document.querySelectorAll<HTMLElement>('[data-project-link]')){
  const activate=()=>{focused=link.dataset.projectLink!;setHover(focused)},deactivate=()=>{focused='';setHover('')};
  link.addEventListener('focus',activate);link.addEventListener('blur',deactivate);link.addEventListener('pointerenter',e=>{if(e.pointerType==='mouse')activate()});link.addEventListener('pointerleave',deactivate);
 }
 const onTurn=(e:Event)=>{targetTurn+=(e as CustomEvent).detail};const onCap=(e:Event)=>{capOpen=(e as CustomEvent).detail};
 document.addEventListener('portfolio-turn',onTurn);document.addEventListener('portfolio-cap',onCap);
 document.addEventListener('portfolio-screen',async e=>{const index=(e as CustomEvent).detail;const screen=models.get('namarupa')?.userData.screen as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|undefined;if(screen&&profile.phoneImages[index]){screen.material.map=await texture(profile.phoneImages[index]);screen.material.needsUpdate=true}});
 function resize(){const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;
  if(isCollection){camera.position.set(0,5.8,Math.max(14.8,15/camera.aspect));camera.lookAt(0,-.2,0)}else{camera.position.set(0,1.75,Math.max(6.8,4.3/camera.aspect));camera.lookAt(0,1.25,0)}camera.updateProjectionMatrix();
 }
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize();
 const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start()});intersection.observe(host);
 const capPositions=new WeakMap<T.Object3D,number>();
 function draw(time:number){raf=0;if(disposed||document.hidden||!visible)return;const dt=Math.min((time-lastTime)/1000||.016,.035);if(lastTime&&time-lastTime>34)slow++;else slow=Math.max(0,slow-1);lastTime=time;
  if(slow>100){renderer.setPixelRatio(1.5);renderer.shadowMap.enabled=false;slow=0}
  if(isCollection){if(!dragging){angle+=dt*(hovered?.024:.075)+angularVelocity*dt;angularVelocity*=Math.exp(-4*dt)}spinGroup.rotation.y=angle;
   for(const [id,g] of models){const a=angle+offsets[id],lift=lifts.get(id)!;const target=hovered===id?.28:0;const acceleration=100*(target-lift.y)-14*lift.v;lift.v+=acceleration*dt;lift.y+=lift.v*dt;
    g.position.set(Math.sin(a)*3.05,platformTop+.08+lift.y,Math.cos(a)*3.05);
    // Objects travel with the platform while their identifying faces stay legible.
    g.rotation.set(id==='rouge'?-.09:0,id==='solstice'?-.48+Math.sin(a)*.22:Math.sin(a)*.35,0);
   }
   if(pointerInside&&!dragging&&!focused&&matchMedia('(hover:hover)').matches)setHover(hit());
  }else{turn+=(targetTurn-turn)*(1-Math.exp(-12*dt));const g=models.get(host.dataset.scene!);if(g){const baseScale=g.userData.baseScale||1;g.scale.setScalar(baseScale*introScale);const ambientFloat=(mobile||matchMedia('(prefers-reduced-motion: reduce)').matches)?0:Math.sin(time*.0018)*.035;g.rotation.y=turn+(host.dataset.scene==='sarkar'?-.3:-.2);g.position.set(0,introY+ambientFloat,0);if(host.dataset.scene==='sarkar'){const cap=g.getObjectByName('Bottle_Lid');if(cap){if(!capPositions.has(cap))capPositions.set(cap,cap.position.y);capLift+=((capOpen?1:0)-capLift)*(1-Math.exp(-9*dt));cap.position.y=capPositions.get(cap)!+capLift*1.7}}}}
  renderer.render(scene,camera);raf=requestAnimationFrame(draw);
 }
 function start(){if(!raf&&!disposed&&!document.hidden){lastTime=0;raf=requestAnimationFrame(draw)}}
 document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else start()});
 start();
 const requested=isCollection?collection.map(p=>p.id):[host.dataset.scene!];const results=await Promise.allSettled(requested.map(model));
 draco.dispose();host.querySelector('.gallery-loading')?.remove();
 if(results.every(r=>r.status==='rejected')){host.querySelector<HTMLElement>('.gallery-fallback')?.removeAttribute('hidden');renderer.domElement.hidden=true;throw Error('Scene assets unavailable')}
 if(!isCollection){
  host.classList.add('scene-ready');
  const g=models.get(host.dataset.scene!);
  if(g&&!mobile&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
   introScale=0.82;introY=-0.32;targetTurn=0.42;
   const animState={scale:0.82,y:-0.32,turn:0.42};
   gsap.to(animState,{scale:1,y:0,turn:0,duration:1.3,ease:'power3.out',onUpdate(){introScale=animState.scale;introY=animState.y;targetTurn=animState.turn}});
  }
 }
 if(mobile){const hint=host.querySelector('.gallery-hint');if(hint)hint.textContent='Drag to explore · Tap to enter'}
 function dispose(){disposed=true;cancelAnimationFrame(raf);resizeObserver.disconnect();intersection.disconnect();document.removeEventListener('portfolio-turn',onTurn);document.removeEventListener('portfolio-cap',onCap);scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach(m=>{for(const v of Object.values(m))if(v instanceof T.Texture)v.dispose();m.dispose()})}});textures.forEach(t=>t.dispose());env.dispose();renderer.dispose()}
 addEventListener('pagehide',e=>{if(!e.persisted)dispose();else{cancelAnimationFrame(raf);raf=0}});addEventListener('pageshow',e=>{if(e.persisted)start()});
}
