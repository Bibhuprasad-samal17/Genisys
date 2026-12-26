import { createRoot } from 'react-dom/client';
import GooeyNav from '../components/GooeyNav.jsx';

// Keep the site's #0B132B / #1C2541 / #3A506B / #5BC0BE palette.
const NAV_THEME = {
  '--gn-frame': 'rgba(11, 19, 43, 0.72)',
  '--gn-frame-edge': 'rgba(91, 192, 190, 0.22)',
  '--gn-frame-highlight': 'rgba(255, 255, 255, 0.08)',
  '--gn-frame-shadow': '0 4px 16px rgba(0, 0, 0, 0.2)',
  '--gn-ink': '#f4f1f1',
  '--gn-muted': 'rgba(255, 255, 255, 0.5)'
};

const NAV_COLORS = ['#5BC0BE', '#3A506B'];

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
      color="#3A506B"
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
