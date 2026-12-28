import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import './OrbitalType.css';

const DEG = Math.PI / 180;
const TAU = Math.PI * 2;

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const smoothstep = (a, b, value) => {
  const t = clamp((value - a) / (b - a), 0, 1);
  return t * t * (3 - 2 * t);
};

function parseColor(input) {
  const value = String(input || '').trim();
  if (value.startsWith('#')) {
    let hex = value.slice(1);
    if (hex.length === 3 || hex.length === 4) {
      hex = hex
        .split('')
        .map((char) => char + char)
        .join('');
    }
    if (hex.length >= 6) {
      return {
        r: parseInt(hex.slice(0, 2), 16) || 0,
        g: parseInt(hex.slice(2, 4), 16) || 0,
        b: parseInt(hex.slice(4, 6), 16) || 0
      };
    }
  }
  const match = value.match(/rgba?\(([^)]+)\)/i);
  if (match) {
    const parts = match[1].split(/[,\s/]+/).filter(Boolean).map(Number);
    if (parts.length >= 3) {
      return { r: parts[0] || 0, g: parts[1] || 0, b: parts[2] || 0 };
    }
  }
  return { r: 255, g: 255, b: 255 };
}

function luminance({ r, g, b }) {
  const convert = (channel) => {
    const c = channel / 255;
    return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  };
  return 0.2126 * convert(r) + 0.7152 * convert(g) + 0.0722 * convert(b);
}

function hash01(seed) {
  let h = Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b);
  h ^= h >>> 13;
  h = Math.imul(h, 0xc2b2ae35);
  h ^= h >>> 16;
  return (h >>> 0) / 4294967296;
}

const OrbitalType = forwardRef(function OrbitalType(
  {
    text = 'IDEAS IN ORBIT ·',
    layout = 'bands',
    theme = 'auto',
    color,
    colors,
    backOpacity = 0.3,
    rim = 0.24,
    highlight = 0.35,
    bands = 18,
    glyphScale = 0.72,
    spacing = 1,
    tilt = 24,
    spin = 0.05,
    flow = 0.3,
    alternate = true,
    size = 0.82,
    perspective = 0.3,
    interactive = true,
    brush = 1,
    clickPulse = true,
    pulseStrength = 0.55,
    paused = false,
    quality = 1,
    as: Tag = 'div',
    fontFamily = '',
    fontWeight = 600,
    fontSize,
    letterSpacing = 0,
    lineHeight = 1,
    align = 'center',
    className = '',
    style,
    children,
    ...rest
  },
  ref
) {
  const rootRef = useRef(null);
  const canvasRef = useRef(null);
  const apiRef = useRef(null);
  const phrase = String(text ?? '');

  useImperativeHandle(
    ref,
    () => ({
      pulse(latitude = 0) {
        apiRef.current?.pulse?.(latitude);
      }
    }),
    []
  );

  useEffect(() => {
    const root = rootRef.current;
    const canvas = canvasRef.current;
    if (!root || !canvas) return undefined;
    const ctx = canvas.getContext('2d');
    if (!ctx) return undefined;

    const repeatUnit = phrase ? `${phrase}${/\s$/.test(phrase) ? '' : ' '}` : ' ';
    const bandCount = clamp(Math.round(Number(bands) || 18), 4, 40);
    const layoutMode = layout === 'scatter' ? 'scatter' : 'bands';
    const spacingValue = Math.max(0.25, Number(spacing) || 1);
    const glyphScaleValue = Math.max(0.15, Number(glyphScale) || 0.72);
    const lineHeightValue = Math.max(0.4, Number(lineHeight) || 1);
    const backAlpha = clamp(Number(backOpacity), 0, 1);
    const rimAmount = clamp(Number(rim), 0, 1);
    const highlightAmount = clamp(Number(highlight), 0, 1);
    const tiltRad = (Number(tilt) || 0) * DEG;
    const perspectiveValue = Math.max(0, Number(perspective) || 0);
    const sizeValue = clamp(Number(size) || 0.82, 0.1, 2);
    const brushValue = Math.max(0, Number(brush) || 1);
    const pulseAmp = Math.max(0, Number(pulseStrength) || 0);
    const qualityValue = clamp(Number(quality) || 1, 0.5, 2);
    const alignment = align === 'left' || align === 'right' ? align : 'center';

    // Resolve the palette from the explicit props, or from the surrounding text colour.
    const computed = getComputedStyle(root);
    const surrounding = parseColor(computed.color);
    const resolvedTheme = theme === 'auto' ? (luminance(surrounding) > 0.5 ? 'dark' : 'light') : theme;
    const lightTheme = resolvedTheme === 'light';

    let frontInk;
    let backInk;
    if (Array.isArray(colors) && colors.length >= 2) {
      frontInk = parseColor(colors[0]);
      backInk = parseColor(colors[1]);
    } else if (color) {
      frontInk = parseColor(color);
      backInk = frontInk;
    } else {
      frontInk = parseColor(lightTheme ? '#17153b' : '#f4eef8');
      backInk = parseColor(lightTheme ? '#433d8b' : '#c8acd6');
    }
    const rimInk = parseColor(lightTheme ? '#433d8b' : '#c8acd6');
    const highlightInk = parseColor(lightTheme ? '#17153b' : '#c8acd6');

    const stack = fontFamily || computed.fontFamily || 'ui-monospace, monospace';
    const weight = clamp(Math.round(Number(fontWeight) || 600), 100, 900);
    const letterEm = Number(letterSpacing) || 0;
    const basePitch = 0.27;

    let width = 0;
    let height = 0;
    let dpr = 1;
    let radius = 0;
    let centerX = 0;
    let centerY = 0;
    let fontSizePx = 16;
    let advance = 10;
    let camera = 0;

    let spinAngle = 0.42;
    let flowPhase = 0;
    let spinVelocity = 0;
    let pitchOffset = 0;
    let dragging = false;
    let dragDistance = 0;
    let lastPointerX = 0;
    let lastPointerY = 0;
    let lastPointerTime = 0;
    let raf = 0;
    let lastFrame = 0;
    let active = false;
    let visible = true;
    let reducedMotion = window.matchMedia?.('(prefers-reduced-motion: reduce)').matches ?? false;

    const pointer = { x: 0, y: 0, active: false, type: 'mouse' };
    const pulses = [];
    const glyphs = [];
    let glyphCount = 0;
    const colorCache = new Map();

    const scatterPoints = [];
    if (layoutMode === 'scatter') {
      const count = Math.max(24, Math.round(bandCount * 14));
      for (let i = 0; i < count; i += 1) {
        const lat = Math.asin(1 - (2 * (i + 0.5)) / count) * 0.86 + (hash01(i * 3 + 1) - 0.5) * 0.08;
        const lon = i * 2.399963229728653 + (hash01(i * 7 + 5) - 0.5) * 0.3;
        scatterPoints.push({ lat, lon });
      }
    }

    const colorString = (r, g, b, a) => {
      const rr = clamp(Math.round(r), 0, 255);
      const gg = clamp(Math.round(g), 0, 255);
      const bb = clamp(Math.round(b), 0, 255);
      const aa = clamp(a, 0, 1);
      const key = `${rr},${gg},${bb},${aa.toFixed(2)}`;
      let cached = colorCache.get(key);
      if (!cached) {
        cached = `rgba(${rr},${gg},${bb},${aa.toFixed(2)})`;
        if (colorCache.size > 6000) colorCache.clear();
        colorCache.set(key, cached);
      }
      return cached;
    };

    const measureMetrics = () => {
      if (!width || !height) return;
      const minSide = Math.min(width, height);
      radius = (minSide * sizeValue) / 2;
      if (alignment === 'left') centerX = width * 0.08 + radius;
      else if (alignment === 'right') centerX = width * 0.92 - radius;
      else centerX = width / 2;
      centerY = height / 2;

      const ringGap = (radius * 2) / bandCount;
      const autoSize = (ringGap * glyphScaleValue) / lineHeightValue;
      fontSizePx = Math.max(6, Number.isFinite(Number(fontSize)) && Number(fontSize) > 0 ? Number(fontSize) : autoSize);

      ctx.font = `${weight} ${fontSizePx}px ${stack}`;
      const sample = 'GENISYS 0123456789 ABCDEFGHIJKLMNOPQRSTUVWXYZ';
      const avg = ctx.measureText(sample).width / sample.length;
      advance = Math.max(2, (avg + letterEm * fontSizePx) * spacingValue);

      camera = perspectiveValue > 0.002 ? radius * (0.9 + 1.05 / perspectiveValue) : 0;
    };

    const resize = () => {
      const rect = root.getBoundingClientRect();
      width = Math.max(0, rect.width);
      height = Math.max(0, rect.height);
      if (!width || !height) return;
      dpr = Math.max(1, Math.min(2.5, (window.devicePixelRatio || 1) * qualityValue));
      canvas.width = Math.max(1, Math.round(width * dpr));
      canvas.height = Math.max(1, Math.round(height * dpr));
      canvas.style.width = `${width}px`;
      canvas.style.height = `${height}px`;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      measureMetrics();
      draw();
    };

    const project = (x, y, z, ct, st, cp, sp) => {
      const x1 = x * ct - y * st;
      const y1 = x * st + y * ct;
      const z1 = z;
      const y2 = y1 * cp - z1 * sp;
      const z2 = y1 * sp + z1 * cp;
      const scale = camera > 0 ? camera / (camera - z2) : 1;
      return {
        sx: centerX + x1 * scale,
        sy: centerY - y2 * scale,
        depth: z2 / radius,
        scale
      };
    };

    const addGlyph = (char, sx, sy, depth, angle, scaleX, fade) => {
      let glyph = glyphs[glyphCount];
      if (!glyph) {
        glyph = {};
        glyphs[glyphCount] = glyph;
      }
      glyph.char = char;
      glyph.sx = sx;
      glyph.sy = sy;
      glyph.depth = depth;
      glyph.angle = angle;
      glyph.scaleX = scaleX;
      glyph.fade = fade;
      glyphCount += 1;
    };

    const buildGlyphs = (pitch) => {
      glyphCount = 0;
      const ct = Math.cos(tiltRad);
      const st = Math.sin(tiltRad);
      const cp = Math.cos(pitch);
      const sp = Math.sin(pitch);
      const unitLength = repeatUnit.length;

      let ringTwists = null;
      if (pulses.length) {
        ringTwists = new Float32Array(bandCount);
        for (const pulse of pulses) {
          const age = pulse.age;
          const decay = Math.exp(-age * 1.5);
          for (let i = 0; i < bandCount; i += 1) {
            const latN = -1 + ((i + 0.5) / bandCount) * 2;
            const dist = Math.abs(latN - pulse.lat);
            const wave = Math.sin(age * 6.5 - dist * 5.5);
            const envelope = Math.exp(-dist * dist * 1.4);
            ringTwists[i] += pulse.amp * pulseAmp * decay * envelope * wave * 2.4;
          }
        }
      }

      if (layoutMode === 'scatter') {
        const count = scatterPoints.length;
        for (let i = 0; i < count; i += 1) {
          const point = scatterPoints[i];
          const lat = point.lat;
          const cosLat = Math.cos(lat);
          const sinLat = Math.sin(lat);
          const lon = point.lon + spinAngle + Math.sin(flowPhase * 0.5 + i) * flow * 0.06;
          const x = radius * cosLat * Math.sin(lon);
          const y = radius * sinLat;
          const z = radius * cosLat * Math.cos(lon);
          const p = project(x, y, z, ct, st, cp, sp);
          const char = repeatUnit[i % unitLength];
          if (char === ' ') continue;
          const limbFade = 0.35 + 0.65 * smoothstep(-1, 0.85, p.depth);
          addGlyph(char, p.sx, p.sy, p.depth, 0, 1, limbFade);
        }
        return;
      }

      for (let ring = 0; ring < bandCount; ring += 1) {
        const lat = -Math.PI / 2 + ((ring + 0.5) / bandCount) * Math.PI;
        const cosLat = Math.cos(lat);
        const sinLat = Math.sin(lat);
        if (cosLat < 0.08) continue;
        const ringRadius = radius * cosLat;
        const circumference = TAU * ringRadius;
        const repeats = Math.max(1, Math.round(circumference / (advance * unitLength)));
        const count = repeats * unitLength;
        const stepLon = TAU / count;
        const direction = alternate && ring % 2 === 1 ? -1 : 1;
        const ringStagger = ring * 0.43;
        const twist = ringTwists ? ringTwists[ring] : 0;
        const phaseOffset = spinAngle + ringStagger + flowPhase * direction + twist;

        for (let k = 0; k < count; k += 1) {
          const char = repeatUnit[k % unitLength];
          if (char === ' ') continue;
          const lon = phaseOffset + k * stepLon;
          const sinLon = Math.sin(lon);
          const cosLon = Math.cos(lon);
          const x = ringRadius * sinLon;
          const y = radius * sinLat;
          const z = ringRadius * cosLon;
          const p = project(x, y, z, ct, st, cp, sp);

          // Tangent along the latitude ring, projected to screen space.
          const tx0 = cosLon;
          const ty0 = 0;
          const tz0 = -sinLon;
          const tx1 = tx0 * ct - ty0 * st;
          const ty1 = tx0 * st + ty0 * ct;
          const tz1 = tz0;
          const ty2 = ty1 * cp - tz1 * sp;
          const foreshorten = Math.hypot(tx1, ty2);
          const angle = Math.atan2(-ty2, tx1);
          const scaleX = Math.max(0.28, foreshorten);
          const fade = 0.38 + 0.62 * smoothstep(0.02, 0.5, foreshorten);

          addGlyph(char, p.sx, p.sy, p.depth, angle, scaleX, fade);
        }
      }
    };

    const drawGlyph = (glyph, pitch) => {
      const depth = clamp(glyph.depth, -1, 1);
      const frontSide = depth >= 0;
      const base = frontSide ? frontInk : backInk;
      const limb = Math.pow(1 - Math.abs(depth), 2.3);
      const rimMix = rimAmount * limb;

      let r = base.r + (rimInk.r - base.r) * rimMix;
      let g = base.g + (rimInk.g - base.g) * rimMix;
      let b = base.b + (rimInk.b - base.b) * rimMix;

      let hl = 0;
      if (pointer.active && highlightAmount > 0) {
        const dx = glyph.sx - pointer.x;
        const dy = glyph.sy - pointer.y;
        const sigma = radius * 0.44;
        const dist2 = dx * dx + dy * dy;
        hl = highlightAmount * Math.exp(-dist2 / (2 * sigma * sigma));
        if (hl > 0.004) {
          const mix = hl * 0.92;
          r += (highlightInk.r - r) * mix;
          g += (highlightInk.g - g) * mix;
          b += (highlightInk.b - b) * mix;
        }
      }

      let alpha = (frontSide ? 1 : backAlpha) * glyph.fade;
      if (!frontSide) {
        alpha *= 0.72 + 0.28 * smoothstep(0, 1, Math.abs(depth));
      }
      alpha = clamp(alpha, 0, 1);
      if (alpha < 0.015) return;

      ctx.globalAlpha = alpha;
      ctx.fillStyle = colorString(r, g, b, 1);
      ctx.save();
      ctx.translate(glyph.sx, glyph.sy);
      if (glyph.angle) ctx.rotate(glyph.angle);
      if (glyph.scaleX !== 1) ctx.scale(glyph.scaleX, 1);
      ctx.fillText(glyph.char, 0, 0);
      ctx.restore();
    };

    const draw = () => {
      if (!width || !height) return;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      ctx.clearRect(0, 0, width, height);
      if (!radius) return;

      // Very subtle rim glow so the globe reads as a sphere against the dark footer.
      const glow = ctx.createRadialGradient(centerX, centerY, radius * 0.08, centerX, centerY, radius * 1.16);
      glow.addColorStop(0, lightTheme ? 'rgba(67, 61, 139, 0.05)' : 'rgba(200, 172, 214, 0.055)');
      glow.addColorStop(0.68, lightTheme ? 'rgba(67, 61, 139, 0.025)' : 'rgba(67, 61, 139, 0.03)');
      glow.addColorStop(1, 'rgba(0, 0, 0, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(centerX, centerY, radius * 1.16, 0, TAU);
      ctx.fill();

      const pitch = clamp(basePitch + pitchOffset, -0.55, 0.8);
      buildGlyphs(pitch);
      if (!glyphCount) return;

      ctx.font = `${weight} ${fontSizePx}px ${stack}`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.globalAlpha = 1;

      // Draw the far hemisphere first, then the near hemisphere.
      for (let pass = 0; pass < 2; pass += 1) {
        for (let i = 0; i < glyphCount; i += 1) {
          const glyph = glyphs[i];
          if (pass === 0 ? glyph.depth >= 0 : glyph.depth < 0) continue;
          drawGlyph(glyph, pitch);
        }
      }
      ctx.globalAlpha = 1;
    };

    const update = (dt) => {
      if (!dragging) {
        spinAngle += spinValue * dt + spinVelocity * dt;
        spinVelocity *= Math.exp(-dt * 3.8);
        if (Math.abs(spinVelocity) < 0.002) spinVelocity = 0;
      }
      flowPhase += flowValue * dt;
      for (let i = pulses.length - 1; i >= 0; i -= 1) {
        pulses[i].age += dt;
        if (pulses[i].age > 3.2) pulses.splice(i, 1);
      }
    };
    const spinValue = (Number(spin) || 0) * TAU * 0.75;
    const flowValue = (Number(flow) || 0) * 0.72;

    const shouldAnimate = () => !paused && !reducedMotion && visible && !document.hidden;

    const tick = (now) => {
      raf = 0;
      if (!active || !shouldAnimate()) {
        if (active) draw();
        return;
      }
      if (!lastFrame) lastFrame = now;
      const dt = Math.min(0.05, Math.max(0.001, (now - lastFrame) / 1000));
      lastFrame = now;
      update(dt);
      draw();
      raf = requestAnimationFrame(tick);
    };

    const start = () => {
      if (raf || !active || !shouldAnimate()) return;
      lastFrame = 0;
      raf = requestAnimationFrame(tick);
    };

    const stop = () => {
      if (raf) cancelAnimationFrame(raf);
      raf = 0;
      lastFrame = 0;
    };

    const refreshLoop = () => {
      if (!active) return;
      if (shouldAnimate()) start();
      else {
        stop();
        draw();
      }
    };

    const pulseAt = (latitude = 0) => {
      pulses.push({ lat: clamp(Number(latitude) || 0, -1, 1), age: 0, amp: 1 });
      if (!shouldAnimate()) draw();
      start();
    };

    apiRef.current = { pulse: pulseAt };

    const updatePointer = (event) => {
      const rect = canvas.getBoundingClientRect();
      pointer.x = event.clientX - rect.left;
      pointer.y = event.clientY - rect.top;
      pointer.type = event.pointerType || 'mouse';
    };

    const onPointerDown = (event) => {
      if (!interactive) return;
      if (event.button !== undefined && event.button !== 0) return;
      updatePointer(event);
      pointer.active = event.pointerType === 'mouse';
      dragging = true;
      dragDistance = 0;
      spinVelocity = 0;
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      lastPointerTime = performance.now();
      root.classList.add('is-dragging');
      try {
        root.setPointerCapture?.(event.pointerId);
      } catch (err) {
        /* ignore */
      }
      if (!shouldAnimate()) draw();
    };

    const onPointerMove = (event) => {
      if (!interactive) return;
      updatePointer(event);
      if (event.pointerType === 'mouse') pointer.active = true;
      if (!dragging) {
        if (!shouldAnimate()) draw();
        return;
      }
      const now = performance.now();
      const dx = event.clientX - lastPointerX;
      const dy = event.clientY - lastPointerY;
      const dt = Math.max(0.008, (now - lastPointerTime) / 1000);
      dragDistance += Math.abs(dx) + Math.abs(dy);
      const sensitivity = 0.0072 * brushValue;
      spinAngle += dx * sensitivity;
      if (event.pointerType !== 'touch') {
        pitchOffset = clamp(pitchOffset - dy * sensitivity * 0.45, -0.5, 0.62);
      }
      spinVelocity = clamp((dx * sensitivity) / dt, -9, 9);
      lastPointerX = event.clientX;
      lastPointerY = event.clientY;
      lastPointerTime = now;
      if (!shouldAnimate()) draw();
    };

    const endDrag = (event) => {
      if (!dragging) return;
      dragging = false;
      root.classList.remove('is-dragging');
      try {
        root.releasePointerCapture?.(event.pointerId);
      } catch (err) {
        /* ignore */
      }
      const now = performance.now();
      if (now - lastPointerTime > 120) spinVelocity = 0;
      if (pointer.type === 'touch') pointer.active = false;
      if (interactive && clickPulse && dragDistance < 6 && event.type === 'pointerup') {
        const rect = canvas.getBoundingClientRect();
        const y = event.clientY - rect.top;
        const latitude = clamp((centerY - y) / Math.max(1, radius), -1, 1);
        pulseAt(latitude);
      }
      if (!shouldAnimate()) draw();
    };

    const onPointerEnter = (event) => {
      if (!interactive) return;
      updatePointer(event);
      if (event.pointerType === 'mouse') {
        pointer.active = true;
        if (!shouldAnimate()) draw();
      }
    };

    const onPointerLeave = () => {
      if (dragging) return;
      pointer.active = false;
      if (!shouldAnimate()) draw();
    };

    const onVisibility = () => refreshLoop();
    const onMotionChange = (event) => {
      reducedMotion = event.matches;
      refreshLoop();
    };

    const motionQuery = window.matchMedia?.('(prefers-reduced-motion: reduce)');
    motionQuery?.addEventListener?.('change', onMotionChange);
    document.addEventListener('visibilitychange', onVisibility);

    canvas.style.touchAction = interactive ? 'pan-y' : 'auto';
    if (interactive) {
      root.addEventListener('pointerdown', onPointerDown);
      root.addEventListener('pointermove', onPointerMove);
      root.addEventListener('pointerup', endDrag);
      root.addEventListener('pointercancel', endDrag);
      root.addEventListener('pointerenter', onPointerEnter);
      root.addEventListener('pointerleave', onPointerLeave);
    }

    let resizeObserver = null;
    if (typeof ResizeObserver !== 'undefined') {
      resizeObserver = new ResizeObserver(() => resize());
      resizeObserver.observe(root);
    } else {
      window.addEventListener('resize', resize);
    }

    let intersectionObserver = null;
    if (typeof IntersectionObserver !== 'undefined') {
      intersectionObserver = new IntersectionObserver(
        (entries) => {
          visible = entries.some((entry) => entry.isIntersecting);
          refreshLoop();
        },
        { threshold: 0.01 }
      );
      intersectionObserver.observe(root);
    }

    const activate = () => {
      active = true;
      resize();
      refreshLoop();
    };
    if ('requestIdleCallback' in window) {
      const idleId = window.requestIdleCallback(activate, { timeout: 350 });
      var cancelActivate = () => window.cancelIdleCallback?.(idleId);
    } else {
      var activateTimer = window.setTimeout(activate, 40);
      var cancelActivate = () => window.clearTimeout(activateTimer);
    }
    resize();

    const onFonts = () => {
      measureMetrics();
      draw();
    };
    document.fonts?.addEventListener?.('loadingdone', onFonts);
    document.fonts?.ready?.then(onFonts, () => {});

    return () => {
      active = false;
      stop();
      cancelActivate?.();
      resizeObserver?.disconnect();
      intersectionObserver?.disconnect();
      if (resizeObserver) {
        /* disconnected */
      } else {
        window.removeEventListener('resize', resize);
      }
      document.fonts?.removeEventListener?.('loadingdone', onFonts);
      motionQuery?.removeEventListener?.('change', onMotionChange);
      document.removeEventListener('visibilitychange', onVisibility);
      if (interactive) {
        root.removeEventListener('pointerdown', onPointerDown);
        root.removeEventListener('pointermove', onPointerMove);
        root.removeEventListener('pointerup', endDrag);
        root.removeEventListener('pointercancel', endDrag);
        root.removeEventListener('pointerenter', onPointerEnter);
        root.removeEventListener('pointerleave', onPointerLeave);
      }
      apiRef.current = null;
    };
  }, [
    text,
    layout,
    theme,
    color,
    colors,
    backOpacity,
    rim,
    highlight,
    bands,
    glyphScale,
    spacing,
    tilt,
    spin,
    flow,
    alternate,
    size,
    perspective,
    interactive,
    brush,
    clickPulse,
    pulseStrength,
    paused,
    quality,
    fontFamily,
    fontWeight,
    fontSize,
    letterSpacing,
    lineHeight,
    align
  ]);

  const alignClass = align === 'left' ? ' orbital-type--left' : align === 'right' ? ' orbital-type--right' : '';
  const classes = [
    'orbital-type',
    interactive ? 'is-interactive' : '',
    alignClass.trim(),
    className
  ]
    .filter(Boolean)
    .join(' ');

  return (
    <Tag ref={rootRef} className={classes} style={style} data-orbital-type="" {...rest}>
      <span className="orbital-type__sr">{phrase}</span>
      <canvas ref={canvasRef} className="orbital-type__canvas" aria-hidden="true" />
      {children ? <div className="orbital-type__content">{children}</div> : null}
    </Tag>
  );
});

export default OrbitalType;
