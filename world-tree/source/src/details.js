import { seeded, makeBatcher, palette } from './builders.js';
import * as THREE from 'three';
// Small, completely procedural signs of life. The static pieces are merged by
// material; only the windmill, cloth and suspended chimes move independently.
export function createDetails(surfaceHeight) {
  const group = new THREE.Group();
  const TAU = Math.PI * 2;
  const random = seeded(9217);
  const color = value => new THREE.Color(value);
  const mat = palette({
    wood: { color: '#986b40', roughness: .95 },
    paleWood: { color: '#c7a16c', roughness: .94 },
    darkWood: '#4e3c2c',
    stone: { color: '#b2a582', flatShading: true },
    slate: { color: '#748379', flatShading: true },
    roof: { color: '#527c77', roughness: .95, flatShading: true },
    brass: { color: '#a58d56', roughness: .55, metalness: .45 },
    iron: { color: '#47534d', roughness: .7, metalness: .25 },
    canvas: { color: '#d4c193', roughness: .95, side: THREE.DoubleSide },
    leaf: { color: '#5e9658', flatShading: true },
    blossom: '#ebacb1',
    glass: { color: '#e7cc90', emissive: '#ffc47d', emissiveIntensity: .03, roughness: .45 },
    crystal: { color: '#92bab0', emissive: '#5bd5d5', emissiveIntensity: .02, roughness: .23, metalness: .2, flatShading: true },
    cloth: { vertexColors: true, side: THREE.DoubleSide },
  });
  const sphere = new THREE.SphereGeometry(1, 7, 5);
  const ico = new THREE.IcosahedronGeometry(1, 0);
  const cone = new THREE.ConeGeometry(1, 1, 8);
  const dummy = new THREE.Object3D();
  const staticBatch = makeBatcher(group);
  const { add, box, beam, cylinder } = staticBatch;
  const matrixAt = (x, y, z, angle = 0) => new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), angle), new THREE.Vector3(1, 1, 1));

  // A modest garden mill, with block courses, inset doorway and overlapping roof
  // rings. The sails rotate as a real assembly around their wooden axle.
  const millX = 7.4, millZ = -2.85, millY = surfaceHeight(millX, millZ);
  const millMatrix = matrixAt(millX, millY, millZ, .52);
  add(new THREE.CylinderGeometry(.66, .9, 2.45, 12), mat.stone, 0, 1.225, 0, 1, 1, 1, 0, 0, 0, millMatrix);
  for (let row = 0; row < 7; row++) {
    const y = .15 + row * .34, r = .91 - row * .034;
    for (let j = 0; j < 12; j++) {
      const a = j / 12 * TAU + (row % 2) * Math.PI / 12;
      // Shallow alternating blocks preserve a continuous core behind the joints.
      if (Math.abs(Math.sin(a)) < .2 && Math.cos(a) > 0 && row < 4) continue;
      box(Math.sin(a) * r, y, Math.cos(a) * r, .43, .29, .12, (j + row) % 4 ? mat.stone : mat.slate, a, 0, millMatrix);
    }
  }
  box(0, .71, .875, .51, 1.25, .08, mat.darkWood, 0, 0, millMatrix);
  for (let j = 0; j < 5; j++) box(-.2 + j * .1, .67, .93, .083, 1.08, .045, j % 2 ? mat.wood : mat.paleWood, 0, 0, millMatrix);
  for (const x of [-.27, .27]) box(x, .73, .95, .07, 1.29, .08, mat.darkWood, 0, 0, millMatrix);
  box(0, 1.37, .95, .62, .09, .08, mat.darkWood, 0, 0, millMatrix);
  box(0, .08, 1.02, .73, .13, .4, mat.stone, 0, 0, millMatrix);
  add(sphere, mat.brass, .15, .68, .98, .035, .035, .035, 0, 0, 0, millMatrix);
  // A side light, timber collar and little crenellated roof shingles.
  box(.76, 1.75, .04, .06, .43, .37, mat.darkWood, 0, 0, millMatrix);
  box(.8, 1.75, .04, .025, .31, .25, mat.glass, 0, 0, millMatrix);
  box(.82, 1.75, .04, .03, .035, .29, mat.paleWood, 0, 0, millMatrix);
  add(cylinder, mat.darkWood, 0, 2.42, 0, .77, .17, .77, 0, 0, 0, millMatrix);
  add(cone, mat.roof, 0, 2.93, 0, 1.04, .95, 1.04, 0, Math.PI / 12, 0, millMatrix);
  for (let j = 0; j < 5; j++) {
    const radius = 1.03 * (1 - j / 5), y = 2.48 + j * .18;
    add(new THREE.CylinderGeometry(radius * .89, radius, .07, 12, 1, true), mat.roof, 0, y, 0, 1, 1, 1, 0, 0, 0, millMatrix);
  }
  add(sphere, mat.brass, 0, 3.45, 0, .095, .095, .095, 0, 0, 0, millMatrix);
  // Axle protrudes from the front of the stone tower.
  add(cylinder, mat.darkWood, 0, 2.24, 1.0, .12, .72, .12, Math.PI / 2, 0, 0, millMatrix);
  const millPivot = new THREE.Group();
  millPivot.position.set(0, 2.24, 1.39).applyMatrix4(millMatrix);
  millPivot.rotation.y = .52;
  const sails = new THREE.Group(); millPivot.add(sails); group.add(millPivot);
  const sailBatch = makeBatcher(sails);
  sailBatch.add(cylinder, mat.darkWood, 0, 0, 0, .19, .16, .19, Math.PI / 2);
  sailBatch.add(cylinder, mat.brass, 0, 0, .105, .085, .06, .085, Math.PI / 2);
  for (let j = 0; j < 4; j++) {
    const angle = j * Math.PI / 2;
    const m = new THREE.Matrix4().makeRotationZ(angle);
    sailBatch.box(0, .88, 0, .075, 1.77, .085, mat.paleWood, 0, 0, m);
    const canvas = new THREE.BufferGeometry();
    canvas.setAttribute('position', new THREE.Float32BufferAttribute([.04, .48, .014, .4, .61, .014, .5, 1.57, .014, .04, 1.68, .014], 3));
    canvas.setIndex([0, 1, 2, 0, 2, 3]); canvas.computeVertexNormals();
    sailBatch.add(canvas, mat.canvas, 0, 0, 0, 1, 1, 1, 0, 0, 0, m);
    sailBatch.beam([.4, .61, .04], [.5, 1.57, .04], .045, mat.wood, m);
    for (let k = 0; k < 5; k++) {
      const t = k / 4, y = .53 + 1.08 * t, width = .37 + .1 * t;
      sailBatch.beam([0, y, .05], [width, y, .05], .035, mat.wood, m);
    }
    sailBatch.beam([.04, .53, .045], [.47, 1.59, .045], .024, mat.paleWood, m);
  }
  sailBatch.finish();

  // Warm, compact lanterns sit beside the existing paths, with opaque frames,
  // modeled glass and peaked caps. Their lights remain restrained at night.
  const lanternLights = [];
  const lanternSpots = [[.95, 9.1], [-2, 5.41], [-3.3, 5.2], [-4.85, 4.35], [.52, 5.12], [2.58, 4.95], [-4.9, 1.8], [-6.8, -.35]];
  for (let i = 0; i < lanternSpots.length; i++) {
    const [x, z] = lanternSpots[i], y = surfaceHeight(x, z), h = i % 3 === 0 ? 1.48 : 1.27;
    add(cylinder, mat.stone, x, y + .08, z, .17, .16, .17);
    box(x, y + h / 2, z, .075, h, .075, mat.darkWood);
    add(cylinder, mat.brass, x, y + .2, z, .08, .045, .08);
    box(x, y + h, z, .33, .06, .33, mat.iron);
    box(x, y + h + .2, z, .225, .32, .225, mat.glass);
    for (const dx of [-.13, .13]) for (const dz of [-.13, .13]) box(x + dx, y + h + .2, z + dz, .026, .36, .026, mat.brass);
    add(cone, mat.roof, x, y + h + .43, z, .26, .23, .26, 0, Math.PI / 8);
    add(sphere, mat.brass, x, y + h + .57, z, .04, .055, .04);
    if (i % 2 === 0) {
      const light = new THREE.PointLight('#ffc47e', 0, 3.4, 2);
      light.position.set(x, y + h + .19, z); group.add(light); lanternLights.push(light);
    }
  }

  // Two contemplative seats around the broad roots. The planters combine staves,
  // bands, modeled leaves and tiny pink blossoms instead of texture details.
  function planter(x, z, size = 1) {
    const y = surfaceHeight(x, z);
    add(new THREE.CylinderGeometry(.22, .17, .34, 10), mat.wood, x, y + .17 * size, z, size, size, size);
    for (const yy of [.055, .28]) add(cylinder, mat.brass, x, y + yy * size, z, .225 * size, .022 * size, .225 * size);
    for (let j = 0; j < 10; j++) {
      const a = j / 10 * TAU, rad = random(.06, .2) * size;
      const px = x + Math.cos(a) * rad, pz = z + Math.sin(a) * rad;
      add(sphere, mat.leaf, px, y + .36 * size + random(0, .14) * size, pz, .12 * size, .14 * size, .07 * size, 0, a, .5);
      if (j % 2 === 0) for (let k = 0; k < 5; k++) {
        const pa = k / 5 * TAU;
        add(sphere, mat.blossom, px + Math.cos(pa) * .034 * size, y + .52 * size, pz + Math.sin(pa) * .034 * size, .037 * size, .022 * size, .03 * size, 0, pa);
      }
    }
  }
  function bench(x, z, angle) {
    const y = surfaceHeight(x, z), m = matrixAt(x, y, z, angle);
    for (const px of [-.55, .55]) {
      for (const pz of [-.17, .17]) box(px, .23, pz, .075, .47, .075, mat.darkWood, 0, -.07 * Math.sign(pz), m);
      box(px, .31, 0, .085, .065, .54, mat.wood, 0, 0, m);
      beam([px, .3, -.2], [px, .97, -.3], .065, mat.darkWood, m);
      box(px, .66, -.03, .07, .055, .49, mat.paleWood, 0, 0, m);
    }
    for (const pz of [-.17, 0, .17]) box(0, .49, pz, 1.45, .065, .145, mat.paleWood, 0, 0, m);
    for (const yy of [.72, .9]) box(0, yy, -.28, 1.39, .135, .045, mat.wood, 0, 0, m);
    beam([-.58, .16, 0], [.58, .16, 0], .055, mat.darkWood, m);
    // Decorative brass nail heads, visible when the user moves closer.
    for (const px of [-.55, .55]) for (const yy of [.72, .9]) add(sphere, mat.brass, px, yy, -.25, .018, .018, .014, 0, 0, 0, m);
    const pot = new THREE.Vector3(1.02, 0, .02).applyMatrix4(m); planter(pot.x, pot.z, .9);
  }
  bench(-3.75, 2.15, -.36);
  bench(3.45, 2.3, .7);

  const banners = [];
  function makeBanner(x, z, yaw, phase) {
    const y = surfaceHeight(x, z), m = matrixAt(x, y, z, yaw);
    add(cylinder, mat.darkWood, 0, 1.28, 0, .043, 2.56, .043, 0, 0, 0, m);
    add(sphere, mat.brass, 0, 2.65, 0, .085, .1, .085, 0, 0, 0, m);
    box(.37, 2.48, 0, .84, .045, .045, mat.paleWood, 0, 0, m);
    // Narrow swallowtail hanging cloth, subdivided for a real, gentle wave.
    const positions = [], colors = [], indices = [];
    const cols = 12, rows = 19, gold = color('#d6bc75'), teal = color('#4d8d7c');
    for (let r = 0; r <= rows; r++) for (let c = 0; c <= cols; c++) {
      const u = c / cols, v = r / rows;
      const swallow = Math.max(0, (v - .77) / .23) * .17 * Math.pow(1 - Math.abs(u - .5) * 2, 1.2);
      positions.push(.075 + u * .59, -v * 1.04 + swallow, 0);
      const border = c <= 1 || c >= cols - 1 || r <= 1 || r >= rows - 1;
      const diamond = Math.abs(u - .5) * .7 + Math.abs(v - .42) < .14;
      const tint = border || diamond ? gold : teal;
      colors.push(tint.r, tint.g, tint.b);
      if (r < rows && c < cols) { const k = r * (cols + 1) + c; indices.push(k, k + cols + 1, k + 1, k + 1, k + cols + 1, k + cols + 2); }
    }
    const geometry = new THREE.BufferGeometry();
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geometry.setAttribute('color', new THREE.Float32BufferAttribute(colors, 3));
    geometry.setIndex(indices); geometry.computeVertexNormals();
    const mesh = new THREE.Mesh(geometry, mat.cloth);
    mesh.position.set(0, 2.45, 0).applyMatrix4(m); mesh.rotation.y = yaw;
    mesh.castShadow = false; mesh.receiveShadow = true; mesh.frustumCulled = false; group.add(mesh);
    banners.push({ mesh, phase, rest: new Float32Array(positions), cols, rows });
  }
  makeBanner(-3.26, 4.26, .16, .5);
  makeBanner(3.16, 4.22, -.4, 2.3);

  // Two slim edge chimes turn slightly out of phase with the breeze. The main
  // crossbars are static; their hanging bamboo/brass tubes form one mesh each.
  const chimes = [];
  function makeChime(x, z, yaw, phase) {
    const y = surfaceHeight(x, z), m = matrixAt(x, y, z, yaw);
    beam([0, 0, 0], [0, 2.3, 0], .07, mat.darkWood, m);
    beam([0, 2.25, 0], [.6, 2.25, 0], .065, mat.wood, m);
    beam([0, 1.94, 0], [.33, 2.24, 0], .04, mat.paleWood, m);
    const pivot = new THREE.Group(); pivot.position.set(.48, 2.18, 0).applyMatrix4(m); pivot.rotation.y = yaw; group.add(pivot);
    const b = makeBatcher(pivot);
    // All tubes and their very thin suspension strings share a muted metal.
    b.add(cylinder, mat.brass, 0, -.085, 0, .17, .045, .17);
    for (let j = 0; j < 5; j++) {
      const a = j / 5 * TAU, px = Math.cos(a) * .13, pz = Math.sin(a) * .13, h = .29 + j * .043;
      b.beam([px, -.1, pz], [px, -.27, pz], .008, mat.brass, null, true);
      b.add(cylinder, mat.brass, px, -.27 - h * .5, pz, .025, h, .025);
    }
    b.add(sphere, mat.brass, 0, -.47, 0, .045, .045, .045);
    b.beam([0, -.1, 0], [0, -.72, 0], .006, mat.brass, null, true);
    b.box(0, -.8, 0, .09, .17, .018, mat.brass, 0, .25);
    b.finish(false); chimes.push({ pivot, phase, yaw });
    // A short flowering vine coils around the post instead of filling the view.
    for (let j = 0; j < 13; j++) {
      const a = j * .95, py = .23 + j * .12;
      const p = new THREE.Vector3(Math.sin(a) * .055, py, Math.cos(a) * .055).applyMatrix4(m);
      add(sphere, mat.leaf, p.x, p.y, p.z, .09, .04, .06, 0, a, -.4);
      if (j % 4 === 0) add(sphere, mat.blossom, p.x + .025, p.y + .055, p.z, .048, .04, .048);
    }
  }
  makeChime(-10.05, 2.5, .1, 1.8);
  makeChime(9.6, .9, -.25, 4.1);

  // Small hexagonal crystals emerge from seams in the visible cliff faces.
  // They keep their rocky mineral color by day and become a soft cyan at night.
  const cp = [], ci = [];
  for (let row = 0; row < 2; row++) for (let j = 0; j < 6; j++) {
    const a = j / 6 * TAU, r = row ? 1 : .7;
    cp.push(Math.cos(a) * r, row ? .73 : 0, Math.sin(a) * r);
  }
  cp.push(0, 1, 0, 0, 0, 0);
  for (let j = 0; j < 6; j++) {
    const n = (j + 1) % 6;
    ci.push(j, j + 6, n, n, j + 6, n + 6, j + 6, 12, n + 6, 13, j, n);
  }
  const crystalGeometry = new THREE.BufferGeometry();
  crystalGeometry.setAttribute('position', new THREE.Float32BufferAttribute(cp, 3)); crystalGeometry.setIndex(ci); crystalGeometry.computeVertexNormals();
  const crystalLocations = [[5.2, -4.7, 8.05], [-5.7, -6.5, 6.75], [7.1, -9.4, 3.3], [1.15, -11.9, 5.45]];
  const crystalCount = crystalLocations.length * 6;
  const crystals = new THREE.InstancedMesh(crystalGeometry, mat.crystal, crystalCount);
  let crystalIndex = 0;
  for (const [x, y, z] of crystalLocations) {
    const normal = new THREE.Vector3(x / 12.8, .5, z / 10.8).normalize();
    add(ico, mat.slate, x - normal.x * .1, y - .07, z - normal.z * .1, .37, .18, .31, .2, random(0, TAU));
    for (let j = 0; j < 6; j++) {
      const p = new THREE.Vector3(x + random(-.22, .22), y + random(-.08, .12), z + random(-.19, .19));
      const direction = normal.clone().add(new THREE.Vector3(random(-.45, .45), random(.05, .45), random(-.3, .3))).normalize();
      dummy.position.copy(p); dummy.quaternion.setFromUnitVectors(new THREE.Vector3(0, 1, 0), direction);
      const s = random(.055, .1), height = j === 0 ? .48 : random(.18, .4);
      dummy.scale.set(s, height, s); dummy.updateMatrix(); crystals.setMatrixAt(crystalIndex, dummy.matrix);
      crystals.setColorAt(crystalIndex++, color('#a4c7bb').lerp(color('#b1c4c9'), random()));
    }
  }
  crystals.castShadow = true; crystals.receiveShadow = true; group.add(crystals);
  // A little timber overlook sits exactly where the winding path meets
  // the cliff. Ropes sag between posts, with two sheltered lanterns at the end.
  const deckY = surfaceHeight(.3,10.17)+.27;
  const dock = matrixAt(.29,deckY,9.99,.108);
  for(let i=0;i<16;i++){
    const w = i<6 ? 1.42 : 2.22;
    box(0,.012*Math.sin(3*i),i*.225,w+random(-.032,.032),.136,.211,i%4?mat.wood:mat.paleWood,0,0,dock);
    for(const x of [-.49,.49]) add(cylinder,mat.iron,x,.075,i*.225,.016,.012,.016,0,0,0,dock);
  }
  box(0,-.146,-.241,1.37,.142,.291,mat.wood,0,0,dock);
  function rope(a,b) {
    const curve = new THREE.QuadraticBezierCurve3(a,a.clone().lerp(b,.5).add(new THREE.Vector3(0,-.31,0)),b);
    add(new THREE.TubeGeometry(curve,9,.024,5,false),mat.paleWood,0,0,0,1,1,1,0,0,0,dock);
  }
  for(const side of [-1,1]) {
    box(side*.515,-.16,1.66,.165,.202,3.54,mat.darkWood,0,0,dock);
    beam([side*.51,-2.2,.29],[side*.51,-.17,3.18],.172,mat.darkWood,dock);
    let last;
    for(const [x,z] of [[.595,.046],[.595,1.16],[1,1.44],[1,2.4],[1,3.35]]) {
      const p = new THREE.Vector3(x*side,.77,z);
      add(cylinder,mat.darkWood,x*side,.28,z,.083,1.23,.083,0,0,0,dock);
      add(cylinder,mat.brass,x*side,.829,z,.093,.083,.093,0,0,0,dock);
      if(last)rope(last,p);
      last=p;
    }
    add(cylinder,mat.brass,side,.942,3.35,.187,.076,.187,0,0,0,dock);
    add(cylinder,mat.glass,side,1.131,3.35,.126,.296,.126,0,0,0,dock);
    add(cone,mat.roof,side,1.364,3.35,.215,.199,.215,0,0,0,dock);
  }
  rope(new THREE.Vector3(-1,.77,3.35),new THREE.Vector3(1,.77,3.35));
  planter(-.652,9.66,1.13);

  // Firefly-sized brass bulbs cross the path between the eaves and trunk.
  for(const [a,b] of [[[-4.5,2.26,4.2],[-.59,5.68,.19]],[[4.32,2.19,4.12],[.85,5.12,-.22]]]) {
    const start=new THREE.Vector3(...a), end=new THREE.Vector3(...b);
    const c=new THREE.QuadraticBezierCurve3(start,start.clone().lerp(end,.5).add(new THREE.Vector3(0,-1.63,0)),end);
    add(new THREE.TubeGeometry(c,20,.016,4,false),mat.darkWood);
    for(let j=1;j<9;j++) {
      const p=c.getPointAt(j/9);
      add(cylinder,mat.brass,p.x,p.y-.053,p.z,.031,.116,.031);
      add(sphere,mat.glass,p.x,p.y-.16,p.z,.077,.107,.077);
    }
  }
  staticBatch.finish();

  let lastClothTime = -1;
  function update(time, night = 0) {
    sails.rotation.z = -.2 + time * .17;
    mat.glass.emissiveIntensity = .03 + night * 2.1;
    mat.crystal.emissiveIntensity = .02 + night * 1.65;
    mat.crystal.color.setRGB(.56 - night * .15, .71 + night * .03, .66 + night * .13);
    for (let i = 0; i < lanternLights.length; i++) lanternLights[i].intensity = night * (.58 + Math.sin(time * 1.7 + i * 3.2) * .025);
    for (const chime of chimes) {
      chime.pivot.rotation.z = Math.sin(time * .71 + chime.phase) * .045 + Math.sin(time * 1.3 + chime.phase) * .012;
      chime.pivot.rotation.x = Math.cos(time * .83 + chime.phase) * .027;
      chime.pivot.rotation.y = chime.yaw + Math.sin(time * .36 + chime.phase) * .065;
    }
    if (time - lastClothTime > 1 / 30 || lastClothTime < 0) {
      lastClothTime = time;
      for (const banner of banners) {
        const attr = banner.mesh.geometry.getAttribute('position'), rest = banner.rest;
        for (let i = 0; i < attr.count; i++) {
          const r = Math.floor(i / (banner.cols + 1)), c = i % (banner.cols + 1), u = c / banner.cols, v = r / banner.rows;
          const freedom = v * (.25 + .75 * u);
          attr.array[i * 3] = rest[i * 3] + Math.sin(time * 1.05 + v * 3.8 + banner.phase) * .018 * freedom;
          attr.array[i * 3 + 2] = (Math.sin(u * 4.2 - time * 1.2 + v * 1.4 + banner.phase) * .09 + Math.sin(time * .6 + v * 5) * .025) * freedom;
        }
        attr.needsUpdate = true; banner.mesh.geometry.computeVertexNormals();
      }
    }
  }
  update(0, 0);
  return { group, update };
}
