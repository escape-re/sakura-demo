import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface ContactsPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for ticket #9: contacts and the map link. */
export function ContactsPage({ config }: ContactsPageProps) {
  return (
    <Page
      config={config}
      title="Контакты"
      lead="Контакты, часы работы и ссылка на адрес в Яндекс.Картах появятся позже."
    />
  );
}
