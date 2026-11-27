import type { DeliveryCostResult } from '../../lib/delivery';
import { formatRubles } from '../../lib/format';

interface CheckoutSummaryProps {
  readonly subtotal: number;
  readonly delivery: DeliveryCostResult;
}

function deliveryValue(delivery: DeliveryCostResult): string {
  if (delivery.deliveryCost === null) {
    return '—';
  }

  return formatRubles(delivery.deliveryCost);
}

/**
 * Checkout totals: subtotal, delivery cost for the selected fulfillment and
 * the order total. Below the minimum order the missing amount sits right next
 * to the total; an unselected zone explains why delivery is not calculated yet.
 */
export function CheckoutSummary({ subtotal, delivery }: CheckoutSummaryProps) {
  return (
    <section
      id="checkout-summary"
      aria-label="Итог заказа"
      tabIndex={-1}
      className="h-fit rounded-2xl border border-ink/10 bg-paper-raised p-4 lg:sticky lg:top-4"
    >
      <dl className="space-y-2">
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-sm text-ink/70">Подытог</dt>
          <dd className="text-base font-medium text-ink">{formatRubles(subtotal)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3">
          <dt className="text-sm text-ink/70">Доставка</dt>
          <dd className="text-base font-medium text-ink">{deliveryValue(delivery)}</dd>
        </div>
        <div className="flex items-baseline justify-between gap-3 border-t border-ink/10 pt-2">
          <dt className="text-base font-medium text-ink">Итого</dt>
          <dd className="text-lg font-semibold text-ink">{formatRubles(delivery.total)}</dd>
        </div>
      </dl>
      {delivery.status === 'below-minimum' ? (
        <p className="mt-3 text-sm font-medium text-vermilion-ink">
          До минимального заказа не хватает {formatRubles(delivery.missingToMinimum)}.
        </p>
      ) : null}
      {delivery.status === 'zone-required' ? (
        <p className="mt-3 text-sm text-ink/70">
          Выберите зону доставки, чтобы увидеть стоимость.
        </p>
      ) : null}
    </section>
  );
}
