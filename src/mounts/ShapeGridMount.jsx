import { useEffect, useState } from 'react';
import { createRoot } from 'react-dom/client';
import ShapeGrid from '../components/ShapeGrid.jsx';

const responsiveCellSize = () => {
  if (typeof window === 'undefined') return 44;
  if (window.matchMedia('(max-width: 639px)').matches) return 30;
  if (window.matchMedia('(max-width: 1023px)').matches) return 36;
  return 44;
};

function ResponsiveShapeGrid({ options }) {
  const [cellSize, setCellSize] = useState(responsiveCellSize);

  useEffect(() => {
    const update = () => setCellSize(responsiveCellSize());
    const queries = [
      window.matchMedia('(max-width: 639px)'),
      window.matchMedia('(max-width: 1023px)'),
    ];
    queries.forEach((query) => {
      if (typeof query.addEventListener === 'function') query.addEventListener('change', update);
      else if (typeof query.addListener === 'function') query.addListener(update);
    });
    window.addEventListener('resize', update, { passive: true });
    window.addEventListener('orientationchange', update, { passive: true });
    return () => {
      queries.forEach((query) => {
        if (typeof query.removeEventListener === 'function') query.removeEventListener('change', update);
        else if (typeof query.removeListener === 'function') query.removeListener(update);
      });
      window.removeEventListener('resize', update);
      window.removeEventListener('orientationchange', update);
    };
  }, []);

  return (
    <ShapeGrid
      shape="square"
      direction="diagonal"
      speed={0.35}
      lineWidth={1}
      lineColor="#3A506B"
      hoverColor="#5BC0BE"
      hoverFillColor="#5BC0BE"
      fillOpacity={0.16}
      cellSize={cellSize}
      radius={1.8}
      trail={0.7}
      glow={0.4}
      twinkle={0.12}
      fade={1}
      clickCascade
      intro
      opacity={0.55}
      backgroundColor="transparent"
      className="cc-shape-grid-instance"
      {...options}
    />
  );
}

export function mountShapeGrid(container, options = {}) {
  if (!container) return () => {};
  const root = createRoot(container);

  root.render(<ResponsiveShapeGrid options={options} />);

  return () => root.unmount();
}
