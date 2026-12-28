import { ImprovedNoise } from 'three/addons/math/ImprovedNoise.js';
import { BufferGeometry, DoubleSide, Float32BufferAttribute, MathUtils, Mesh, ShaderMaterial } from 'three';

export function makeBasin(u) {
  const noise = new ImprovedNoise();
  const positions = [], bands = [], idx = [];
  const az = 0.25826, c = Math.cos(az), s = Math.sin(az);
  const shapes = [
    [127, 1048, 15, 0.024, 0.18, [
      [-0.32, 0.47],
      [-0.14, 0.3],
      [0.026, 0.304],
      [0.095, 0.215],
      [0.117, 0.224],
      [0.164, 0.328],
      [0.205, 0.356],
      [0.287, 0.421],
      [0.318, 0.428],
      [0.38, 0.386],
      [0.414, 0.352],
      [0.431, 0.329],
      [0.457, 0.325],
      [0.49, 0.39],
      [0.51, 0.414],
      [0.529, 0.403],
      [0.579, 0.446],
      [0.623, 0.44],
      [0.663, 0.459],
      [0.698, 0.458],
      [0.728, 0.429],
      [0.752, 0.428],
      [0.783, 0.448],
      [0.815, 0.415],
      [0.847, 0.408],
      [0.899, 0.305],
      [0.934, 0.318],
      [0.944, 0.261],
      [0.984, 0.266],
      [1.093, 0.227],
      [1.31, 0.419]
    ]],
    [94, 1e3, 22, 0.033, 0.234, [
      [-0.25, 0.476],
      [-0.066, 0.22],
      [0.032, 0.262],
      [0.055, 0.271],
      [0.068, 0.248],
      [0.084, 0.235],
      [0.148, 0.415],
      [0.177, 0.435],
      [0.199, 0.502],
      [0.254, 0.497],
      [0.317, 0.551],
      [0.388, 0.462],
      [0.408, 0.429],
      [0.45, 0.462],
      [0.5, 0.536],
      [0.568, 0.555],
      [0.634, 0.51],
      [0.659, 0.523],
      [0.729, 0.584],
      [0.789, 0.523],
      [0.842, 0.487],
      [0.889, 0.411],
      [0.917, 0.406],
      [0.938, 0.323],
      [0.982, 0.268],
      [1.005, 0.241],
      [1.065, 0.218],
      [1.23, 0.331]
    ]],
    [68, 916, 21, 0.021, 0.199, [
      [-0.22, 0.264],
      [-0.03, 0.408],
      [0.042, 0.449],
      [0.108, 0.365],
      [0.13, 0.415],
      [0.149, 0.443],
      [0.205, 0.51],
      [0.258, 0.544],
      [0.292, 0.596],
      [0.35, 0.606],
      [0.404, 0.638],
      [0.438, 0.596],
      [0.478, 0.538],
      [0.513, 0.558],
      [0.53, 0.601],
      [0.59, 0.657],
      [0.637, 0.7],
      [0.688, 0.646],
      [0.759, 0.579],
      [0.791, 0.551],
      [0.804, 0.492],
      [0.827, 0.5],
      [0.878, 0.479],
      [0.914, 0.451],
      [0.95, 0.433],
      [0.976, 0.376],
      [1.043, 0.353],
      [1.17, 0.361]
    ]],
    [47, 836, 18, 0.013, 0.238, [
      [-0.18, 0.393],
      [-0.044, 0.354],
      [0.035, 0.461],
      [0.055, 0.472],
      [0.09, 0.539],
      [0.146, 0.568],
      [0.183, 0.605],
      [0.219, 0.595],
      [0.268, 0.626],
      [0.291, 0.615],
      [0.314, 0.638],
      [0.355, 0.647],
      [0.41, 0.703],
      [0.52, 0.81],
      [0.667, 0.774],
      [0.733, 0.691],
      [0.792, 0.639],
      [0.817, 0.598],
      [0.862, 0.583],
      [0.892, 0.523],
      [0.925, 0.476],
      [0.956, 0.462],
      [0.99, 0.419],
      [1.17, 0.425]
    ]],
    [30, 732, 16, 9e-3, 0.179, [
      [-0.086, 0.468],
      [9e-3, 0.57],
      [0.052, 0.615],
      [0.078, 0.637],
      [0.122, 0.64],
      [0.156, 0.668],
      [0.203, 0.694],
      [0.28, 0.787],
      [0.792, 0.861],
      [0.826, 0.711],
      [0.884, 0.671],
      [0.922, 0.663],
      [0.957, 0.61],
      [0.984, 0.596],
      [1.081, 0.497]
    ]]
  ];
  let seed = 38891;
  const rnd = () => (seed = Math.imul(seed, 1664525) + 1013904223 >>> 0) / 4294967296;
  function vertex2(x, y, z, k, v, plant) {
    positions.push(2.735 + c * x - s * z, y, 17.58 - s * x - c * z);
    bands.push(k, v, plant);
  }
  function pine(x, y, z, h, k, v) {
    const lean = (rnd() - 0.5) * 0.31;
    const wedge = (a, b, span, off) => {
      const j = positions.length / 3;
      const l = x + (lean * a + off) * h;
      vertex2(l - span * h, a * h + y, z, k, v, 0.71);
      vertex2(l + span * h, (a + 0.039 * rnd()) * h + y, z, k, v, 0.67);
      vertex2(x + (lean * b + off * 0.28) * h, b * h + y, z - 0.028 * h, k, v, 0.89);
      idx.push(j, j + 1, j + 2);
    };
    wedge(-0.28, 1, 0.038, 0);
    const fat = 0.092 + 0.151 * rnd();
    for (let t = 0; t < 6; t++) {
      const a = 0.092 + 0.124 * t + 0.059 * rnd();
      wedge(a, Math.min(1, a + 0.22 + rnd() * 0.24), fat * (1 - 0.127 * t) * (0.61 + rnd() * 0.452), fat * (rnd() - 0.5) * 0.59);
    }
  }
  for (let i = 0; i < shapes.length; i++) {
    const [L, N, M, relief, span, key] = shapes[i];
    const edge = key.at(-1)[0] - key[0][0];
    const f = (x, z = 0) => noise.noise(x + 4.51, 18.12 + i * 7.461, z + 0.392);
    const top = (x) => {
      let a = 0;
      while (a < key.length - 2 && key[a + 1][0] < x) a++;
      const [u2, l] = key[a], [v, r] = key[a + 1];
      const d = MathUtils.clamp((x - u2) / (v - u2), 0, 1);
      return l + (r - l) * d * (1 + 0.38 * (1 - d) * (2 * d - 1));
    };
    const k = i / 4, start2 = positions.length / 3, trees = [];
    for (let h = 0; h <= N; h++) {
      const x = key[0][0] + edge * h / N;
      const run = f(x * 6.7, 2), cut = f(25 * x, 7.6), fold = f(59 * x, 3);
      const warp = x + 0.013 * run + 61e-4 * cut;
      const roof = top(warp) - relief * (1.29 * f(26 * warp) + 0.68 * fold + 0.47 * f(114 * x, 4) + 0.227 * f(229 * x, 1) + 0.166 * f(434 * x, 4));
      const height = 1.93 + (0.616 - roof) * L * 0.674;
      const depth = L * (1 + 0.078 * run + 0.024 * cut + 0.012 * fold);
      const fan = span * L * (1 + 0.146 * cut + 0.17 * f(x * 14.2));
      for (let j = 0; j <= M; j++) {
        const a = j / M, b = 1 - a;
        const stream = warp + (0.071 * f(9.15 * x, 4) + 88e-4 * cut) * b;
        const nose = f(43 * stream + run, 2.46 * a), wall = f(98 * stream + 2 * nose, 3.4 * a + 5);
        const foot = f(169 * x - 1.8 * b, 9 * a + cut);
        const slope2 = 0.84 + 0.4 * f(7 * x, 6) + 0.18 * nose;
        const profile = 1 - Math.pow(b, slope2);
        const hscale = MathUtils.smoothstep(height, -0.71, 1.54);
        const erosion = relief * L * (0.37 * nose + 0.19 * wall + 0.11 * foot + 0.053 * f(301 * x, 19 * a));
        const y = -0.84 + profile * (height + 0.84) + erosion * hscale * a;
        const z = depth - b * fan + (nose * 0.42 + wall * 0.19 + foot * 0.088) * relief * L;
        const w = (x - 0.5) * 1.193 * (L - 0.54 * (L - z)) + (i === 0 ? 1 : 0.64) * L * (0.014 * cut + 8e-3 * run) * b * b;
        vertex2(w, y, z, k, a, 0);
        if (h < N && j < M && height > -1.14 && x > -0.14) {
          const pt = start2 + h * (M + 1) + j, o = pt + M + 1;
          idx.push(pt, o, pt + 1, o, o + 1, pt + 1);
        }
        if (i >= 2 && y > 2e-3 && (j === M || rnd() < 0.3) && rnd() < 0.57 + 0.57 * cut + 0.16 * wall) {
          const tall = (0.042 + 0.179 * rnd() ** 1.97) * (i === 4 ? 1.29 : 1) * (1 + 0.41 * nose);
          trees.push([w, y, z, tall, k, a]);
          if (j === M || rnd() < 0.32) trees.push([w + L * 13e-4, y, z, tall * (0.58 + rnd() * 0.52), k, a]);
        }
      }
    }
    for (const p of trees) pine(...p);
  }
  for (let a = 0, b = idx.length - 3; a < b; a += 3, b -= 3) {
    for (let j = 0; j < 3; j++) {
      const t = idx[a + j];
      idx[a + j] = idx[b + j];
      idx[b + j] = t;
    }
  }
  const g = new BufferGeometry();
  g.setAttribute("position", new Float32BufferAttribute(positions, 3));
  g.setAttribute("shelf", new Float32BufferAttribute(bands, 3));
  g.setIndex(idx);
  g.computeVertexNormals();
  const mat = new ShaderMaterial({
    side: DoubleSide,
    depthWrite: true,
    transparent: false,
    toneMapped: false,
    uniforms: { volume: u.volume, t: u.t },
    vertexShader: `
  varying vec3 wp,n,ridge;
  attribute vec3 shelf;
  void main(){
    wp=position; n=normal;ridge=shelf;
    gl_Position=projectionMatrix*viewMatrix*vec4(wp,1.);
  }`,
    fragmentShader: `
  uniform highp sampler3D volume;
  uniform float t;
  varying vec3 wp,n,ridge;
  float noise3(vec3 p){return dot(texture(volume,p*.125).rg,vec2(.73,.27));}
  void main(){
    float k=ridge.x;
    vec3 eye=normalize(wp-vec3(2.735,1.93,17.58));
    vec3 sun=normalize(vec3(.058,.225,-1.));
    float dieoff=length(eye-sun);
    float east=exp(-dieoff*dieoff*4.6);
    vec3 norm=normalize(n+.00001);
    vec3 tilted=wp+vec3(.387,-.13,.091)*wp.y;
    vec3 rock=tilted*vec3(.691,.39,.73);
    float slab=noise3(rock*.48);
    rock+=.827*vec3(slab,.5,slab);
    vec3 terrace=wp*vec3(.92,1.67,.913)+vec3(.4*slab,.31*wp.x+slab,.4*slab);
    float stripe=noise3(rock*vec3(2.71,1.14,2.88));
    float quartz=noise3(terrace*3.36);
    float fine=noise3(rock*22.4);
    float flake=slab*.407+.303*stripe+.169*quartz+.121*fine;
    float wall=smoothstep(.37,.711,flake+.29*(.44-norm.y));
    float mottled=noise3(rock*6.56);
    float pines=smoothstep(.344,.668,.29*slab+.36*mottled+.23*fine+.12*stripe+.23*norm.y);
    vec3 N=normalize(norm+vec3(.61*stripe-.3,.82*mottled-.416,quartz-.5)*.74);
    float slope=max(.0,dot(N,normalize(vec3(.94,.41,-.32)))+.48*(flake-.54));
    float light=slope*(.34+.89*wall)*(.17+.83*ridge.y);
    float cap=exp(-max(0.,1.-ridge.y)*18.);
    float forest=pines*(.85+.14*mottled)*(1.-.81*wall);
    vec3 evergreen=vec3(.003,.017,.014)*(.39+flake);
    vec3 stone=mix(vec3(.008,.021,.03),vec3(.072,.088,.094)*(.17+flake),wall);
    stone+=vec3(.514,.318,.147)*light*(.45+.745*east);
    stone=mix(stone,evergreen+.048*light*vec3(1.,.7,.36),forest);
    stone*=.41+.59*ridge.y;
    stone+=vec3(.174,.103,.039)*cap*(.11+light+east*.33)*stripe;
    stone=mix(stone,evergreen*.4+vec3(.036,.024,.007)*slope,step(.1,ridge.z));
    // Warm light scattered above the valley floor, blue in deep shade.
    float height=max(0.,wp.y);
    float air=1.-pow(.891,.72+11.9*(1.-k)*(1.-k));
    vec3 deep=vec3(.074,.176,.264);
    vec3 haze=mix(deep,vec3(.398,.295,.187),east*.76);
    vec3 col=mix(stone,haze,air);
    col+=vec3(.087,.097,.109)*pow(1.-k,3.);
    vec3 w=wp*vec3(.069,.64,.069)+vec3(.078*t,3.4,.034*t);
    float vapor=noise3(w*.69)*.56+noise3(w*1.81)*.27+.13*noise3(w*5.31)+.04*noise3(w*12.);
    float wisps=smoothstep(.32,.715,vapor);
    float h=height/(1.+(1.-k)*4.02);
    float layer=exp(-h*(.59+.4*k))*(.57+.58*wisps);
    float stream=exp(-abs(h-.87-1.31*vapor)*1.39);
    float bank=layer+.47*stream*wisps+.177*exp(-h*.3)*wisps;
    vec3 veil=mix(vec3(.381,.474,.54),vec3(.836,.612,.409),east);
    col=mix(col,veil,clamp(bank*(.787-.649*k),.0,.86));
    col+=vec3(.263,.123,.039)*exp(-dieoff*dieoff*19.)*(1.-.84*k);
    // Slanting sunlight reaches the low haze between the eastern ridges.
    vec2 dir=normalize(eye.xy-sun.xy);
    vec3 rays=vec3(dir*5.24,4.79+.013*(t-61.));
    float shafts=noise3(rays)*.61+noise3(rays*2.33)*.25+noise3(rays*5.4)*.14;
    float shaft=smoothstep(.424,.627,shafts);
    float sunlit=(.14+shaft)*east*east*max(0.,.84-k)*smoothstep(.009,.104,sun.y-eye.y);
    col+=vec3(.141,.086,.026)*sunlit;
    gl_FragColor=vec4(col,1.);
  }`
  });
  const basin = new Mesh(g, mat);
  basin.name = "雨霁 · 远岫";
  return basin;
}
