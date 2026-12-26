import { createRoot } from 'react-dom/client';
import TechText from './TechText.jsx';

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);

const normalizeText = (value) => String(value || '').replace(/\s+/g, ' ').trim();

function mount(container, props) {
  if (!container) return () => {};
  const root = createRoot(container);
  root.render(<TechText {...props} />);
  return () => root.unmount();
}

export function mountTechText(container, options = {}) {
  return mount(container, options);
}

function headingOptions(text, el) {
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

export function mountRouteTechText(root) {
  if (!root) return () => {};
  const cleanups = [];

  const wordmark = root.querySelector('[data-tech-wordmark]');
  if (wordmark) {
    cleanups.push(
      mount(wordmark, {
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

  const headings = Array.from(root.querySelectorAll('h1, h2, h3, h4, h5, h6')).filter(
    (el) => !el.closest('.tech-text') && !el.closest('[data-tech-skip]') && !el.closest('[data-footer-wordmark]')
  );

  for (const el of headings) {
    if (el.dataset.techMounted === 'true') continue;
    const text = normalizeText(el.textContent);
    if (!text) continue;

    const options = headingOptions(text, el);
    el.dataset.techMounted = 'true';
    el.classList.add('cc-tech-converted');

    const sr = document.createElement('span');
    sr.className = 'cc-tech-sr';
    sr.textContent = text;

    const slot = document.createElement('div');
    slot.className = 'cc-tech-heading';
    slot.setAttribute('aria-hidden', 'true');

    el.replaceChildren(sr, slot);
    cleanups.push(mount(slot, options));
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
