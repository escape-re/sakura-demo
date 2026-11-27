import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface PrivacyPageProps {
  readonly config: SiteConfig;
}

/**
 * Privacy policy for the static demo. It states what actually happens: browser
 * storage only, no server and no order transmission, no card fields, Metrika
 * only behind a configured counter id, and a photo-credits section that ticket
 * #9 fills with real attributions.
 */
export function PrivacyPage({ config }: PrivacyPageProps) {
  const hasMetrikaId = config.metrikaId !== '';

  return (
    <Page
      config={config}
      title="Политика конфиденциальности"
      lead="Демо не собирает данные на сервере: всё, что вы делаете на этом сайте, остаётся в вашем браузере."
    >
      <div className="max-w-3xl space-y-10">
        <section aria-labelledby="privacy-storage-heading">
          <h2
            id="privacy-storage-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Какие данные остаются в браузере
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink/80">
            Корзина, черновик оформления и демо-заказы сохраняются в localStorage вашего браузера,
            чтобы демонстрация переживала перезагрузку страницы. Эти данные не покидают устройство и
            удаляются вместе с данными сайта в настройках браузера.
          </p>
        </section>

        <section aria-labelledby="privacy-server-heading">
          <h2
            id="privacy-server-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Нет сервера и передачи заказов
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink/80">
            У демо нет сервера и базы данных. Демо-заказ не передаётся на кухню, в Telegram, CRM или
            курьеру: в рабочей версии заказ уходил бы в Telegram или CRM, а здесь остаётся только в
            вашем браузере.
          </p>
        </section>

        <section aria-labelledby="privacy-card-heading">
          <h2
            id="privacy-card-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Данные банковской карты
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink/80">
            Демо не запрашивает и не хранит данные карты: полей номера карты, срока действия и CVV
            нет, деньги не списываются.
          </p>
        </section>

        <section aria-labelledby="privacy-metrika-heading">
          <h2
            id="privacy-metrika-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Яндекс.Метрика
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink/80">
            Счётчик Метрики подключается, только если в конфигурации демо задан ID счётчика.{' '}
            {hasMetrikaId
              ? `Сейчас задан ID ${config.metrikaId}: счётчик может отправлять обезличенную статистику посещений.`
              : 'Сейчас ID не задан, поэтому счётчик не загружается, запросы к Яндексу не уходят и cookie аналитики не создаются.'}
          </p>
        </section>

        <section id="photo-credits" aria-labelledby="photo-credits-heading">
          <h2
            id="photo-credits-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Атрибуции фотографий
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink/80">
            Фотографии блюд и зала добавляются в демо отдельным этапом. Атрибуции — автор, источник
            и лицензия — появятся в этом разделе вместе с фотографиями; вымышленные атрибуции не
            добавляются.
          </p>
        </section>
      </div>
    </Page>
  );
}
