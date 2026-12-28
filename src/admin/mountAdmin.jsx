import { createRoot } from 'react-dom/client';
import AdminApp from './AdminApp.jsx';

export function mountAdmin(container) {
  if (!container) return null;
  const root = createRoot(container);
  root.render(<AdminApp />);
  return () => root.unmount();
}
