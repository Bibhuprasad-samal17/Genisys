import { useEffect, useRef } from 'react';
import * as THREE from 'three';
import './InfiniteGallery.css';

/*
 * Standalone Three.js implementation of the Infinite Gallery interaction.
 * The public props mirror the documented React Bits Pro component so that the
 * real registry component can be dropped in later without changing the page.
 */

const clamp = (value, min, max) => Math.max(min, Math.min(max, value));
const lerp = (a, b, t) => a + (b - a) * t;
const wrap = (value, size) => ((value % size) + size) % size;

const rand = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453123;
  return x - Math.floor(x);
};

const easeOutCubic = (t) => 1 - Math.pow(1 - t, 3);

async function loadTexture(url, signal, maxAnisotropy) {
  const finish = (texture) => {
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.minFilter = THREE.LinearMipmapLinearFilter;
    texture.magFilter = THREE.LinearFilter;
    texture.generateMipmaps = true;
    texture.anisotropy = Math.min(4, maxAnisotropy || 4);
    texture.needsUpdate = true;
    return texture;
  };

  if (typeof fetch === 'function' && typeof createImageBitmap === 'function') {
    try {
      const response = await fetch(url, { signal, credentials: 'same-origin' });
      if (!response.ok) throw new Error(`HTTP ${response.status}`);
      const blob = await response.blob();
      let bitmap;
      try {
        // WebGL ignores UNPACK_FLIP_Y_WEBGL for ImageBitmap sources, so bake the
        // vertical flip into the bitmap itself to keep photos upright.
        bitmap = await createImageBitmap(blob, {
          resizeWidth: 640,
          resizeQuality: 'medium',
          imageOrientation: 'flipY',
        });
      } catch (err) {
        bitmap = await createImageBitmap(blob, { imageOrientation: 'flipY' });
      }
      const texture = new THREE.Texture(bitmap);
      texture.userData.isBitmap = true;
      return finish(texture);
    } catch (err) {
      if (signal && signal.aborted) throw err;
    }
  }

  return new Promise((resolve, reject) => {
    const loader = new THREE.TextureLoader();
    loader.setCrossOrigin('anonymous');
    loader.load(
      url,
      (texture) => resolve(finish(texture)),
      undefined,
      (err) => reject(err || new Error(`Failed to load ${url}`))
    );
  });
}

function createPhotoMaterial(imageRadius, edgeStrength) {
  const aspect = { value: 1 };
  const material = new THREE.MeshBasicMaterial({
    transparent: true,
    opacity: 0,
    side: THREE.DoubleSide,
    depthWrite: false,
    toneMapped: false,
    fog: true,
  });
  material.userData.uAspect = aspect;
  const radius = clamp(Number(imageRadius) || 0, 0, 1);
  const edge = clamp(Number(edgeStrength) || 0, 0, 1);

  material.onBeforeCompile = (shader) => {
    shader.uniforms.uAspect = aspect;
    shader.uniforms.uRadius = { value: radius };
    shader.uniforms.uEdge = { value: edge };
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec2 vIgUv;')
      .replace('#include <begin_vertex>', '#include <begin_vertex>\nvIgUv = uv;');
    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec2 vIgUv;
uniform float uAspect;
uniform float uRadius;
uniform float uEdge;`
      )
      .replace(
        '#include <map_fragment>',
        `#include <map_fragment>
{
  vec2 size = vec2(max(uAspect, 0.001), 1.0);
  vec2 p = (vIgUv - 0.5) * size;
  float r = clamp(uRadius, 0.0, 1.0) * min(size.x, size.y) * 0.5;
  vec2 q = abs(p) - (size * 0.5 - r);
  float d = length(max(q, 0.0)) + min(max(q.x, q.y), 0.0) - r;
  float aa = max(fwidth(d), 1e-4);
  float mask = 1.0 - smoothstep(-aa, aa, d);
  float border = smoothstep(-0.018, -0.007, d) * (1.0 - smoothstep(-0.004, 0.0, d));
  diffuseColor.rgb = mix(diffuseColor.rgb, vec3(0.36, 0.76, 0.75), clamp(border * uEdge * 0.55, 0.0, 1.0));
  diffuseColor.a *= mask;
}`
      );
  };
  material.customProgramCacheKey = () => 'cc-infinite-gallery-photo-v1';
  return material;
}

export default function InfiniteGallery({
  images = [],
  width = '100%',
  height = '100%',
  density = 5,
  imageSize = 14,
  cellSize = 110,
  viewRange = 2,
  fogNear = 120,
  fogFar = 320,
  dragSpeed = 1,
  driftAmount = 2,
  friction = 0.93,
  autoZoom = false,
  autoZoomSpeed = 0.5,
  imageRadius = 0.06,
  allowImageFocusOnClick = true,
  focusDim = 0.65,
  hoverClarity = 1,
  edge = 1,
  theme = 'auto',
  backgroundColor,
  fogColor,
  allowPageScroll = true,
  dpr = 2,
  ariaLabel = 'Infinite gallery',
  onImageClick,
  onFocusChange,
  className = '',
  style,
}) {
  const rootRef = useRef(null);
  const mountRef = useRef(null);
  const loaderRef = useRef(null);
  const focusPillRef = useRef(null);

  useEffect(() => {
    const root = rootRef.current;
    const mount = mountRef.current;
    const media = (Array.isArray(images) ? images : []).filter((item) => item && item.url);
    if (!root || !mount || !media.length) return undefined;

    const resolvedBg =
      backgroundColor && backgroundColor !== 'transparent'
        ? backgroundColor
        : theme === 'light'
          ? '#f4eef8'
          : '#17153b';
    const resolvedFog = fogColor || resolvedBg;

    let renderer;
    try {
      renderer = new THREE.WebGLRenderer({
        antialias: true,
        alpha: false,
        powerPreference: 'high-performance',
      });
    } catch (err) {
      console.warn('Infinite Gallery WebGL unavailable', err);
      root.classList.add('is-fallback');
      return undefined;
    }

    const scene = new THREE.Scene();
    const bgColor = new THREE.Color(resolvedBg);
    scene.background = bgColor;
    scene.fog = new THREE.Fog(new THREE.Color(resolvedFog), fogNear, fogFar);

    const camera = new THREE.PerspectiveCamera(55, 1, 0.1, 2200);
    camera.position.set(0, 0, 0);

    renderer.setClearColor(bgColor, 1);
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.NoToneMapping;
    renderer.domElement.style.display = 'block';
    renderer.domElement.setAttribute('aria-hidden', 'true');
    mount.appendChild(renderer.domElement);

    const maxAnisotropy = renderer.capabilities.getMaxAnisotropy?.() || 4;
    const geometry = new THREE.PlaneGeometry(1, 1);

    /* -------------------------- geometry field ------------------------ */
    const safeCell = Math.max(40, Number(cellSize) || 110);
    const safeFogFar = Math.max(80, Number(fogFar) || 320);
    const safeFogNear = clamp(Number(fogNear) || 120, 10, safeFogFar - 10);
    const tileZ = Math.max(safeCell * (Math.max(1, viewRange) + 1), safeFogFar + 10);
    const tileX = Math.max(safeCell * 6.2, tileZ * 2.05);
    const tileY = Math.max(safeCell * 3.3, tileZ * 1.1);
    const halfX = tileX / 2;
    const halfY = tileY / 2;

    const coarsePointer = typeof window !== 'undefined' && window.matchMedia?.('(pointer: coarse)').matches;
    const compact = coarsePointer || root.clientWidth < 720;
    const safeDensity = Math.max(0.5, Number(density) || 5);
    const planeCount = Math.round(clamp(safeDensity * (compact ? 28 : 44), 28, 260));
    const baseHeight = Math.max(3, Number(imageSize) || 14);

    // Deterministic shuffle of the media deck so different aspect ratios mix.
    const deck = media.map((_, index) => index);
    for (let i = deck.length - 1; i > 0; i -= 1) {
      const j = Math.floor(rand(i * 7.73 + 3.1) * (i + 1));
      [deck[i], deck[j]] = [deck[j], deck[i]];
    }

    const states = [];
    const materials = [];
    const meshes = [];
    const byMedia = new Map();
    const CELL_X = 6;
    const CELL_Y = 3;
    const CELL_Z = 3;
    const CELLS = CELL_X * CELL_Y * CELL_Z;

    for (let i = 0; i < planeCount; i += 1) {
      const cell = i % CELLS;
      const layer = Math.floor(i / CELLS);
      const ix = cell % CELL_X;
      const iy = Math.floor(cell / CELL_X) % CELL_Y;
      const iz = Math.floor(cell / (CELL_X * CELL_Y)) % CELL_Z;
      const baseX = -halfX + ((ix + rand(i * 1.37 + 5)) / CELL_X) * tileX;
      const baseY = -halfY + ((iy + rand(i * 2.17 + 9)) / CELL_Y) * tileY;
      const baseD = wrap((iz + rand(i * 3.07 + 13) + layer * 0.37) / CELL_Z, 1) * tileZ;

      const mediaIndex = deck[i % deck.length];
      const item = media[mediaIndex];
      const aspect = item.width && item.height ? item.width / item.height : 4 / 3;
      const planeHeight = baseHeight * (0.65 + rand(i * 5.31 + 2.2) * 0.7);
      const planeWidth = planeHeight * aspect;

      const material = createPhotoMaterial(imageRadius, edge);
      material.userData.uAspect.value = aspect;
      const mesh = new THREE.Mesh(geometry, material);
      mesh.scale.set(planeWidth, planeHeight, 1);
      mesh.rotation.z = (rand(i * 9.17 + 3.3) - 0.5) * 0.06;
      mesh.visible = false;
      mesh.frustumCulled = true;
      scene.add(mesh);

      const state = {
        mesh,
        material,
        mediaIndex,
        aspect,
        baseX,
        baseY,
        baseD,
        baseW: planeWidth,
        baseH: planeHeight,
        baseRot: mesh.rotation.z,
        ready: false,
        appear: 0,
        hovered: false,
        hover: 0,
        relX: 0,
        relY: 0,
        relD: 1,
      };
      mesh.userData.igState = state;
      states.push(state);
      materials.push(material);
      meshes.push(mesh);
      if (!byMedia.has(mediaIndex)) byMedia.set(mediaIndex, []);
      byMedia.get(mediaIndex).push(state);
    }

    /* ---------------------------- textures ---------------------------- */
    const textures = [];
    const abort = new AbortController();
    let loadedCount = 0;
    let failedCount = 0;
    let disposed = false;
    let loaderTimer = 0;

    const hideLoader = () => {
      if (loaderTimer) {
        window.clearTimeout(loaderTimer);
        loaderTimer = 0;
      }
      loaderRef.current?.classList.add('is-hidden');
    };
    const maybeHideLoader = () => {
      if (loadedCount + failedCount >= Math.min(6, media.length)) hideLoader();
    };
    loaderTimer = window.setTimeout(hideLoader, 4200);

    media.forEach((item, mediaIndex) => {
      loadTexture(item.url, abort.signal, maxAnisotropy)
        .then((texture) => {
          if (disposed) {
            texture.dispose();
            if (texture.userData?.isBitmap) texture.image?.close?.();
            return;
          }
          textures.push(texture);
          const group = byMedia.get(mediaIndex);
          if (group) {
            for (const state of group) {
              state.material.map = texture;
              state.material.needsUpdate = true;
              state.ready = true;
            }
          }
          loadedCount += 1;
          maybeHideLoader();
        })
        .catch((err) => {
          if (signalAborted(err, abort.signal)) return;
          failedCount += 1;
          maybeHideLoader();
          console.warn(`Infinite Gallery could not load ${item.url}`, err);
        });
    });

    /* ---------------------------- state ------------------------------- */
    const cam = { x: 0, y: 0, travel: 0, vx: 0, vy: 0, vz: 0 };
    const parallax = { x: 0, y: 0 };
    const pointerNorm = { x: 0, y: 0 };
    const pointers = new Map();
    let drag = null;
    let pinch = null;
    let lastPointer = null;
    let hoverPending = false;
    let hoveredState = null;
    let lastInteraction = -Infinity;
    let focused = null;
    let focusBlend = 0;
    let focusFromBlend = 0;
    let focusTargetBlend = 0;
    let focusAnimStart = 0;
    const focusAnimDuration = 480;

    let viewW = 1;
    let viewH = 1;
    let focalPx = 500;
    let focusDepth = 45;
    let reducedMotion =
      window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;
    let inView = true;
    let raf = 0;
    let lastFrame = 0;

    const raycaster = new THREE.Raycaster();
    const ndc = new THREE.Vector2();

    const clearHover = () => {
      if (hoveredState) hoveredState.hovered = false;
      hoveredState = null;
      hoverPending = false;
      root.classList.remove('is-hovering');
    };

    const pickAt = (clientX, clientY) => {
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return null;
      ndc.x = ((clientX - rect.left) / rect.width) * 2 - 1;
      ndc.y = -((clientY - rect.top) / rect.height) * 2 + 1;
      raycaster.setFromCamera(ndc, camera);
      scene.updateMatrixWorld(true);
      const candidates = [];
      for (const state of states) {
        if (state.ready && state.mesh.visible) candidates.push(state.mesh);
      }
      if (!candidates.length) return null;
      const hits = raycaster.intersectObjects(candidates, false);
      if (!hits.length) return null;
      return hits[0].object.userData.igState || null;
    };

    const updateFocusPill = () => {
      const pill = focusPillRef.current;
      if (!pill) return;
      if (focused && focusTargetBlend > 0) {
        const number = String(focused.mediaIndex + 1).padStart(2, '0');
        pill.textContent = `Artwork ${number} · click again or press Esc to return`;
        pill.classList.add('is-visible');
      } else {
        pill.classList.remove('is-visible');
      }
    };

    const beginFocus = (state, time) => {
      if (!state) return;
      focusFromBlend = focusBlend;
      focusTargetBlend = 1;
      focusAnimStart = time;
      focused = state;
      clearHover();
      cam.vx = 0;
      cam.vy = 0;
      cam.vz = 0;
      lastInteraction = time;
      root.classList.remove('is-dragging');
      updateFocusPill();
      onFocusChange?.(media[state.mediaIndex], state.mediaIndex);
    };

    const endFocus = (time) => {
      if (!focused) return;
      focusFromBlend = focusBlend;
      focusTargetBlend = 0;
      focusAnimStart = time;
      lastInteraction = time;
      updateFocusPill();
      onFocusChange?.(null, -1);
    };

    const focusCenter = (time) => {
      let best = null;
      let bestScore = Infinity;
      for (const state of states) {
        if (!state.ready || !state.mesh.visible) continue;
        const v = new THREE.Vector3(state.relX, state.relY, -state.relD).project(camera);
        if (v.z < -1 || v.z > 1) continue;
        if (Math.abs(v.x) > 1 || Math.abs(v.y) > 1) continue;
        const score = v.x * v.x + v.y * v.y;
        if (score < bestScore) {
          bestScore = score;
          best = state;
        }
      }
      if (best && bestScore < 0.72) beginFocus(best, time);
    };

    /* -------------------------- layout/controls ----------------------- */
    const updateSize = () => {
      const w = Math.max(1, root.clientWidth || 1);
      const h = Math.max(1, root.clientHeight || 1);
      viewW = w;
      viewH = h;
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, Math.max(1, Number(dpr) || 2)));
      renderer.setSize(w, h, false);
      camera.aspect = w / h;
      camera.updateProjectionMatrix();
      focalPx = (h / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov / 2));
      focusDepth = clamp(safeFogNear * 0.38 * clamp(h / 620, 0.7, 1.1), 28, 80);
    };

    const updateCamera = (dt, time) => {
      const f60 = Math.pow(clamp(Number(friction) || 0.93, 0, 0.999), dt * 60);
      if (focused) {
        cam.vx = 0;
        cam.vy = 0;
        cam.vz = 0;
      } else {
        cam.vx = clamp(cam.vx * f60, -220, 220);
        cam.vy = clamp(cam.vy * f60, -220, 220);
        cam.vz = clamp(cam.vz * f60, -240, 240);
        cam.x += cam.vx * dt;
        cam.y += cam.vy * dt;
        cam.travel += cam.vz * dt;
      }

      const autoActive =
        autoZoom &&
        !reducedMotion &&
        !focused &&
        !drag &&
        time - lastInteraction > 1100;
      if (autoActive) {
        cam.travel += Math.max(0, Number(autoZoomSpeed) || 0.5) * 60 * dt;
      }

      const targetX = !reducedMotion && !focused && !drag ? pointerNorm.x * driftAmount : 0;
      const targetY = !reducedMotion && !focused && !drag ? -pointerNorm.y * driftAmount : 0;
      const ease = Math.min(1, dt * 3.4);
      parallax.x += (targetX - parallax.x) * ease;
      parallax.y += (targetY - parallax.y) * ease;
    };

    const updateFocusBlend = (time) => {
      if (!focused) {
        focusBlend = 0;
        return;
      }
      const t = clamp((time - focusAnimStart) / focusAnimDuration, 0, 1);
      focusBlend = lerp(focusFromBlend, focusTargetBlend, easeOutCubic(t));
      if (t >= 1 && focusTargetBlend === 0) {
        focused = null;
        focusBlend = 0;
        focusFromBlend = 0;
      }
    };

    const updatePlanes = (dt, time) => {
      updateFocusBlend(time);
      const camX = cam.x + parallax.x;
      const camY = cam.y + parallax.y;
      const dimFactor = 1 - clamp(Number(focusDim) || 0, 0, 1) * focusBlend;
      const hoverScale = 0.05 * clamp(Number(hoverClarity) || 0, 0, 2);

      for (const state of states) {
        let relX = wrap(state.baseX - camX + halfX, tileX) - halfX;
        let relY = wrap(state.baseY - camY + halfY, tileY) - halfY;
        let relD = wrap(state.baseD - cam.travel, tileZ);

        const hoverTarget = state.hovered && !focused ? 1 : 0;
        state.hover += (hoverTarget - state.hover) * Math.min(1, dt * 10);
        let scaleFactor = 1 + state.hover * hoverScale;
        let rotation = state.baseRot;

        if (focused === state) {
          relX = lerp(relX, 0, focusBlend);
          relY = lerp(relY, 0, focusBlend);
          relD = lerp(relD, focusDepth, focusBlend);
          scaleFactor *= 1 + focusBlend * 0.12;
          rotation = lerp(rotation, 0, focusBlend);
        }

        state.relX = relX;
        state.relY = relY;
        state.relD = relD;

        if (state.ready) {
          state.appear = Math.min(1, state.appear + dt * 2.2);
        }
        const nearFade = clamp(relD / 10, 0, 1);
        const opacity = state.ready
          ? state.appear * nearFade * (focused === state ? 1 : dimFactor)
          : 0;

        state.material.opacity = opacity;
        const visible = state.ready && opacity > 0.01;
        state.mesh.visible = visible;
        if (visible) {
          state.mesh.position.set(relX, relY, -relD);
          state.mesh.scale.set(state.baseW * scaleFactor, state.baseH * scaleFactor, 1);
          state.mesh.rotation.z = rotation;
        }
      }

      if (hoverPending && !drag && !focused && lastPointer) {
        hoverPending = false;
        const hit = pickAt(lastPointer.x, lastPointer.y);
        if (hit !== hoveredState) {
          if (hoveredState) hoveredState.hovered = false;
          hoveredState = hit;
          if (hoveredState) hoveredState.hovered = true;
          root.classList.toggle('is-hovering', Boolean(hoveredState));
        }
      }
    };

    const frame = (time) => {
      if (disposed) return;
      raf = requestAnimationFrame(frame);
      if (!inView || document.hidden) {
        lastFrame = time;
        return;
      }
      const dt = Math.min(0.05, lastFrame ? (time - lastFrame) / 1000 : 1 / 60);
      lastFrame = time;
      updateCamera(dt, time);
      updatePlanes(dt, time);
      renderer.render(scene, camera);
    };

    /* -------------------------- pointer input ------------------------- */
    const localNorm = (event) => {
      const rect = root.getBoundingClientRect();
      if (!rect.width || !rect.height) return { x: 0, y: 0 };
      return {
        x: clamp(((event.clientX - rect.left) / rect.width) * 2 - 1, -1, 1),
        y: clamp(((event.clientY - rect.top) / rect.height) * 2 - 1, -1, 1),
      };
    };

    const startSingleDrag = (pointer) => {
      drag = {
        id: pointer.id,
        startX: pointer.x,
        startY: pointer.y,
        lastX: pointer.x,
        lastY: pointer.y,
        lastTime: performance.now(),
        moved: false,
        started: false,
        vx: 0,
        vy: 0,
        type: pointer.type,
      };
    };

    const onPointerDown = (event) => {
      if (event.pointerType === 'mouse' && event.button !== 0) return;
      root.focus({ preventScroll: true });
      try {
        root.setPointerCapture(event.pointerId);
      } catch (err) {
        /* ignore */
      }
      pointers.set(event.pointerId, {
        id: event.pointerId,
        x: event.clientX,
        y: event.clientY,
        type: event.pointerType,
      });

      if (event.pointerType !== 'touch') {
        const p = localNorm(event);
        pointerNorm.x = p.x;
        pointerNorm.y = p.y;
      }

      if (pointers.size === 2) {
        const [a, b] = Array.from(pointers.values());
        pinch = {
          distance: Math.hypot(a.x - b.x, a.y - b.y),
          midX: (a.x + b.x) / 2,
          midY: (a.y + b.y) / 2,
        };
        drag = null;
        clearHover();
        lastInteraction = performance.now();
        root.classList.remove('is-dragging');
      } else if (pointers.size === 1) {
        startSingleDrag(pointers.get(event.pointerId));
      }
    };

    const onPointerMove = (event) => {
      const pointer = pointers.get(event.pointerId);
      if (pointer) {
        pointer.x = event.clientX;
        pointer.y = event.clientY;
      }

      if (event.pointerType !== 'touch') {
        const norm = localNorm(event);
        pointerNorm.x = norm.x;
        pointerNorm.y = norm.y;
        if (!drag && !focused && event.pointerType === 'mouse') {
          lastPointer = { x: event.clientX, y: event.clientY };
          hoverPending = true;
        }
      }

      if (pointers.size >= 2 && pinch) {
        const [a, b] = Array.from(pointers.values());
        const dist = Math.hypot(a.x - b.x, a.y - b.y);
        const midX = (a.x + b.x) / 2;
        const midY = (a.y + b.y) / 2;
        const worldPerPixel = (safeFogNear / Math.max(1, focalPx)) * dragSpeed;
        if (!focused) {
          cam.x -= (midX - pinch.midX) * worldPerPixel;
          cam.y += (midY - pinch.midY) * worldPerPixel;
          cam.travel += (dist - pinch.distance) * 0.1 * dragSpeed;
        }
        pinch.distance = dist;
        pinch.midX = midX;
        pinch.midY = midY;
        lastInteraction = performance.now();
        return;
      }

      if (!drag || drag.id !== event.pointerId) return;
      const now = performance.now();
      const dt = Math.max(8, now - drag.lastTime) / 1000;
      const dx = event.clientX - drag.lastX;
      const dy = event.clientY - drag.lastY;
      drag.lastX = event.clientX;
      drag.lastY = event.clientY;
      drag.lastTime = now;

      if (!drag.started) {
        const total = Math.hypot(event.clientX - drag.startX, event.clientY - drag.startY);
        if (total > 4) {
          drag.started = true;
          drag.moved = true;
          root.classList.add('is-dragging');
          clearHover();
          if (focused) endFocus(now);
        }
      }
      if (!drag.started) return;

      const worldPerPixel = (safeFogNear / Math.max(1, focalPx)) * dragSpeed;
      const worldDx = dx * worldPerPixel;
      const worldDy = dy * worldPerPixel;
      if (!focused) {
        cam.x -= worldDx;
        cam.y += worldDy;
        drag.vx = lerp(drag.vx, -worldDx / dt, 0.45);
        drag.vy = lerp(drag.vy, worldDy / dt, 0.45);
        lastInteraction = now;
      }
      pointerNorm.x = 0;
      pointerNorm.y = 0;
    };

    const onPointerUp = (event) => {
      const wasTracked = pointers.delete(event.pointerId);
      try {
        root.releasePointerCapture(event.pointerId);
      } catch (err) {
        /* ignore */
      }
      if (!wasTracked) return;

      if (pointers.size < 2) pinch = null;

      if (drag && drag.id === event.pointerId) {
        const finished = drag;
        drag = null;
        root.classList.remove('is-dragging');
        if (finished.started) {
          const now = performance.now();
          if (now - finished.lastTime < 110) {
            cam.vx = clamp(finished.vx, -220, 220);
            cam.vy = clamp(finished.vy, -220, 220);
          }
          lastInteraction = now;
        } else if (event.type === 'pointerup') {
          const now = performance.now();
          const hit = pickAt(event.clientX, event.clientY);
          if (focused) {
            if (hit && hit !== focused && allowImageFocusOnClick) {
              onImageClick?.(media[hit.mediaIndex], hit.mediaIndex);
              beginFocus(hit, now);
            } else {
              endFocus(now);
            }
          } else if (hit) {
            onImageClick?.(media[hit.mediaIndex], hit.mediaIndex);
            if (allowImageFocusOnClick) beginFocus(hit, now);
          }
        }
      }

      if (pointers.size === 1) {
        const remaining = Array.from(pointers.values())[0];
        startSingleDrag(remaining);
      }
    };

    const onPointerLeave = (event) => {
      if (event.pointerType === 'touch') return;
      if (drag && drag.started) return;
      pointerNorm.x = 0;
      pointerNorm.y = 0;
      lastPointer = null;
      hoverPending = false;
      if (!focused) clearHover();
    };

    const onWheel = (event) => {
      if (focused) return;
      event.preventDefault();
      const unit = event.deltaMode === 1 ? 16 : event.deltaMode === 2 ? 400 : 1;
      const delta = clamp(event.deltaY * unit, -260, 260);
      cam.vz = clamp(cam.vz + delta * 0.115 * dragSpeed, -240, 240);
      lastInteraction = performance.now();
      clearHover();
    };

    const onKeyDown = (event) => {
      const key = event.key;
      if (key === 'Escape') {
        if (focused) {
          event.preventDefault();
          endFocus(performance.now());
        }
        return;
      }
      if (key === 'Enter') {
        event.preventDefault();
        const now = performance.now();
        if (focused) endFocus(now);
        else focusCenter(now);
        return;
      }
      if (document.activeElement !== root) return;
      const now = performance.now();
      if (key === 'ArrowLeft' || key === 'a' || key === 'A') {
        event.preventDefault();
        cam.vx = clamp(cam.vx - 120, -220, 220);
        lastInteraction = now;
      } else if (key === 'ArrowRight' || key === 'd' || key === 'D') {
        event.preventDefault();
        cam.vx = clamp(cam.vx + 120, -220, 220);
        lastInteraction = now;
      } else if (key === 'ArrowUp') {
        event.preventDefault();
        cam.vy = clamp(cam.vy + 120, -220, 220);
        lastInteraction = now;
      } else if (key === 'ArrowDown') {
        event.preventDefault();
        cam.vy = clamp(cam.vy - 120, -220, 220);
        lastInteraction = now;
      } else if (key === 'w' || key === 'W' || key === '+' || key === '=') {
        event.preventDefault();
        cam.vz = clamp(cam.vz + 170, -240, 240);
        lastInteraction = now;
      } else if (key === 's' || key === 'S' || key === '-') {
        event.preventDefault();
        cam.vz = clamp(cam.vz - 170, -240, 240);
        lastInteraction = now;
      }
    };

    /* -------------------------- observers/boot ------------------------ */
    const onVisibility = () => {
      lastFrame = performance.now();
    };
    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    const onMotionChange = (event) => {
      reducedMotion = event.matches;
      if (reducedMotion) {
        cam.vx = 0;
        cam.vy = 0;
        cam.vz = 0;
        parallax.x = 0;
        parallax.y = 0;
      }
    };

    const resizeObserver =
      typeof ResizeObserver !== 'undefined' ? new ResizeObserver(updateSize) : null;
    resizeObserver?.observe(root);
    if (!resizeObserver) window.addEventListener('resize', updateSize);

    const intersectionObserver =
      typeof IntersectionObserver !== 'undefined'
        ? new IntersectionObserver((entries) => {
            inView = entries[entries.length - 1]?.isIntersecting ?? true;
            lastFrame = performance.now();
          })
        : null;
    intersectionObserver?.observe(root);

    root.addEventListener('pointerdown', onPointerDown);
    root.addEventListener('pointermove', onPointerMove);
    root.addEventListener('pointerup', onPointerUp);
    root.addEventListener('pointercancel', onPointerUp);
    root.addEventListener('pointerleave', onPointerLeave);
    root.addEventListener('wheel', onWheel, { passive: false });
    root.addEventListener('keydown', onKeyDown);
    document.addEventListener('visibilitychange', onVisibility);
    motionQuery?.addEventListener?.('change', onMotionChange);

    updateSize();
    raf = requestAnimationFrame(frame);

    return () => {
      disposed = true;
      cancelAnimationFrame(raf);
      if (loaderTimer) window.clearTimeout(loaderTimer);
      abort.abort();
      resizeObserver?.disconnect();
      if (!resizeObserver) window.removeEventListener('resize', updateSize);
      intersectionObserver?.disconnect();
      root.removeEventListener('pointerdown', onPointerDown);
      root.removeEventListener('pointermove', onPointerMove);
      root.removeEventListener('pointerup', onPointerUp);
      root.removeEventListener('pointercancel', onPointerUp);
      root.removeEventListener('pointerleave', onPointerLeave);
      root.removeEventListener('wheel', onWheel);
      root.removeEventListener('keydown', onKeyDown);
      document.removeEventListener('visibilitychange', onVisibility);
      motionQuery?.removeEventListener?.('change', onMotionChange);
      for (const texture of textures) {
        texture.dispose();
        if (texture.userData?.isBitmap) texture.image?.close?.();
      }
      for (const material of materials) material.dispose();
      geometry.dispose();
      renderer.dispose();
      renderer.forceContextLoss?.();
      renderer.domElement.remove();
    };
  }, []);

  const rootStyle = {
    width: typeof width === 'number' ? `${width}px` : width,
    height: typeof height === 'number' ? `${height}px` : height,
    backgroundColor:
      backgroundColor && backgroundColor !== 'transparent'
        ? backgroundColor
        : theme === 'light'
          ? '#f4eef8'
          : '#17153b',
    touchAction: allowPageScroll ? 'pan-y' : 'none',
    ...style,
  };

  return (
    <div
      ref={rootRef}
      className={`ig-root${className ? ` ${className}` : ''}`}
      style={rootStyle}
      tabIndex={0}
      role="region"
      aria-roledescription="carousel"
      aria-label={ariaLabel}
    >
      <div ref={mountRef} className="ig-mount" />
      <div className="ig-shade" aria-hidden="true" />
      <div ref={loaderRef} className="ig-loader" aria-hidden="true">
        <span className="ig-loader-ring" />
        <span>Entering the infinite field</span>
      </div>
      <div ref={focusPillRef} className="ig-focus-pill" aria-live="polite" />
      <div className="ig-hud" aria-hidden="true">
        <span className="ig-hud-item">
          <kbd>drag</kbd>drift
        </span>
        <span className="ig-hud-item">
          <kbd>scroll</kbd>fly
        </span>
        <span className="ig-hud-item">
          <kbd>click</kbd>focus
        </span>
      </div>
      <div className="ig-fallback">
        The 3D gallery is unavailable on this device. Explore the full artwork grid below.
      </div>
    </div>
  );
}

function signalAborted(err, signal) {
  return Boolean(signal?.aborted || (signal && signal.aborted)) || err?.name === 'AbortError';
}
