import { Link, useParams } from 'react-router-dom';

import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';
import { formatDateTime } from '../lib/datetime';
import { formatPhone, formatRubles } from '../lib/format';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
} from '../lib/order-status';
import { useOrders } from '../orders/OrdersProvider';
import type { DemoOrder } from '../orders/types';

interface OrderPageProps {
  readonly config: SiteConfig;
}

function OrderNotFound({ config, number }: OrderPageProps & { readonly number: string }) {
  return (
    <Page
      config={config}
      title="Демо-заказ не найден"
      lead={`Заказа с номером ${number} нет в этом браузере. Возможно, ссылка устарела или данные сайта были очищены.`}
    >
      <div className="flex flex-wrap gap-3">
        <Link
          to="/menu"
          className="inline-flex min-h-11 items-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
        >
          В меню
        </Link>
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-full border border-ink/20 bg-paper-raised px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
        >
          На главную
        </Link>
      </div>
    </Page>
  );
}

function OrderLines({ order }: { readonly order: DemoOrder }) {
  return (
    <section aria-labelledby="order-lines-heading">
      <h2 id="order-lines-heading" className="font-display text-xl font-semibold text-ink">
        Состав заказа
      </h2>
      <ul aria-label="Состав заказа" className="mt-3 border-t border-ink/10">
        {order.lines.map((line) => (
          <li
            key={`${line.kind}-${line.id}`}
            className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ink/10 py-3"
          >
            <span className="min-w-0 flex-1 break-words font-medium text-ink">{line.name}</span>
            <span className="text-sm text-ink/70">{`${line.quantity} × ${formatRubles(line.price)}`}</span>
            <span className="min-w-20 text-right font-semibold text-ink">
              {formatRubles(line.price * line.quantity)}
            </span>
          </li>
        ))}
      </ul>
    </section>
  );
}

function OrderTotals({ order }: { readonly order: DemoOrder }) {
  return (
    <section
      aria-label="Итог заказа"
      className="h-fit rounded-2xl border border-ink/10 bg-paper-raised p-4"
    >
      <dl className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-sm text-ink/70">Подытог</dt>
          <dd className="text-base font-medium text-ink">{formatRubles(order.subtotal)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-sm text-ink/70">Доставка</dt>
          <dd className="text-base font-medium text-ink">{formatRubles(order.deliveryCost)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-ink/10 pt-2">
          <dt className="text-base font-medium text-ink">Итого</dt>
          <dd className="text-lg font-semibold text-ink">{formatRubles(order.total)}</dd>
        </div>
      </dl>
    </section>
  );
}

/**
 * Demo order screen: number, date, status, composition, totals, fulfillment,
 * contacts and the honest demo note. Unknown numbers get a human state with
 * ways back instead of the 404 route.
 */
export function OrderPage({ config }: OrderPageProps) {
  const { number = '' } = useParams();
  const { orders } = useOrders();
  const order = orders.find((candidate) => candidate.number === number) ?? null;

  if (order === null) {
    return <OrderNotFound config={config} number={number} />;
  }

  const pickup = order.fulfillment === 'pickup';

  return (
    <Page config={config} title={`Демо-заказ ${order.number}`}>
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          <div className="space-y-1 text-sm text-ink/80">
            <p>Оформлен {formatDateTime(order.createdAt)}</p>
            <p>{`Статус: ${ORDER_STATUS_LABELS[order.status]}`}</p>
          </div>

          <OrderLines order={order} />

          <section aria-labelledby="order-demo-heading">
            <h2 id="order-demo-heading" className="font-display text-xl font-semibold text-ink">
              Это демо-заказ
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-ink/80">
              Демо-заказ не отправлен на кухню и не влечёт обязательств. В рабочей версии он уходит в
              Telegram или CRM, а здесь остаётся только в вашем браузере.
            </p>
          </section>
        </div>

        <div className="min-w-0 space-y-6">
          <OrderTotals order={order} />

          <section aria-labelledby="order-fulfillment-heading">
            <h2
              id="order-fulfillment-heading"
              className="font-display text-lg font-semibold text-ink"
            >
              Получение
            </h2>
            <div className="mt-2 space-y-1 text-sm leading-relaxed text-ink/80">
              {pickup ? (
                <p>{`Самовывоз по адресу: ${config.brand.address}.`}</p>
              ) : (
                <>
                  <p>{`Доставка по адресу: ${order.address ?? ''}.`}</p>
                  {order.zone === null ? null : <p>{`Зона доставки: ${order.zone.label}.`}</p>}
                </>
              )}
            </div>
          </section>

          <section aria-labelledby="order-contacts-heading">
            <h2 id="order-contacts-heading" className="font-display text-lg font-semibold text-ink">
              Контакты
            </h2>
            <dl className="mt-2 space-y-1 text-sm leading-relaxed text-ink/80">
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-ink/70">Имя:</dt>
                <dd>{order.contacts.name}</dd>
              </div>
              <div className="flex flex-wrap gap-x-2">
                <dt className="text-ink/70">Телефон:</dt>
                <dd>
                  <a
                    href={`tel:${order.contacts.phone}`}
                    className="underline decoration-ink/30 underline-offset-2 hover:text-vermilion-ink"
                  >
                    {formatPhone(order.contacts.phone)}
                  </a>
                </dd>
              </div>
              {order.comment === '' ? null : (
                <div className="flex flex-wrap gap-x-2">
                  <dt className="text-ink/70">Комментарий:</dt>
                  <dd>{order.comment}</dd>
                </div>
              )}
            </dl>
          </section>

          <section aria-labelledby="order-payment-heading">
            <h2 id="order-payment-heading" className="font-display text-lg font-semibold text-ink">
              Оплата
            </h2>
            <div className="mt-2 space-y-1 text-sm leading-relaxed text-ink/80">
              <p>{PAYMENT_METHOD_LABELS[order.payment.method]}</p>
              <p>{PAYMENT_STATUS_LABELS[order.payment.status]}</p>
            </div>
          </section>
        </div>
      </div>
    </Page>
  );
}
