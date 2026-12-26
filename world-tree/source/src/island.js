import { seeded, makeBatcher, palette } from './builders.js';
import * as THREE from 'three';
import { createHangingGarden } from './garden.js';

// Everything in this landscape is built from geometry. No image or model assets.
export function createIsland() {
  const group = new THREE.Group();
  const RX = 12.8, RZ = 10.8;
  const random = seeded(78231);
  const TAU = Math.PI * 2;
  const color = (value) => new THREE.Color(value);
  const surfaceHeight = (x, z) => 0.17 + Math.sin(x * .42 + .3) * .105 + Math.cos(z * .44) * .09 + Math.sin(x * .29 + z * .37) * .055;
  const outline = a => 1 + .027 * Math.sin(a * 5 + .4) + .022 * Math.sin(a * 9 + 1.5) + .012 * Math.cos(a * 17);
  const boundary = a => ({ x: Math.cos(a) * RX * outline(a), z: Math.sin(a) * RZ * outline(a) });
  const inside = (x, z, margin = 0) => Math.hypot(x / RX, z / RZ) < outline(Math.atan2(z / RZ, x / RX)) - margin;

  const waterSources = [.64, 2.04].map((a, i) => {
    const p = boundary(a);
    return { x: p.x, y: surfaceHeight(p.x, p.z) + .1, z: p.z, width: i ? .94 : 1.31, drop: i ? 23 : 26, angle: a };
  });
  const mat = palette({
    terrain: { vertexColors: true, flatShading: true },
    dirt: '#716149',
    path: '#b6a581',
    flagstone: { color: '#c9b997', flatShading: true },
    stone: { color: '#938a73', flatShading: true },
    darkStone: { color: '#596a70', flatShading: true },
    wood: { color: '#835633', roughness: .96 },
    plank: { color: '#ae8150', roughness: .96 },
    lightWood: { color: '#c29b68', roughness: .96 },
    beam: '#503b2a',
    roof: '#5a7377', roofAlt: '#6e8581', roofDark: '#455e63',
    plaster: '#d4c5a2',
    window: { color: '#8caca2', emissive: '#ffc374', emissiveIntensity: .02, roughness: .4 },
    iron: { color: '#3d4544', roughness: .7, metalness: .4 },
    root: '#685640',
    leaf: { color: '#538d4e', flatShading: true },
    grass: { vertexColors: true, side: THREE.DoubleSide, emissive: '#739c48', emissiveIntensity: .075 },
    flowerStem: '#466b36',
    flowerCream: { color: '#fff1b7', emissive: '#eed47a', emissiveIntensity: .03, roughness: .9 },
    flowerPink: '#dd97af',
    flowerBlue: '#b2badb',
    flowerGold: '#efc35f',
    flowerCenter: '#b98b36',
    soil: '#66513b',
  });

  const { add, beam, box, cube, cylinder, finish } = makeBatcher(group, 7);
  const pebbleGeometry = new THREE.IcosahedronGeometry(1, 0);
  const sphereLow = new THREE.SphereGeometry(1, 7, 5);
  const cone = new THREE.ConeGeometry(1, 1, 7);
  function mesh(geometry, material, cast = true) {
    const m = new THREE.Mesh(geometry, material);
    m.receiveShadow = true;
    m.castShadow = cast;
    group.add(m);
  }

  // Slightly rolling cap, tessellated so sunlight makes soft organic variations.
  const sectors = 112, rings = 16;
  const topPositions = [], topColors = [], topIndices = [];
  const greenA = color('#356740'), greenB = color('#84a944'), edgeGreen = color('#537a39');
  for (let r = 0; r <= rings; r++) {
    const radial = r / rings;
    for (let i = 0; i <= sectors; i++) {
      const a = i / sectors * TAU;
      const edge = boundary(a);
      const x = edge.x * radial, z = edge.z * radial;
      topPositions.push(x, surfaceHeight(x, z) - Math.pow(radial, 14) * .075, z);
      const variation = .5 + .23 * Math.sin(x * .7 + z * .4) + .16 * Math.cos(z * .9 - x * .3);
      const c = greenA.clone().lerp(greenB, variation).lerp(edgeGreen, Math.pow(radial, 12) * .6);
      topColors.push(c.r, c.g, c.b);
      if (r < rings && i < sectors) {
        const k = r * (sectors + 1) + i;
        topIndices.push(k, k + 1, k + sectors + 1, k + 1, k + sectors + 2, k + sectors + 1);
      }
    }
  }
  const top = new THREE.BufferGeometry();
  top.setAttribute('position', new THREE.Float32BufferAttribute(topPositions, 3));
  top.setAttribute('color', new THREE.Float32BufferAttribute(topColors, 3));
  top.setIndex(topIndices); top.computeVertexNormals();
  mesh(top, mat.terrain);

  // Rock rings have independent jitter, preserving the complete deep 3D mass.
  const rockLevels = [0, -.7, -1.65, -3.3, -5.45, -8.0, -10.8, -13.3, -15.6, -17.3];
  const rockScales = [1, 1.015, .99, .94, .86, .73, .6, .43, .25, .055];
  const rockSectors = sectors, rockRows = [];
  for (let r = 0; r < rockLevels.length; r++) {
    const row = [];
    for (let i = 0; i < rockSectors; i++) {
      const a = i / rockSectors * TAU;
      const edge = boundary(a);
      let jitter = r === 0 ? 1 : 1 + random(-.055, .055) + .032 * Math.sin(a * 7 + r * 1.4);
      if (r > 0 && r < 5 && waterSources.some(s => Math.abs(a - s.angle)<.19)) {
        jitter = Math.min(jitter, .925);
      }
      const horizontalDrift = (1 - rockScales[r]) * .9;
      row.push(new THREE.Vector3(edge.x * rockScales[r] * jitter - horizontalDrift, rockLevels[r] + (r === 0 ? surfaceHeight(edge.x, edge.z) - .075 : random(-.28, .28)), edge.z * rockScales[r] * jitter + horizontalDrift * .25));
    }
    rockRows.push(row);
  }
  const cliffPositions = [], cliffColors = [];
  const strata = ['#535337', '#53483b', '#645b4d', '#776a5f', '#595d60', '#605e60', '#455261', '#4b5660', '#465569'];
  for (let r = 0; r < rockRows.length - 1; r++) {
    for (let i = 0; i < rockSectors; i++) {
      const next = (i + 1) % rockSectors;
      const tris = [[rockRows[r][i], rockRows[r][next], rockRows[r + 1][i]], [rockRows[r][next], rockRows[r + 1][next], rockRows[r + 1][i]]];
      for (const tri of tris) {
        const c = color(strata[r]).multiplyScalar(random(.81, 1.12));
        // Broad alternating veins, with individual faceted faces catching light.
        c.lerp(color('#c6a77c'), .07 + .2 * Math.max(0, Math.sin(i * .37 + r * 2)));
        c.lerp(color('#526771'), Math.max(0, Math.sin(i * .23 + .5) - .35) * .36);
        for (const point of tri) { cliffPositions.push(point.x, point.y, point.z); cliffColors.push(c.r, c.g, c.b); }
      }
    }
  }
  for (let i = 0; i < rockSectors; i++) {
    const c = color('#556770');
    for (const p of [rockRows.at(-1)[i], rockRows.at(-1)[(i + 1) % rockSectors], new THREE.Vector3(-.85, -17.65, .2)]) {
      cliffPositions.push(p.x, p.y, p.z); cliffColors.push(c.r, c.g, c.b);
    }
  }
  const cliff = new THREE.BufferGeometry();
  cliff.setAttribute('position', new THREE.Float32BufferAttribute(cliffPositions, 3));
  cliff.setAttribute('color', new THREE.Float32BufferAttribute(cliffColors, 3)); cliff.computeVertexNormals();
  mesh(cliff, mat.terrain);
  const garden = createHangingGarden(boundary, surfaceHeight, waterSources, rockRows);
  group.add(garden);

  // Individual ledges break the smooth cone silhouette, especially from below.
  for (let i = 0; i < 38; i++) {
    const a = random(0, TAU), level = random(.15, .75), edge = boundary(a);
    const scale = 1 - level * .62;
    add(pebbleGeometry, i % 3 ? mat.stone : mat.darkStone, edge.x * scale, -level * 14 - .3, edge.z * scale, random(.35, .85), random(.45, 1.35), random(.35, .8), random(0, 2), a, random(0, 2));
  }

  const paths = [];
  function makePath(points, width) {
    const curve = new THREE.CatmullRomCurve3(points.map(([x, z]) => new THREE.Vector3(x, surfaceHeight(x, z) + .025, z)));
    const samples = curve.getPoints(90);
    paths.push({ samples, width });
    const positions = [], indices = [];
    for (let i = 0; i < samples.length; i++) {
      const p = samples[i], tangent = curve.getTangent(i / (samples.length - 1));
      const side = new THREE.Vector3(tangent.z, 0, -tangent.x).normalize();
      const uneven = width * (.92 + .1 * Math.sin(i * .6));
      for (const sign of [-1, 1]) {
        const x = p.x + side.x * uneven * .5 * sign, z = p.z + side.z * uneven * .5 * sign;
        positions.push(x, surfaceHeight(x, z) + .018, z);
      }
      if (i < samples.length - 1) { const k = i * 2; indices.push(k, k + 2, k + 1, k + 1, k + 2, k + 3); }
      if (i % 3 === 0) {
        const x = p.x + random(-width * .2, width * .2), z = p.z + random(-width * .12, width * .12);
        add(pebbleGeometry, mat.flagstone, x, surfaceHeight(x, z) + .045, z, random(.2, .36), random(.026, .05), random(.16, .29), 0, random(0, TAU));
      }
      if (i % 5 === 0) for (const sign of [-1, 1]) {
        const x = p.x + side.x * width * .56 * sign, z = p.z + side.z * width * .56 * sign;
        add(pebbleGeometry, mat.stone, x, surfaceHeight(x, z) + .05, z, random(.07, .14), random(.05, .09), random(.06, .12), 0, random(0, TAU));
      }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3)); geometry.setIndex(indices); geometry.computeVertexNormals(); mesh(geometry, mat.path, false);
  }
  makePath([[.3, 10.35], [-.1, 8.7], [-1.2, 7.1], [-2.6, 6], [-4.5, 5.55], [-6.1, 5.3]], 1.05);
  makePath([[-1.8, 6.5], [.4, 6], [2.7, 5.7], [4.25, 5.4], [5.95, 5.35]], .93);
  makePath([[-3.6, 5.8], [-4.05, 3.4], [-4.6, 1.2], [-6.2, -.3], [-7.8, -1.6]], .72);
  const nearPath = (x, z, extra = 0) => paths.some(p => p.samples.some((s, i) => i % 4 === 0 && (x - s.x) ** 2 + (z - s.z) ** 2 < (p.width * .57 + extra) ** 2));

  const cabins = [];
  const chimneyPositions = [];
  const cabinLights = [];
  function makeCabin(x, z, rotation, scale = 1, small = false) {
    const y = surfaceHeight(x, z) + .08;
    const parent = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), rotation), new THREE.Vector3(scale, scale, scale));
    const localPoint = (lx, ly, lz) => new THREE.Vector3(lx, ly, lz).applyMatrix4(parent);
    cabins.push({ x, z, radius: 2.2 * scale });
    const w = 3.05, d = 2.5, wall = 1.8, roofRise = 1.16, base = .24;
    const roofSlope = Math.atan2(roofRise, w / 2 + .28), roofLength = Math.hypot(roofRise, w / 2 + .28);
    // Plinth, wide board walls, and visible foundation blocks.
    box(0, .08, 0, w + .2, .25, d + .2, mat.darkStone, 0, 0, parent);
    box(0, base + wall / 2, 0, w, wall, d, mat.plaster, 0, 0, parent);
    for (let zz = -1.1; zz <= 1.1; zz += .55) for (const xx of [-1.52, 1.52]) {
      box(xx, .035, zz, .3, .25 + random(0, .08), .46, mat.stone, 0, 0, parent);
    }
    // Side siding has alternating individual boards, separated by thin seams.
    for (let j = 0; j < 10; j++) {
      const xx = -w / 2 + .15 + j * (w / 10);
      for (const sign of [-1, 1]) box(xx, base + wall / 2, sign * (d / 2 + .012), w / 10 - .016, wall, .045, j % 3 ? mat.plank : mat.lightWood, 0, 0, parent);
    }
    for (let j = 0; j < 8; j++) for (const sign of [-1, 1]) {
      box(sign * (w / 2 + .025), base + wall / 2, -d / 2 + .156 + j * d / 8, .045, wall, d / 8 - .015, j % 3 ? mat.plank : mat.wood, 0, 0, parent);
    }
    for (const xx of [-w / 2, w / 2]) for (const zz of [-d / 2, d / 2]) box(xx, base + wall / 2, zz, .14, wall + .15, .14, mat.beam, 0, 0, parent);
    for (const zz of [-d / 2 - .04, d / 2 + .04]) for (const yy of [base + .07, base + wall - .05]) box(0, yy, zz, w + .14, .13, .12, mat.beam, 0, 0, parent);
    // Solid triangular gables, with a sunburst of tiny timber boards.
    const gable = new THREE.BufferGeometry();
    gable.setAttribute('position', new THREE.Float32BufferAttribute([-w / 2, 0, 0, w / 2, 0, 0, 0, roofRise, 0], 3)); gable.computeVertexNormals();
    add(gable, mat.plank, 0, base + wall, d / 2 + .015, 1, 1, 1, 0, 0, 0, parent);
    add(gable, mat.plank, 0, base + wall, -d / 2 - .015, 1, 1, 1, 0, Math.PI, 0, parent);
    for (const zz of [-d / 2 - .055, d / 2 + .055]) {
      beam([-w / 2, base + wall, zz], [0, base + wall + roofRise, zz], .105, mat.beam, parent);
      beam([w / 2, base + wall, zz], [0, base + wall + roofRise, zz], .105, mat.beam, parent);
      box(0, base + wall + roofRise * .38, zz, .09, roofRise * .83, .09, mat.beam, 0, 0, parent);
    }
    // Overlapping hand laid shingles. Continuous dark under-roof fills seams.
    for (const side of [-1, 1]) {
      box(side * (w / 2 + .28) / 2, base + wall + roofRise / 2, 0, roofLength, .12, d + .57, mat.roofDark, 0, -side * roofSlope, parent);
      const rowCount = 7, colCount = 11;
      for (let row = 0; row < rowCount; row++) {
        const u = (row + .5) / rowCount;
        const xx = side * ((w / 2 + .28) * u);
        const yy = base + wall + roofRise * (1 - u) + .085;
        for (let col = 0; col < colCount; col++) {
          const zz = -(d + .56) / 2 + (col + .5) * (d + .56) / colCount;
          const material = (col + row * 3) % 7 === 0 ? mat.roofDark : (col + row) % 3 ? mat.roof : mat.roofAlt;
          box(xx, yy + random(-.006, .006), zz, roofLength / rowCount + .055, .063, (d + .56) / colCount - .012, material, 0, -side * roofSlope, parent);
        }
      }
      for (const zz of [-d / 2 - .31, d / 2 + .31]) {
        beam([side * (w / 2 + .32), base + wall - .02, zz], [0, base + wall + roofRise + .07, zz], .12, mat.beam, parent);
      }
      box(side * (w / 2 + .3), base + wall - .01, 0, .13, .15, d + .65, mat.beam, 0, 0, parent);
    }
    box(0, base + wall + roofRise + .08, 0, .16, .14, d + .7, mat.roofDark, 0, 0, parent);
    // Front door, threshold and porch steps.
    box(-.48, base + .63, d / 2 + .047, .69, 1.26, .1, mat.beam, 0, 0, parent);
    for (let i = 0; i < 5; i++) box(-.48 - .28 + i * .14, base + .6, d / 2 + .109, .126, 1.14, .035, i % 2 ? mat.wood : mat.plank, 0, 0, parent);
    for (const yy of [base + .25, base + .95]) box(-.48, yy, d / 2 + .14, .65, .07, .045, mat.beam, 0, 0, parent);
    add(sphereLow, mat.iron, -.25, base + .62, d / 2 + .175, .04, .04, .04, 0, 0, 0, parent);
    box(-.48, .15, d / 2 + .3, 1.15, .21, .52, mat.lightWood, 0, 0, parent);
    box(-.48, .045, d / 2 + .66, 1.28, .1, .36, mat.stone, 0, 0, parent);
    const makeWindow = (wx, wy, wz, side = false) => {
      const ry = side ? Math.PI / 2 : 0;
      box(wx, wy, wz, .72, .78, .085, mat.beam, ry, 0, parent);
      const normal = side ? new THREE.Vector3(.055, 0, 0) : new THREE.Vector3(0, 0, .055);
      box(wx + normal.x, wy, wz + normal.z, .57, .62, .038, mat.window, ry, 0, parent);
      box(wx + normal.x * 1.45, wy, wz + normal.z * 1.45, .045, .65, .04, mat.lightWood, ry, 0, parent);
      box(wx + normal.x * 1.5, wy, wz + normal.z * 1.5, .61, .045, .045, mat.lightWood, ry, 0, parent);
      const edge = side ? .14 : 0;
      box(wx + edge, wy - .44, wz + (side ? 0 : .12), .91, .11, .26, mat.beam, ry, 0, parent);
      // Flower box beneath the sunward front window.
      if (!side) {
        box(wx, wy - .57, wz + .15, .83, .19, .25, mat.wood, 0, 0, parent);
        for (let i = 0; i < 7; i++) {
          const fx = wx - .33 + i * .11;
          add(sphereLow, mat.leaf, fx, wy - .43 + random(0, .07), wz + .17, .12, .13, .1, 0, 0, 0, parent);
          add(sphereLow, i % 2 ? mat.flowerPink : mat.flowerCream, fx, wy - .34 + random(0, .08), wz + .18, .055, .04, .055, 0, 0, 0, parent);
        }
      }
    };
    makeWindow(.77, base + 1.03, d / 2 + .07);
    makeWindow(w / 2 + .07, base + 1.04, .06, true);
    // Far walls face the pine grove. Recessed timber shutters and amber
    // windows remain visible when the viewer orbits behind the cottages.
    for (const x of [-.71,.71]) {
      const wy = base+.98;
      box(x,wy,-d/2-.066,.68,.82,.073,mat.beam,0,0,parent);
      box(x,wy,-d/2-.113,.51,.64,.05,mat.window,0,0,parent);
      box(x,wy,-d/2-.153,.048,.69,.036,mat.lightWood,0,0,parent);
      box(x,wy,-d/2-.154,.56,.043,.037,mat.lightWood,0,0,parent);
      box(x,wy-.42,-d/2-.14,.82,.1,.235,mat.wood,0,0,parent);
      for(const sign of [-1,1]){
        const wx=x+sign*.461;
        box(wx,wy,-d/2-.082,.222,.75,.074,mat.roof,0,0,parent);
        for(const o of [-.19,.19])box(wx,wy+o,-d/2-.128,.222,.058,.033,mat.roofDark,0,0,parent);
      }
    }
    // A tiny circular attic window with a wooden diamond frame.
    add(cylinder, mat.beam, 0, base + wall + .43, d / 2 + .065, .235, .07, .235, Math.PI / 2, 0, 0, parent);
    add(cylinder, mat.window, 0, base + wall + .43, d / 2 + .107, .17, .035, .17, Math.PI / 2, 0, 0, parent);
    box(0, base + wall + .43, d / 2 + .13, .025, .34, .025, mat.lightWood, 0, 0, parent);
    box(0, base + wall + .43, d / 2 + .13, .34, .025, .025, mat.lightWood, 0, 0, parent);
    // Porch canopy, posts and braces introduce a second scale of carpentry.
    if (!small) {
      const porchZ = d / 2 + .52;
      add(cube, mat.roof, -.48, base + 1.48, porchZ, 1.16, .1, 1.05, .13, 0, 0, parent);
      for (const xx of [-1.03, .07]) {
        box(xx, base + .7, d / 2 + 1, .075, 1.45, .075, mat.beam, 0, 0, parent);
        beam([xx, base + 1.05, d / 2 + 1], [xx + (xx < -.5 ? .2 : -.2), base + 1.4, d / 2 + 1], .05, mat.lightWood, parent);
      }
    }
    // Masonry chimney with offsets and a broad cap.
    for (let k = 0; k < 5; k++) {
      box(.84, base + wall + .6 + k * .19, -.52, .4 + (k === 4 ? .13 : 0), .19, .43 + (k === 4 ? .13 : 0), k % 2 ? mat.stone : mat.darkStone, 0, 0, parent);
      if (k < 4) box(.84 + (k % 2 ? -.045 : .045), base + wall + .6 + k * .19, -.295, .027, .16, .012, mat.dirt, 0, 0, parent);
    }
    chimneyPositions.push(localPoint(.84, base + wall + 1.54, -.52));
    const light = new THREE.PointLight('#ffc989', 0, 5.2 * scale, 2);
    light.position.copy(localPoint(.4, 1.18, 1.69)); group.add(light); cabinLights.push(light);
    // Firewood, a barrel, a planter and a little bench at the house's side.
    for (let j = 0; j < 3; j++) for (let k = 0; k < 5 - j; k++) {
      add(cylinder, mat.wood, -1.7, .16 + j * .16, -.65 + k * .18, .085, .62, .085, 0, 0, Math.PI / 2, parent);
      add(cylinder, mat.lightWood, -2.015, .16 + j * .16, -.65 + k * .18, .063, .012, .063, 0, 0, Math.PI / 2, parent);
    }
    add(cylinder, mat.wood, 1.98, .36, -.85, .28, .69, .28, 0, 0, 0, parent);
    for (const yy of [.13, .56]) add(cylinder, mat.iron, 1.98, yy, -.85, .292, .035, .292, 0, 0, 0, parent);
    box(1.8, .37, .95, .38, .09, 1.14, mat.lightWood, 0, 0, parent);
    for (const zz of [.56, 1.34]) box(1.8, .18, zz, .28, .36, .09, mat.beam, 0, 0, parent);
  }
  makeCabin(-6.25, 3.5, .12, .98);
  makeCabin(5.8, 3.55, -.22, .88);
  makeCabin(-7.8, -3.0, .46, .61, true);

  // Short, hand built fences avoid a solid wall around this open garden.
  function fence(points) {
    for (let i = 0; i < points.length; i++) {
      const [x, z] = points[i], y = surfaceHeight(x, z);
      box(x, y + .36, z, .09, .77, .09, mat.wood, random(-.06, .06), random(-.04, .04));
      add(cone, mat.lightWood, x, y + .79, z, .07, .11, .07, 0, Math.PI / 4);
      if (i) {
        const [px, pz] = points[i - 1], py = surfaceHeight(px, pz);
        for (const h of [.26, .55]) beam([px, py + h, pz], [x, y + h, z], .055, mat.plank);
      }
    }
  }
  fence([[-9.4, 3.6], [-9.35, 4.65], [-8.7, 5.65], [-7.7, 6.12]]);
  fence([[7.6, 6.4], [8.52, 5.7], [8.9, 4.6], [8.9, 3.55]]);
  fence([[-3.8, 8.75], [-4.85, 8.4], [-5.78, 7.9]]);

  // The garden beds have a raised timber border, rich earth and rows of plants.
  function gardenBed(x, z, w, d, angle) {
    const y = surfaceHeight(x, z);
    const parent = new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle), new THREE.Vector3(1, 1, 1));
    box(0, .035, 0, w, .075, d, mat.soil, 0, 0, parent);
    for (const sign of [-1, 1]) { box(sign * w / 2, .105, 0, .075, .17, d + .12, mat.wood, 0, 0, parent); box(0, .105, sign * d / 2, w, .17, .075, mat.wood, 0, 0, parent); }
    for (let i = 0; i < 5; i++) for (let j = 0; j < 3; j++) {
      const px = (i / 4 - .5) * (w - .25), pz = (j / 2 - .5) * (d - .2);
      for (let k = 0; k < 4; k++) add(sphereLow, mat.leaf, px + random(-.055, .055), .15, pz + random(-.05, .05), .1, .055, .17, .3, k * Math.PI / 2, random(-.4, .4), parent);
      add(sphereLow, (i + j) % 3 ? mat.flowerCream : mat.flowerGold, px, .23, pz, .038, .04, .038, 0, 0, 0, parent);
    }
  }
  gardenBed(-8.35, 6.15, 1.5, .9, -.2);
  gardenBed(7.9, 5.9, 1.3, .82, .4);

  // Each low tuft fans into five genuinely tapered blades; the outward lean
  // makes soft meadow cover instead of a field of upright dark stems.
  const blade = new THREE.BufferGeometry();
  const bladePositions = [], bladeColors = [], bladeIndices = [];
  const bladeBase = color('#c8d69d'), bladeMid = color('#e1edb5'), bladeTip = color('#ffffff');
  for (let j = 0; j < 5; j++) {
    const a = j * TAU / 5 + .2, dx = Math.cos(a), dz = Math.sin(a), sideX = -dz, sideZ = dx;
    const h = .35 + (j % 3) * .065, w = .032 + (j % 2) * .008, lean = .10 + (j % 3) * .025;
    const baseX = dx * .025, baseZ = dz * .025, k = j * 5;
    bladePositions.push(
      baseX - sideX * w, 0, baseZ - sideZ * w,
      baseX + sideX * w, 0, baseZ + sideZ * w,
      baseX + dx * lean * .48 + sideX * w * .48, h * .58, baseZ + dz * lean * .48 + sideZ * w * .48,
      baseX + dx * lean * .48 - sideX * w * .48, h * .58, baseZ + dz * lean * .48 - sideZ * w * .48,
      baseX + dx * lean * 1.65, h, baseZ + dz * lean * 1.65
    );
    for (const c of [bladeBase, bladeBase, bladeMid, bladeMid, bladeTip]) bladeColors.push(c.r, c.g, c.b);
    bladeIndices.push(k, k + 1, k + 2, k, k + 2, k + 3, k + 3, k + 2, k + 4);
  }
  blade.setAttribute('position', new THREE.Float32BufferAttribute(bladePositions, 3));
  blade.setAttribute('color', new THREE.Float32BufferAttribute(bladeColors, 3));
  blade.setIndex(bladeIndices); blade.computeVertexNormals();
  const meadow = [];
  for (let i = 0; i < 3100; i++) {
    const x = random(-RX, RX), z = random(-RZ, RZ);
    if (!inside(x, z, .015) || Math.hypot(x, z + 1) < 3.6 || nearPath(x, z, .12) || cabins.some(c => Math.hypot(x - c.x, z - c.z) < c.radius)) continue;
    const cluster = .5 + .5 * Math.sin(x * 1.1 + z * .62) * Math.cos(x * .48 - z * 1.1);
    if (random() > .35 + cluster * .6) continue;
    meadow.push({ x, z, height: random(.27, .64), angle: random(0, TAU) });
  }
  const grassMesh = new THREE.InstancedMesh(blade, mat.grass, meadow.length);
  const instDummy = new THREE.Object3D();
  for (let i = 0; i < meadow.length; i++) {
    const p = meadow[i];
    instDummy.position.set(p.x, surfaceHeight(p.x, p.z) + .015, p.z); instDummy.rotation.set(0, p.angle, random(-.15, .15)); instDummy.scale.set(random(.65, 1.2), p.height, random(.7, 1.1)); instDummy.updateMatrix(); grassMesh.setMatrixAt(i, instDummy.matrix);
    const bladeColor = color(i % 4 ? '#83ad53' : '#5c9c69').lerp(color('#b5c66e'), random() * .68);
    grassMesh.setColorAt(i, bladeColor);
  }
  grassMesh.castShadow = false; grassMesh.receiveShadow = true; group.add(grassMesh);
  const grassRest = new Float32Array(grassMesh.instanceMatrix.array);

  const flowers = [];
  for (let i = 0; i < 680; i++) {
    const x = random(-RX + .5, RX - .5), z = random(-RZ + .5, RZ - .5);
    if (!inside(x, z, .06) || Math.hypot(x, z + 1) < 3.8 || nearPath(x, z, .13) || cabins.some(c => Math.hypot(x - c.x, z - c.z) < c.radius)) continue;
    if (Math.sin(x * .75) + Math.cos(z * 1.2) < -.15 && random() < .75) continue;
    flowers.push({ x, z, h: random(.17, .39), type: Math.floor(random() * 4) });
  }
  // Intentionally clustered pockets of clover and blossom give the meadow a
  // lush low layer, leaving the flagstones and cabin thresholds unobscured.
  for (const [cx, cz, radius, type] of [[-3.4, 8, .7, 0], [2.4, 8.2, .72, 1], [-8.9, .2, .8, 2], [8.6, -1.9, .7, 0], [-3.8, -6.3, .85, 1], [5.3, -6.1, .9, 2]]) {
    for (let i = 0; i < 32; i++) {
      const a = random(0, TAU), r = Math.sqrt(random()) * radius, x = cx + Math.cos(a) * r, z = cz + Math.sin(a) * r;
      if (!inside(x, z, .05) || nearPath(x, z, .08) || cabins.some(c => Math.hypot(x - c.x, z - c.z) < c.radius)) continue;
      const y = surfaceHeight(x, z);
      for (let j = 0; j < 3; j++) {
        const la = j * TAU / 3;
        add(sphereLow, mat.leaf, x + Math.cos(la) * .06, y + .045, z + Math.sin(la) * .06, .125, .028, .09, 0, la, 0);
      }
      if (i % 2) flowers.push({ x, z, h: random(.1, .23), type });
    }
  }
  const flowerMats = [mat.flowerCream, mat.flowerPink, mat.flowerBlue, mat.flowerGold];
  for (const f of flowers) {
    const y = surfaceHeight(f.x, f.z);
    beam([f.x, y, f.z], [f.x + .018, y + f.h, f.z], .012, mat.flowerStem, null, true);
    // Tiny five-petalled blossoms are fully modeled, readable in close view.
    for (let p = 0; p < 5; p++) {
      const a = p / 5 * TAU;
      add(sphereLow, flowerMats[f.type], f.x + Math.cos(a) * .043, y + f.h, f.z + Math.sin(a) * .043, .046, .021, .04, 0, a);
    }
    add(sphereLow, mat.flowerCenter, f.x, y + f.h + .012, f.z, .027, .018, .027);
  }

  // Rounded low shrubs, loose stones, flat clover and a few sheltered saplings.
  for (let i = 0; i < 76; i++) {
    const x = random(-12, 12), z = random(-10, 10);
    if (!inside(x, z, .07) || Math.hypot(x, z + 1) < 4 || nearPath(x, z, .45) || cabins.some(c => Math.hypot(x - c.x, z - c.z) < c.radius + .2)) continue;
    const y = surfaceHeight(x, z), scale = random(.18, .48);
    if (i % 3 === 0) {
      add(pebbleGeometry, mat.stone, x, y + scale * .32, z, scale * 1.35, scale * .75, scale, random(0, 2), random(0, TAU), random(0, 2));
      if (i % 2 === 0) add(sphereLow, mat.leaf, x, y + scale * .85, z, scale * .8, scale * .12, scale * .75);
    } else {
      for (let j = 0; j < 3; j++) add(sphereLow, mat.leaf, x + random(-.2, .2), y + scale * .47 + random(0, .09), z + random(-.16, .16), scale * random(.8, 1.4), scale * random(.55, .9), scale * random(.8, 1.1), 0, random(0, TAU));
    }
  }
  // Large rim boulders anchor the small scale of the meadow to the deep island.
  for (const [x, z, s] of [[10.2, -.8, 1.1], [-10.3, -.7, .9], [7.7, -6.3, .8], [-5.5, -8.4, .75], [4.8, 8.3, .62], [-7, 7.5, .5]]) {
    add(pebbleGeometry, mat.stone, x, surfaceHeight(x, z) + s * .35, z, s, s * .75, s * .8, .3, random(0, TAU), -.1);
    add(sphereLow, mat.leaf, x - s * .13, surfaceHeight(x, z) + s * .79, z, s * .7, s * .11, s * .6);
  }

  // Thin roots and curtains of leaves descend over the soil lip and rock strata.
  for (let i = 0; i < 28; i++) {
    const a = i / 28 * TAU + random(-.025, .025), edge = boundary(a);
    if (waterSources.some(w => Math.hypot(w.x - edge.x, w.z - edge.z) < w.width * 1.2)) continue;
    const length = random(1.1, 4.7), rootPoints = [];
    for (let j = 0; j < 6; j++) {
      const t = j / 5;
      rootPoints.push(new THREE.Vector3(edge.x * (1 + .037 * Math.sin(Math.PI*t)) + Math.sin(t * 4 + a) * .09, surfaceHeight(edge.x, edge.z) - t * length, edge.z * (1 + .037 * Math.sin(Math.PI*t)) + Math.cos(t * 4 + a) * .09));
    }
    const rootCurve = new THREE.CatmullRomCurve3(rootPoints);
    add(new THREE.TubeGeometry(rootCurve, 13, random(.018, .044), 4, false), i % 3 ? mat.root : mat.leaf);
    for (let j = 0; j < 8; j++) {
      const t = j / 9, p = rootCurve.getPoint(t);
      for (const sign of [-1, 1]) add(sphereLow, mat.leaf, p.x + Math.cos(a + Math.PI / 2) * .1 * sign, p.y, p.z + Math.sin(a + Math.PI / 2) * .1 * sign, .09, .18 * (1 - t * .5), .045, .25, -a, sign * .65);
    }
  }
  // Satellite fragments drift around the tip, kept subordinate to the main mass.
  const fragments = [];
  for (const [x, y, z, s] of [[-13, -8.8, 5.4, .7], [10.4, -11.6, -4.7, .9], [-5.3, -16.7, 3.2, .62], [5.9, -17, 3.8, .45], [12.1, -6.3, -6, .42], [-9.7, -13.5, -3.6, .36]]) {
    const fragment = new THREE.Mesh(pebbleGeometry, mat.stone);
    fragment.position.set(x, y, z); fragment.scale.set(s, s * 1.45, s * .9); fragment.rotation.set(.4, random(0, TAU), -.1); fragment.castShadow = true; fragment.receiveShadow = true; group.add(fragment); fragments.push({ mesh: fragment, y, phase: random(0, TAU) });
  }

  finish();
  const smokeMaterial = new THREE.MeshStandardMaterial({ color: '#d4d3c6', roughness: 1, transparent: true, opacity: .13, depthWrite: false });
  const smokeCount = chimneyPositions.length * 7;
  const smoke = new THREE.InstancedMesh(sphereLow, smokeMaterial, smokeCount);
  smoke.frustumCulled = false; smoke.renderOrder = 2; group.add(smoke);
  let lastGrassUpdate = -1;
  function update(time, night = 0) {
    garden.userData.dusk.value = night;
    mat.window.emissiveIntensity = .02 + night * 2.24;
    mat.window.color.setRGB(.54 + night * .3, .67 + night * .05, .62 - night * .28);
    for (let i = 0; i < cabinLights.length; i++) cabinLights[i].intensity = night * (5 + Math.sin(time * 1.4 + i) * .17);
    mat.flowerCream.emissiveIntensity = .03 + night * .05;
    mat.grass.emissiveIntensity = .075 - night * .06;
    smokeMaterial.opacity = .11 - night * .055;
    for (let i = 0; i < smokeCount; i++) {
      const source = chimneyPositions[Math.floor(i / 7)], phase = ((time * .12 + (i % 7) / 7) % 1), size = (.11 + phase * .4) * Math.pow(Math.sin(phase * Math.PI), .4);
      instDummy.position.set(source.x + phase * 1.02 + Math.sin(time * .3 + i * 3) * .06, source.y + phase * 2.6, source.z + phase * .22);
      instDummy.rotation.set(phase, time * .04 + i, phase * .5); instDummy.scale.set(size, size * .67, size); instDummy.updateMatrix(); smoke.setMatrixAt(i, instDummy.matrix);
    }
    smoke.instanceMatrix.needsUpdate = true;
    for (const f of fragments) f.mesh.position.y = f.y + Math.sin(time * .33 + f.phase) * .12;
    // A throttled breeze animates instances without rebuilding meadow geometry.
    if (time - lastGrassUpdate > 1 / 24) {
      lastGrassUpdate = time;
      const arr = grassMesh.instanceMatrix.array;
      for (let i = 0; i < meadow.length; i++) {
        const p = meadow[i], offset = i * 16;
        const bend = Math.sin(time * 1.25 + p.x * .34 + p.z * .25) * .09 + Math.sin(time * 2.1 + p.z) * .025;
        arr[offset + 4] = grassRest[offset + 4] + bend * p.height;
        arr[offset + 6] = grassRest[offset + 6] + bend * .4 * p.height;
      }
      grassMesh.instanceMatrix.needsUpdate = true;
    }
  }
  update(0, 0);
  return { group, update, waterSources, surfaceHeight };
}
