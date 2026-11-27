import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface CartPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for ticket #4: cart contents, quantities and additions. */
export function CartPage({ config }: CartPageProps) {
  return (
    <Page
      config={config}
      title="Корзина"
      lead="Здесь появится корзина с выбранными позициями и дополнениями. В этой версии каркаса корзина ещё не реализована."
    />
  );
}
