import * as THREE from 'three';
import { tailoredPiece } from './street-wardrobe';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

// The export splits each articulated person by joint and finish. Keep the
// original animation targets, but draw each complete figure with one skin.
export function preparePedestrians(root: THREE.Group) {
  const walkers: THREE.Object3D[] = [];
  root.traverse(object => { if (object.name.startsWith('WALKER')) walkers.push(object); });
  root.updateMatrixWorld(true);
  const cloth = new THREE.MeshStandardMaterial({vertexColors: true, roughness: .81});
  for (const [variant, walker] of walkers.entries()) {
    const pieces: THREE.Mesh<THREE.BufferGeometry, THREE.MeshStandardMaterial>[] = [];
    walker.traverse(object => { if (object instanceof THREE.Mesh) pieces.push(object); });
    const inverse = walker.matrixWorld.clone().invert();
    const bones = new Map<THREE.Object3D, THREE.Bone>();
    const geometries: THREE.BufferGeometry[] = [];
    for (const piece of pieces) {
      const joint = piece.parent!;
      let bone = bones.get(joint);
      if (!bone) {
        bone = new THREE.Bone();
        joint.add(bone);
        bones.set(joint, bone);
      }
      const boneIndex = Array.from(bones.keys()).indexOf(joint);
      const geometry = tailoredPiece(piece, variant);
      geometry.applyMatrix4(new THREE.Matrix4().multiplyMatrices(inverse, piece.matrixWorld));
      const count = geometry.getAttribute('position').count;
      const colors = new Float32Array(count * 3);
      const indices = new Uint16Array(count * 4);
      const weights = new Float32Array(count * 4);
      for (let v = 0; v < count; v++) {
        piece.material.color.toArray(colors, 3 * v);
        indices[4 * v] = boneIndex;
        weights[4 * v] = 1;
      }
      geometry.deleteAttribute('uv');
      geometry.setAttribute('color', new THREE.BufferAttribute(colors, 3));
      geometry.setAttribute('skinIndex', new THREE.BufferAttribute(indices, 4));
      geometry.setAttribute('skinWeight', new THREE.BufferAttribute(weights, 4));
      geometries.push(geometry);
    }
    const merged = mergeGeometries(geometries);
    for (const geometry of geometries) geometry.dispose();
    if (!merged) continue;
    for (const piece of pieces) piece.removeFromParent();
    const skin = new THREE.SkinnedMesh(merged, cloth);
    walker.add(skin);
    walker.updateMatrixWorld(true);
    skin.bind(new THREE.Skeleton([...bones.values()]));
    skin.castShadow = skin.receiveShadow = true;
    // The rest bounds of a walking pose exclude swinging hands and umbrellas.
    skin.frustumCulled = false;
  }
  return walkers.map(object => ({object, rotation: object.quaternion.clone()}));
}

// A low-density halo makes the luminous diffuser visible in the wet air.
export function lightHalos() {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 96;
  const ctx = canvas.getContext('2d')!;
  const glow = ctx.createRadialGradient(48,48,0,48,48,48);
  for (const [stop, alpha] of [[0,1],[.08,.67],[.22,.23],[.55,.055],[1,0]]) {
    glow.addColorStop(stop, `rgba(255,255,255,${alpha})`);
  }
  ctx.fillStyle = glow;
  ctx.fillRect(0,0,96,96);
  const map = new THREE.CanvasTexture(canvas);
  return (color: number, size: number, opacity: number) => {
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({
      map, color, opacity, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    }));
    halo.scale.set(size,size,1);
    return halo;
  };
}

export function createTraffic(template: THREE.Group, scene: THREE.Scene, halo: ReturnType<typeof lightHalos>) {
  const headlights = new THREE.MeshStandardMaterial({color: '#eff5ff', emissive: '#dbeaff', emissiveIntensity: 4});
  const taillights = new THREE.MeshStandardMaterial({color: '#700e08', emissive: '#ff210c', emissiveIntensity: 2.8});
  const finishes: Record<string, THREE.Material> = {
    Headlamp: headlights, Taillamp: taillights,
    Glazing: new THREE.MeshPhysicalMaterial({color: '#1e2934', roughness: .075, metalness: .45, clearcoat: 1, transparent: true, opacity: .83, depthWrite: false}),
    Alloy: new THREE.MeshStandardMaterial({color: '#c2bcb2', roughness: .29, metalness: .94}),
    Rubber: new THREE.MeshStandardMaterial({color: '#181b1d', roughness: .84}),
    Trim: new THREE.MeshStandardMaterial({color: '#303437', roughness: .38, metalness: .68}),
  };
  finishes.Glazing.onBeforeCompile = shader => {
    shader.vertexShader = 'varying float lensCover;\n' + shader.vertexShader.replace('#include <begin_vertex>',
      '#include <begin_vertex>\n lensCover = smoothstep(1.1, 1.6, abs(position.z));');
    shader.fragmentShader = 'varying float lensCover;\n' + shader.fragmentShader.replace('#include <color_fragment>',
      '#include <color_fragment>\n diffuseColor.a *= 1. - .94 * lensCover;');
  };
  const vehicles = ['#6b7678', '#5a2535'].map((color, index) => {
    const car = template.clone(true);
    const paint = new THREE.MeshPhysicalMaterial({color, metalness: .63, roughness: .25, clearcoat: 1, clearcoatRoughness: .09});
    const wheels: THREE.Object3D[] = [];
    car.traverse(object => {
      if (object.name.startsWith('wheel_')) wheels.push(object);
      if (!(object instanceof THREE.Mesh)) return;
      object.material = object.material.name === 'Lacquer' ? paint : finishes[object.material.name] ?? finishes.Rubber;
      object.castShadow = object.receiveShadow = true;
    });
    for (const side of [-1, 1]) {
      const lens = halo(0xe6f2ff, .66, .69);
      lens.position.set(side * .82, .67, -1.96);
      car.add(lens);
    }
    scene.add(car);
    return {car, wheels, lane: index === 0 ? -2.48 : 2.48, direction: index === 0 ? 1 : -1};
  });
  const poses = vehicles.map(() => new THREE.Vector4());
  // Both crossings clear at the midpoint of each ten-second pedestrian path.
  // A car takes ten seconds between them, and turns into the side street at the far end.
  const speed = 2.335;
  function update(time: number) {
    vehicles.forEach(({car, wheels, lane, direction}, i) => {
      const phase = THREE.MathUtils.euclideanModulo(time - 5 + 16, 40) - 16;
      const longitudinal = (i === 0 ? -19.5 : 3.85) + direction * phase * speed;
      const bend = Math.max(0, -29 - longitudinal);
      const angle = Math.min(bend / 3, Math.PI / 2);
      const x = lane - 3 * (1 - Math.cos(angle)) - Math.max(0, bend - 3 * Math.PI / 2);
      const z = bend ? -29 - 3 * Math.sin(angle) : longitudinal;
      const fx = direction * Math.sin(angle), fz = direction * Math.cos(angle);
      car.position.set(x, .015, z);
      car.rotation.y = Math.atan2(-fx, -fz);
      for (const wheel of wheels) wheel.rotation.x = -speed * time / .345;
      poses[i].set(x, z, fx, fz);
    });
  }
  return {update, poses};
}

export function createRain(compact: boolean) {
  const count = compact ? 1700 : 3300;
  const geometry = new THREE.InstancedBufferGeometry();
  const quad = new THREE.PlaneGeometry(1, 1);
  geometry.index = quad.index;
  geometry.setAttribute('position', quad.getAttribute('position'));
  geometry.setAttribute('uv', quad.getAttribute('uv'));
  const seeds = new Float32Array(count * 4);
  let seed = 31;
  for (let i = 0; i < seeds.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    seeds[i] = seed / 4294967296;
  }
  geometry.setAttribute('drop', new THREE.InstancedBufferAttribute(seeds, 4));
  const clock = {value: 0};
  const material = new THREE.ShaderMaterial({
    uniforms: {time: clock}, transparent: true, depthWrite: false, blending: THREE.AdditiveBlending,
    vertexShader: `
      attribute vec4 drop;
      uniform float time;
      varying vec2 strip;
      varying float strength;
      void main() {
        float height = mod(drop.y * 22. - time * (9. + drop.w * 3.), 22.);
        vec3 p = vec3(drop.x * 23. - 11.5 + height * .095, height, drop.z * 86. - 48.);
        float lamp = 0.;
        const vec2 lamps[5] = vec2[5](vec2(-4.,1.),vec2(4.,-4.),vec2(-4.,-15.),vec2(4.,-27.),vec2(-4.,-36.));
        for (int i = 0; i < 5; i++) {
          vec2 offset = p.xz - lamps[i];
          lamp += 1. / (1. + dot(offset, offset) * .18 + abs(p.y - 5.) * .6);
        }
        vec4 view = viewMatrix * vec4(p, 1.);
        vec3 streak = mat3(viewMatrix) * vec3(.095, 1., 0.);
        view.xyz += streak * position.y * (.17 + drop.w * .21);
        view.x += position.x * max(.009, -view.z * .00075);
        gl_Position = projectionMatrix * view;
        strip = uv;
        strength = (.12 + lamp * .62) * (.55 + drop.w * .45) * smoothstep(.6, 3., -view.z) * (1. - smoothstep(30., 66., -view.z));
      }`,
    fragmentShader: `
      varying vec2 strip;
      varying float strength;
      void main() {
        float edge = 1. - abs(strip.x * 2. - 1.);
        float tip = sin(strip.y * 3.14159);
        gl_FragColor = vec4(.65,.74,.83, strength * edge * tip);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }`,
  });
  const drops = new THREE.Mesh(geometry, material);
  drops.frustumCulled = false;
  // Transparent rain renders over transparent billboard art, with depth testing.
  drops.renderOrder = 3;
  return {drops, clock};
}
