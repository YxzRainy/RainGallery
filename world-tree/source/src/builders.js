import * as T from 'three';

// Separate reproducible streams keep changes in one garden out of the others.
export function seeded(seed) {
  return (min = 0, max = 1) => {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    return min + (max - min) * (seed / 4294967296);
  };
}

export function palette(spec) {
  const materials = {};
  for (const [name, options] of Object.entries(spec)) {
    materials[name] = new T.MeshStandardMaterial(typeof options === 'string' ? {color: options} : options);
  }
  return materials;
}

// Bake static pieces by material. Retain indices and transform each distinct
// vertex once, without cloning a geometry for each roof tile, leaf or timber.
export function makeBatcher(target, sides = 8) {
  const cube = new T.BoxGeometry(), cylinder = new T.CylinderGeometry(1, 1, 1, sides);
  const batches = new Map(), matrix = new T.Matrix4(), normals = new T.Matrix3();
  const p = new T.Vector3(), scale = new T.Vector3(), up = new T.Vector3(0, 1, 0);
  const q = new T.Quaternion(), euler = new T.Euler();
  function bake({ attributes: { position, normal }, index }, material, parent) {
    if (parent) matrix.premultiply(parent);
    normals.getNormalMatrix(matrix);
    if (!batches.has(material)) batches.set(material, { xyz: [], n: [], indices: [] });
    const { xyz, n, indices } = batches.get(material);
    const offset = xyz.length / 3;
    for (let i = 0; i < position.count; i++) {
      p.fromBufferAttribute(position, i).applyMatrix4(matrix);
      xyz.push(p.x, p.y, p.z);
      p.fromBufferAttribute(normal, i).applyNormalMatrix(normals);
      n.push(p.x, p.y, p.z);
    }
    const count = index ? index.count : position.count;
    for (let i = 0; i < count; i++) indices.push(offset + (index ? index.array[i] : i));
  }
  function add(g, mat, x=0, y=0, z=0, sx=1, sy=1, sz=1, rx=0, ry=0, rz=0, parent) {
    q.setFromEuler(euler.set(rx,ry,rz));
    matrix.compose(p.set(x,y,z), q, scale.set(sx,sy,sz));
    bake(g, mat, parent);
  }
  function box(x, y, z, w, h, d, mat, ry=0, rz=0, parent) {
    add(cube, mat, x,y,z, w,h,d, 0,ry,rz, parent);
  }
  function beam(a, b, width, mat, parent, round=false) {
    p.fromArray(a);
    scale.fromArray(b).sub(p);
    const length = scale.length();
    p.addScaledVector(scale, .5);
    q.setFromUnitVectors(up, scale.normalize());
    matrix.compose(p, q, scale.set(width, length, width));
    bake(round ? cylinder : cube, mat, parent);
  }
  function finish(cast=true) {
    for (const [material, {xyz,n,indices}] of batches) {
      const g = new T.BufferGeometry();
      g.setAttribute('position', new T.Float32BufferAttribute(xyz, 3));
      g.setAttribute('normal', new T.Float32BufferAttribute(n, 3));
      g.setIndex(indices);
      g.computeBoundingSphere();
      const mesh = new T.Mesh(g, material);
      mesh.castShadow = cast;
      mesh.receiveShadow = true;
      target.add(mesh);
    }
    batches.clear();
  }
  return {cube, cylinder, add, box, beam, finish};
}
