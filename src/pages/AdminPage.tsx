import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface AdminPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for ticket #10: demo admin list and statuses. */
export function AdminPage({ config }: AdminPageProps) {
  return (
    <Page
      config={config}
      title="Демо-админка"
      lead="Список демо-заказов и смена статусов появятся позже. Это демонстрационный экран без авторизации."
    />
  );
}
