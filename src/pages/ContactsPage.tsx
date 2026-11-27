import { ContactFacts } from '../components/ContactFacts';
import { DeliveryTerms } from '../components/DeliveryTerms';
import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface ContactsPageProps {
  readonly config: SiteConfig;
}

/**
 * Contacts screen: both phones as `tel:` links, address, hours, expected time,
 * delivery and pickup terms, and a Yandex Maps link that opens in a new tab.
 * The map is never embedded.
 */
export function ContactsPage({ config }: ContactsPageProps) {
  return (
    <Page
      config={config}
      title="Контакты"
      lead="Позвоните, чтобы заказать доставку или самовывоз, или выберите блюда в меню."
    >
      <div className="space-y-10">
        <section aria-labelledby="contacts-facts-heading">
          <h2
            id="contacts-facts-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Адрес, часы и телефоны
          </h2>
          <div className="mt-4">
            <ContactFacts config={config} />
          </div>
        </section>

        <section aria-labelledby="contacts-delivery-heading">
          <h2
            id="contacts-delivery-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Доставка и самовывоз
          </h2>
          <div className="mt-4">
            <DeliveryTerms config={config} />
          </div>
        </section>
      </div>
    </Page>
  );
}
