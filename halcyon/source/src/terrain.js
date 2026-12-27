import { CatmullRomCurve3, Vector3 } from 'three';
import { clamp, fbm, mix, noise, smoothstep } from './math.js';

export const COTTAGE = { x: -10, z: 2.2, yaw: -.26, level: 6.5 };
export const BEACON = { x: 19.7, z: -4.7, yaw: -.76, level: 11.85, scale: .78 };

// One grid for the mesh, shoreline, footpath, buildings and camera clearance.
// At 20 cm per sample the turf can curl down over quite narrow rock ledges.
export const DX = .2, NX = 480, NZ = 320;
const count = (NX + 1) * (NZ + 1);
const elevation = new Float32Array(count);
const coast = new Float32Array(count);
const path = new Float32Array(count).fill(3);
const sq = x => x * x;
const hill = (x, z, w, d) => Math.exp(-sq(x / w) - sq(z / d));

function buildRelief() {
  for (let j = 0, i = 0; j <= NZ; j++) for (let k = 0; k <= NX; k++, i++) {
    const x = (k - NX / 2) * DX, z = (j - NZ / 2) * DX;
    const u = x / 39, v = (z + x * .10) / 21.2;
    const a = Math.atan2(v, u);
    const rim = 1 + .085 * Math.sin(3*a - .6) + .063 * Math.cos(5*a + .2)
      - .039 * Math.cos(8*a - .8) + .035 * Math.sin(13*a);
    const inlet = 6.8 * hill(x - 4, z - 18, 6.4, 10) + 3.8 * hill(x + 8, z + 20, 6, 8);
    const crags = fbm(x*.25 + 10, z*.25 - 7) - .47;
    const d = (rim - Math.hypot(u, v)) * 26 - inlet + 4.3 * crags
      + .65 * (noise(x*1.7,z*1.7) - .5);
    coast[i] = d;
    if (d < -2) {
      elevation[i] = d * .85;
      continue;
    }

    // A high western ridge and an exposed eastern cape shelter the small valley.
    const knoll = hill(x + 22, z + 6, 11.4, 10.7);
    let top = 4.3 + 9.7 * knoll + 3.1 * hill(x + 23, z - 9, 8, 9)
      + 7.8 * hill(x - 23, z + 6.8, 15, 13.5)
      + 2.9 * hill(x + 1, z + 10, 15, 9)
      + 1.1 * hill(x + 9, z, 10, 9)
      - 2.35 * hill(x - .8, z - 13, 7, 8) - 1.6 * hill(x-12,z-16,6,7);
    top += 1.74 * (fbm(x*.09, z*.105) - .46) + crags * .32;
    const yard = 1 - smoothstep(2.85, 9.4, Math.hypot(x - COTTAGE.x, (z - COTTAGE.z)*1.13));
    const apron = 1 - smoothstep(2.25, 8.8, Math.hypot(x - BEACON.x, z - BEACON.z));
    top = mix(mix(top, COTTAGE.level, yard), BEACON.level, apron);

    const width = 2.6 + 2.75 * noise(x*.105, z*.105) + 4.6 * hill(x - .5, z - 13, 7, 7);
    const face = smoothstep(.35, width, d);
    const shelf = d * .83 + .82 * crags;
    elevation[i] = mix(shelf, top, face)
      + face * (1 - face) * (crags * 5 + .76 * Math.sin(d*5 + x*.32));
  }
}

function steps(site, distance) {
  return [site.x + Math.sin(site.yaw)*distance, site.z + Math.cos(site.yaw)*distance];
}

// Rasterise the distance to the trail once. Both blades and soil use this field.
function tracePath() {
  const points = [
    steps(COTTAGE, 1.4), steps(COTTAGE, 2.65), [-8.6, 5.65], [-5, 5.6],
    [-1.5, 4.15], [2.4, 4.25], [6.2, 3.7], [10.3, .6],
    [14.3, -.4], [16.8, -2.2], steps(BEACON, 1.85), steps(BEACON, .9)
  ].map(([x,z]) => new Vector3(x, 0, z));
  const trail = new CatmullRomCurve3(points).getSpacedPoints(420);
  for (const p of trail) {
    const cx = Math.round(p.x/DX) + NX/2, cz = Math.round(p.z/DX) + NZ/2;
    for (let j = cz-6; j <= cz+6; j++) for (let k = cx-6; k <= cx+6; k++) {
      const i = j * (NX+1) + k;
      const r = sq((k - NX/2)*DX - p.x) + sq((j - NZ/2)*DX - p.z);
      if (r < path[i]*path[i]) path[i] = Math.sqrt(r);
    }
  }
}

// Interpolate the same two triangles used by PlaneGeometry, even on a cliff.
function sample(data, x, z) {
  const u = clamp(x/DX + NX/2, 0, NX - .0001), v = clamp(z/DX + NZ/2, 0, NZ - .0001);
  const k = Math.floor(u), j = Math.floor(v), a = u - k, b = v - j;
  const i = j*(NX+1) + k, next = i + NX+1;
  if (a+b < 1) return data[i]*(1-a-b) + data[i+1]*a + data[next]*b;
  return data[next+1]*(a+b-1) + data[i+1]*(1-b) + data[next]*(1-a);
}

export const islandHeight = (x, z) => sample(elevation, x, z);
export const shoreDistance = (x, z) => sample(coast, x, z);
export const trailDistance = (x, z) => sample(path, x, z);
export function turfCover(x, z, normalY) {
  const d = shoreDistance(x,z);
  return mix(smoothstep(1.5, 3.6, d + noise(x*.76,z*.76)*1.42)
    * smoothstep(.41,.83,normalY),1,smoothstep(4.3,6.8,d));
}
buildRelief();
tracePath();
