import { faceRows } from './binary-face';
export const WIDTH = 600;
export const HEIGHT = 720;
export type Grain = {
  digit: '0' | '1'; tx: number; ty: number; x: number; y: number;
  tone: number; delay: number; duration: number; originX: number;
  ox: number; oy: number; vx: number; vy: number; settled: boolean;
};
export function createGrains(compact = false): Grain[] {
  let seed = 73;
  const random = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; };
  const grains: Grain[] = [];
  const step = compact ? 2 : 1;
  for (let row = 0; row < faceRows.length; row += step) {
    for (let col = 0; col < faceRows[row].length; col += step) {
      const code = faceRows[row][col];
      if (code === '.') continue;
      const tx = 24 + col * 8.5, ty = 48 + row * 9.5;
      const originX = tx + (random() - .5) * 48;
      grains.push({
        digit: random() > .5 ? '1' : '0', tx, ty, x: originX, y: -18,
        tone: 28 + parseInt(code, 16) * 15,
        delay: (1 - row / 65) * 3500 + random() * 650 + Math.abs(col - 33) * 9,
        duration: 1300 + random() * 650, originX,
        ox: 0, oy: 0, vx: 0, vy: 0, settled: false,
      });
    }
  }
  return grains;
}
export function placeFallingGrain(grain: Grain, time: number) {
  const t = Math.min(1, Math.max(0, (time - grain.delay) / grain.duration));
  grain.x = grain.originX + (grain.tx - grain.originX) * t;
  grain.y = -18 + (grain.ty + 18) * t * t;
  grain.settled = t === 1;
  return t;
}
export function moveGrain(grain: Grain, dt: number, pointer: {x: number; y: number} | null) {
  // Damped spring: pointer displacement is reversible and carries velocity.
  let fx = 0, fy = 0;
  if (pointer) {
    const dx = grain.tx + grain.ox - pointer.x, dy = grain.ty + grain.oy - pointer.y;
    const distance = Math.hypot(dx, dy);
    if (distance < 115) {
      const force = (1 - distance / 115) * 18000;
      fx = (distance > .1 ? dx / distance : 1) * force;
      fy = (distance > .1 ? dy / distance : -1) * force;
    }
  }
  grain.vx += (-110 * grain.ox - 16 * grain.vx + fx) * dt;
  grain.vy += (-110 * grain.oy - 16 * grain.vy + fy) * dt;
  grain.ox += grain.vx * dt;
  grain.oy += grain.vy * dt;
  if (fx === 0 && fy === 0 && Math.abs(grain.ox) + Math.abs(grain.oy) + Math.abs(grain.vx) + Math.abs(grain.vy) < .04) {
    grain.ox = grain.oy = grain.vx = grain.vy = 0;
  }
  return grain.ox !== 0 || grain.oy !== 0 || grain.vx !== 0 || grain.vy !== 0;
}
