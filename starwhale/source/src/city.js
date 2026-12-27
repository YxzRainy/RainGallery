/** A lantern-lit, entirely procedural floating city. All distances are world units. */
export function createCity(THREE, { seed = 73021 } = {}) {
  const group = new THREE.Group();
  group.name = 'Aurelia — the city beneath the stars';
  group.position.y = -12;

  let state = seed >>> 0;
  const random = () => {
    state += 0x6d2b79f5;
    let n = state;
    n = Math.imul(n ^ (n >>> 15), n | 1);
    n ^= n + Math.imul(n ^ (n >>> 7), n | 61);
    return ((n ^ (n >>> 14)) >>> 0) / 4294967296;
  };
  const range = (a, b) => a + random() * (b - a);
  const stone = new THREE.MeshStandardMaterial({ color: 0x56606c, roughness: 0.91, metalness: 0.08 });
  const paleStone = new THREE.MeshStandardMaterial({ color: 0x7c7d7b, roughness: 0.82, metalness: 0.1 });
  const darkStone = new THREE.MeshStandardMaterial({ color: 0x29394c, roughness: 0.9 });
  const roofMat = new THREE.MeshStandardMaterial({ color: 0x102d3c, roughness: 0.47, metalness: 0.4 });
  const gold = new THREE.MeshStandardMaterial({ color: 0xc39b62, roughness: 0.42, metalness: 0.73, emissive: 0x392710, emissiveIntensity: 0.15 });
  const windows = new THREE.MeshBasicMaterial({ color: new THREE.Color(2.2, 0.72, 0.16), toneMapped: false, side: THREE.DoubleSide });
  const blueWindows = new THREE.MeshBasicMaterial({ color: new THREE.Color(0.15, 0.65, 0.88).multiplyScalar(1.8), toneMapped: false, side: THREE.DoubleSide });
  const streetGlow = new THREE.MeshBasicMaterial({ color: new THREE.Color(1.35, 0.45, 0.09), toneMapped: false });
  const groundMat = new THREE.MeshStandardMaterial({ color: 0x202e44, roughness: 0.96 });
  const canalMat = new THREE.MeshStandardMaterial({ color: 0x07354d, emissive: 0x05637e, emissiveIntensity: 0.35, roughness: 0.24, metalness: 0.7 });

  function gableGeometry() {
    const g = new THREE.BufferGeometry();
    const p = [
      -.5, 0, .5, .5, 0, .5, 0, 1, .5,
      .5, 0, -.5, -.5, 0, -.5, 0, 1, -.5,
      -.5, 0, -.5, -.5, 0, .5, 0, 1, .5,
      -.5, 0, -.5, 0, 1, .5, 0, 1, -.5,
      .5, 0, .5, .5, 0, -.5, 0, 1, -.5,
      .5, 0, .5, 0, 1, -.5, 0, 1, .5,
    ];
    g.setAttribute('position', new THREE.Float32BufferAttribute(p, 3));
    g.computeVertexNormals();
    return g;
  }
  function archWindowGeometry() {
    const s = new THREE.Shape();
    s.moveTo(-0.5, -0.5);
    s.lineTo(0.5, -0.5);
    s.lineTo(0.5, 0.05);
    s.absarc(0, 0.05, 0.5, 0, Math.PI, false);
    s.closePath();
    return new THREE.ShapeGeometry(s, 6);
  }
  function bridgeArchGeometry() {
    const s = new THREE.Shape();
    for (let i = 0; i <= 16; i++) {
      const a = Math.PI * i / 16;
      const x = Math.cos(a), y = Math.sin(a);
      if (i === 0) s.moveTo(x, y); else s.lineTo(x, y);
    }
    for (let i = 16; i >= 0; i--) {
      const a = Math.PI * i / 16;
      s.lineTo(Math.cos(a) * 0.76, Math.sin(a) * 0.76);
    }
    s.closePath();
    const g = new THREE.ExtrudeGeometry(s, { depth: 0.35, bevelEnabled: false, curveSegments: 8 });
    g.translate(0, 0, -0.175);
    return g;
  }

  const geometries = {
    box: new THREE.BoxGeometry(1, 1, 1),
    roof: gableGeometry(),
    cylinder: new THREE.CylinderGeometry(0.5, 0.5, 1, 12),
    cone: new THREE.ConeGeometry(0.5, 1, 12),
    dome: new THREE.SphereGeometry(0.5, 20, 10, 0, Math.PI * 2, 0, Math.PI / 2),
    window: archWindowGeometry(),
    orb: new THREE.SphereGeometry(0.5, 6, 4),
    arch: bridgeArchGeometry(),
    rock: new THREE.IcosahedronGeometry(1, 0),
    armillary: new THREE.TorusGeometry(1, .018, 6, 64).rotateX(Math.PI * .28),
  };
  const buckets = new Map();
  const transform = new THREE.Object3D();
  function instance(kind, mat, x, y, z, sx, sy, sz, rotation = 0, color) {
    const key = `${kind}-${mat.uuid}`;
    if (!buckets.has(key)) buckets.set(key, { kind, mat, data: [] });
    buckets.get(key).data.push({ x, y, z, sx, sy, sz, rotation, color });
  }
  const box = (mat, x, y, z, sx, sy, sz, rotation = 0, color) => instance('box', mat, x, y, z, sx, sy, sz, rotation, color);
  const roof = (x, y, z, sx, sy, sz, rotation = 0) => instance('roof', roofMat, x, y, z, sx, sy, sz, rotation);
  function window(x, y, z, w, h, rotation = 0, cool = false, strength = 1) {
    // Instance colours vary gently; there are no texture maps or light objects per window.
    const c = new THREE.Color().setRGB(strength, strength * range(.87, 1), strength * range(.79, 1));
    instance('window', cool ? blueWindows : windows, x, y, z, w, h, 1, rotation, c);
  }
  function facade(x, base, z, w, d, floors, spacing = .63, noble = false) {
    const colsX = Math.max(1, Math.floor((w - .27) / spacing));
    const colsZ = Math.max(1, Math.floor((d - .27) / spacing));
    for (let floor = 0; floor < floors; floor++) {
      const y = base + .52 + floor * .74;
      for (let col = 0; col < colsX; col++) {
        const px = x + (col - (colsX - 1) / 2) * spacing;
        for (const side of [-1, 1]) {
          if (!noble && random() < .14) continue;
          window(px, y, z + side * (d / 2 + .014), noble ? .23 : .18, noble ? .45 : .34, side > 0 ? 0 : Math.PI, false, range(.48, 1));
        }
      }
      for (let col = 0; col < colsZ; col++) {
        const pz = z + (col - (colsZ - 1) / 2) * spacing;
        for (const side of [-1, 1]) {
          if (!noble && random() < .2) continue;
          window(x + side * (w / 2 + .014), y, pz, noble ? .23 : .18, noble ? .45 : .34, side * Math.PI / 2, false, range(.48, 1));
        }
      }
    }
  }

  // A faceted island whose silhouette pinches into hanging stone underneath the city.
  const islandPositions = [], islandColors = [];
  const ringCount = 96;
  const coastline = Array.from({ length: ringCount }, (_, i) => 1 + Math.sin(i * .53) * .021 + Math.sin(i * 1.71) * .018 + range(-.018, .018));
  const layers = [
    { y: -.08, radius: 1 }, { y: -1.55, radius: 1.035 },
    { y: -3.5, radius: .94 }, { y: -5.8, radius: .82 },
    { y: -8.0, radius: .59 }, { y: -10.6, radius: .27 },
  ];
  const vertex = (index, layerIndex) => {
    const i = (index + ringCount) % ringCount;
    const a = i / ringCount * Math.PI * 2;
    const l = layers[layerIndex];
    const j = layerIndex > 0 ? Math.sin(i * 1.65 + layerIndex * 3.13) * .53 : 0;
    return [Math.cos(a) * 30.3 * l.radius * coastline[i], l.y + j, Math.sin(a) * 18 * l.radius * coastline[i]];
  };
  const triangle = (a, b, c, brightness) => {
    islandPositions.push(...a, ...b, ...c);
    const shade = new THREE.Color(0x26364f).multiplyScalar(brightness);
    for (let i = 0; i < 3; i++) islandColors.push(shade.r, shade.g, shade.b);
  };
  for (let layer = 0; layer < layers.length - 1; layer++) {
    for (let i = 0; i < ringCount; i++) {
      const a = vertex(i, layer), b = vertex(i + 1, layer), c = vertex(i + 1, layer + 1), d = vertex(i, layer + 1);
      const brightness = range(.45, 1.25) * (1 - layer * .105);
      triangle(a, b, c, brightness);
      triangle(a, c, d, brightness * .83);
    }
  }
  for (let i = 0; i < ringCount; i++) {
    triangle([0, -.08, 0], vertex(i + 1, 0), vertex(i, 0), .76);
    triangle([0, -11.4, 0], vertex(i, layers.length - 1), vertex(i + 1, layers.length - 1), .3);
  }
  const islandGeometry = new THREE.BufferGeometry();
  islandGeometry.setAttribute('position', new THREE.Float32BufferAttribute(islandPositions, 3));
  islandGeometry.setAttribute('color', new THREE.Float32BufferAttribute(islandColors, 3));
  islandGeometry.computeVertexNormals();
  const rockMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 1, flatShading: true, side: THREE.DoubleSide });
  const island = new THREE.Mesh(islandGeometry, rockMaterial);
  island.name = 'Suspended basalt foundation';
  group.add(island);

  const terraceGeometry = new THREE.CylinderGeometry(1, 1.025, .22, 96);
  const terrace = new THREE.Mesh(terraceGeometry, groundMat);
  terrace.scale.set(29.0, 1, 16.95);
  terrace.position.y = .01;
  group.add(terrace);

  function ellipseRibbon(rx, rz, width, y, mat, segments = 128) {
    const positions = [];
    for (let i = 0; i < segments; i++) {
      const a = i / segments * Math.PI * 2, b = (i + 1) / segments * Math.PI * 2;
      const p = angle => [Math.cos(angle) * (rx - width / 2), y, Math.sin(angle) * (rz - width / 2)];
      const q = angle => [Math.cos(angle) * (rx + width / 2), y, Math.sin(angle) * (rz + width / 2)];
      positions.push(...p(a), ...p(b), ...q(b), ...p(a), ...q(b), ...q(a));
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, mat);
    group.add(mesh);
    return mesh;
  }
  ellipseRibbon(25.75, 14.35, 1.15, .15, darkStone);
  ellipseRibbon(25.75, 14.35, .055, .168, streetGlow);
  ellipseRibbon(28.65, 16.45, .12, .19, gold);

  // Rectilinear districts and a generous processional avenue keep the skyline legible.
  box(darkStone, 0, .145, .2, 2.4, .1, 29.0);
  box(darkStone, 0, .15, 4.6, 48, .1, 1.5);
  for (const x of [-1.18, 1.18]) box(streetGlow, x, .204, 1.1, .044, .012, 25.5);
  for (const z of [3.91, 5.29]) box(streetGlow, 0, .21, z, 47, .013, .045);
  for (const x of [-18.5, -10.6, 10.6, 18.5]) box(darkStone, x, .148, -.9, .65, .08, 23.8);

  function lantern(x, z, base = .2, height = .83) {
    instance('cylinder', gold, x, base + height / 2, z, .06, height, .06);
    instance('orb', windows, x, base + height, z, .18, .23, .18);
    instance('cone', roofMat, x, base + height + .16, z, .25, .15, .25);
  }
  for (let z = -12.5; z < 13.5; z += 2.4) {
    lantern(-1.55, z); lantern(1.55, z);
  }
  for (let x = -23; x <= 23; x += 3.1) { lantern(x, 3.6); lantern(x, 5.6); }

  function townhouse(x, z, w, d, floors, variant) {
    const base = .18;
    const h = floors * .74 + .25;
    const hue = new THREE.Color().setHSL(range(.57, .66), range(.06, .15), range(.56, .86));
    box(darkStone, x, base + .13, z, w + .19, .26, d + .19);
    box(stone, x, base + h / 2, z, w, h, d, 0, hue);
    box(paleStone, x, base + h - .07, z, w + .17, .16, d + .17);
    if (variant < .76) {
      const roofHeight = .72 + w * .14;
      roof(x, base + h, z, w + .30, roofHeight, d + .28);
      // Narrow weathered-metal ridges catch light without adding another material.
      box(gold, x, base + h + roofHeight + .013, z, .043, .045, d + .33);
      if (variant < .22) {
        for (const side of [-1, 1]) instance('cone', gold, x, base + h + roofHeight + .14, z + side * (d * .5 + .10), .09, .24, .09);
      }
      if (variant < .25) {
        box(darkStone, x + w * .24, base + h + .58, z - d * .25, .21, .75, .25);
        box(gold, x + w * .24, base + h + .98, z - d * .25, .29, .09, .32);
      }
    } else {
      instance('cone', roofMat, x, base + h + .61, z, w + .35, 1.22, d + .35, Math.PI / 4);
      instance('orb', gold, x, base + h + 1.28, z, .12, .18, .12);
    }
    facade(x, base, z, w, d, floors);
    // Pilasters, cornices, and tiny front steps make these buildings read as houses.
    for (const side of [-1, 1]) box(paleStone, x + side * (w / 2 - .07), base + h / 2, z + d / 2 + .026, .1, h, .07);
    if (floors > 3) box(paleStone, x, base + h * .46, z, w + .07, .065, d + .07);
    window(x, base + .38, z + d / 2 + .031, .28, .57, 0, false, .55);
    box(paleStone, x, base + .05, z + d / 2 + .18, .62, .10, .30);
  }
  for (let row = -3; row <= 3; row++) {
    for (let col = -7; col <= 7; col++) {
      if (col === 0) continue;
      const x = col * 3.26 + range(-.27, .27);
      const z = row * 3.32 - .85 + range(-.28, .28);
      if ((x * x) / (24.9 * 24.9) + (z * z) / (12.65 * 12.65) > 1) continue;
      if (Math.abs(x) < 7.2 && z > -8.3 && z < 3.7) continue;
      if (z > 3.1 && z < 6.0) continue;
      const w = range(1.92, 2.7), d = range(1.8, 2.55);
      const floors = Math.max(2, Math.floor(range(1.8, 5.8) + (Math.abs(x) < 15 ? .45 : 0)));
      townhouse(x, z, w, d, floors, random());
      if (random() < .29) lantern(x + w / 2 + .32, z + d / 2);
    }
  }

  function tower(x, z, radius, height, capHeight = 2.1, fancy = false, base = .2) {
    instance('cylinder', darkStone, x, base + .18, z, radius * 2.36, .36, radius * 2.36);
    instance('cylinder', fancy ? paleStone : stone, x, base + height / 2, z, radius * 2, height, radius * 2);
    for (const y of [base + .5, base + height - .30]) instance('cylinder', gold, x, y, z, radius * 2.16, .10, radius * 2.16);
    instance('cylinder', paleStone, x, base + height, z, radius * 2.24, .27, radius * 2.24);
    instance('cone', roofMat, x, base + height + capHeight / 2 + .13, z, radius * 2.6, capHeight, radius * 2.6);
    instance('cylinder', gold, x, base + height + capHeight + .45, z, .055, .63, .055);
    instance('orb', windows, x, base + height + capHeight + .77, z, .14, .14, .14);
    const levels = Math.max(2, Math.floor((height - .9) / .95));
    for (let level = 0; level < levels; level++) {
      for (let side = 0; side < 8; side++) {
        const a = side * Math.PI / 4;
        window(x + Math.sin(a) * (radius + .012), base + .67 + level * .91, z + Math.cos(a) * (radius + .012), fancy ? .22 : .16, .45, a, fancy && level === levels - 1, range(.6, 1));
      }
    }
  }

  // Palace: a layered platform, nave, arcaded facade, dome, and four slender turrets.
  box(darkStone, 0, .42, -2.9, 13.6, .7, 10.0);
  box(paleStone, 0, .83, -2.9, 12.7, .2, 9.1);
  box(stone, 0, 2.65, -3.2, 10.8, 3.5, 6.4);
  box(paleStone, 0, 4.4, -3.2, 11.15, .22, 6.75);
  roof(0, 4.52, -3.2, 6.9, 1.8, 11.4, Math.PI / 2);
  box(gold, 0, 6.35, -3.2, 11.47, .06, .06);
  facade(0, .96, -3.2, 10.8, 6.4, 4, .74, true);
  // Forward portico and six free-standing columns.
  box(paleStone, 0, 1.05, 1.4, 5.6, .22, 2.3);
  box(paleStone, 0, 3.7, 1.4, 5.7, .3, 2.4);
  roof(0, 3.87, 1.4, 2.65, 1.23, 5.9, Math.PI / 2);
  box(gold, 0, 5.12, 1.4, 5.96, .045, .045);
  for (const x of [-2.35, -1.42, -.47, .47, 1.42, 2.35]) {
    instance('cylinder', paleStone, x, 2.32, 2.26, .20, 2.5, .20);
    box(gold, x, 3.52, 2.26, .34, .15, .34);
  }
  for (let step = 0; step < 5; step++) box(paleStone, 0, .2 + step * .13, 3.55 - step * .26, 5.7 - step * .08, .16, .37);
  for (const x of [-4.7, 4.7]) for (const z of [-6.0, -.35]) tower(x, z, .68, 6.05, 2.55, true, .9);
  // The observatory's illuminated drum and ribbed blue dome rise above the nave.
  tower(0, -3.5, 1.45, 7.5, 3.65, true, 1.2);
  instance('dome', roofMat, 0, 8.8, -3.5, 3.65, 3.25, 3.65);
  instance('cylinder', gold, 0, 8.84, -3.5, 3.85, .15, 3.85);
  instance('cone', gold, 0, 12.56, -3.5, .38, 1.9, .38);
  instance('orb', windows, 0, 13.58, -3.5, .20, .20, .20);
  // Two inclined bronze celestial rings mark the observatory, like a great astrolabe.
  instance('armillary', gold, 0, 9.85, -3.5, 2.28, 2.28, 2.28, -.32);
  instance('armillary', gold, 0, 9.85, -3.5, 2.16, 2.16, 2.16, Math.PI / 2 + .32);
  // Lit vertical ribs lend the central spire a deliberate, fine scale silhouette.
  for (let i = 0; i < 8; i++) {
    const a = i / 8 * Math.PI * 2;
    const x = Math.sin(a) * 1.49, z = -3.5 + Math.cos(a) * 1.49;
    instance('cylinder', gold, x, 7.0, z, .046, 3.6, .046);
  }

  // Two secondary landmarks establish a varied skyline beyond the palace.
  tower(-14.0, -6.9, 1.06, 6.8, 3.2, true);
  box(stone, 15.0, 2.06, -6.8, 4.6, 3.72, 3.6);
  facade(15, .2, -6.8, 4.6, 3.6, 4, .71, true);
  roof(15, 3.96, -6.8, 3.9, 1.6, 4.92, Math.PI / 2);
  tower(17, -7.1, .68, 6.1, 2.35, true);

  // A thin city wall with round corner towers and a continuous lantern walk.
  const wallSegments = 100;
  for (let i = 0; i < wallSegments; i++) {
    const a = i / wallSegments * Math.PI * 2;
    const b = (i + 1) / wallSegments * Math.PI * 2;
    const x1 = Math.cos(a) * 27.9, z1 = Math.sin(a) * 15.8;
    const x2 = Math.cos(b) * 27.9, z2 = Math.sin(b) * 15.8;
    const x = (x1 + x2) / 2, z = (z1 + z2) / 2;
    const length = Math.hypot(x2 - x1, z2 - z1) + .045;
    const rotation = Math.atan2(-(z2 - z1), x2 - x1);
    box(darkStone, x, .69, z, length, 1.04, .38, rotation);
    box(paleStone, x, 1.23, z, length, .12, .51, rotation);
    box(stone, x, 1.43, z, .30, .37, .49, rotation);
    if (i % 4 === 0) lantern(x, z, 1.4, .35);
    if (i % 12 === 0) tower(x, z, .55, 2.2, 1.35, false);
  }

  // A narrow canal and arched viaduct run across the southern district.
  box(canalMat, 0, .17, 9.0, 34.7, .05, 1.15);
  for (const z of [8.39, 9.61]) box(paleStone, 0, .29, z, 35.0, .21, .17);
  for (const x of [-11.1, 0, 11.1]) {
    box(paleStone, x, 1.05, 9, 2.25, .28, 2.8);
    for (const z of [7.65, 10.35]) {
      box(gold, x, 1.44, z, 2.3, .055, .07);
      for (let j = -2; j <= 2; j++) box(paleStone, x + j * .49, 1.25, z, .07, .6, .07);
    }
    for (const side of [-1, 1]) {
      instance('arch', paleStone, x, .27, 9 + side * 1.05, 1.05, .66, 1);
      box(darkStone, x - .98, .49, 9 + side * 1.05, .25, .65, .35);
      box(darkStone, x + .98, .49, 9 + side * 1.05, .25, .65, .35);
    }
    lantern(x - 1.0, 7.56, 1.2, .51); lantern(x + 1, 10.46, 1.2, .51);
  }

  // Circular public square, fountain, gardens, and tiny cypress silhouettes.
  const plaza = new THREE.Mesh(new THREE.CylinderGeometry(3.02, 3.02, .08, 48), paleStone);
  plaza.position.set(0, .22, 6.75);
  group.add(plaza);
  ellipseRibbon(2.64, 2.64, .075, .27, gold, 64).position.z = 6.75;
  instance('cylinder', darkStone, 0, .39, 6.75, 2.25, .31, 2.25);
  instance('cylinder', canalMat, 0, .56, 6.75, 1.96, .035, 1.96);
  instance('cylinder', gold, 0, 1.12, 6.75, .15, 1.15, .15);
  instance('orb', blueWindows, 0, 1.75, 6.75, .40, .40, .40);
  const foliage = new THREE.MeshStandardMaterial({ color: 0x102e36, roughness: .94 });
  for (let i = 0; i < 38; i++) {
    const a = range(0, Math.PI * 2), r = range(.82, .92);
    const x = Math.cos(a) * 25.0 * r, z = Math.sin(a) * 13.3 * r;
    if (Math.abs(x) < 3 || Math.abs(z - 4.6) < 1) continue;
    box(darkStone, x, .25, z, .61, .18, .61);
    instance('cylinder', gold, x, .56, z, .07, .58, .07);
    instance('cone', foliage, x, 1.15, z, .53, 1.65, .53);
  }

  for (let i = 0; i < 20; i++) {
    const a = range(0, Math.PI * 2), r = range(.36, .83);
    instance('rock', darkStone, Math.cos(a) * 24 * r, range(-10.8, -5.7), Math.sin(a) * 15 * r, range(.5, 1.7), range(1.4, 3.0), range(.6, 1.3), random() * Math.PI);
  }

  let instanceCount = 0;
  const instancedMeshes = [];
  for (const { kind, mat, data } of buckets.values()) {
    const mesh = new THREE.InstancedMesh(geometries[kind], mat, data.length);
    mesh.name = `${kind} · ${data.length} procedural details`;
    for (let i = 0; i < data.length; i++) {
      const p = data[i];
      transform.position.set(p.x, p.y, p.z);
      transform.rotation.set(0, p.rotation, 0);
      transform.scale.set(p.sx, p.sy, p.sz);
      transform.updateMatrix();
      mesh.setMatrixAt(i, transform.matrix);
      if (p.color) mesh.setColorAt(i, p.color);
    }
    mesh.instanceMatrix.needsUpdate = true;
    if (mesh.instanceColor) mesh.instanceColor.needsUpdate = true;
    mesh.computeBoundingSphere();
    mesh.frustumCulled = true;
    group.add(mesh);
    instancedMeshes.push(mesh);
    instanceCount += data.length;
  }

  // A few small beacons twinkle independently; architecture remains perfectly still.
  const beaconPositions = [];
  for (let i = 0; i < 36; i++) {
    const a = random() * Math.PI * 2, r = range(.45, .93);
    beaconPositions.push(Math.cos(a) * 27 * r, range(1.4, 4.5), Math.sin(a) * 14 * r);
  }
  const beaconGeometry = new THREE.BufferGeometry();
  beaconGeometry.setAttribute('position', new THREE.Float32BufferAttribute(beaconPositions, 3));
  const beaconMaterial = new THREE.PointsMaterial({ size: .095, color: 0xffb565, transparent: true, opacity: .7, depthWrite: false, blending: THREE.AdditiveBlending, toneMapped: false });
  const beacons = new THREE.Points(beaconGeometry, beaconMaterial);
  group.add(beacons);

  return {
    group,
    bounds: { width: 64.3, depth: 38.5, minY: -25.0, maxY: 1.8 },
    stats: { instances: instanceCount, batches: buckets.size, drawCalls: group.children.length },
    update(time) { beaconMaterial.opacity = .62 + Math.sin(time * .56) * .13; },
    dispose() {
      const ownedGeometries = new Set();
      group.traverse(object => { if (object.geometry) ownedGeometries.add(object.geometry); });
      for (const geometry of ownedGeometries) geometry.dispose();
      const materials = new Set([stone, paleStone, darkStone, roofMat, gold, windows, blueWindows, streetGlow, groundMat, canalMat, rockMaterial, foliage, beaconMaterial]);
      for (const material of materials) material.dispose();
    },
  };
}
