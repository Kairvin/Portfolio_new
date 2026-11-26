import * as THREE from 'three';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

type Section = [height: number, halfWidth: number, halfDepth: number, centreZ?: number];

// Cross sections of the garment in its joint's local coordinates. Keeping
// the cloth on the authored pivots preserves every original gait and turn.
function garment(sections: Section[], creases = .025) {
  const vertices: number[] = [], triangles: number[] = [];
  const sides = 24;
  sections.forEach(([y, width, depth, centre = 0], row) => {
    for (let i = 0; i < sides; i++) {
      const a = i / sides * Math.PI * 2;
      const fold = 1 + creases * (Math.sin(7*a + 3*y) + .55*Math.sin(5*a - 6*y));
      vertices.push(width * Math.cos(a) * fold, y, centre + depth * Math.sin(a) * fold);
      if (row) {
        const n = row*sides+i, next = row*sides+(i+1)%sides;
        triangles.push(n-sides, n, next, n-sides, next, next-sides);
      }
    }
  });
  const last = (sections.length-1)*sides;
  for (let i = 1; i < sides-1; i++) triangles.push(0,i,i+1,last,last+i+1,last+i);
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.Float32BufferAttribute(vertices,3));
  geometry.setIndex(triangles);
  geometry.computeVertexNormals();
  return geometry;
}

// These shapes replace the block-shaped clothing in the export. Faces,
// hands, bags, umbrella frames and their animation stay with each walker.
export function tailoredPiece(piece: THREE.Mesh, variant: number): THREE.BufferGeometry {
  const joint = piece.parent!.name;
  const finish = (piece.material as THREE.Material).name;
  if (/^Walker[ _]?body/.test(joint) && finish.startsWith('Coat')) {
    piece.geometry.computeBoundingBox();
    if (piece.geometry.boundingBox!.min.z < 0) {
      const long = variant % 3 === 1;
      const jacket = garment([
        [long ? .72 : .96,long ? .245 : .203,.147,.012],
        [long ? .75 : .98,long ? .247 : .207,.151,.01],[1.08,.201,.143],
        [1.16,.186,.142],[1.28,.211,.159,-.008],[1.39,.23,.16,-.012],
        [1.45,.251,.133],[1.49,.213,.117],[1.524,.115,.105],
      ],.04);
      const collar = garment([[1.49,.134,.106],[1.525,.118,.10],[1.56,.096,.092]]);
      const coat = mergeGeometries([jacket,collar])!;
      jacket.dispose();collar.dispose();
      return coat;
    }
  }
  if (joint.startsWith('Hip') && finish==='Indigo cotton') return garment([
    [-.46,.071,.08,-.02],[-.414,.084,.094,-.018],[-.38,.087,.1,-.016],[-.29,.09,.101,-.011],
    [-.18,.10,.115],[-.06,.115,.132,.006],[.034,.114,.13,.006],
  ],.045);
  if (joint.startsWith('Knee') && finish==='Indigo cotton') return garment([
    [-.419,.071,.073],[-.40,.079,.081,-.006],[-.38,.071,.077],[-.356,.079,.083,.005],
    [-.29,.073,.076,.011],[-.19,.080,.090,.016],[-.10,.081,.095,.011],[-.035,.074,.077],[.035,.079,.089,-.013],
  ],.05);
  if (joint.startsWith('Shoulder') && finish.startsWith('Coat')) return garment([
    [-.34,.065,.073],[-.295,.077,.083],[-.265,.071,.075],[-.19,.078,.087],
    [-.10,.087,.096],[-.02,.092,.099],[.033,.078,.085],[.064,.043,.06],
  ],.035);
  if (joint.startsWith('Elbow') && finish.startsWith('Coat')) return garment([
    [-.26,.057,.064,-.015],[-.242,.061,.068,-.014],[-.224,.06,.064,-.014],[-.195,.067,.072,-.012],
    [-.13,.068,.074,-.009],[-.06,.074,.081],[.027,.069,.077],
  ],.04);
  if (finish==='Charcoal shoes') return garment([
    [-.466,.076,.149,-.065],[-.452,.081,.151,-.07],[-.43,.08,.149,-.07],
    [-.412,.075,.139,-.067],[-.388,.071,.103,-.04],[-.36,.064,.073,.004],[-.34,.06,.065,.007],
  ],.006);
  if (finish.startsWith('Umbrella')) {
    const canopy = garment([[2.27,.73,.73],[2.322,.65,.65],[2.401,.48,.48],[2.474,.25,.25],[2.51,.025,.025]],.035);
    canopy.translate(.26,0,-.03);
    return canopy;
  }
  return piece.geometry.clone();
}
