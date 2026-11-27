import { formatRubles } from '../../lib/format';
import type { OrderLineRow } from '../../orders/order';

interface OrderLineListProps {
  readonly lines: readonly OrderLineRow[];
  readonly ariaLabel?: string;
  /** `compact` matches the dense demo-admin details block. */
  readonly size?: 'base' | 'compact';
}

/**
 * Ordered line composition shared by the payment, order and demo-admin
 * screens. Presentational only: names, unit prices and amounts come in props.
 */
export function OrderLineList({
  lines,
  ariaLabel = 'Состав заказа',
  size = 'base',
}: OrderLineListProps) {
  const compact = size === 'compact';

  return (
    <ul
      aria-label={ariaLabel}
      className={compact ? 'mt-2 border-t border-ink/10' : 'mt-3 border-t border-ink/10'}
    >
      {lines.map((line) => (
        <li
          key={`${line.kind}-${line.id}`}
          className={
            compact
              ? 'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ink/10 py-2 text-sm'
              : 'flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ink/10 py-3'
          }
        >
          <span className="min-w-0 flex-1 break-words font-medium text-ink">{line.name}</span>
          <span className={compact ? 'text-ink/70' : 'text-sm text-ink/70'}>
            {`${line.quantity} × ${formatRubles(line.price)}`}
          </span>
          <span className="min-w-20 text-right font-semibold text-ink">
            {formatRubles(line.amount)}
          </span>
        </li>
      ))}
    </ul>
  );
}
