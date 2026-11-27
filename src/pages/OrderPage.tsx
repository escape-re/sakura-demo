import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface OrderPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for tickets #6 and #10: demo order screen. */
export function OrderPage({ config }: OrderPageProps) {
  return (
    <Page
      config={config}
      title="Демо-заказ"
      lead="Экран демо-заказа с составом, суммой и статусом появится позже."
    />
  );
}
