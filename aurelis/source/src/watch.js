import * as THREE from 'three';
import {
  TAU,
  clamp,
  smoothstep,
  mulberry32,
  roundedRectShape,
  cushionShape,
  circlePath,
  extrudeShape,
  createGearGeometry,
  createRibbonBridge,
  createSpiralSpringGeometry,
  createToothedCrownGeometry,
  createCrystalGeometry,
  createSapphireBandGeometry,
  createScrewGeometry,
  createRubyGeometry,
  createIndexGeometry,
  createStrapGeometry,
  createStrapEdgeCurve,
  createStitches,
  strapPointAt,
} from './geometry.js';

const MODULE = 0.16;

const CASE = {
  width: 48,
  height: 53,
  corner: 14.2,
  innerWidth: 42.2,
  innerHeight: 47.2,
  innerCorner: 11.6,
  bandDepth: 7.2,
  crystalWidth: 43.2,
  crystalHeight: 48.2,
  crystalCorner: 12.3,
  crystalZ: 9.05,
};

const LAYOUT = {
  center: { x: 0, y: 0, teeth: 60, z: 1.92 },
  barrel: { x: -10.355, y: -2.775, teeth: 74, z: 1.92 },
  third: { x: 4.629, y: 5.925, teeth: 34, z: 1.92 },
  fourth: { x: 9.515, y: 5.064, teeth: 28, z: 1.92 },
  escape: { x: 8.08, y: -2.03, z: 2.92 },
  balance: { x: 5.15, y: -8.35, z: 4.62 },
};

const BASE_TIME_SECONDS = 10 * 3600 + 10 * 60 + 42;
const BALANCE_FREQUENCY = 1.65;

function mod(value, divisor) {
  return ((value % divisor) + divisor) % divisor;
}

function meshingPhase(parentPhase, parentTeeth, childTeeth, theta) {
  const parentPitch = TAU / parentTeeth;
  const childPitch = TAU / childTeeth;
  const x = mod((theta - parentPhase) / parentPitch, 1);
  return mod(theta + Math.PI - (x + 0.5) * childPitch, TAU);
}

function circularRingGeometry(outerRadius, innerRadius, depth, bevel = 0.06, segments = 160) {
  const shape = new THREE.Shape();
  shape.absarc(0, 0, outerRadius, 0, TAU, false);
  const hole = new THREE.Path();
  hole.absarc(0, 0, innerRadius, 0, TAU, true);
  shape.holes.push(hole);
  const geometry = extrudeShape(shape, depth, {
    bevel,
    bevelSegments: 2,
    curveSegments: segments,
    center: true,
  });
  return geometry;
}

function trainMaterialPair(base, tint, roughness) {
  const face = base.silverFace.clone();
  const edge = base.silverEdge.clone();
  face.color = new THREE.Color(tint);
  edge.color = new THREE.Color(tint).multiplyScalar(1.06);
  if (roughness !== undefined) face.roughness = roughness;
  face.emissive = new THREE.Color(0x000000);
  edge.emissive = new THREE.Color(0x000000);
  return [face, edge];
}

function applyExplosionData(store, object, offset) {
  object.updateMatrixWorld(true);
  store.push({
    object,
    base: object.position.clone(),
    offset: new THREE.Vector3(offset[0], offset[1], offset[2]),
  });
}

function tagClickable(targets, object, info) {
  object.userData.gearInfo = info;
  object.userData.isWatchInteractive = true;
  targets.push(object);
}

function createScrew(parent, x, y, z, materials, {
  scale = 0.62,
  rotation = 0,
  flip = false,
  material = materials.polished,
} = {}) {
  const geometry = createScrewGeometry(scale);
  const group = new THREE.Group();
  const head = new THREE.Mesh(geometry, material);
  head.castShadow = true;
  group.add(head);
  const slot = new THREE.Mesh(
    new THREE.BoxGeometry(0.95 * scale, 0.075 * scale, 0.035 * scale),
    materials.darkSteel,
  );
  slot.position.z = 0.285 * scale;
  group.add(slot);
  const slot2 = slot.clone();
  slot2.rotation.z = Math.PI / 2;
  slot2.scale.set(0.52, 0.85, 1);
  group.add(slot2);
  group.position.set(x, y, z);
  group.rotation.z = rotation;
  if (flip) group.rotation.y = Math.PI;
  parent.add(group);
  return group;
}

function createJewel(parent, x, y, z, materials, {
  scale = 1,
  flip = false,
  shock = false,
  goldScrews = false,
} = {}) {
  const group = new THREE.Group();
  const ruby = new THREE.Mesh(createRubyGeometry(scale), materials.ruby);
  ruby.castShadow = true;
  group.add(ruby);

  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.28 * scale, 18, 9, 0, TAU, 0, Math.PI / 2),
    materials.rubyAccent,
  );
  dome.rotation.x = Math.PI / 2;
  dome.scale.z = 0.55;
  dome.position.z = 0.1 * scale;
  group.add(dome);

  const chaton = new THREE.Mesh(
    new THREE.TorusGeometry(0.4 * scale, 0.036 * scale, 7, 32),
    materials.gold,
  );
  chaton.position.z = -0.01;
  group.add(chaton);

  if (shock) {
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(0.57 * scale, 0.075 * scale, 8, 40),
      materials.polished,
    );
    ring.position.z = -0.035;
    group.add(ring);
    const innerRing = new THREE.Mesh(
      new THREE.TorusGeometry(0.47 * scale, 0.03 * scale, 6, 32),
      materials.gold,
    );
    innerRing.position.z = 0.03;
    group.add(innerRing);
  }

  if (goldScrews) {
    for (let i = 0; i < 3; i += 1) {
      const angle = (i / 3) * TAU + 0.2;
      const pin = new THREE.Mesh(
        new THREE.CylinderGeometry(0.055 * scale, 0.055 * scale, 0.04 * scale, 6),
        materials.gold,
      );
      pin.rotation.x = Math.PI / 2;
      pin.position.set(Math.cos(angle) * 0.46 * scale, Math.sin(angle) * 0.46 * scale, 0.06 * scale);
      group.add(pin);
    }
  }

  // Pivot protrudes through the oil sink.
  const pivot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.032 * scale, 0.04 * scale, 0.2 * scale, 10),
    materials.polished,
  );
  pivot.rotation.x = Math.PI / 2;
  pivot.position.z = 0.09 * scale;
  group.add(pivot);

  group.position.set(x, y, z);
  if (flip) group.rotation.y = Math.PI;
  parent.add(group);
  return group;
}

function addBridgeFoot(parent, x, y, z, materials, radius = 0.36) {
  const foot = new THREE.Mesh(
    new THREE.CylinderGeometry(radius, radius * 1.35, 1.55, 18),
    materials.darkSteel,
  );
  foot.rotation.x = Math.PI / 2;
  foot.position.set(x, y, z);
  foot.castShadow = true;
  parent.add(foot);
}

function createHandMesh(length, width, thickness, materials, hole = true) {
  const shape = new THREE.Shape();
  const tail = -1.28;
  shape.moveTo(-width * 0.42, tail);
  shape.bezierCurveTo(-width * 0.86, tail + 0.3, -width * 0.75, 1.3, -width * 0.43, 2.1);
  shape.bezierCurveTo(-width * 0.68, length * 0.36, -width * 0.48, length * 0.7, 0, length);
  shape.bezierCurveTo(width * 0.48, length * 0.7, width * 0.68, length * 0.36, width * 0.43, 2.1);
  shape.bezierCurveTo(width * 0.75, 1.3, width * 0.86, tail + 0.3, width * 0.42, tail);
  shape.quadraticCurveTo(0, tail - 0.35, -width * 0.42, tail);
  shape.closePath();

  if (hole && length > 8) {
    const h = new THREE.Path();
    const innerStart = 2.8;
    const innerEnd = length * 0.84;
    h.moveTo(-width * 0.1, innerStart);
    h.bezierCurveTo(-width * 0.2, innerStart + (innerEnd - innerStart) * 0.4, -width * 0.1, innerEnd * 0.87, 0, innerEnd);
    h.bezierCurveTo(width * 0.1, innerEnd * 0.87, width * 0.2, innerStart + (innerEnd - innerStart) * 0.4, width * 0.1, innerStart);
    h.closePath();
    shape.holes.push(h);
  }

  const geometry = extrudeShape(shape, thickness, {
    bevel: 0.028,
    bevelSegments: 2,
    curveSegments: 30,
    center: true,
  });
  const mesh = new THREE.Mesh(geometry, [materials.polished, materials.silverEdge]);
  mesh.castShadow = true;
  mesh.receiveShadow = true;
  return mesh;
}

function createLumeInlay(length, width, thickness, material) {
  const shape = new THREE.Shape();
  shape.moveTo(-width / 2, 0);
  shape.quadraticCurveTo(-width * 0.6, length * 0.45, 0, length);
  shape.quadraticCurveTo(width * 0.6, length * 0.45, width / 2, 0);
  shape.quadraticCurveTo(0, -width * 0.4, -width / 2, 0);
  const geometry = extrudeShape(shape, thickness, {
    bevel: 0.012,
    bevelSegments: 1,
    curveSegments: 16,
    center: true,
  });
  return new THREE.Mesh(geometry, material);
}

export function createWatch(materials, renderer) {
  const root = new THREE.Group();
  root.name = 'AURELIS_Calibre_A01';
  const clickTargets = [];
  const gearAnimation = [];
  const explodables = [];
  const random = mulberry32(20261019);

  const trainMaterials = {
    time: trainMaterialPair(materials, 0xffc071, 0.39),
    escapement: trainMaterialPair(materials, 0xf8c47d, 0.36),
    winding: trainMaterialPair(materials, 0xbda887, 0.36),
  };
  const palletMaterial = materials.bluedSteel.clone();
  palletMaterial.emissive = new THREE.Color(0x000000);

  const hitMaterial = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    depthWrite: false,
    side: THREE.DoubleSide,
  });

  const lumeMaterial = new THREE.MeshStandardMaterial({
    color: 0xfbf8ec,
    roughness: 0.5,
    metalness: 0.02,
    emissive: 0xc6d0c2,
    emissiveIntensity: 0.72,
  });

  const trainDefs = {
    time: {
      id: 'time',
      name: 'TIME TRAIN',
      cn: '走时轮系',
      count: 4,
      ratio: '2.64 : 1',
      function: 'TIME',
      description: '由发条盒轮驱动的四级走时轮系。齿数与节圆经过精确配比，每一对啮合齿轮以相反方向、按齿数反比连续旋转。',
      chain: [
        { label: 'BARREL', teeth: 74 },
        { label: 'CENTRE', teeth: 60 },
        { label: 'THIRD', teeth: 34 },
        { label: 'FOURTH', teeth: 28 },
      ],
      materials: new Set([...trainMaterials.time]),
    },
    escapement: {
      id: 'escapement',
      name: 'ESCAPEMENT',
      cn: '擒纵机构',
      count: 3,
      ratio: '1.65 Hz',
      function: 'REGULATION',
      description: '15 齿擒纵轮、红宝石擒纵叉与无卡度摆轮共同构成擒纵系统。摆轮以 1.65 Hz 的节奏往复，逐齿锁止并释放轮系。',
      chain: [
        { label: 'ESCAPE', teeth: 15 },
        { label: 'PALLET' },
        { label: 'BALANCE' },
      ],
      materials: new Set([...trainMaterials.escapement, palletMaterial]),
    },
    winding: {
      id: 'winding',
      name: 'WINDING',
      cn: '上链系统',
      count: 3,
      ratio: '2.44 : 1',
      function: 'POWER',
      description: '表冠经离合齿轮传递至棘轮，驱动发条鼓收紧主发条。层叠式棘爪与止逆结构保证能量只进不退。',
      chain: [
        { label: 'RATCHET', teeth: 44 },
        { label: 'CROWN', teeth: 26 },
        { label: 'PINION', teeth: 18 },
      ],
      materials: new Set([...trainMaterials.winding]),
    },
  };

  /* ------------------------------------------------------------
     Sapphire case band, crystals and internal frame
     ------------------------------------------------------------ */

  const caseFront = new THREE.Group();
  const caseBack = new THREE.Group();
  const frontBandGeo = createSapphireBandGeometry({
    outerWidth: CASE.width,
    outerHeight: CASE.height,
    outerRadius: CASE.corner,
    innerWidth: CASE.innerWidth,
    innerHeight: CASE.innerHeight,
    innerRadius: CASE.innerCorner,
    depth: CASE.bandDepth,
    bevel: 0.34,
  });
  const frontBand = new THREE.Mesh(frontBandGeo, [materials.silverSatin, materials.caseSteel]);
  frontBand.castShadow = false;
  frontBand.receiveShadow = false;
  frontBand.renderOrder = 30;
  caseFront.add(frontBand);
  // A stepped silver bezel and a recessed blue seat join the square case
  // to the round movement. Keep them attached to the correct exploded layer.
  const enamel=new THREE.MeshStandardMaterial({
    color:0x183242,metalness:.65,roughness:.36,envMapIntensity:1.13,
    roughnessMap:materials.maps.brushedMap
  });
  function cushionLip(parent,w,h,inset,z,depth,mat,edge,bevel) {
    const item=new THREE.Mesh(createSapphireBandGeometry({
      outerWidth:w,outerHeight:h,outerRadius:CASE.corner,
      innerWidth:w-2*inset,innerHeight:h-2*inset,innerRadius:CASE.corner-inset,
      depth,bevel
    }),[mat,edge]);
    item.position.z=z;
    parent.add(item);
  }
  cushionLip(caseFront,47.3,52.3,1.48,4.12,.91,materials.silverSatin,materials.polished,.24);
  cushionLip(caseFront,44.28,49.28,.43,4.38,.18,materials.gold,materials.gold,.075);
  cushionLip(caseFront,48.10,53.10,.45,.08,.23,materials.darkSteel,materials.darkSteel,.06);
  for(const side of [-1,1]) {
    cushionLip(caseFront,48.05,53.05,.44,side*3.55,.24,materials.silverEdge,materials.polished,.075);
  }
  const seat=cushionShape(43.35,48.35,12.4);
  seat.holes.push(circlePath(20.26));
  const shoulder=new THREE.Mesh(extrudeShape(seat,3.88,{bevel:.105,curveSegments:60}),[enamel,materials.silverEdge]);
  shoulder.position.z=2.05;
  caseFront.add(shoulder);
  const lip=new THREE.Mesh(circularRingGeometry(20.54,20.17,.095,.035,96),materials.gold);
  lip.position.z=4.13;
  caseFront.add(lip);
  const wordmark=new THREE.Mesh(new THREE.PlaneGeometry(12.9,4.4),materials.labelMaterial({
    title:'AURELIS',subtitle:'',width:950,height:320,letterSpacing:24,color:'#fff1ca'
  }));
  wordmark.position.set(0,21.85,4.15);
  caseFront.add(wordmark);
  for (const sx of [-1,1]) for (const sy of [-1,1]) {
    const x=sx*15,y=sy*16.7;
    const recess=new THREE.Mesh(new THREE.CircleGeometry(1.17,48),materials.gasket);
    recess.position.set(x,y,4.13);
    caseFront.add(recess);
    const collar=new THREE.Mesh(new THREE.TorusGeometry(1.11,.083,8,40),materials.silverSatin);
    collar.position.set(x,y,4.17);
    caseFront.add(collar);
    createScrew(caseFront,x,y,4.17,materials,{scale:1.36,rotation:sx*sy*.71,material:materials.silverEdge});
  }

  caseFront.position.z = CASE.bandDepth / 2 - 0.015;
  root.add(caseFront);

  const backBand = new THREE.Mesh(frontBandGeo.clone(), [materials.silverSatin, materials.caseSteel]);
  backBand.rotation.y = Math.PI;
  backBand.renderOrder = 30;
  caseBack.add(backBand);
  const backSeat=shoulder.clone();
  backSeat.rotation.y=Math.PI;
  backSeat.position.z=-2.05;
  caseBack.add(backSeat);
  cushionLip(caseBack,47.3,52.3,1.48,-4.12,.91,materials.silverSatin,materials.polished,.24);
  caseBack.position.z = -CASE.bandDepth / 2 + 0.015;
  root.add(caseBack);

  applyExplosionData(explodables, caseFront, [0, 0, 12]);
  applyExplosionData(explodables, caseBack, [0, 0, -12]);

  const crystalFront = new THREE.Group();
  const crystalFrontData = createCrystalGeometry({
    width: CASE.crystalWidth,
    height: CASE.crystalHeight,
    radius: CASE.crystalCorner,
    thickness: 1.25,
    bevel: 0.46,
  });
  const frontCrystal = new THREE.Mesh(crystalFrontData.geo, [materials.sapphireCrystal, materials.sapphireCrystalEdge]);
  frontCrystal.renderOrder = 34;
  crystalFront.add(frontCrystal);

  // Sapphire window with a fine dark seal.
  const frontGasketShape = cushionShape(CASE.crystalWidth - 0.1, CASE.crystalHeight - 0.1, CASE.crystalCorner - 0.1);
  const frontGasketHole = cushionShape(CASE.crystalWidth - 1.25, CASE.crystalHeight - 1.25, CASE.crystalCorner - 0.6);
  const gasketPath = new THREE.Path();
  gasketPath.setFromPoints(frontGasketHole.getPoints(140).reverse());
  frontGasketShape.holes.push(gasketPath);
  const frontGasket = new THREE.Mesh(
    extrudeShape(frontGasketShape, 0.18, { bevel: 0.03, bevelSegments: 1, center: true }),
    materials.gasket,
  );
  frontGasket.position.z = -0.87;
  crystalFront.add(frontGasket);
  crystalFront.position.z = CASE.crystalZ;
  root.add(crystalFront);
  applyExplosionData(explodables, crystalFront, [0, 0, 37]);

  const crystalBack = new THREE.Group();
  const backCrystal = new THREE.Mesh(
    createCrystalGeometry({
      width: CASE.crystalWidth - 0.3,
      height: CASE.crystalHeight - 0.3,
      radius: CASE.crystalCorner - 0.2,
      thickness: 1.1,
      bevel: 0.4,
    }).geo,
    [materials.sapphireCrystal, materials.sapphireCrystalEdge],
  );
  backCrystal.rotation.y = Math.PI;
  backCrystal.renderOrder = 34;
  crystalBack.add(backCrystal);
  crystalBack.position.z = -CASE.crystalZ + 0.1;
  root.add(crystalBack);
  applyExplosionData(explodables, crystalBack, [0, 0, -34]);

  const caseFrame = new THREE.Group();
  const innerGasket = new THREE.Mesh(
    circularRingGeometry(20.9, 19.35, 6.8, 0.14),
    materials.gasket,
  );
  innerGasket.position.z = 0.1;
  innerGasket.castShadow = true;
  caseFrame.add(innerGasket);

  const movementRing = new THREE.Mesh(
    circularRingGeometry(19.55, 18.05, 4.6, 0.2),
    materials.silverSatin,
  );
  movementRing.position.z = 0.35;
  movementRing.castShadow = true;
  movementRing.receiveShadow = true;
  caseFrame.add(movementRing);

  const backRing = new THREE.Mesh(
    circularRingGeometry(20.1, 18.35, 0.9, 0.12),
    materials.silverEdge,
  );
  backRing.position.z = -4.2;
  caseFrame.add(backRing);

  for (let i = 0; i < 4; i += 1) {
    const a = (i / 4) * TAU + Math.PI / 4;
    createScrew(caseFrame, Math.cos(a) * 19.1, Math.sin(a) * 19.1, 2.98, materials, {
      scale: 0.5,
      rotation: random() * TAU,
    });
  }
  root.add(caseFrame);
  applyExplosionData(explodables, caseFrame, [0, 0, 0]);

  /* ------------------------------------------------------------
     Lugs, spring bars and crown
     ------------------------------------------------------------ */

  const lugShape = new THREE.Shape();
  lugShape.moveTo(-2.65, -4.7);
  lugShape.quadraticCurveTo(-2.85, -1.7, -2.35, 1.6);
  lugShape.quadraticCurveTo(-2.15, 3.6, -1.35, 4.5);
  lugShape.quadraticCurveTo(-0.4, 5.0, 0.8, 4.55);
  lugShape.quadraticCurveTo(1.75, 4.15, 2.1, 2.4);
  lugShape.quadraticCurveTo(2.75, -1.4, 2.55, -4.7);
  lugShape.quadraticCurveTo(0, -5.0, -2.65, -4.7);
  lugShape.closePath();
  const lugGeometry = extrudeShape(lugShape, 4.2, {
    bevel: 0.38,
    bevelSegments: 4,
    curveSegments: 18,
    center: true,
  });

  const lugOffsets = [
    [-12.4, 27.6, 0.2, 14],
    [12.4, 27.6, 0.2, 14],
    [-12.4, -27.6, 0.2, 14],
    [12.4, -27.6, 0.2, 14],
  ];

  lugOffsets.forEach(([x, y, z, angle], index) => {
    const lug = new THREE.Group();
    const body = new THREE.Mesh(lugGeometry, [materials.silverSatin, materials.silverEdge]);
    body.castShadow = true;
    body.receiveShadow = true;
    body.rotation.z = (x < 0 ? -1 : 1) * (y < 0 ? -1 : 1) * 0.11;
    lug.add(body);

    const cap = new THREE.Mesh(
      extrudeShape(roundedRectShape(1.35, 6.25, 0.55), 0.16, {
        bevel: 0.06,
        bevelSegments: 2,
        center: true,
      }),
      materials.bluedSteel,
    );
    cap.position.set(0, 0.25, 2.18);
    cap.rotation.z = body.rotation.z;
    lug.add(cap);

    createScrew(lug, (x < 0 ? 0.7 : -0.7), 0, 2.4, materials, {
      scale: 0.42,
      rotation: random() * TAU,
    });

    lug.position.set(x, y, z);
    lug.rotation.z = (x > 0 ? -1 : 1) * 0.08;
    root.add(lug);
    applyExplosionData(explodables, lug, [
      Math.sign(x) * 5.5 + (index % 2 ? 1 : -1) * 1.5,
      Math.sign(y) * 5.5,
      y > 0 ? 5 : -5,
    ]);
  });

  // Spring bars bridge the leather between the lugs.
  for (const sign of [-1, 1]) {
    const springBarGroup = new THREE.Group();
    const bar = new THREE.Mesh(
      new THREE.CylinderGeometry(0.46, 0.46, 20.4, 18),
      materials.polished,
    );
    bar.rotation.z = Math.PI / 2;
    bar.position.set(0, sign * 29.3, 0.8);
    bar.castShadow = true;
    springBarGroup.add(bar);
    root.add(springBarGroup);
    applyExplosionData(explodables, springBarGroup, [0, sign * 5.5, 2.0]);
  }

  const crown = new THREE.Group();
  const crownBody = new THREE.Mesh(
    createToothedCrownGeometry({ radius: 3.0, depth: 3.1, teeth: 36 }),
    materials.silverSatin,
  );
  crownBody.castShadow = true;
  crownBody.receiveShadow = true;
  crown.add(crownBody);

  const crownNeck = new THREE.Mesh(
    new THREE.CylinderGeometry(1.35, 1.15, 4.1, 24),
    materials.darkSteel,
  );
  crownNeck.rotation.z = Math.PI / 2;
  crownNeck.position.x = -3.55;
  crown.add(crownNeck);

  const crownCap = new THREE.Mesh(
    new THREE.CylinderGeometry(2.64, 2.64, 0.22, 48),
    materials.blackEnamel,
  );
  crownCap.rotation.z = Math.PI / 2;
  crownCap.position.x = 1.62;
  crown.add(crownCap);

  const crownRing = new THREE.Mesh(
    new THREE.TorusGeometry(2.55, 0.11, 8, 48),
    materials.silverEdge,
  );
  crownRing.rotation.y = Math.PI / 2;
  crownRing.position.x = 1.74;
  crown.add(crownRing);

  const crownMark = new THREE.Mesh(
    new THREE.PlaneGeometry(2.7, 2.7),
    materials.labelMaterial({
      title: 'A',
      subtitle: '',
      width: 256,
      height: 256,
      color: 'rgba(212,188,142,0.9)',
      letterSpacing: 0,
      italic: true,
    }),
  );
  crownMark.rotation.y = Math.PI / 2;
  crownMark.position.x = 1.75;
  crown.add(crownMark);

  const collar = new THREE.Mesh(
    new THREE.CylinderGeometry(2.42, 2.5, 1.52, 64), materials.silverSatin,
  );
  collar.rotation.z = Math.PI / 2;
  collar.position.x = -2.29;
  crown.add(collar);
  for (const x of [-1.62, 1.45]) {
    const lip=new THREE.Mesh(new THREE.TorusGeometry(2.82,.105,8,72),materials.silverEdge);
    lip.rotation.y=Math.PI/2;
    lip.position.x=x;
    crown.add(lip);
  }
  crown.position.set(26.08, 1.15, 0);
  root.add(crown);
  applyExplosionData(explodables, crown, [17.5, 0, 0]);

  /* ------------------------------------------------------------
     Main plate, perlage, jewels and screws
     ------------------------------------------------------------ */

  const plate = new THREE.Group();
  const plateShape = new THREE.Shape();
  plateShape.absarc(0, 0, 18.05, 0, TAU, false);
  plateShape.holes.push(circlePath(1.25, 0, 0));

  const plateHoles = [
    { x: -7.1, y: 8.4, r: 2.7 },
    { x: -13.4, y: 7.0, r: 2.3 },
    { x: 12.1, y: 10.5, r: 2.0 },
    { x: 14.2, y: -2.6, r: 2.5 },
    { x: -7.2, y: -9.5, r: 2.8 },
    { x: 1.0, y: -13.0, r: 2.0 },
    { x: 11.6, y: -10.8, r: 2.4 },
    { x: -12.8, y: -8.4, r: 2.0 },
  ];
  plateHoles.forEach((hole) => {
    plateShape.holes.push(circlePath(hole.r, hole.x, hole.y, true));
  });
  // Balance aperture lets the escapement breathe when viewed from the display back.
  plateShape.holes.push(circlePath(5.78, LAYOUT.balance.x, LAYOUT.balance.y, true));

  const plateMesh = new THREE.Mesh(
    extrudeShape(plateShape, 0.92, {
      bevel: 0.13,
      bevelSegments: 3,
      curveSegments: 96,
      center: true,
    }),
    [materials.plateMaterial, materials.silverEdge],
  );
  plateMesh.position.z = -0.95;
  plateMesh.castShadow = true;
  plateMesh.receiveShadow = true;
  plate.add(plateMesh);

  for (let i = 0; i < 5; i += 1) {
    const angle = (i / 5) * TAU + 0.4;
    const x = Math.cos(angle) * 15.4;
    const y = Math.sin(angle) * 15.4;
    if (Math.hypot(x - LAYOUT.balance.x, y - LAYOUT.balance.y) < 7.3) continue;
    createScrew(plate, x, y, -0.36, materials, {
      scale: 0.48,
      rotation: random() * TAU,
    });
  }

  for(const {x,y,r} of plateHoles){
    const rim=new THREE.Mesh(new THREE.TorusGeometry(r+.13,.088,8,64), materials.silverEdge);
    rim.position.set(x,y,-.36);
    plate.add(rim);
  }
  root.add(plate);
  applyExplosionData(explodables, plate, [0, 0, 0]);

  /* ------------------------------------------------------------
     The time train — four true-to-ratio wheels
     ------------------------------------------------------------ */

  const centerPhase = 0.16;
  const barrelPhase = meshingPhase(
    centerPhase,
    LAYOUT.center.teeth,
    LAYOUT.barrel.teeth,
    Math.atan2(LAYOUT.barrel.y - LAYOUT.center.y, LAYOUT.barrel.x - LAYOUT.center.x),
  );
  const thirdPhase = meshingPhase(
    centerPhase,
    LAYOUT.center.teeth,
    LAYOUT.third.teeth,
    Math.atan2(LAYOUT.third.y - LAYOUT.center.y, LAYOUT.third.x - LAYOUT.center.x),
  );
  const fourthPhase = meshingPhase(
    thirdPhase,
    LAYOUT.third.teeth,
    LAYOUT.fourth.teeth,
    Math.atan2(LAYOUT.fourth.y - LAYOUT.third.y, LAYOUT.fourth.x - LAYOUT.third.x),
  );

  const baseRate = 0.185;
  const timeTrainSpecs = [
    {
      id: 'barrel-wheel',
      layout: LAYOUT.barrel,
      name: 'BARREL WHEEL',
      cn: '发条盒轮',
      phase: barrelPhase,
      speed: -baseRate * (LAYOUT.center.teeth / LAYOUT.barrel.teeth),
      spokeCount: 6,
      openCenter: true,
      thickness: 0.72,
      style: 'classic',
      pinion: false,
      mainspring: true,
      offset: [-4, -2, 3.4],
    },
    {
      id: 'center-wheel',
      layout: LAYOUT.center,
      name: 'CENTRE WHEEL',
      cn: '中心轮',
      phase: centerPhase,
      speed: baseRate,
      spokeCount: 5,
      thickness: 0.6,
      style: 'classic',
      pinion: true,
      offset: [0, 0, 4.7],
    },
    {
      id: 'third-wheel',
      layout: LAYOUT.third,
      name: 'THIRD WHEEL',
      cn: '三轮',
      phase: thirdPhase,
      speed: -baseRate * (LAYOUT.center.teeth / LAYOUT.third.teeth),
      spokeCount: 4,
      thickness: 0.56,
      style: 'classic',
      pinion: true,
      offset: [2.2, 1.8, 5.3],
    },
    {
      id: 'fourth-wheel',
      layout: LAYOUT.fourth,
      name: 'FOURTH WHEEL',
      cn: '四轮',
      phase: fourthPhase,
      speed: baseRate * (LAYOUT.center.teeth / LAYOUT.fourth.teeth),
      spokeCount: 4,
      thickness: 0.52,
      style: 'classic',
      pinion: true,
      offset: [4.5, 1.2, 5.8],
    },
  ];

  for (const spec of timeTrainSpecs) {
    const layout = spec.layout;
    const pitchRadius = (layout.teeth * MODULE) / 2;
    const geometry = createGearGeometry({
      teeth: layout.teeth,
      module: MODULE,
      thickness: spec.thickness,
      bore: spec.id === 'center-wheel' ? 0.62 : 0.44,
      style: spec.style,
      spokeCount: spec.spokeCount,
      openCenter: Boolean(spec.openCenter),
      bevel: 0.025,
    });
    const group = new THREE.Group();
    group.name = spec.id;
    group.position.set(layout.x, layout.y, layout.z);
    group.rotation.z = spec.phase;
    const mesh = new THREE.Mesh(geometry, trainMaterials.time);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const arbor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.3, 0.3, spec.thickness + 2.85, 16),
      materials.polished,
    );
    arbor.rotation.x = Math.PI / 2;
    arbor.castShadow = true;
    group.add(arbor);

    const collar = new THREE.Mesh(
      circularRingGeometry(0.83, 0.5, 0.2, 0.03),
      materials.silverEdge,
    );
    collar.position.z = spec.thickness / 2 + 0.06;
    group.add(collar);

    if (spec.pinion) {
      const pinionGeometry = createGearGeometry({
        teeth: 9,
        module: 0.066,
        thickness: 0.38,
        bore: 0.12,
        spokeWindows: false,
        bevel: 0.014,
      });
      const pinion = new THREE.Mesh(pinionGeometry, [materials.polished, materials.darkSteel]);
      pinion.position.z = -spec.thickness / 2 - 0.5;
      pinion.rotation.z = spec.phase * 2.2;
      pinion.castShadow = true;
      group.add(pinion);
    }

    if (spec.mainspring) {
      const spring = new THREE.Mesh(
        createSpiralSpringGeometry({
          innerRadius: 0.62,
          outerRadius: 4.22,
          turns: 5.4,
          ribbonWidth: 0.3,
          thickness: 0.1,
          samples: 520,
          startAngle: 0.4,
        }),
        materials.springSteel,
      );
      spring.position.z = -0.64;
      spring.castShadow = true;
      group.add(spring);

      const springArbor = new THREE.Mesh(
        new THREE.CylinderGeometry(0.72, 0.72, 0.95, 20),
        materials.darkSteel,
      );
      springArbor.rotation.x = Math.PI / 2;
      springArbor.position.z = -0.66;
      group.add(springArbor);

      const click = new THREE.Mesh(
        new THREE.BoxGeometry(2.8, 0.3, 0.18),
        materials.bluedSteel,
      );
      click.position.set(-2.7, 2.2, 0.77);
      click.rotation.z = -0.66;
      group.add(click);
    }

    const info = {
      id: spec.id,
      train: 'time',
      name: spec.name,
      cn: spec.cn,
      teeth: layout.teeth,
      radius: pitchRadius + MODULE,
      z: layout.z,
      ratioLabel: `${layout.teeth}T`,
    };
    mesh.userData.gearInfo = info;
    mesh.userData.isWatchInteractive = true;
    clickTargets.push(mesh);

    const hitDisc = new THREE.Mesh(
      new THREE.CircleGeometry(pitchRadius * 0.98, 40),
      hitMaterial,
    );
    hitDisc.position.z = spec.thickness / 2 + 0.11;
    hitDisc.userData.gearInfo = info;
    hitDisc.userData.isWatchInteractive = true;
    clickTargets.push(hitDisc);
    group.add(hitDisc);

    gearAnimation.push({
      id: spec.id,
      group,
      phase: spec.phase,
      speed: spec.speed,
      mesh,
    });
    root.add(group);
    applyExplosionData(explodables, group, [
      spec.offset[0],
      spec.offset[1],
      spec.offset[2],
    ]);
  }

  /* ------------------------------------------------------------
     Escapement: escape wheel, pallet fork, free-sprung balance
     ------------------------------------------------------------ */

  const escapeGroup = new THREE.Group();
  escapeGroup.position.set(LAYOUT.escape.x, LAYOUT.escape.y, LAYOUT.escape.z);
  escapeGroup.rotation.z = 0.08;
  const escapeGeometry = createGearGeometry({
    teeth: 15,
    module: 0.17,
    thickness: 0.36,
    bore: 0.3,
    style: 'escape',
    spokeCount: 3,
    bevel: 0.018,
  });
  const escapeMesh = new THREE.Mesh(escapeGeometry, trainMaterials.escapement);
  escapeMesh.castShadow = true;
  escapeMesh.receiveShadow = true;
  escapeGroup.add(escapeMesh);
  const escapePivot = new THREE.Mesh(
    new THREE.CylinderGeometry(0.19, 0.19, 2.1, 14),
    materials.polished,
  );
  escapePivot.rotation.x = Math.PI / 2;
  escapeGroup.add(escapePivot);
  const escapeInfo = {
    id: 'escape-wheel',
    train: 'escapement',
    name: 'ESCAPE WHEEL',
    cn: '擒纵轮',
    teeth: 15,
    radius: 1.42,
    z: LAYOUT.escape.z,
    ratioLabel: '15T',
  };
  escapeMesh.userData.gearInfo = escapeInfo;
  escapeMesh.userData.isWatchInteractive = true;
  clickTargets.push(escapeMesh);
  const escapeHit = new THREE.Mesh(new THREE.CircleGeometry(1.3, 32), hitMaterial);
  escapeHit.position.z = 0.3;
  escapeHit.userData.gearInfo = escapeInfo;
  escapeHit.userData.isWatchInteractive = true;
  clickTargets.push(escapeHit);
  escapeGroup.add(escapeHit);
  gearAnimation.push({
    id: 'escape-wheel',
    group: escapeGroup,
    phase: 0.08,
    speed: 0,
    mesh: escapeMesh,
    escapement: true,
  });
  root.add(escapeGroup);
  applyExplosionData(explodables, escapeGroup, [3.4, -2.1, 8.6]);

  const palletAssembly = new THREE.Group();
  const palletPivot = new THREE.Vector2(7.45, -3.62);
  palletAssembly.position.set(palletPivot.x, palletPivot.y, 3.43);

  const palletHub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.55, 0.55, 0.28, 22),
    materials.polished,
  );
  palletHub.rotation.x = Math.PI / 2;
  palletHub.castShadow = true;
  palletAssembly.add(palletHub);

  // Lever toward the balance roller.
  const balanceDirection = new THREE.Vector2(
    LAYOUT.balance.x - palletPivot.x,
    LAYOUT.balance.y - palletPivot.y,
  );
  const balanceAngle = Math.atan2(balanceDirection.y, balanceDirection.x);
  const leverShape = new THREE.Shape();
  leverShape.moveTo(-0.2, 0);
  leverShape.lineTo(-0.22, 4.5);
  leverShape.lineTo(-0.38, 4.9);
  leverShape.lineTo(-0.1, 5.05);
  leverShape.lineTo(0.1, 5.05);
  leverShape.lineTo(0.38, 4.9);
  leverShape.lineTo(0.22, 4.5);
  leverShape.lineTo(0.2, 0);
  leverShape.closePath();
  const lever = new THREE.Mesh(
    extrudeShape(leverShape, 0.17, {
      bevel: 0.025,
      bevelSegments: 2,
      center: true,
    }),
    [palletMaterial, materials.silverEdge],
  );
  lever.rotation.z = balanceAngle - Math.PI / 2;
  lever.castShadow = true;
  palletAssembly.add(lever);

  // Fork mouth at the far end of the lever.
  const forkTip = new THREE.Group();
  forkTip.position.set(Math.cos(balanceAngle) * 4.86, Math.sin(balanceAngle) * 4.86, 0);
  forkTip.rotation.z = balanceAngle;
  for (const sign of [-1, 1]) {
    const prong = new THREE.Mesh(
      new THREE.BoxGeometry(0.62, 0.12, 0.24),
      materials.polished,
    );
    prong.position.set(0.28, sign * 0.34, 0);
    prong.castShadow = true;
    forkTip.add(prong);
  }
  palletAssembly.add(forkTip);

  const escapeDirection = new THREE.Vector2(
    LAYOUT.escape.x - palletPivot.x,
    LAYOUT.escape.y - palletPivot.y,
  );
  const escapeAngle = Math.atan2(escapeDirection.y, escapeDirection.x);
  for (const sign of [-1, 1]) {
    const arm = new THREE.Mesh(
      new THREE.BoxGeometry(1.28, 0.16, 0.16),
      materials.polished,
    );
    arm.position.set(
      Math.cos(escapeAngle) * 0.72 + Math.cos(escapeAngle + Math.PI / 2) * sign * 0.34,
      Math.sin(escapeAngle) * 0.72 + Math.sin(escapeAngle + Math.PI / 2) * sign * 0.34,
      0.02,
    );
    arm.rotation.z = escapeAngle + sign * 0.34;
    palletAssembly.add(arm);

    const stone = new THREE.Mesh(
      new THREE.BoxGeometry(0.42, 0.18, 0.14),
      materials.ruby,
    );
    stone.position.set(
      Math.cos(escapeAngle) * 1.23 + Math.cos(escapeAngle + Math.PI / 2) * sign * 0.55,
      Math.sin(escapeAngle) * 1.23 + Math.sin(escapeAngle + Math.PI / 2) * sign * 0.55,
      0.02,
    );
    stone.rotation.z = escapeAngle + sign * 0.34;
    stone.castShadow = true;
    palletAssembly.add(stone);
  }
  palletAssembly.userData.initialRotation = 0;
  root.add(palletAssembly);
  applyExplosionData(explodables, palletAssembly, [3.8, -4.4, 9.4]);

  const palletHit = new THREE.Mesh(
    new THREE.CircleGeometry(1.25, 24),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  palletHit.position.z = 0.15;
  palletAssembly.add(palletHit);
  const palletInfo = {
    id: 'pallet-fork',
    train: 'escapement',
    name: 'PALLET FORK',
    cn: '擒纵叉',
    teeth: 0,
    radius: 1.2,
    z: 3.43,
    ratioLabel: 'FORK',
  };
  palletHit.userData.gearInfo = palletInfo;
  palletHit.userData.isWatchInteractive = true;
  clickTargets.push(palletHit);

  const balanceAssembly = new THREE.Group();
  balanceAssembly.position.set(LAYOUT.balance.x, LAYOUT.balance.y, LAYOUT.balance.z);
  balanceAssembly.name = 'balance-assembly';

  const balanceWheel = new THREE.Group();
  balanceWheel.name = 'balance-wheel';
  balanceAssembly.add(balanceWheel);

  const balanceRimShape = new THREE.Shape();
  balanceRimShape.absarc(0, 0, 5.55, 0, TAU, false);
  const balanceRimHole = new THREE.Path();
  balanceRimHole.absarc(0, 0, 4.9, 0, TAU, true);
  balanceRimShape.holes.push(balanceRimHole);
  const balanceRim = new THREE.Mesh(
    extrudeShape(balanceRimShape, 0.43, {
      bevel: 0.075,
      bevelSegments: 3,
      curveSegments: 96,
      center: true,
    }),
    trainMaterials.escapement,
  );
  balanceRim.castShadow = true;
  balanceRim.receiveShadow = true;
  balanceWheel.add(balanceRim);

  const armGeometry = extrudeShape(roundedRectShape(0.56, 4.9, 0.2), 0.4, {
    bevel: 0.06,
    bevelSegments: 2,
    center: true,
  });
  for (let i = 0; i < 3; i += 1) {
    const arm = new THREE.Mesh(armGeometry, trainMaterials.escapement);
    const angle = (i / 3) * TAU;
    arm.rotation.z = angle;
    arm.position.set(Math.cos(angle) * 2.42, Math.sin(angle) * 2.42, 0);
    arm.castShadow = true;
    balanceWheel.add(arm);
  }

  const balanceHub = new THREE.Mesh(
    circularRingGeometry(1.02, 0.34, 0.5, 0.06),
    trainMaterials.escapement,
  );
  balanceHub.castShadow = true;
  balanceWheel.add(balanceHub);

  const balanceStaff = new THREE.Mesh(
    new THREE.CylinderGeometry(0.18, 0.18, 2.0, 14),
    materials.polished,
  );
  balanceStaff.rotation.x = Math.PI / 2;
  balanceWheel.add(balanceStaff);

  for (let i = 0; i < 8; i += 1) {
    const angle = (i / 8) * TAU;
    const timingWeight = new THREE.Mesh(
      new THREE.CylinderGeometry(0.15, 0.15, 0.16, 12),
      materials.gold,
    );
    timingWeight.rotation.x = Math.PI / 2;
    timingWeight.position.set(Math.cos(angle) * 5.23, Math.sin(angle) * 5.23, 0.28);
    balanceWheel.add(timingWeight);
  }

  // Roller table and impulse jewel.
  const roller = new THREE.Mesh(
    new THREE.CylinderGeometry(0.84, 0.84, 0.18, 20),
    materials.darkSteel,
  );
  roller.rotation.x = Math.PI / 2;
  roller.position.z = -0.48;
  balanceWheel.add(roller);
  const impulse = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.18, 0.22, 10),
    materials.ruby,
  );
  impulse.rotation.x = Math.PI / 2;
  impulse.position.set(0.43, -0.55, -0.56);
  balanceWheel.add(impulse);

  const hairspring = new THREE.Mesh(
    createSpiralSpringGeometry({
      innerRadius: 0.55,
      outerRadius: 4.02,
      turns: 4.2,
      ribbonWidth: 0.105,
      thickness: 0.045,
      samples: 520,
      direction: -1,
      startAngle: 0.7,
    }),
    materials.bluedSteel,
  );
  hairspring.position.z = -0.5;
  hairspring.castShadow = true;
  balanceAssembly.add(hairspring);

  const stud = new THREE.Mesh(
    new THREE.CylinderGeometry(0.12, 0.12, 0.42, 8),
    materials.gold,
  );
  stud.position.set(4.02, 0.15, -0.48);
  balanceAssembly.add(stud);

  const balanceHit = new THREE.Mesh(
    new THREE.CircleGeometry(4.85, 48),
    new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }),
  );
  balanceHit.position.z = 0.25;
  balanceWheel.add(balanceHit);

  const balanceInfo = {
    id: 'balance-wheel',
    train: 'escapement',
    name: 'BALANCE WHEEL',
    cn: '摆轮',
    teeth: 0,
    radius: 5.55,
    z: LAYOUT.balance.z,
    ratioLabel: '1.65 Hz',
  };
  balanceHit.userData.gearInfo = balanceInfo;
  balanceHit.userData.isWatchInteractive = true;
  clickTargets.push(balanceHit);

  root.add(balanceAssembly);
  applyExplosionData(explodables, balanceAssembly, [3.8, -4.3, 12.8]);

  /* ------------------------------------------------------------
     Movement bridges, anglage, chatons and screws
     ------------------------------------------------------------ */

  const bridgeFace = materials.bridgeMaterial;
  const bridgeEdge = materials.silverEdge;

  function buildBridge({
    name,
    controlPoints,
    widthStart,
    widthEnd,
    z,
    cutouts = [],
    jewelSites = [],
    screwSites = [],
    screwScale = 0.5,
    label = null,
    footSites = [],
  }) {
    const group = new THREE.Group();
    group.name = name;
    const geometry = createRibbonBridge({
      controlPoints,
      widthStart,
      widthEnd,
      thickness: 0.58,
      samples: 78,
      cutouts,
      taper: 0.55,
    });
    const bridge = new THREE.Mesh(geometry, [bridgeFace, bridgeEdge]);
    bridge.castShadow = true;
    bridge.receiveShadow = true;
    group.add(bridge);

    footSites.forEach(([x, y]) => addBridgeFoot(group, x, y, -0.95, materials, 0.34));
    screwSites.forEach(([x, y], index) => {
      createScrew(group, x, y, 0.49, materials, {
        scale: screwScale,
        rotation: random() * TAU + index * 0.3,
        material: index % 3 === 1 ? materials.polished : materials.bluedSteel,
      });
    });
    jewelSites.forEach(([x, y, scale = 1, shock = false]) => {
      createJewel(group, x, y, 0.5, materials, {
        scale,
        shock,
        goldScrews: shock,
      });
    });

    if (label) {
      const labelMesh = new THREE.Mesh(
        new THREE.PlaneGeometry(label.width, label.height),
        materials.labelMaterial({
          title: label.title,
          subtitle: label.subtitle,
          width: 1024,
          height: 240,
          color: label.color ?? 'rgba(235,231,220,0.84)',
          letterSpacing: label.spacing ?? 15,
        }),
      );
      labelMesh.position.set(label.x, label.y, 0.49);
      labelMesh.rotation.z = label.rotation ?? 0;
      group.add(labelMesh);
    }

    group.position.z = z;
    root.add(group);
    return group;
  }

  const barrelBridge = buildBridge({
    name: 'barrel-bridge',
    controlPoints: [
      [-17.2, 8.2],
      [-14.5, 5.4],
      [-12.3, 1.7],
      [-10.35, -2.78],
      [-12.3, -7.5],
      [-16.3, -10.1],
    ],
    widthStart: 2.35,
    widthEnd: 2.85,
    z: 3.55,
    cutouts: [
      { x: -13.4, y: 3.4, r: 0.7 },
      { x: -12.3, y: -5.0, r: 0.58 },
    ],
    jewelSites: [[-10.355, -2.775, 1.7]],
    screwSites: [
      [-16.15, 7.0],
      [-14.2, -8.55],
    ],
    screwScale: 0.55,
    label: {
      title: 'AURELIS',
      subtitle: 'MANUFACTURE · GENÈVE',
      x: -13.4,
      y: 4.9,
      width: 4.4,
      height: 1.25,
      rotation: 0.49,
      spacing: 12,
    },
    footSites: [
      [-16.85, 7.6],
      [-15.9, -9.65],
    ],
  });
  applyExplosionData(explodables, barrelBridge, [-2.4, 1.6, 16.8]);

  const trainBridge = buildBridge({
    name: 'train-bridge',
    controlPoints: [
      [-3.4, 17.0],
      [-1.4, 12.3],
      [1.9, 8.2],
      [4.63, 5.93],
      [7.5, 5.4],
      [9.52, 5.06],
      [13.5, 6.2],
      [16.4, 8.0],
    ],
    widthStart: 2.15,
    widthEnd: 2.65,
    z: 3.53,
    cutouts: [
      { x: -0.5, y: 11.7, r: 0.5 },
      { x: 7.0, y: 5.35, r: 0.5 },
      { x: 13.3, y: 6.15, r: 0.42 },
    ],
    jewelSites: [
      [4.629, 5.925, 1.38],
      [9.515, 5.064, 1.38],
    ],
    screwSites: [
      [-2.7, 15.6],
      [15.85, 7.8],
    ],
    screwScale: 0.52,
    footSites: [
      [-2.8, 16.35],
      [15.7, 7.85],
    ],
  });
  applyExplosionData(explodables, trainBridge, [2.7, 2.9, 16.2]);

  const escapeBridge = buildBridge({
    name: 'escape-bridge',
    controlPoints: [
      [16.8, -1.0],
      [13.3, -0.4],
      [10.4, 0.8],
      [8.08, -2.03],
      [8.53, -5.0],
    ],
    widthStart: 1.85,
    widthEnd: 2.25,
    z: 3.92,
    cutouts: [{ x: 12.3, y: 0.1, r: 0.42 }],
    jewelSites: [[8.08, -2.03, 1.3]],
    screwSites: [[16.05, -0.85]],
    screwScale: 0.48,
    footSites: [[16.35, -1.0]],
  });
  applyExplosionData(explodables, escapeBridge, [3.7, -0.8, 17.4]);

  const balanceCock = buildBridge({
    name: 'balance-cock',
    controlPoints: [
      [17.0, -3.25],
      [14.3, -4.8],
      [11.0, -6.9],
      [8.3, -8.15],
      [5.15, -8.35],
    ],
    widthStart: 1.75,
    widthEnd: 3.35,
    z: 5.9,
    cutouts: [
      { x: 13.0, y: -5.75, r: 0.43 },
      { x: 9.2, y: -7.95, r: 0.35 },
    ],
    jewelSites: [[5.15, -8.35, 1.9, true]],
    screwSites: [
      [16.3, -3.55],
      [8.9, -7.65],
    ],
    screwScale: 0.5,
    footSites: [[16.35, -3.35]],
  });
  applyExplosionData(explodables, balanceCock, [3.2, -3.0, 20.6]);

  // A blued regulator index nestles against the balance cock.
  const regulatorCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(8.0, -7.1, 0.52),
    new THREE.Vector3(6.6, -7.55, 0.52),
    new THREE.Vector3(5.4, -7.7, 0.52),
    new THREE.Vector3(4.2, -7.85, 0.52),
  ]);
  const regulator = new THREE.Mesh(
    new THREE.TubeGeometry(regulatorCurve, 42, 0.085, 6, false),
    materials.bluedSteel,
  );
  regulator.castShadow = true;
  balanceCock.add(regulator);
  const regulatorPointer = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.045, 5, 22, Math.PI * 1.45),
    materials.gold,
  );
  regulatorPointer.position.set(8.0, -7.1, 0.53);
  regulatorPointer.rotation.z = 2.2;
  balanceCock.add(regulatorPointer);

  /* ------------------------------------------------------------
     Winding train on the display back
     ------------------------------------------------------------ */

  const windingGroup = new THREE.Group();
  const windingSpecs = [
    {
      id: 'ratchet-wheel',
      x: -5.2,
      y: -5.9,
      teeth: 44,
      style: 'ratchet',
      phase: 0.25,
      speed: 0.055,
      offset: [-3.8, -2.8, -7.4],
    },
    {
      id: 'crown-wheel',
      x: -0.124,
      y: -3.533,
      teeth: 26,
      style: 'classic',
      phase: 0,
      speed: -0.055 * (44 / 26),
      offset: [-1.6, -3.6, -6.8],
    },
    {
      id: 'winding-pinion',
      x: 1.364,
      y: -6.722,
      teeth: 18,
      style: 'classic',
      phase: 0,
      speed: 0.055 * (44 / 18),
      offset: [0.8, -4.2, -6.3],
    },
  ];

  windingSpecs[1].phase = meshingPhase(
    windingSpecs[0].phase,
    windingSpecs[0].teeth,
    windingSpecs[1].teeth,
    Math.atan2(windingSpecs[1].y - windingSpecs[0].y, windingSpecs[1].x - windingSpecs[0].x),
  );
  windingSpecs[2].phase = meshingPhase(
    windingSpecs[1].phase,
    windingSpecs[1].teeth,
    windingSpecs[2].teeth,
    Math.atan2(windingSpecs[2].y - windingSpecs[1].y, windingSpecs[2].x - windingSpecs[1].x),
  );

  for (const spec of windingSpecs) {
    const pitchRadius = (spec.teeth * MODULE) / 2;
    const group = new THREE.Group();
    group.position.set(spec.x, spec.y, -2.82);
    group.rotation.z = spec.phase;
    group.name = spec.id;
    const geometry = createGearGeometry({
      teeth: spec.teeth,
      module: MODULE,
      thickness: spec.style === 'ratchet' ? 0.66 : 0.56,
      bore: 0.4,
      style: spec.style,
      spokeCount: 5,
      openCenter: spec.teeth > 30,
      bevel: 0.025,
    });
    const mesh = new THREE.Mesh(geometry, trainMaterials.winding);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);

    const arbor = new THREE.Mesh(
      new THREE.CylinderGeometry(0.33, 0.33, 2.4, 16),
      materials.polished,
    );
    arbor.rotation.x = Math.PI / 2;
    group.add(arbor);

    if (spec.id === 'ratchet-wheel') {
      const arborWheel = new THREE.Mesh(
        circularRingGeometry(1.2, 0.5, 0.2, 0.04),
        materials.silverEdge,
      );
      arborWheel.position.z = 0.42;
      group.add(arborWheel);
      createScrew(group, 0, 0, 0.66, materials, { scale: 0.72, rotation: 0.3 });
    }

    const info = {
      id: spec.id,
      train: 'winding',
      name: spec.id === 'ratchet-wheel'
        ? 'RATCHET WHEEL'
        : spec.id === 'crown-wheel'
          ? 'CROWN WHEEL'
          : 'WINDING PINION',
      cn: spec.id === 'ratchet-wheel' ? '棘轮' : spec.id === 'crown-wheel' ? '冠轮' : '上链小齿轮',
      teeth: spec.teeth,
      radius: pitchRadius + MODULE,
      z: -2.82,
      ratioLabel: `${spec.teeth}T`,
    };
    mesh.userData.gearInfo = info;
    mesh.userData.isWatchInteractive = true;
    clickTargets.push(mesh);

    const windingHit = new THREE.Mesh(
      new THREE.CircleGeometry(pitchRadius * 0.98, 36),
      hitMaterial,
    );
    windingHit.position.z = -0.44;
    windingHit.rotation.y = Math.PI;
    windingHit.userData.gearInfo = info;
    windingHit.userData.isWatchInteractive = true;
    clickTargets.push(windingHit);
    group.add(windingHit);

    gearAnimation.push({
      id: spec.id,
      group,
      phase: spec.phase,
      speed: spec.speed,
      mesh,
      winding: true,
    });
    windingGroup.add(group);
    applyExplosionData(explodables, group, spec.offset);
  }

  // Cap jewels visible from the display back.
  windingSpecs.forEach((spec, index) => {
    const windingJewel = createJewel(windingGroup, spec.x, spec.y, -3.46, materials, {
      scale: index === 0 ? 1.35 : 1.05,
      flip: true,
      goldScrews: index === 0,
    });
    applyExplosionData(explodables, windingJewel, [
      spec.offset[0] * 0.35,
      spec.offset[1] * 0.35,
      -9.0,
    ]);
  });

  // Click spring resting on the ratchet.
  const clickSpringCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-11.8, -2.1, -3.32),
    new THREE.Vector3(-9.1, -3.4, -3.32),
    new THREE.Vector3(-7.2, -4.2, -3.32),
    new THREE.Vector3(-6.35, -4.95, -3.32),
  ]);
  const clickSpringGroup = new THREE.Group();
  const clickSpring = new THREE.Mesh(
    new THREE.TubeGeometry(clickSpringCurve, 50, 0.1, 5, false),
    materials.bluedSteel,
  );
  clickSpringGroup.add(clickSpring);
  const clickHook = new THREE.Mesh(
    new THREE.TorusGeometry(0.28, 0.06, 5, 20, Math.PI * 1.3),
    materials.gold,
  );
  clickHook.position.set(-6.35, -4.95, -3.32);
  clickHook.rotation.z = 1.9;
  clickSpringGroup.add(clickHook);
  windingGroup.add(clickSpringGroup);
  applyExplosionData(explodables, clickSpringGroup, [-2.5, -4.0, -10.2]);

  root.add(windingGroup);
  // The winding group itself is not exploded; its children already are.

  const backBridge = buildBridge({
    name: 'back-main-bridge',
    controlPoints: [
      [-17.1, 8.1],
      [-14.0, 6.6],
      [-10.6, 4.9],
      [-6.8, 3.2],
      [-3.1, 1.8],
      [0.6, 0.15],
      [4.5, -1.85],
      [8.7, -3.25],
      [12.6, -3.7],
      [16.1, -2.0],
    ],
    widthStart: 2.05,
    widthEnd: 2.45,
    z: -4.3,
    cutouts: [
      { x: -13.2, y: 5.8, r: 0.55 },
      { x: -7.7, y: 3.55, r: 0.42 },
      { x: 1.9, y: 0.95, r: 0.4 },
      { x: 8.9, y: -3.3, r: 0.35 },
    ],
    jewelSites: [
      [-12.0, 5.5, 1.08],
      [-0.9, 1.15, 0.98],
      [8.0, -3.0, 1.08],
    ],
    screwSites: [
      [-16.1, 7.2],
      [15.3, -2.15],
    ],
    screwScale: 0.48,
    footSites: [
      [-16.2, 7.3],
      [15.1, -2.1],
    ],
    label: null,
  });
  // Rotate back-side decoration so jewel domes and screw slots face the display back.
  backBridge.children.forEach((child) => {
    if (child.isGroup) {
      child.rotation.y = Math.PI;
      child.position.z = -child.position.z;
    }
  });
  backBridge.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  const backLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(6.2, 1.5),
    materials.labelMaterial({
      title: 'AURELIS',
      subtitle: 'GENÈVE · CAL. A–01',
      width: 1100,
      height: 250,
      color: 'rgba(214,180,123,0.95)',
      letterSpacing: 17,
    }),
  );
  backLabel.rotation.y = Math.PI;
  backLabel.position.set(7.7, -2.35, -0.49);
  backLabel.rotation.z = -0.27;
  backBridge.add(backLabel);
  applyExplosionData(explodables, backBridge, [0, -2.5, -16.4]);

  const backRatchetBridge = buildBridge({
    name: 'ratchet-cock',
    controlPoints: [
      [-11.9, -1.8],
      [-9.7, -3.0],
      [-7.5, -4.4],
      [-5.2, -5.9],
    ],
    widthStart: 1.2,
    widthEnd: 2.0,
    z: -4.05,
    cutouts: [],
    jewelSites: [[-5.2, -5.9, 1.32, true]],
    screwSites: [[-11.35, -2.05]],
    screwScale: 0.44,
    footSites: [[-11.55, -1.95]],
    label: null,
  });
  backRatchetBridge.children.forEach((child) => {
    if (child.isGroup) {
      child.rotation.y = Math.PI;
      child.position.z = -child.position.z;
    }
  });
  backRatchetBridge.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });
  applyExplosionData(explodables, backRatchetBridge, [-2.0, -5.0, -14.8]);

  // Click spring on the back.
  const backClick = new THREE.Group();
  const backClickCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(-12.0, -9.0, -3.7),
    new THREE.Vector3(-9.5, -8.2, -3.7),
    new THREE.Vector3(-7.5, -7.1, -3.7),
  ]);
  backClick.add(new THREE.Mesh(
    new THREE.TubeGeometry(backClickCurve, 40, 0.09, 5, false),
    materials.bluedSteel,
  ));
  root.add(backClick);
  applyExplosionData(explodables, backClick, [-2.4, -4.2, -9.6]);

  /* ------------------------------------------------------------
     Skeleton oscillating weight at the caseback
     ------------------------------------------------------------ */

  const rotor = new THREE.Group();
  rotor.name = 'skeleton-rotor';
  const rotorFace = materials.darkSteel.clone();
  rotorFace.name = 'Black rhodium oscillating weight';
  rotorFace.color = new THREE.Color(0x4b4e52);
  rotorFace.roughness = 0.19;
  rotorFace.envMapIntensity = 1.15;
  rotorFace.clearcoat = 0.16;
  const rotorEdge = materials.silverEdge;

  const rotorArcPoints = [];
  for (let i = 0; i <= 16; i += 1) {
    const angle = -0.38 + (i / 16) * Math.PI * 0.86;
    rotorArcPoints.push([
      Math.cos(angle) * 13.3,
      Math.sin(angle) * 13.3,
    ]);
  }
  const rotorArc = new THREE.Mesh(
    createRibbonBridge({
      controlPoints: rotorArcPoints,
      widthStart: 1.85,
      widthEnd: 3.65,
      thickness: 0.7,
      samples: 82,
      bevel: 0.14,
    }),
    [rotorFace, rotorEdge],
  );
  rotorArc.castShadow = true;
  rotorArc.receiveShadow = true;
  rotorArc.userData.gearInfo = {
    id: 'oscillating-weight',
    train: 'winding',
    name: 'OSCILLATING WEIGHT',
    cn: '自动陀',
    teeth: 0,
    radius: 14.5,
    z: -6.2,
    ratioLabel: 'WIND',
  };
  rotorArc.userData.isWatchInteractive = true;
  clickTargets.push(rotorArc);
  rotor.add(rotorArc);

  for (let i = 0; i < 2; i += 1) {
    const angle = 0.5 + i * 1.55;
    const arm = new THREE.Mesh(
      extrudeShape(roundedRectShape(0.72, 10.9, 0.28), 0.56, {
        bevel: 0.08,
        bevelSegments: 2,
        center: true,
      }),
      [rotorFace, rotorEdge],
    );
    arm.position.set(Math.cos(angle) * 5.65, Math.sin(angle) * 5.65, 0);
    arm.rotation.z = angle + Math.PI / 2;
    arm.castShadow = true;
    arm.userData.gearInfo = rotorArc.userData.gearInfo;
    arm.userData.isWatchInteractive = true;
    clickTargets.push(arm);
    rotor.add(arm);
  }

  // A restrained gold mass at one extremity gives the weight a precious accent.
  const rotorGoldPoints = [];
  for (let i = 0; i <= 8; i += 1) {
    const angle = 1.45 + (i / 8) * 0.42;
    rotorGoldPoints.push([Math.cos(angle) * 13.45, Math.sin(angle) * 13.45]);
  }
  const rotorGold = new THREE.Mesh(
    createRibbonBridge({
      controlPoints: rotorGoldPoints,
      widthStart: 1.15,
      widthEnd: 1.55,
      thickness: 0.12,
      samples: 44,
      bevel: 0.035,
    }),
    materials.gold,
  );
  rotorGold.position.z = -0.38;
  rotorGold.rotation.y = Math.PI;
  rotor.add(rotorGold);

  const rotorHub = new THREE.Mesh(
    circularRingGeometry(2.35, 0.7, 0.74, 0.08),
    [rotorFace, rotorEdge],
  );
  rotorHub.castShadow = true;
  rotor.add(rotorHub);
  createJewel(rotor, 0, 0, -0.5, materials, { scale: 1.15, flip: true, goldScrews: true });

  // A stationary bearing cap carries the maison name on the display back.
  const rotorCap = new THREE.Group();
  const capDisc = new THREE.Mesh(
    new THREE.CylinderGeometry(2.0, 2.12, 0.22, 56),
    materials.blackEnamel,
  );
  capDisc.rotation.x = Math.PI / 2;
  rotorCap.add(capDisc);
  const capRing = new THREE.Mesh(
    new THREE.TorusGeometry(1.9, 0.06, 7, 56),
    materials.gold,
  );
  rotorCap.add(capRing);
  const capLabel = new THREE.Mesh(
    new THREE.PlaneGeometry(2.8, 0.84),
    materials.labelMaterial({
      title: 'AURELIS',
      subtitle: '',
      width: 520,
      height: 130,
      color: 'rgba(225,201,156,0.95)',
      letterSpacing: 10,
    }),
  );
  capLabel.rotation.y = Math.PI;
  capLabel.position.z = -0.14;
  rotorCap.add(capLabel);
  rotorCap.position.z = -0.92;
  rotor.add(rotorCap);

  const rotorAssembly = new THREE.Group();
  rotorAssembly.position.z = -6.1;
  rotorAssembly.add(rotor);
  rotor.position.z = 0;
  root.add(rotorAssembly);
  applyExplosionData(explodables, rotorAssembly, [0, -4.0, -23.5]);

  /* ------------------------------------------------------------
     Chapter ring, applied indices and printed signature
     ------------------------------------------------------------ */

  const chapter = new THREE.Group();
  chapter.name = 'chapter-ring';
  const chapterRing = new THREE.Mesh(
    circularRingGeometry(20.12, 16.44, 0.62, 0.08),
    [enamel, materials.silverEdge],
  );
  chapterRing.castShadow = true;
  chapterRing.receiveShadow = true;
  chapter.add(chapterRing);

  const chapterPrint = new THREE.Mesh(
    new THREE.CircleGeometry(20.5, 160),
    materials.chapterPrint,
  );
  chapterPrint.position.z = 0.42;
  chapterPrint.renderOrder = 2;
  chapter.add(chapterPrint);

  // Applied champagne railway and a fine inner rim above the brushed chapter.
  const track = new THREE.InstancedMesh(new THREE.BoxGeometry(.082,.64,.08), materials.gold, 60);
  const tick = new THREE.Object3D();
  for (let i=0;i<60;i++) {
    const angle=i*TAU/60;
    tick.rotation.z=-angle;
    tick.position.set(Math.sin(angle)*19.38,Math.cos(angle)*19.38,.44);
    tick.scale.set(i%5===0 ? 1.8 : 1, i%5===0 ? 1.4 : .93, 1);
    tick.updateMatrix();
    track.setMatrixAt(i,tick.matrix);
  }
  chapter.add(track);
  for (const r of [16.52,19.98]) {
    const rim=new THREE.Mesh(new THREE.TorusGeometry(r,.057,8,180),materials.gold);
    rim.position.z=.44;
    chapter.add(rim);
  }
  const markerGroup = new THREE.Group();
  for (let i = 0; i < 12; i += 1) {
    const angle = (i / 12) * TAU;
    const cardinal = i % 3 === 0;
    const markerWidth = cardinal ? 0.91 : 0.58;
    const markerLength = cardinal ? 1.81 : 1.55;
    const marker = new THREE.Mesh(
      createIndexGeometry(markerWidth, markerLength, 0.25),
      [materials.gold, materials.silverEdge],
    );
    marker.position.set(Math.sin(angle) * 18.94, Math.cos(angle) * 18.94, 0.58);
    marker.rotation.z = -angle;
    marker.castShadow = true;
    markerGroup.add(marker);

    const inlay = createLumeInlay(markerLength * 0.65, markerWidth * 0.34, 0.06, lumeMaterial);
    inlay.position.set(
      Math.sin(angle) * 18.39,
      Math.cos(angle) * 18.39,
      0.79,
    );
    inlay.rotation.z = -angle;
    markerGroup.add(inlay);
  }
  chapter.add(markerGroup);

  chapter.position.z = 6.16;
  root.add(chapter);
  applyExplosionData(explodables, chapter, [0, 0, 27.2]);

  /* ------------------------------------------------------------
     Skeletonised hands set to the classic 10:10 composition
     ------------------------------------------------------------ */

  const hands = new THREE.Group();
  hands.name = 'hands';
  const hourHand = createHandMesh(9.8, 1.4, 0.3, materials, false);
  const minuteHand = createHandMesh(14.1, 1.22, 0.26, materials, true);
  hourHand.position.z = 0.3;
  minuteHand.position.z = 0.52;

  const hourGroup = new THREE.Group();
  const minuteGroup = new THREE.Group();
  const secondGroup = new THREE.Group();

  const hourOutline = new THREE.Mesh(hourHand.geometry, materials.darkSteel);
  hourOutline.scale.set(1.035, 1.025, 0.94);
  hourOutline.position.z = 0.27;
  hourOutline.castShadow = true;
  hourGroup.add(hourOutline);
  hourGroup.add(hourHand);

  const minuteOutline = new THREE.Mesh(minuteHand.geometry, materials.darkSteel);
  minuteHand.material = [materials.gold, materials.silverEdge];
  hourHand.material = [materials.gold, materials.silverEdge];
  minuteOutline.scale.set(1.032, 1.022, 0.94);
  minuteOutline.position.z = 0.49;
  minuteOutline.castShadow = true;
  minuteGroup.add(minuteOutline);
  minuteGroup.add(minuteHand);

  const hourLume = createLumeInlay(3.5, 0.52, 0.07, lumeMaterial);
  hourLume.position.set(0, 5.5, 0.47);
  const minuteLume = createLumeInlay(4.8, 0.44, 0.07, lumeMaterial);
  minuteLume.position.set(0, 9.8, 0.69);
  hourGroup.add(hourLume);
  minuteGroup.add(minuteLume);

  const secondsShape = new THREE.Shape();
  secondsShape.moveTo(-0.105, -2.8);
  secondsShape.lineTo(-0.16, 13.1);
  secondsShape.lineTo(-0.28, 14.35);
  secondsShape.lineTo(0, 15.0);
  secondsShape.lineTo(0.28, 14.35);
  secondsShape.lineTo(0.16, 13.1);
  secondsShape.lineTo(0.105, -2.8);
  secondsShape.quadraticCurveTo(0, -3.35, -0.105, -2.8);
  const secondsGeometry = extrudeShape(secondsShape, 0.11, {
    bevel: 0.018,
    bevelSegments: 1,
    curveSegments: 8,
    center: true,
  });
  const sweepEnamel=new THREE.MeshStandardMaterial({color:0xe45f38,roughness:.27,metalness:.4});
  const secondHand = new THREE.Mesh(secondsGeometry, sweepEnamel);
  secondHand.castShadow = true;
  secondHand.position.z = 0.74;
  secondGroup.add(secondHand);
  const secondHub = new THREE.Mesh(
    new THREE.TorusGeometry(0.38, 0.08, 6, 24),
    materials.blackEnamel,
  );
  secondHub.position.z = 0.74;
  secondGroup.add(secondHub);

  const centerCap = new THREE.Group();
  const capBase = new THREE.Mesh(
    new THREE.CylinderGeometry(1.12, 1.32, 0.22, 40),
    materials.blackEnamel,
  );
  capBase.rotation.x = Math.PI / 2;
  centerCap.add(capBase);
  const capTop = new THREE.Mesh(
    new THREE.CylinderGeometry(0.62, 0.92, 0.16, 36),
    materials.polished,
  );
  capTop.rotation.x = Math.PI / 2;
  capTop.position.z = 0.18;
  centerCap.add(capTop);
  const capRuby = new THREE.Mesh(createRubyGeometry(0.75), materials.ruby);
  const capRubyDome = new THREE.Mesh(new THREE.SphereGeometry(0.28, 16, 8, 0, TAU, 0, Math.PI / 2), materials.rubyAccent);
  capRubyDome.rotation.x = Math.PI / 2;
  capRubyDome.position.z = 0.37;
  centerCap.add(capRubyDome);
  capRuby.position.z = 0.28;
  centerCap.add(capRuby);
  centerCap.position.z = 0.99;
  centerCap.rotation.x = 0;

  hands.add(hourGroup, minuteGroup, secondGroup, centerCap);
  hands.position.z = 6.86;
  root.add(hands);
  applyExplosionData(explodables, hands, [0, 0, 23.2]);

  /* ------------------------------------------------------------
     Alligator straps with hand-saddled stitching
     ------------------------------------------------------------ */

  const strapUpperCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 28.4, 0.85),
    new THREE.Vector3(0.15, 34.8, 0.25),
    new THREE.Vector3(0, 42.0, -2.2),
    new THREE.Vector3(-0.1, 49.3, -8.0),
    new THREE.Vector3(0.25, 55.8, -17.7),
    new THREE.Vector3(0.1, 59.2, -30.2),
  ], false, 'centripetal', 0.5);

  const strapLowerCurve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, -28.4, 0.85),
    new THREE.Vector3(-0.15, -35.3, 0.15),
    new THREE.Vector3(0, -43.0, -2.8),
    new THREE.Vector3(0.15, -50.4, -9.5),
    new THREE.Vector3(-0.2, -56.0, -20.2),
    new THREE.Vector3(0, -58.0, -32.5),
  ], false, 'centripetal', 0.5);

  function buildStrap(curve, name, upper) {
    const group = new THREE.Group();
    group.name = name;
    const { geometry } = createStrapGeometry({
      curve,
      widthStart: 21.2,
      widthEnd: 17.4,
      thickness: 2.15,
      segments: 190,
      profilesSegments: 6,
    });
    const body = new THREE.Mesh(geometry, materials.leather);
    body.castShadow = true;
    body.receiveShadow = true;
    group.add(body);

    for (const side of [-1, 1]) {
      const edgeCurve = createStrapEdgeCurve(curve, 21.2, 17.4, side);
      const edge = new THREE.Mesh(
        new THREE.TubeGeometry(edgeCurve, 110, 0.055, 5, false),
        materials.leatherEdge,
      );
      edge.castShadow = true;
      group.add(edge);
    }

    group.add(createStitches(curve, 21.2, 17.4, materials.stitching));

    // Punched adjustment holes are visible near the tail of the lower strap.
    if (!upper) {
      for (let i = 0; i < 5; i += 1) {
        const t = 0.72 + i * 0.047;
        const { point, frame } = strapPointAt(curve, t, 21.2, 17.4, 0, 1.13);
        const holeGeometry = new THREE.CircleGeometry(0.32, 22);
        const hole = new THREE.Mesh(holeGeometry, materials.blackEnamel);
        hole.position.copy(point);
        hole.quaternion.setFromUnitVectors(new THREE.Vector3(0, 0, 1), frame.up.clone().normalize());
        group.add(hole);
        const rim = new THREE.Mesh(
          new THREE.RingGeometry(0.32, 0.46, 24),
          materials.leatherEdge,
        );
        rim.position.copy(point).addScaledVector(frame.up.clone().normalize(), 0.01);
        rim.quaternion.copy(hole.quaternion);
        group.add(rim);
      }
    }

    root.add(group);
    applyExplosionData(explodables, group, [
      upper ? -1.2 : 1.2,
      upper ? 4.0 : -4.0,
      -12.0,
    ]);
    return group;
  }

  const upperStrap = buildStrap(strapUpperCurve, 'strap-upper', true);
  const lowerStrap = buildStrap(strapLowerCurve, 'strap-lower', false);

  /* ------------------------------------------------------------
     Extra microdetails: tiny gold markings and side screws
     ------------------------------------------------------------ */

  /* ------------------------------------------------------------
     Mechanical animation
     ------------------------------------------------------------ */

  const trainStart = 0;

  function update(elapsed) {
    const t = elapsed;
    for (const wheel of gearAnimation) {
      if (wheel.escapement) continue;
      if (wheel.winding) {
        // The winding train is geared down further than the time train.
        const factor = wheel.id === 'ratchet-wheel'
          ? 1
          : wheel.id === 'crown-wheel'
            ? -(44 / 26)
            : (44 / 18);
        wheel.group.rotation.z = wheel.phase + t * 0.042 * factor;
      } else {
        // Time-train phases are solved at build time so tooth flanks stay meshed.
        wheel.group.rotation.z = wheel.phase + wheel.speed * t;
      }
    }

    const balanceOmega = TAU * BALANCE_FREQUENCY;
    const balanceAngle = Math.sin(t * balanceOmega) * 2.72;
    balanceWheel.rotation.z = balanceAngle;

    const hairAngle = balanceAngle * 0.32;
    hairspring.rotation.z = hairAngle;
    const springBreath = 1 + Math.sin(t * balanceOmega + 0.7) * 0.023;
    hairspring.scale.setScalar(springBreath);

    const beatPhase = Math.sin(t * balanceOmega);
    const forkSnap = Math.tanh(beatPhase * 3.2);
    palletAssembly.rotation.z = forkSnap * 0.17;

    const beatCount = t * BALANCE_FREQUENCY * 2;
    const stepIndex = Math.floor(beatCount);
    const stepFraction = beatCount - stepIndex;
    const escapeStep = smoothstep(clamp((stepFraction - 0.25) / 0.4, 0, 1));
    escapeGroup.rotation.z = 0.08 - (stepIndex + escapeStep) * (TAU / 15);

    // Slow cinematic rotor drift with a little gravitational sway.
    rotor.rotation.z = -0.6 + Math.sin(t * 0.21) * 0.55 + Math.cos(t * 0.087) * 0.16;

    // Hands hold a hero 10:10 display time yet run at true mechanical sweep.
    const displaySeconds = BASE_TIME_SECONDS + t;
    const seconds = mod(displaySeconds, 60);
    const minutes = mod(displaySeconds / 60, 60);
    const hours = mod(displaySeconds / 3600, 12);
    secondGroup.rotation.z = -(seconds / 60) * TAU;
    minuteGroup.rotation.z = -((minutes + seconds / 60) / 60) * TAU;
    hourGroup.rotation.z = -(hours / 12) * TAU;
  }

  // Apply the initial pose before the first frame.
  update(0);

  return {
    root,
    clickTargets,
    gearAnimation,
    explodables,
    trains: trainDefs,
    materials: {
      lumeMaterial,
      trainPairs: trainMaterials,
      palletMaterial,
    },
    components: {
      caseFront,
      caseBack,
      crystalFront,
      crystalBack,
      caseFrame,
      plate,
      barrelBridge,
      trainBridge,
      escapeBridge,
      balanceCock,
      backBridge,
      backRatchetBridge,
      rotorAssembly,
      rotor,
      chapter,
      hands,
      hourGroup,
      minuteGroup,
      secondGroup,
      upperStrap,
      lowerStrap,
      lugGroups: root.children.filter((child) => child.geometry === lugGeometry),
      balanceAssembly,
      balanceWheel,
      hairspring,
      palletAssembly,
      escapeGroup,
      crown,

    },
    update,
    sceneBounds: {
      width: CASE.width + 12,
      height: 118,
      depth: 24,
    },
  };
}
