import { useCallback, useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import './ModalCards.css';

const SPEED_PRESETS = {
  slow: { stiffness: 120, damping: 21.9 },
  normal: { stiffness: 210, damping: 29 },
  fast: { stiffness: 340, damping: 36.9 },
  none: null
};

const clamp = (value, min, max) => Math.min(Math.max(value, min), max);
const lerp = (from, to, t) => from + (to - from) * t;

const prefersReducedMotion = () =>
  typeof window !== 'undefined' && Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)')?.matches);

const sampleImage = (from, to) =>
  `data:image/svg+xml;charset=utf-8,${encodeURIComponent(
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 600"><defs><linearGradient id="g" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="${from}"/><stop offset="1" stop-color="${to}"/></linearGradient></defs><rect width="800" height="600" fill="url(#g)"/><circle cx="620" cy="140" r="180" fill="rgba(255,255,255,0.08)"/><rect x="80" y="380" width="420" height="120" rx="24" fill="rgba(255,255,255,0.08)"/></svg>`
  )}`;

const DEFAULT_CARDS = [
  {
    id: 'sample-courtyard',
    imageUrl: sampleImage('#2e236c', '#433d8b'),
    title: 'Courtyard',
    description: 'A quiet courtyard framed by light and shadow.',
    gradientColor: '#c8acd6'
  },
  {
    id: 'sample-sunlit-stair',
    imageUrl: sampleImage('#433d8b', '#c8acd6'),
    title: 'Sunlit stair',
    description: 'Warm steps climbing toward the open sky.',
    gradientColor: '#433d8b'
  },
  {
    id: 'sample-ribbons',
    imageUrl: sampleImage('#17153b', '#c8acd6'),
    title: 'Ribbons',
    description: 'Curving lines that fold through the frame.',
    gradientColor: '#c8acd6'
  }
];

function runSpring({ from, to, stiffness, damping, onUpdate, onComplete }) {
  let raf = 0;
  let cancelled = false;
  let x = from;
  let velocity = 0;
  let last = performance.now();
  const started = last;

  const step = (now) => {
    if (cancelled) return;
    const elapsed = now - started;
    const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
    last = now;
    const substeps = Math.max(1, Math.ceil(dt / 0.008));
    const h = dt / substeps;
    for (let i = 0; i < substeps; i++) {
      const acceleration = -stiffness * (x - to) - damping * velocity;
      velocity += acceleration * h;
      x += velocity * h;
    }
    onUpdate(x);
    if ((Math.abs(x - to) < 0.0015 && Math.abs(velocity) < 0.02) || elapsed > 2600) {
      onUpdate(to);
      onComplete?.();
      return;
    }
    raf = requestAnimationFrame(step);
  };

  raf = requestAnimationFrame(step);
  return () => {
    cancelled = true;
    cancelAnimationFrame(raf);
  };
}

function Modal({
  card,
  cardEl,
  closing,
  onRequestClose,
  onClosed,
  animationVariant,
  stiffness,
  damping,
  instant,
  theme,
  radius,
  modalRadius,
  modalMaxWidth,
  imageHeight,
  gradientColor,
  backdropGradientPosition,
  closeOnBackdropClick,
  closeOnEscape,
  showCloseButton,
  ariaLabel,
  modalClassName,
  backdropClassName,
  modalContentClassName,
  renderModalTitle,
  renderModalContent
}) {
  const overlayRef = useRef(null);
  const backdropRef = useRef(null);
  const panelRef = useRef(null);
  const closeRef = useRef(null);
  const progressRef = useRef(0);
  const geometryRef = useRef(null);
  const [entered, setEntered] = useState(false);

  const effectiveVariant = animationVariant === 'scale' && !cardEl ? 'fade' : animationVariant;

  const measureGeometry = useCallback(() => {
    const panel = panelRef.current;
    if (!panel) return null;
    const panelWidth = panel.offsetWidth || 1;
    const panelHeight = panel.offsetHeight || 1;
    if (effectiveVariant === 'scale' && cardEl) {
      const cardRect = cardEl.getBoundingClientRect();
      const finalLeft = (window.innerWidth - panelWidth) / 2;
      const finalTop = (window.innerHeight - panelHeight) / 2;
      return {
        panelWidth,
        panelHeight,
        dx: cardRect.left + cardRect.width / 2 - (finalLeft + panelWidth / 2),
        dy: cardRect.top + cardRect.height / 2 - (finalTop + panelHeight / 2),
        sx: Math.max(0.04, cardRect.width / panelWidth),
        sy: Math.max(0.04, cardRect.height / panelHeight)
      };
    }
    return { panelWidth, panelHeight };
  }, [cardEl, effectiveVariant]);

  const applyProgress = useCallback(
    (progress) => {
      const panel = panelRef.current;
      const backdrop = backdropRef.current;
      if (!panel || !backdrop) return;
      const p = clamp(progress, 0, 1);

      if (effectiveVariant === 'scale' && geometryRef.current) {
        const { dx, dy, sx, sy } = geometryRef.current;
        const t = 1 - p;
        panel.style.transform = `translate3d(${dx * t}px, ${dy * t}px, 0) scale(${lerp(1, sx, t)}, ${lerp(1, sy, t)})`;
        const rx = lerp(modalRadius, radius / sx, t);
        const ry = lerp(modalRadius, radius / sy, t);
        panel.style.borderRadius = `${rx}px / ${ry}px`;
        panel.style.opacity = '1';
        panel.style.setProperty('--mc-content-alpha', clamp((p - 0.12) / 0.55, 0, 1).toFixed(3));
        backdrop.style.opacity = String(clamp(p * 1.05, 0, 1));
        return;
      }

      if (effectiveVariant === 'fade') {
        panel.style.transform = `scale(${lerp(0.96, 1, p)})`;
        panel.style.borderRadius = `${modalRadius}px`;
        panel.style.opacity = String(p);
        panel.style.setProperty('--mc-content-alpha', '1');
        backdrop.style.opacity = String(p);
        return;
      }

      if (effectiveVariant === 'slide') {
        panel.style.transform = `translate3d(0, ${lerp(48, 0, p)}px, 0)`;
        panel.style.borderRadius = `${modalRadius}px`;
        panel.style.opacity = String(p);
        panel.style.setProperty('--mc-content-alpha', '1');
        backdrop.style.opacity = String(p);
        return;
      }

      panel.style.transform = 'none';
      panel.style.borderRadius = `${modalRadius}px`;
      panel.style.opacity = '1';
      panel.style.setProperty('--mc-content-alpha', '1');
      backdrop.style.opacity = '1';
    },
    [effectiveVariant, modalRadius, radius]
  );

  // Lock page scroll, move focus into the dialog, and restore both on close.
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const previousActive = document.activeElement;
    const scrollbar = Math.max(0, window.innerWidth - html.clientWidth);

    html.classList.add('cc-modal-open');
    if (scrollbar > 0) {
      html.style.setProperty('--cc-scrollbar-comp', `${scrollbar}px`);
      body.style.paddingRight = `${scrollbar}px`;
    }

    const focusTimer = window.setTimeout(() => panelRef.current?.focus?.({ preventScroll: true }), 0);
    const enterFrame = requestAnimationFrame(() => setEntered(true));

    return () => {
      window.clearTimeout(focusTimer);
      cancelAnimationFrame(enterFrame);
      html.classList.remove('cc-modal-open');
      html.style.removeProperty('--cc-scrollbar-comp');
      body.style.paddingRight = '';
      if (previousActive && typeof previousActive.focus === 'function' && previousActive.isConnected) {
        previousActive.focus({ preventScroll: true });
      }
    };
  }, []);

  // Escape to close + keep keyboard focus inside the dialog.
  useEffect(() => {
    const onKeyDown = (event) => {
      if (event.key === 'Escape' && closeOnEscape) {
        event.preventDefault();
        event.stopPropagation();
        onRequestClose();
        return;
      }
      if (event.key !== 'Tab') return;
      const panel = panelRef.current;
      if (!panel) return;
      const focusables = Array.from(
        panel.querySelectorAll(
          'a[href], button:not([disabled]), textarea:not([disabled]), input:not([disabled]), select:not([disabled]), [tabindex]:not([tabindex="-1"])'
        )
      ).filter((el) => el.getClientRects().length > 0);
      if (!focusables.length) {
        event.preventDefault();
        panel.focus();
        return;
      }
      const first = focusables[0];
      const last = focusables[focusables.length - 1];
      if (event.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        event.preventDefault();
        last.focus();
      } else if (!event.shiftKey && document.activeElement === last) {
        event.preventDefault();
        first.focus();
      }
    };
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
  }, [closeOnEscape, onRequestClose]);

  // Open / close transition driven by a spring (or instant when motion is reduced).
  useLayoutEffect(() => {
    const panel = panelRef.current;
    const backdrop = backdropRef.current;
    if (!panel || !backdrop) return undefined;

    geometryRef.current = measureGeometry();
    const start = closing ? progressRef.current : 0;
    progressRef.current = start;
    applyProgress(start);

    const target = closing ? 0 : 1;
    if (instant) {
      progressRef.current = target;
      applyProgress(target);
      if (closing) onClosed();
      return undefined;
    }

    const cancel = runSpring({
      from: start,
      to: target,
      stiffness,
      damping,
      onUpdate: (value) => {
        progressRef.current = value;
        applyProgress(value);
      },
      onComplete: () => {
        progressRef.current = target;
        applyProgress(target);
        if (closing) onClosed();
      }
    });
    return cancel;
  }, [closing, applyProgress, damping, instant, measureGeometry, onClosed, stiffness]);

  const onOverlayClick = (event) => {
    if (!closeOnBackdropClick) return;
    if (event.target === overlayRef.current || event.target === backdropRef.current) {
      onRequestClose();
    }
  };

  const label = ariaLabel || card.title || 'Details';
  const gradient = card.gradientColor || gradientColor;

  return (
    <div
      ref={overlayRef}
      className="cc-mc-overlay"
      data-mc-theme={theme}
      style={{
        '--mc-modal-r': `${modalRadius}px`,
        '--mc-modal-max-width': `${modalMaxWidth}px`,
        '--mc-image-height': `${imageHeight}px`,
        '--mc-gradient-pos': backdropGradientPosition
      }}
      onClick={onOverlayClick}
    >
      <div
        ref={backdropRef}
        className={`cc-mc-backdrop ${backdropClassName}`.trim()}
        style={{ '--mc-card-gradient': gradient }}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        className={`cc-mc-panel ${modalClassName}`.trim()}
        role="dialog"
        aria-modal="true"
        aria-label={label}
        tabIndex={-1}
      >
        {showCloseButton ? (
          <button
            ref={closeRef}
            type="button"
            className={`cc-mc-close${entered ? ' is-open' : ''}`}
            aria-label="Close"
            onClick={onRequestClose}
          >
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
              <path d="M12 5v14M5 12h14" />
            </svg>
          </button>
        ) : null}
        <div className="cc-mc-panel__inner">
          <div className="cc-mc-modal-media">
            <img src={card.imageUrl} alt="" decoding="async" draggable={false} />
          </div>
          <div className={`cc-mc-modal-content ${modalContentClassName}`.trim()}>
            {renderModalTitle ? (
              renderModalTitle(card)
            ) : (
              <h2 className="cc-mc-modal-title">{card.title}</h2>
            )}
            {renderModalContent ? (
              renderModalContent(card)
            ) : card.description ? (
              <p className="cc-mc-modal-desc">{card.description}</p>
            ) : null}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function ModalCards({
  cards = DEFAULT_CARDS,
  animationVariant = 'scale',
  animationSpeed = 'normal',
  springStiffness,
  springDamping,
  theme = 'auto',
  radius = 18,
  inset,
  cardAspectRatio = '4 / 3',
  modalMaxWidth = 768,
  imageHeight = 384,
  gradientColor = '#433d8b',
  backdropGradientPosition = '50% 10%',
  closeOnBackdropClick = true,
  closeOnEscape = true,
  showCloseButton = true,
  ariaLabel,
  onOpen,
  onClose,
  modalClassName = '',
  backdropClassName = '',
  className = '',
  modalContentClassName = '',
  renderCardTitle,
  renderCardMeta,
  renderCardDecor,
  renderModalTitle,
  renderModalContent,
  getCardAriaLabel,
  cardClassName
}) {
  const rootRef = useRef(null);
  const cardRefs = useRef(new Map());
  const closingRef = useRef(false);
  const [active, setActive] = useState(null);
  const [closing, setClosing] = useState(false);
  const [resolvedTheme, setResolvedTheme] = useState(theme === 'auto' ? 'dark' : theme);

  const preset = SPEED_PRESETS[animationSpeed] ?? SPEED_PRESETS.normal;
  const stiffness = springStiffness ?? preset?.stiffness ?? 210;
  const damping = springDamping ?? preset?.damping ?? 29;
  const instant = animationSpeed === 'none' || prefersReducedMotion();

  const insetPx = inset ?? Math.max(2, Math.round(radius / 5));
  const modalRadius = Math.round(radius * 1.65);

  const rootStyle = useMemo(
    () => ({
      '--mc-r': `${radius}px`,
      '--mc-p': `${insetPx}px`,
      '--mc-ri': `${Math.max(0, radius - insetPx)}px`,
      '--mc-card-aspect': cardAspectRatio
    }),
    [radius, insetPx, cardAspectRatio]
  );

  // Staggered scroll reveal for the cards (the route-level observer runs before
  // React islands mount, so the grid handles its own reveal).
  useEffect(() => {
    const root = rootRef.current;
    if (!root) return undefined;
    const cells = Array.from(root.querySelectorAll('.cc-mc-cell'));
    if (!cells.length) return undefined;
    if (prefersReducedMotion() || !('IntersectionObserver' in window)) {
      cells.forEach((cell) => cell.classList.add('is-revealed'));
      return undefined;
    }
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          if (!entry.isIntersecting) continue;
          entry.target.classList.add('is-revealed');
          observer.unobserve(entry.target);
        }
      },
      { threshold: 0.08, rootMargin: '0px 0px -4% 0px' }
    );
    cells.forEach((cell) => observer.observe(cell));
    return () => observer.disconnect();
  }, [cards.length]);

  const openCard = useCallback(
    (card, index) => {
      if (active) return;
      if (theme === 'auto') {
        const root = rootRef.current;
        const color = root ? getComputedStyle(root).color : '';
        const match = color.match(/rgba?\(([^)]+)\)/);
        if (match) {
          const [r, g, b] = match[1].split(',').map((part) => parseFloat(part));
          const luminance = (0.2126 * r + 0.7152 * g + 0.0722 * b) / 255;
          setResolvedTheme(luminance > 0.5 ? 'dark' : 'light');
        }
      } else {
        setResolvedTheme(theme);
      }
      closingRef.current = false;
      setClosing(false);
      setActive({ card, index });
      onOpen?.(card);
    },
    [active, onOpen, theme]
  );

  const requestClose = useCallback(() => {
    if (!active || closingRef.current) return;
    closingRef.current = true;
    setClosing(true);
    onClose?.(active.card);
  }, [active, onClose]);

  const handleClosed = useCallback(() => {
    closingRef.current = false;
    setActive(null);
    setClosing(false);
  }, []);

  const activeCardEl = active ? cardRefs.current.get(active.card.id ?? active.index) : null;

  return (
    <div ref={rootRef} className={`cc-mc-root ${className}`.trim()} style={rootStyle} data-mc-theme={resolvedTheme}>
      <div className="cc-mc-grid">
        {cards.map((card, index) => {
          const key = card.id ?? index;
          const isOpen = active?.card === card;
          return (
            <div
              className="cc-mc-cell cc-reveal-card"
              key={key}
              style={{ '--reveal-delay': `${Math.min(index * 0.08, 0.48).toFixed(2)}s` }}
            >
              <button
                type="button"
                ref={(el) => {
                  if (el) cardRefs.current.set(key, el);
                  else cardRefs.current.delete(key);
                }}
                className={`cc-mc-card${cardClassName ? ` ${cardClassName(card)}` : ''}`}
                aria-haspopup="dialog"
                aria-expanded={isOpen}
                aria-label={getCardAriaLabel ? getCardAriaLabel(card) : undefined}
                onClick={() => openCard(card, index)}
              >
                {renderCardDecor ? renderCardDecor(card) : null}
                <span className="cc-mc-card__media">
                  <img src={card.imageUrl} alt="" loading="lazy" decoding="async" draggable={false} />
                </span>
                <span className="cc-mc-card__body">
                  <span className="cc-mc-card__row">
                    <span className="cc-mc-card__title">
                      {renderCardTitle ? renderCardTitle(card) : card.title}
                    </span>
                    <span className="cc-mc-card__chip" aria-hidden="true">
                      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round">
                        <path d="M12 5v14M5 12h14" />
                      </svg>
                    </span>
                  </span>
                  {renderCardMeta ? <span className="cc-mc-card__meta">{renderCardMeta(card)}</span> : null}
                </span>
              </button>
            </div>
          );
        })}
      </div>
      {active
        ? createPortal(
            <Modal
              card={active.card}
              cardEl={activeCardEl}
              closing={closing}
              onRequestClose={requestClose}
              onClosed={handleClosed}
              animationVariant={animationVariant}
              stiffness={stiffness}
              damping={damping}
              instant={instant}
              theme={resolvedTheme}
              radius={radius}
              modalRadius={modalRadius}
              modalMaxWidth={modalMaxWidth}
              imageHeight={imageHeight}
              gradientColor={gradientColor}
              backdropGradientPosition={backdropGradientPosition}
              closeOnBackdropClick={closeOnBackdropClick}
              closeOnEscape={closeOnEscape}
              showCloseButton={showCloseButton}
              ariaLabel={ariaLabel}
              modalClassName={modalClassName}
              backdropClassName={backdropClassName}
              modalContentClassName={modalContentClassName}
              renderModalTitle={renderModalTitle}
              renderModalContent={renderModalContent}
            />,
            document.body
          )
        : null}
    </div>
  );
}
