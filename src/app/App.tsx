import { BrowserRouter } from 'react-router-dom';

import { useAnalytics } from '../analytics/use-analytics';
import { CartProvider } from '../cart/CartProvider';
import type { SiteConfig } from '../config/site';
import { OrdersProvider } from '../orders/OrdersProvider';
import { AppLayout } from './AppLayout';
import { AppRoutes } from './routes';

/** Router basename mirrors the Vite base used by GitHub Pages. */
export const ROUTER_BASENAME = import.meta.env.BASE_URL.replace(/\/+$/, '');

interface AppProps {
  readonly config: SiteConfig;
}

/** Router-free root: the test helper mounts it inside a memory router. */
export function AppContent({ config }: AppProps) {
  useAnalytics(config);

  return (
    <CartProvider config={config}>
      <OrdersProvider>
        <AppLayout config={config}>
          <AppRoutes config={config} />
        </AppLayout>
      </OrdersProvider>
    </CartProvider>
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
