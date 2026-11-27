import { useState } from 'react';

import { trackEvent } from '../analytics';
import { AdminEmptyState, AdminFilterEmptyState } from '../components/admin/AdminEmptyState';
import { AdminFilters } from '../components/admin/AdminFilters';
import { AdminNotice } from '../components/admin/AdminNotice';
import { AdminOrderCard } from '../components/admin/AdminOrderCard';
import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';
import { parseOrderSequence } from '../lib/order-number';
import { ORDER_STATUS_LABELS, type OrderStatus } from '../lib/order-status';
import { useOrders } from '../orders/OrdersProvider';
import type { DemoOrder } from '../orders/types';

interface AdminPageProps {
  readonly config: SiteConfig;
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

/**
 * Demo admin: the owner's view of locally stored demo orders with lifecycle
 * transitions. It is deliberately open without auth while the feature flag is
 * on, and says so permanently at the top. `changeStatus` in the orders provider
 * is the single authority on which transitions are valid.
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

    if (order === undefined) {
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
        <AdminNotice />
        {orders.length === 0 ? (
          <AdminEmptyState />
        ) : (
          <>
            <AdminFilters orders={orders} filter={filter} onChange={setFilter} />
            {visibleOrders.length === 0 ? (
              <AdminFilterEmptyState onReset={() => setFilter(null)} />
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
