import * as THREE from 'three';
import { LineSegments2 } from 'three/addons/lines/LineSegments2.js';
import { LineMaterial } from 'three/addons/lines/LineMaterial.js';

/* ------------------------------------------------------------------ */
/*  Constants & helpers (ported from the original InfiniteCanvas scene) */
/* ------------------------------------------------------------------ */

const CHUNK_SIZE = 110;
const CHUNK_PLANES = 5;
const CAMERA_START = new THREE.Vector3(0, 0, 50);
const CAMERA_FOV = 60;
const CAMERA_NEAR = 1;
const CAMERA_FAR = 620;
const FOG_NEAR = 120;
const FOG_FAR = 480;
const ATMOSPHERE_INTENSITY = 0.85;
const CONNECTIONS_INTENSITY = 0.85;

const PALETTE = ['#2e236c', '#433d8b', '#c8acd6'];

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const lerp = (a, b, t) => a + (b - a) * t;
const rand01 = (seed) => {
  const t = 1e4 * Math.sin(9999 * seed);
  return t - Math.floor(t);
};
const chunkDist = (dx, dy, dz) =>
  Math.max(Math.abs(dx), Math.abs(dy), dz < 0 ? Math.max(0, -dz - 2) : dz);

// All chunk offsets within Chebyshev-ish distance 3
const CHUNK_OFFSETS = (() => {
  const out = [];
  for (let dx = -3; dx <= 3; dx++) {
    for (let dy = -3; dy <= 3; dy++) {
      for (let dz = -5; dz <= 3; dz++) {
        const dist = chunkDist(dx, dy, dz);
        if (dist <= 3) out.push({ dx, dy, dz, dist });
      }
    }
  }
  return out;
})();
const isInitialChunk = (o) => o.dist <= 2 && o.dz >= -2;

const hashString = (str) => {
  let h = 0;
  for (let i = 0; i < str.length; i++) h = ((h << 5) - h + str.charCodeAt(i)) | 0;
  return Math.abs(h);
};

// deterministic PRNG used for the shuffled media deck
const tv = Math.floor(1e6 * Math.random());
const mix32 = (x) => {
  let t = 0 | x;
  t ^= t >>> 16;
  t = Math.imul(t, 0x85ebca6b);
  t ^= t >>> 13;
  t = Math.imul(t, 0xc2b2ae35);
  t ^= t >>> 16;
  return t >>> 0;
};
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));

let deckCache = null;
function getDeck(mediaCount) {
  if (deckCache && deckCache.mediaCount === mediaCount) return deckCache;
  const numBuckets = Math.max(1, Math.ceil(mediaCount / 5));
  const nextCoprime = (start, mod) => {
    let n = Math.max(1, start);
    while (gcd(n, mod) !== 1) n++;
    return n;
  };
  const deck = Array.from({ length: mediaCount }, (_, i) => i);
  let seed = tv;
  for (let i = deck.length - 1; i > 0; i--) {
    seed = mix32(seed + i);
    const j = seed % (i + 1);
    [deck[i], deck[j]] = [deck[j], deck[i]];
  }
  deckCache = {
    mediaCount,
    deck,
    numBuckets,
    stepX: nextCoprime(1, numBuckets),
    stepY: nextCoprime(3, numBuckets),
    stepZ: nextCoprime(5, numBuckets),
  };
  return deckCache;
}

function mediaIndexFor(cx, cy, cz, planeIndex, mediaCount) {
  if (mediaCount <= 0) return 0;
  const { deck, numBuckets, stepX, stepY, stepZ } = getDeck(mediaCount);
  const raw = (cx * stepX + cy * stepY + cz * stepZ + tv) % numBuckets;
  const bucket = raw < 0 ? raw + numBuckets : raw;
  return deck[((bucket * 5 + planeIndex) % mediaCount + mediaCount) % mediaCount];
}

// Chunk layouts are cached in an LRU (same as original `tg` map)
const chunkLayoutCache = new Map();
function getChunkLayout(cx, cy, cz, mediaCount) {
  const key = `${cx},${cy},${cz},${mediaCount}`;
  if (chunkLayoutCache.has(key)) {
    const cached = chunkLayoutCache.get(key);
    chunkLayoutCache.delete(key);
    chunkLayoutCache.set(key, cached);
    return cached;
  }
  const base = hashString(`${cx},${cy},${cz}`);
  const items = [];
  for (let i = 0; i < CHUNK_PLANES; i++) {
    const seed = base + 1000 * i;
    const u = (k) => rand01(seed + k);
    const size = 12 + 8 * u(4);
    items.push({
      id: `${cx}-${cy}-${cz}-${i}`,
      position: new THREE.Vector3(
        CHUNK_SIZE * cx + CHUNK_SIZE * u(0),
        CHUNK_SIZE * cy + CHUNK_SIZE * u(1),
        CHUNK_SIZE * cz + CHUNK_SIZE * u(2)
      ),
      scale: new THREE.Vector3(size, size, 1),
      mediaIndex: mediaIndexFor(cx, cy, cz, i, mediaCount),
    });
  }
  chunkLayoutCache.set(key, items);
  while (chunkLayoutCache.size > 256) {
    const first = chunkLayoutCache.keys().next().value;
    chunkLayoutCache.delete(first);
  }
  return items;
}

/* ------------------------------------------------------------------ */
/*  Shared rounded-corner photo material                               */
/* ------------------------------------------------------------------ */

const PLANE_GEOMETRY = new THREE.PlaneGeometry(1, 1);

function createPhotoMaterial() {
  const aspect = { value: 1 };
  const material = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
  });
  material.userData.uAspect = aspect;
  material.onBeforeCompile = (shader) => {
    shader.uniforms.uAspect = aspect;
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vQuv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvQuv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vQuv;
uniform float uAspect;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  vec2 size = vec2(uAspect, 1.0);
  vec2 p = (vQuv - 0.5) * size;
  float r = 0.100;
  vec2 q = abs(p) - (size * 0.5 - r);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  float aa = max(fwidth(d), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, d);

  diffuseColor.a *= mask;
}`
      );
  };
  material.customProgramCacheKey = () => 'cc-rounded-fade';
  return material;
}

/* ------------------------------------------------------------------ */
/*  Atmosphere volumes — "smoke-dither" / electric palette             */
/* ------------------------------------------------------------------ */

const FIELD_VERT = `
  void main() {
    gl_Position = vec4(position.xy, 0.0, 1.0);
  }
`;

const FIELD_FRAG = `
  uniform sampler2D uNoise;
  uniform float uTime;
  uniform float uBlock;
  uniform vec2 uResolution;
  uniform vec2 uViewSize;
  uniform vec2 uCamera;
  uniform float uZoom;

  float noise(vec2 p) {
    vec2 cell = floor(p);
    vec2 f = fract(p);
    f = f * f * (3.0 - 2.0 * f);
    return texture2D(uNoise, (cell + f + 0.5) / 128.0).r;
  }

  float fbm(vec2 p) {
    float n = 0.5 * noise(p);
    p = mat2(1.6, -1.2, 1.2, 1.6) * p + 7.3;
    n += 0.25 * noise(p);
    p = mat2(1.6, -1.2, 1.2, 1.6) * p + 7.3;
    n += 0.125 * noise(p);
    p = mat2(1.6, -1.2, 1.2, 1.6) * p + 7.3;
    return n + 0.0625 * noise(p);
  }

  float cloud(vec2 p, float t) {
    vec2 q = vec2(fbm(p + vec2(t, 0.0)), fbm(p + vec2(4.8, -t * 0.7)));
    return fbm(p + 2.8 * q + vec2(-t * 0.35, t * 0.2));
  }

  float zoomCloud(vec2 rel, vec2 pan, float t) {
    float f = fract(uZoom);
    float i = floor(uZoom);
    vec2 sa = vec2(mod(i, 29.0) * 7.31, mod(i, 29.0) * 3.17);
    vec2 sb = vec2(mod(i + 1.0, 29.0) * 7.31, mod(i + 1.0, 29.0) * 3.17);
    float v = mix(cloud(rel * exp2(-f) + pan + sa, t), cloud(rel * exp2(1.0 - f) + pan + sb, t), f);
    return (v - 0.5) / length(vec2(f, 1.0 - f)) + 0.5;
  }

  float bayer2(vec2 p) {
    p = mod(floor(p), 2.0);
    return mod(p.x * 2.0 + p.y * 3.0, 4.0);
  }

  float bayer8(vec2 p) {
    return (16.0 * bayer2(p) + 4.0 * bayer2(floor(p / 2.0)) + bayer2(floor(p / 4.0)) + 0.5) / 64.0;
  }

  void main() {
    vec2 cell = floor(gl_FragCoord.xy);
    vec2 center = (cell + 0.5) * uBlock;
    vec2 cellRel = (center / uResolution - 0.5) * uViewSize * 0.034;
    float density = zoomCloud(cellRel, uCamera * 0.034 + vec2(0.0, 8.7), uTime * 0.045);
    float body = smoothstep(0.32, 0.88, density);
    float level = floor(body * body * 3.0 + bayer8(cell));
    gl_FragColor = vec4(level / 3.0, 0.0, 0.0, 1.0);
  }
`;

const DISPLAY_VERT = `
  void main() {
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
  }
`;

const DISPLAY_FRAG = `
  uniform sampler2D uLevel;
  uniform float uOpacity;
  uniform float uBlock;
  uniform vec2 uResolution;
  uniform float uIntensity;
  uniform vec3 uColorShadow;
  uniform vec3 uColorMid;
  uniform vec3 uColorLight;

  vec3 blue(float light) {
    light = pow(clamp(light, 0.0, 1.0), 2.00);
    return light < 0.5
      ? mix(uColorShadow, uColorMid, light * 2.0)
      : mix(uColorMid, uColorLight, light * 2.0 - 1.0);
  }

  void main() {
    vec2 cell = floor(gl_FragCoord.xy / uBlock);
    float level = floor(texelFetch(uLevel, ivec2(cell), 0).r * 3.0 + 0.5);
    float tone = (clamp(level, 1.0, 3.0) - 1.0) * 0.31;
    float alpha = step(0.5, level) * (0.22 + 0.5 * tone);

    vec2 screen = gl_FragCoord.xy / uResolution * 2.0 - 1.0;
    float vignette = 1.0 - smoothstep(0.4, 1.4, length(screen));
    gl_FragColor = vec4(blue(tone), min(alpha * uIntensity, 1.0) * uOpacity * mix(0.4, 1.0, vignette));
    #include <colorspace_fragment>
  }
`;

function createNoiseTexture() {
  const data = new Uint8Array(65536);
  let t = 7419;
  for (let n = 0; n < data.length; n += 4) {
    t ^= t << 13;
    t ^= t >>> 17;
    t ^= t << 5;
    data[n] = data[n + 1] = data[n + 2] = 255 & t;
    data[n + 3] = 255;
  }
  const texture = new THREE.DataTexture(data, 128, 128);
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping;
  texture.minFilter = texture.magFilter = THREE.LinearFilter;
  texture.needsUpdate = true;
  return texture;
}

/* ------------------------------------------------------------------ */
/*  Connections overlay                                                */
/* ------------------------------------------------------------------ */

// Mirrors the line geometry used by the original overlay (interleaved
// instance start/end + per-instance colors, dynamic draw usage).
class LineSegmentsGeometry extends THREE.InstancedBufferGeometry {
  constructor() {
    super();
    this.isLineSegmentsGeometry = true;
    this.type = 'LineSegmentsGeometry';
    this.setIndex([0, 2, 1, 2, 3, 1, 2, 4, 3, 4, 5, 3, 4, 6, 5, 6, 7, 5]);
    this.setAttribute(
      'position',
      new THREE.Float32BufferAttribute([-1, 2, 0, 1, 2, 0, -1, 1, 0, 1, 1, 0, -1, 0, 0, 1, 0, 0, -1, -1, 0, 1, -1, 0], 3)
    );
    this.setAttribute(
      'uv',
      new THREE.Float32BufferAttribute([-1, 2, 1, 2, -1, 1, 1, 1, -1, -1, 1, -1, -1, -2, 1, -2], 2)
    );
  }
}

const POINT_VERT = `
  attribute float aSize;
  attribute float aAlpha;
  uniform float uDpr;
  varying float vAlpha;
  void main() {
    vAlpha = aAlpha;
    gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
    gl_PointSize = aSize * uDpr;
  }
`;

const POINT_FRAG = `
  uniform vec3 uColor;
  uniform float uReveal;
  varying float vAlpha;
  void main() {
    float d = length(gl_PointCoord - 0.5) * 2.0;
    float halo = exp(-d * d * 5.0) * 0.45;
    float core = 1.0 - smoothstep(0.05, 0.55, d);
    float mask = 1.0 - smoothstep(0.8, 1.0, d);
    gl_FragColor = vec4(uColor, (core + halo) * mask * vAlpha * uReveal);
    #include <colorspace_fragment>
  }
`;

function pullEndpoint(photo, target, out) {
  out.copy(photo.position);
  const rx = target.x - out.x;
  const ry = target.y - out.y;
  const t = Math.min(
    (0.5 * photo.scale.x) / Math.max(Math.abs(rx), 0.001),
    (0.5 * photo.scale.y) / Math.max(Math.abs(ry), 0.001),
    0.45
  );
  out.x += rx * t;
  out.y += ry * t;
  return out;
}

const opacityOf = (mesh) => (mesh.parent && mesh.visible ? mesh.material.opacity : 0);

/* ------------------------------------------------------------------ */
/*  InfiniteCanvas                                                     */
/* ------------------------------------------------------------------ */

export class InfiniteCanvas {
  constructor({ container, media, isTouch = false, onProgress = null, onFirstFrame = null }) {
    this.container = container;
    this.media = media || [];
    this.isTouch = isTouch;
    this.onProgress = onProgress;
    this.onFirstFrame = onFirstFrame;

    this.interactive = false;
    this.keys = new Set();
    this._disposed = false;

    // media cache
    this.textures = new Map();
    this.loadedTextures = 0;
    this._failedTextures = new Set();

    // active chunk objects
    this.chunks = new Map(); // key -> { group, planes: [] }
    this.planes = []; // flattened states for frame updates
    this.chunkList = [];
    this.currentChunkKey = null;
    this.initialKey = '0,0,0';
    this.initialTimer = null;

    this.width = Math.max(1, container.clientWidth || window.innerWidth);
    this.height = Math.max(1, container.clientHeight || window.innerHeight);

    /* ------------------------- renderer ------------------------- */
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isTouch ? 1.25 : 1.5);
    this.renderer = new THREE.WebGLRenderer({
      antialias: true,
      powerPreference: 'high-performance',
    });
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(this.width, this.height, true);
    this.renderer.setClearColor(0x000000, 1);
    this.renderer.toneMapping = THREE.NoToneMapping;
    this.renderer.outputColorSpace = THREE.SRGBColorSpace;
    this.renderer.domElement.style.display = 'block';
    this.renderer.domElement.style.cursor = 'grab';
    container.appendChild(this.renderer.domElement);

    /* --------------------------- scene -------------------------- */
    this.scene = new THREE.Scene();
    this.scene.background = new THREE.Color('#17153b');
    this.scene.fog = new THREE.Fog('#17153b', FOG_NEAR, FOG_FAR);

    this.camera = new THREE.PerspectiveCamera(CAMERA_FOV, this.width / this.height, CAMERA_NEAR, CAMERA_FAR);
    this.camera.position.copy(CAMERA_START);
    this.camera.lookAt(0, 0, 0);

    /* ----------------------- camera controls -------------------- */
    this.controls = {
      velocity: { x: 0, y: 0, z: 0 },
      targetVel: { x: 0, y: 0, z: 0 },
      basePos: { x: CAMERA_START.x, y: CAMERA_START.y, z: CAMERA_START.z },
      drift: { x: 0, y: 0 },
      mouse: { x: 0, y: 0 },
      lastMouse: { x: 0, y: 0 },
      scrollAccum: 0,
      lastScrollProgress: 0,
      isDragging: false,
      lastTouches: [],
      lastTouchDist: 0,
      lastChunkKey: this.initialKey,
      lastChunkUpdate: 0,
      pendingChunk: null,
    };
    this.cameraGrid = { cx: 0, cy: 0, cz: 0, camZ: this.camera.position.z };

    this._buildAtmosphere();
    this._buildConnections();
    this._bindControls();

    this._onResize = this._onResize.bind(this);
    window.addEventListener('resize', this._onResize);
    window.addEventListener('orientationchange', this._onResize);

    // initial chunks -> then the rest after 600ms
    this._setChunkList(
      CHUNK_OFFSETS.filter(isInitialChunk).map((o) => ({ cx: o.dx, cy: o.dy, cz: o.dz, key: `${o.dx},${o.dy},${o.dz}` }))
    );
    this.initialTimer = setTimeout(() => {
      if (this._disposed) return;
      if (this.controls.lastChunkKey === this.initialKey) {
        const rest = CHUNK_OFFSETS.filter((o) => !isInitialChunk(o)).map((o) => ({
          cx: o.dx,
          cy: o.dy,
          cz: o.dz,
          key: `${o.dx},${o.dy},${o.dz}`,
        }));
        this._setChunkList(this.chunkList.concat(rest));
      }
    }, 600);

    this.clock = new THREE.Clock();
    this._firstFrameFired = false;
    this._frame = this._frame.bind(this);
    this._raf = requestAnimationFrame(this._frame);
  }

  /* --------------------------- resize --------------------------- */
  _onResize() {
    const w = Math.max(1, this.container.clientWidth || window.innerWidth);
    const h = Math.max(1, this.container.clientHeight || window.innerHeight);
    if (w === this.width && h === this.height) return;
    this.width = w;
    this.height = h;
    this.dpr = Math.min(window.devicePixelRatio || 1, this.isTouch ? 1.25 : 1.5);
    this.renderer.setPixelRatio(this.dpr);
    this.renderer.setSize(w, h, true);
    this.camera.aspect = w / h;
    this.camera.updateProjectionMatrix();
  }

  /* ---------------------- atmosphere setup ---------------------- */
  _buildAtmosphere() {
    const noise = createNoiseTexture();
    const field = new THREE.WebGLRenderTarget(1, 1, {
      minFilter: THREE.NearestFilter,
      magFilter: THREE.NearestFilter,
      generateMipmaps: false,
      depthBuffer: false,
    });
    const shared = {
      uNoise: { value: noise },
      uTime: { value: 0 },
      uBlock: { value: 3 },
      uResolution: { value: new THREE.Vector2(1, 1) },
      uViewSize: { value: new THREE.Vector2(1, 1) },
      uCamera: { value: new THREE.Vector2() },
      uZoom: { value: 0 },
    };
    const fieldMaterial = new THREE.ShaderMaterial({
      vertexShader: FIELD_VERT,
      fragmentShader: FIELD_FRAG,
      uniforms: shared,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const fieldMesh = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), fieldMaterial);
    fieldMesh.frustumCulled = false;
    const fieldCamera = new THREE.Camera();

    const displayGeometry = new THREE.PlaneGeometry(1, 1);
    const displayMaterial = new THREE.ShaderMaterial({
      vertexShader: DISPLAY_VERT,
      fragmentShader: DISPLAY_FRAG,
      uniforms: {
        ...shared,
        uLevel: { value: field.texture },
        uOpacity: { value: 0 },
        uIntensity: { value: 1 },
        uColorShadow: { value: new THREE.Color('#17153b') },
        uColorMid: { value: new THREE.Color('#2e236c') },
        uColorLight: { value: new THREE.Color('#433d8b') },
      },
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const displayMesh = new THREE.Mesh(displayGeometry, displayMaterial);
    displayMesh.renderOrder = -10;
    displayMesh.frustumCulled = false;
    displayMesh.visible = false;
    this.scene.add(displayMesh);

    this.atmo = {
      noise,
      field,
      fieldMaterial,
      fieldMesh,
      fieldCamera,
      shared,
      mesh: displayMesh,
      material: displayMaterial,
      time: 0,
      opacity: 0,
      targets: PALETTE.map((c) => new THREE.Color(c)),
      sizeVec: new THREE.Vector2(),
    };
  }

  /* ---------------------- connections setup --------------------- */
  _buildConnections() {
    const positions = new Float32Array(1536);
    const colors = new Float32Array(1536);
    const pointPositions = new Float32Array(48);
    const pointSizes = new Float32Array(16);
    const pointAlphas = new Float32Array(16);

    const linesGeometry = new LineSegmentsGeometry();
    const positionBuffer = new THREE.InstancedInterleavedBuffer(positions, 6, 1).setUsage(THREE.DynamicDrawUsage);
    const colorBuffer = new THREE.InstancedInterleavedBuffer(colors, 6, 1).setUsage(THREE.DynamicDrawUsage);
    linesGeometry.setAttribute('instanceStart', new THREE.InterleavedBufferAttribute(positionBuffer, 3, 0));
    linesGeometry.setAttribute('instanceEnd', new THREE.InterleavedBufferAttribute(positionBuffer, 3, 3));
    linesGeometry.setAttribute('instanceColorStart', new THREE.InterleavedBufferAttribute(colorBuffer, 3, 0));
    linesGeometry.setAttribute('instanceColorEnd', new THREE.InterleavedBufferAttribute(colorBuffer, 3, 3));
    linesGeometry.instanceCount = 0;

    const pointsGeometry = new THREE.BufferGeometry();
    pointsGeometry.setAttribute('position', new THREE.BufferAttribute(pointPositions, 3).setUsage(THREE.DynamicDrawUsage));
    pointsGeometry.setAttribute('aSize', new THREE.BufferAttribute(pointSizes, 1).setUsage(THREE.DynamicDrawUsage));
    pointsGeometry.setAttribute('aAlpha', new THREE.BufferAttribute(pointAlphas, 1).setUsage(THREE.DynamicDrawUsage));
    pointsGeometry.setDrawRange(0, 0);

    const lineMaterial = new LineMaterial({
      vertexColors: true,
      transparent: true,
      opacity: 0.6,
      linewidth: 1.5,
      blending: THREE.AdditiveBlending,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
    });
    const lineObject = new LineSegments2(linesGeometry, lineMaterial);
    lineObject.frustumCulled = false;
    lineObject.renderOrder = -5;

    const pointMaterial = new THREE.ShaderMaterial({
      transparent: true,
      depthTest: false,
      depthWrite: false,
      toneMapped: false,
      uniforms: {
        uColor: { value: new THREE.Color('#c8acd6') },
        uReveal: { value: 0 },
        uDpr: { value: 1 },
      },
      vertexShader: POINT_VERT,
      fragmentShader: POINT_FRAG,
    });
    const points = new THREE.Points(pointsGeometry, pointMaterial);
    points.frustumCulled = false;
    points.renderOrder = -5;

    this.scene.add(lineObject);
    this.scene.add(points);

    this.conn = {
      linesGeometry,
      pointsGeometry,
      lineMaterial,
      lineObject,
      pointMaterial,
      points,
      positionBuffer,
      colorBuffer,
      positions,
      colors,
      pointPositions,
      pointSizes,
      pointAlphas,
      projected: new THREE.Vector3(),
      a: new THREE.Vector3(),
      b: new THREE.Vector3(),
      c: new THREE.Vector3(),
      d: new THREE.Vector3(),
      size: new THREE.Vector2(),
      stops: [new THREE.Color('#2e236c'), new THREE.Color('#433d8b'), new THREE.Color('#c8acd6')],
      targets: PALETTE.map((c) => new THREE.Color(c)),
      ramp: new THREE.Color(),
      sampleTime: 0,
      lastSample: -1,
      selected: new Set(),
      links: new Map(),
      reveal: 0,
    };
  }

  /* ------------------------ input handlers ---------------------- */
  _bindControls() {
    const dom = this.renderer.domElement;
    const c = this.controls;
    const touchDist = (touches) => {
      if (touches.length < 2) return 0;
      const [a, b] = touches;
      const dx = a.clientX - b.clientX;
      const dy = a.clientY - b.clientY;
      return Math.sqrt(dx * dx + dy * dy);
    };

    this._onMouseMove = (e) => {
      c.mouse = {
        x: (e.clientX / window.innerWidth) * 2 - 1,
        y: -(2 * (e.clientY / window.innerHeight)) + 1,
      };
      if (c.isDragging) {
        c.targetVel.x -= (e.clientX - c.lastMouse.x) * 0.025;
        c.targetVel.y += (e.clientY - c.lastMouse.y) * 0.025;
        c.lastMouse = { x: e.clientX, y: e.clientY };
      }
    };
    this._onMouseUp = () => {
      c.isDragging = false;
      dom.style.cursor = 'grab';
    };
    this._onMouseLeave = () => {
      c.mouse = { x: 0, y: 0 };
      c.isDragging = false;
      dom.style.cursor = 'grab';
    };
    this._onMouseDown = (e) => {
      c.isDragging = true;
      c.lastMouse = { x: e.clientX, y: e.clientY };
      dom.style.cursor = 'grabbing';
    };
    this._onWheel = (e) => {
      e.preventDefault();
      e.stopPropagation();
      const n = e.deltaMode === 1 ? 16 : e.deltaMode === 2 ? window.innerHeight : 1;
      c.scrollAccum += 0.005 * clamp(e.deltaY * n, -120, 120);
    };
    this._onTouchStart = (e) => {
      c.lastTouches = Array.from(e.touches);
      c.lastTouchDist = touchDist(c.lastTouches);
      dom.style.cursor = 'grabbing';
    };
    this._onTouchMove = (e) => {
      const touches = Array.from(e.touches);
      if (touches.length === 1 && c.lastTouches.length >= 1) {
        const [t] = touches;
        const [r] = c.lastTouches;
        if (t && r) {
          c.targetVel.x -= (t.clientX - r.clientX) * 0.02;
          c.targetVel.y += (t.clientY - r.clientY) * 0.02;
        }
      } else if (touches.length === 2 && c.lastTouchDist > 0) {
        const dist = touchDist(touches);
        c.scrollAccum += (c.lastTouchDist - dist) * 0.006;
        c.lastTouchDist = dist;
      }
      c.lastTouches = touches;
    };
    this._onTouchEnd = (e) => {
      c.lastTouches = Array.from(e.touches);
      c.lastTouchDist = touchDist(c.lastTouches);
      dom.style.cursor = 'grab';
    };
    this._onKeyDown = (e) => {
      if (!this.interactive) return;
      this.keys.add(e.key);
    };
    this._onKeyUp = (e) => {
      this.keys.delete(e.key);
    };

    window.addEventListener('mousemove', this._onMouseMove);
    window.addEventListener('mouseup', this._onMouseUp);
    dom.addEventListener('mouseleave', this._onMouseLeave);
    dom.addEventListener('mousedown', this._onMouseDown);
    dom.addEventListener('touchstart', this._onTouchStart, { passive: true });
    dom.addEventListener('touchmove', this._onTouchMove, { passive: true });
    dom.addEventListener('touchend', this._onTouchEnd, { passive: true });
    window.addEventListener('keydown', this._onKeyDown);
    window.addEventListener('keyup', this._onKeyUp);
  }

  setInteractive(value) {
    const next = !!value;
    if (next === this.interactive) return;
    this.interactive = next;
    const c = this.controls;
    const dom = this.renderer.domElement;
    if (next) {
      c.targetVel.z -= 0.35;
      dom.addEventListener('wheel', this._onWheel, { passive: false });
    } else {
      c.targetVel.x = 0;
      c.targetVel.y = 0;
      c.targetVel.z = 0;
      c.velocity.x *= 0.3;
      c.velocity.y *= 0.3;
      c.velocity.z *= 0.3;
      c.isDragging = false;
      c.scrollAccum = 0;
      this.keys.clear();
      dom.removeEventListener('wheel', this._onWheel);
      dom.style.cursor = 'grab';
    }
  }

  /* ------------------------- texture cache ---------------------- */
  _getTexture(url, callback) {
    let entry = this.textures.get(url);
    if (entry) {
      if (entry.loaded) callback(entry.texture);
      else entry.cbs.push(callback);
      return;
    }
    entry = { texture: new THREE.Texture(), loaded: false, cbs: [callback] };
    this.textures.set(url, entry);
    const loader = new THREE.ImageLoader();

    const attemptLoad = (attempt) => {
      if (this._disposed) return;
      const requested = attempt === 0 ? url : `${url}${url.includes('?') ? '&' : '?'}retry=${attempt}`;
      loader.load(
        requested,
        (image) => {
          if (this._disposed) return;
          const tex = entry.texture;
          tex.image = image;
          tex.minFilter = THREE.LinearMipmapLinearFilter;
          tex.magFilter = THREE.LinearFilter;
          tex.generateMipmaps = true;
          tex.anisotropy = 4;
          tex.colorSpace = THREE.SRGBColorSpace;
          tex.needsUpdate = true;
          entry.loaded = true;
          this.loadedTextures++;
          if (this.onProgress) {
            this.onProgress(Math.round((this.loadedTextures / Math.max(1, this.media.length)) * 100));
          }
          const callbacks = entry.cbs;
          entry.cbs = [];
          for (const cb of callbacks) {
            try {
              cb(tex);
            } catch (err) {
              console.error('Texture callback failed', err);
            }
          }
        },
        undefined,
        () => {
          if (attempt < 3) setTimeout(() => attemptLoad(attempt + 1), 600 * 2 ** attempt);
          else {
            console.error('Texture load failed:', url);
            this.textures.delete(url);
            this._failedTextures.add(url);
            if (this.onProgress) {
              this.loadedTextures++;
              this.onProgress(Math.round((this.loadedTextures / Math.max(1, this.media.length)) * 100));
            }
          }
        }
      );
    };
    attemptLoad(0);
  }

  /* -------------------------- chunk logic ----------------------- */
  _setChunkList(list) {
    this.chunkList = list;
    const wanted = new Map(list.map((c) => [c.key, c]));

    // remove chunks that are no longer active
    for (const [key, entry] of this.chunks) {
      if (!wanted.has(key)) {
        this.scene.remove(entry.group);
        for (const plane of entry.planes) {
          plane.material.dispose();
          if (plane.mesh) plane.mesh.userData.disposed = true;
        }
        this.chunks.delete(key);
      }
    }

    // create new ones
    for (const c of list) {
      if (this.chunks.has(c.key)) continue;
      const group = new THREE.Group();
      const planes = [];
      const items = getChunkLayout(c.cx, c.cy, c.cz, this.media.length);
      for (const item of items) {
        const media = this.media[item.mediaIndex % this.media.length];
        if (!media) continue;
        if (this._failedTextures.has(media.url)) continue;
        const material = createPhotoMaterial();
        const mesh = new THREE.Mesh(PLANE_GEOMETRY, material);
        mesh.name = 'canvas-media';
        mesh.position.copy(item.position);
        mesh.scale.set(item.scale.x, item.scale.y, 1);
        mesh.visible = false;
        mesh.frustumCulled = false;
        group.add(mesh);

        const state = {
          mesh,
          material,
          media,
          ready: false,
          opacity: 0,
          frame: 0,
          baseScale: item.scale,
          chunkCx: c.cx,
          chunkCy: c.cy,
          chunkCz: c.cz,
        };
        mesh.userData.ccState = state;
        planes.push(state);

        this._getTexture(media.url, (tex) => {
          if (state.disposed || mesh.userData.disposed) return;
          state.ready = true;
          const aspect = media.width && media.height ? media.width / media.height : 1;
          mesh.scale.set(item.scale.y * aspect, item.scale.y, 1);
          material.map = tex;
          material.userData.uAspect.value = mesh.scale.x / mesh.scale.y;
          material.opacity = state.opacity;
          material.depthWrite = state.opacity >= 1;
          material.needsUpdate = true;
        });
      }
      this.scene.add(group);
      const entry = { group, planes };
      this.chunks.set(c.key, entry);
    }

    // rebuild flattened plane list
    this.planes = [];
    for (const entry of this.chunks.values()) {
      for (const p of entry.planes) this.planes.push(p);
    }
  }

  setScrollProgress(progress) {
    const p = clamp(progress, 0, 1);
    const e = this.controls;
    const delta = p - (e.lastScrollProgress || 0);
    e.lastScrollProgress = p;
    if (!this.interactive && Math.abs(delta) > 0.0001) {
      // Negative z moves forward into the infinite artwork tunnel
      e.scrollAccum -= delta * 28;
    }
  }

  /* --------------------------- controls ------------------------- */
  _updateControls() {
    const e = this.controls;
    if (this.interactive) {
      const k = this.keys;
      const fwd = k.has('w') || k.has('W') || k.has('ArrowUp');
      const back = k.has('s') || k.has('S') || k.has('ArrowDown');
      const left = k.has('a') || k.has('A') || k.has('ArrowLeft');
      const right = k.has('d') || k.has('D') || k.has('ArrowRight');
      const up = k.has('e') || k.has('E');
      const down = k.has('q') || k.has('Q');
      if (fwd) e.targetVel.z -= 0.18;
      if (back) e.targetVel.z += 0.18;
      if (left) e.targetVel.x -= 0.18;
      if (right) e.targetVel.x += 0.18;
      if (down) e.targetVel.y -= 0.18;
      if (up) e.targetVel.y += 0.18;
    }
    if (!this.interactive) e.targetVel.z += 0.004;

    const moving = Math.abs(e.velocity.z) > 0.05;
    const f = 8 * clamp(e.basePos.z / 50, 0.3, 2);
    const m = moving ? 0.2 : 0.12;
    if (!e.isDragging) {
      if (this.isTouch) {
        e.drift.x = lerp(e.drift.x, 0, m);
        e.drift.y = lerp(e.drift.y, 0, m);
      } else {
        e.drift.x = lerp(e.drift.x, e.mouse.x * f, m);
        e.drift.y = lerp(e.drift.y, e.mouse.y * f, m);
      }
    }
    e.targetVel.z += e.scrollAccum;
    e.scrollAccum *= 0.8;
    e.targetVel.x = clamp(e.targetVel.x, -3.2, 3.2);
    e.targetVel.y = clamp(e.targetVel.y, -3.2, 3.2);
    e.targetVel.z = clamp(e.targetVel.z, -3.2, 3.2);
    e.velocity.x = lerp(e.velocity.x, e.targetVel.x, 0.16);
    e.velocity.y = lerp(e.velocity.y, e.targetVel.y, 0.16);
    e.velocity.z = lerp(e.velocity.z, e.targetVel.z, 0.16);
    e.basePos.x += e.velocity.x;
    e.basePos.y += e.velocity.y;
    e.basePos.z += e.velocity.z;
    this.camera.position.set(e.basePos.x + e.drift.x, e.basePos.y + e.drift.y, e.basePos.z);
    e.targetVel.x *= 0.9;
    e.targetVel.y *= 0.9;
    e.targetVel.z *= 0.9;

    const cx = Math.floor(e.basePos.x / CHUNK_SIZE);
    const cy = Math.floor(e.basePos.y / CHUNK_SIZE);
    const cz = Math.floor(e.basePos.z / CHUNK_SIZE);
    this.cameraGrid = { cx, cy, cz, camZ: e.basePos.z };

    const key = `${cx},${cy},${cz}`;
    if (key !== e.lastChunkKey) {
      e.pendingChunk = { cx, cy, cz };
      e.lastChunkKey = key;
    }
    const throttle = Math.abs(e.velocity.z) > 1 ? 500 : moving ? 400 : 100;
    const now = performance.now();
    if (e.pendingChunk && now - e.lastChunkUpdate >= throttle) {
      const { cx: ncx, cy: ncy, cz: ncz } = e.pendingChunk;
      e.pendingChunk = null;
      e.lastChunkUpdate = now;
      const listKey = `${ncx},${ncy},${ncz}`;
      if (listKey === this.currentChunkKey) return;
      this.currentChunkKey = listKey;
      this._setChunkList(
        CHUNK_OFFSETS.map((o) => ({
          key: `${ncx + o.dx},${ncy + o.dy},${ncz + o.dz}`,
          cx: ncx + o.dx,
          cy: ncy + o.dy,
          cz: ncz + o.dz,
        }))
      );
    }
  }

  /* ------------------------ plane opacity ----------------------- */
  _updatePlanes() {
    const grid = this.cameraGrid;
    for (let idx = 0; idx < this.planes.length; idx++) {
      const state = this.planes[idx];
      const mesh = state.mesh;
      state.frame = (state.frame + 1) & 1;
      if (state.opacity < 0.01 && !mesh.visible && state.frame === 0) continue;

      const dist = chunkDist(state.chunkCx - grid.cx, state.chunkCy - grid.cy, state.chunkCz - grid.cz);
      const p = Math.abs(mesh.position.z - grid.camZ);
      if (p > 470) {
        state.opacity = 0;
        state.material.opacity = 0;
        state.material.depthWrite = false;
        mesh.visible = false;
        continue;
      }
      const m = dist <= 2 ? 1 : Math.max(0, 1 - (dist - 2) / 1);
      const h = p <= 110 ? 1 : Math.max(0, 1 - (p - 110) / 310);
      const g = grid.camZ - mesh.position.z;
      const v = g >= 45 ? 1 : clamp((g - 15) / 30, 0, 1);
      const target = Math.min(m, h * h, v * v);
      state.opacity = target < 0.01 && state.opacity < 0.01 ? 0 : lerp(state.opacity, target, 0.18);
      const full = state.opacity > 0.99;
      state.material.opacity = full ? 1 : state.opacity;
      state.material.depthWrite = full;
      mesh.visible = state.opacity > 0.01 && state.ready;
    }
  }

  /* ------------------------- atmosphere ------------------------- */
  _updateAtmosphere(dt) {
    const atm = this.atmo;
    const cam = this.camera;
    const mesh = atm.mesh;
    const u = atm.material.uniforms;

    atm.time += 0.8 * dt;
    atm.opacity = Math.min(1, atm.opacity + 2 * dt);
    mesh.visible = atm.opacity > 0;

    mesh.position.copy(cam.position);
    mesh.position.z -= 130;

    const dist = 130;
    const viewH = 2 * Math.tan((cam.fov * Math.PI) / 360) * dist;
    const viewW = viewH * cam.aspect;
    mesh.scale.set(1.01 * viewW, 1.01 * viewH, 1);

    const bufferSize = this.renderer.getDrawingBufferSize(atm.sizeVec);
    const block = Math.floor(3 * this.dpr + 0.5);

    u.uTime.value = atm.time;
    u.uOpacity.value = atm.opacity;
    u.uBlock.value = block;
    u.uResolution.value.copy(bufferSize);
    u.uViewSize.value.set(viewW, viewH);
    u.uCamera.value.set(cam.position.x, cam.position.y);
    u.uZoom.value = -cam.position.z / 90;
    u.uIntensity.value = ATMOSPHERE_INTENSITY;

    const c = 1 - Math.exp(-(6 * dt));
    u.uColorShadow.value.lerp(atm.targets[0], c);
    u.uColorMid.value.lerp(atm.targets[1], c);
    u.uColorLight.value.lerp(atm.targets[2], c);

    if (!mesh.visible) return;
    atm.field.setSize(Math.ceil(bufferSize.x / block), Math.ceil(bufferSize.y / block));
    const prevTarget = this.renderer.getRenderTarget();
    this.renderer.setRenderTarget(atm.field);
    this.renderer.render(atm.fieldMesh, atm.fieldCamera);
    this.renderer.setRenderTarget(prevTarget);
  }

  /* ------------------------- connections ------------------------ */
  _updateConnections(dt) {
    const cn = this.conn;
    const cam = this.camera;
    const f = 1 - Math.exp(-(6 * dt));
    cn.stops.forEach((color, i) => color.lerp(cn.targets[Math.min(i, cn.targets.length - 1)], f));
    const [shadow, mid, light] = cn.stops;
    cn.pointMaterial.uniforms.uColor.value.copy(mid);
    cn.sampleTime += dt;
    cn.reveal = Math.min(1, cn.reveal + 2.5 * dt);
    cam.updateMatrixWorld();

    if (cn.lastSample < 0 || cn.sampleTime - cn.lastSample > 0.25) {
      cn.lastSample = cn.sampleTime;
      const candidates = [];
      for (const state of this.planes) {
        const mesh = state.mesh;
        if (!mesh.visible || mesh.material.opacity < 0.22 || !mesh.parent) continue;
        const depth = cam.position.z - mesh.position.z;
        if (depth < 35 || depth > 220) continue;
        cn.projected.copy(mesh.position).project(cam);
        if (Math.abs(cn.projected.x) > 1.2 || Math.abs(cn.projected.y) > 1.15) continue;
        candidates.push({
          photo: mesh,
          x: cn.projected.x,
          y: cn.projected.y,
          depth,
          rank: depth - (cn.selected.has(mesh.uuid) ? 18 : 0),
        });
      }
      candidates.sort((a, b) => a.rank - b.rank);
      const chosen = [];
      for (const item of candidates) {
        if (!chosen.some((other) => Math.hypot(item.x - other.x, item.y - other.y) < 0.3)) {
          chosen.push(item);
          if (chosen.length === 10) break;
        }
      }
      cn.selected = new Set(chosen.map((c) => c.photo.uuid));
      const photos = chosen.map((c) => c.photo);

      const previousPartner = new Map();
      for (const link of cn.links.values()) {
        if (!link.want) continue;
        if (!previousPartner.has(link.a.uuid)) previousPartner.set(link.a.uuid, link.b);
        if (!previousPartner.has(link.b.uuid)) previousPartner.set(link.b.uuid, link.a);
      }
      for (const link of cn.links.values()) link.want = false;

      let linkCount = 0;
      for (const photo of photos) {
        let nearest = null;
        let nearestSq = Infinity;
        for (const other of photos) {
          if (other === photo) continue;
          const d = photo.position.distanceToSquared(other.position);
          if (d < nearestSq) {
            nearest = other;
            nearestSq = d;
          }
        }
        const prev = previousPartner.get(photo.uuid);
        if (
          prev &&
          prev !== nearest &&
          cn.selected.has(prev.uuid) &&
          photo.position.distanceToSquared(prev.position) < 1.69 * nearestSq
        ) {
          nearest = prev;
          nearestSq = photo.position.distanceToSquared(prev.position);
        }
        if (!nearest || nearestSq > 32400) continue;
        const [key, u, v] =
          photo.uuid < nearest.uuid ? [`${photo.uuid}:${nearest.uuid}`, photo, nearest] : [`${nearest.uuid}:${photo.uuid}`, nearest, photo];
        const existing = cn.links.get(key);
        if (existing && existing.want) continue;
        if (existing) existing.want = true;
        else cn.links.set(key, { a: u, b: v, alpha: 0, want: true });
        if (++linkCount === 7) break;
      }
    }

    const alphaStep = 1 - Math.exp(-(3 * dt));
    for (const [key, link] of cn.links) {
      if (!link.a.parent || !link.b.parent) {
        cn.links.delete(key);
        continue;
      }
      link.alpha += ((link.want ? 1 : 0) - link.alpha) * alphaStep;
      if (!link.want && link.alpha < 0.01) cn.links.delete(key);
    }

    let segments = 0;
    let pointCount = 0;
    const pushSegment = (a, b, alpha, t) => {
      if (segments === 256 || alpha <= 0.002) return;
      const curve = Math.pow(clamp(t, 0, 1), 2);
      const color = curve < 0.5 ? cn.ramp.lerpColors(shadow, mid, 2 * curve) : cn.ramp.lerpColors(mid, light, 2 * curve - 1);
      const o = 6 * segments++;
      const p = cn.positions;
      const c = cn.colors;
      p[o] = a.x; p[o + 1] = a.y; p[o + 2] = a.z;
      p[o + 3] = b.x; p[o + 4] = b.y; p[o + 5] = b.z;
      c[o] = c[o + 3] = color.r * alpha;
      c[o + 1] = c[o + 4] = color.g * alpha;
      c[o + 2] = c[o + 5] = color.b * alpha;
    };
    const pushPoint = (pos, size, alpha) => {
      if (pointCount === 16 || alpha <= 0.002) return;
      const o = 3 * pointCount;
      cn.pointPositions[o] = pos.x;
      cn.pointPositions[o + 1] = pos.y;
      cn.pointPositions[o + 2] = pos.z;
      cn.pointSizes[pointCount] = size;
      cn.pointAlphas[pointCount++] = alpha;
    };
    const curvePoint = (a, b, t, out) => {
      out.lerpVectors(a, b, t);
      const dx = b.x - a.x;
      const dy = b.y - a.y;
      const len = Math.max(Math.hypot(dx, dy), 1);
      const bulge = Math.min(0.16 * len, 9) * Math.sin(Math.PI * t);
      out.x -= (dy / len) * bulge;
      out.y += (dx / len) * bulge;
    };

    for (const link of cn.links.values()) {
      const alpha = link.alpha * opacityOf(link.a) * opacityOf(link.b);
      if (alpha < 0.005) continue;
      pullEndpoint(link.a, link.b.position, cn.a);
      pullEndpoint(link.b, link.a.position, cn.b);
      cn.c.copy(cn.a);
      for (let seg = 1; seg <= 20; seg++) {
        curvePoint(cn.a, cn.b, seg / 20, cn.d);
        pushSegment(cn.c, cn.d, 0.7 * alpha, seg / 20);
        cn.c.copy(cn.d);
      }
      pushPoint(cn.a, 6, 0.7 * alpha);
      pushPoint(cn.b, 6, 0.7 * alpha);
    }

    cn.linesGeometry.instanceCount = segments;
    if (segments !== 0) {
      cn.positionBuffer.clearUpdateRanges();
      cn.positionBuffer.addUpdateRange(0, 6 * segments);
      cn.positionBuffer.needsUpdate = true;
      cn.colorBuffer.clearUpdateRanges();
      cn.colorBuffer.addUpdateRange(0, 6 * segments);
      cn.colorBuffer.needsUpdate = true;
    }
    cn.pointsGeometry.setDrawRange(0, pointCount);
    cn.pointsGeometry.attributes.position.needsUpdate = true;
    cn.pointsGeometry.attributes.aSize.needsUpdate = true;
    cn.pointsGeometry.attributes.aAlpha.needsUpdate = true;
    cn.lineMaterial.opacity = Math.min(1, 0.6 * cn.reveal * CONNECTIONS_INTENSITY);
    this.renderer.getSize(cn.size);
    cn.lineMaterial.resolution.copy(cn.size);
    cn.pointMaterial.uniforms.uReveal.value = cn.reveal * CONNECTIONS_INTENSITY;
    cn.pointMaterial.uniforms.uDpr.value = this.renderer.getPixelRatio();
  }

  /* --------------------------- frame loop ----------------------- */
  _frame() {
    if (this._disposed) return;
    this._raf = requestAnimationFrame(this._frame);
    const rawDelta = this.clock.getDelta();
    const dt = Math.min(rawDelta, 0.05);

    this._updateControls();
    this._updatePlanes();
    this._updateAtmosphere(dt);
    this._updateConnections(dt);

    this.renderer.render(this.scene, this.camera);
    if (!this._firstFrameFired) {
      this._firstFrameFired = true;
      if (this.onFirstFrame) this.onFirstFrame();
    }
  }

  /* --------------------------- teardown ------------------------- */
  dispose() {
    if (this._disposed) return;
    this._disposed = true;
    cancelAnimationFrame(this._raf);
    clearTimeout(this.initialTimer);
    window.removeEventListener('resize', this._onResize);
    window.removeEventListener('orientationchange', this._onResize);
    window.removeEventListener('mousemove', this._onMouseMove);
    window.removeEventListener('mouseup', this._onMouseUp);
    window.removeEventListener('keydown', this._onKeyDown);
    window.removeEventListener('keyup', this._onKeyUp);
    const dom = this.renderer.domElement;
    dom.removeEventListener('mouseleave', this._onMouseLeave);
    dom.removeEventListener('mousedown', this._onMouseDown);
    dom.removeEventListener('touchstart', this._onTouchStart);
    dom.removeEventListener('touchmove', this._onTouchMove);
    dom.removeEventListener('touchend', this._onTouchEnd);
    dom.removeEventListener('wheel', this._onWheel);
    try {
      this.renderer.dispose();
      dom.remove();
    } catch (e) {
      /* ignore */
    }
  }
}
