import { createRoot } from 'react-dom/client';
import InfiniteGallery from '../components/InfiniteGallery.jsx';

export function mountInfiniteGallery(container, images, options = {}) {
  if (!container) return () => {};
  const root = createRoot(container);

  root.render(
    <InfiniteGallery
      images={images}
      width="100%"
      height="100%"
      density={5}
      imageSize={14}
      cellSize={110}
      viewRange={2}
      fogNear={120}
      fogFar={320}
      dragSpeed={1}
      driftAmount={2.2}
      friction={0.93}
      autoZoom
      autoZoomSpeed={0.32}
      imageRadius={0.06}
      allowImageFocusOnClick
      focusDim={0.65}
      hoverClarity={1}
      edge={1}
      theme="dark"
      backgroundColor="#0B132B"
      fogColor="#0B132B"
      allowPageScroll
      dpr={2}
      ariaLabel="Genisys 3D infinite artwork gallery"
      className="cc-infinite-gallery-instance"
      {...options}
    />
  );

  return () => root.unmount();
}
