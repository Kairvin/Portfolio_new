import * as T from 'three';
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import {DRACOLoader} from 'three/addons/loaders/DRACOLoader.js';
import {RoomEnvironment} from 'three/addons/environments/RoomEnvironment.js';
import {RoundedBoxGeometry} from 'three/addons/geometries/RoundedBoxGeometry.js';
import gsap from 'gsap';
import {collection} from './collection.js';
import {profile} from './profile';
const clamp01=(v:number)=>v<0?0:v>1?1:v;
const material=(color:number,roughness=.4,metalness=0)=>new T.MeshStandardMaterial({color,roughness,metalness});
/* How each object answers the scroll: one signature move per project, read as an
   absolute pose so it composes with the dial and lever instead of fighting them. */
const poses:Record<string,(p:number)=>{turn:number,lift:number,rise:number,dolly:number}>={
 sarkar:p=>({turn:p*1.15,lift:clamp01((p-.35)/.3),rise:0,dolly:0}),
 labverse:p=>({turn:p*2.2,lift:0,rise:0,dolly:clamp01((p-.6)/.4)}),
 namarupa:p=>({turn:p*.9,lift:0,rise:p,dolly:clamp01((p-.55)/.45)*.5}),
};
export async function startGallery(host:HTMLElement){
 const id=host.dataset.scene!,pose=poses[id]||(()=>({turn:0,lift:0,rise:0,dolly:0}));
 const mobile=matchMedia('(max-width:767px)').matches,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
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
 function rounded(w:number,h:number,d:number,r:number,m:T.Material){return new T.Mesh(new RoundedBoxGeometry(w,h,d,4,r),m)}
 async function phone(){
  const g=new T.Group(),body=rounded(1.18,2.42,.12,.13,material(0x212026,.24,.9));body.position.y=1.21;g.add(body);
  const glass=rounded(1.08,2.29,.016,.1,material(0x101016,.16,.15));glass.position.set(0,1.21,.073);g.add(glass);
  if(profile.phoneImages.length){const t=await texture(profile.phoneImages[0]);const face=new T.Mesh(new T.PlaneGeometry(1.04,2.23),new T.MeshBasicMaterial({map:t}));face.position.set(0,1.21,.085);g.add(face);g.userData.screen=face}
  else{const icon=new T.Mesh(new T.PlaneGeometry(.55,.55),new T.MeshBasicMaterial({map:await texture('/assets/namarupa-icon.png')}));icon.position.set(0,1.37,.088);g.add(icon)}
  const island=rounded(.34,.07,.02,.03,material(0x030305,.35));island.position.set(0,2.23,.098);g.add(island);return g;
 }
 async function load(){
  let g:T.Group;
  if(id==='namarupa')g=await phone();else{
   const p=collection.find(x=>x.id===id)!;const raw=(await loader.loadAsync('/assets/'+p.model)).scene;
   const b=new T.Box3().setFromObject(raw),size=b.getSize(new T.Vector3()),center=b.getCenter(new T.Vector3());
   raw.position.sub(center);raw.position.y+=size.y/2;
   g=new T.Group();g.add(raw);const scale=(id==='sarkar'?2.65:2.15)/size.y;g.scale.setScalar(scale);g.userData.baseScale=scale;
  }
  g.userData.baseScale??=1;
  g.traverse(o=>{if(o instanceof T.Mesh){o.castShadow=true;o.receiveShadow=true;const mats=Array.isArray(o.material)?o.material:[o.material];for(const m of mats)for(const val of Object.values(m))if(val instanceof T.Texture)val.anisotropy=renderer.capabilities.getMaxAnisotropy()}});
  scene.add(g);return g;
 }
 let group:T.Group|undefined,disposed=false,visible=true,dragging=false,lastX=0,lastTime=0,raf=0,slow=0;
 let progress=0,userTurn=0,capOverride:number|null=null;
 let turn=0,lift=0,rise=0,dolly=0,introScale=1,introY=0,baseZ=7,reportedTurn=NaN,reportedLift=NaN;
 /* The dial and lever read the object rather than their own last input, so a
    scroll-driven change moves them too. */
 function report(){
  const degrees=Math.round(((turn*180/Math.PI)%360+360)%360);
  if(degrees===reportedTurn&&Math.abs(lift-reportedLift)<.01)return;
  reportedTurn=degrees;reportedLift=lift;
  document.dispatchEvent(new CustomEvent('portfolio-state',{detail:{turn:degrees,lift}}));
 }
 const canvas=renderer.domElement;
 canvas.addEventListener('pointerdown',e=>{if(dragging||e.button!==0)return;dragging=true;lastX=e.clientX;canvas.setPointerCapture(e.pointerId)});
 canvas.addEventListener('pointermove',e=>{if(!dragging)return;userTurn+=(e.clientX-lastX)*.008;lastX=e.clientX;start()});
 const endDrag=(e:PointerEvent)=>{if(!dragging)return;dragging=false;if(canvas.hasPointerCapture(e.pointerId))canvas.releasePointerCapture(e.pointerId)};
 canvas.addEventListener('pointerup',endDrag);canvas.addEventListener('pointercancel',endDrag);
 // Scrolling reclaims authority over the cap from the lever.
 const onPose=(e:Event)=>{progress=(e as CustomEvent).detail.progress;capOverride=null;start()};
 const onTurn=(e:Event)=>{userTurn+=(e as CustomEvent).detail;start()};
 const onCap=(e:Event)=>{const d=(e as CustomEvent).detail;capOverride=typeof d==='number'?clamp01(d):d?1:0;start()};
 document.addEventListener('portfolio-pose',onPose);document.addEventListener('portfolio-turn',onTurn);document.addEventListener('portfolio-cap',onCap);
 document.addEventListener('portfolio-screen',async e=>{const index=(e as CustomEvent).detail;const screen=group?.userData.screen as T.Mesh<T.PlaneGeometry,T.MeshBasicMaterial>|undefined;if(screen&&profile.phoneImages[index]){screen.material.map=await texture(profile.phoneImages[index]);screen.material.needsUpdate=true}});
 function resize(){const w=host.clientWidth,h=host.clientHeight;if(!w||!h)return;renderer.setSize(w,h);camera.aspect=w/h;baseZ=Math.max(6.8,4.3/camera.aspect);camera.updateProjectionMatrix();start()}
 const resizeObserver=new ResizeObserver(resize);resizeObserver.observe(host);resize();
 const intersection=new IntersectionObserver(entries=>{visible=entries[0].isIntersecting;if(visible)start()});intersection.observe(host);
 const capPositions=new WeakMap<T.Object3D,number>();
 function draw(time:number){raf=0;if(disposed||document.hidden||!visible)return;const dt=Math.min((time-lastTime)/1000||.016,.035);if(lastTime&&time-lastTime>34)slow++;else slow=Math.max(0,slow-1);lastTime=time;
  if(slow>100){renderer.setPixelRatio(1.5);renderer.shadowMap.enabled=false;slow=0}
  const target=pose(progress),ease=1-Math.exp(-12*dt);
  turn+=(target.turn+userTurn-turn)*ease;
  lift+=((capOverride??target.lift)-lift)*(1-Math.exp(-9*dt));
  rise+=(target.rise-rise)*ease;dolly+=(target.dolly-dolly)*ease;
  if(group){
   group.scale.setScalar((group.userData.baseScale||1)*introScale);
   const float=(mobile||reduced)?0:Math.sin(time*.0018)*.035;
   group.rotation.set(id==='namarupa'?-rise*.18:0,turn+(id==='sarkar'?-.3:-.2),0);
   group.position.set(0,introY+float+rise*.3,0);
   if(id==='sarkar'){const cap=group.getObjectByName('Bottle_Lid');if(cap){if(!capPositions.has(cap))capPositions.set(cap,cap.position.y);cap.position.y=capPositions.get(cap)!+lift*1.7}}
  }
  camera.position.set(0,1.75+rise*.12,baseZ*(1-dolly*.22));camera.lookAt(0,1.25+rise*.22,0);
  report();
  renderer.render(scene,camera);
  // The object breathes on desktop, so the loop only parks itself where that
  // ambient float is off and nothing is still easing towards its target.
  const settled=Math.abs(target.turn+userTurn-turn)<1e-4&&Math.abs((capOverride??target.lift)-lift)<1e-4&&Math.abs(target.rise-rise)<1e-4&&Math.abs(target.dolly-dolly)<1e-4;
  if(dragging||!settled||!(mobile||reduced))raf=requestAnimationFrame(draw);
 }
 function start(){if(!raf&&!disposed&&!document.hidden){lastTime=0;raf=requestAnimationFrame(draw)}}
 const onVisibility=()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0}else start()};
 document.addEventListener('visibilitychange',onVisibility);
 start();
 group=await load();
 draco.dispose();
 host.classList.add('scene-ready');
 if(!mobile&&!reduced){
  introScale=.82;introY=-.32;userTurn=.42;
  const state={scale:.82,y:-.32,turn:.42};
  gsap.to(state,{scale:1,y:0,turn:0,duration:1.4,ease:'elastic.out(0.72,0.72)',onUpdate(){introScale=state.scale;introY=state.y;userTurn=state.turn;start()}});
 }
 function dispose(){disposed=true;cancelAnimationFrame(raf);resizeObserver.disconnect();intersection.disconnect();
  document.removeEventListener('portfolio-pose',onPose);document.removeEventListener('portfolio-turn',onTurn);document.removeEventListener('portfolio-cap',onCap);document.removeEventListener('visibilitychange',onVisibility);
  scene.traverse(o=>{if(o instanceof T.Mesh){o.geometry.dispose();const materials=Array.isArray(o.material)?o.material:[o.material];materials.forEach(m=>{for(const v of Object.values(m))if(v instanceof T.Texture)v.dispose();m.dispose()})}});
  textures.forEach(t=>t.dispose());env.dispose();renderer.dispose()}
 addEventListener('pagehide',e=>{if(!e.persisted)dispose();else{cancelAnimationFrame(raf);raf=0}});addEventListener('pageshow',e=>{if(e.persisted)start()});
}
