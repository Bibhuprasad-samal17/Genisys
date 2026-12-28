import { createRoot } from 'react-dom/client';
import OrbitalType from '../components/OrbitalType.jsx';

export function mountFooterOrbital(root) {
  const mount = root?.querySelector?.('[data-footer-orbital]');
  if (!mount) return () => {};

  const reactRoot = createRoot(mount);
  reactRoot.render(
    <OrbitalType
      text="GENISYS · FROM SYNTAX TO SOLUTIONS · "
      as="div"
      layout="bands"
      theme="dark"
      colors={['#f4eef8', '#c8acd6']}
      backOpacity={0.3}
      rim={0.34}
      highlight={0.55}
      bands={13}
      glyphScale={0.76}
      spacing={0.98}
      tilt={24}
      spin={0.045}
      flow={0.18}
      alternate
      size={0.86}
      perspective={0.32}
      interactive
      brush={1.15}
      clickPulse
      pulseStrength={0.55}
      fontFamily="'Geist Mono', ui-monospace, SFMono-Regular, Menlo, Consolas, monospace"
      fontWeight={600}
      letterSpacing={0.03}
      lineHeight={1.04}
      align="center"
      className="cc-footer-orbital__globe"
      style={{ width: '100%', height: '100%' }}
    />
  );

  return () => reactRoot.unmount();
}
