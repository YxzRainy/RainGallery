import * as THREE from 'three';
import { KIT_FACTORIES } from './weapons/index.js';
import {
  damp, easeInOutCubic, smoothstep, clamp01, makeGlowSprite, getGlowTexture,
} from './builders.js';

export function createRifle(weapon) {
  const kit = KIT_FACTORIES[weapon.id]();
  const root = new THREE.Group();
  root.name = weapon.id;
  const kick = new THREE.Group();
  root.add(kick);

  kick.add(kit.chassis);

  const parts = {};
  const order = weapon.partOrder;

  for (const id of order) {
    const def = weapon.parts[id];
    const built = kit.parts[id];
    const group = built.group;
    group.userData.partId = id;
    kick.add(group);

    const anchor = new THREE.Object3D();
    anchor.position.fromArray(def.anchor);
    group.add(anchor);

    const accentColor = new THREE.Color(def.accent);
    const socket = weapon.sockets[id];

    // Per-part dashed separation guide.
    const guideGeo = new THREE.BufferGeometry().setFromPoints([
      new THREE.Vector3(...socket),
      new THREE.Vector3(...def.anchor),
    ]);
    const guideMat = new THREE.LineDashedMaterial({
      color: accentColor,
      transparent: true,
      opacity: 0,
      dashSize: 0.06,
      gapSize: 0.07,
      depthWrite: false,
      toneMapped: false,
      blending: THREE.AdditiveBlending,
    });
    const guide = new THREE.Line(guideGeo, guideMat);
    guide.userData.noPick = true;
    guide.computeLineDistances();
    kick.add(guide);

    parts[id] = {
      id,
      def,
      group,
      anchor,
      socket,
      updateFn: built.update,
      accentColor,
      guide,
      p: 0,
      tween: null,
      selected: false,
      hovered: false,
      activation: 0,
      age: 0,
      step: 0,
      bracket: null,
      bracketPulse: 0,
    };
  }

  kick.traverse((o) => {
    if (!o.isMesh) return;
    const mat = Array.isArray(o.material) ? o.material[0] : o.material;
    if (!mat || (mat.transparent && mat.opacity < 0.04) || mat.blending === THREE.AdditiveBlending) return;
    o.castShadow = true;
    o.receiveShadow = true;
  });
  kick.updateMatrixWorld(true);

  // Measure only the solid, visible firearm. Muzzle flash, vent gas and other
  // transparent FX must not decide the length of the weapon. The resulting
  // uniform scale puts each real platform at 100 mm per world unit: at this
  // scale the Barrett is 14.48 units, the AWM 12.70 and the AK-47 8.80.
  const measureBounds = new THREE.Box3();
  const meshBounds = new THREE.Box3();
  kick.traverse((o) => {
    if (!o.isMesh || !o.geometry) return;
    let node = o;
    let visible = true;
    while (node && node !== kick.parent) {
      if (!node.visible) { visible = false; break; }
      node = node.parent;
    }
    if (!visible) return;
    const mats = Array.isArray(o.material) ? o.material : [o.material];
    if (mats.some((m) => !m || (m.transparent && m.opacity < 0.04) || m.blending === THREE.AdditiveBlending)) return;
    if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
    meshBounds.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
    measureBounds.union(meshBounds);
  });

  const rawLength = Math.max(0.001, measureBounds.max.x - measureBounds.min.x);
  const targetLength = weapon.oal ? weapon.oal / 100 : rawLength;
  const modelScale = weapon.oal
    ? targetLength / rawLength
    : (weapon.dimensionScale || 1);
  const modelCenter = measureBounds.getCenter(new THREE.Vector3());
  const modelOffsetX = -modelCenter.x * modelScale;
  kick.scale.setScalar(modelScale);
  kick.position.x = modelOffsetX;
  kick.position.z = -modelCenter.z * modelScale;
  root.userData.oalMm = Math.round(rawLength * modelScale * 100);
  root.userData.modelScale = modelScale;

  // Cache true solid extents for camera framing. The parts start assembled, so
  // their world boxes can simply be shifted by each explode vector to obtain
  // the footprint of the fully separated inspection layout.
  kick.updateMatrixWorld(true);
  const solidBoundsOf = (object) => {
    const box = new THREE.Box3();
    const temp = new THREE.Box3();
    object.traverse((o) => {
      if (!o.isMesh || !o.geometry) return;
      let node = o;
      let visible = true;
      while (node && node !== kick.parent) {
        if (!node.visible) { visible = false; break; }
        node = node.parent;
      }
      if (!visible) return;
      const mats = Array.isArray(o.material) ? o.material : [o.material];
      if (mats.some((m) => !m || (m.transparent && m.opacity < 0.04) || m.blending === THREE.AdditiveBlending)) return;
      if (!o.geometry.boundingBox) o.geometry.computeBoundingBox();
      temp.copy(o.geometry.boundingBox).applyMatrix4(o.matrixWorld);
      box.union(temp);
    });
    return box;
  };

  const assembledBox = solidBoundsOf(kit.chassis);
  const explodedBox = new THREE.Box3();
  const partHalf = {};
  for (const id of order) {
    const box = solidBoundsOf(parts[id].group);
    if (box.isEmpty()) continue;
    const size = box.getSize(new THREE.Vector3());
    partHalf[id] = [size.x * 0.5, size.y * 0.5, size.z * 0.5];
    assembledBox.union(box);
    explodedBox.union(box.clone().translate(
      new THREE.Vector3(...parts[id].def.explode).multiplyScalar(modelScale),
    ));
  }
  for (const [label, box] of [['assembled', assembledBox], ['exploded', explodedBox]]) {
    if (box.isEmpty()) continue;
    const half = box.getSize(new THREE.Vector3()).multiplyScalar(0.5);
    const center = box.getCenter(new THREE.Vector3());
    root.userData[`${label}Half`] = [half.x, half.y, half.z];
    root.userData[`${label}Center`] = [center.x, center.y, center.z];
  }
  root.userData.explodedBox = explodedBox.clone();
  root.userData.partHalf = partHalf;

  const selectionLight = new THREE.PointLight(0xffffff, 0, 2.4, 2);
  selectionLight.position.set(0, 0, 0);
  kick.add(selectionLight);
  const selectionTint = new THREE.Color();

  const pulse = makeGlowSprite(0xffffff, 0.6, 0);
  pulse.visible = false;
  kick.add(pulse);

  const pulseState = { age: 10 };

  let selectedId = null;
  let hoveredId = null;
  let explodedTarget = false;
  let lastTime = 0;
  let explodeProgress = 0;

  /* ---------------------------------------------------------------------- */
  /*  public state                                                           */
  /* ---------------------------------------------------------------------- */

  function setHovered(id) {
    if (hoveredId === id) return;
    hoveredId = id;
    for (const pid of order) parts[pid].hovered = pid === id;
  }

  function removeBracket(part) {
    if (!part.bracket) return;
    part.group.remove(part.bracket);
    part.bracket.geometry.dispose();
    part.bracket.material.dispose();
    part.bracket = null;
  }

  function setSelected(id) {
    selectedId = id;
    // The receiver chassis is not one of the eight service modules. Hide it
    // during a drill-down so the selected module floats alone instead of being
    // crowded by a close-up receiver or pistol grip.
    if (kit.chassis) kit.chassis.visible = !id;
    for (const pid of order) {
      const part = parts[pid];
      part.selected = pid === id;
      // Inspection is a drill-down: keep the receiver chassis for context, but
      // hide the other seven modules so a close-up cannot be blocked by a
      // neighbouring stock, magazine or bolt floating in front of the camera.
      part.group.visible = !id || pid === id;
      if (part.guide) part.guide.visible = !id || pid === id;
      removeBracket(part);
      if (pid === id) {
        part.age = 0;
        buildBracket(part);
        pulse.position.copy(part.anchor.position).add(part.group.position);
        pulse.material.color.set(part.def.accent);
        pulse.material.opacity = 0.35;
        pulse.scale.setScalar(0.35);
        pulse.visible = true;
        pulseState.age = 0;
      }
    }
    if (id) {
      selectionTint.set(weapon.parts[id].accent).lerp(new THREE.Color(0xd9ecff), 0.62);
      selectionLight.color.copy(selectionTint);
      selectionLight.position.copy(parts[id].anchor.position).add(parts[id].group.position);
    }
    if (!id) selectionLight.intensity = 0;
  }

  function buildBracket(part) {
    const bounds = weapon.brackets[part.id];
    if (!bounds) return;
    const [cx, cy, cz] = bounds.center;
    const [hx, hy, hz] = bounds.half;
    const min = [cx - hx, cy - hy, cz - hz];
    const max = [cx + hx, cy + hy, cz + hz];
    const long = Math.min(0.28, Math.max(0.1, Math.min(hx, hy, hz) * 0.28));
    const pts = [];

    for (const sx of [-1, 1]) {
      for (const sy of [-1, 1]) {
        for (const sz of [-1, 1]) {
          const x = sx < 0 ? min[0] : max[0];
          const y = sy < 0 ? min[1] : max[1];
          const z = sz < 0 ? min[2] : max[2];
          pts.push(
            new THREE.Vector3(x, y, z), new THREE.Vector3(x - sx * long, y, z),
            new THREE.Vector3(x, y, z), new THREE.Vector3(x, y - sy * long, z),
            new THREE.Vector3(x, y, z), new THREE.Vector3(x, y, z - sz * long),
          );
        }
      }
    }

    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineBasicMaterial({
      color: part.accentColor,
      transparent: true,
      opacity: 0.52,
      depthTest: false,
      depthWrite: false,
      blending: THREE.AdditiveBlending,
      toneMapped: false,
    });
    const lines = new THREE.LineSegments(geo, mat);
    lines.userData.noPick = true;
    lines.renderOrder = 20;
    part.group.add(lines);
    part.bracket = lines;
  }

  function setExploded(value, now = lastTime) {
    explodedTarget = value;
    order.forEach((id, i) => {
      const part = parts[id];
      const delay = value ? i * 0.12 : (order.length - 1 - i) * 0.09;
      part.tween = {
        from: part.p,
        to: value ? 1 : 0,
        start: now + delay,
        duration: value ? 1.2 : 1.0,
      };
    });
  }

  function replay(now = lastTime) {
    if (!selectedId) return;
    const part = parts[selectedId];
    part.age = 0;
    part.bracketPulse = 1;
    pulse.position.copy(part.anchor.position).add(part.group.position);
    pulse.material.color.set(part.def.accent);
    pulse.material.opacity = 0.35;
    pulse.scale.setScalar(0.35);
    pulse.visible = true;
    pulseState.age = 0;
  }

  /* ---------------------------------------------------------------------- */
  /*  animation loop                                                         */
  /* ---------------------------------------------------------------------- */

  function update(t, dt, camera) {
    lastTime = t;
    let totalP = 0;
    let recoil = 0;
    let wobble = 0;

    for (const id of order) {
      const part = parts[id];

      if (part.tween) {
        const tw = part.tween;
        const k = clamp01((t - tw.start) / tw.duration);
        part.p = tw.from + (tw.to - tw.from) * easeInOutCubic(k);
        if (k >= 1) part.tween = null;
      }
      totalP += part.p;

      const ex = part.def.explode;
      part.group.position.set(ex[0] * part.p, ex[1] * part.p, ex[2] * part.p);

      const active = id === selectedId;
      part.activation = damp(part.activation, active ? 1 : 0, active ? 5.5 : 3.2, dt);
      if (active) part.age += dt;

      const result = part.updateFn(t, dt, part.activation, part.age, part.p) || {};
      part.step = result.step || 0;
      if (active) {
        recoil = Math.max(recoil, result.recoil || 0);
        if (result.wobble !== undefined) wobble = result.wobble;
      }

      // Guide line follows the exploded anchor.
      const guidePos = part.guide.geometry.attributes.position;
      const ax = part.anchor.position.x + part.group.position.x;
      const ay = part.anchor.position.y + part.group.position.y;
      const az = part.anchor.position.z + part.group.position.z;
      guidePos.setXYZ(0, part.socket[0], part.socket[1], part.socket[2]);
      guidePos.setXYZ(1, ax, ay, az);
      guidePos.needsUpdate = true;
      part.guide.geometry.computeBoundingSphere();
      part.guide.computeLineDistances();
      part.guide.material.opacity = smoothstep(0.12, 0.85, part.p) * (active ? 0.08 : 0.15);

      if (part.bracket) {
        const base = 0.22 + Math.sin(t * 3.4) * 0.07 + (part.bracketPulse > 0 ? 0.12 : 0);
        part.bracket.material.opacity = base;
        part.bracketPulse = Math.max(0, part.bracketPulse - dt * 2.2);
      }
    }

    explodeProgress = totalP / order.length;

    const recoilX = -0.13 * recoil;
    kick.position.x = damp(kick.position.x, modelOffsetX + recoilX, 18, dt);
    kick.rotation.z = damp(kick.rotation.z, wobble, 12, dt);

    if (selectedId) {
      const part = parts[selectedId];
      selectionLight.position.copy(part.anchor.position).add(part.group.position);
      selectionLight.intensity = damp(selectionLight.intensity, part.activation * 0.52, 5, dt);
    } else {
      selectionLight.intensity = damp(selectionLight.intensity, 0, 6, dt);
    }

    if (pulse.visible) {
      pulseState.age += dt;
      const k = pulseState.age / 0.7;
      pulse.scale.setScalar(0.35 + k * 2.2);
      pulse.material.opacity = Math.max(0, (1 - k) * 0.32);
      if (k >= 1) pulse.visible = false;
    }

    return { explodeProgress };
  }

  function dispose() {
    const geometries = new Set();
    const materials = new Set();
    const textures = new Set();
    const sharedGlow = getGlowTexture();
    root.traverse((obj) => {
      if (obj.geometry) geometries.add(obj.geometry);
      const mats = Array.isArray(obj.material) ? obj.material : obj.material ? [obj.material] : [];
      for (const mat of mats) {
        materials.add(mat);
        if (mat.map && mat.map !== sharedGlow) textures.add(mat.map);
        if (mat.alphaMap && mat.alphaMap !== sharedGlow) textures.add(mat.alphaMap);
        if (mat.bumpMap && mat.bumpMap !== sharedGlow) textures.add(mat.bumpMap);
        if (mat.roughnessMap && mat.roughnessMap !== sharedGlow) textures.add(mat.roughnessMap);
      }
    });
    geometries.forEach((g) => g.dispose());
    textures.forEach((tex) => tex.dispose());
    materials.forEach((m) => m.dispose());
    root.clear();
  }

  return {
    weapon,
    root,
    chassis: kit.chassis,
    parts,
    partOrder: order,
    update,
    setSelected,
    setHovered,
    setExploded,
    replay,
    dispose,
    get selectedId() { return selectedId; },
    get hoveredId() { return hoveredId; },
    get explodedTarget() { return explodedTarget; },
    get explodeProgress() { return explodeProgress; },
    get lastTime() { return lastTime; },
  };
}
