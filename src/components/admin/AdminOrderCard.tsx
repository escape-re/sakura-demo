import { useState } from 'react';

import type { SiteConfig } from '../../config/site';
import { formatDateTime } from '../../lib/datetime';
import { formatRubles } from '../../lib/format';
import {
  FULFILLMENT_LABELS,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from '../../lib/order-status';
import type { DemoOrder } from '../../orders/types';
import { AdminOrderDetails } from './AdminOrderDetails';

interface AdminOrderCardProps {
  readonly config: SiteConfig;
  readonly order: DemoOrder;
  readonly onChangeStatus: (number: string, status: OrderStatus) => void;
}

/** One order in the demo-admin list with its summary and expandable details. */
export function AdminOrderCard({ config, order, onChangeStatus }: AdminOrderCardProps) {
  const [expanded, setExpanded] = useState(false);
  const detailsId = `admin-order-details-${order.number}`;

  return (
    <li className="rounded-2xl border border-ink/10 bg-paper-raised p-4">
      <article aria-labelledby={`admin-order-${order.number}`}>
        <div className="flex flex-wrap items-baseline justify-between gap-2">
          <h3
            id={`admin-order-${order.number}`}
            className="font-display text-lg font-semibold text-ink"
          >
            {order.number}
          </h3>
          <button
            type="button"
            aria-expanded={expanded}
            aria-controls={detailsId}
            aria-label={`Детали заказа ${order.number}`}
            className="inline-flex min-h-11 items-center rounded-full border border-ink/20 px-4 text-sm font-medium text-ink transition-colors hover:border-ink"
            onClick={() => setExpanded((open) => !open)}
          >
            {expanded ? 'Скрыть детали' : 'Показать детали'}
          </button>
        </div>
        <div role="group" aria-label={`Сводка заказа ${order.number}`}>
          <dl className="mt-2 grid grid-cols-2 gap-x-4 gap-y-2 text-sm sm:grid-cols-3">
            <div>
              <dt className="text-ink/70">Дата</dt>
              <dd className="text-ink">{formatDateTime(order.createdAt)}</dd>
            </div>
            <div>
              <dt className="text-ink/70">Клиент</dt>
              <dd className="text-ink">{order.contacts.name}</dd>
            </div>
            <div>
              <dt className="text-ink/70">Сумма</dt>
              <dd className="font-medium text-ink">{formatRubles(order.total)}</dd>
            </div>
            <div>
              <dt className="text-ink/70">Получение</dt>
              <dd className="text-ink">{FULFILLMENT_LABELS[order.fulfillment]}</dd>
            </div>
            <div>
              <dt className="text-ink/70">Статус</dt>
              <dd className="font-medium text-ink">{ORDER_STATUS_LABELS[order.status]}</dd>
            </div>
          </dl>
        </div>
        {expanded ? (
          <section id={detailsId} aria-label={`Детали заказа ${order.number}`}>
            <AdminOrderDetails config={config} order={order} onChangeStatus={onChangeStatus} />
          </section>
        ) : null}
      </article>
    </li>
  );
}
