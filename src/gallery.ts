import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
const clamp=T.MathUtils.clamp;
const texLoader=new T.TextureLoader();
function tex(name:string){const t=texLoader.load('/assets/'+name);t.colorSpace=T.SRGBColorSpace;return t}
function mat(color:number,metalness=.1,roughness=.4){return new T.MeshStandardMaterial({color,metalness,roughness})}
function box(w:number,h:number,d:number,m:T.Material,x=0,y=0,z=0){const mesh=new T.Mesh(new T.BoxGeometry(w,h,d),m);mesh.position.set(x,y,z);return mesh}
function villa(){const g=new T.Group();const plaster=mat(0xdad7cf),glass=mat(0x27393c,.65,.15),wood=mat(0x896447),stone=mat(0x999488);g.add(box(4,.16,2.6,stone,0,-1.1,0),box(3.5,.13,2.1,plaster,0,-.9,0),box(3.5,.13,2.1,plaster,0,.25,0),box(3.5,.14,2.1,plaster,0,1.3,0));for(const x of [-1.68,1.68])g.add(box(.14,2.2,2,plaster,x,.2,0));g.add(box(3.1,2.1,.12,glass,0,.2,.8));for(let x=-1.4;x<1.6;x+=.55)g.add(box(.035,2.1,.12,wood,x,.2,.89));for(let x=.1;x<1.7;x+=.12)g.add(box(.04,1.05,.14,wood,x,.82,1.12));g.add(box(1.4,.04,.65,mat(0x477c8d,.4,.2),-.7,-.99,1.25));g.rotation.y=-.35;return g}
function phone(){const g=new T.Group();g.add(box(1.5,2.9,.14,mat(0x19191a,.65,.2)));const face=new T.Mesh(new T.PlaneGeometry(1.38,2.67),new T.MeshBasicMaterial({map:tex('app-1.webp')}));face.position.z=.08;g.add(face);g.userData.screen=face;return g}
function menu(){const g=new T.Group(),paper=mat(0x210711,.25,.38);const c=document.createElement('canvas');c.width=512;c.height=720;const cx=c.getContext('2d')!;cx.fillStyle='#580c1d';cx.fillRect(0,0,512,720);cx.textAlign='center';cx.fillStyle='#eadbd2';cx.font='54px Georgia';cx.fillText('ROUGE',256,260);cx.font='20px Georgia';cx.fillText('A menu with',256,420);cx.fillText('a little theatre.',256,456);const cover=new T.CanvasTexture(c);cover.colorSpace=T.SRGBColorSpace;const spine=new T.Group();spine.position.x=-.8;g.add(spine);spine.add(box(1.6,2.25,.05,paper,.8,0,0));const hinge=new T.Group();hinge.add(box(1.6,2.25,.05,mat(0x8a1024,.25,.3),.8,0,.055));spine.add(hinge);const title=new T.Mesh(new T.PlaneGeometry(1.58,2.23),new T.MeshBasicMaterial({map:cover}));title.position.set(.8,0,.083);hinge.add(title);g.userData.hinge=hinge;const dish=new T.Mesh(new T.PlaneGeometry(1.4,1.7),new T.MeshBasicMaterial({map:tex('dish.webp'),transparent:true}));dish.position.set(0,0,.04);g.add(dish);return g}
async function model(name:string){const draco=new DRACOLoader();draco.setDecoderPath('/vendor/draco/');draco.setWorkerLimit(1);const loader=new GLTFLoader();loader.setDRACOLoader(draco);try{const raw=(await loader.loadAsync('/assets/'+name)).scene;const b=new T.Box3().setFromObject(raw);const size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());raw.position.sub(center);const g=new T.Group();g.add(raw);g.scale.setScalar(3/Math.max(size.x,size.y,size.z));return g}finally{draco.dispose()}}
export async function startGallery(){
 const hosts=Array.from(document.querySelectorAll<HTMLElement>('.scene-host'));if(!hosts.length)return;
 const renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<768?1:1.5));renderer.setClearColor(0x050505,0);renderer.outputColorSpace=T.SRGBColorSpace;renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;
 const scene=new T.Scene();const pmrem=new T.PMREMGenerator(renderer),room=new RoomEnvironment();const env=pmrem.fromScene(room,.04);scene.environment=env.texture;room.dispose();pmrem.dispose();scene.add(new T.HemisphereLight(0xffeee5,0x270008,2));const key=new T.DirectionalLight(0xfff4ed,4);key.position.set(-4,6,8);scene.add(key);const rim=new T.DirectionalLight(0xb91c38,4);rim.position.set(5,3,-3);scene.add(rim);
 const camera=new T.PerspectiveCamera(32,1,.1,100);camera.position.set(0,.4,10);camera.lookAt(0,0,0);
 const objects=new Map<string,T.Group>();const pending=new Map<string,Promise<T.Group>>();let disposed=false;
 async function get(id:string):Promise<T.Group>{if(objects.has(id))return objects.get(id)!;if(pending.has(id))return pending.get(id)!;const task=(async()=>{let obj:T.Group;if(id==='solstice')obj=villa();else if(id==='namarupa')obj=phone();else if(id==='rouge')obj=menu();else if(id==='landings'){obj=new T.Group();obj.add(new T.Mesh(new T.SphereGeometry(1.7,48,32),new T.MeshStandardMaterial({map:tex('earth.webp'),roughness:.8})))}else obj=await model(id==='sarkar'?'bottle.glb':id==='labverse'?'stereo-microscope.glb':'meadow.glb');obj.userData.baseScale=obj.scale.x;obj.userData.id=id;obj.traverse(o=>o.userData.project=id);objects.set(id,obj);obj.visible=false;scene.add(obj);if(disposed)disposeObject(obj);return obj})();pending.set(id,task);try{return await task}finally{pending.delete(id)}}
 let active:HTMLElement|null=null,activeId='',progress=.4,angle=0,dragging=false,startX=0,oldX=0,delta=0,raf=0,remaining=0,px=0,py=0,targetX=0,targetY=0,lastTime=0,slowFrames=0;const activated=new Set<HTMLElement>();const originalRotations=new Map<string,number>();
 const labProxy=new T.Mesh(new T.PlaneGeometry(1.2,1.2),new T.MeshBasicMaterial({map:tex('stereo-microscope.webp'),transparent:true}));labProxy.position.set(-1.65,1.18,-.7);labProxy.rotation.y=.2;scene.add(labProxy);
 const platform=new T.Mesh(new T.CylinderGeometry(3.9,3.9,.32,80),mat(0x430816,.8,.28));platform.scale.z=.55;platform.position.set(.25,-2,0);platform.rotation.z=-.05;scene.add(platform);
 const ray=new T.Raycaster(),pointer=new T.Vector2();
 function reduced(){return document.body.classList.contains('reduce-motion')}
 function request(){remaining=35;if(!raf&&!document.hidden&&!disposed)raf=requestAnimationFrame(draw)}
 function locate(){
  let chosen:HTMLElement|null=null,best=Infinity;
  for(const host of hosts){const r=host.getBoundingClientRect();if(r.bottom<50||r.top>innerHeight-50)continue;if((innerWidth<768||reduced())&&!activated.has(host))continue;const dist=Math.abs(r.top+r.height/2-innerHeight/2);if(dist<best){chosen=host;best=dist}}
  if(!chosen){if(active)active.classList.remove('ready');renderer.domElement.style.display='none';active=null;return}
  renderer.domElement.style.display='block';const id=chosen.dataset.scene!;
  if(active!==chosen){active?.classList.remove('ready');active=chosen;activeId=id;angle=0;active.append(renderer.domElement);resize();for(const o of objects.values())o.visible=false;
   const ids=id==='hero'?['sarkar','solstice','namarupa','rouge','labverse']: [id];
   Promise.allSettled(ids.map(get)).then(()=>{if(active===chosen&&objects.has(id==='hero'?'sarkar':id)){active.classList.add('ready');active.querySelector('.loading')?.remove();request()}});
   
  }
  const story=active.closest('.story');if(story){const r=story.getBoundingClientRect();progress=clamp(-r.top/Math.max(1,r.height-innerHeight),0,1)}else progress=active.classList.contains('detail-preview')?0:.5;
  request();
 }
 function resize(){if(!active)return;const w=active.clientWidth,h=active.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;camera.position.z=activeId==='hero'?Math.max(11,10/camera.aspect):Math.max(10,6/camera.aspect);camera.updateProjectionMatrix();request()}
 const capPositions=new WeakMap<T.Object3D,number>();
 function pose(obj:T.Group,x:number,y:number,z:number,scale:number,rx:number,ry:number,rz:number){obj.visible=true;obj.position.set(x,y,z);obj.scale.setScalar(obj.userData.baseScale*scale);obj.rotation.set(rx,ry,rz)}
 function draw(time:number){raf=0;if(document.hidden||disposed||!active)return;if(lastTime&&time-lastTime>34)slowFrames++;else slowFrames=Math.max(0,slowFrames-1);lastTime=time;if(slowFrames>60){renderer.setPixelRatio(1);slowFrames=0}px+=(targetX-px)*.09;py+=(targetY-py)*.09;for(const o of objects.values())o.visible=false;platform.visible=activeId==='hero';labProxy.visible=false;
  if(activeId==='hero'){
   const poses:Record<string,number[]>={sarkar:[.25,.1,1,1.12,.02,-.3,.12],solstice:[2.35,-1,-.3,.46,.13,-.4,-.03],namarupa:[-1.5,-.65,.2,.63,.03,-.25,-.19],rouge:[1.85,1.1,-.7,.5,.1,-.25,.22],labverse:[-1.65,1.18,-.7,.4,.08,.4,-.06]};
   objects.forEach((o,id)=>{const s=poses[id];if(s)pose(o,s[0],s[1],s[2],s[3],s[4]+py*.025,s[5]+px*.035,s[6])});renderer.domElement.style.opacity='1';
  }else{const obj=objects.get(activeId);if(obj){const p=reduced()?.5:progress;pose(obj,0,(1-p)*.25,0,activeId==='solstice'?1.05:1.35,activeId==='labverse'?.13:0,angle+(activeId==='solstice'?-.4:activeId==='sarkar'?-.4+p*.8:-.12),activeId==='namarupa'?-.04:0);
   if(activeId==='sarkar'){const cap=obj.getObjectByName('Bottle_Lid');if(cap){if(!capPositions.has(cap))capPositions.set(cap,cap.position.y);cap.position.y=capPositions.get(cap)!+(active?.dataset.cap==='open'?2.2:clamp((p-.25)*4,0,1)*1.7)}}
   if(activeId==='rouge'&&obj.userData.hinge)obj.userData.hinge.rotation.y=-clamp(p*2,0,1)*2.45;
   if(activeId==='namarupa'){const index=Number(active.dataset.screen)||Math.min(3,1+Math.floor(p*3));if(obj.userData.screenIndex!==index){const screen=obj.userData.screen as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>;screen.material.map?.dispose();screen.material.map=tex('app-'+index+'.webp');obj.userData.screenIndex=index}}
   renderer.domElement.style.opacity=activeId==='solstice'?String(1-clamp((p-.2)*5,0,1)):activeId==='rouge'?String(1-clamp((p-.55)*3,0,1)):'1'; if(activeId==='solstice'||activeId==='rouge'){const poster=active.querySelector<HTMLElement>('.poster');if(poster)poster.style.opacity=String(1-Number(renderer.domElement.style.opacity));}
  }}renderer.render(scene,camera);if(remaining-->0)raf=requestAnimationFrame(draw);
 }
 function move(e:PointerEvent){if(!active)return;const r=active.getBoundingClientRect();targetX=(e.clientX-r.left)/r.width*2-1;targetY=(e.clientY-r.top)/r.height*2-1;if(dragging){delta+=Math.abs(e.clientX-oldX);angle+=(e.clientX-oldX)*.008;oldX=e.clientX}request()}
 const canvas=renderer.domElement;canvas.style.touchAction='pan-y';canvas.addEventListener('pointerdown',e=>{if(activeId==='hero')return;dragging=true;startX=oldX=e.clientX;delta=0;canvas.setPointerCapture(e.pointerId)});canvas.addEventListener('pointerup',()=>dragging=false);canvas.addEventListener('pointercancel',()=>dragging=false);canvas.addEventListener('pointermove',move);
 canvas.addEventListener('click',e=>{if(activeId!=='hero'||!active)return;const r=canvas.getBoundingClientRect();pointer.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(pointer,camera);const hits=ray.intersectObjects(Array.from(objects.values()).filter(o=>o.visible),true);const id=hits.find(h=>h.object.userData.project)?.object.userData.project;if(id)document.getElementById(id)?.scrollIntoView({behavior:reduced()?'instant':'smooth'})});
 for(const host of hosts){if(host.dataset.scene==='hero'||host.dataset.scene==='solstice')continue;const button=document.createElement('button');button.className='interact';button.textContent='Interact with object';button.hidden=innerWidth>=768&&!reduced();host.append(button);button.addEventListener('click',()=>{activated.add(host);button.hidden=true;locate()});}
 document.addEventListener('portfolio-turn',(e:Event)=>{angle+=(e as CustomEvent).detail;request()});
 document.addEventListener('portfolio-control',()=>request());
 const onMotion=()=>{if(reduced())activated.clear();for(const host of hosts){const poster=host.querySelector<HTMLElement>('.poster');if(poster){poster.style.opacity='';poster.style.transform='';}const b=host.querySelector<HTMLButtonElement>('.interact');if(b)b.hidden=!(innerWidth<768||reduced())||activated.has(host)}locate()};
 addEventListener('scroll',locate,{passive:true});addEventListener('resize',()=>{onMotion();resize()});addEventListener('portfolio-motion',onMotion);document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else locate()});
 setTimeout(()=>document.querySelector('.loading')?.remove(),5000);locate();
 function disposeObject(obj:T.Object3D){obj.traverse(o=>{const mesh=o as T.Mesh;if(mesh.geometry)mesh.geometry.dispose();const mats=Array.isArray(mesh.material)?mesh.material:[mesh.material];for(const m of mats){if(!m)continue;for(const value of Object.values(m))if(value instanceof T.Texture)value.dispose();m.dispose()}})}
 addEventListener('pagehide',(event)=>{if(event.persisted)return;disposed=true;cancelAnimationFrame(raf);for(const obj of objects.values())disposeObject(obj);env.dispose();renderer.dispose()});
 addEventListener('pageshow',event=>{if(event.persisted)locate()});
}
