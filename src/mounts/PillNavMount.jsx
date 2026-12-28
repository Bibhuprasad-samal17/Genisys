import { createRoot } from 'react-dom/client';
import PillNav from '../components/PillNav.jsx';

// Keep the site's #17153b / #2e236c / #433d8b / #c8acd6 palette.
// The bar surface is transparent so the animated hero canvas shows through;
// the active and hover fills still use the lavender accent from PillNav.
const PILL_THEME = {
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
      surface="none"
      itemStyle="plain"
      hoverEffect="fill"
      indicator="pill"
      highlightColor="#c8acd6"
      highlightTextColor="#17153b"
      textColor="#f4eef8"
      collapse="auto"
      className="cc-pill-nav"
      style={PILL_THEME}
      ariaLabel="Primary"
    />
  );
}
