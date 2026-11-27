import { useEffect, useRef } from 'react';

import type { SiteConfig } from '../../config/site';
import { formatDateTime } from '../../lib/datetime';
import { formatPhone } from '../../lib/format';
import {
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  getAllowedTransitions,
  type OrderStatus,
} from '../../lib/order-status';
import { orderLineRows } from '../../orders/order';
import type { DemoOrder } from '../../orders/types';
import { OrderLineList } from '../order/OrderLineList';
import { OrderTotals } from '../order/OrderTotals';

interface AdminOrderDetailsProps {
  readonly config: SiteConfig;
  readonly order: DemoOrder;
  readonly onChangeStatus: (number: string, status: OrderStatus) => void;
}

/**
 * Expanded demo-order details: composition, contacts, fulfillment, payment,
 * status history and only the transitions the lifecycle allows.
 */
export function AdminOrderDetails({ config, order, onChangeStatus }: AdminOrderDetailsProps) {
  const pickup = order.fulfillment === 'pickup';
  const allowedTransitions = getAllowedTransitions(order.status, order.fulfillment);
  const actionsHeadingRef = useRef<HTMLHeadingElement>(null);
  const previousStatus = useRef(order.status);

  // The pressed transition button disappears after the status change, so
  // keyboard focus moves to the actions heading instead of falling to <body>.
  useEffect(() => {
    if (previousStatus.current === order.status) {
      return;
    }

    previousStatus.current = order.status;
    actionsHeadingRef.current?.focus();
  }, [order.status]);

  return (
    <div className="mt-4 space-y-5 border-t border-ink/10 pt-4">
      <section aria-labelledby={`admin-lines-${order.number}`}>
        <h4
          id={`admin-lines-${order.number}`}
          className="font-display text-base font-semibold text-ink"
        >
          Состав
        </h4>
        <OrderLineList lines={orderLineRows(order.lines)} size="compact" />
        <div className="mt-3">
          <OrderTotals
            subtotal={order.subtotal}
            deliveryCost={order.deliveryCost}
            total={order.total}
            size="compact"
          />
        </div>
      </section>

      <div className="grid gap-5 sm:grid-cols-2">
        <section aria-labelledby={`admin-contacts-${order.number}`}>
          <h4
            id={`admin-contacts-${order.number}`}
            className="font-display text-base font-semibold text-ink"
          >
            Контакты
          </h4>
          <dl className="mt-2 space-y-1 text-sm text-ink/80">
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-ink/70">Имя:</dt>
              <dd>{order.contacts.name}</dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-ink/70">Телефон:</dt>
              <dd>
                <a
                  href={`tel:${order.contacts.phone}`}
                  className="inline-flex min-h-11 items-center underline decoration-ink/30 underline-offset-2 hover:text-vermilion-ink"
                >
                  {formatPhone(order.contacts.phone)}
                </a>
              </dd>
            </div>
            <div className="flex flex-wrap gap-x-2">
              <dt className="text-ink/70">Комментарий:</dt>
              <dd>{order.comment === '' ? 'нет' : order.comment}</dd>
            </div>
          </dl>
        </section>

        <section aria-labelledby={`admin-fulfillment-${order.number}`}>
          <h4
            id={`admin-fulfillment-${order.number}`}
            className="font-display text-base font-semibold text-ink"
          >
            Получение
          </h4>
          <div className="mt-2 space-y-1 text-sm text-ink/80">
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
      </div>

      <section aria-labelledby={`admin-payment-${order.number}`}>
        <h4
          id={`admin-payment-${order.number}`}
          className="font-display text-base font-semibold text-ink"
        >
          Оплата
        </h4>
        <div className="mt-2 space-y-1 text-sm text-ink/80">
          <p>{PAYMENT_METHOD_LABELS[order.payment.method]}</p>
          <p>{PAYMENT_STATUS_LABELS[order.payment.status]}</p>
        </div>
      </section>

      <section
        aria-label={`Действия с заказом ${order.number}`}
        className="rounded-xl border border-ink/10 p-3"
      >
        <h4
          ref={actionsHeadingRef}
          tabIndex={-1}
          className="font-display text-base font-semibold text-ink"
        >
          Сменить статус
        </h4>
        {allowedTransitions.length === 0 ? (
          <p className="mt-2 text-sm text-ink/70">Заказ в терминальном статусе, действий нет.</p>
        ) : (
          <ul className="mt-2 flex flex-wrap gap-2">
            {allowedTransitions.map((next) => (
              <li key={next}>
                <button
                  type="button"
                  className={
                    next === 'cancelled'
                      ? 'inline-flex min-h-11 items-center rounded-full border border-vermilion/40 px-4 text-sm font-medium text-vermilion-ink transition-colors hover:border-vermilion'
                      : 'inline-flex min-h-11 items-center rounded-full bg-vermilion px-4 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink'
                  }
                  onClick={() => onChangeStatus(order.number, next)}
                >
                  {ORDER_STATUS_LABELS[next]}
                </button>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby={`admin-history-${order.number}`}>
        <h4
          id={`admin-history-${order.number}`}
          className="font-display text-base font-semibold text-ink"
        >
          История статусов
        </h4>
        <ul aria-label="История статусов" className="mt-2 space-y-1 text-sm text-ink/80">
          {order.statusHistory.map((entry, index) => (
            <li
              key={`${entry.at}-${entry.status}-${index}`}
              className="flex flex-wrap justify-between gap-2"
            >
              <span>{ORDER_STATUS_LABELS[entry.status]}</span>
              <time dateTime={entry.at}>{formatDateTime(entry.at)}</time>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
