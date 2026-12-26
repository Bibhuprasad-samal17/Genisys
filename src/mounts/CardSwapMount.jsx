import { useEffect, useRef, useState } from 'react';
import { createRoot } from 'react-dom/client';
import CardSwap, { Card } from '../components/CardSwap.jsx';

const SWAP_CONFIGS = {
  mobile: {
    width: 420,
    height: 470,
    cardDistance: 50,
    verticalDistance: 45,
    depth: 90,
    skewAmount: 4,
    visibleCards: 3,
    hoverSpread: 0.08,
  },
  tablet: {
    width: 520,
    height: 560,
    cardDistance: 100,
    verticalDistance: 75,
    depth: 110,
    skewAmount: 5,
    visibleCards: 4,
    hoverSpread: 0.1,
  },
  desktop: {
    width: 640,
    height: 680,
    cardDistance: 140,
    verticalDistance: 90,
    depth: 120,
    skewAmount: 5,
    visibleCards: 4,
    hoverSpread: 0.1,
  },
};

function getBreakpoint() {
  if (typeof window === 'undefined') return 'desktop';
  if (window.innerWidth <= 640) return 'mobile';
  if (window.innerWidth <= 1024) return 'tablet';
  return 'desktop';
}

function breakpointForWidth(width) {
  if (width <= 600) return 'mobile';
  if (width <= 900) return 'tablet';
  return 'desktop';
}

function ProjectCardSwap({ projects }) {
  const shellRef = useRef(null);
  const [breakpoint, setBreakpoint] = useState(getBreakpoint);

  useEffect(() => {
    const shell = shellRef.current;
    if (!shell) return undefined;

    const update = () => {
      const width = shell.clientWidth;
      if (width > 0) setBreakpoint(breakpointForWidth(width));
    };

    update();
    if (typeof ResizeObserver !== 'undefined') {
      const observer = new ResizeObserver(update);
      observer.observe(shell);
      return () => observer.disconnect();
    }
    window.addEventListener('resize', update, { passive: true });
    return () => window.removeEventListener('resize', update);
  }, []);

  const config = SWAP_CONFIGS[breakpoint];

  return (
    <div ref={shellRef} style={{ width: '100%', height: '100%' }}>
      <CardSwap
        className="cc-card-swap"
        {...config}
        delay={4200}
        autoplay
        pauseOnHover
        draggable
        speed={1}
        bounce={0.35}
        parallax={0.45}
        dim={0.55}
        cardRadius={22}
        intro
        theme="dark"
      >
        {projects.map((project, index) => (
          <Card key={project.title} customClass="cc-project-card">
            <div className="cc-project-card__body">
              <div className="cc-project-card__top">
                <span className="cc-project-card__index">{String(index + 1).padStart(2, '0')}</span>
                <span className="cc-project-card__tag">{project.tag}</span>
              </div>
              <h3 className="cc-project-card__title">{project.title}</h3>
              <p className="cc-project-card__desc">{project.description}</p>
              <div className="cc-project-card__footer">
                <span className="cc-project-card__stat">{project.stat}</span>
                <span className="cc-project-card__period">{project.period}</span>
              </div>
            </div>
          </Card>
        ))}
      </CardSwap>
    </div>
  );
}

export function mountCardSwap(container, projects) {
  if (!container) return () => {};
  const root = createRoot(container);
  root.render(<ProjectCardSwap projects={projects} />);
  return () => root.unmount();
}
