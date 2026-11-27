import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface PaymentPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for ticket #6: demo payment screen. */
export function PaymentPage({ config }: PaymentPageProps) {
  return (
    <Page
      config={config}
      title="Демо-платёж"
      lead="Экран демо-платежа появится позже. Деньги в демо не списываются, данные карты не вводятся."
    />
  );
}
