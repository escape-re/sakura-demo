import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { trackEvent } from '../analytics';
import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';
import { formatDateTime } from '../lib/datetime';
import { formatPhone, formatRubles } from '../lib/format';
import { parseOrderSequence } from '../lib/order-number';
import {
  FULFILLMENT_LABELS,
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  PAYMENT_METHOD_LABELS,
  PAYMENT_STATUS_LABELS,
  getAllowedTransitions,
  type OrderStatus,
} from '../lib/order-status';
import { useOrders } from '../orders/OrdersProvider';
import type { DemoOrder } from '../orders/types';

interface AdminPageProps {
  readonly config: SiteConfig;
}

function DemoAdminNotice() {
  return (
    <aside
      role="note"
      aria-label="Пометка о демо-админке"
      className="rounded-2xl border border-vermilion/30 bg-vermilion/5 p-4 text-sm leading-relaxed text-ink/80"
    >
      <p className="font-medium text-ink">Это демо-админка без авторизации.</p>
      <p className="mt-1">
        Экран открыт без авторизации и показывает демо-заказы, созданные в этом браузере. В рабочей
        версии понадобится вход в систему.
      </p>
    </aside>
  );
}

function AdminEmptyState() {
  return (
    <section
      aria-labelledby="admin-empty-heading"
      className="rounded-2xl border border-ink/10 bg-paper-raised p-6"
    >
      <h2 id="admin-empty-heading" className="font-display text-xl font-semibold text-ink">
        Пока пусто
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink/80">
        Демо-заказов пока нет. Оформите заказ в демо.
      </p>
      <Link
        to="/menu"
        className="mt-4 inline-flex min-h-11 items-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
      >
        В меню
      </Link>
    </section>
  );
}

function countByStatus(orders: readonly DemoOrder[]): Readonly<Record<OrderStatus, number>> {
  const counts: Record<OrderStatus, number> = {
    new: 0,
    accepted: 0,
    cooking: 0,
    ready: 0,
    delivering: 0,
    done: 0,
    cancelled: 0,
  };

  for (const order of orders) {
    counts[order.status] += 1;
  }

  return counts;
}

/** Newest first; equal timestamps fall back to the higher order number. */
function sortNewestFirst(orders: readonly DemoOrder[]): DemoOrder[] {
  return [...orders].sort((a, b) => {
    const byDate = b.createdAt.localeCompare(a.createdAt);

    return byDate !== 0
      ? byDate
      : (parseOrderSequence(b.number) ?? 0) - (parseOrderSequence(a.number) ?? 0);
  });
}

const FILTER_BUTTON_CLASS =
  'inline-flex min-h-11 items-center gap-1.5 rounded-full border px-3 text-sm font-medium transition-colors';

function filterButtonClass(active: boolean): string {
  return active
    ? `${FILTER_BUTTON_CLASS} border-ink bg-ink text-paper`
    : `${FILTER_BUTTON_CLASS} border-ink/20 bg-paper-raised text-ink hover:border-ink`;
}

interface AdminFiltersProps {
  readonly orders: readonly DemoOrder[];
  readonly filter: OrderStatus | null;
  readonly onChange: (filter: OrderStatus | null) => void;
}

function AdminFilters({ orders, filter, onChange }: AdminFiltersProps) {
  const counts = countByStatus(orders);

  return (
    <div role="group" aria-label="Фильтр по статусам" className="flex flex-wrap gap-2">
      <button
        type="button"
        aria-pressed={filter === null}
        aria-label={`Все: ${orders.length}`}
        className={filterButtonClass(filter === null)}
        onClick={() => onChange(null)}
      >
        <span>Все</span>
        <span aria-hidden="true">{orders.length}</span>
      </button>
      {ORDER_STATUSES.map((status) => (
        <button
          key={status}
          type="button"
          aria-pressed={filter === status}
          aria-label={`${ORDER_STATUS_LABELS[status]}: ${counts[status]}`}
          className={filterButtonClass(filter === status)}
          onClick={() => onChange(status)}
        >
          <span>{ORDER_STATUS_LABELS[status]}</span>
          <span aria-hidden="true">{counts[status]}</span>
        </button>
      ))}
    </div>
  );
}

function AdminOrderDetails({
  config,
  order,
  onChangeStatus,
}: {
  readonly config: SiteConfig;
  readonly order: DemoOrder;
  readonly onChangeStatus: (number: string, status: OrderStatus) => void;
}) {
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
        <ul aria-label="Состав заказа" className="mt-2 border-t border-ink/10">
          {order.lines.map((line) => (
            <li
              key={`${line.kind}-${line.id}`}
              className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ink/10 py-2 text-sm"
            >
              <span className="min-w-0 flex-1 break-words font-medium text-ink">{line.name}</span>
              <span className="text-ink/70">{`${line.quantity} × ${formatRubles(line.price)}`}</span>
              <span className="min-w-20 text-right font-semibold text-ink">
                {formatRubles(line.price * line.quantity)}
              </span>
            </li>
          ))}
        </ul>
        <dl className="mt-3 space-y-1 text-sm">
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-ink/70">Подытог</dt>
            <dd className="text-ink">{formatRubles(order.subtotal)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3">
            <dt className="text-ink/70">Доставка</dt>
            <dd className="text-ink">{formatRubles(order.deliveryCost)}</dd>
          </div>
          <div className="flex items-baseline justify-between gap-3 border-t border-ink/10 pt-1">
            <dt className="font-medium text-ink">Итого</dt>
            <dd className="font-semibold text-ink">{formatRubles(order.total)}</dd>
          </div>
        </dl>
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
                  className="underline decoration-ink/30 underline-offset-2 hover:text-vermilion-ink"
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
          <p className="mt-2 text-sm text-ink/70">
            Заказ в терминальном статусе, действий нет.
          </p>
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

function AdminOrderCard({
  config,
  order,
  onChangeStatus,
}: {
  readonly config: SiteConfig;
  readonly order: DemoOrder;
  readonly onChangeStatus: (number: string, status: OrderStatus) => void;
}) {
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

/**
 * Demo admin: the owner's view of locally stored demo orders with lifecycle
 * transitions. It is deliberately open without auth while the feature flag is
 * on, and says so permanently at the top.
 */
export function AdminPage({ config }: AdminPageProps) {
  const { orders, changeStatus } = useOrders();
  const [filter, setFilter] = useState<OrderStatus | null>(null);
  const [announcement, setAnnouncement] = useState('');
  const sortedOrders = sortNewestFirst(orders);
  const visibleOrders =
    filter === null ? sortedOrders : sortedOrders.filter((order) => order.status === filter);

  function handleStatusChange(number: string, status: OrderStatus): void {
    const order = orders.find((candidate) => candidate.number === number);

    if (
      order === undefined ||
      !getAllowedTransitions(order.status, order.fulfillment).includes(status)
    ) {
      return;
    }

    changeStatus(number, status);
    setAnnouncement(`Статус заказа ${number}: ${ORDER_STATUS_LABELS[status]}`);
    trackEvent('admin_status_change', {
      orderNumber: number,
      from: order.status,
      to: status,
    });
  }

  return (
    <Page
      config={config}
      title="Демо-админка"
      lead="Список демо-заказов этого браузера и смена статусов по жизненному циклу заказа."
    >
      <div className="space-y-6">
        <p role="status" aria-live="polite" className="sr-only">
          {announcement}
        </p>
        <DemoAdminNotice />
        {orders.length === 0 ? (
          <AdminEmptyState />
        ) : (
          <>
            <AdminFilters orders={orders} filter={filter} onChange={setFilter} />
            {visibleOrders.length === 0 ? (
              <section aria-labelledby="admin-filter-empty-heading" className="space-y-3">
                <h2
                  id="admin-filter-empty-heading"
                  className="font-display text-xl font-semibold text-ink"
                >
                  Нет заказов с таким статусом
                </h2>
                <p className="text-sm text-ink/80">
                  Выберите другой статус или покажите все демо-заказы.
                </p>
                <button
                  type="button"
                  className="inline-flex min-h-11 items-center rounded-full border border-ink/20 bg-paper-raised px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
                  onClick={() => setFilter(null)}
                >
                  Показать все
                </button>
              </section>
            ) : (
              <section aria-labelledby="admin-orders-heading" className="space-y-3">
                <h2
                  id="admin-orders-heading"
                  className="font-display text-2xl font-semibold text-ink"
                >
                  Демо-заказы
                </h2>
                <ul aria-label="Демо-заказы" className="space-y-3">
                  {visibleOrders.map((order) => (
                    <AdminOrderCard
                      key={order.number}
                      config={config}
                      order={order}
                      onChangeStatus={handleStatusChange}
                    />
                  ))}
                </ul>
              </section>
            )}
          </>
        )}
      </div>
    </Page>
  );
}
