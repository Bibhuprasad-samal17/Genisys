import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import TechText from './TechText.jsx';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const normalizeText = (value) => String(value || '').replace(/\s+/g, ' ').trim();

let measureCtx = null;

function getMeasureCtx() {
  if (measureCtx) return measureCtx;
  const canvas = document.createElement('canvas');
  measureCtx = canvas.getContext('2d');
  return measureCtx;
}

function measureTextWidth(text, metrics) {
  const ctx = getMeasureCtx();
  if (!ctx) return text.length * metrics.fontSize * 0.55;
  ctx.font = `${metrics.fontWeight} ${metrics.fontSize}px ${metrics.fontFamily}`;
  if ('letterSpacing' in ctx) ctx.letterSpacing = `${metrics.letterSpacing * metrics.fontSize}px`;
  const measured = ctx.measureText(text);
  const ink = measured.actualBoundingBoxLeft + measured.actualBoundingBoxRight;
  return ink > 0 ? ink : measured.width;
}

// Word-wrap heading text into lines that fit the TechText canvas at its natural size.
// Lines are balanced (minimizing the widest line) so we avoid orphan words.
function partitionLines(text, metrics, availableWidth, maxLines) {
  const words = String(text || '').trim().split(/\s+/).filter(Boolean);
  if (words.length <= 1) return [text];
  const n = words.length;
  const seg = Array.from({ length: n }, () => new Array(n + 1).fill(0));
  for (let i = 0; i < n; i++) {
    for (let j = i + 1; j <= n; j++) {
      seg[i][j] = measureTextWidth(words.slice(i, j).join(' '), metrics);
    }
  }
  const limit = clamp(Math.round(maxLines) || 1, 1, n);
  const target = availableWidth * 0.995;

  for (let k = 1; k <= limit; k++) {
    const dp = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(Infinity));
    const cut = Array.from({ length: k + 1 }, () => new Array(n + 1).fill(-1));
    dp[0][0] = 0;
    for (let lines = 1; lines <= k; lines++) {
      for (let i = lines; i <= n; i++) {
        for (let j = lines - 1; j < i; j++) {
          if (dp[lines - 1][j] === Infinity) continue;
          const widest = Math.max(dp[lines - 1][j], seg[j][i]);
          if (widest < dp[lines][i]) {
            dp[lines][i] = widest;
            cut[lines][i] = j;
          }
        }
      }
    }
    if (dp[k][n] <= target || k === limit) {
      const lines = [];
      let end = n;
      for (let linesLeft = k; linesLeft > 0; linesLeft--) {
        const start = cut[linesLeft][end];
        lines.unshift(words.slice(start, end).join(' '));
        end = start;
      }
      return lines;
    }
  }
  return [text];
}

export function TechTextLines({ text, options, maxLines = 4 }) {
  const wrapRef = useRef(null);
  const [lines, setLines] = useState(() => [text]);

  useEffect(() => {
    const el = wrapRef.current;
    if (!el) return undefined;
    let cancelled = false;
    let lastWidth = -1;
    let frame = 0;
    const metrics = {
      fontFamily: options.fontFamily,
      fontWeight: options.fontWeight,
      fontSize: options.fontSize,
      letterSpacing: options.letterSpacing
    };

    const recompute = (force = false) => {
      if (cancelled) return;
      const width = el.clientWidth;
      if (!width) return;
      if (!force && Math.abs(width - lastWidth) < 0.5) return;
      lastWidth = width;
      const next = partitionLines(text, metrics, width * 0.9, maxLines);
      setLines((prev) =>
        prev.length === next.length && prev.every((line, index) => line === next[index]) ? prev : next
      );
    };

    const schedule = () => {
      if (frame) return;
      frame = requestAnimationFrame(() => {
        frame = 0;
        recompute();
      });
    };
    const onFonts = () => {
      lastWidth = -1;
      schedule();
    };

    let observer = null;
    if (typeof ResizeObserver !== 'undefined') {
      observer = new ResizeObserver(schedule);
      observer.observe(el);
    }
    window.addEventListener('resize', schedule, { passive: true });
    document.fonts?.addEventListener?.('loadingdone', onFonts);
    const fontLoad = document.fonts?.load?.(`${metrics.fontWeight} 64px ${metrics.fontFamily}`, text);
    if (fontLoad && typeof fontLoad.then === 'function') fontLoad.then(onFonts, onFonts);
    if (document.fonts?.ready) document.fonts.ready.then(onFonts, onFonts);

    recompute(true);

    return () => {
      cancelled = true;
      cancelAnimationFrame(frame);
      observer?.disconnect();
      window.removeEventListener('resize', schedule);
      document.fonts?.removeEventListener?.('loadingdone', onFonts);
    };
  }, [text, options.fontFamily, options.fontWeight, options.fontSize, options.letterSpacing, maxLines]);

  return (
    <div ref={wrapRef} className="cc-tech-lines" style={{ '--tech-lines': lines.length }}>
      {lines.map((line, index) => (
        <div className="cc-tech-line" key={`${index}:${line}`}>
          <TechText {...options} text={line} />
        </div>
      ))}
    </div>
  );
}

function mountElement(container, element) {
  if (!container) return () => {};
  const root = createRoot(container);
  root.render(element);
  return () => root.unmount();
}

export function mountTechText(container, options = {}) {
  return mountElement(container, <TechText {...options} />);
}

export function headingOptions(text, el) {
  const cs = getComputedStyle(el);
  const fontSize = parseFloat(cs.fontSize) || 32;
  const fontWeight =
    cs.fontWeight === 'bold'
      ? 700
      : cs.fontWeight === 'normal'
        ? 400
        : parseInt(cs.fontWeight, 10) || 600;
  const spacingPx = parseFloat(cs.letterSpacing);
  const letterSpacing = Number.isFinite(spacingPx) ? clamp(spacingPx / fontSize, -0.08, 0.25) : 0;
  const align =
    cs.textAlign === 'center' ? 'center' : cs.textAlign === 'right' || cs.textAlign === 'end' ? 'right' : 'left';
  const large = fontSize >= 28;
  const compact = fontSize < 20;
  const insideLink = Boolean(el.closest('a, button'));

  return {
    text,
    fontFamily: cs.fontFamily || 'inherit',
    fontWeight,
    fontSize: Math.round(fontSize * 100) / 100,
    letterSpacing,
    align,
    color: '#FFFFFF',
    accentColor: '#5BC0BE',
    reveal: 'letter',
    reach: large ? 200 : compact ? 110 : 150,
    softness: 0.7,
    dashLength: large ? 4 : 3,
    dashGap: 2,
    strokeWidth: 1.5,
    lineStyle: 'dashed',
    specks: large ? 12 : compact ? 5 : 9,
    selection: true,
    labels: large && !insideLink,
    draggable: !insideLink && !compact,
    bounce: 0.4,
    sweep: true,
    speed: large ? 0.7 : 0.45,
    clickKick: !insideLink && !compact,
    intro: 'none',
    introDuration: 2,
    guides: false,
    className: 'cc-heading-tech'
  };
}

// React-rendered headings (event cards, modal titles) use this component so
// they get the same TechText treatment as route-rendered page headings.
export function TechTextHeading({
  text,
  as: Tag = 'h3',
  className = '',
  slotClassName = '',
  maxLines = 2,
  interactive,
  options: fixedOptions
}) {
  const ref = useRef(null);
  const [options, setOptions] = useState(fixedOptions || null);

  useLayoutEffect(() => {
    if (fixedOptions) {
      setOptions(fixedOptions);
      return undefined;
    }
    const el = ref.current;
    if (!el) return undefined;
    let cancelled = false;
    const update = () => {
      if (cancelled) return;
      const next = headingOptions(text, el);
      if (interactive === false) {
        next.labels = false;
        next.draggable = false;
        next.clickKick = false;
      }
      setOptions(next);
    };
    update();
    return () => {
      cancelled = true;
    };
  }, [text, fixedOptions, interactive]);

  const alignClass = options?.align === 'left' ? ' cc-tech-heading--left' : '';
  return (
    <Tag ref={ref} className={`cc-tech-converted ${className}`.trim()}>
      <span className="cc-tech-sr">{text}</span>
      <div className={`cc-tech-heading${alignClass}${slotClassName ? ` ${slotClassName}` : ''}`} aria-hidden="true">
        {options ? <TechTextLines text={text} options={options} maxLines={maxLines} /> : null}
      </div>
    </Tag>
  );
}

export function mountRouteTechText(root) {
  if (!root) return () => {};
  const cleanups = [];

  const wordmark = root.querySelector('[data-tech-wordmark]');
  if (wordmark) {
    cleanups.push(
      mountTechText(wordmark, {
        text: 'GENISYS',
        fontFamily: '"Silkscreen", ui-monospace, SFMono-Regular, Menlo, Consolas, monospace',
        fontWeight: 700,
        fontSize: 150,
        letterSpacing: 0.02,
        align: 'center',
        color: '#FFFFFF',
        accentColor: '#5BC0BE',
        reveal: 'letter',
        reach: 260,
        softness: 0.7,
        dashLength: 5,
        dashGap: 3,
        strokeWidth: 1.5,
        lineStyle: 'dashed',
        specks: 18,
        selection: true,
        labels: true,
        draggable: false,
        bounce: 0.4,
        sweep: true,
        speed: 0.85,
        clickKick: false,
        intro: 'assemble',
        introDuration: 1.8,
        guides: false,
        className: 'cc-footer-tech'
      })
    );
  }

  // Only page headings get the TechText effect; headings inside prose/content
  // (event write-ups, modal descriptions) stay as regular headings.
  const headings = Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6')).filter(
    (el) =>
      !el.closest('.tech-text') &&
      !el.closest('.cc-prose') &&
      !el.closest('[data-tech-skip]') &&
      !el.closest('[data-footer-wordmark]')
  );

  for (const el of headings) {
    if (el.dataset.techMounted === 'true') continue;
    const text = normalizeText(el.textContent);
    if (!text) continue;

    const options = headingOptions(text, el);
    const maxLines = el.closest('a, button') ? 2 : 4;
    el.dataset.techMounted = 'true';
    el.classList.add('cc-tech-converted');

    const sr = document.createElement('span');
    sr.className = 'cc-tech-sr';
    sr.textContent = text;

    const slot = document.createElement('div');
    slot.className = `cc-tech-heading${options.align === 'left' ? ' cc-tech-heading--left' : ''}`;
    slot.setAttribute('aria-hidden', 'true');

    el.replaceChildren(sr, slot);
    cleanups.push(mountElement(slot, <TechTextLines text={text} options={options} maxLines={maxLines} />));
  }

  return () => {
    while (cleanups.length) {
      const fn = cleanups.pop();
      try {
        fn();
      } catch (err) {
        console.error('TechText cleanup failed', err);
      }
    }
  };
}
