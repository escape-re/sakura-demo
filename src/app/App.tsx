import { BrowserRouter } from 'react-router-dom';

import type { SiteConfig } from '../config/site';
import { AppLayout } from './AppLayout';
import { AppRoutes } from './routes';

/** Router basename mirrors the Vite base used by GitHub Pages. */
export const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, '');

interface AppProps {
  readonly config: SiteConfig;
}

/** Router-free root: the test helper mounts it inside a memory router. */
export function AppContent({ config }: AppProps) {
  return (
    <AppLayout config={config}>
      <AppRoutes config={config} />
    </AppLayout>
  );
}

/** Production root: browser router with the GitHub Pages basename. */
export function App({ config }: AppProps) {
  return (
    <BrowserRouter basename={ROUTER_BASENAME}>
      <AppContent config={config} />
    </BrowserRouter>
  );
}
