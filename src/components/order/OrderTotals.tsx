import { formatRubles } from '../../lib/format';

interface OrderTotalsProps {
  readonly subtotal: number;
  /** `null` while the delivery cost is not known yet (below the minimum order). */
  readonly deliveryCost: number | null;
  readonly total: number;
  /** `compact` matches the dense demo-admin details block. */
  readonly size?: 'base' | 'compact';
}

/**
 * Subtotal, delivery and total rows shared by checkout, payment, the order
 * screen and the demo admin. Presentational only: callers pass the amounts.
 */
export function OrderTotals({ subtotal, deliveryCost, total, size = 'base' }: OrderTotalsProps) {
  const compact = size === 'compact';
  const termClass = compact ? 'text-ink/70' : 'text-sm text-ink/70';
  const valueClass = compact ? 'text-ink' : 'text-base font-medium text-ink';

  return (
    <dl className={compact ? 'space-y-1 text-sm' : 'space-y-2'}>
      <div className="flex items-baseline justify-between gap-3">
        <dt className={termClass}>Сумма заказа</dt>
        <dd className={valueClass}>{formatRubles(subtotal)}</dd>
      </div>
      <div className="flex items-baseline justify-between gap-3">
        <dt className={termClass}>Доставка</dt>
        <dd className={valueClass}>{deliveryCost === null ? '—' : formatRubles(deliveryCost)}</dd>
      </div>
      <div
        className={
          compact
            ? 'flex items-baseline justify-between gap-3 border-t border-ink/10 pt-1'
            : 'flex items-baseline justify-between gap-3 border-t border-ink/10 pt-2'
        }
      >
        <dt className={compact ? 'font-medium text-ink' : 'text-base font-medium text-ink'}>Итого</dt>
        <dd className={compact ? 'font-semibold text-ink' : 'text-lg font-semibold text-ink'}>
          {formatRubles(total)}
        </dd>
      </div>
    </dl>
  );
}
