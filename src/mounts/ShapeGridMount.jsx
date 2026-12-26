import { createRoot } from 'react-dom/client';
import ShapeGrid from '../components/ShapeGrid.jsx';

export function mountShapeGrid(container, options = {}) {
  if (!container) return () => {};
  const root = createRoot(container);

  root.render(
    <ShapeGrid
      shape="square"
      direction="diagonal"
      speed={0.35}
      lineWidth={1}
      lineColor="#3A506B"
      hoverColor="#5BC0BE"
      hoverFillColor="#5BC0BE"
      fillOpacity={0.16}
      cellSize={44}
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

  return () => root.unmount();
}
