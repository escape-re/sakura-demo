import { OrderTotals } from '../order/OrderTotals';
import type { DeliveryCostResult } from '../../lib/delivery';
import { formatRubles } from '../../lib/format';

interface CheckoutSummaryProps {
  readonly subtotal: number;
  readonly delivery: DeliveryCostResult;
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
      <OrderTotals
        subtotal={subtotal}
        deliveryCost={delivery.deliveryCost}
        total={delivery.total}
      />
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
