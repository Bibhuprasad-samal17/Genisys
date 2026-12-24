/* ------------------------------------------------------------------ */
/*  Scroll progress bar, back-to-top, reveals and typewriters          */
/* ------------------------------------------------------------------ */

export const prefersReducedMotion = () =>
  typeof window !== 'undefined' &&
  window.matchMedia &&
  window.matchMedia('(prefers-reduced-motion: reduce)').matches;

const clamp = (v, min, max) => Math.max(min, Math.min(max, v));
const smooth = (from, to) => (prefersReducedMotion() ? 'auto' : from === to ? 'auto' : 'smooth');

/* ------------------------------------------------------------------ */
/*  Scroll UI — custom right-hand progress rail + back-to-top button   */
/* ------------------------------------------------------------------ */

export function initScrollUI() {
  const doc = document.documentElement;

  const bar = document.createElement('div');
  bar.setAttribute('aria-hidden', 'true');
  bar.dataset.ccScrollbar = 'true';
  Object.assign(bar.style, {
    position: 'fixed',
    top: '16px',
    right: '6px',
    bottom: '12px',
    width: '5px',
    borderRadius: '3px',
    background: 'rgba(255,255,255,0.08)',
    zIndex: '9999',
    cursor: 'pointer',
    opacity: '0',
    transition: 'opacity 0.25s ease',
    touchAction: 'none',
  });

  const thumb = document.createElement('div');
  Object.assign(thumb.style, {
    position: 'absolute',
    left: '0',
    top: '0',
    width: '100%',
    borderRadius: '3px',
    background: 'rgb(var(--site-600))',
    cursor: 'grab',
    willChange: 'transform',
    transition: 'background-color 0.2s ease',
  });
  bar.appendChild(thumb);
  document.body.appendChild(bar);

  const backBtn = document.createElement('button');
  backBtn.type = 'button';
  backBtn.setAttribute('aria-label', 'Scroll to top');
  backBtn.dataset.ccScrollTop = 'true';
  backBtn.className =
    'fixed bottom-6 right-4 md:right-8 z-[9990] flex h-11 w-11 items-center justify-center rounded-full bg-site-500 text-white hover:bg-site-400 active:scale-95 shadow-lg shadow-site-500/30 transition-all duration-300 outline-none opacity-0 translate-y-4 pointer-events-none';
  backBtn.innerHTML =
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-up h-5 w-5 stroke-[2.5]" aria-hidden="true"><path d="m5 12 7-7 7 7"></path><path d="M12 19V5"></path></svg>';
  backBtn.style.opacity = '0';
  backBtn.style.transform = 'translateY(1rem)';
  backBtn.style.pointerEvents = 'none';
  document.body.appendChild(backBtn);

  let trackH = 1;
  let thumbH = 1;
  let maxScroll = 1;
  let hidden = false;
  let dragging = false;
  let dragStartY = 0;
  let dragStartScroll = 0;

  const measure = () => {
    const scrollH = Math.max(doc.scrollHeight, document.body.scrollHeight);
    const clientH = doc.clientHeight || window.innerHeight;
    trackH = Math.max(1, window.innerHeight - 28);
    thumbH = clamp((trackH * clientH) / Math.max(1, scrollH), 28, trackH);
    maxScroll = Math.max(1, scrollH - clientH);
    thumb.style.height = `${thumbH}px`;
  };

  const update = () => {
    if (hidden) return;
    const y = window.scrollY || doc.scrollTop || 0;
    const progress = clamp(y / maxScroll, 0, 1);

    thumb.style.transform = `translateY(${progress * (trackH - thumbH)}px)`;
    bar.style.opacity = y > 8 ? '1' : '0';

    const showTop = y > 360;
    backBtn.style.opacity = showTop ? '1' : '0';
    backBtn.style.transform = showTop ? 'translateY(0)' : 'translateY(1rem)';
    backBtn.style.pointerEvents = showTop ? 'auto' : 'none';
    backBtn.classList.toggle('opacity-0', !showTop);
    backBtn.classList.toggle('translate-y-4', !showTop);
    backBtn.classList.toggle('pointer-events-none', !showTop);
  };

  let rafId = 0;
  const onScroll = () => {
    if (rafId) return;
    rafId = requestAnimationFrame(() => {
      rafId = 0;
      update();
    });
  };

  const refresh = () => {
    measure();
    update();
  };

  /* ---- thumb dragging ---- */
  const onThumbDown = (e) => {
    if (hidden) return;
    e.preventDefault();
    e.stopPropagation();
    dragging = true;
    dragStartY = e.clientY;
    dragStartScroll = window.scrollY || doc.scrollTop || 0;
    thumb.style.cursor = 'grabbing';
    thumb.style.background = 'rgb(var(--site-500))';
    try {
      thumb.setPointerCapture(e.pointerId);
    } catch (err) {
      /* ignore */
    }
    measure();
  };

  const onThumbMove = (e) => {
    if (!dragging) return;
    const usable = Math.max(1, trackH - thumbH);
    const deltaScroll = ((e.clientY - dragStartY) / usable) * maxScroll;
    window.scrollTo(0, clamp(dragStartScroll + deltaScroll, 0, maxScroll));
  };

  const endDrag = (e) => {
    if (!dragging) return;
    dragging = false;
    thumb.style.cursor = 'grab';
    thumb.style.background = 'rgb(var(--site-600))';
    try {
      if (e && e.pointerId !== undefined) thumb.releasePointerCapture(e.pointerId);
    } catch (err) {
      /* ignore */
    }
  };

  thumb.addEventListener('pointerdown', onThumbDown);
  thumb.addEventListener('pointermove', onThumbMove);
  thumb.addEventListener('pointerup', endDrag);
  thumb.addEventListener('pointercancel', endDrag);
  thumb.addEventListener('lostpointercapture', endDrag);

  /* ---- click on empty track ---- */
  bar.addEventListener('pointerdown', (e) => {
    if (e.target === thumb || hidden) return;
    e.preventDefault();
    const rect = bar.getBoundingClientRect();
    const usable = Math.max(1, trackH - thumbH);
    const top = clamp(e.clientY - rect.top - thumbH / 2, 0, usable);
    window.scrollTo({ top: (top / usable) * maxScroll, behavior: smooth(window.scrollY, (top / usable) * maxScroll) });
  });

  /* ---- back to top ---- */
  backBtn.addEventListener('click', () => {
    window.scrollTo({ top: 0, behavior: prefersReducedMotion() ? 'auto' : 'smooth' });
  });

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', refresh, { passive: true });
  window.addEventListener('orientationchange', refresh, { passive: true });
  window.addEventListener('load', refresh, { once: true });

  measure();
  update();

  return {
    refresh,
    setHidden(value) {
      hidden = !!value;
      bar.style.display = hidden ? 'none' : 'block';
      backBtn.style.display = hidden ? 'none' : '';
      if (!hidden) refresh();
    },
    destroy() {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', refresh);
      window.removeEventListener('orientationchange', refresh);
      cancelAnimationFrame(rafId);
      bar.remove();
      backBtn.remove();
    },
  };
}

/* ------------------------------------------------------------------ */
/*  Per-route animation controller                                     */
/* ------------------------------------------------------------------ */

/**
 * Wires up reveals, typewriters and the footer wordmark inside `root`.
 * Returns a controller with `destroy()` for route changes.
 */
export function initRouteAnimations(root) {
  const reduced = prefersReducedMotion();
  const timers = new Set();
  const observers = [];
  let destroyed = false;

  const later = (fn, ms) => {
    const id = window.setTimeout(() => {
      timers.delete(id);
      if (!destroyed) fn();
    }, ms);
    timers.add(id);
    return id;
  };

  /* ---------------------------- reveals --------------------------- */
  const revealEls = Array.from(root.querySelectorAll('[data-reveal]'));
  if (revealEls.length) {
    if (reduced || !('IntersectionObserver' in window)) {
      revealEls.forEach((el) => el.classList.add('is-revealed'));
    } else {
      const thresholds = [0, 0.1, 0.15, 0.2, 0.3];
      const revealObserver = new IntersectionObserver(
        (entries, observer) => {
          for (const entry of entries) {
            if (!entry.isIntersecting) continue;
            const el = entry.target;
            const need = parseFloat(el.dataset.revealThreshold || '0.12');
            const height = entry.boundingClientRect.height || 1;
            // Very tall blocks can never reach 15% visibility on small screens.
            const effective = height > window.innerHeight ? Math.min(need, (window.innerHeight * 0.7) / height) : need;
            if (entry.intersectionRatio >= effective) {
              el.classList.add('is-revealed');
              observer.unobserve(el);
            }
          }
        },
        { threshold: thresholds, rootMargin: '0px 0px -4% 0px' }
      );
      revealEls.forEach((el) => revealObserver.observe(el));
      observers.push(revealObserver);
    }
  }

  /* --------------------------- typewriters ------------------------ */
  const typeEls = Array.from(root.querySelectorAll('[data-typewriter]'));

  const finishTyping = (el) => {
    el.querySelectorAll('.tw-ch.is-pending').forEach((ch) => ch.classList.remove('is-pending'));
    el.dataset.twDone = 'true';
  };

  const startTyping = (el) => {
    if (destroyed || el.dataset.twStarted === 'true') return;
    el.dataset.twStarted = 'true';
    const chars = Array.from(el.querySelectorAll('.tw-ch'));
    if (!chars.length) return;

    if (reduced) {
      finishTyping(el);
      return;
    }

    const speed = Math.max(8, parseFloat(el.dataset.speed || '42'));
    const delay = Math.max(0, parseFloat(el.dataset.twDelay || '0'));

    let index = 0;
    const step = () => {
      if (destroyed) return;
      if (index >= chars.length) {
        el.dataset.twDone = 'true';
        return;
      }
      const ch = chars[index++];
      ch.classList.remove('is-pending');
      const char = ch.textContent || '';
      let pause = speed;
      if (char === ' ') pause = speed * 0.55;
      else if ('.,;:!?'.includes(char)) pause = speed * 2.6;
      else if (char === '/' || char === '-' || char === '_') pause = speed * 1.35;
      later(step, pause);
    };
    later(step, delay);
  };

  const loadTypeEls = [];
  const viewTypeEls = [];

  for (const el of typeEls) {
    const mode = el.dataset.twOn || 'view';
    if (reduced) {
      finishTyping(el);
      el.dataset.twStarted = 'true';
      continue;
    }
    if (mode === 'load') {
      loadTypeEls.push(el);
    } else {
      viewTypeEls.push(el);
    }
  }

  if (loadTypeEls.length) {
    // Let the DOM paint the pending (hidden) glyphs first.
    requestAnimationFrame(() => {
      if (destroyed) return;
      loadTypeEls.forEach((el, i) => startTyping(el));
    });
  }

  if (viewTypeEls.length && !reduced) {
    if ('IntersectionObserver' in window) {
      const typeObserver = new IntersectionObserver(
        (entries, observer) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              startTyping(entry.target);
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.15, rootMargin: '0px 0px -2% 0px' }
      );
      viewTypeEls.forEach((el) => typeObserver.observe(el));
      observers.push(typeObserver);
    } else {
      viewTypeEls.forEach((el) => startTyping(el));
    }
  }

  /* ------------------------ footer wordmark ----------------------- */
  const wordmark = root.querySelector('[data-footer-wordmark]');
  const letters = wordmark ? Array.from(wordmark.querySelectorAll('.footer-letter')) : [];

  const revealLetters = () => {
    if (!letters.length) return;
    const base = 0.04;
    letters.forEach((letter, i) => {
      if (reduced) {
        letter.style.transition = 'none';
        letter.classList.add('is-in');
        return;
      }
      letter.style.transition = `transform 0.85s cubic-bezier(0.22, 1.12, 0.36, 1) ${(i * base).toFixed(2)}s, opacity 0.4s ease ${(i * base).toFixed(2)}s`;
    });
    if (!reduced) {
      requestAnimationFrame(() => {
        if (destroyed) return;
        letters.forEach((letter) => letter.classList.add('is-in'));
      });
    }
  };

  if (wordmark && letters.length) {
    if (reduced || !('IntersectionObserver' in window)) {
      revealLetters();
    } else {
      const wordmarkObserver = new IntersectionObserver(
        (entries, observer) => {
          for (const entry of entries) {
            if (entry.isIntersecting) {
              revealLetters();
              observer.unobserve(entry.target);
            }
          }
        },
        { threshold: 0.15 }
      );
      wordmarkObserver.observe(wordmark);
      observers.push(wordmarkObserver);
    }
  }

  return {
    destroy() {
      destroyed = true;
      timers.forEach((id) => clearTimeout(id));
      timers.clear();
      observers.forEach((observer) => observer.disconnect());
      observers.length = 0;
    },
  };
}
