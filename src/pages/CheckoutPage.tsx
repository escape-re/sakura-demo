import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface CheckoutPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for ticket #5: checkout form. */
export function CheckoutPage({ config }: CheckoutPageProps) {
  return (
    <Page
      config={config}
      title="Оформление"
      lead="Форма оформления заказа с доставкой и самовывозом появится позже."
    />
  );
}
