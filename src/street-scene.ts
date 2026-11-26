import * as THREE from 'three';
import { HDRLoader } from 'three/addons/loaders/HDRLoader.js';
import { createRain, createTraffic, lightHalos, preparePedestrians } from './street-life';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { DRACOLoader } from 'three/addons/loaders/DRACOLoader.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { UnrealBloomPass } from 'three/addons/postprocessing/UnrealBloomPass.js';
import { OutputPass } from 'three/addons/postprocessing/OutputPass.js';
import { adjoiningFacades, finishStreetMaterial, streetPlanting, wetRoad } from './street-materials';

type Shot={position:[number,number,number];target:[number,number,number];fov:number};
export interface StreetController {
  select(index: number, instant?: boolean): void;
  drag(value: number): void;
  setMotion(enabled: boolean): void;
  pick(x: number, y: number): number | undefined;
}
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
  renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.04;
  renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;
  const scene=new THREE.Scene();scene.background=new THREE.Color('#323b48');scene.fog=new THREE.FogExp2('#383c42',.017);
  const camera=new THREE.PerspectiveCamera(49,1,.75,180);
  const target=new THREE.Vector3(...overview.target);camera.position.set(...overview.position);
  scene.add(new THREE.HemisphereLight('#b7c6db','#54463f',1.05));
  const moon=new THREE.DirectionalLight('#d3dded',1.65);moon.position.set(-15,26,13);moon.target.position.set(0,0,-16);scene.add(moon,moon.target);
  moon.castShadow=true;moon.shadow.mapSize.set(2048,2048);moon.shadow.camera.left=-17;moon.shadow.camera.right=17;moon.shadow.camera.top=36;moon.shadow.camera.bottom=-36;moon.shadow.camera.far=95;moon.shadow.bias=-.0015;moon.shadow.normalBias=.08;
  const fill=new THREE.DirectionalLight('#c2c4cd',.4);fill.position.set(5,10,20);scene.add(fill);
  const halo = lightHalos();
  for(const [x,z] of [[-4,1],[4,-4],[-4,-15],[4,-27],[-4,-36]]){
    const l=new THREE.PointLight('#ffd1a0',85,15,2);l.position.set(x,5.35,z);scene.add(l);
    const glow = halo(0xffd39c, 1.65, .38); glow.position.set(x,5.46,z); scene.add(glow);
  }
  for(const [x,y,z,color,power] of [[-7,6,1,'#77eddb',95],[7,5,-3,'#ffcc90',105],[-2,9,-25,'#bce4d5',85],[4,12,-15,'#70dee7',100]] as const){
    const l=new THREE.PointLight(color,power * .48,15,2);l.position.set(x,y,z);scene.add(l);
  }
  const loader=new GLTFLoader();const draco=new DRACOLoader();draco.setDecoderPath('/vendor/draco/');draco.setWorkerLimit(2);loader.setDRACOLoader(draco);
  const textures = new THREE.TextureLoader();
  const [asset, surface, interiors, coupe, city, asphalt, brick] = await Promise.all([
    loader.loadAsync('/assets/street/after-hours.glb'),
    textures.loadAsync('/assets/street/surface.webp'),
    textures.loadAsync('/assets/street/window-interiors.webp'),
    loader.loadAsync('/assets/street/coupe.glb'),
    new HDRLoader().loadAsync('/assets/street/shanghai-bund.hdr'),
    textures.loadAsync('/assets/street/asphalt.webp'),
    textures.loadAsync('/assets/street/brick.webp'),
  ]).catch(error => { draco.dispose(); renderer.dispose(); throw error; });
  for (const tile of [surface, brick, asphalt]) {
    tile.wrapS = tile.wrapT = THREE.RepeatWrapping;
    tile.anisotropy = Math.min(4, renderer.capabilities.getMaxAnisotropy());
  }
  brick.colorSpace = THREE.SRGBColorSpace;
  city.mapping = THREE.EquirectangularReflectionMapping;
  scene.environment = scene.background = city;
  scene.environmentIntensity = .105;
  scene.backgroundIntensity = .21;
  scene.backgroundBlurriness = .055;
  scene.backgroundRotation.y = scene.environmentRotation.y = 1.45;
  interiors.wrapS = interiors.wrapT = THREE.MirroredRepeatWrapping;
  interiors.colorSpace = THREE.SRGBColorSpace;
  scene.add(asset.scene);
  const adjustedMaterials=new Set<THREE.Material>();
  asset.scene.traverse(o=>{
    if(!(o instanceof THREE.Mesh))return;
    o.castShadow=true;o.receiveShadow=true;
    if(o.name.startsWith('Static_Puddle')) o.visible=false;
    if(o.name==='ROAD') o.position.y=-.12;
    const materials=Array.isArray(o.material)?o.material:[o.material];
    for(const m of materials){
      if(!(m instanceof THREE.MeshStandardMaterial)||adjustedMaterials.has(m))continue;
      adjustedMaterials.add(m);
      if(m.emissiveMap){m.color.set('#000000');m.emissive.set('#ffffff');m.emissiveIntensity=Math.min(m.emissiveIntensity,1.4);m.depthWrite=false;m.roughness=1;}
      // Emissive signs supply their own brightness; keep dark screens and
      // windows below the bloom threshold so lettering stays readable.
      if(m.name.includes('screen background')){m.color.set('#000000');m.emissiveIntensity=.8;m.roughness=1;}
      if(m.name==='Rain-dark asphalt'){
        m.color.set('#353637');m.roughness=.84;m.metalness=.04;
      }
      finishStreetMaterial(m, surface, interiors, brick);
      if(m.map)m.map.anisotropy=Math.min(4,renderer.capabilities.getMaxAnisotropy());
    }
  });
  adjoiningFacades(asset.scene);
  streetPlanting(asset.scene);
  const traffic = createTraffic(coupe.scene, scene, halo);
  const rain = createRain(canvas.clientWidth < 700);
  scene.add(rain.drops);
  const reflector = wetRoad(surface, asphalt, rain.clock, traffic.poses);
  scene.add(reflector);
  const walkers = preparePedestrians(asset.scene);
  const mixer=new THREE.AnimationMixer(asset.scene);
  // Reverse the paths without teleporting, and turn each pedestrian at the
  // ends so the return journey faces the direction of travel.
  for(const clip of asset.animations){const action=mixer.clipAction(clip);action.setLoop(clip.name.startsWith('WALKER') ? THREE.LoopPingPong : THREE.LoopRepeat,Infinity);action.play();}
  mixer.setTime(13);
  function updateWeatherAndTraffic() {
    traffic.update(mixer.time);
    rain.clock.value = mixer.time;
  }
  updateWeatherAndTraffic();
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
  faceTravel();
  const proxies:THREE.Mesh[]=[];
  const boards=[[-8.3,7.6,-1.3,5.8,7.2,12],[-2,10,-26,9.2,6.7,0],[8.35,7,-5,6.9,5.4,-14],[3.8,13.4,-16.2,4.9,5.4,-8]];
  boards.forEach(([x,y,z,w,h,angle],index)=>{
    const proxy=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({colorWrite:false,depthWrite:false}));
    proxy.position.set(x,y,z+.3);proxy.rotation.y=THREE.MathUtils.degToRad(angle);proxy.visible=false;proxy.userData.project=index;scene.add(proxy);proxies.push(proxy);
  });
  const renderTarget = new THREE.WebGLRenderTarget(1, 1, {
    type: THREE.HalfFloatType, samples: Math.min(innerWidth < 700 ? 2 : 4, renderer.capabilities.maxSamples),
  });
  const composer = new EffectComposer(renderer, renderTarget);
  composer.addPass(new RenderPass(scene,camera));
  const bloom=new UnrealBloomPass(new THREE.Vector2(1,1),.12,.35,1.15);composer.addPass(bloom);composer.addPass(new OutputPass());
  const preference = matchMedia('(prefers-reduced-motion: reduce)');
  let compiled = false;
  let motion = !preference.matches, selected = -1, raf = 0, last = 0, disposed = false;
  const pose = new Float64Array(7), start = new Float64Array(7), goal = new Float64Array(7);
  let travelStarted: number | undefined;
  let dragOrigin: Float64Array | undefined;
  function shot(index: number) {
    const source = index < 0 ? overview : shots[index];
    const position = new THREE.Vector3(...source.position);
    const target = new THREE.Vector3(...source.target);
    let fov = source.fov;
    if (canvas.clientWidth < 650) {
      if (index < 0) { position.set(.2, 6, 33); target.set(0, 6, -5); fov = 66; }
      else { position.sub(target).multiplyScalar(1.35).add(target); fov = 62; }
    }
    return [...position.toArray(), ...target.toArray(), fov];
  }
  function apply() {
    camera.position.fromArray(pose);
    camera.lookAt(target.fromArray(pose, 3));
    if (Math.abs(camera.fov - pose[6]) > .001) {
      camera.fov = pose[6];
      camera.updateProjectionMatrix();
    }
  }
  function schedule() {
    if (compiled && !raf && !document.hidden && !disposed) raf = requestAnimationFrame(render);
  }
  function render(now: number) {
    raf = 0;
    if (disposed || document.hidden) return;
    const dt = last ? Math.min((now - last) / 1000, .08) : 0;
    last = now;
    if (motion) {
      if (travelStarted !== undefined) {
        const t = THREE.MathUtils.clamp((now - travelStarted) / 1150, 0, 1);
        // Original GSAP power2.inOut flight, sampled in the compositor frame.
        const ease = t < .5 ? 4 * t ** 3 : 1 - 4 * (1 - t) ** 3;
        for (let i = 0; i < pose.length; i++) pose[i] = THREE.MathUtils.lerp(start[i], goal[i], ease);
        if (t === 1) travelStarted = undefined;
      }
      mixer.update(dt);
      updateWeatherAndTraffic();
      faceTravel();
    }
    apply();
    composer.render();
    if (motion) schedule();
  }
  function select(index: number, instant = false) {
    selected = index;
    dragOrigin = undefined;
    goal.set(shot(index));
    start.set(pose);
    travelStarted = undefined;
    if (instant || !motion) { pose.set(goal); apply(); }
    else travelStarted = performance.now();
    schedule();
  }
  const resize = () => {
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    composer.setSize(w, h);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    select(selected, true);
  };
  const observer = new ResizeObserver(resize);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) { cancelAnimationFrame(raf); raf = 0; last = 0; }
    else schedule();
  });
  canvas.addEventListener('webglcontextlost', e => {
    e.preventDefault(); disposed = true; cancelAnimationFrame(raf); observer.disconnect(); onFailure();
  });
  window.addEventListener('pagehide', e => {
    cancelAnimationFrame(raf); raf = 0;
    if (!e.persisted) {
      disposed = true; observer.disconnect(); draco.dispose(); reflector.dispose();
      for (const texture of [surface, interiors, city, asphalt, brick]) texture.dispose();
      composer.dispose(); renderer.dispose();
    }
  });
  window.addEventListener('pageshow', () => { last = 0; schedule(); });
  const raycaster = new THREE.Raycaster();
  resize();
  await renderer.compileAsync(scene, camera);
  compiled = true;
  observer.observe(canvas);
  schedule();
  return {
    select,
    setMotion(enabled) {
      motion = enabled;
      if (!motion) select(selected, true);
      last = 0;
      schedule();
    },
    drag(value) {
      if (!motion) return;
      if (!dragOrigin) { dragOrigin = pose.slice(); travelStarted = undefined; }
      pose[0] = dragOrigin[0] - value * 2.8;
      pose[3] = dragOrigin[3] - value * 1.8;
      schedule();
    },
    pick(x, y) {
      const rect = canvas.getBoundingClientRect();
      camera.updateMatrixWorld();
      raycaster.setFromCamera(new THREE.Vector2((x-rect.left)/rect.width*2-1, 1-(y-rect.top)/rect.height*2), camera);
      const hit = raycaster.intersectObjects(proxies, false)[0];
      return hit?.object.userData.project as number | undefined;
    },
  };
}
