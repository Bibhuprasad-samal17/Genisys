import { createRoot } from 'react-dom/client';
import GooeyNav from '../components/GooeyNav.jsx';

// Keep the site's #17153b / #2e236c / #433d8b / #c8acd6 palette.
const NAV_THEME = {
  '--gn-frame': 'rgba(23, 21, 59, 0.72)',
  '--gn-frame-edge': 'rgba(200, 172, 214, 0.22)',
  '--gn-frame-highlight': 'rgba(255, 255, 255, 0.08)',
  '--gn-frame-shadow': '0 4px 16px rgba(0, 0, 0, 0.2)',
  '--gn-ink': '#f4eef8',
  '--gn-muted': 'rgba(255, 255, 255, 0.5)'
};

const NAV_COLORS = ['#c8acd6', '#433d8b'];

let root = null;

export function mountGooeyNav(container, items, activePath) {
  if (!container) return;
  if (!root) root = createRoot(container);

  const activeIndex = Math.max(
    0,
    items.findIndex((item) =>
      item.href === '/'
        ? activePath === '/'
        : activePath === item.href || (item.key === 'events' && activePath.startsWith('/events/'))
    )
  );

  root.render(
    <GooeyNav
      items={items}
      activeIndex={activeIndex}
      theme="dark"
      color="#433d8b"
      activeTextColor="#ffffff"
      colors={NAV_COLORS}
      size="sm"
      frame={true}
      animationTime={600}
      particleCount={15}
      spread={56}
      timeVariance={300}
      gooeyness={0.5}
      wobble={0.5}
      hoverEffect={true}
      className="cc-gooey-nav"
      style={NAV_THEME}
    />
  );
}
