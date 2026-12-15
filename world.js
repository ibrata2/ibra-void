import { clamp, districts } from './rules.js';

export const districtWidth = 154;
export const worldLimit = districtWidth - 7;
export const zones = districts.map((district, index) => ({
  district,
  x: (index % 2 - .5) * districtWidth,
  z: (Math.floor(index / 2) - .5) * districtWidth
}));

export function zoneAt(x, z) {
  return zones[Number(x >= 0) + 2 * Number(z >= 0)];
}

export function fallingPose(time, size, height, startY) {
  const anticipate = clamp(.09 + size * .028, .1, .31);
  const tipping = clamp(time / anticipate, 0, 1);
  const falling = Math.max(0, time - anticipate);
  const depth = 11 * falling * falling;
  return {
    angle: tipping * (.39 + Math.min(size, 6) * .095) + Math.min(.38, falling * .42),
    shift: 1 - Math.exp(-5 * time),
    y: startY - depth,
    done: depth > height + .6
  };
}
