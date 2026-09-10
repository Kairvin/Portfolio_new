import * as THREE from 'three';
import { GLTFLoader } from './vendor/loaders/GLTFLoader.js';
import { DRACOLoader } from './vendor/loaders/DRACOLoader.js';
import { RoomEnvironment } from './vendor/environments/RoomEnvironment.js';

const url=f=>new URL(`./assets/${f}`,import.meta.url).href;
const reduced=()=>window.portfolioMotion?.()??matchMedia('(prefers-reduced-motion: reduce)').matches;
function makeRenderer(host,background=null){
 const renderer=new THREE.WebGLRenderer({alpha:background===null,antialias:true,powerPreference:'low-power'});
 renderer.setPixelRatio(Math.min(devicePixelRatio,1.6));renderer.setSize(host.clientWidth,host.clientHeight);renderer.outputColorSpace=THREE.SRGBColorSpace;renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.15;
 host.append(renderer.domElement);const scene=new THREE.Scene();if(background)scene.background=new THREE.Color(background);
 const pmrem=new THREE.PMREMGenerator(renderer),room=new RoomEnvironment();const env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();
 scene.add(new THREE.HemisphereLight(0xffffff,0x909d98,2.2));const key=new THREE.DirectionalLight(0xfff7e6,3);key.position.set(-5,8,10);scene.add(key);
 const fill=new THREE.DirectionalLight(0xc5dcff,2.2);fill.position.set(6,2,3);scene.add(fill);
 return {renderer,scene,env};
}
async function loadModel(file){
 const draco=new DRACOLoader();draco.setDecoderPath(new URL('./vendor/draco/',import.meta.url).href);draco.setWorkerLimit(1);
 const loader=new GLTFLoader();loader.setDRACOLoader(draco);
 try{const result=await loader.loadAsync(url(file));return result.scene;}finally{draco.dispose();}
}
function normalize(object){
 const bounds=new THREE.Box3().setFromObject(object),size=bounds.getSize(new THREE.Vector3()),center=bounds.getCenter(new THREE.Vector3());
 const root=new THREE.Group();object.position.sub(center);root.add(object);root.userData.nativeSize=size;root.userData.maxSize=Math.max(size.x,size.y,size.z);return root;
}
function shadowTexture(){const c=document.createElement('canvas');c.width=c.height=128;const ctx=c.getContext('2d'),g=ctx.createRadialGradient(64,64,0,64,64,64);g.addColorStop(0,'rgba(34,49,39,0.18)');g.addColorStop(.5,'rgba(34,49,39,0.08)');g.addColorStop(1,'rgba(34,49,39,0)');ctx.fillStyle=g;ctx.fillRect(0,0,128,128);return new THREE.CanvasTexture(c);}
async function picture(file,ratio,frame=true){
 const texture=await new THREE.TextureLoader().loadAsync(url(file));texture.colorSpace=THREE.SRGBColorSpace;
 const root=new THREE.Group(),plane=new THREE.Mesh(new THREE.PlaneGeometry(ratio,1),new THREE.MeshBasicMaterial({map:texture,transparent:true,side:THREE.DoubleSide,toneMapped:false}));plane.position.z=.04;root.add(plane);
 if(frame){const back=new THREE.Mesh(new THREE.BoxGeometry(ratio+.035,1.035,.065),new THREE.MeshStandardMaterial({color:0xe7ece9,roughness:.35,metalness:.25}));root.add(back);}
 root.userData.maxSize=1;return root;
}
function disposeScene(scene){const disposed=new Set();scene.traverse(o=>{o.geometry?.dispose();const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats){if(!m)continue;for(const value of Object.values(m)){if(value?.isTexture&&!disposed.has(value)){value.dispose();disposed.add(value);}}m.dispose();}});}

export async function createHero(host,onOpen){
 const {renderer,scene,env}=makeRenderer(host);const camera=new THREE.PerspectiveCamera(32,host.clientWidth/host.clientHeight,.1,100);camera.position.set(0,0,20);
 const items=[],shadowMap=shadowTexture(),raycaster=new THREE.Raycaster(),pointer=new THREE.Vector2(0,0);let frame=0,remaining=0,visible=true,targetX=0,targetY=0,px=0,py=0,hovered=null;
 const specs=[
  {id:'sarkar',load:()=>loadModel('bottle.glb').then(normalize),x:.66,y:.43,h:.43,rx:.05,ry:-.24,rz:-.2,mobile:{x:.76,y:.535,h:.28,rz:-.18}},
  {id:'solstice',load:()=>picture('villa.jpg',16/9),x:.8,y:.71,h:.205,rx:.04,ry:-.3,rz:.13,mobile:{x:.4,y:.69,h:.14,rz:.1}},
  {id:'namarupa',load:()=>picture('app-1.png',1080/1920),x:.465,y:.705,h:.32,rx:.12,ry:.25,rz:.16,mobile:{x:.29,y:.51,h:.2,rz:.14}},
  {id:'labverse',load:()=>loadModel('stereo-microscope.glb').then(normalize),x:.875,y:.285,h:.19,rx:.12,ry:-.6,rz:-.13,mobile:{x:.91,y:.25,h:0,rz:0}}
 ];
 const results=await Promise.allSettled(specs.map(async spec=>{
  const object=await spec.load();object.userData.project=spec.id;object.traverse(o=>o.userData.project=spec.id);scene.add(object);
  const shadow=new THREE.Mesh(new THREE.PlaneGeometry(1,1),new THREE.MeshBasicMaterial({map:shadowMap,transparent:true,depthWrite:false,opacity:.6}));shadow.position.z=-1;scene.add(shadow);items.push({spec,object,shadow});
 }));
 if(!items.some(i=>i.spec.id==='sarkar')){disposeScene(scene);renderer.dispose();renderer.domElement.remove();env.dispose();throw new Error('Main model unavailable');}
 for(let i=0;i<results.length;i++){if(results[i].status==='rejected')document.querySelector(`.${specs[i].id==='sarkar'?'bottle':specs[i].id==='solstice'?'villa':specs[i].id==='namarupa'?'app':'lab'}-label`)?.setAttribute('hidden','');}
 function layout(){
  const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();const vh=2*Math.tan(THREE.MathUtils.degToRad(16))*20,vw=vh*w/h;
  for(const item of items){const s=w<=700?{...item.spec,...item.spec.mobile}:item.spec;item.layout=s;const size=vh*s.h;item.object.scale.setScalar(size/item.object.userData.maxSize);item.object.position.set((s.x-.5)*vw,(.5-s.y)*vh,0);item.object.rotation.set(s.rx,s.ry,s.rz);item.object.visible=s.h>0;item.shadow.visible=s.h>0;item.shadow.position.set((s.x-.5)*vw,(.5-s.y)*vh-size*.54,-1);item.shadow.scale.set(size*1.3,size*.32,1);}
  request();
 }
 function request(){remaining=45;if(!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw);}
 function draw(){frame=0;if(!visible||document.hidden)return;px+=(targetX-px)*.09;py+=(targetY-py)*.09;
  for(const {object,spec,layout:s} of items){const motion=!reduced()&&innerWidth>700;object.rotation.y=s.ry+(motion?px*.11:0)+(hovered===spec.id?.08:0);object.rotation.x=s.rx+(motion?py*.055:0);object.rotation.z=s.rz;}
  renderer.render(scene,camera);if(remaining-->0)frame=requestAnimationFrame(draw);
 }
 const move=e=>{if(e.pointerType==='touch')return;const r=host.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);targetX=pointer.x;targetY=pointer.y;raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(items.filter(i=>i.object.visible).map(i=>i.object),true)[0];hovered=hit?.object.userData.project??null;host.style.cursor=hovered?'pointer':'default';request();};
 const click=e=>{const r=host.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-((e.clientY-r.top)/r.height)*2+1);raycaster.setFromCamera(pointer,camera);const hit=raycaster.intersectObjects(items.filter(i=>i.object.visible).map(i=>i.object),true)[0];if(hit?.object.userData.project)onOpen(hit.object.userData.project);};
 host.addEventListener('pointermove',move);host.addEventListener('click',click);host.addEventListener('pointerleave',()=>{targetX=targetY=0;hovered=null;request();});
 const resize=new ResizeObserver(layout);resize.observe(host);const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)request();});observer.observe(host);
 document.addEventListener('visibilitychange',request);window.addEventListener('portfolio-motion',request);layout();renderer.render(scene,camera);
 renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();document.querySelector('.hero').classList.remove('scene-ready');document.querySelector('.hero').classList.add('scene-failed');});
 return ()=>{cancelAnimationFrame(frame);resize.disconnect();observer.disconnect();disposeScene(scene);env.dispose();renderer.dispose();renderer.domElement.remove();};
}

export async function createViewer(host,type,options={}){
 const {renderer,scene,env}=makeRenderer(host);const camera=new THREE.PerspectiveCamera(35,host.clientWidth/host.clientHeight,.1,100);camera.position.set(0,.3,10);
 let object,disposed=false,frame=0,visible=true,dragging=false,lastX=0,lastY=0,rotX=0,rotY=0,cap=null,capBase=0,capTarget=0,remaining=0;
 try{
  if(type==='landings'){
   const map=await new THREE.TextureLoader().loadAsync(url('earth.webp'));map.colorSpace=THREE.SRGBColorSpace;object=new THREE.Group();object.add(new THREE.Mesh(new THREE.SphereGeometry(2.1,64,48),new THREE.MeshStandardMaterial({map,roughness:.86})));rotY=-1.2;
  }else{
   const raw=await loadModel(type==='sarkar'?'bottle.glb':type==='labverse'?'stereo-microscope.glb':'meadow.glb');object=normalize(raw);const bounds=object.userData.nativeSize;
   const maxSize=object.userData.maxSize;object.scale.setScalar((type==='meadow'?5.2:type==='labverse'?4:4.9)/maxSize);
   if(type==='sarkar'){cap=raw.getObjectByName('Bottle_Lid');capBase=cap?.position.y??0;rotY=-.2;}
   if(type==='labverse'){rotY=-.55;rotX=.13;}
   if(type==='meadow'){rotX=.55;rotY=-.25;camera.position.set(0,.1,10);}
  }
 }catch(error){disposeScene(scene);env.dispose();renderer.dispose();renderer.domElement.remove();throw error;}
 scene.add(object);object.rotation.set(rotX,rotY,0);
 function draw(){frame=0;if(disposed||!visible||document.hidden)return;object.rotation.x=rotX;object.rotation.y=rotY;if(cap){const target=capBase+capTarget;cap.position.y=reduced()?target:THREE.MathUtils.lerp(cap.position.y,target,.13);}renderer.render(scene,camera);if(remaining-->0)frame=requestAnimationFrame(draw);}
 function request(){remaining=45;if(!disposed&&!frame&&visible&&!document.hidden)frame=requestAnimationFrame(draw);}
 function resize(){if(disposed)return;const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.position.z=type==='meadow'?Math.max(10,8/camera.aspect):Math.max(10,5.4/camera.aspect);camera.updateProjectionMatrix();request();}
 const down=e=>{if(options.preview)return;dragging=true;lastX=e.clientX;lastY=e.clientY;host.setPointerCapture(e.pointerId);host.style.cursor='grabbing';};
 const move=e=>{if(!dragging)return;rotY+=(e.clientX-lastX)*.008;rotX=THREE.MathUtils.clamp(rotX+(e.clientY-lastY)*.004,-.8,.8);lastX=e.clientX;lastY=e.clientY;request();};
 const up=()=>{dragging=false;host.style.cursor='grab';};
 if(!options.preview){host.style.cursor='grab';host.addEventListener('pointerdown',down);host.addEventListener('pointermove',move);host.addEventListener('pointerup',up);host.addEventListener('pointercancel',up);}
 const turnLeft=()=>{rotY-=.35;request();},turnRight=()=>{rotY+=.35;request();};
 const toggle=()=>{capTarget=capTarget?0:2.2;options.cap.setAttribute('aria-pressed',String(capTarget>0));options.cap.textContent=capTarget?'Close the cap':'Lift the cap';request();};
 const reset=()=>{rotX=0;rotY=-.2;capTarget=0;if(options.cap){options.cap.setAttribute('aria-pressed','false');options.cap.textContent='Lift the cap';}request();};
 options.left?.addEventListener('click',turnLeft);options.right?.addEventListener('click',turnRight);options.cap?.addEventListener('click',toggle);options.reset?.addEventListener('click',reset);
 const observer=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)request();});observer.observe(host);const resizer=new ResizeObserver(resize);resizer.observe(host);document.addEventListener('visibilitychange',request);window.addEventListener('portfolio-motion',request);resize();renderer.render(scene,camera);options.onReady?.();
 return ()=>{disposed=true;cancelAnimationFrame(frame);resizer.disconnect();observer.disconnect();document.removeEventListener('visibilitychange',request);window.removeEventListener('portfolio-motion',request);host.removeEventListener('pointerdown',down);host.removeEventListener('pointermove',move);host.removeEventListener('pointerup',up);host.removeEventListener('pointercancel',up);options.left?.removeEventListener('click',turnLeft);options.right?.removeEventListener('click',turnRight);options.cap?.removeEventListener('click',toggle);options.reset?.removeEventListener('click',reset);disposeScene(scene);env.dispose();renderer.dispose();renderer.domElement.remove();};
}
