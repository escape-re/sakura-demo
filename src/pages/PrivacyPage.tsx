import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';
import {
  PHOTO_CREDIT_CHANGE_NOTE,
  PHOTO_CREDIT_SOURCE_NOTE,
  PHOTO_CREDITS,
} from '../content/photo-credits';

interface PrivacyPageProps {
  readonly config: SiteConfig;
}

/**
 * Privacy policy for the static demo. It states what actually happens: browser
 * storage only, no server and no order transmission, no card fields, Metrika
 * only behind a configured counter id, and the real photo attributions.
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
            Корзина и демо-заказы сохраняются в localStorage вашего браузера, а черновики
            оформления и демо-платежа — в sessionStorage: так демонстрация переживает перезагрузку
            страницы и возврат с экрана оплаты. Эти данные не покидают устройство и удаляются вместе
            с данными сайта в настройках браузера.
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
          <p className="mt-3 text-base leading-relaxed text-ink/80">
            В события целей передаются только идентификаторы позиций и дополнений, количества,
            номер демо-заказа, способ оплаты и получения и статус. Имя, телефон, адрес и
            комментарий в аналитику не передаются.
          </p>
        </section>

        <section id="photo-credits" aria-labelledby="photo-credits-heading">
          <h2
            id="photo-credits-heading"
            className="font-display text-2xl font-semibold leading-tight text-ink"
          >
            Атрибуции фотографий
          </h2>
          <p className="mt-3 text-base leading-relaxed text-ink/80">{PHOTO_CREDIT_SOURCE_NOTE}</p>
          <p className="mt-2 text-sm text-ink/70">{PHOTO_CREDIT_CHANGE_NOTE}</p>
          <ul className="mt-6 space-y-4">
            {PHOTO_CREDITS.map((credit) => (
              <li
                key={credit.slug}
                className="rounded-2xl border border-ink/10 bg-paper-raised p-4"
              >
                <p className="break-words text-sm font-medium leading-snug text-ink">
                  {credit.title}
                </p>
                <p className="mt-1 text-sm leading-snug text-ink/80">{credit.author}</p>
                <p className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-sm">
                  <span className="text-ink/80">
                    Лицензия:{' '}
                    <a
                      href={credit.licenceUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex min-h-11 items-center font-medium text-vermilion-ink underline underline-offset-2 hover:text-ink"
                    >
                      {credit.licence}
                    </a>
                  </span>
                  <a
                    href={credit.sourceUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex min-h-11 items-center font-medium text-vermilion-ink underline underline-offset-2 hover:text-ink"
                  >
                    Страница на Wikimedia Commons
                  </a>
                </p>
                {credit.shareAlike ? (
                  <p className="mt-1 text-xs leading-snug text-ink/70">
                    Производное изображение распространяется по той же лицензии.
                  </p>
                ) : null}
              </li>
            ))}
          </ul>
        </section>
      </div>
    </Page>
  );
}
