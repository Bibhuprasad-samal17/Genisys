import './styles.css';

import {
  ARTWORKS,
  NAV_LINKS,
  CONTACT_LINK,
  CONTACT_EMAIL,
  GMAIL_COMPOSE_BASE,
  SOCIALS,
  CONTRIBUTORS,
  EVENTS,
  EVENT_BY_SLUG,
  VERTICALS,
  STATS,
  TEAM,
  ACHIEVEMENTS,
  PROJECTS,
  MEMBERS,
  TIMELINE,
  PAGE_TITLES,
} from './data.js';
import { InfiniteCanvas } from './scene.js';
import { ANNIVERSARY_SPARKS } from './anniversarySparks.js';
import { initScrollUI, initRouteAnimations, prefersReducedMotion } from './animations.js';
import { mountGooeyNav } from './GooeyNavMount.jsx';
import { mountCardSwap } from './CardSwapMount.jsx';
import { mountInfiniteGallery } from './InfiniteGalleryMount.jsx';

/* ------------------------------------------------------------------ */
/*  Small helpers                                                      */
/* ------------------------------------------------------------------ */

const ESC_MAP = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
const esc = (value = '') => String(value).replace(/[&<>"']/g, (ch) => ESC_MAP[ch]);
const pad2 = (n) => String(n).padStart(2, '0');

const initialsOf = (name) =>
  String(name)
    .trim()
    .split(/\s+/)
    .slice(0, 2)
    .map((part) => part[0] || '')
    .join('')
    .toUpperCase();

/* ------------------------------------------------------------------ */
/*  Inline SVG icons                                                   */
/* ------------------------------------------------------------------ */

const ICONS = {
  arrowRight:
    '<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-arrow-right h-3.5 w-3.5 ml-1.5 transition-transform duration-300 group-hover:translate-x-1" aria-hidden="true"><path d="M5 12h14"></path><path d="m12 5 7 7-7 7"></path></svg>',
  maximize:
    '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-maximize2 lucide-maximize-2" aria-hidden="true"><path d="M15 3h6v6"></path><path d="m21 3-7 7"></path><path d="m3 21 7-7"></path><path d="M9 21H3v-6"></path></svg>',
  x: '<svg xmlns="http://www.w3.org/2000/svg" width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-x" aria-hidden="true"><path d="M18 6 6 18"></path><path d="m6 6 12 12"></path></svg>',
  share:
    '<svg viewBox="0 0 50 50" class="w-4 h-4" fill="currentColor"><path d="M30.3 13.7L25 8.4l-5.3 5.3-1.4-1.4L25 5.6l6.7 6.7z"></path><path d="M24 7h2v21h-2z"></path><path d="M35 40H15c-1.7 0-3-1.3-3-3V19c0-1.7 1.3-3 3-3h7v2h-7c-.6 0-1 .4-1 1v18c0 .6.4 1 1 1h20c.6 0 1-.4 1-1V19c0-.6-.4-1-1-1h-7v-2h7c1.7 0 3 1.3 3 3v18c0 1.7-1.3 3-3 3z"></path></svg>',
};

const SOCIAL_PATHS = {
  github:
    '<path d="M15 22v-4a4.8 4.8 0 0 0-1-3.5c3 0 6-2 6-5.5.08-1.25-.27-2.48-1-3.5.28-1.15.28-2.35 0-3.5 0 0-1 0-3 1.5-2.64-.5-5.36-.5-8 0C6 2 5 2 5 2c-.3 1.15-.3 2.35 0 3.5A5.403 5.403 0 0 0 4 9c0 3.5 3 5.5 6 5.5-.39.49-.68 1.05-.85 1.65-.17.6-.22 1.23-.15 1.85v4"></path><path d="M9 18c-4.51 2-5-2-7-2"></path>',
  linkedin:
    '<path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-2-2 2 2 0 0 0-2 2v7h-4v-7a6 6 0 0 1 6-6z"></path><rect width="4" height="12" x="2" y="9"></rect><circle cx="4" cy="4" r="2"></circle>',
  instagram:
    '<rect width="20" height="20" x="2" y="2" rx="5" ry="5"></rect><path d="M16 11.37A4 4 0 1 1 12.63 8 4 4 0 0 1 16 11.37z"></path><line x1="17.5" x2="17.51" y1="6.5" y2="6.5"></line>',
  mail: '<path d="m22 7-8.991 5.727a2 2 0 0 1-2.009 0L2 7"></path><rect x="2" y="4" width="20" height="16" rx="2"></rect>',
};

/* ------------------------------------------------------------------ */
/*  Template building blocks                                           */
/* ------------------------------------------------------------------ */

const HIDDEN_A11Y_STYLE =
  'position:absolute;width:1px;height:1px;padding:0;margin:-1px;overflow:hidden;clip:rect(0,0,0,0);border:0';

/**
 * A typed text block consumed by animations.js (`[data-typewriter]` + `.tw-ch`).
 */
function typedHTML(text, { className = '', charClass = '', twOn = 'view', speed = 45, delay = 0 } = {}) {
  const chars = Array.from(String(text))
    .map((ch) => `<span class="tw-ch is-pending${charClass ? ` ${charClass}` : ''}">${esc(ch)}</span>`)
    .join('');
  const delayAttr = delay ? ` data-tw-delay="${delay}"` : '';
  return `<span class="cc-type-text${className ? ` ${className}` : ''}" data-typewriter data-tw-on="${twOn}" data-speed="${speed}"${delayAttr}><span style="${HIDDEN_A11Y_STYLE}">${esc(text)}</span><span aria-hidden="true">${chars}</span></span>`;
}

function eventsHeadingHTML(prefix = 'recent_', suffix = 'events') {
  const chars = (str) =>
    Array.from(str)
      .map((ch) => `<span class="tw-ch is-pending">${esc(ch)}</span>`)
      .join('');
  return `<span class="cc-events-heading" data-typewriter data-tw-on="view" data-speed="75"><span style="${HIDDEN_A11Y_STYLE}">${esc(prefix + suffix)}</span><span aria-hidden="true" class="inline-flex items-baseline whitespace-nowrap"><span class="text-white">${chars(prefix)}</span><span class="inline-block ml-[1px] gradient-typewriter">${chars(suffix)}</span><span class="tw-caret inline-block ml-[1px] text-blue-400">_</span></span></span>`;
}

function navLinksHTML(activePath) {
  return NAV_LINKS.map((link) => {
    const active =
      link.href === '/'
        ? activePath === '/'
        : activePath === link.href || (link.key === 'events' && activePath.startsWith('/events/'));
    return `<a class="nav-link relative z-10 whitespace-nowrap px-2 lg:px-3 xl:px-4 py-1.5 font-mono text-[11px] lg:text-xs xl:text-sm tracking-normal lg:tracking-wider transition-colors duration-300 font-bold group ${
      active ? 'text-white' : 'text-white/50 hover:text-white/80'
    }" href="${esc(link.href)}">${
      active
        ? '<span class="absolute inset-0 rounded-full pointer-events-none z-0" style="background: rgb(var(--site-600)); opacity: 1;"></span>'
        : ''
    }<span class="relative z-10">${esc(link.label)}</span></a>`;
  }).join('');
}

function desktopHeaderHTML(activePath) {
  return `<header id="cc-desktop-header" class="fixed top-0 left-0 right-0 z-50 pt-4 px-4 md:px-5 hidden md:block" style="opacity: 1; transform: none;">
  <div class="max-w-6xl mx-auto relative">
    <nav class="relative isolate flex items-center justify-between gap-2 w-full transition-all duration-500 p-0 overflow-visible border-transparent bg-transparent backdrop-blur-none shadow-none">
      <a class="nav-link relative z-10 flex items-center gap-1.5 lg:gap-2 group shrink-0 transition-all duration-500 rounded-full border px-2.5 py-1 lg:px-3.5 xl:px-4 backdrop-blur-[12px] border-site-400/20 bg-black/60 shadow-[0_4px_16px_rgba(0,0,0,0.2)]" href="/">
        <div class="relative w-8 h-8 lg:w-9 lg:h-9 shrink-0">
          <img alt="Genisys" fetchpriority="high" loading="eager" decoding="async" data-nimg="fill" class="object-contain" style="position:absolute;height:100%;width:100%;left:0;top:0;right:0;bottom:0;color:transparent" src="/images/Genisys-cc.png" />
        </div>
        <div class="relative w-9 h-9 lg:w-11 lg:h-11 shrink-0">
          <img alt="SUIIT" fetchpriority="high" loading="eager" decoding="async" data-nimg="fill" class="object-contain" style="position:absolute;height:100%;width:100%;left:0;top:0;right:0;bottom:0;color:transparent" src="/images/logo-suiit.png" />
        </div>
      </a>
      <div id="cc-nav-links" class="relative z-10 flex items-center"></div>
      <div class="flex items-center gap-3">
        <a class="nav-link relative z-10 whitespace-nowrap inline-flex items-center justify-center px-2.5 py-1.5 font-mono text-[11px] font-bold rounded-full border transition-all duration-500 group overflow-hidden lg:px-4 lg:py-2 lg:text-xs xl:px-5 xl:text-sm backdrop-blur-[12px] border-site-400/20 bg-black/60 text-site-400 hover:text-white" href="/contact">
          <span class="relative z-10 flex items-center">./contact${ICONS.arrowRight}</span>
        </a>
      </div>
    </nav>
  </div>
</header>`;
}

function mobileMenuHTML() {
  const links = [...NAV_LINKS, CONTACT_LINK];
  const items = links
    .map(
      (link, i) => `<li class="sm-panel-itemWrap relative overflow-hidden leading-none" style="--i:${i}">
        <a class="sm-panel-item relative text-white/90 font-semibold text-[2.5rem] cursor-pointer leading-none tracking-[-1px] uppercase transition-[background,color] duration-150 ease-linear inline-block no-underline pr-[1.4em] font-mono" aria-label="Navigate to ${esc(link.label)}" data-index="${i + 1}" href="${esc(link.href)}">
          <span class="sm-panel-itemLabel inline-block [transform-origin:50%_100%] will-change-transform">${esc(link.label)}</span>
        </a>
      </li>`
    )
    .join('');

  return `<div class="md:hidden">
  <div class="sm-scope pointer-events-none z-[100] fixed top-0 left-0 w-screen h-screen overflow-hidden">
    <div id="cc-mobile-menu" class="staggered-menu-wrapper pointer-events-none relative w-full h-full z-40" style="--sm-accent:#5BC0BE" data-position="right">
      <div class="sm-prelayers absolute top-0 right-0 bottom-0 pointer-events-none z-[5]" aria-hidden="true">
        <div class="sm-prelayer absolute top-0 right-0 h-full w-full translate-x-0" style="background: rgb(91, 192, 190);"></div>
        <div class="sm-prelayer absolute top-0 right-0 h-full w-full translate-x-0" style="background: rgb(58, 80, 107);"></div>
        <div class="sm-prelayer absolute top-0 right-0 h-full w-full translate-x-0" style="background: rgb(28, 37, 65);"></div>
      </div>
      <header class="staggered-menu-header absolute top-0 left-0 w-full flex items-center justify-between px-4 pt-4 bg-transparent pointer-events-none z-20" aria-label="Main navigation header">
        <a class="sm-logo flex items-center gap-2 select-none pointer-events-auto rounded-full border border-site-400/20 bg-black/60 backdrop-blur-[12px] shadow-[0_4px_16px_rgba(0,0,0,0.2)] px-3.5 py-1" aria-label="Home" href="/">
          <img src="/images/Genisys-cc.png" alt="Genisys" class="sm-logo-img block h-9 w-9 object-contain" draggable="false" width="36" height="36" />
          <img src="/images/logo-suiit.png" alt="SUIIT" class="sm-logo-img block h-11 w-11 object-contain" draggable="false" width="44" height="44" />
        </a>
        <button id="cc-menu-toggle" class="sm-toggle relative w-11 h-11 flex items-center justify-center rounded-full border border-site-400/20 bg-black/60 backdrop-blur-[12px] shadow-[0_4px_16px_rgba(0,0,0,0.2)] text-white cursor-pointer pointer-events-auto transition-all duration-300" aria-label="Open menu" aria-expanded="false" aria-controls="staggered-menu-panel" type="button" style="color: rgb(255, 255, 255);">
          <span class="sm-toggle-textWrap hidden" aria-hidden="true"><span class="sm-toggle-textInner flex flex-col leading-none"><span class="sm-toggle-line block h-[1em] leading-none">Menu</span><span class="sm-toggle-line block h-[1em] leading-none">Close</span></span></span>
          <span class="sm-icon relative w-[18px] h-[18px] shrink-0 inline-flex items-center justify-center" aria-hidden="true">
            <span class="sm-icon-line sm-icon-line-top absolute left-1/2 top-1/2 w-full h-[2px] bg-current rounded-[2px]"></span>
            <span class="sm-icon-line sm-icon-line-mid absolute left-1/2 top-1/2 w-full h-[2px] bg-current rounded-[2px]"></span>
            <span class="sm-icon-line sm-icon-line-bot absolute left-1/2 top-1/2 w-full h-[2px] bg-current rounded-[2px]"></span>
          </span>
        </button>
      </header>
      <aside id="staggered-menu-panel" class="staggered-menu-panel absolute top-0 right-0 h-full flex flex-col justify-between p-[5em_1.5em_1.5em_1.5em] overflow-y-auto z-10 backdrop-blur-[20px] pointer-events-auto" aria-hidden="true">
        <div class="sm-panel-inner flex-1 flex flex-col justify-center">
          <ul class="sm-panel-list list-none m-0 p-0 flex flex-col gap-2" role="list" data-numbering="true">${items}</ul>
        </div>
      </aside>
    </div>
  </div>
</div>`;
}

const HERO_SPARKLES = [
  { top: '4%', left: '86%', size: 5, rgb: '91, 192, 190', glow: 20, delay: '0s', dur: '2.6s' },
  { top: '20%', left: '98%', size: 3, rgb: '58, 80, 107', glow: 12, delay: '0.4s', dur: '3.1s' },
  { top: '-6%', left: '62%', size: 3, rgb: '91, 192, 190', glow: 12, delay: '0.8s', dur: '2.8s' },
  { top: '88%', left: '10%', size: 4, rgb: '91, 192, 190', glow: 16, delay: '1.2s', dur: '3.3s' },
  { top: '100%', left: '26%', size: 3, rgb: '58, 80, 107', glow: 12, delay: '1.6s', dur: '2.5s' },
  { top: '46%', left: '-8%', size: 4, rgb: '91, 192, 190', glow: 16, delay: '2s', dur: '3.0s' },
  { top: '6%', left: '-6%', size: 3, rgb: '58, 80, 107', glow: 12, delay: '2.4s', dur: '2.9s' },
  { top: '78%', left: '94%', size: 3, rgb: '91, 192, 190', glow: 12, delay: '2.8s', dur: '3.2s' },
];

function heroHTML() {
  const sparkles = HERO_SPARKLES.map(
    (s) =>
      `<span class="cc-sparkle absolute rounded-full" style="top:${s.top};left:${s.left};width:${s.size}px;height:${s.size}px;background-color:rgb(${s.rgb});box-shadow:0 0 ${s.glow}px rgb(${s.rgb});--delay:${s.delay};--dur:${s.dur}"></span>`
  ).join('');

  return `<div id="cc-hero-scroll" class="relative w-full h-[320svh] bg-transparent">
  <section class="sticky top-0 w-full h-[100svh] overflow-hidden bg-transparent z-10">
  <section id="cc-hero-inner" class="cc-hero-inner absolute inset-0 w-full h-full flex flex-col items-center justify-center overflow-hidden pointer-events-none z-20 opacity-100 scale-100">
    <div class="relative z-10 flex flex-col items-center justify-center text-center max-w-5xl px-6 pointer-events-none">
      <div aria-hidden="true" class="pointer-events-none absolute left-1/2 top-1/2 -z-10 h-[190%] w-[150%] -translate-x-1/2 -translate-y-1/2" style="background:radial-gradient(closest-side at 50% 48%, rgba(11,19,43,0.92) 0%, rgba(11,19,43,0.86) 30%, rgba(11,19,43,0.6) 55%, rgba(11,19,43,0.24) 76%, rgba(11,19,43,0) 100%)"></div>
      <div class="cc-hero-enter cc-hero-enter--logo flex flex-col items-center mb-6 pointer-events-none">
        <div class="relative flex items-center justify-center w-[clamp(11rem,30vw,18rem)]">
          <div aria-hidden="true" class="pointer-events-none absolute inset-0 z-0">${sparkles}</div>
          <img alt="Genisys — 16 Years" width="320" height="238" decoding="async" data-nimg="1" class="relative z-10 w-full h-auto select-none drop-shadow-[0_10px_60px_rgba(91,192,190,0.28)]" style="color:transparent" src="/images/Genisys-Photoroom.png" />
        </div>
        <p class="mt-3 font-mono text-[min(2.6vw,0.65rem)] sm:text-xs tracking-[0.15em] sm:tracking-[0.35em] whitespace-nowrap text-gray-400 uppercase select-none [text-shadow:0_1px_12px_rgba(0,0,0,0.9)]">From Syntax To Solution</p>
        <h1 class="h-title font-artistic font-extrabold tracking-[0.02em] text-white select-none mt-2 leading-[0.95] uppercase whitespace-nowrap text-[clamp(1.25rem,5.6vw,4rem)] [text-shadow:0_2px_6px_rgba(0,0,0,0.65),0_10px_60px_rgba(0,0,0,0.85)]"><span class="text-[#5BC0BE]">&lt;</span>Genisys<span class="text-[#3A506B]">&gt;</span></h1>
      </div>
      <p class="cc-hero-enter cc-hero-enter--desc h-desc font-mono text-sm sm:text-base text-gray-300 max-w-lg leading-relaxed select-none pointer-events-none [text-shadow:0_1px_12px_rgba(0,0,0,0.9)]">Where curiosity meets code, and late-night ideas turn into real-world impact.</p>
    </div>
  </section>
  <div id="cc-hero-controls" class="absolute bottom-6 left-1/2 z-30 flex -translate-x-1/2 flex-col items-center gap-2.5">
    <button type="button" id="cc-explore-btn" aria-label="Explore canvas" class="cc-explore-btn inline-flex items-center gap-2.5 rounded-full border border-[#3A506B]/70 bg-[#0B132B]/80 px-4 py-2 backdrop-blur-md shadow-2xl shadow-black/40 transition hover:border-[#5BC0BE] hover:bg-[#1C2541]/90 cursor-pointer">
      <span class="text-[#5BC0BE] inline-flex items-center">${ICONS.maximize}</span>
      <span id="cc-hero-scroll-hint" class="font-mono text-[10px] font-semibold uppercase tracking-[0.2em] text-[#5BC0BE] whitespace-nowrap">Scroll to explore</span>
      <span class="h-1 w-16 overflow-hidden rounded-full bg-[#3A506B]/50">
        <span id="cc-hero-progress-fill" class="block h-full w-0 rounded-full bg-[#5BC0BE] transition-[width] duration-75 ease-out"></span>
      </span>
    </button>
  </div>
  <button type="button" id="cc-skip-hero" aria-label="Skip artwork animation" class="cc-skip-btn absolute bottom-6 right-5 sm:right-8 z-30 inline-flex h-10 items-center gap-2 rounded-full border border-[#3A506B]/70 bg-[#1C2541]/85 px-4 font-mono text-xs font-bold uppercase tracking-[0.16em] text-white shadow-2xl shadow-black/40 backdrop-blur-md transition hover:border-[#5BC0BE] hover:bg-[#3A506B]/80 hover:text-[#5BC0BE] cursor-pointer">Skip <span aria-hidden="true">↓</span></button>
  </section>
</div>`;
}

function eventCardHTML(event, index = 0) {
  const delay = Math.min(index * 0.08, 0.48).toFixed(2);
  return `<div class="h-full cc-reveal-card" data-reveal data-reveal-threshold="0.1" style="--reveal-delay:${delay}s">
    <a class="cc-event-card group relative rounded-3xl overflow-hidden border border-blue-500/15 bg-[var(--bg-card)] h-full flex flex-col cursor-pointer${
      event.anniversary ? ' anniversary-card' : ''
    }" href="${esc(event.href)}">
      ${event.anniversary ? ANNIVERSARY_SPARKS : ''}
      <div class="p-4 sm:p-5 pb-0 sm:pb-0 flex-shrink-0">
        <div class="relative w-full aspect-[4/5] rounded-2xl overflow-hidden bg-blue-950/20 border border-blue-500/10">
          <div class="absolute inset-0 transition-opacity duration-500 opacity-100">
            <img src="${esc(event.image)}" alt="${esc(event.title)}" loading="lazy" decoding="async" class="absolute inset-0 h-full w-full object-cover object-top" />
          </div>
        </div>
      </div>
      <div class="px-5 pt-5 pb-6 flex flex-col flex-1">
        ${event.anniversary ? '<span class="anniversary-badge">✦ 16 year celebration</span>' : ''}
        <h3 class="text-base sm:text-lg font-display font-bold text-white mb-4 line-clamp-2 leading-tight">${esc(event.title)}</h3>
        <div class="mb-3">
          <div class="text-sm font-condensed font-semibold text-white/90 leading-tight">${esc(event.date)}</div>
          <div class="text-xs text-blue-400 font-condensed mt-1">${esc(event.time)}</div>
        </div>
        <div class="text-xs sm:text-sm font-condensed text-white/70 line-clamp-1 mb-3">${esc(event.venue)}</div>
        <div class="flex items-center gap-2 pt-2 mt-auto">
          <div class="relative flex-1">
            <button type="button" data-view-event="${esc(event.href)}" class="relative w-full h-[36px] px-4 overflow-hidden rounded-full bg-blue-600 hover:bg-blue-500 text-white font-mono text-xs font-bold tracking-wider transition-colors duration-200 flex items-center justify-center gap-1"><span class="font-mono text-xs tracking-wide">./view →</span></button>
          </div>
          <button type="button" data-share-url="${esc(event.href)}" data-share-title="${esc(event.title)}" class="group/btn relative overflow-hidden inline-flex items-center justify-center w-[36px] h-[36px] rounded-full bg-blue-600/20 hover:bg-blue-600 text-blue-200 hover:text-white transition-colors duration-200 shrink-0" title="Share event" aria-label="Share ${esc(event.title)}">
            <span class="relative z-10 flex items-center justify-center">${ICONS.share}</span>
          </button>
        </div>
      </div>
    </a>
  </div>`;
}

function eventsSectionHTML() {
  const cards = EVENTS.map((event, i) => eventCardHTML(event, i)).join('');
  return `<section id="cc-events-section" class="relative py-20 md:py-28 overflow-hidden" style="background-color:var(--bg-base)">
  <div class="max-w-[90rem] mx-auto px-5 sm:px-8 md:px-16">
    <div class="cc-reveal-section" data-reveal data-reveal-threshold="0.15">
      <div class="font-mono text-base font-semibold tracking-[0.18em] uppercase text-blue-400/80 mb-5 flex items-start gap-2 h-[1.5em]">
        <span class="text-blue-500 shrink-0">$</span>
        ${typedHTML('cat ./recent-events.json', { charClass: 'text-blue-400/80', twOn: 'view', speed: 45 })}
      </div>
      <div class="mb-10 md:mb-14 flex flex-wrap items-end justify-between gap-6">
        <div class="overflow-hidden">
          <h2 class="cc-events-heading font-display leading-none" style="font-size:clamp(1.5rem, 7.5vw, 3.85rem);letter-spacing:-0.03em">${eventsHeadingHTML()}</h2>
        </div>
        <a class="nav-link shrink-0 inline-flex items-center gap-2 rounded-full border border-blue-500/30 bg-blue-950/20 px-4 py-2.5 font-mono text-xs font-bold uppercase tracking-wider text-blue-300 hover:text-white hover:bg-blue-600/30 transition-colors" href="/events">View all →</a>
      </div>
      <div class="mb-10 md:mb-14 h-px w-full" style="background:linear-gradient(to right, rgba(var(--accent),0.45), rgba(var(--accent-secondary),0.2), transparent)"></div>
    </div>
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">${cards}</div>
  </div>
</section>`;
}

function footerHTML() {
  const wordmark = Array.from('GENISYS')
    .map((ch) =>
      ch === ' '
        ? '<span class="inline-block">&nbsp;</span>'
        : `<span data-footer-letter="" class="footer-letter inline-block">${esc(ch)}</span>`
    )
    .join('');

  const socials = SOCIALS.map(
    (s) => `<a href="${esc(s.href)}" target="_blank" rel="noopener noreferrer" aria-label="${esc(s.label)}" class="group/social relative nav-link p-3 md:p-4 rounded-xl border border-white/5 text-white/50 hover:text-white transition-all duration-300 overflow-hidden" style="background-color:var(--bg-card)">
      <div class="absolute inset-0 bg-site-500/0 group-hover/social:bg-site-500/10 transition-colors duration-300 pointer-events-none"></div>
      <svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" class="lucide lucide-${esc(s.icon)} relative z-10 w-5 h-5 group-hover/social:scale-110 transition-transform duration-300 ease-out" aria-hidden="true">${SOCIAL_PATHS[s.icon] || ''}</svg>
    </a>`
  ).join('');

  const contributors = CONTRIBUTORS.map(
    (name, i) => `<span class="flex items-center"><span style="background:var(--gradient-text);-webkit-background-clip:text;-webkit-text-fill-color:transparent;background-clip:text">${esc(name)}</span>${
      i < CONTRIBUTORS.length - 1 ? '<span class="text-white/15 mx-1.5">/</span>' : ''
    }</span>`
  ).join('');

  return `<footer class="relative pt-14 md:pt-24 pb-10 md:pb-12 overflow-hidden" style="background-color:var(--bg-base)">
  <div class="absolute top-0 left-0 right-0 h-px" style="background:var(--gradient-separator)"></div>
  <div class="max-w-[90rem] mx-auto px-5 sm:px-8 md:px-16 relative z-10">
    <div class="font-mono text-base md:text-lg font-semibold tracking-[0.18em] uppercase text-site-400/80 flex items-start gap-2 h-[1.5em]">
      <span class="text-site-500 shrink-0">$</span>
      ${typedHTML('cat ./footer.md', { charClass: 'text-site-400/80', twOn: 'view', speed: 45 })}
    </div>
    <a class="group block mt-12 md:mt-20 select-none" aria-label="Genisys — home" href="/">
      <div aria-hidden="true" data-footer-wordmark class="footer-wordmark font-pixel font-bold text-center text-white whitespace-nowrap leading-[0.85]" style="font-size:clamp(1.75rem, 8.8vw, 8.5rem);letter-spacing:0.02em">${wordmark}</div>
    </a>
    <p class="mt-7 md:mt-10 text-center font-mono text-[0.7rem] sm:text-xs md:text-sm tracking-[0.2em] uppercase text-white/45" style="max-width:56rem;margin-left:auto;margin-right:auto">Genisys — The Web and Coding Society of Sambalpur University Institute Of Information Technology</p>
    <div class="mt-8 md:mt-10 flex justify-center gap-3 md:gap-4">${socials}</div>
    <div class="mt-9 md:mt-12 flex flex-wrap items-center justify-center gap-x-3 gap-y-2 font-mono text-xs tracking-wider text-white/45">
      <a href="${esc(GMAIL_COMPOSE_BASE)}" target="_blank" rel="noopener noreferrer" class="nav-link hover:text-site-400 transition-colors duration-200">${esc(CONTACT_EMAIL)}</a>
      <span class="text-white/15">/</span>
      <a href="https://maps.google.com/?q=Sambalpur+University+Institute+of+Information+Technology+Burla+Sambalpur" target="_blank" rel="noopener noreferrer" class="nav-link hover:text-site-400 transition-colors duration-200">Sambalpur University Institute of Information Technology, Burla, Sambalpur</a>
    </div>
    <div class="h-px w-full mt-9 md:mt-12 mb-8" style="background:var(--gradient-separator)"></div>
    <div class="flex flex-col sm:flex-row justify-between items-center gap-5">
      <span class="font-artistic text-[10px] sm:text-xs font-semibold tracking-[0.05em] uppercase text-white/40 text-center">Genisys — The Web and Coding Society of Sambalpur University Institute Of Information Technology © 2026</span>
      <div class="font-artistic text-[9px] sm:text-[11px] font-semibold tracking-[0.03em] uppercase flex w-full sm:w-auto items-center gap-y-1.5 gap-x-0.5 flex-wrap justify-center">
        <span class="text-site-500/70 mr-1">Build by</span>${contributors}
      </div>
    </div>
  </div>
</footer>`;
}

/* ------------------------------------------------------------------ */
/*  Subpages                                                           */
/* ------------------------------------------------------------------ */

const container = 'relative z-10 max-w-[90rem] mx-auto px-5 sm:px-8 md:px-16';

function subpageHero({ kicker, titleHtml, lead, back = '' }) {
  return `<section class="cc-subpage-hero">
  <div class="relative z-10 max-w-[90rem] mx-auto px-5 sm:px-8 md:px-16">
    ${back}
    <span class="cc-kicker">${esc(kicker)}</span>
    <h1 class="cc-subpage-title">${titleHtml}</h1>
    <p class="cc-subpage-lead">${esc(lead)}</p>
  </div>
</section>`;
}

function sectionHead(kicker, titleHtml) {
  return `<div class="cc-section-head"><span class="cc-kicker">${esc(kicker)}</span><h2 class="cc-section-title">${titleHtml}</h2></div>`;
}

function renderAbout() {
  const stats = STATS.map(
    (stat, i) => `<div class="cc-stat cc-glass cc-card-hover cc-reveal-card" data-reveal data-reveal-threshold="0.1" style="--reveal-delay:${(i * 0.06).toFixed(2)}s">
      <div class="cc-stat-value">${esc(stat.value)}<small>${esc(stat.suffix)}</small></div>
      <div class="cc-stat-label">${esc(stat.label)}</div>
    </div>`
  ).join('');

  const verticals = VERTICALS.map(
    (v, i) => `<article class="cc-item-card cc-glass cc-card-hover cc-reveal-card" data-reveal data-reveal-threshold="0.1" style="--reveal-delay:${(i * 0.05).toFixed(2)}s">
      <div class="cc-item-top"><span class="cc-item-mark">${esc(v.mark)}</span><span class="cc-chip">Vertical</span></div>
      <h3 class="cc-item-title">${esc(v.name)}</h3>
      <p class="cc-item-text">${esc(v.blurb)}</p>
    </article>`
  ).join('');

  const timeline = TIMELINE.map(
    (item) => `<div class="cc-timeline-item">
      <div class="cc-timeline-year">${esc(item.year)}</div>
      <div class="cc-timeline-title">${esc(item.title)}</div>
      <div class="cc-timeline-text">${esc(item.text)}</div>
    </div>`
  ).join('');

  return `<div class="cc-subpage">
  ${subpageHero({
    kicker: 'About · Est. 2011',
    titleHtml: '16 years of <em>building together</em>',
    lead: 'Genisys — The Web and Coding Society of Sambalpur University Institute Of Information Technology — is a student developer community where curiosity becomes craft. For sixteen years we have brought together learners, builders, designers and problem-solvers across every branch of Sambalpur University Institute of Information Technology.',
  })}
  <div class="${container} pb-20 cc-stack">
    <section class="cc-reveal-section cc-grid cc-grid-4" data-reveal data-reveal-threshold="0.1">${stats}</section>
    <section class="cc-reveal-section cc-grid cc-grid-2" data-reveal data-reveal-threshold="0.15">
      <div class="cc-glass cc-pad">
        ${sectionHead('Our mission', 'Learn by <em>building</em>')}
        <p class="cc-lede">We connect classroom fundamentals with the practical demands of industry through workshops, hackathons and collaborative projects.</p>
        <p class="cc-copy">From exploring intelligent systems and secure technologies to solving algorithmic problems, building applications and shaping visual experiences — there is more than one way to contribute. Different interests. Different strengths. A shared willingness to learn.</p>
      </div>
      <div class="cc-glass cc-pad">
        ${sectionHead('16 Years', '2011 — <em>2027</em>')}
        <p class="cc-copy">What began with a small group of students who wanted to learn by building is now a campus-wide community across six technical verticals.</p>
        <p class="cc-copy">Tech Parliament, Startup Bootcamp and HackVerse 2.0 celebrate sixteen years of ideas, effort and the people who made this community their own.</p>
        <div class="cc-cta-row"><a class="cc-btn-primary" href="/events">Explore events →</a><a class="cc-btn-ghost" href="/gallery">View gallery →</a></div>
      </div>
    </section>
    <section class="cc-reveal-section" data-reveal data-reveal-threshold="0.15">
      ${sectionHead('What we do', 'Six <em>verticals</em>')}
      <div class="cc-grid cc-grid-3">${verticals}</div>
    </section>
    <section class="cc-reveal-section" data-reveal data-reveal-threshold="0.15">
      ${sectionHead('Since 2011', '16 years in <em>commits</em>')}
      <div class="cc-timeline">${timeline}</div>
    </section>
    <section class="cc-cta-row" style="margin-top:0"><a class="cc-btn-primary" href="/team">Meet the team →</a><a class="cc-btn-ghost" href="/contact">Get in touch →</a></section>
  </div>
</div>`;
}

function renderTeam() {
  const cards = TEAM.map(
    (member, i) => `<article class="cc-item-card cc-glass cc-card-hover cc-reveal-card" data-reveal data-reveal-threshold="0.1" style="--reveal-delay:${(i * 0.06).toFixed(2)}s">
      <div class="cc-item-top"><span class="cc-item-mark">${esc(member.tag)}</span><span class="cc-chip">${esc(member.role)}</span></div>
      <h3 class="cc-item-title">${esc(member.name)}</h3>
      <p class="cc-item-role">${esc(member.role)}</p>
      <p class="cc-item-text">${esc(member.dept)}</p>
    </article>`
  ).join('');

  return `<div class="cc-subpage">
  ${subpageHero({
    kicker: 'Team · 2026–27',
    titleHtml: 'The people <em>behind the code</em>',
    lead: 'A faculty mentor, core committee, junior core, vertical leads and creative crews who keep the club learning, shipping and showing up for each other.',
  })}
  <div class="${container} pb-20 cc-stack">
    <section class="cc-reveal-section" data-reveal data-reveal-threshold="0.1">
      ${sectionHead('Core team', 'Built by <em>students</em>')}
      <div class="cc-grid cc-grid-3">${cards}</div>
    </section>
    <section class="cc-glass cc-pad cc-reveal-section" data-reveal data-reveal-threshold="0.15">
      <p class="cc-lede">Every vertical is mentored by seniors who have been exactly where you are. Want to lead a workshop, run a CTF or design the next poster? The team is always looking for people who care.</p>
      <div class="cc-cta-row"><a class="cc-btn-primary" href="/members">Meet the members →</a><a class="cc-btn-ghost" href="/contact">Join the conversation →</a></div>
    </section>
  </div>
</div>`;
}

function renderMembers() {
  const cards = MEMBERS.map(
    (member, i) => `<article class="cc-member-card cc-glass cc-card-hover cc-reveal-card" data-reveal data-reveal-threshold="0.1" style="--reveal-delay:${(i * 0.04).toFixed(2)}s">
      <span class="cc-avatar">${esc(initialsOf(member.name))}</span>
      <div class="cc-member-info">
        <h3 class="cc-member-name">${esc(member.name)}</h3>
        <div class="cc-member-handle">@${esc(member.handle)}</div>
        <div class="cc-chip-row"><span class="cc-chip">${esc(member.year)}</span><span class="cc-chip">${esc(member.vertical)}</span></div>
      </div>
    </article>`
  ).join('');

  const chips = VERTICALS.map((v) => `<span class="cc-chip">${esc(v.name)}</span>`).join('');

  return `<div class="cc-subpage">
  ${subpageHero({
    kicker: 'Members · Community',
    titleHtml: 'The <em>community</em>',
    lead: 'Hundreds of students across batches and branches learn, compete and build together. Here are a few of the people who make Genisys what it is.',
  })}
  <div class="${container} pb-20 cc-stack">
    <section class="cc-reveal-section" data-reveal data-reveal-threshold="0.1">
      ${sectionHead('Across verticals', 'Everyone has a <em>place</em>')}
      <div class="cc-chip-row">${chips}</div>
    </section>
    <section class="cc-reveal-section" data-reveal data-reveal-threshold="0.1">
      <div class="cc-grid cc-grid-3">${cards}</div>
    </section>
    <section class="cc-cta-row" style="margin-top:0"><a class="cc-btn-primary" href="/achievements">See our achievements →</a><a class="cc-btn-ghost" href="/contact">Get involved →</a></section>
  </div>
</div>`;
}

function renderAchievements() {
  const cards = ACHIEVEMENTS.map(
    (item, i) => `<article class="cc-achievement-card cc-glass cc-card-hover cc-reveal-card" data-reveal data-reveal-threshold="0.1" style="--reveal-delay:${(i * 0.05).toFixed(2)}s">
      <div class="cc-item-top"><span class="cc-item-mark">${esc(item.mark)}</span><span class="cc-chip">Achievement</span></div>
      <div class="cc-achievement-value">${esc(item.value)}<small>${esc(item.suffix)}</small></div>
      <h3 class="cc-item-title">${esc(item.title)}</h3>
      <p class="cc-item-text">${esc(item.text)}</p>
    </article>`
  ).join('');

  return `<div class="cc-subpage">
  ${subpageHero({
    kicker: 'Achievements · Impact',
    titleHtml: 'Milestones we <em>built</em>',
    lead: 'From hackathons and CTFs to open-source sprints and campus-wide drives, here is what the Genisys community has achieved together — and the projects that carry that story forward.',
  })}
  <div class="${container} pb-20 cc-stack">
    <section class="cc-reveal-section" data-reveal data-reveal-threshold="0.1">
      ${sectionHead('By the numbers', 'Achievements at a <em>glance</em>')}
      <div class="cc-grid cc-grid-3">${cards}</div>
    </section>
    <section class="cc-reveal-section" data-reveal data-reveal-threshold="0.1">
      ${sectionHead('Projects & initiatives', 'Things we have <em>shipped</em>')}
      <p class="cc-lede">Drag the front card, use the arrow keys, or let the stack cycle through the events and projects Genisys has built.</p>
      <div id="cc-projects-swap" class="cc-projects-swap" aria-label="Genisys projects"></div>
    </section>
    <section class="cc-cta-row" style="margin-top:0"><a class="cc-btn-primary" href="/events">Explore events →</a><a class="cc-btn-ghost" href="/team">Meet the team →</a></section>
  </div>
</div>`;
}

function setupAchievements(root) {
  const swap = root.querySelector('#cc-projects-swap');
  if (!swap) return null;
  return mountCardSwap(swap, PROJECTS);
}

function renderEventsPage() {
  const cards = EVENTS.map((event, i) => eventCardHTML(event, i)).join('');
  return `<div class="cc-subpage">
  ${subpageHero({
    kicker: 'Events · Recent',
    titleHtml: 'recent_<em>events</em>',
    lead: 'Hackathons, workshops, coding contests and celebrations from the tenth-anniversary year. Open any event to read the full recap and gallery details.',
  })}
  <div class="${container} pb-20">
    <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-5">${cards}</div>
  </div>
</div>`;
}

/* ------------------------------------------------------------------ */
/*  Markdown renderer for event descriptions                           */
/* ------------------------------------------------------------------ */

function inlineMarkdown(text) {
  const tokens = [];
  let out = esc(text);

  out = out.replace(/`([^`]+)`/g, (_, code) => {
    const idx = tokens.push(`<code>${code}</code>`) - 1;
    return `\u0000T${idx}\u0000`;
  });

  out = out.replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, (_, label, url) => {
    const idx = tokens.push(`<a href="${esc(url)}" target="_blank" rel="noopener noreferrer">${label}</a>`) - 1;
    return `\u0000T${idx}\u0000`;
  });

  out = out.replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>');
  out = out.replace(/(^|[^*])\*([^*\n]+)\*(?!\*)/g, '$1<em>$2</em>');

  out = out.replace(/\u0000T(\d+)\u0000/g, (_, idx) => tokens[Number(idx)] || '');
  return out;
}

function markdownToHtml(markdown) {
  const lines = String(markdown || '')
    .replace(/\r\n?/g, '\n')
    .split('\n');
  const html = [];
  let i = 0;

  const isSpecial = (line) =>
    /^\s*$/.test(line) ||
    /^#{1,6}\s+/.test(line) ||
    /^---+$/.test(line.trim()) ||
    /^>\s?/.test(line) ||
    /^\s*[-*+]\s+/.test(line) ||
    /^\s*\d+\.\s+/.test(line);

  while (i < lines.length) {
    const line = lines[i];

    if (/^\s*$/.test(line)) {
      i++;
      continue;
    }

    const heading = line.match(/^(#{1,6})\s+(.*)$/);
    if (heading) {
      const level = Math.min(6, heading[1].length);
      html.push(`<h${level}>${inlineMarkdown(heading[2].trim())}</h${level}>`);
      i++;
      continue;
    }

    if (/^---+$/.test(line.trim())) {
      html.push('<hr />');
      i++;
      continue;
    }

    if (/^>\s?/.test(line)) {
      const parts = [];
      while (i < lines.length && /^>\s?/.test(lines[i])) {
        parts.push(lines[i].replace(/^>\s?/, ''));
        i++;
      }
      html.push(`<blockquote>${parts.map(inlineMarkdown).join('<br />')}</blockquote>`);
      continue;
    }

    if (/^\s*[-*+]\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*[-*+]\s+/.test(lines[i])) {
        items.push(`<li>${inlineMarkdown(lines[i].replace(/^\s*[-*+]\s+/, ''))}</li>`);
        i++;
      }
      html.push(`<ul>${items.join('')}</ul>`);
      continue;
    }

    if (/^\s*\d+\.\s+/.test(line)) {
      const items = [];
      while (i < lines.length && /^\s*\d+\.\s+/.test(lines[i])) {
        items.push(`<li>${inlineMarkdown(lines[i].replace(/^\s*\d+\.\s+/, ''))}</li>`);
        i++;
      }
      html.push(`<ol>${items.join('')}</ol>`);
      continue;
    }

    const paragraph = [line];
    i++;
    while (i < lines.length && !isSpecial(lines[i])) {
      paragraph.push(lines[i]);
      i++;
    }
    html.push(`<p>${inlineMarkdown(paragraph.join(' '))}</p>`);
  }

  return html.join('\n');
}

function renderEventDetail(event) {
  let description = event.description || '';
  if (event.slug !== 'general-body-meeting-dec-7-2026') {
    description = description.replace(/^#\s+[^\n]*\n+/, '');
  }
  const bodyHtml = markdownToHtml(description);

  const metaItems = [
    ['Date', event.meta?.dateLong],
    ['Time', event.meta?.timeLong],
    ['Venue', event.meta?.venueLong],
    ['Hosts', event.meta?.hosts],
    ['Highlights', event.meta?.attendance],
  ]
    .filter(([, value]) => value)
    .map(
      ([label, value]) => `<div class="cc-meta-item"><div class="cc-meta-label">${esc(label)}</div><div class="cc-meta-value">${esc(value)}</div></div>`
    )
    .join('');

  return `<div class="cc-subpage">
  ${subpageHero({
    kicker: `Event · ${event.date}`,
    titleHtml: esc(event.title),
    lead: `${event.date} · ${event.time} · ${event.venue === '-' ? 'Sambalpur University Institute of Information Technology' : event.venue}`,
    back: '<a class="cc-back-link" href="/events">← Back to events</a>',
  }).replace('class="cc-subpage-title"', 'class="cc-subpage-title cc-subpage-title--event"')}
  <div class="${container} pb-20">
    <div class="cc-event-layout">
      <div class="cc-event-cover cc-glass">
        <img src="${esc(event.image)}" alt="${esc(event.title)}" decoding="async" />
      </div>
      <aside class="cc-event-meta cc-glass">
        <div class="cc-meta-list">${metaItems}</div>
        <button type="button" class="cc-btn-primary cc-event-share" data-share-url="${esc(event.href)}" data-share-title="${esc(event.title)}">${ICONS.share} Share event</button>
      </aside>
    </div>
    <article class="cc-prose cc-pad cc-glass cc-event-prose cc-reveal-section" data-reveal data-reveal-threshold="0.05">${bodyHtml}</article>
  </div>
</div>`;
}

function renderGallery() {
  const items = ARTWORKS.map(
    (art, i) => `<button type="button" class="cc-gallery-item" data-gallery-index="${i}" aria-label="Open artwork ${i + 1}">
      <img src="${esc(art.url)}" alt="Artwork ${i + 1}" width="${art.width || 800}" height="${art.height || 600}" loading="lazy" decoding="async" />
    </button>`
  ).join('');

  const lightbox = `<div class="cc-lightbox" id="cc-lightbox" role="dialog" aria-modal="true" aria-label="Artwork preview" aria-hidden="true">
    <button type="button" class="cc-lightbox-close" aria-label="Close artwork preview">×</button>
    <button type="button" class="cc-lightbox-nav cc-lightbox-prev" aria-label="Previous artwork">←</button>
    <img alt="" src="" />
    <button type="button" class="cc-lightbox-nav cc-lightbox-next" aria-label="Next artwork">→</button>
    <span class="cc-lightbox-counter"></span>
  </div>`;

  return `<div class="cc-subpage">
  ${subpageHero({
    kicker: `Gallery · ${ARTWORKS.length} artworks`,
    titleHtml: 'Fragments of <em>16 years</em>',
    lead: 'A living wall of moments from the Genisys canvas — drift through the infinite 3D field or open any artwork full size.',
  })}
  <div class="${container} pb-20 cc-stack">
    <section class="cc-infinite-gallery-section cc-reveal-section" data-reveal data-reveal-threshold="0.08">
      ${sectionHead('Infinite Gallery · 3D', 'Drift through the <em>field</em>')}
      <p class="cc-lede cc-infinite-gallery-lede">An endless field of Genisys artworks suspended in 3D. Drag to drift, scroll or pinch to fly, and click any piece to bring it into focus.</p>
      <div class="cc-infinite-shell cc-glass">
        <div id="cc-infinite-gallery" class="cc-infinite-gallery"></div>
      </div>
    </section>
    <section class="cc-reveal-section" data-reveal data-reveal-threshold="0.03">
      ${sectionHead('Archive', 'The full <em>collection</em>')}
      <div class="cc-gallery-grid">${items}</div>
    </section>
  </div>
  ${lightbox}
</div>`;
}

function setupGalleryLightbox(root) {
  const lightbox = root.querySelector('#cc-lightbox');
  if (!lightbox) return null;
  const imgEl = lightbox.querySelector('img');
  const counter = lightbox.querySelector('.cc-lightbox-counter');
  const closeBtn = lightbox.querySelector('.cc-lightbox-close');
  const prevBtn = lightbox.querySelector('.cc-lightbox-prev');
  const nextBtn = lightbox.querySelector('.cc-lightbox-next');
  let current = 0;
  let open = false;

  const render = () => {
    const art = ARTWORKS[current];
    if (!art) return;
    imgEl.src = art.url;
    imgEl.alt = `Artwork ${current + 1}`;
    counter.textContent = `${current + 1} / ${ARTWORKS.length}`;
  };

  const openAt = (index) => {
    current = ((index % ARTWORKS.length) + ARTWORKS.length) % ARTWORKS.length;
    render();
    open = true;
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  };

  const close = () => {
    if (!open) return;
    open = false;
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
  };

  const step = (delta) => {
    if (!open) return;
    current = (current + delta + ARTWORKS.length) % ARTWORKS.length;
    render();
  };

  const onGridClick = (e) => {
    const trigger = e.target.closest('[data-gallery-index]');
    if (!trigger) return;
    openAt(Number(trigger.dataset.galleryIndex || 0));
  };

  const onBackdropClick = (e) => {
    if (e.target === lightbox) close();
  };

  const onKeyDown = (e) => {
    if (!open) return;
    if (e.key === 'Escape') {
      e.preventDefault();
      close();
    } else if (e.key === 'ArrowLeft') {
      e.preventDefault();
      step(-1);
    } else if (e.key === 'ArrowRight') {
      e.preventDefault();
      step(1);
    }
  };

  const onClose = () => close();
  const onPrev = () => step(-1);
  const onNext = () => step(1);

  root.addEventListener('click', onGridClick);
  lightbox.addEventListener('click', onBackdropClick);
  closeBtn.addEventListener('click', onClose);
  prevBtn.addEventListener('click', onPrev);
  nextBtn.addEventListener('click', onNext);
  document.addEventListener('keydown', onKeyDown);

  return () => {
    root.removeEventListener('click', onGridClick);
    lightbox.removeEventListener('click', onBackdropClick);
    closeBtn.removeEventListener('click', onClose);
    prevBtn.removeEventListener('click', onPrev);
    nextBtn.removeEventListener('click', onNext);
    document.removeEventListener('keydown', onKeyDown);
    document.body.style.overflow = '';
  };
}

function setupGallery(root) {
  const cleanupLightbox = setupGalleryLightbox(root);
  const galleryMount = root.querySelector('#cc-infinite-gallery');
  const cleanupGallery = galleryMount ? mountInfiniteGallery(galleryMount, ARTWORKS) : null;

  return () => {
    if (typeof cleanupGallery === 'function') cleanupGallery();
    if (typeof cleanupLightbox === 'function') cleanupLightbox();
  };
}

function renderContact() {
  const socialLinks = SOCIALS.map(
    (s) => `<a class="cc-contact-link" href="${esc(s.href)}"${s.href.startsWith('http') ? ' target="_blank" rel="noopener noreferrer"' : ''}>${esc(s.label)}</a>`
  ).join('');

  return `<div class="cc-subpage">
  ${subpageHero({
    kicker: 'Contact',
    titleHtml: 'Let’s <em>talk</em>',
    lead: 'Ideas for a workshop, a collab, a sponsor conversation or just want to say hi? Drop us a line — we read everything.',
  })}
  <div class="${container} pb-20">
    <div class="cc-contact-grid cc-reveal-section" data-reveal data-reveal-threshold="0.1">
      <aside class="cc-contact-info cc-glass cc-pad">
        <div class="cc-contact-block">
          <div class="cc-meta-label">Email</div>
          <a class="cc-contact-link" href="${esc(GMAIL_COMPOSE_BASE)}" target="_blank" rel="noopener noreferrer">${esc(CONTACT_EMAIL)}</a>
        </div>
        <div class="cc-contact-block">
          <div class="cc-meta-label">Find us</div>
          <p class="cc-copy" style="margin:0">Sambalpur University Institute of Information Technology, Burla, Sambalpur, Odisha</p>
        </div>
        <div class="cc-contact-block">
          <div class="cc-meta-label">Socials</div>
          <div class="cc-contact-links">${socialLinks}</div>
        </div>
        <div class="cc-contact-block">
          <div class="cc-meta-label">For sponsors & collaborators</div>
          <p class="cc-copy" style="margin:0">We partner with teams who want to help students build real things. Tell us what you have in mind.</p>
        </div>
      </aside>
      <form id="cc-contact-form" class="cc-contact-form cc-glass cc-pad" novalidate>
        <label class="cc-field">Name
          <input class="cc-input" name="name" type="text" autocomplete="name" required placeholder="Ada Lovelace" />
        </label>
        <label class="cc-field">Email
          <input class="cc-input" name="email" type="email" autocomplete="email" required placeholder="you@suiit.ac.in" />
        </label>
        <label class="cc-field">Message
          <textarea class="cc-input" name="message" rows="6" required placeholder="What would you like to build with us?"></textarea>
        </label>
        <input type="text" name="_honey" class="cc-honeypot" tabindex="-1" autocomplete="off" aria-hidden="true" />
        <p class="cc-form-note">This form opens Gmail with your message pre-filled and addressed to genisys.codingclub@suiit.ac.in — you’ll send it from your own inbox.</p>
        <div class="cc-form-status" data-form-status role="status" aria-live="polite"></div>
        <button type="submit" class="cc-btn-primary">Send message →</button>
      </form>
    </div>
  </div>
</div>`;
}

function setupContactForm(root) {
  const form = root.querySelector('#cc-contact-form');
  if (!form) return null;
  const status = form.querySelector('[data-form-status]');

  const setStatus = (message, type = '') => {
    if (!status) return;
    status.textContent = message;
    status.dataset.state = type;
  };

  const onSubmit = (e) => {
    e.preventDefault();
    const data = new FormData(form);
    const name = String(data.get('name') || '').trim();
    const email = String(data.get('email') || '').trim();
    const message = String(data.get('message') || '').trim();

    if (!name || !email || !message) {
      setStatus('Please fill in your name, email and message.', 'error');
      return;
    }
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
      setStatus('Please enter a valid email address.', 'error');
      return;
    }

    const subject = `Hello from ${name}`;
    const body = `Name: ${name}\nEmail: ${email}\n\n${message}`;
    const gmailUrl = `${GMAIL_COMPOSE_BASE}&su=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;

    const opened = window.open(gmailUrl, '_blank', 'noopener,noreferrer');
    if (opened) {
      setStatus('Gmail opened in a new tab with your message ready to send.', 'success');
    } else {
      setStatus(`Couldn’t open Gmail automatically. Please allow pop-ups or email us directly at ${CONTACT_EMAIL}.`, 'error');
    }
  };

  form.addEventListener('submit', onSubmit);
  return () => form.removeEventListener('submit', onSubmit);
}

function render404() {
  return `<div class="cc-subpage">
  <div class="${container}">
    <div class="cc-404">
      <span class="cc-kicker">Error 404</span>
      <div class="cc-404-code">404</div>
      <p class="cc-lede">That route took a wrong turn somewhere in the stack. Let’s get you back to familiar territory.</p>
      <div class="cc-cta-row" style="margin-top:0"><a class="cc-btn-primary" href="/">Back to home →</a><a class="cc-btn-ghost" href="/events">Browse events →</a></div>
    </div>
  </div>
</div>`;
}

/* ------------------------------------------------------------------ */
/*  Route table                                                        */
/* ------------------------------------------------------------------ */

function resolveRoute(path) {
  if (path === '/') {
    return {
      title: 'GENISYS',
      html: `<div class="cc-main-transition transition-opacity duration-700 ease-out" id="cc-main-wrap">
        <main class="relative overflow-visible min-h-screen">
          <div class="relative w-full">${heroHTML()}${eventsSectionHTML()}</div>
        </main>
        ${footerHTML()}
      </div>`,
    };
  }

  if (path === '/about') return { title: PAGE_TITLES[path], html: `${renderAbout()}${footerHTML()}` };
  if (path === '/team') return { title: PAGE_TITLES[path], html: `${renderTeam()}${footerHTML()}` };
  if (path === '/members') return { title: PAGE_TITLES[path], html: `${renderMembers()}${footerHTML()}` };
  if (path === '/achievements') {
    return {
      title: PAGE_TITLES[path],
      html: `${renderAchievements()}${footerHTML()}`,
      setup: setupAchievements,
    };
  }
  if (path === '/events') return { title: PAGE_TITLES[path], html: `${renderEventsPage()}${footerHTML()}` };
  if (path === '/gallery') {
    return { title: PAGE_TITLES[path], html: `${renderGallery()}${footerHTML()}`, setup: setupGallery };
  }
  if (path === '/contact') {
    return { title: PAGE_TITLES[path], html: `${renderContact()}${footerHTML()}`, setup: setupContactForm };
  }
  if (path.startsWith('/events/')) {
    const slug = path.slice('/events/'.length);
    const event = EVENT_BY_SLUG[slug];
    if (event) {
      return { title: `${event.title} — Genisys`, html: `${renderEventDetail(event)}${footerHTML()}` };
    }
  }

  return { title: 'Not Found — Genisys', html: `${render404()}${footerHTML()}` };
}

/* ------------------------------------------------------------------ */
/*  App shell + router state                                           */
/* ------------------------------------------------------------------ */

const app = document.getElementById('app');
let scrollUI = null;
let scene = null;
let routeAnim = null;
let routeCleanup = null;
let exploring = false;
let menuOpen = false;
let currentPath = null;
let toastEl = null;
let toastTimer = 0;

function renderShell() {
  app.innerHTML = `${desktopHeaderHTML('/')}
${mobileMenuHTML()}
<div id="cc-scene" class="cc-scene-wrapper fixed inset-0 pointer-events-none transition-opacity duration-700 ease-out" style="opacity:1;z-index:0;pointer-events:none">
  <div class="style-module__PgqWWW__container">
    <div class="style-module__PgqWWW__canvas">
      <div id="cc-scene-mount"></div>
    </div>
  </div>
</div>
<div id="cc-hud" class="pointer-events-none fixed inset-x-0 bottom-6 z-40 flex flex-col items-center gap-3 px-4"></div>
<div id="cc-route"></div>`;
}

function normalizePath(path) {
  let p = path || '/';
  if (p === '/index.html') p = '/';
  if (p.length > 1 && p.endsWith('/')) p = p.slice(0, -1);
  return p;
}

function updateNav(path) {
  const nav = document.getElementById('cc-nav-links');
  if (nav) mountGooeyNav(nav, NAV_LINKS, path);
}

function renderRoute(path) {
  let normalized = normalizePath(path);
  if (normalized === '/leaderboard') {
    normalized = '/achievements';
    history.replaceState({}, '', normalized);
  }
  currentPath = normalized;

  if (routeCleanup) {
    try {
      routeCleanup();
    } catch (err) {
      console.error('Route cleanup failed', err);
    }
    routeCleanup = null;
  }
  if (routeAnim) {
    routeAnim.destroy();
    routeAnim = null;
  }

  const routeRoot = document.getElementById('cc-route');
  if (!routeRoot) return;
  const resolved = resolveRoute(normalized);
  routeRoot.innerHTML = resolved.html;
  document.title = resolved.title;
  updateNav(normalized);
  window.scrollTo(0, 0);

  routeAnim = initRouteAnimations(routeRoot);
  if (resolved.setup) {
    try {
      routeCleanup = resolved.setup(routeRoot) || null;
    } catch (err) {
      console.error('Route setup failed', err);
    }
  }

  if (scrollUI) {
    scrollUI.refresh();
    requestAnimationFrame(() => scrollUI && scrollUI.refresh());
  }
  routeRoot.querySelectorAll('img').forEach((img) => {
    if (!img.complete) {
      img.addEventListener('load', () => scrollUI && scrollUI.refresh(), { once: true });
      img.addEventListener('error', () => scrollUI && scrollUI.refresh(), { once: true });
    }
  });
}

function navigate(path, { push = true } = {}) {
  const target = normalizePath(path);
  if (exploring) exitExplore();
  if (menuOpen) setMenu(false);
  if (target !== location.pathname) {
    if (push) history.pushState({}, '', target);
    else history.replaceState({}, '', target);
  }
  renderRoute(target);
}

/* ------------------------------------------------------------------ */
/*  Mobile menu                                                        */
/* ------------------------------------------------------------------ */

function setMenu(open) {
  const wrapper = document.getElementById('cc-mobile-menu');
  const toggle = document.getElementById('cc-menu-toggle');
  const panel = document.getElementById('staggered-menu-panel');
  if (!wrapper || !toggle || !panel) return;
  menuOpen = !!open;
  wrapper.classList.toggle('is-open', menuOpen);
  toggle.classList.toggle('is-open', menuOpen);
  toggle.setAttribute('aria-expanded', menuOpen ? 'true' : 'false');
  toggle.setAttribute('aria-label', menuOpen ? 'Close menu' : 'Open menu');
  panel.setAttribute('aria-hidden', menuOpen ? 'false' : 'true');
  document.documentElement.classList.toggle('cc-menu-open', menuOpen);
  document.body.classList.toggle('cc-menu-open', menuOpen);
}

/* ------------------------------------------------------------------ */
/*  Explore mode                                                       */
/* ------------------------------------------------------------------ */

function hudHTML() {
  const kbd = (label) =>
    `<kbd class="min-w-[1.5rem] rounded-md border border-white/15 bg-white/[0.07] px-1.5 py-0.5 text-center font-mono text-[10px] font-semibold uppercase leading-4 text-white/85">${label}</kbd>`;

  return `<div class="cc-hud-pill flex items-center gap-4 rounded-full border border-white/10 bg-black/60 py-2 pl-4 pr-5 shadow-2xl shadow-black/40 backdrop-blur-md">
    <span class="flex items-center gap-2 font-mono text-[11px] font-medium text-white/90"><span class="h-1.5 w-1.5 rounded-full bg-blue-400"></span>canvas</span>
    <span class="h-4 w-px bg-white/15"></span>
    <span class="flex items-center gap-2 font-sans text-xs text-white/50"><span class="flex items-center gap-1">${kbd('drag')}</span>pan</span>
    <span class="flex items-center gap-2 font-sans text-xs text-white/50"><span class="flex items-center gap-1">${kbd('W')}${kbd('A')}${kbd('S')}${kbd('D')}</span>move</span>
    <span class="flex items-center gap-2 font-sans text-xs text-white/50"><span class="flex items-center gap-1">${kbd('Q')}${kbd('E')}</span>up / down</span>
    <span class="flex items-center gap-2 font-sans text-xs text-white/50"><span class="flex items-center gap-1">${kbd('scroll')}</span>zoom</span>
  </div>
  <button type="button" id="cc-exit-explore" aria-label="Exit explore mode" class="cc-hud-exit pointer-events-auto inline-flex h-10 items-center gap-2 rounded-full border border-white/15 bg-black/60 px-4 font-sans text-sm font-medium text-white shadow-2xl shadow-black/40 backdrop-blur-md transition-colors hover:border-white/30 hover:bg-white/10">${ICONS.x}Exit<span class="font-mono text-[10px] text-white/40">esc</span></button>`;
}

function applySceneMode(interactive) {
  const wrap = document.getElementById('cc-scene');
  if (!wrap) return;
  wrap.style.opacity = '1';
  wrap.style.zIndex = interactive ? '35' : '0';
  wrap.style.pointerEvents = interactive ? 'auto' : 'none';
}

function enterExplore() {
  if (exploring || currentPath !== '/') return;
  if (menuOpen) setMenu(false);
  exploring = true;

  const heroInner = document.getElementById('cc-hero-inner');
  const mainWrap = document.getElementById('cc-main-wrap');
  const exploreBtn = document.getElementById('cc-explore-btn');
  const heroControls = document.getElementById('cc-hero-controls');
  const skipBtn = document.getElementById('cc-skip-hero');
  const route = document.getElementById('cc-route');
  const hud = document.getElementById('cc-hud');

  if (heroInner) heroInner.classList.add('is-exploring');
  if (mainWrap) mainWrap.classList.add('is-exploring');
  if (exploreBtn) {
    exploreBtn.classList.add('is-hidden');
    exploreBtn.setAttribute('aria-hidden', 'true');
    exploreBtn.tabIndex = -1;
  }
  if (heroControls) heroControls.classList.add('opacity-0', 'pointer-events-none');
  if (skipBtn) skipBtn.classList.add('opacity-0', 'pointer-events-none');
  if (route) route.setAttribute('aria-hidden', 'true');
  applySceneMode(true);
  if (scene) scene.setInteractive(true);
  document.documentElement.classList.add('cc-explore-open');
  document.body.classList.add('cc-explore-open');
  if (scrollUI) scrollUI.setHidden(true);
  if (hud) hud.innerHTML = hudHTML();
}

function exitExplore() {
  if (!exploring) return;
  exploring = false;

  const heroInner = document.getElementById('cc-hero-inner');
  const mainWrap = document.getElementById('cc-main-wrap');
  const exploreBtn = document.getElementById('cc-explore-btn');
  const heroControls = document.getElementById('cc-hero-controls');
  const skipBtn = document.getElementById('cc-skip-hero');
  const route = document.getElementById('cc-route');
  const hud = document.getElementById('cc-hud');

  if (heroInner) heroInner.classList.remove('is-exploring');
  if (mainWrap) mainWrap.classList.remove('is-exploring');
  if (exploreBtn) {
    exploreBtn.classList.remove('is-hidden');
    exploreBtn.removeAttribute('aria-hidden');
    exploreBtn.tabIndex = 0;
  }
  if (heroControls) heroControls.classList.remove('opacity-0', 'pointer-events-none');
  if (skipBtn) skipBtn.classList.remove('opacity-0', 'pointer-events-none');
  if (route) route.removeAttribute('aria-hidden');
  applySceneMode(false);
  if (scene) scene.setInteractive(false);
  document.documentElement.classList.remove('cc-explore-open');
  document.body.classList.remove('cc-explore-open');
  if (scrollUI) scrollUI.setHidden(false);
  if (hud) hud.innerHTML = '';
}

/* ------------------------------------------------------------------ */
/*  Share + toast                                                      */
/* ------------------------------------------------------------------ */

function showToast(message) {
  if (!toastEl) {
    toastEl = document.createElement('div');
    toastEl.className = 'cc-toast';
    toastEl.setAttribute('role', 'status');
    toastEl.setAttribute('aria-live', 'polite');
    document.body.appendChild(toastEl);
  }
  toastEl.textContent = message;
  toastEl.classList.add('is-visible');
  window.clearTimeout(toastTimer);
  toastTimer = window.setTimeout(() => {
    if (toastEl) toastEl.classList.remove('is-visible');
  }, 2600);
}

async function shareLink(rawUrl, title) {
  let fullUrl = rawUrl;
  try {
    fullUrl = new URL(rawUrl, location.origin).href;
  } catch (err) {
    /* keep original */
  }

  if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
    try {
      await navigator.share({ title: title || document.title, url: fullUrl });
      return;
    } catch (err) {
      if (err && err.name === 'AbortError') return;
    }
  }

  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(fullUrl);
      showToast('Link copied to clipboard');
      return;
    }
  } catch (err) {
    /* fall through to legacy copy */
  }

  try {
    const textarea = document.createElement('textarea');
    textarea.value = fullUrl;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-1000px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    textarea.select();
    const ok = document.execCommand('copy');
    textarea.remove();
    showToast(ok ? 'Link copied to clipboard' : fullUrl);
  } catch (err) {
    showToast(fullUrl);
  }
}

/* ------------------------------------------------------------------ */
/*  Global event wiring                                                */
/* ------------------------------------------------------------------ */

function onDocumentClick(e) {
  if (e.defaultPrevented) return;

  const shareTrigger = e.target.closest('[data-share-url]');
  if (shareTrigger) {
    e.preventDefault();
    e.stopPropagation();
    shareLink(shareTrigger.dataset.shareUrl || '', shareTrigger.dataset.shareTitle || '');
    return;
  }

  const viewTrigger = e.target.closest('[data-view-event]');
  if (viewTrigger) {
    e.preventDefault();
    e.stopPropagation();
    navigate(viewTrigger.dataset.viewEvent || '/events');
    return;
  }

  if (e.target.closest('#cc-explore-btn')) {
    e.preventDefault();
    enterExplore();
    return;
  }

  if (e.target.closest('#cc-skip-hero')) {
    e.preventDefault();
    const eventsEl = document.getElementById('cc-events-section');
    if (eventsEl) {
      eventsEl.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' });
    }
    return;
  }

  if (e.target.closest('#cc-exit-explore')) {
    e.preventDefault();
    exitExplore();
    return;
  }

  if (e.target.closest('#cc-menu-toggle')) {
    e.preventDefault();
    setMenu(!menuOpen);
    return;
  }

  const anchor = e.target.closest('a[href]');
  if (!anchor) return;
  if (anchor.target === '_blank' || anchor.hasAttribute('download')) return;
  if (e.metaKey || e.ctrlKey || e.shiftKey || e.altKey || e.button !== 0) return;

  const rawHref = anchor.getAttribute('href') || '';
  if (!rawHref.startsWith('/') || rawHref.startsWith('//')) return;

  let targetUrl;
  try {
    targetUrl = new URL(rawHref, location.href);
  } catch (err) {
    return;
  }
  if (targetUrl.origin !== location.origin) return;

  e.preventDefault();
  navigate(targetUrl.pathname);
}

function onDocumentKeyDown(e) {
  if (e.key === 'Escape') {
    if (exploring) {
      e.preventDefault();
      exitExplore();
    } else if (menuOpen) {
      e.preventDefault();
      setMenu(false);
    }
  }
}

function onWindowResize() {
  if (menuOpen && window.innerWidth >= 768) setMenu(false);
}

function onPopState() {
  if (exploring) exitExplore();
  if (menuOpen) setMenu(false);
  renderRoute(location.pathname);
}

/* ------------------------------------------------------------------ */
/*  Preloader + scene initialisation                                   */
/* ------------------------------------------------------------------ */

const PRELOADER_MIN_MS = 2600;
const PRELOADER_MAX_MS = 5800;
const preloaderStart = performance.now();
let preloaderFinished = false;
let sceneReadyScheduled = false;

function finishPreloader() {
  if (preloaderFinished) return;
  preloaderFinished = true;
  document.documentElement.classList.remove('cc-loading');
  const preloader = document.getElementById('cc-preloader');
  if (!preloader) return;
  preloader.classList.add('cc-preloader--leave');
  window.setTimeout(() => {
    if (preloader && preloader.parentNode) preloader.parentNode.removeChild(preloader);
  }, 750);
}

function markSceneReady() {
  if (sceneReadyScheduled) return;
  sceneReadyScheduled = true;
  const elapsed = performance.now() - preloaderStart;
  const wait = Math.max(0, PRELOADER_MIN_MS - elapsed);
  window.setTimeout(finishPreloader, wait);
}

function initScene() {
  const mount = document.getElementById('cc-scene-mount');
  if (!mount) {
    markSceneReady();
    return;
  }
  const isTouch = window.matchMedia && window.matchMedia('(pointer: coarse)').matches;
  try {
    scene = new InfiniteCanvas({
      container: mount,
      media: ARTWORKS,
      isTouch,
      onProgress: () => {},
      onFirstFrame: () => markSceneReady(),
    });
  } catch (err) {
    console.error('Failed to initialise canvas scene', err);
    scene = null;
    markSceneReady();
  }
}

/* ------------------------------------------------------------------ */
/*  Boot                                                               */
/* ------------------------------------------------------------------ */

function updateHeroScroll() {
  if (currentPath !== '/' || exploring) return;
  const wrap = document.getElementById('cc-hero-scroll');
  const heroInner = document.getElementById('cc-hero-inner');
  const progressFill = document.getElementById('cc-hero-progress-fill');
  const scrollHint = document.getElementById('cc-hero-scroll-hint');
  if (!wrap || !heroInner) return;

  const rect = wrap.getBoundingClientRect();
  const maxScroll = Math.max(1, wrap.offsetHeight - window.innerHeight);
  const progress = Math.min(1, Math.max(0, -rect.top / maxScroll));

  // Fade out hero overlay between 0% and 22% scroll so the artwork canvas shines unobstructed
  const fade = Math.min(1, Math.max(0, progress / 0.22));
  heroInner.style.opacity = String(1 - fade);
  heroInner.style.transform = `scale(${(1 - fade * 0.05).toFixed(3)})`;
  heroInner.style.pointerEvents = fade > 0.5 ? 'none' : '';
  const ctas = heroInner.querySelector('.cc-hero-enter--ctas');
  if (ctas) ctas.style.pointerEvents = fade > 0.5 ? 'none' : 'auto';

  if (progressFill) progressFill.style.width = `${(progress * 100).toFixed(1)}%`;
  if (scrollHint) {
    scrollHint.textContent =
      progress < 0.08 ? 'Scroll to explore' : progress < 0.9 ? 'Exploring artworks' : 'Entering events';
  }

  if (scene && typeof scene.setScrollProgress === 'function') {
    scene.setScrollProgress(progress);
  }
}

function boot() {
  renderShell();
  scrollUI = initScrollUI();
  renderRoute(location.pathname);

  document.addEventListener('click', onDocumentClick);
  document.addEventListener('keydown', onDocumentKeyDown);
  window.addEventListener('resize', onWindowResize, { passive: true });
  window.addEventListener('scroll', updateHeroScroll, { passive: true });
  window.addEventListener('popstate', onPopState);
  updateHeroScroll();
  window.addEventListener('pagehide', () => {
    if (scene && typeof scene.dispose === 'function') scene.dispose();
  });

  initScene();

  // Never leave the preloader covering the page if the scene stalls.
  window.setTimeout(finishPreloader, PRELOADER_MAX_MS);
  // If reduced motion is requested, don't wait for a first frame notification.
  if (prefersReducedMotion()) markSceneReady();
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot, { once: true });
} else {
  boot();
}
