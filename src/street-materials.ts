import * as THREE from 'three';
import { MeshSurfaceSampler } from 'three/addons/math/MeshSurfaceSampler.js';
import { Reflector } from 'three/addons/objects/Reflector.js';

// The joined Blender meshes share a world-space projection. A metre of brick
// or asphalt keeps its scale across different buildings and camera distances.
export function finishStreetMaterial(material: THREE.MeshStandardMaterial, surface: THREE.Texture, interiors: THREE.Texture, masonry: THREE.Texture) {
  const name = material.name;
  let finish: string;
  if (name === 'Faded crossing paint') {
    material.color.set('#a9a699');
    material.roughness = .85;
    finish = `
      vec3 marks = texture2D(streetSurface, p.xz * .88).rgb;
      float wear = smoothstep(.32, .68, marks.g * .55 + marks.b * .45);
      diffuseColor.rgb *= mix(.12, .86, wear) * (.6 + .42 * marks.r);
    `;
  } else if (/brick|concrete|mineral facade|slate pavement|Petrol enamel/i.test(name)) {
    const brick = name.includes('brick');
    material.roughness = .86;
    finish = `
      vec3 grain = texture2D(streetSurface, plane * .33).rgb;
      float runoff = texture2D(streetSurface, plane * vec2(.65, .065)).g;
      diffuseColor.rgb *= (.55 + grain.g * .48 + grain.b * .28) * (.65 + runoff * .5);
      ${brick ? `
        vec4 scan = texture2D(streetBrick, plane / 3.);
        diffuseColor.rgb = mix(scan.rgb, vec3(dot(scan.rgb,vec3(.21,.72,.07))), .32) * (.41 + grain.r * .32) * (.65 + runoff * .42);
      ` : ''}
    `;
  } else if (name.startsWith('Window')) {
    material.color.multiplyScalar(.15);
    material.roughness = .32;
    material.emissiveIntensity *= .85;
    finish = '';
  } else {
    if (/neon|Warm white light/.test(name)) material.emissiveIntensity *= .65;
    if (/Coat |Umbrella /.test(name)) material.color.lerp(new THREE.Color('#353537'), .24);
    return;
  }
  material.onBeforeCompile = shader => {
    shader.uniforms.streetBrick = {value: masonry};
    shader.uniforms.streetSurface = {value: surface};
    shader.uniforms.streetInteriors = {value: interiors};
    shader.vertexShader = 'varying vec3 streetPosition;\nvarying vec3 streetNormal;\n' + shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      vec4 streetVertex = vec4(position, 1.);
      #ifdef USE_INSTANCING
        streetVertex = instanceMatrix * streetVertex;
      #endif
      streetPosition = (modelMatrix * streetVertex).xyz;
      streetNormal = mat3(modelMatrix) * normal;
    `);
    shader.fragmentShader = `
      uniform sampler2D streetSurface, streetInteriors, streetBrick;
      varying vec3 streetPosition, streetNormal;
    ` + shader.fragmentShader.replace('#include <color_fragment>', `
      #include <color_fragment>
      vec3 p = streetPosition;
      vec3 axis = abs(normalize(streetNormal));
      vec2 plane = axis.y > .7 ? p.xz : vec2(axis.x > axis.z ? -p.z : p.x, p.y);
      ${finish}
    `);
    if (name.includes('brick')) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <normal_fragment_maps>', `
        #include <normal_fragment_maps>
        float relief = texture2D(streetBrick, plane / 3.).a * .018;
        vec3 sx = dFdx(-vViewPosition), sy = dFdy(-vViewPosition);
        vec3 rx = cross(sy, normal), ry = cross(normal, sx);
        float det = dot(sx, rx);
        normal = normalize(max(abs(det), 1e-8) * normal - sign(det) * (rx * dFdx(relief) + ry * dFdy(relief)));
      `);
    }
    if (name.startsWith('Window')) {
      shader.fragmentShader = shader.fragmentShader.replace('#include <emissivemap_fragment>', `
        #include <emissivemap_fragment>
        vec3 eye = normalize(cameraPosition - p);
        float shift = (axis.x > axis.z ? -eye.z : eye.x) * .035;
        vec2 roomUV = vec2(plane.x / 13. + shift, (p.y - .38) / 2.6 - eye.y * .09);
        vec3 room = texture2D(streetInteriors, roomUV).rgb;
        float curtain = .85 + .15 * sin(plane.x * 14.);
        totalEmissiveRadiance *= p.y < 3.2 ? (.10 + room * 1.7) : (vec3(.26) + room * curtain);
      `);
    }
  };
  material.customProgramCacheKey = () => name.startsWith('Window') ? 'street-glass' : finish;
}

export function wetRoad(surface: THREE.Texture, asphalt: THREE.Texture, time: THREE.IUniform<number>, cars: THREE.Vector4[]) {
  const road = new Reflector(new THREE.PlaneGeometry(9.6, 80), {
    textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: .004,
  });
  road.rotation.x = -Math.PI / 2;
  road.position.set(0, .00035, -18);
  const material = road.material as THREE.ShaderMaterial;
  material.uniforms.streetSurface = {value: surface};
  material.uniforms.asphaltScan = {value: asphalt};
  material.uniforms.rainTime = time;
  material.uniforms.traffic = {value: cars};

  material.vertexShader = 'varying vec3 roadPosition;\n' + material.vertexShader.replace('vUv =', 'roadPosition = (modelMatrix * vec4(position, 1.)).xyz;\n vUv =');
  material.fragmentShader = `
    varying vec3 roadPosition;
    uniform sampler2D streetSurface, asphaltScan;
    uniform float rainTime;
    uniform vec4 traffic[2];
    vec2 impact(vec2 uv) {
      vec2 tile = floor(uv);
      float seed = fract(sin(dot(tile, vec2(17.13, 43.37))) * 4837.51);
      float age = fract(rainTime * 1.43 + seed * 26.);
      vec2 local = fract(uv) - .5 - .23 * vec2(sin(seed * 35.), cos(seed * 29.));
      float radius = length(local);
      float ring = (radius - .32 * age) / (.022 + fwidth(radius));
      return local / max(radius, .001) * ring * exp(-ring * ring) * (1. - age);
    }
  ` + material.fragmentShader
    .replace('vec4 base = texture2DProj( tDiffuse, vUv );', `
      vec2 metres = roadPosition.xz;
      vec3 grain = texture2D(streetSurface, metres * .59).rgb;
      float broad = texture2D(streetSurface, metres * vec2(.12,.065)).r;
      float water = smoothstep(.32, .68, broad * .72 + grain.g * .28);
      vec3 scan = texture2D(asphaltScan, metres / 2.).rgb;
      vec2 ripples = impact(metres * 2.6) * water;
      vec2 uv = vUv.xy / vUv.w + (scan.rg - .5) * mix(.016,.004,water) + (grain.gb - .5) * .006 + ripples * .004;
      vec2 blur = vec2(.0018, .007) * (1.2 - water * .8);
      vec3 reflection = texture2D(tDiffuse, uv).rgb * .4;
      reflection += texture2D(tDiffuse, uv + blur).rgb * .3;
      reflection += texture2D(tDiffuse, uv - blur).rgb * .3;
      float grazing = 1. - normalize(cameraPosition - roadPosition).y;
      // Downward-facing luminaires put localized light on the aggregate.
      float pools = 0.;
      const vec2 lamps[5] = vec2[5](vec2(-4.,1.), vec2(4.,-4.), vec2(-4.,-15.), vec2(4.,-27.), vec2(-4.,-36.));
      for (int i = 0; i < 5; i++) {
        vec2 d = metres - lamps[i];
        pools += pow(1. + dot(d,d)/22., -1.5);
      }
      vec3 asphalt = (vec3(.016,.019,.022) + vec3(.072,.047,.025)*pools)
                   * (.24 + 1.5*scan.b*scan.b + .28*grain.g) * (1. - water*.35);
      for (int i = 0; i < 2; i++) {
        vec2 heading = traffic[i].zw;
        vec2 d = metres - traffic[i].xy;
        vec2 local = vec2(dot(d, vec2(heading.y, -heading.x)), dot(d, heading));
        float contact = exp(-pow(abs(local.x)/.99, 4.) - pow(abs(local.y)/2.18, 6.));
        asphalt *= 1. - .85 * contact;
        float ahead = max(local.y - 1.7, 0.);
        float width = .28 + ahead * .19;
        float beams = exp(-pow((abs(local.x) - .68)/width, 2.))
                    * smoothstep(1.45, 2.75, local.y) * exp(-ahead * .24);
        float tail = exp(-pow((abs(local.x) - .68)/.44, 2.)) * exp(-abs(local.y+2.4)*1.5);
        asphalt += (vec3(.57,.65,.73) * beams + vec3(.42,.018,.009) * tail) * (.32 + scan.b);
      }
    `)
    .replace('vec4( blendOverlay( base.rgb, color ), 1.0 )', 'vec4(mix(asphalt, reflection, (.14 + .58 * water) * grazing * grazing), 1.)');
  return road;
}

// Continue the two corner elevations past the edge of the authored block.
// Batching each finish keeps the adjoining bays to a handful of extra draw calls.
export function adjoiningFacades(source: THREE.Group) {
  const finishes = new Map<string, THREE.MeshStandardMaterial>();
  source.traverse(object => {
    if (object instanceof THREE.Mesh && object.material instanceof THREE.MeshStandardMaterial) {
      finishes.set(object.material.name, object.material);
    }
  });
  const geometry = new THREE.BoxGeometry();
  const transform = new THREE.Object3D();
  const batches = new Map<string, THREE.Matrix4[]>();
  function box(finish: string, x: number, y: number, z: number, w: number, h: number, d: number) {
    transform.position.set(x, y, z);
    transform.scale.set(w, h, d);
    transform.updateMatrix();
    if (!batches.has(finish)) batches.set(finish, []);
    batches.get(finish)!.push(transform.matrix.clone());
  }
  for (const side of [-1, 1]) {
    const front = side < 0 ? -2.7 : -6.1;
    const height = side < 0 ? 13.6 : 17;
    box('Chalk mineral facade', side * 21.5, height / 2, front - 4, 17, height, 8);
    for (const y of [3.9, height - .4, height]) box('Weathered blue concrete', side * 21.5, y, front, 17.1, .18, .6);
    for (let bay = 0; bay < 7; bay++) {
      const x = side * (14.4 + bay * 2.35);
      for (let y = 2; y < height - 1; y += 3.5) {
        const finish = (bay + Math.floor(y) + side) % 3 === 0 ? 'Window | 0' : 'Window | 4';
        box('Deep recesses', x, y, front + .04, 1.53, 2.18, .12);
        box(finish, x, y, front + .13, 1.3, 1.98, .06);
        box('Deep recesses', x, y, front + .18, .045, 1.98, .05);
        box('Weathered blue concrete', x, y - 1.08, front + .15, 1.73, .13, .32);
      }
    }
  }
  for (const [finish, matrices] of batches) {
    const material = finishes.get(finish);
    if (!material) continue;
    const mesh = new THREE.InstancedMesh(geometry, material, matrices.length);
    matrices.forEach((matrix, index) => mesh.setMatrixAt(index, matrix));
    mesh.receiveShadow = true;
    source.add(mesh);
  }
}

// Scatter tapered leaves over the existing planter crowns, retaining their silhouettes.
export function streetPlanting(source: THREE.Group) {
  const crowns = source.children.find(object => object instanceof THREE.Mesh
    && object.material.name === 'Wax leaf green');
  if (!(crowns instanceof THREE.Mesh)) return;

  const sampler = new MeshSurfaceSampler(crowns).build();
  const leaf = new THREE.BufferGeometry();
  leaf.setAttribute('position', new THREE.Float32BufferAttribute([
    0, -.06, 0, -.032, -.006, .004, 0, .012, .018, .034, 0, .004, 0, .085, -.008,
  ], 3));
  leaf.setIndex([0, 2, 1, 0, 3, 2, 1, 2, 4, 2, 3, 4]);
  leaf.computeVertexNormals();
  const material = new THREE.MeshStandardMaterial({side: THREE.DoubleSide, roughness: .64});
  const foliage = new THREE.InstancedMesh(leaf, material, 5200);
  const transform = new THREE.Object3D(), normal = new THREE.Vector3(), color = new THREE.Color();
  for (let i = 0; i < foliage.count; i++) {
    sampler.sample(transform.position, normal);
    transform.quaternion.setFromUnitVectors(transform.up, normal);
    transform.rotateY(Math.random() * Math.PI * 2);
    transform.rotateX(.4 + Math.random() * .9);
    transform.scale.setScalar(.6 + Math.random() * .85);
    transform.updateMatrix();
    foliage.setMatrixAt(i, transform.matrix);
    color.setHSL(.20 + Math.random() * .045, .21 + Math.random() * .16, .15 + Math.random() * .16, THREE.SRGBColorSpace);
    foliage.setColorAt(i, color);
  }
  crowns.visible = false;
  foliage.receiveShadow = true;
  source.add(foliage);
}
