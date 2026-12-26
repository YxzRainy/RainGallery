import { seeded } from './builders.js';
import * as THREE from 'three';
import { trailingBlossoms } from './garlands.js';

/**
 * A wholly procedural, living world tree.
 * Geometry, leaf colours, bark, and light sprites are generated in code.
 */
export function createWorldTree() {
  const group = new THREE.Group();
  group.position.set(0, 0.08, -1);

  const random = seeded(484513);
  const clamp = THREE.MathUtils.clamp;
  const v = (x, y, z) => new THREE.Vector3(x, y, z);
  const polar = (angle, radius, y) => v(Math.cos(angle) * radius, y, Math.sin(angle) * radius);
  const hangers = [], barkGrain = [];
  const barkPositions = [], barkNormals = [], barkColors = [], barkIndices = [];
  const darkBark = new THREE.Color('#3c3324');
  const midBark = new THREE.Color('#726047');
  const paleBark = new THREE.Color('#9c8562');
  const lichenBark = new THREE.Color('#66714b');
  const barkColor = new THREE.Color();
  const normal = new THREE.Vector3();
  const center = new THREE.Vector3();

  // Every limb has its own gently wandering centreline, taper, flutes and swell.
  // A single merged geometry keeps hundreds of curved branches inexpensive.
  function wood(points, baseRadius, tipRadius, options = {}) {
    const curve = new THREE.CatmullRomCurve3(points, false, 'centripetal');
    const segments = options.segments || Math.max(9, Math.ceil(curve.getLength() * 3.1));
    const sides = options.sides || (baseRadius > 0.6 ? 13 : baseRadius > 0.2 ? 9 : 6);
    const frames = curve.computeFrenetFrames(segments, false);
    const offset = barkPositions.length / 3;
    const phase = random() * Math.PI * 2;
    for (let i = 0; i <= segments; i++) {
      const t = i / segments;
      curve.getPointAt(t, center);
      const radius = THREE.MathUtils.lerp(baseRadius, tipRadius, Math.pow(t, 0.83));
      const swelling = 1 + Math.sin(t * Math.PI) * (options.root ? 0.1 : 0.045);
      for (let j = 0; j <= sides; j++) {
        const a = j / sides * Math.PI * 2;
        const flute = 1 + Math.cos(a * 5 + t * 3.2 + phase) * 0.075 + Math.sin(a * 9 - t * 7) * 0.025;
        normal.copy(frames.normals[i]).multiplyScalar(Math.cos(a)).addScaledVector(frames.binormals[i], Math.sin(a));
        const rr = Math.max(0.009, radius * swelling * flute);
        barkPositions.push(center.x + normal.x * rr, center.y + normal.y * rr, center.z + normal.z * rr);
        barkGrain.push(a, t*segments*.253+phase, rr, phase);
        barkNormals.push(normal.x, normal.y, normal.z);
        const ridge = Math.sin(a * 5 + phase + t * 2.9) * 0.5 + 0.5;
        barkColor.copy(darkBark).lerp(midBark, 0.32 + ridge * 0.53);
        if (ridge > 0.78) barkColor.lerp(paleBark, (ridge - 0.78) * 0.74);
        const moss = Math.sin(t * 24 + a * 3 + phase) * Math.sin(a * 5 - t * 13);
        if (moss > 0.5 && center.y < 7) barkColor.lerp(lichenBark, (moss - 0.5) * 0.65);
        barkColors.push(barkColor.r, barkColor.g, barkColor.b);
        if (i < segments && j < sides) {
          const aa = offset + i * (sides + 1) + j;
          barkIndices.push(aa, aa + 1, aa + sides + 1, aa + 1, aa + sides + 2, aa + sides + 1);
        }
      }
    }
    // Close the ends, including fine twig tips visible below the foliage.
    for (const end of [0, segments]) {
      const at = offset + end * (sides + 1);
      for (let j = 1; j < sides - 1; j++) {
        if (end === 0) barkIndices.push(at, at + j + 1, at + j);
        else barkIndices.push(at, at + j, at + j + 1);
      }
    }
    return curve;
  }

  const trunkPoints = [v(0, 0.35, 0), v(-0.45, 2.6, 0.2), v(0.1, 5.2, -0.08), v(-0.36, 8.0, -0.24), v(0.23, 11.0, 0.12), v(0.52, 14.2, -0.2), v(-0.12, 17.4, 0.05), v(0.38, 20.2, 0), v(-0.4, 23.2, 0.3)];
  const trunkCurve = wood(trunkPoints, 1.64, 0.13, { sides: 19, segments: 92 });

  // Exposed, beautifully tapered buttress roots spread over the island's turf.
  for (let i = 0; i < 11; i++) {
    const a = i / 11 * Math.PI * 2 + random(-0.13, 0.13);
    const len = random(3.6, 5.35);
    const p0 = polar(a - 0.04, 0.43, random(1.1, 2.2));
    const p1 = polar(a, 1.35, 0.78);
    const p2 = polar(a + 0.065, len * 0.65, 0.23);
    const p3 = polar(a + 0.12, len, 0.08);
    wood([p0, p1, p2, p3], random(0.4, 0.63), 0.035, { sides: 10, root: true });
    if (i % 2 === 0) {
      const p4 = polar(a - 0.2, len * 0.95, 0.1);
      wood([p1, p2.clone().lerp(p4, 0.38), p4], 0.18, 0.025, { sides: 7, root: true });
    }
  }

  // A second flowing ridge gives the trunk the character of an old, fused tree.
  wood([v(0.8, 0.3, 0.45), v(0.6, 3, 0.64), v(0.8, 5.9, 0.4), v(0.3, 8.6, 0.45), v(0.58, 11.8, 0.22)], 0.66, 0.16, { sides: 11 });
  wood([v(-0.6, 0.3, -0.8), v(-1, 2.3, -0.5), v(-0.62, 5.0, -0.72), v(-0.68, 7.3, -0.22)], 0.56, 0.1, { sides: 10 });

  const clusters = [];
  function addCluster(position, radius, depth, seedAngle = 0) {
    clusters.push({ position, rx: radius * random(0.87, 1.15), ry: depth, rz: radius * random(0.7, 1.0), angle: seedAngle });
  }
  const branchSpecs = [
    [7.2, 8.85, 15.3, 0.17], [8.4, 10.4, 17.0, 2.43], [8.9, 10.2, 17.5, 4.35],
    [10.0, 11.2, 20.1, 1.17], [10.6, 11.8, 19.2, 3.37], [11.4, 11.4, 20.4, 5.55],
    [13.2, 10.6, 22.0, 0.02], [13.9, 10.5, 22.6, 2.1], [14.7, 10.8, 22.3, 4.23],
    [16.7, 8.8, 23.3, 1.04], [17.3, 9.1, 23.1, 3.34], [18.0, 8.7, 23.5, 5.5],
    [20.0, 5.8, 24.0, 0.08], [20.3, 6.1, 24.2, 2.55], [21.2, 5.6, 24.0, 4.55],
  ];
  branchSpecs.forEach(([height, reach, endY, angle], idx) => {
    const source = v(Math.sin(height * 0.66) * 0.36, height, Math.cos(height * 0.43) * 0.2);
    const elbow = polar(angle - 0.16, reach * 0.27, height + 0.7);
    const shoulder = polar(angle - 0.08, reach * 0.63, height + (endY - height) * 0.53);
    const tip = polar(angle + 0.04, reach, endY);
    const r = height < 12 ? random(0.65, 0.88) : height < 17 ? random(0.43, 0.57) : random(0.25, 0.4);
    const limb=wood([source, elbow, shoulder, tip], r, 0.065, { sides: r > 0.6 ? 11 : 9 });
    if (idx<12) hangers.push({branch:limb,side:false});
    const radius = height < 10 ? 2.8 : height < 16 ? 3.35 : height < 20 ? 3.2 : 2.8;
    addCluster(tip.clone().add(v(0, 0.65, 0)), radius, radius * 0.68, angle);
    // Forks curve upward at the edges; leafy lobes overlap, leaving windows
    // between the principal tiers through which the enormous limbs remain visible.
    for (let j = 0; j < 3; j++) {
      const sign = j === 0 ? -1 : 1;
      const a = angle + sign * (j === 2 ? 0.17 : 0.38) + random(-0.08, 0.08);
      const dist = reach * (j === 2 ? 0.62 : random(0.72, 0.96));
      const target = polar(a, dist, endY + (j === 2 ? 0.6 : random(-0.3, 1.15)));
      const forkStart = shoulder.clone().lerp(elbow, j === 2 ? 0.45 : 0.03);
      const mid = forkStart.clone().lerp(target, 0.58).add(v(0, -0.1, 0));
      const fork=wood([forkStart, mid, target], r * (j === 2 ? 0.39 : 0.54), 0.027, { sides: 7 });
      if(idx<11 && j!==2) hangers.push({branch:fork,side:true});
      const clusterRadius = radius * (j === 2 ? 0.9 : random(0.77, 1.02));
      addCluster(target.clone().add(v(0, 0.55, 0)), clusterRadius, clusterRadius * random(0.64, 0.79), a);
      // An exposed fine fork gives the undersides of the canopy a feathery edge.
      for (let k = 0; k < 2; k++) {
        const twigTip = target.clone().add(v(random(-0.95, 0.95), random(0.25, 0.85), random(-0.9, 0.9)));
        wood([mid, target.clone().lerp(twigTip, 0.5), twigTip], r * 0.13, 0.012, { sides: 5 });
      }
    }
    // A few ancient, bare reaching fingers keep the tree from feeling trimmed.
    if (idx < 7) {
      const finger = polar(angle - 0.32, reach * 0.9, endY - 0.2);
      wood([elbow.clone().lerp(shoulder, 0.6), finger.clone().add(v(0, -0.5, 0)), finger], r * 0.22, 0.025, { sides: 6 });
    }
  });
  // Closely overlapping inner lobes tie the crown into one enormous, domed
  // deciduous canopy. Their varying centres avoid stacked, conifer-like shelves.
  addCluster(v(-0.35, 24.45, 0.2), 3.6, 1.9, 0);
  addCluster(v(1.0, 23.0, -1.0), 4.1, 2.4, 0.3);
  addCluster(v(-1.8, 20.9, 1.5), 4.3, 2.65, 1.3);
  addCluster(v(1.6, 18.8, -0.2), 4.1, 2.5, 0.7);
  for (let i = 0; i < 10; i++) {
    const angle = i / 10 * Math.PI * 2 + random(-0.16, 0.16);
    const p = polar(angle, random(4.2, 6.4), random(20.5, 23.3));
    addCluster(p, random(3.1, 3.7), random(2.1, 2.55), angle);
  }

  const barkGeometry = new THREE.BufferGeometry();
  barkGeometry.setAttribute('position', new THREE.Float32BufferAttribute(barkPositions, 3));
  barkGeometry.setAttribute('normal', new THREE.Float32BufferAttribute(barkNormals, 3));
  barkGeometry.setAttribute('color', new THREE.Float32BufferAttribute(barkColors, 3));
  barkGeometry.setAttribute('aGrain', new THREE.Float32BufferAttribute(barkGrain, 4));
  barkGeometry.setIndex(barkIndices);
  barkGeometry.computeBoundingSphere();
  const barkMaterial = new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.91, metalness: 0 });
  const trunk = new THREE.Mesh(barkGeometry, barkMaterial);
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  group.add(trunk);

  // A creased, pointed leaf rather than a billboard. Small variations in vertex
  // colour and normal direction let real sunlight articulate thousands of leaves.
  function leafGeometry() {
    const positions = [0, 0, 0, -0.14, 0.22, 0.025, 0, 0.23, 0.075, 0.14, 0.22, 0.025, -0.18, 0.48, 0, 0, 0.49, 0.085, 0.18, 0.48, 0, -0.12, 0.72, -0.015, 0, 0.73, 0.045, 0.12, 0.72, -0.015, 0, 1, -0.055];
    const indices = [0, 1, 2, 0, 2, 3, 1, 4, 5, 1, 5, 2, 2, 5, 6, 2, 6, 3, 4, 7, 8, 4, 8, 5, 5, 8, 9, 5, 9, 6, 7, 10, 8, 8, 10, 9];
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    geo.setIndex(indices);
    geo.computeVertexNormals();
    return geo;
  }
  const foliageMaterial = new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.78, metalness: 0, side: THREE.DoubleSide, emissive: 0x315c39, emissiveIntensity: 0.02 });
  const leafUniforms = { uTreeTime: { value: 0 }, uTreeNight: { value: 0 } };
  group.add(trailingBlossoms(hangers, leafUniforms));
  barkMaterial.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,leafUniforms);
    shader.vertexShader='attribute vec4 aGrain; varying vec4 vGrain;\n'+shader.vertexShader;
    shader.vertexShader=shader.vertexShader.replace('#include <begin_vertex>', '#include <begin_vertex>\nvGrain = aGrain;');
    shader.fragmentShader='uniform float uTreeTime, uTreeNight; varying vec4 vGrain;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', `
      float a=vGrain.x,y=vGrain.y;
      float twist=sin(a*3.+y*.98+vGrain.w)+.58*sin(y*2.7-2.*a);
      float ridge=a*13.+twist+.37*sin(y*3.3+twist*1.51+a*14.)+.62*y;
      float ridges=sin(ridge)+.53*sin(3.*ridge+3.*twist)+.24*cos(ridge*7.+y*5.);
      float vein=a*6.+twist*.49+.32*y+vGrain.w;
      float edge=1. - smoothstep(.047,.118+min(fwidth(vein),.53),abs(sin(vein)));
      float scale=smoothstep(.104,.58,vGrain.z);
      float pulse=.5+.5*sin(y*.71-uTreeTime*.78+vGrain.w+cos(a*3.));
      float mask=smoothstep(.3,.99,sin(3.*a+vGrain.w-y*.21)+.12*twist);
      outgoingLight*=1.+ridges*.134*scale;
      outgoingLight+=mix(vec3(.27,.112,.012),vec3(.116,1.,.716),uTreeNight)
        *edge*mask*scale*(.14+uTreeNight*.76)*(.35+pulse);
      #include <opaque_fragment>
    `);
  };
  barkMaterial.customProgramCacheKey=()=>'tree-grain';
  foliageMaterial.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, leafUniforms);
    shader.vertexShader = `uniform float uTreeTime;\nuniform float uTreeNight;\n${shader.vertexShader}`;
    shader.vertexShader = 'varying vec3 vTreeGlow;\n' + shader.vertexShader;
    shader.vertexShader = shader.vertexShader.replace('#include <begin_vertex>', `
      #include <begin_vertex>
      #ifdef USE_INSTANCING
        vec3 leafOrigin = instanceMatrix[3].xyz;
        float wave=sin(leafOrigin.x*.75+leafOrigin.z*.54+uTreeTime*.24);
        float band=sin(leafOrigin.y*1.97+wave+leafOrigin.z*.46+uTreeTime*.4);
        float spots=.5+.5*sin(dot(leafOrigin,vec3(52.01,72.6,23.4)));
        float fire=smoothstep(.986,1.,spots)*pow(.5+.5*sin(uTreeTime*.98+leafOrigin.x*1.2+leafOrigin.y),3.);
        float tips=smoothstep(17.,26.,leafOrigin.y);
        float energy=pow(.5+.5*band,3.)*(.5+.5*wave);
        vec3 shimmer=mix(vec3(.011,.085,.106),vec3(.017,.57,.523),energy) * (.26+spots*1.02);
        shimmer+=fire*vec3(.66,1.56,1.07);
        float lightSide=smoothstep(6.,17.,leafOrigin.y*.52-leafOrigin.x*.46-leafOrigin.z*.21);
        vec3 gold=vec3(.93,.75,.13)*pow(lightSide,3.)*(.093+.064*band+.34*fire);
        vTreeGlow=mix(gold,shimmer*(1.24-tips*.47),uTreeNight);
        float phase = leafOrigin.x * 0.47 + leafOrigin.z * 0.34 + leafOrigin.y * 0.21;
        float gust = .8 + .2 * sin(uTreeTime * .37 + leafOrigin.x * .11);
        float bend = (sin(uTreeTime * 1.12 + phase) * 0.11 + sin(uTreeTime * 2.05 + phase * 3.1) * 0.032) * gust;
        transformed.x += bend * position.y * position.y;
        transformed.z += cos(uTreeTime * 0.82 + phase) * position.y * 0.065;
      #endif
    `);
    shader.fragmentShader='varying vec3 vTreeGlow;\n'+shader.fragmentShader;
    shader.fragmentShader=shader.fragmentShader.replace('#include <opaque_fragment>', 'outgoingLight+=vTreeGlow;\n#include <opaque_fragment>');
  };
  foliageMaterial.customProgramCacheKey = () => 'worldtree-leaf-sway-v1';
  const leafCount = 40000;
  const leaves = new THREE.InstancedMesh(leafGeometry(), foliageMaterial, leafCount);
  leaves.castShadow = true;
  leaves.receiveShadow = true;
  const transform = new THREE.Object3D();
  const leafColor = new THREE.Color();
  const palette = ['#133d30', '#195337', '#23653a', '#377537', '#4c8b3b', '#629e34', '#8cb231', '#abc443', '#d1cd51'].map(c => new THREE.Color(c));
  const leafPositions = [];
  for (let i = 0; i < leafCount; i++) {
    const c = clusters[i % clusters.length];
    const azimuth = random() * Math.PI * 2;
    const yy = random(-1, 1);
    const ring = Math.sqrt(1 - yy * yy);
    const shell = Math.pow(random(), 0.3);
    const a = c.angle;
    let xx = Math.cos(azimuth) * ring * c.rx * shell;
    let zz = Math.sin(azimuth) * ring * c.rz * shell;
    const wobble = 1 + Math.sin(azimuth * 5 + c.position.y) * 0.12;
    xx *= wobble;
    zz *= wobble;
    const x = c.position.x + xx * Math.cos(a) - zz * Math.sin(a);
    const y = c.position.y + yy * c.ry * shell;
    const z = c.position.z + xx * Math.sin(a) + zz * Math.cos(a);
    transform.position.set(x, y, z);
    // Most leaf faces catch the sky; some turn into the wind and silhouette.
    transform.rotation.set(random(-1.9, -0.55), random(0, Math.PI * 2), random(-Math.PI, Math.PI));
    const size = random(0.53, 0.92) * (yy > 0.6 ? 0.94 : 1);
    transform.scale.set(size * random(0.87, 1.3), size, size);
    transform.updateMatrix();
    leaves.setMatrixAt(i, transform.matrix);
    const sunlit = clamp((yy + 0.65) * 0.5 + (x - z) * 0.015 + random() * 0.37, 0, 0.999);
    leafColor.copy(palette[Math.min(palette.length - 1, Math.floor(sunlit * palette.length))]);
    leafColor.multiplyScalar(random(0.88, 1.13));
    leaves.setColorAt(i, leafColor);
    if (i % 83 === 0) leafPositions.push(x, y, z);
  }
  leaves.instanceMatrix.needsUpdate = true;
  leaves.instanceColor.needsUpdate = true;
  leaves.computeBoundingSphere();
  group.add(leaves);

  // Fine young sprigs extend out of the masses, making an irregular, airy edge.
  const sprigCount = 2000;
  const sprigGeometry = leafGeometry();
  const sprigs = new THREE.InstancedMesh(sprigGeometry, foliageMaterial, sprigCount);
  sprigs.castShadow = true;
  sprigs.receiveShadow = true;
  for (let i = 0; i < sprigCount; i++) {
    const c = clusters[i % clusters.length];
    const a = random() * Math.PI * 2;
    const y = random(-0.4, 0.7);
    transform.position.set(c.position.x + Math.cos(a) * c.rx * random(0.92, 1.15), c.position.y + y * c.ry, c.position.z + Math.sin(a) * c.rz * random(0.92, 1.15));
    transform.rotation.set(random(-1.7, -0.1), -a, random(-2.2, 2.2));
    const s = random(0.55, 0.95);
    transform.scale.set(s * 0.75, s, s);
    transform.updateMatrix();
    sprigs.setMatrixAt(i, transform.matrix);
    sprigs.setColorAt(i, palette[random(4, 8) | 0]);
  }
  sprigs.instanceMatrix.needsUpdate = true;
  sprigs.instanceColor.needsUpdate = true;
  sprigs.computeBoundingSphere();
  group.add(sprigs);

  // Restrained sap-light traces follow the trunk's contours, like old gold seams.
  const veinMaterial = new THREE.MeshBasicMaterial({ color: 0xd3e8aa, transparent: true, opacity: 0.3, depthWrite: false });
  const veins = new THREE.Group();
  for (let j = 0; j < 5; j++) {
    const points = [];
    const a0 = j * Math.PI * 2 / 5;
    for (let i = 0; i <= 34; i++) {
      const t = i / 34;
      const y = 0.65 + t * (j === 2 ? 16.0 : 12.5);
      const c = trunkCurve.getPointAt(clamp(y / 23.1, 0, 1));
      const a = a0 + Math.sin(t * 5 + j) * 0.28 + t * 0.5;
      const radius = THREE.MathUtils.lerp(1.63, 0.45, Math.pow(y / 23, 0.65)) * 1.015;
      points.push(v(c.x + Math.cos(a) * radius, c.y, c.z + Math.sin(a) * radius));
    }
    const geo = new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points), 62, 0.015, 4, false);
    veins.add(new THREE.Mesh(geo, veinMaterial));
  }
  group.add(veins);

  // Soft procedural light discs: no image textures or heavy transparent planes.
  function lightSprites(positions, options) {
    const geo = new THREE.BufferGeometry();
    geo.setAttribute('position', new THREE.Float32BufferAttribute(positions, 3));
    const phases = [], sizes = [];
    for (let i = 0; i < positions.length / 3; i++) {
      phases.push(random() * Math.PI * 2);
      sizes.push(random(0.7, 1.25));
    }
    geo.setAttribute('aPhase', new THREE.Float32BufferAttribute(phases, 1));
    geo.setAttribute('aSize', new THREE.Float32BufferAttribute(sizes, 1));
    const material = new THREE.ShaderMaterial({
      uniforms: { uTime: leafUniforms.uTreeTime, uNight: leafUniforms.uTreeNight, uSize: { value: options.size }, uTint: { value: new THREE.Color(options.color) } },
      vertexShader: `
        uniform float uTime; uniform float uSize;
        attribute float aPhase; attribute float aSize;
        varying float vPulse;
        void main() {
          vec3 p = position;
          p.x += sin(uTime * .29 + aPhase) * .08;
          p.y += sin(uTime * .45 + aPhase * 1.3) * .12;
          vPulse = .66 + .34 * sin(uTime * 1.1 + aPhase);
          vec4 mv = modelViewMatrix * vec4(p, 1.);
          gl_Position = projectionMatrix * mv;
          gl_PointSize = clamp(uSize * aSize * (300. / -mv.z), 1., 42.);
        }
      `,
      fragmentShader: `
        uniform vec3 uTint; uniform float uNight; varying float vPulse;
        void main() {
          float r = length(gl_PointCoord - .5) * 2.;
          float core = exp(-r * r * 19.);
          float halo = exp(-r * r * 4.) * .23;
          float alpha = (core + halo) * vPulse * (.08 + .92 * uNight);
          if (alpha < .012) discard;
          gl_FragColor = vec4(uTint * (1. + core * .55), alpha);
        }
      `,
      transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true,
    });
    const points = new THREE.Points(geo, material);
    points.frustumCulled = false;
    group.add(points);
  }
  lightSprites(leafPositions, { size: 2.04, color: '#fcffb2' });
  const magicPositions = [0.8, 5.0, 1.1, -0.8, 7.9, 0.75, 1.8, 10.2, 0.55, -2.5, 11.1, 2.5, 3.4, 12.4, 1.3, 1.1, 15.5, -1.0, -3.0, 16.9, 0.6, 2.7, 19.5, 1.1, -0.4, 21.7, 0.8];
  lightSprites(magicPositions, { size: 5.8, color: '#d5ffcf' });
  const sapLight = new THREE.PointLight(0xb9ecc0, 0, 15, 2);
  sapLight.position.set(0.6, 8.2, 1.5);
  group.add(sapLight);

  function update(time, night = 0) {
    const n = clamp(night, 0, 1);
    leafUniforms.uTreeTime.value = time;
    leafUniforms.uTreeNight.value = n;
    foliageMaterial.color.setRGB(1 - n * 0.76, 1 - n * 0.2, 1 + n * 0.51);
    foliageMaterial.emissive.setRGB(0.025 + n * 0.01, 0.12 + n * 0.12, 0.045 + n * 0.12);
    foliageMaterial.emissiveIntensity = 0.025 + n * (0.036 + .012 * Math.sin(time * .55));
    barkMaterial.emissive.setRGB(0.025 * n, 0.037 * n, 0.026 * n);
    barkMaterial.emissiveIntensity = n * 0.25;
    veinMaterial.opacity = 0.12 + n * 0.54;
    veinMaterial.color.setRGB(0.62 - n * 0.19, 0.77 + n * 0.16, 0.43 + n * 0.34);
    sapLight.intensity = n * 5.4;
  }
  update(0, 0);
  return { group, update };
}
