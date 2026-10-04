import * as THREE from 'three';
import gsap from 'gsap';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

type Shot={position:[number,number,number];target:[number,number,number];fov:number};
// The screen box a billboard currently occupies, plus its middle.
export type SignBox={x:number;y:number;left:number;right:number;top:number;bottom:number};
export interface StreetController{select(index:number,instant?:boolean):void;drag(value:number):void;pick(x:number,y:number):number|undefined;anchor(index:number):SignBox|undefined;pushIn(index:number):void}
// Camera positions remain within the street; changing projects never cuts
// through the buildings. Look targets put each display above the controls.
const shots:Shot[]=[
  {position:[-1,5.8,10],target:[-8.3,6.7,-1.3],fov:48},
  {position:[0,7,-8],target:[-2,8.8,-26],fov:48},
  {position:[0,5.1,9],target:[8.35,6,-5],fov:48},
  {position:[0,9.5,0],target:[3.8,12.5,-16.2],fov:48},
];
const overview:Shot={position:[.4,5,23],target:[0,5.5,-14],fov:49};

export async function createStreet(canvas:HTMLCanvasElement,onFailure:()=>void):Promise<StreetController>{
  const renderer=new THREE.WebGLRenderer({canvas,antialias:true,powerPreference:'high-performance',alpha:false});
  renderer.setPixelRatio(Math.min(devicePixelRatio,innerWidth<700?1.25:1.5));
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.35;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#101f32');scene.fog=new THREE.FogExp2('#15293a',.012);
  const camera=new THREE.PerspectiveCamera(49,1,.1,220);
  const target=new THREE.Vector3(...overview.target);camera.position.set(...overview.position);
  scene.add(new THREE.HemisphereLight('#99bfdc','#24242f',2.6));
  const moon=new THREE.DirectionalLight('#a5c9ff',3.0);moon.position.set(-4,25,8);moon.target.position.set(0,0,-16);scene.add(moon,moon.target);
  moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);moon.shadow.camera.left=-17;moon.shadow.camera.right=17;moon.shadow.camera.top=36;moon.shadow.camera.bottom=-36;moon.shadow.camera.far=95;moon.shadow.bias=-.0015;moon.shadow.normalBias=.08;
  const fill=new THREE.DirectionalLight('#70afc9',1.6);fill.position.set(5,10,20);scene.add(fill);
  for(const [x,z] of [[-4,-1],[4,-4],[-4,-15],[4,-27],[-4,-36]]){
    const l=new THREE.PointLight('#ffd0a0',75,12,1.8);l.position.set(x,4.8,z);scene.add(l);
  }
  for(const [x,y,z,color,power] of [[-7,6,1,'#77eddb',95],[7,5,-3,'#ffcc90',105],[-2,9,-25,'#bce4d5',85],[4,12,-15,'#70dee7',100]] as const){
    const l=new THREE.PointLight(color,power,15,1.8);l.position.set(x,y,z);scene.add(l);
  }
  const loader=new GLTFLoader();const draco=new DRACOLoader();draco.setDecoderPath('/vendor/draco/');draco.setWorkerLimit(2);loader.setDRACOLoader(draco);
  let asset;
  try{asset=await loader.loadAsync('/assets/street/after-hours.glb');}
  catch(error){draco.dispose();renderer.dispose();throw error;}
  scene.add(asset.scene);
  const adjustedMaterials=new Set<THREE.Material>();
  asset.scene.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    o.castShadow=true;o.receiveShadow=true;
    if(o.name==='ROAD')o.visible=false;
    const materials=Array.isArray(o.material)?o.material:[o.material];
    for(const m of materials){
      if(!(m instanceof THREE.MeshStandardMaterial)||adjustedMaterials.has(m))continue;
      adjustedMaterials.add(m);
      if(m.emissiveMap){m.color.set('#000000');m.emissive.set('#ffffff');m.emissiveIntensity=Math.min(m.emissiveIntensity,1.4);m.depthWrite=false;m.roughness=1;}
      // Emissive signs supply their own brightness; keep dark screens and
      // windows below the bloom threshold so lettering stays readable.
      if(m.name.includes('screen background')){m.color.set('#000000');m.emissiveIntensity=.8;m.roughness=1;}
      if(m.name.includes('Window'))m.emissiveIntensity*=.75;
      if(m.map)m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    }
  });
  // The road reflection is a low-resolution second view of the actual scene,
  // softened in its shader. It follows the selected camera and pedestrians.
  const reflector=new Reflector(new THREE.PlaneGeometry(9.6,80),{textureWidth:512,textureHeight:512,multisample:0,clipBias:.004,color:0x263945});
  reflector.rotation.x=-Math.PI/2;reflector.position.set(0,.00035,-18);
  const reflectionMaterial=reflector.material as THREE.ShaderMaterial;
  reflectionMaterial.fragmentShader=reflectionMaterial.fragmentShader.replace('vec4 base = texture2DProj( tDiffuse, vUv );',`
    vec2 uv = vUv.xy / vUv.w;
    uv.x += sin(uv.y * 380.0) * .0016;
    vec4 base = texture2D(tDiffuse, uv) * .28;
    base += texture2D(tDiffuse, uv + vec2(.002, .003)) * .18;
    base += texture2D(tDiffuse, uv - vec2(.002, .003)) * .18;
    base += texture2D(tDiffuse, uv + vec2(.004, .009)) * .18;
    base += texture2D(tDiffuse, uv - vec2(.004, .009)) * .18;
  `).replace('vec4( blendOverlay( base.rgb, color ), 1.0 )','vec4( mix(vec3(.018,.027,.037), base.rgb * .50, .78), 1.0 )');
  scene.add(reflector);
  const mixer=new THREE.AnimationMixer(asset.scene);
  // Reverse the paths without teleporting, and turn each pedestrian at the
  // ends so the return journey faces the direction of travel.
  for(const clip of asset.animations){const action=mixer.clipAction(clip);action.setLoop(THREE.LoopPingPong,Infinity);action.play();}
  mixer.setTime(3);
  const walkers:{object:THREE.Object3D;rotation:THREE.Quaternion}[]=[];
  asset.scene.traverse(object=>{if(object.name.startsWith('WALKER'))walkers.push({object,rotation:object.quaternion.clone()});});
  const pathDuration=asset.animations.find(clip=>clip.name.startsWith('WALKER'))?.duration??10;
  const turn=new THREE.Quaternion(),up=new THREE.Vector3(0,1,0);
  function faceTravel(){
    const phase=mixer.time%(pathDuration*2),turnTime=.7;
    const angle=phase<pathDuration
      ?Math.PI*THREE.MathUtils.smoothstep(phase,pathDuration-turnTime,pathDuration)
      :Math.PI*(1+THREE.MathUtils.smoothstep(phase,pathDuration*2-turnTime,pathDuration*2));
    turn.setFromAxisAngle(up,angle);
    for(const walker of walkers)walker.object.quaternion.copy(walker.rotation).multiply(turn);
  }
  const proxies:THREE.Mesh[]=[];
  const boards=[[-8.3,7.6,-1.3,5.8,7.2,12],[-2,10,-26,9.2,6.7,0],[8.35,7,-5,6.9,5.4,-14],[3.8,13.4,-16.2,4.9,5.4,-8]];
  boards.forEach(([x,y,z,w,h,angle],index)=>{
    const proxy=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
    proxy.position.set(x,y,z+.3);proxy.rotation.y=THREE.MathUtils.degToRad(angle);proxy.visible=false;proxy.userData.project=index;scene.add(proxy);proxies.push(proxy);
  });
  const composer=new EffectComposer(renderer);composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.19,.42,1.2);composer.addPass(bloom);composer.addPass(new OutputPass());
  let selected=-1,raf=0,last=0,disposed=false,lastDraw=0;
  let transition:gsap.core.Timeline|undefined;
  const state={...{px:camera.position.x,py:camera.position.y,pz:camera.position.z,tx:target.x,ty:target.y,tz:target.z,fov:49}};
  function shot(index:number){
    const source=index<0?overview:shots[index];
    const s={position:[...source.position] as Shot['position'],target:[...source.target] as Shot['target'],fov:source.fov};
    if(canvas.clientWidth<650){
      if(index<0){s.position=[.2,6,33];s.target=[0,6,-5];s.fov=66;}
      else {const t=new THREE.Vector3(...source.target);const p=new THREE.Vector3(...source.position);p.sub(t).multiplyScalar(1.35).add(t);s.position=[p.x,p.y,p.z];s.fov=62;}
    }
    return s;
  }
  function apply(){camera.position.set(state.px,state.py,state.pz);target.set(state.tx,state.ty,state.tz);camera.fov=state.fov;camera.updateProjectionMatrix();camera.lookAt(target);}
  function schedule(){if(!raf&&!document.hidden&&!disposed)raf=requestAnimationFrame(render);}
  function render(now:number){
    raf=0;if(disposed||document.hidden)return;
    const delta=last?Math.min((now-last)/1000,.05):0;last=now;
    mixer.update(delta);
    faceTravel();
    apply();
    if(now-lastDraw>1000/40){composer.render();lastDraw=now;}
    schedule();
  }
  function select(index:number,instant=false){
    selected=index;transition?.kill();const s=shot(index);const values={px:s.position[0],py:s.position[1],pz:s.position[2],tx:s.target[0],ty:s.target[1],tz:s.target[2],fov:s.fov};
    if(instant){Object.assign(state,values);apply();composer.render();}
    else{transition=gsap.timeline({onUpdate:schedule,onComplete:()=>{apply();composer.render();}}).to(state,{...values,duration:1.15,ease:'power2.inOut',overwrite:true});}
    schedule();
  }
  const resize=()=>{const w=canvas.clientWidth,h=canvas.clientHeight;if(!w||!h)return;renderer.setSize(w,h,false);composer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();select(selected,true);};
  const observer=new ResizeObserver(resize);observer.observe(canvas);
  document.addEventListener('visibilitychange',()=>{if(document.hidden){cancelAnimationFrame(raf);raf=0;last=0;}else schedule();});
  canvas.addEventListener('webglcontextlost',e=>{e.preventDefault();disposed=true;cancelAnimationFrame(raf);transition?.kill();onFailure();});
  window.addEventListener('pagehide',e=>{cancelAnimationFrame(raf);raf=0;if(!e.persisted){disposed=true;transition?.kill();observer.disconnect();draco.dispose();reflector.dispose();composer.dispose();renderer.dispose();}});
  window.addEventListener('pageshow',()=>{last=0;schedule();});
  const raycaster=new THREE.Raycaster();
  // Where a billboard sits on screen right now — its whole box, not just its
  // middle — so the quick-look card can stand beside the sign and leave the
  // artwork visible.
  const projected=new THREE.Vector3();
  function anchor(index:number){
    const proxy=proxies[index];if(!proxy||disposed)return undefined;
    camera.updateMatrixWorld();
    // A sign behind the camera projects to nonsense; there is nothing to point at.
    projected.setFromMatrixPosition(proxy.matrixWorld).applyMatrix4(camera.matrixWorldInverse);
    if(projected.z>-.2)return undefined;
    const {width,height}=(proxy.geometry as THREE.PlaneGeometry).parameters;
    const rect=canvas.getBoundingClientRect();
    let left=Infinity,right=-Infinity,top=Infinity,bottom=-Infinity;
    for(const [sx,sy] of [[-1,-1],[1,-1],[-1,1],[1,1]]){
      projected.set(sx*width/2,sy*height/2,0).applyMatrix4(proxy.matrixWorld).project(camera);
      const x=rect.left+(projected.x*.5+.5)*rect.width,y=rect.top+(-projected.y*.5+.5)*rect.height;
      left=Math.min(left,x);right=Math.max(right,x);top=Math.min(top,y);bottom=Math.max(bottom,y);
    }
    return {x:(left+right)/2,y:(top+bottom)/2,left,right,top,bottom};
  }
  // Step inside: a short push towards the chosen sign, so the iris opens out of
  // the street rather than over a frozen frame of it.
  function pushIn(index:number){
    if(index<0||index>=shots.length)return;
    transition?.kill();
    const s=shot(index);
    const dt=new THREE.Vector3(s.target[0]-s.position[0],s.target[1]-s.position[1],s.target[2]-s.position[2]).normalize();
    const values={px:s.position[0]+dt.x*2.4,py:s.position[1]+dt.y*2.4,pz:s.position[2]+dt.z*2.4,fov:Math.max(34,s.fov-7)};
    transition=gsap.timeline({onUpdate:schedule}).to(state,{...values,duration:.72,ease:'power2.in',overwrite:true});
  }
  resize();await renderer.compileAsync(scene,camera);apply();composer.render();schedule();
  return {
    select,
    drag(value){transition?.kill();const s=shot(selected);state.px=s.position[0]-value*3;state.tx=s.target[0]-value*2;apply();composer.render();},
    pick(x,y){const rect=canvas.getBoundingClientRect();raycaster.setFromCamera(new THREE.Vector2((x-rect.left)/rect.width*2-1,-(y-rect.top)/rect.height*2+1),camera);const hit=raycaster.intersectObjects(proxies,false)[0];return hit?.object.userData.project as number|undefined;},
    anchor,
    pushIn,
  };
}
