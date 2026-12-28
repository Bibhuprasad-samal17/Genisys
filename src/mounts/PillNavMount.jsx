import { createRoot } from 'react-dom/client';
import PillNav from '../components/PillNav.jsx';

// Keep the site's #17153b / #2e236c / #433d8b / #c8acd6 palette.
const PILL_THEME = {
  '--pn-tile': 'linear-gradient(180deg, rgba(67, 61, 139, 0.94) 0%, rgba(46, 35, 108, 0.94) 100%)',
  '--pn-tile-rim':
    'inset 0 0 0 1px rgba(200, 172, 214, 0.2), inset 0 1px 0 rgba(255, 255, 255, 0.08), 0 4px 10px -4px rgba(0, 0, 0, 0.7)',
  '--pn-edge': 'rgba(200, 172, 214, 0.24)',
  '--pn-rim': 'rgba(255, 255, 255, 0.08)',
  '--pn-shadow': '0 8px 24px -10px rgba(0, 0, 0, 0.65), 0 4px 16px rgba(0, 0, 0, 0.2)',
  '--pn-row-hover': 'rgba(200, 172, 214, 0.12)',
  '--pn-ring': 'rgba(200, 172, 214, 0.65)'
};

let root = null;

export function mountPillNav(container, items, activePath) {
  if (!container) return;
  if (!root) root = createRoot(container);

  const activeItem = items.find((item) =>
    item.href === '/'
      ? activePath === '/'
      : activePath === item.href || (item.key === 'events' && activePath.startsWith('/events/'))
  );

  root.render(
    <PillNav
      items={items}
      activeHref={activeItem ? activeItem.href : null}
      theme="dark"
      size="sm"
      layout="split"
      surface="glass"
      itemStyle="pill"
      hoverEffect="fill"
      indicator="pill"
      highlightColor="#c8acd6"
      highlightTextColor="#17153b"
      barColor="rgba(23, 21, 59, 0.82)"
      textColor="#f4eef8"
      collapse="auto"
      className="cc-pill-nav"
      style={PILL_THEME}
      ariaLabel="Primary"
    />
  );
}
