import { createRoot } from 'react-dom/client';
import CardSwap, { Card } from './CardSwap.jsx';
import TechText from './TechText.jsx';

export function mountCardSwap(container, projects) {
  if (!container) return () => {};
  const root = createRoot(container);

  root.render(
    <CardSwap
      className="cc-card-swap"
      width={380}
      height={430}
      cardDistance={64}
      verticalDistance={58}
      depth={95}
      skewAmount={6}
      visibleCards={4}
      delay={4200}
      autoplay
      pauseOnHover
      draggable
      speed={1}
      bounce={0.35}
      parallax={0.45}
      hoverSpread={0.1}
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
            <h3 className="cc-project-card__title cc-tech-converted">
              <span className="cc-tech-sr">{project.title}</span>
              <div className="cc-tech-heading" aria-hidden="true">
                <TechText
                  text={project.title}
                  fontFamily="'Clash Display', ui-sans-serif, system-ui, sans-serif"
                  fontWeight={700}
                  fontSize={34}
                  letterSpacing={-0.03}
                  align="left"
                  color="#FFFFFF"
                  accentColor="#5BC0BE"
                  reveal="letter"
                  reach={130}
                  softness={0.7}
                  dashLength={3}
                  dashGap={2}
                  strokeWidth={1.5}
                  lineStyle="dashed"
                  specks={6}
                  selection
                  labels={false}
                  draggable={false}
                  bounce={0.35}
                  sweep
                  speed={0.5}
                  clickKick={false}
                  intro="none"
                  guides={false}
                  className="cc-heading-tech"
                />
              </div>
            </h3>
            <p className="cc-project-card__desc">{project.description}</p>
            <div className="cc-project-card__footer">
              <span className="cc-project-card__stat">{project.stat}</span>
              <span className="cc-project-card__period">{project.period}</span>
            </div>
          </div>
        </Card>
      ))}
    </CardSwap>
  );

  return () => root.unmount();
}
