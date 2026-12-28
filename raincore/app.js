(() => {
  // atlas.js
  var T = GalleryEngine;
  var seed = 761341;
  function rand() {
    seed = Math.imul(seed, 1664525) + 1013904223 >>> 0;
    return seed / 4294967296;
  }
  function pick(array) {
    return array[Math.floor(rand() * array.length)];
  }
  function canvas(w, h) {
    const c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    return c;
  }
  function texture(c, srgb = true) {
    const t = new T.CanvasTexture(c);
    if (srgb) t.colorSpace = T.SRGBColorSpace;
    t.anisotropy = 4;
    return t;
  }
  var palettes = [["#162938", "#406677", "#80c7d2", "#f3cd91"], ["#27263c", "#505572", "#9799bc", "#f5b08f"], ["#142731", "#325664", "#75bac4", "#ffce87"], ["#322a32", "#665254", "#c68976", "#ffdfb2"], ["#13232e", "#364859", "#7d9fb5", "#ffbd73"]];
  function facadeAtlas() {
    const tile = 256, c = canvas(2048, 2048), g = c.getContext("2d");
    for (let k = 0; k < 64; k++) {
      const pal = pick(palettes), cols = 5 + Math.floor(rand() * 8), rows = 10 + Math.floor(rand() * 17), cw = tile / cols, ch = tile / rows, vert2 = k % 4 === 0;
      g.save();
      g.translate(k % 8 * tile, Math.floor(k / 8) * tile);
      g.beginPath();
      g.rect(0, 0, tile, tile);
      g.clip();
      g.fillStyle = pal[0];
      g.fillRect(0, 0, tile, tile);
      for (let j = 0; j < rows; j++) for (let i = 0; i < cols; i++) {
        const t = rand(), x = i * cw + 2, y = j * ch + 2, w = cw * (vert2 ? 0.53 : 0.83), h = ch * (k % 3 === 0 ? 0.42 : 0.63);
        g.fillStyle = t < 0.27 ? pal[0] : t < 0.72 ? pal[1] : t < 0.91 ? pal[2] : pal[3];
        g.globalAlpha = 0.57 + rand() * 0.43;
        g.fillRect(x, y, w, h);
        g.globalAlpha = 1;
        g.fillStyle = "#121e29";
        g.fillRect(x + w * 0.62, y, 1.7, h);
        if (rand() > 0.7) {
          g.fillStyle = "#252d36";
          g.fillRect(x, y + h * 0.6, w, 1.7);
        }
        g.fillStyle = "#758489";
        g.globalAlpha = 0.25;
        g.fillRect(i * cw, j * ch + ch - 2, cw, 1.2);
        g.globalAlpha = 1;
      }
      for (let i = 0; i < cols; i += k % 2 ? 4 : 3) {
        g.fillStyle = "#091a24";
        g.fillRect(i * cw - 2, 0, 4, tile);
        g.fillStyle = "#567079";
        g.fillRect(i * cw, 0, 1.1, tile);
      }
      for (let i = 0; i < rows; i += 5) {
        g.fillStyle = "#0e1b23";
        g.fillRect(0, i * ch - 1, tile, 2);
        g.fillStyle = "#50616b";
        g.fillRect(0, i * ch + 1, tile, 1);
      }
      g.restore();
    }
    return texture(c);
  }
  var signInfo = [
    ["海月", "AQUA / 09", "#6cf8ed", "#092f3f"],
    ["夜行", "NIGHTLINE", "#ff78b9", "#50133d"],
    ["ホテル", "HOTEL OBA", "#ffb25a", "#492126"],
    ["光電", "LUMEN", "#8acaff", "#152a55"],
    ["麵屋", "RAMEN 24H", "#ff7972", "#5b2226"],
    ["雨宿", "AMAYADORI", "#7dffe5", "#0b4847"],
    ["電脳", "CYBERNET", "#f692dd", "#50234f"],
    ["星際", "ASTRAL", "#83dfea", "#163f54"],
    ["東京", "TOKYO", "#ffc674", "#512c21"],
    ["光軌", "TRANSIT", "#93faff", "#184957"],
    ["霓光", "NEON LAB", "#ff84a6", "#601f3b"],
    ["深夜", "MIDNIGHT", "#f3b481", "#562b32"]
  ];
  function signAtlas() {
    const c = canvas(1536, 1024), g = c.getContext("2d");
    for (let i = 0; i < 24; i++) {
      const ix = i % 6 * 256, iy = Math.floor(i / 6) * 256, [letters, sub, col, bg] = signInfo[i % 12];
      g.save();
      g.translate(ix, iy);
      g.fillStyle = bg;
      g.fillRect(0, 0, 256, 256);
      g.fillStyle = col;
      g.strokeStyle = col;
      g.lineWidth = 3;
      g.strokeRect(8, 7, 240, 241);
      g.textAlign = "center";
      g.textBaseline = "middle";
      if (i < 12) {
        Array.from(letters).forEach((ch, j, a2) => {
          g.font = "800 " + (a2.length === 3 ? 68 : 97) + 'px "Hiragino Sans","PingFang SC",sans-serif';
          g.save();
          g.translate(128, 25 + (j + 0.5) * 194 / a2.length);
          g.scale(1.65, 1);
          g.shadowColor = col;
          g.shadowBlur = 4;
          g.fillText(ch, 0, 0);
          g.restore();
        });
        g.font = "bold 16px monospace";
        g.fillText(sub, 128, 232);
      } else {
        g.font = "bold 31px monospace";
        g.fillText(sub, 128, 44);
        g.save();
        g.translate(128, 124);
        g.scale(0.91, 1.5);
        g.font = 'bold 75px "PingFang SC",sans-serif';
        g.fillText(letters, 0, 0);
        g.restore();
        g.fillRect(33, 201, 190, 3);
        for (let v2 = 0; v2 < 26; v2++) if (rand() > 0.2) g.fillRect(33 + v2 * 7, 216, 3 + rand() * 3, 14);
      }
      g.fillStyle = "#02050940";
      for (let y = 0; y < 256; y += 5) g.fillRect(0, y, 256, 0.9);
      g.restore();
    }
    return texture(c);
  }
  function cloudTexture() {
    const c = canvas(256, 144), g = c.getContext("2d");
    for (let i = 0; i < 105; i++) {
      let a2 = rand() * Math.PI * 2, rr = Math.sqrt(rand()), x = 128 + 77 * rr * Math.cos(a2), y = 72 + 30 * rr * Math.sin(a2), rad = 15 + rand() * 27;
      const gradient = g.createRadialGradient(x, y, 0, x, y, rad);
      let l = 0.25 + 0.68 * (1 - y / 144) + rand() * 0.22;
      gradient.addColorStop(0, "rgba(" + Math.round(153 * l) + "," + Math.round(174 * l) + "," + Math.round(192 * l) + ",.34)");
      gradient.addColorStop(0.6, "rgba(" + Math.round(94 * l) + "," + Math.round(125 * l) + "," + Math.round(152 * l) + ",.21)");
      gradient.addColorStop(1, "rgba(45,68,91,0)");
      g.fillStyle = gradient;
      g.fillRect(x - rad, y - rad, rad * 2, rad * 2);
    }
    return texture(c);
  }
  function softTexture() {
    const c = canvas(128, 128), g = c.getContext("2d"), gr = g.createRadialGradient(64, 64, 0, 64, 64, 62);
    gr.addColorStop(0, "rgba(255,255,255,.78)");
    gr.addColorStop(0.24, "rgba(255,255,255,.31)");
    gr.addColorStop(0.57, "rgba(255,255,255,.085)");
    gr.addColorStop(1, "rgba(255,255,255,0)");
    g.fillStyle = gr;
    g.fillRect(0, 0, 128, 128);
    return texture(c);
  }

  // city.js
  var T2 = GalleryEngine;
  var { Reflector } = GalleryEngine;
  var R = 3.5;
  var floorY = -1.35;
  var roadR = 3.065;
  var tau = Math.PI * 2;
  var V = (x, y, z) => new T2.Vector3(x, y, z);
  var brass = "#a47852";
  var metal = "#233741";
  var lightMetal = "#52636c";
  var dk = "#152934";
  var turq = "#39d8dd";
  var pink = "#f56eae";
  var gold = "#ffbb6d";
  function cylinder(group, rt, rb, h, x, y, z, color, sides = 80, emission = false) {
    const mat = emission ? new T2.MeshBasicMaterial({ color }) : new T2.MeshStandardMaterial({ color, roughness: 0.36, metalness: 0.46 });
    const mesh = new T2.Mesh(new T2.CylinderGeometry(rt, rb, h, sides), mat);
    mesh.position.set(x, y, z);
    group.add(mesh);
    return mesh;
  }
  function batch(group) {
    const boxGeo = new T2.BoxGeometry(1, 1, 1), d2 = new T2.Object3D(), sets = [[], []];
    function box(x, y, z, w, h, l, col, bright = false, rx = 0, ry = 0, rz = 0) {
      d2.position.set(x, y, z);
      d2.scale.set(w, h, l);
      d2.rotation.set(rx, ry, rz);
      d2.updateMatrix();
      sets[bright ? 1 : 0].push([d2.matrix.clone(), col]);
    }
    function beam(a2, b2, width, col, bright = false) {
      const delta = b2.clone().sub(a2);
      d2.position.copy(a2).add(b2).multiplyScalar(0.5);
      d2.scale.set(width, delta.length(), width);
      d2.quaternion.setFromUnitVectors(V(0, 1, 0), delta.normalize());
      d2.updateMatrix();
      sets[bright ? 1 : 0].push([d2.matrix.clone(), col]);
    }
    function finish() {
      sets.forEach((s2, i) => {
        if (!s2.length) return;
        const m = i ? new T2.MeshBasicMaterial() : new T2.MeshStandardMaterial({ roughness: 0.47, metalness: 0.32 });
        const obj = new T2.InstancedMesh(boxGeo, m, s2.length);
        s2.forEach(([matrix, color], j) => {
          obj.setMatrixAt(j, matrix);
          obj.setColorAt(j, new T2.Color(color));
        });
        obj.computeBoundingSphere();
        group.add(obj);
      });
    }
    return { box, beam, finish };
  }
  function sheets(group, map, cols, rows, lit) {
    const pos = [], uv = [], index = [];
    function face(a2, b2, c, d2, tile) {
      const n = pos.length / 3;
      for (const p2 of [a2, b2, c, d2]) pos.push(...p2);
      const x = tile % cols, y = rows - 1 - Math.floor(tile / cols), p = 6e-3;
      uv.push((x + p) / cols, (y + p) / rows, (x + 1 - p) / cols, (y + p) / rows, (x + 1 - p) / cols, (y + 1 - p) / rows, (x + p) / cols, (y + 1 - p) / rows);
      index.push(n, n + 1, n + 2, n, n + 2, n + 3);
    }
    function finish() {
      const g = new T2.BufferGeometry();
      g.setAttribute("position", new T2.Float32BufferAttribute(pos, 3));
      g.setAttribute("uv", new T2.Float32BufferAttribute(uv, 2));
      g.setIndex(index);
      g.computeVertexNormals();
      const mat = lit ? new T2.MeshBasicMaterial({ map, color: new T2.Color(1.48, 1.48, 1.48), side: T2.DoubleSide }) : new T2.MeshLambertMaterial({ map, emissiveMap: map, emissive: 16777215, emissiveIntensity: 0.54, side: T2.DoubleSide });
      group.add(new T2.Mesh(g, mat));
    }
    return { face, finish };
  }
  function pedestal(scene) {
    const g = new T2.Group();
    scene.add(g);
    const levels = [[-3.65, 1.8, 1.72, 0.15, "#233038"], [-3.54, 1.88, 1.83, 0.1, "#3c4749"], [-3.475, 1.88, 1.88, 0.029, brass], [-3.405, 1.76, 1.86, 0.11, dk], [-3.3, 1.68, 1.75, 0.12, "#26343b"], [-3.21, 1.6, 1.7, 0.065, brass], [-3.16, 1.55, 1.61, 0.051, "#39484f"]];
    for (const [y, a2, b3, h, col] of levels) cylinder(g, a2, b3, h, 0, y, 0, col, 128);
    const b2 = batch(g);
    for (let i = 0; i < 148; i++) {
      const a2 = i * tau / 148;
      b2.box(Math.sin(a2) * 1.816, -3.406, Math.cos(a2) * 1.816, 0.021, 0.086, 0.038, i % 6 === 0 ? brass : "#526067", false, 0, a2, 0);
    }
    for (let i = 0; i < 48; i++) {
      const a2 = i * tau / 48;
      b2.box(Math.sin(a2) * 1.82, -3.55, Math.cos(a2) * 1.82, 0.013, i % 4 === 0 ? 0.041 : 0.023, 0.016, "#bd996a", true, 0, a2, 0);
    }
    b2.finish();
  }
  function makeRoad(city) {
    const sh = T2.UniformsUtils.clone(Reflector.ReflectorShader.uniforms);
    sh.time = { value: 0 };
    sh.wet = { value: 0.8 };
    sh.slope = { value: new T2.Vector2() };
    const road = new Reflector(new T2.CircleGeometry(roadR, 144), { textureWidth: 512, textureHeight: 512, multisample: 0, clipBias: 2e-3, shader: {
      uniforms: sh,
      vertexShader: Reflector.ReflectorShader.vertexShader.replace("void main()", "varying vec2 ground; void main()").replace("vUv =", "ground = position.xy; vUv ="),
      fragmentShader: `uniform sampler2D tDiffuse;uniform float time,wet;uniform vec2 slope;varying vec2 ground;varying vec4 vUv;
 float hash(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}
 void main(){vec2 uv=vUv.xy/vUv.w,p=ground;vec2 cell=floor(p*19.0);vec2 h=vec2(hash(cell),hash(cell+5.));vec2 q=fract(p*19.)-.2-.6*h;
 float age=fract(time*(1.+h.x)+h.y),r=length(q),ripple=sin((r-age*.83)*38.)*exp(-abs(r-age*.83)*13.)*(1.-age)*wet;
 float grains=hash(floor(p*530.));float dash=sin(p.y*88.+time*1.4+p.x*14.)*.5+.5;
 vec2 off=vec2(ripple*.0025+(grains-.5)*.002,(dash-.5)*.003+ripple*.001);
 vec3 ref=texture2D(tDiffuse,uv+off).rgb*.56+texture2D(tDiffuse,uv+off+vec2(.001,.004)).rgb*.28+texture2D(tDiffuse,uv+off-vec2(.001,.004)).rgb*.16;
 float pool=clamp(.46+sin(p.x*8.+p.y*4.)*.12+sin(p.y*9.-p.x*5.)*.08+dot(slope,p)*.45,.15,1.);
 gl_FragColor=vec4(vec3(.013,.025,.034)*(grains*.35+.75)+ref*(.2+.68*pool)+vec3(.08,.14,.16)*max(0.,ripple)*.34,1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`
    } });
    road.rotation.x = -Math.PI / 2;
    road.position.y = floorY + 4e-3;
    city.add(road);
    return road;
  }
  function buildCity(city) {
    const b2 = batch(city), { box, beam } = b2;
    const walls = sheets(city, facadeAtlas(), 8, 8, false), panels = sheets(city, signAtlas(), 6, 4, true);
    const roofs = [];
    const h0 = floorY;
    cylinder(city, 3.064, 3.01, 0.115, 0, h0 - 0.062, 0, "#263640", 120);
    cylinder(city, 3.015, 2.84, 0.19, 0, h0 - 0.21, 0, "#1c2b32", 120);
    cylinder(city, 2.86, 2.71, 0.1, 0, h0 - 0.35, 0, "#4c5152", 120);
    cylinder(city, 2.7, 2.45, 0.19, 0, h0 - 0.49, 0, "#21333a", 100);
    cylinder(city, 2.46, 2.06, 0.18, 0, h0 - 0.66, 0, "#263a42", 100);
    cylinder(city, 2.07, 1.47, 0.24, 0, h0 - 0.86, 0, "#21313a", 100);
    for (let i = 0; i < 92; i++) {
      const a2 = i * tau / 92, s2 = Math.sin(a2), c = Math.cos(a2);
      box(2.986 * s2, h0 - 0.18, 2.986 * c, 0.047, 0.138, 0.058, i % 4 ? lightMetal : "#9b7355", false, 0, a2);
      if (i % 3 === 0) box(3.017 * s2, h0 - 0.143, 3.017 * c, 0.065, 0.015, 0.023, i % 9 === 0 ? gold : "#78abac", true, 0, a2);
    }
    for (let i = 0; i < 36; i++) {
      const a2 = i * tau / 36;
      beam(V(Math.sin(a2) * 2.83, h0 - 0.29, Math.cos(a2) * 2.83), V(Math.sin(a2) * 1.6, h0 - 0.96, Math.cos(a2) * 1.6), 0.042, "#495b63");
    }
    const road = makeRoad(city);
    for (const lane of [-1.34, 0, 1.34]) for (let n = -13; n <= 13; n++) {
      let t = n * 0.21;
      if (Math.hypot(lane, t) > roadR - 0.12 || Math.min(...[-1.34, 0, 1.34].map((v2) => Math.abs(v2 - t))) < 0.24) continue;
      box(lane, h0 + 0.013, t, 0.014, 6e-3, 0.096, "#b6ac83");
      box(t, h0 + 0.013, lane, 0.096, 6e-3, 0.014, "#b6ac83");
    }
    for (const x of [-1.34, 0, 1.34]) for (const z of [-1.34, 0, 1.34]) for (const s2 of [-1, 1]) for (let i = -3; i <= 3; i++) {
      box(x + i * 0.043, h0 + 0.014, z + s2 * 0.255, 0.021, 7e-3, 0.1, "#9ba7a7");
      box(x + s2 * 0.255, h0 + 0.014, z + i * 0.043, 0.1, 7e-3, 0.021, "#9ba7a7");
    }
    function body(x, z, y, w, d2, h, k, accent, rib = true) {
      const l = x - w / 2, r = x + w / 2, n = z - d2 / 2, f = z + d2 / 2, t = y + h, tile = k % 64;
      walls.face([l, y, f], [r, y, f], [r, t, f], [l, t, f], tile);
      walls.face([r, y, n], [l, y, n], [l, t, n], [r, t, n], (tile + 17) % 64);
      walls.face([r, y, f], [r, y, n], [r, t, n], [r, t, f], (tile + 9) % 64);
      walls.face([l, y, n], [l, y, f], [l, t, f], [l, t, n], (tile + 26) % 64);
      box(x, t + 0.018, z, w + 0.025, 0.037, d2 + 0.025, lightMetal);
      roofs.push({ x, z, w: w / 2, d: d2 / 2, y: t + 0.04, base: y });
      if (rib) {
        for (const i of [-1, 1]) for (const j of [-1, 1]) box(x + i * w * 0.49, y + h * 0.5, z + j * d2 * 0.49, 0.033, h, 0.033, metal);
        for (let j = 0.42; j < h - 0.08; j += 0.43) box(x, y + j, z, w + 0.015, 0.027, d2 + 0.015, metal);
      }
      if (accent) box(x, t + 0.041, z + d2 * 0.5, w * 0.86, 0.012, 0.014, accent, true);
      return t + 0.04;
    }
    function sign(x, z, y, w, h, id, side = 0) {
      const u = side === 0 ? [1, 0] : side === 1 ? [0, -1] : side === 2 ? [-1, 0] : [0, 1], v2 = [-u[1], u[0]];
      box(x - v2[0] * 0.019, y, z - v2[1] * 0.019, side % 2 ? 0.048 : w + 0.027, h + 0.035, side % 2 ? w + 0.027 : 0.048, "#292c3a");
      const a2 = [x - u[0] * w / 2, y - h / 2, z - u[1] * w / 2], bb = [x + u[0] * w / 2, y - h / 2, z + u[1] * w / 2];
      panels.face(a2, bb, [bb[0], y + h / 2, bb[2]], [a2[0], y + h / 2, a2[2]], id);
    }
    function mechanical(x, z, y, w, d2) {
      for (let j = 0; j < 3; j++) {
        let xx = x + (rand() - 0.5) * w * 0.62, zz = z + (rand() - 0.5) * d2 * 0.56, sz = 0.064 + rand() * 0.07;
        box(xx, y + 0.045, zz, sz * 1.45, 0.085, sz, "#57646a");
        for (let l = -1; l <= 1; l++) box(xx + l * sz * 0.28, y + 0.091, zz, 0.011, 0.01, sz * 0.73, "#253742");
      }
      box(x - w * 0.34, y + 0.09, z - d2 * 0.36, 0.02, 0.18, 0.022, lightMetal);
    }
    function mast(x, z, y, h) {
      beam(V(x, y, z), V(x, y + h, z), 0.025, lightMetal);
      box(x, y + h * 0.77, z, 0.014, h * 0.37, 0.014, gold, true);
      box(x, y + h, z, 0.031, 0.031, 0.031, "#ff5946", true);
    }
    function sideShop(x, z, y, w, d2, k) {
      const id = k % 12;
      sign(x, z + d2 / 2 + 0.028, y + 0.135, w * 0.8, 0.145, id + 12);
      box(x, y + 0.235, z + d2 / 2 + 0.045, w * 0.94, 0.02, 0.09, signInfo[id][2], true);
    }
    const heights = [[0, 2.22, 2.52, 0], [2.31, 3.29, 2.66, 1.82], [1.52, 1.16, 1.86, 1.41], [0, 0.79, 0.99, 0]];
    let index = 0;
    for (let iz = 0; iz < 4; iz++) for (let ix = 0; ix < 4; ix++) {
      const H = heights[iz][ix];
      if (!H) continue;
      const x = (ix - 1.5) * 1.34, z = (iz - 1.5) * 1.34, y = h0 + 0.065, k = index++, w = 0.73 + rand() * 0.17, d2 = 0.68 + rand() * 0.22, col = [turq, pink, gold, "#8aaffe"][k % 4];
      box(x, h0 + 0.039, z, 1, 0.061, 1, "#36464e");
      const trunk = body(x, z, y, w, d2, H * 0.68, k * 5 + 1, col);
      sideShop(x, z, y, w, d2, k);
      const ox = ix % 2 ? 0.055 : -0.05, oz = -0.04;
      let t = body(x + ox, z + oz, trunk, w * 0.79, d2 * 0.82, H * 0.32, k * 5 + 10, col);
      if (k === 3 || k === 1 || k === 4) {
        t = body(x + ox, z + oz, t, w * 0.6, d2 * 0.61, 0.19, k * 4 + 14, col);
        for (const s2 of [-1, 1]) {
          box(x + ox + s2 * w * 0.3, t + 0.1, z + oz, 0.023, 0.22, d2 * 0.65, lightMetal);
          box(x + ox + s2 * w * 0.3, t + 0.2, z + oz, 0.028, 0.012, d2 * 0.6, col, true);
        }
        mast(x + ox, z + oz, t, k === 3 ? 0.5 : 0.34);
      } else if (k % 3 === 0) mast(x + w * 0.21, z - d2 * 0.15, t, 0.33);
      if (k === 4) {
        cylinder(city, 0.2, 0.25, 0.07, x + ox, t + 0.04, z + oz, metal, 32);
        const hologram = new T2.Group();
        hologram.position.set(x + ox, t + 0.33, z + oz);
        city.add(hologram);
        for (let ring = 0; ring < 6; ring++) {
          const pts = [];
          for (let j = 0; j <= 80; j++) {
            const a2 = tau * j / 80, r = 0.23;
            pts.push(ring < 3 ? V(Math.sin(a2) * r * Math.cos(ring * Math.PI / 3), Math.cos(a2) * r, Math.sin(a2) * r * Math.sin(ring * Math.PI / 3)) : V(Math.sin(a2) * r * (ring === 4 ? 1 : 0.84), (ring - 4) * r * 0.54, Math.cos(a2) * r * (ring === 4 ? 1 : 0.84)));
          }
          hologram.add(new T2.Line(new T2.BufferGeometry().setFromPoints(pts), new T2.LineBasicMaterial({ color: turq, transparent: true, opacity: 0.82 })));
        }
      }
      if (k === 0 || k === 2) {
        const xx = x + ox, zz = z + oz;
        cylinder(city, 0.18, 0.23, 0.12, xx, t + 0.06, zz, metal, 12);
        cylinder(city, 0.19, 0.19, 0.047, xx, t + 0.133, zz, col, 24, true);
        cylinder(city, 0.115, 0.22, 0.125, xx, t + 0.21, zz, lightMetal, 12);
        mast(xx, zz, t + 0.27, 0.29);
      }
      mechanical(x + ox, z + oz, t, w * 0.77, d2 * 0.8);
      if (k === 3 || k === 1 || k === 6) {
        for (const side of [-1, 1]) {
          box(x + side * w * 0.46, y + H * 0.33, z + d2 * 0.51, 0.021, H * 0.65, 0.019, col, true);
        }
        const front = z + d2 * 0.51;
        for (let j = 0; j < 3; j++) {
          const lo = y + H * 0.64 * j / 3, hi = lo + H * 0.64 / 3;
          beam(V(x - w * 0.43, lo, front), V(x + w * 0.43, hi, front), 0.03, lightMetal);
          beam(V(x + w * 0.43, lo, front), V(x - w * 0.43, hi, front), 0.025, lightMetal);
        }
      }
      if (k === 3) {
        for (let i = 0; i < 4; i++) box(x + ox, t - 0.045 * i, z + oz + d2 * 0.32, w * 0.52, 0.013, 0.017, gold, true);
      }
      const signId = [0, 6, 1, 2, 5, 3, 8, 10, 0, 6, 4, 9][k];
      sign(x - w * 0.33, z + d2 * 0.5 + 0.045, y + H * 0.44, 0.19 + rand() * 0.045, Math.min(1.05, H * 0.63), signId);
      sign(x + w * 0.5 + 0.024, z + d2 * 0.09, y + H * 0.42, d2 * 0.46, 0.2, 12 + (signId + 2) % 12, 1);
      sign(x + w * 0.13, z - d2 * 0.5 - 0.027, y + H * 0.45, 0.22, Math.min(0.8, H * 0.53), (signId + 5) % 12, 2);
      if (k % 3 === 0) sign(x - w * 0.5 - 0.025, z, y + H * 0.47, 0.24, H * 0.48, (signId + 1) % 12, 3);
      if (k === 2 || k === 8 || k === 5) {
        const f = z + oz + d2 * 0.416 + 0.02;
        sign(x + ox, f, trunk + H * 0.16, w * 0.64, H * 0.22, 12 + [9, 4, 7][[2, 8, 5].indexOf(k)]);
      }
      const annexX = x + (ix < 2 ? 0.38 : -0.37), annexZ = z + 0.24, ah = 0.24 + rand() * 0.38;
      const roof = body(annexX, annexZ, y, 0.25, 0.34, ah, k * 3 + 30, null, false);
      mechanical(annexX, annexZ, roof, 0.25, 0.34);
    }
    for (let i = 0; i < 28; i++) {
      let a2 = i * tau / 28 + 0.08, x = Math.sin(a2) * 2.71, z = Math.cos(a2) * 2.71;
      if (Math.min(...[-1.34, 0, 1.34].map((q) => Math.abs(q - x))) < 0.26 || Math.min(...[-1.34, 0, 1.34].map((q) => Math.abs(q - z))) < 0.26) continue;
      if (roofs.some((o) => Math.abs(x - o.x) < o.w + 0.14 && Math.abs(z - o.z) < o.d + 0.14)) continue;
      const w = 0.23 + rand() * 0.13, d2 = 0.26 + rand() * 0.14, h = 0.27 + rand() * (z < 0 ? 0.9 : 0.45);
      let top = body(x, z, h0 + 0.03, w, d2, h, i + 24, i % 3 ? pink : turq, false);
      mechanical(x, z, top, w, d2);
      sign(x, z + d2 * 0.5 + 0.013, h0 + h * 0.46, w * 0.65, h * 0.46, i % 12);
    }
    for (let i = -1; i <= 1; i++) for (let j = -1; j <= 1; j++) for (let s2 of [-1, 1]) {
      const x = i * 1.34 + s2 * 0.27, z = j * 1.34 + s2 * 0.28;
      box(x, h0 + 0.125, z, 0.017, 0.25, 0.019, lightMetal);
      box(x - s2 * 0.042, h0 + 0.253, z, 0.104, 0.015, 0.022, metal);
      box(x - s2 * 0.081, h0 + 0.246, z, 0.031, 0.012, 0.032, "#ffdfad", true);
      box(x, h0 + 0.192, z + 0.015, 0.029, 0.065, 0.023, dk);
      box(x, h0 + 0.201, z + 0.031, 0.012, 0.017, 6e-3, s2 > 0 ? "#ff6a5d" : "#81ead5", true);
    }
    for (const [x, z, y, len] of [[0, -0.67, h0 + 1.25, 0.64], [1.34, -0.67, h0 + 0.93, 0.7], [-1.34, 0.67, h0 + 0.61, 0.62]]) {
      box(x, y, z, len, 0.055, 0.17, metal);
      for (const s2 of [-1, 1]) {
        box(x, y + 0.09, z + s2 * 0.091, len, 0.018, 0.014, "#7eb4b8", true);
        for (let j = 0; j < 5; j++) box(x + (j / 4 - 0.5) * len, y + 0.05, z + s2 * 0.09, 0.012, 0.09, 0.012, metal);
      }
    }
    const anchor = V(-0.63, h0 + 1.11, 2.29);
    box(anchor.x, anchor.y, 2.19, 0.029, 0.03, 0.24, metal);
    b2.finish();
    walls.finish();
    panels.finish();
    return { road, roofs, anchor };
  }

  // cargo.js
  var T3 = GalleryEngine;
  function looseCargo(city, buildings) {
    const locations = [[-0.19, 0.72], [0.19, 1.83], [-0.92, 1.16], [1.16, -0.46], [-1.53, 0.32], [0.48, -1.51]];
    const pods = [], delta = new T3.Vector3(), nearest = new T3.Vector3(), spin = new T3.Vector3();
    const hull = new T3.IcosahedronGeometry(1, 1), belt = new T3.TorusGeometry(0.9, 0.078, 6, 28);
    locations.forEach(([x, z], i) => {
      const r = i % 3 === 0 ? 0.077 : 0.056, o = new T3.Group();
      const col = ["#e6ac65", "#72949f", "#94adb0"][i % 3], body = new T3.Mesh(hull, new T3.MeshStandardMaterial({ color: col, metalness: 0.43, roughness: 0.37, flatShading: true }));
      o.add(body);
      const stripe = new T3.Mesh(belt, new T3.MeshBasicMaterial({ color: i % 2 ? "#75f1f2" : "#ffb564" }));
      stripe.rotation.y = 0.54;
      o.add(stripe);
      o.scale.setScalar(r);
      o.position.set(x, floorY + r + 9e-3, z);
      city.add(o);
      pods.push({ o, r, v: new T3.Vector3() });
    });
    function collide(pod, n, depth) {
      const { v: v2, o } = pod;
      if (depth <= 0) return;
      o.position.addScaledVector(n, depth);
      const approach = v2.dot(n);
      if (approach < 0) v2.addScaledVector(n, -1.16 * approach);
      v2.multiplyScalar(0.986);
      spin.crossVectors(n, v2);
      let sp = spin.length();
      if (sp > 3e-3) o.rotateOnWorldAxis(spin.multiplyScalar(1 / sp), Math.min(0.19, sp / (120 * pod.r)));
    }
    let acc = 0;
    const h = 1 / 100;
    return function(dt, g) {
      acc = Math.min(0.075, acc + dt);
      while (acc >= h) {
        acc -= h;
        for (const pod of pods) {
          const { r, o, v: v2 } = pod, p = o.position;
          v2.addScaledVector(g, h * 3.5);
          v2.multiplyScalar(0.999);
          p.addScaledVector(v2, h);
          const radial = Math.hypot(p.x, p.z), dy = p.y - floorY;
          if (radial < roadR && dy < r + 0.011 && dy > -0.1) collide(pod, delta.set(0, 1, 0), r + 0.011 - dy);
          else if (radial < roadR && dy <= -0.1 && dy > -0.24 - r) collide(pod, delta.set(0, -1, 0), dy + 0.24 + r);
          else if (radial >= roadR && radial < roadR + r && dy < 3e-3 && dy > -0.24) collide(pod, delta.set(p.x / radial, 0, p.z / radial), roadR + r - radial);
          for (const box of buildings) {
            if (Math.abs(p.x - box.x) > box.w + r || Math.abs(p.z - box.z) > box.d + r || p.y > box.y + r || p.y < box.base - r) continue;
            nearest.set(T3.MathUtils.clamp(p.x, box.x - box.w, box.x + box.w), T3.MathUtils.clamp(p.y, box.base, box.y), T3.MathUtils.clamp(p.z, box.z - box.d, box.z + box.d));
            delta.subVectors(p, nearest);
            let len2 = delta.length();
            if (len2 > 1e-5 && len2 < r) collide(pod, delta.multiplyScalar(1 / len2), r - len2);
          }
          const len = p.length(), limit = R - r - 0.025;
          if (len > limit) collide(pod, delta.copy(p).multiplyScalar(-1 / len), len - limit);
        }
      }
    };
  }

  // traffic.js
  var T4 = GalleryEngine;
  var bgeo = new T4.BoxGeometry(1, 1, 1);
  var d = new T4.Object3D();
  var up = new T4.Vector3(0, 1, 0);
  function route(l, r, n, f, rev) {
    const points = [[l, n], [r, n], [r, f], [l, f]];
    if (rev) points.reverse();
    const corners = points.map(([x, z]) => new T4.Vector3(x, floorY + 0.023, z)), path = new T4.CurvePath(), offset = 0.14;
    const before = [], after = [];
    corners.forEach((q, i) => {
      before.push(q.clone().addScaledVector(corners[(i + 3) % 4].clone().sub(q).normalize(), offset));
      after.push(q.clone().addScaledVector(corners[(i + 1) % 4].clone().sub(q).normalize(), offset));
    });
    corners.forEach((q, i) => {
      path.add(new T4.QuadraticBezierCurve3(before[i], q, after[i]));
      path.add(new T4.LineCurve3(after[i], before[(i + 1) % 4]));
    });
    return path.getSpacedPoints(400);
  }
  function traffic(city, soft) {
    const paths = [route(-1.43, 1.43, -1.43, 1.43, false), route(-1.25, 1.25, -1.25, 1.25, true), route(0.085, 1.255, 0.085, 1.255, true), route(-1.255, -0.085, -1.255, -0.085, true), route(-1.425, 0.085, 0.085, 1.425, false)];
    const cars = [], pieces = [[], []], poolColors = ["#cb7852", "#427a84", "#697b9b", "#b5a38a", "#594965", "#314b5b"];
    paths.forEach((path, ip) => {
      const n = ip < 2 ? 5 : 3;
      for (let j = 0; j < n; j++) {
        let part = function(x, y, z, w, h, l, color2, em = false) {
          d.position.set(x, y, z);
          d.rotation.set(0, 0, 0);
          d.scale.set(w, h, l);
          d.updateMatrix();
          pieces[em ? 1 : 0].push({ car, mat: d.matrix.clone(), color: color2 });
        };
        const car = { path, phase: (j + rand() * 0.13) / n, speed: (ip < 2 ? 0.039 : 0.067) * (ip === 1 ? 0.86 : 1), matrix: new T4.Matrix4() };
        cars.push(car);
        const color = pick(poolColors), long = rand() > 0.78;
        part(0, 0.037, 0, 0.091, 0.049, long ? 0.224 : 0.187, color);
        part(0, 0.072, -8e-3, 0.075, 0.036, long ? 0.12 : 0.093, "#263f50");
        part(0, 0.093, -0.016, 0.061, 9e-3, 0.062, color);
        part(0, 0.034, 0.09, 0.079, 0.017, 0.01, "#617a84");
        for (const s2 of [-1, 1]) {
          part(s2 * 0.033, 0.048, 0.095, 0.02, 0.015, 9e-3, "#d3f9ff", true);
          part(s2 * 0.032, 0.048, -0.094, 0.024, 0.016, 8e-3, "#ff555e", true);
          for (const z of [-0.057, 0.061]) part(s2 * 0.046, 0.023, z, 0.014, 0.037, 0.034, "#13212a");
        }
        if (j % 3 === 0) part(0, 0.104, -8e-3, 0.025, 0.016, 0.029, "#ffbb60", true);
      }
    });
    const matrices = new T4.Matrix4(), meshes = pieces.map((set, i) => {
      const mesh = new T4.InstancedMesh(bgeo, i ? new T4.MeshBasicMaterial() : new T4.MeshStandardMaterial({ metalness: 0.3, roughness: 0.27 }), set.length);
      set.forEach((p, j) => mesh.setColorAt(j, new T4.Color(p.color)));
      mesh.frustumCulled = false;
      mesh.instanceMatrix.setUsage(T4.DynamicDrawUsage);
      city.add(mesh);
      return mesh;
    });
    const spills = new T4.InstancedMesh(new T4.PlaneGeometry(1, 1), new T4.MeshBasicMaterial({ map: soft, transparent: true, depthWrite: false, blending: T4.AdditiveBlending }), cars.length * 2);
    spills.frustumCulled = false;
    spills.renderOrder = 1;
    city.add(spills);
    const spread = [];
    for (const front of [true, false]) {
      d.position.set(0, 2e-3, front ? 0.167 : -0.122);
      d.rotation.set(-Math.PI / 2, 0, 0);
      d.scale.set(front ? 0.095 : 0.092, front ? 0.26 : 0.125, 1);
      d.updateMatrix();
      spread.push(d.matrix.clone());
    }
    cars.forEach((c, i) => {
      spills.setColorAt(i * 2, new T4.Color("#a9dce0"));
      spills.setColorAt(i * 2 + 1, new T4.Color("#e74658"));
    });
    const pt = new T4.Vector3(), dir = new T4.Vector3(), q = new T4.Quaternion(), sz = new T4.Vector3(1, 1, 1);
    return function(dt) {
      for (const [i, c] of cars.entries()) {
        c.phase = (c.phase + c.speed * dt) % 1;
        const p = c.phase * 400, idx = Math.floor(p), v2 = c.path[idx], next = c.path[idx + 1];
        pt.lerpVectors(v2, next, p - idx);
        dir.subVectors(next, v2);
        q.setFromAxisAngle(up, Math.atan2(dir.x, dir.z));
        c.matrix.compose(pt, q, sz);
        for (let s2 = 0; s2 < 2; s2++) spills.setMatrixAt(i * 2 + s2, matrices.multiplyMatrices(c.matrix, spread[s2]));
      }
      spills.instanceMatrix.needsUpdate = true;
      pieces.forEach((set, i) => {
        set.forEach((p, j) => meshes[i].setMatrixAt(j, matrices.multiplyMatrices(p.car.matrix, p.mat)));
        meshes[i].instanceMatrix.needsUpdate = true;
      });
    };
  }

  // weather.js
  var T5 = GalleryEngine;
  var up2 = new T5.Vector3(0, 1, 0);
  var v = new T5.Vector3();
  var a = new T5.Vector3();
  var b = new T5.Vector3();
  var s = new T5.Vector3();
  var tmp = new T5.Vector3();
  var quat = new T5.Quaternion();
  function weather(city, colliders, anchor) {
    const maxRain = 1600, pos = new Float32Array(maxRain * 6), colors = new Float32Array(maxRain * 6), drops = [];
    const rainGeo = new T5.BufferGeometry(), rainPos = new T5.BufferAttribute(pos, 3).setUsage(T5.DynamicDrawUsage);
    rainGeo.setAttribute("position", rainPos);
    rainGeo.setAttribute("color", new T5.BufferAttribute(colors, 3));
    for (let i = 0; i < maxRain; i++) {
      let blue = 0.36 + rand() * 0.58;
      colors.set([blue * 0.19, blue * 0.34, blue * 0.46, blue * 0.03, blue * 0.07, blue * 0.11], i * 6);
      drops.push({ p: new T5.Vector3(), v: new T5.Vector3(), speed: 2.8 + rand() * 2.2, len: 0.042 + rand() * 0.095 });
    }
    const lines = new T5.LineSegments(rainGeo, new T5.LineBasicMaterial({ vertexColors: true, transparent: true, opacity: 0.56, blending: T5.AdditiveBlending, depthWrite: false }));
    lines.frustumCulled = false;
    lines.renderOrder = 4;
    city.add(lines);
    function seed2(d2, initial = false) {
      const x = (rand() - 0.5) * 2, z = (rand() - 0.5) * 2, az = rand() * Math.PI * 2, rr = Math.sqrt(rand()) * (R - 0.1) * 0.96;
      const height = Math.sqrt((R - 0.095) ** 2 - rr ** 2);
      d2.p.copy(a).multiplyScalar(rr * Math.cos(az)).addScaledVector(b, rr * Math.sin(az)).addScaledVector(s, initial ? (rand() * 2 - 1) * height : height * (0.84 + rand() * 0.15));
      d2.v.copy(s).multiplyScalar(-d2.speed);
      d2.v.x += x * 0.16;
      d2.v.z += z * 0.12;
    }
    function basis(g) {
      s.copy(g).negate();
      a.set(Math.abs(s.z) < 0.88 ? 0 : 1, 0, Math.abs(s.z) < 0.88 ? 1 : 0).cross(s).normalize();
      b.crossVectors(s, a);
    }
    basis(new T5.Vector3(0, -1, 0));
    drops.forEach((d2) => seed2(d2, true));
    const grid = /* @__PURE__ */ new Map(), cell = 0.45;
    for (const c of colliders) {
      for (let x = Math.floor((c.x - c.w) / cell); x <= Math.floor((c.x + c.w) / cell); x++) for (let z = Math.floor((c.z - c.d) / cell); z <= Math.floor((c.z + c.d) / cell); z++) {
        const key = x * 63 + z;
        if (!grid.has(key)) grid.set(key, []);
        grid.get(key).push(c);
      }
    }
    const spray = [], spPos = new Float32Array(220 * 3), spAttr = new T5.BufferAttribute(spPos, 3).setUsage(T5.DynamicDrawUsage);
    spPos.fill(-40);
    let spi = 0;
    const splashGeo = new T5.BufferGeometry();
    splashGeo.setAttribute("position", spAttr);
    const sparks = new T5.Points(splashGeo, new T5.PointsMaterial({ color: 9948115, size: 0.018, transparent: true, opacity: 0.52, depthWrite: false, blending: T5.AdditiveBlending }));
    sparks.frustumCulled = false;
    sparks.renderOrder = 5;
    city.add(sparks);
    for (let i = 0; i < 220; i++) spray.push({ p: new T5.Vector3(), v: new T5.Vector3(), life: 0 });
    function impact(d2) {
      if (rand() < 0.18) {
        const sp = spray[spi++ % spray.length];
        sp.p.copy(d2.p);
        sp.v.set((rand() - 0.5) * 0.47, rand() * 0.48 + 0.15, (rand() - 0.5) * 0.47);
        sp.life = 0.09 + rand() * 0.18;
      }
      seed2(d2);
    }
    const cloudMap = cloudTexture(), clouds = [], cloudGroup = new T5.Group();
    city.add(cloudGroup);
    for (let i = 0; i < 14; i++) {
      const theta = i * 2.399, rr = 0.3 + Math.sqrt(rand()) * 1.4, xx = Math.cos(theta) * rr, zz = Math.sin(theta) * rr, yy = 2.34 + rand() * 0.38 - (rr - 0.8) * 0.2;
      const mat = new T5.SpriteMaterial({ map: cloudMap, color: i % 4 === 0 ? 14264267 : 11061209, opacity: 0.48, transparent: true, depthWrite: false });
      mat.onBeforeCompile = (shader) => {
        shader.vertexShader = "varying vec3 mistWorld;\n" + shader.vertexShader.replace("gl_Position = projectionMatrix * mvPosition;", "mistWorld = (inverse(viewMatrix) * mvPosition).xyz; gl_Position = projectionMatrix * mvPosition;");
        shader.fragmentShader = "varying vec3 mistWorld;\n" + shader.fragmentShader.replace("#include <alphamap_fragment>", "#include <alphamap_fragment>\n diffuseColor.a *= 1.0-smoothstep(3.32,3.47,length(mistWorld));");
      };
      const sp = new T5.Sprite(mat);
      const width = 1.09 + rand() * 0.76;
      sp.scale.set(width, width * 0.52, 1);
      sp.position.set(xx, yy, zz);
      sp.renderOrder = 2;
      sp.userData = { xx, zz, yy, theta };
      cloudGroup.add(sp);
      clouds.push(sp);
    }
    const bevel = new T5.Group();
    city.add(bevel);
    bevel.position.copy(anchor);
    const cable = new T5.Mesh(new T5.CylinderGeometry(9e-3, 9e-3, 0.31, 7), new T5.MeshStandardMaterial({ color: 10726320 }));
    cable.position.y = -0.155;
    bevel.add(cable);
    const lamp = new T5.Mesh(new T5.SphereGeometry(0.085, 14, 9), new T5.MeshBasicMaterial({ color: new T5.Color(1.45, 0.34, 0.105) }));
    lamp.scale.set(0.79, 1, 0.79);
    lamp.position.y = -0.36;
    bevel.add(lamp);
    for (const y of [-0.298, -0.414]) {
      const ring = new T5.Mesh(new T5.CylinderGeometry(0.052, 0.052, 0.016, 12), new T5.MeshStandardMaterial({ color: 4337970 }));
      ring.position.y = y;
      bevel.add(ring);
    }
    const pend = new T5.Vector3(0, -1, 0), omega = new T5.Vector3(), down = new T5.Vector3(0, -1, 0);
    const pool = new T5.Group();
    city.add(pool);
    const capY = -R + 0.23;
    const ringR = Math.sqrt((R - 0.018) ** 2 - capY ** 2);
    const water = new T5.Mesh(new T5.CircleGeometry(ringR, 100), new T5.MeshPhysicalMaterial({ color: 4031112, roughness: 0.17, metalness: 0.41, transparent: true, opacity: 0.59, side: T5.DoubleSide, depthWrite: false }));
    water.position.y = capY;
    water.rotation.x = -Math.PI / 2;
    water.renderOrder = 2;
    pool.add(water);
    for (let j = 0; j < 2; j++) {
      const rim = new T5.Mesh(new T5.TorusGeometry(ringR - j * 0.035, 9e-3 - j * 3e-3, 5, 100), new T5.MeshBasicMaterial({ color: j ? "#557e87" : "#8fc5c9", transparent: true, opacity: j ? 0.24 : 0.46 }));
      rim.rotation.x = Math.PI / 2;
      rim.position.y = capY + 5e-3;
      pool.add(rim);
    }
    const N = 265, beads = [];
    const beadsMesh = new T5.InstancedMesh(new T5.SphereGeometry(1, 7, 5), new T5.MeshStandardMaterial({ color: "#a7c9cc", metalness: 0.64, roughness: 0.18, transparent: true, opacity: 0.6, depthWrite: false }), N);
    const tr = new T5.Object3D();
    beadsMesh.frustumCulled = false;
    beadsMesh.renderOrder = 6;
    city.add(beadsMesh);
    function scatter(o) {
      o.n.set(rand() * 2 - 1, rand() * 2 - 1, rand() * 2 - 1);
      if (o.n.lengthSq() < 1e-5) o.n.y = 1;
      o.n.normalize();
      o.age = 1 + rand() * 18;
    }
    for (let i = 0; i < N; i++) {
      const o = { n: new T5.Vector3(), size: 3e-3 + rand() ** 3 * 0.018, speed: 2e-3 + rand() * 0.05 };
      scatter(o);
      beads.push(o);
    }
    return function update(dt, g, level, tm) {
      basis(g);
      const n = Math.round(maxRain * level), drag = 1 - Math.exp(-dt * 4.4);
      rainGeo.setDrawRange(0, n * 2);
      for (let i = 0; i < n; i++) {
        const d2 = drops[i], p = d2.p, prev = p.y;
        v.copy(g).multiplyScalar(d2.speed);
        v.x += 0.19 * Math.sin(tm * 0.65 + p.z * 1.3);
        v.z += 0.075;
        d2.v.lerp(v, drag);
        p.addScaledVector(d2.v, dt);
        const rad = p.x * p.x + p.z * p.z;
        let hit = false;
        if (p.y < floorY + 0.025 && prev >= floorY - 6e-3 && rad < roadR * roadR) hit = true;
        if (!hit) {
          const near = grid.get(Math.floor(p.x / cell) * 63 + Math.floor(p.z / cell));
          if (near) for (const c of near) {
            if (p.y < c.y && p.y > c.base && Math.abs(p.x - c.x) < c.w && Math.abs(p.z - c.z) < c.d) {
              hit = true;
              break;
            }
          }
        }
        if (hit) impact(d2);
        else if (rad + p.y * p.y > (R - 0.045) ** 2) seed2(d2);
        const j = i * 6;
        pos[j] = p.x;
        pos[j + 1] = p.y;
        pos[j + 2] = p.z;
        tmp.copy(d2.v).normalize().multiplyScalar(-d2.len);
        if (tmp.add(p).lengthSq() > (R - 0.026) ** 2) tmp.copy(p);
        pos[j + 3] = tmp.x;
        pos[j + 4] = tmp.y;
        pos[j + 5] = tmp.z;
      }
      rainPos.needsUpdate = true;
      for (let i = 0; i < spray.length; i++) {
        const sp = spray[i];
        if (sp.life > 0) {
          sp.life -= dt;
          sp.v.addScaledVector(g, dt * 2.1);
          sp.p.addScaledVector(sp.v, dt);
          sp.p.toArray(spPos, i * 3);
        } else spPos[i * 3 + 1] = -40;
      }
      spAttr.needsUpdate = true;
      quat.setFromUnitVectors(up2, s);
      cloudGroup.quaternion.rotateTowards(quat, 0.59 * dt);
      pool.quaternion.rotateTowards(quat, 2.48 * dt);
      for (const cloud of clouds) {
        const { xx, zz, yy, theta } = cloud.userData;
        cloud.position.set(xx + Math.sin(tm * 0.16 + theta) * 0.14, yy + Math.sin(tm * 0.11 + theta) * 0.055, zz + Math.cos(tm * 0.13 + theta) * 0.11);
        cloud.material.opacity = 0.31 + level * 0.24;
      }
      omega.addScaledVector(tmp.copy(g).addScaledVector(pend, -g.dot(pend)), dt * 18);
      omega.multiplyScalar(Math.exp(-dt * 2.5));
      pend.addScaledVector(omega, dt).normalize();
      omega.addScaledVector(pend, -omega.dot(pend));
      bevel.quaternion.setFromUnitVectors(down, pend);
      for (let i = 0; i < N; i++) {
        const o = beads[i];
        o.age -= dt;
        tmp.copy(g).addScaledVector(o.n, -g.dot(o.n));
        o.n.addScaledVector(tmp, dt * o.speed).normalize();
        if (o.age < 0 || o.n.dot(g) > 0.985) scatter(o);
        tr.position.copy(o.n).multiplyScalar(R - 0.013);
        tr.scale.set(o.size, o.size * (1.22 + o.speed * 6), o.size * 0.8);
        tr.quaternion.setFromUnitVectors(down, g);
        tr.updateMatrix();
        beadsMesh.setMatrixAt(i, tr.matrix);
      }
      beadsMesh.instanceMatrix.needsUpdate = true;
    };
  }

  // optics.js
  var T6 = GalleryEngine;
  var vert = "varying vec2 coord;void main(){coord=uv;gl_Position=vec4(position.xy,0.,1.);}";
  var blur = `varying vec2 coord;uniform sampler2D source;uniform vec2 axis;uniform float extractLight;
vec3 light(vec2 p){vec3 c=texture2D(source,p).rgb;return c*(extractLight>.5?smoothstep(.19,.85,max(c.r,max(c.g,c.b))):1.);}
void main(){vec3 c=light(coord)*.22;for(int i=1;i<=4;i++){float f=float(i);float w=exp(-f*f*.14)*.19;c+=(light(coord+axis*f)+light(coord-axis*f))*w;}gl_FragColor=vec4(c,1.);}`;
  var composite = `varying vec2 coord;uniform sampler2D source,glow;uniform vec2 center,size;uniform float pxRadius,pixelRatio;
float hash(vec2 p){return fract(sin(dot(p,vec2(41.13,13.71)))*43758.55);}
float band(float v,float w,float feather){return 1.-smoothstep(w,w+feather,abs(v));}
vec3 bed(vec2 uv){vec2 d=(uv-center)*size/pxRadius;float k=exp(-dot(d*vec2(.75,.80),d*vec2(.75,.80))*.74);
 vec3 c=mix(vec3(.034,.050,.064),vec3(.133,.186,.205),k);c+=vec3(.032,.014,.024)*exp(-length(d-vec2(.85,-.19))*1.8);
 vec2 f=d-vec2(0.,-1.02);c+=vec3(.041,.046,.041)*exp(-f.x*f.x*.8-f.y*f.y*27.);
 vec2 st=d-vec2(0.,-1.055);c*=1.-.67*exp(-st.x*st.x*3.2-st.y*st.y*185.);
 return c;
}
vec3 sceneAt(vec2 uv,vec2 bgUV){vec4 s=texture2D(source,uv);vec3 bg=pow(bed(bgUV),vec3(2.2));return s.rgb+bg*(1.-s.a);}
void main(){vec2 uv=coord,p=(uv-center)*size/pxRadius;float rr=length(p),inside=1.-smoothstep(1.-1.35/pxRadius,1.,rr);
 float nz=sqrt(max(0.,1.-rr*rr));vec2 duv=p*pxRadius/size;float pull=.004+.031*pow(rr,4.);vec2 lensUV=uv-duv*pull*inside;
 vec3 base=sceneAt(lensUV,uv);if(inside>.01){float ca=.0027*pow(rr,6.);base.r=sceneAt(lensUV+duv*ca,uv).r;base.b=sceneAt(lensUV-duv*ca,uv).b;}
 base+=texture2D(glow,lensUV).rgb*.32;
 vec3 c=pow(max(base,vec3(0.)),vec3(1./2.2));
 vec3 n=normalize(vec3(p,nz));vec3 r=reflect(vec3(0.,0.,-1.),n);float fr=pow(1.-nz,3.);
 float angle=atan(p.y,p.x),leftArc=exp(-pow((angle-2.17)/.47,2.)),rightArc=exp(-pow((angle+.15)/.60,2.));
 float top=dot(r,normalize(vec3(-.51,.80,-.23)));
 float reflection=pow(max(0.,top),15.);
 float strip=smoothstep(.42,.69,r.y)*(1.-smoothstep(.72,.88,r.y))*smoothstep(-.94,-.62,r.x)*(1.-smoothstep(-.20,.06,r.x))*smoothstep(-.55,-.22,r.z);
 float fine=exp(-pow((rr-.966)/.0075,2.))*(leftArc*.65+rightArc*.24);
 float contour=exp(-pow((rr-.993)/.0048,2.)), fringe=exp(-pow((rr-.978)/.004,2.));
 vec3 glass=c*(1.-.078*pow(rr,3.))+vec3(.024,.055,.069)*(.23+fr*2.);
 glass+=vec3(.67,.85,.91)*(fr*.28+reflection*.13+strip*.20+fine+contour*(.33+.52*leftArc));
 glass+=vec3(.76,.56,.44)*fringe*leftArc*.52+vec3(.42,.66,.74)*exp(-pow((rr-.952)/.018,2.))*rightArc*.25;
 c=mix(c,glass,inside);float grain=(hash(floor(gl_FragCoord.xy/pixelRatio))-.5)*.015;c+=grain;gl_FragColor=vec4(c,1.);
}`;
  function optics(renderer) {
    const targetType = renderer.extensions.has("EXT_color_buffer_float") ? T6.HalfFloatType : T6.UnsignedByteType;
    const rt = new T6.WebGLRenderTarget(2, 2, { type: targetType, minFilter: T6.LinearFilter, magFilter: T6.LinearFilter, samples: 0 }), small = () => new T6.WebGLRenderTarget(2, 2, { type: targetType, depthBuffer: false }), blurA = small(), blurB = small();
    const cam = new T6.OrthographicCamera(-1, 1, 1, -1, 0, 1), screen = new T6.Scene(), geometry = new T6.PlaneGeometry(2, 2);
    const bilat = new T6.ShaderMaterial({ vertexShader: vert, fragmentShader: blur, uniforms: { source: { value: null }, axis: { value: new T6.Vector2() }, extractLight: { value: 1 } }, depthTest: false, depthWrite: false });
    const out = new T6.ShaderMaterial({ vertexShader: vert, fragmentShader: composite, depthTest: false, depthWrite: false, uniforms: { source: { value: rt.texture }, glow: { value: blurB.texture }, center: { value: new T6.Vector2() }, size: { value: new T6.Vector2() }, pxRadius: { value: 1 }, pixelRatio: { value: 1 } } });
    const quad = new T6.Mesh(geometry, bilat);
    screen.add(quad);
    let w = 1, h = 1;
    return {
      resize(width, height, dpr) {
        w = Math.round(width * dpr);
        h = Math.round(height * dpr);
        rt.setSize(w, h);
        blurA.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
        blurB.setSize(Math.max(1, w >> 2), Math.max(1, h >> 2));
        out.uniforms.size.value.set(width, height);
        out.uniforms.pixelRatio.value = dpr;
      },
      draw(scene, camera, cx, cy, radius) {
        renderer.setRenderTarget(rt);
        renderer.clear();
        renderer.render(scene, camera);
        const u = bilat.uniforms;
        quad.material = bilat;
        u.source.value = rt.texture;
        u.extractLight.value = 1;
        u.axis.value.set(3.8 / w, 0);
        renderer.setRenderTarget(blurA);
        renderer.render(screen, cam);
        u.source.value = blurA.texture;
        u.extractLight.value = 0;
        u.axis.value.set(0, 4.6 / h);
        renderer.setRenderTarget(blurB);
        renderer.render(screen, cam);
        quad.material = out;
        out.uniforms.center.value.set(cx, 1 - cy);
        out.uniforms.pxRadius.value = radius;
        renderer.setRenderTarget(null);
        renderer.render(screen, cam);
      }
    };
  }

  // app.js
  var T7 = GalleryEngine;
  var $ = (id) => document.getElementById(id);
  var stage = $("scene");
  var clamp = T7.MathUtils.clamp;
  function start() {
    const renderer = new T7.WebGLRenderer({ antialias: false, alpha: true, powerPreference: "high-performance" });
    renderer.setClearColor(0, 0);
    renderer.outputColorSpace = T7.SRGBColorSpace;
    stage.appendChild(renderer.domElement);
    const scene = new T7.Scene(), camera = new T7.PerspectiveCamera(29, 1, 0.13, 100), city = new T7.Group(), home = new T7.Quaternion().setFromAxisAngle(new T7.Vector3(0, 1, 0), -0.39);
    scene.add(city);
    city.quaternion.copy(home);
    pedestal(scene);
    scene.add(new T7.HemisphereLight("#d5e5ef", "#82758a", 1.29));
    function light(color, str, x, y, z) {
      const l = new T7.DirectionalLight(color, str);
      l.position.set(x, y, z);
      scene.add(l);
    }
    light("#d1efff", 1.75, -3, 6, 4);
    light("#ef9d8f", 1.08, 5, 1, -2);
    light("#5dbbd6", 1.1, -1, 2, -4);
    const { road, roofs, anchor } = buildCity(city), cars = traffic(city, softTexture()), rain = weather(city, roofs, anchor), post = optics(renderer);
    const cargo = looseCargo(city, roofs);
    if (!renderer.extensions.has("EXT_color_buffer_float")) road.getRenderTarget().texture.type = T7.UnsignedByteType;
    const reflCamera = road.getReflectionCamera(camera);
    reflCamera.layers.set(0);
    let sim = 0, paused = false, level = 0.78, zoom = 1, desiredZoom = 1, w = 1, h = 1, cx = 0.55, cy = 0.49, baseR = 1, radius = 1, reset = false, rest = true;
    const gravity = new T7.Vector3(0, -1, 0), inverse = new T7.Quaternion(), worldDown = new T7.Vector3(0, -1, 0), turn = new T7.Quaternion(), cameraQ = new T7.Quaternion(), axis = new T7.Vector3(), inertiaAxis = new T7.Vector3(0, 1, 0);
    let speed = 0, stamp = 0, pointers = /* @__PURE__ */ new Map(), gap = 0, prev = new T7.Vector3(), simTilt = 0;
    const pitch = 0.27, eye = new T7.Vector3(0, Math.sin(pitch), Math.cos(pitch));
    function layout() {
      w = stage.clientWidth;
      h = stage.clientHeight;
      cx = 0.5;
      cy = 0.463;
      baseR = Math.min(w * 0.46, h * 0.393);
      const dpr = Gallery.ratio(192e4);
      renderer.setPixelRatio(dpr);
      renderer.setSize(w, h, false);
      post.resize(w, h, dpr);
      project();
    }
    function project() {
      radius = baseR * zoom;
      const dist = R * Math.hypot(1, h / (2 * radius * Math.tan(T7.MathUtils.degToRad(camera.fov / 2))));
      camera.aspect = w / h;
      camera.position.copy(eye).multiplyScalar(dist);
      camera.lookAt(0, 0, 0);
      camera.setViewOffset(w, h, (0.5 - cx) * w, (0.5 - cy) * h, w, h);
      camera.updateMatrixWorld();
      cameraQ.copy(camera.quaternion);
    }
    function sphere(x, y) {
      const vx = (x - Gallery.left - w * cx) / radius, vy = (h * cy - y + Gallery.top) / radius, r = vx * vx + vy * vy;
      return new T7.Vector3(vx, vy, r < 0.5 ? Math.sqrt(1 - r) : 0.5 / Math.sqrt(r)).normalize();
    }
    function spin(ax, rad) {
      turn.setFromAxisAngle(ax, rad);
      city.quaternion.premultiply(turn).normalize();
    }
    function distance() {
      let p = [...pointers.values()];
      return Math.hypot(p[0].x - p[1].x, p[0].y - p[1].y);
    }
    stage.addEventListener("pointermove", () => {
      if (paused && pointers.size) Gallery.invalidate();
    });
    stage.addEventListener("pointerdown", (e) => {
      if (e.button !== 0 && e.pointerType === "mouse") return;
      stage.focus({ preventScroll: true });
      stage.setPointerCapture(e.pointerId);
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      stage.classList.add("dragging");
      prev = sphere(e.clientX, e.clientY);
      stamp = performance.now();
      reset = false;
      rest = false;
      speed = 0;
      if (pointers.size === 2) gap = distance();
    });
    stage.addEventListener("pointermove", (e) => {
      if (!pointers.has(e.pointerId)) return;
      pointers.set(e.pointerId, { x: e.clientX, y: e.clientY });
      if (pointers.size >= 2) {
        const next = distance();
        if (gap > 4) desiredZoom = clamp(desiredZoom * next / gap, 0.73, 1.65);
        gap = next;
        speed = 0;
        return;
      }
      const curr = sphere(e.clientX, e.clientY);
      axis.crossVectors(prev, curr);
      if (axis.lengthSq() > 1e-12) {
        const step = Math.atan2(axis.length(), clamp(prev.dot(curr), -1, 1)), elapsed = Math.max(12, performance.now() - stamp);
        axis.normalize().applyQuaternion(cameraQ);
        spin(axis, step);
        inertiaAxis.copy(axis);
        speed = clamp(0.48 * step / (elapsed / 1e3), 0, 2.4);
      }
      prev.copy(curr);
      stamp = performance.now();
    });
    function release(e) {
      if (!pointers.delete(e.pointerId)) return;
      if (pointers.size) {
        const p = [...pointers.values()][0];
        prev = sphere(p.x, p.y);
        stamp = performance.now();
        speed = 0;
      } else {
        stage.classList.remove("dragging");
        if (performance.now() - stamp > 100) speed = 0;
      }
    }
    stage.addEventListener("pointerup", release);
    stage.addEventListener("pointercancel", release);
    stage.addEventListener("lostpointercapture", release);
    stage.addEventListener("wheel", (e) => {
      e.preventDefault();
      desiredZoom = clamp(desiredZoom * Math.exp(-clamp(e.deltaY, -140, 140) * 14e-4), 0.73, 1.65);
      if (paused) {
        zoom = desiredZoom;
        project();
        Gallery.invalidate();
      }
    }, { passive: false });
    function restore() {
      if (paused) {
        city.quaternion.copy(home);
        zoom = desiredZoom = 1;
        project();
        Gallery.invalidate();
      }
      reset = true;
      speed = 0;
      desiredZoom = 1;
      rest = false;
    }
    $("reset").onclick = restore;
    const use = (id, name) => $(id).querySelector("use").setAttribute("href", "#" + name);
    $("pause").onclick = () => {
      paused = !paused;
      Gallery.play(!paused);
      $("pause").setAttribute("aria-pressed", String(paused));
      const label = paused ? "继续模拟" : "暂停模拟";
      $("pause").title = label;
      $("pause").setAttribute("aria-label", label);
      use("pause", paused ? "play" : "pause");
      $("liveText").textContent = paused ? "SIMULATION PAUSED" : "LIVE SIMULATION";
      audioVolume();
    };
    $("intensity").oninput = (e) => {
      level = Number(e.target.value) / 100;
      $("percent").value = e.target.value + "%";
      e.target.style.background = "linear-gradient(to right,#edbd7c " + e.target.value + "%,#465055 " + e.target.value + "%)";
      $("rainName").textContent = level === 0 ? "停雨" : level < 0.28 ? "小雨" : level < 0.53 ? "中雨" : level < 0.75 ? "大雨" : "暴雨";
      road.material.uniforms.wet.value = level;
      audioVolume();
    };
    stage.addEventListener("keydown", (e) => {
      if (e.key === "Home") {
        restore();
        e.preventDefault();
        return;
      }
      if (["+", "=", "-"].includes(e.key)) {
        desiredZoom = clamp(desiredZoom * (e.key === "-" ? 0.92 : 1.08), 0.73, 1.65);
        e.preventDefault();
        return;
      }
      const dirs = { ArrowUp: [1, 0, -1], ArrowDown: [1, 0, 1], ArrowLeft: [0, 1, -1], ArrowRight: [0, 1, 1] };
      if (dirs[e.key]) {
        const [x, y, k] = dirs[e.key];
        axis.set(x, y, 0).applyQuaternion(cameraQ);
        spin(axis, k * 0.105);
        rest = false;
        reset = false;
        Gallery.invalidate();
        e.preventDefault();
      }
    });
    $("full").onclick = async () => {
      try {
        if (!document.fullscreenElement) await document.documentElement.requestFullscreen();
        else await document.exitFullscreen();
      } catch {
      }
    };
    if (!document.documentElement.requestFullscreen) $("full").hidden = true;
    document.addEventListener("fullscreenchange", () => {
      const label = document.fullscreenElement ? "退出全屏" : "全屏";
      $("full").title = label;
      $("full").setAttribute("aria-label", label);
    });
    let ctx = null, gain = null, soundOn = false;
    function audioVolume() {
      if (gain) gain.gain.setTargetAtTime(soundOn && !paused ? level * 0.17 : 0, ctx.currentTime, 0.14);
    }
    $("audio").onclick = async () => {
      if (!ctx) {
        const AC = window.AudioContext || window.webkitAudioContext;
        if (!AC) return;
        ctx = new AC();
        const buf = ctx.createBuffer(1, ctx.sampleRate * 5, ctx.sampleRate), d2 = buf.getChannelData(0);
        let last = 0;
        for (let i = 0; i < d2.length; i++) {
          const w2 = Math.random() * 2 - 1;
          last = (last + 0.038 * w2) / 1.038;
          d2[i] = last * 3.5 + w2 * 0.28;
        }
        const src = ctx.createBufferSource();
        src.buffer = buf;
        src.loop = true;
        const filter = ctx.createBiquadFilter();
        filter.type = "lowpass";
        filter.frequency.value = 4500;
        gain = ctx.createGain();
        gain.gain.value = 0;
        src.connect(filter).connect(gain).connect(ctx.destination);
        src.start();
      }
      await ctx.resume();
      soundOn = !soundOn;
      audioVolume();
      use("audio", soundOn ? "sound" : "mute");
      $("audio").setAttribute("aria-pressed", String(soundOn));
      const label = soundOn ? "关闭雨声" : "开启雨声";
      $("audio").title = label;
      $("audio").setAttribute("aria-label", label);
    };
    if (matchMedia("(pointer:coarse)").matches) $("zoomHelp").textContent = "双指缩放";
    layout();
    window.addEventListener("resize", layout);
    let tele = 0;
    function frame(now, delta) {
      const dt = Math.min(delta, 0.05);
      if (reset) {
        city.quaternion.slerp(home, 1 - Math.exp(-dt * 6));
        if (city.quaternion.angleTo(home) < 2e-3) {
          city.quaternion.copy(home);
          reset = false;
        }
      } else if (!pointers.size) {
        if (speed > 2e-3) {
          spin(inertiaAxis, speed * dt);
          speed *= Math.exp(-dt * 3.8);
        } else if (rest && !paused) spin(axis.set(0, 1, 0), dt * 0.012);
      }
      if (Math.abs(zoom - desiredZoom) > 15e-5) {
        zoom = T7.MathUtils.lerp(zoom, desiredZoom, 1 - Math.exp(-dt * 12));
        project();
      }
      gravity.copy(worldDown).applyQuaternion(inverse.copy(city.quaternion).invert());
      if (!paused) {
        sim += dt;
        rain(dt, gravity, level, sim);
        cars(dt);
        cargo(dt, gravity);
        road.material.uniforms.time.value = sim;
        road.material.uniforms.slope.value.set(gravity.x, -gravity.z);
      }
      if (Gallery.visible() && (tele += dt) > 0.12) {
        simTilt = Math.round(T7.MathUtils.radToDeg(Math.acos(clamp(-gravity.y, -1, 1))));
        $("angle").textContent = simTilt + "°";
        tele = 0;
      }
      post.draw(scene, camera, cx, cy, radius);
    }
    rain(0, gravity, level, 0);
    cars(0);
    Gallery.run(frame, () => ctx);
  }
  try {
    start();
  } catch (e) {
    Gallery.fail(e);
  }
})();
