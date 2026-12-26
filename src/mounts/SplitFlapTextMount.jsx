import { createRoot } from 'react-dom/client';
import SplitFlapText from '../components/SplitFlapText.jsx';

export function mountSplitFlapText(container, props = {}) {
  if (!container) return () => {};
  const root = createRoot(container);
  root.render(<SplitFlapText {...props} />);
  return () => root.unmount();
}
