import { ContactFacts } from '../components/ContactFacts';
import { DeliveryTerms } from '../components/DeliveryTerms';
import { MapCard } from '../components/MapCard';
import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';
import { formatExpectedTime } from '../content/delivery';

interface InfoPageProps {
  readonly config: SiteConfig;
}

/**
 * Combined about and contacts screen: public facts, delivery and pickup terms
 * and the interactive map of the kitchen.
 */
export function InfoPage({ config }: InfoPageProps) {
  return (
    <Page
      config={config}
      title="О нас и контакты"
      lead={`«${config.brand.name}» — доставка роллов, суши и сетов по городу ${config.brand.city}. Привозим заказ за ${formatExpectedTime(config)} или отдаём его на самовывозе.`}
      leadClassName="mt-4 max-w-none text-base leading-relaxed text-ink/70 lg:whitespace-nowrap"
    >
      <div className="space-y-10">
        <section aria-labelledby="info-contacts-heading">
          <h2
            id="info-contacts-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Адрес, часы и телефоны
          </h2>
          <div className="mt-4">
            <ContactFacts config={config} />
          </div>
        </section>

        <section aria-labelledby="info-delivery-heading">
          <h2
            id="info-delivery-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Доставка и самовывоз
          </h2>
          <div className="mt-4">
            <DeliveryTerms config={config} />
          </div>
        </section>

        <section aria-label="Карта">
          <div className="mx-auto w-full max-w-4xl">
            <MapCard config={config} />
          </div>
        </section>
      </div>
    </Page>
  );
}
