import {
  ORDER_STATUSES,
  ORDER_STATUS_LABELS,
  type OrderStatus,
} from '../../lib/order-status';
import type { DemoOrder } from '../../orders/types';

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

/** Status filter with per-status counters, including the total. */
export function AdminFilters({ orders, filter, onChange }: AdminFiltersProps) {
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
