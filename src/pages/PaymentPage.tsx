import { useState } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import { PAYMENT_DECLINE_MESSAGE, PAYMENT_DEMO_BANNER } from '../app/copy';
import { trackEvent } from '../analytics';
import { useCart } from '../cart/CartProvider';
import { clearCheckoutDraft, resolveCheckoutStorage } from '../checkout/storage';
import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';
import { formatRubles } from '../lib/format';
import { useOrders } from '../orders/OrdersProvider';
import { paymentComposition, resolvePaymentAccess } from '../payment/payment';
import {
  clearPaymentDraft,
  readPaymentDraft,
  resolvePaymentStorage,
} from '../payment/storage';

interface PaymentPageProps {
  readonly config: SiteConfig;
}

/**
 * Demo payment screen.
 *
 * The route is guarded: a missing or damaged draft, or the online-payment flag
 * switched off, sends the visitor back to checkout; `phone-only` sends them
 * home. The screen itself only simulates success or a bank decline and never
 * touches the network.
 */
export function PaymentPage({ config }: PaymentPageProps) {
  const navigate = useNavigate();
  const { clearCart } = useCart();
  const { createOrder } = useOrders();
  const [draft] = useState(() => readPaymentDraft(resolvePaymentStorage()));
  const [declined, setDeclined] = useState(false);

  const access = resolvePaymentAccess({
    orderMode: config.features.orderMode,
    onlinePaymentEnabled: config.features.onlinePayment,
    hasDraft: draft !== null,
  });

  if (draft === null || access !== 'payment') {
    return <Navigate to={access === 'home' ? '/' : '/checkout'} replace />;
  }

  function handleSuccess(): void {
    if (draft === null) {
      return;
    }

    const order = createOrder({
      lines: draft.lines,
      subtotal: draft.subtotal,
      deliveryCost: draft.deliveryCost,
      total: draft.total,
      fulfillment: draft.fulfillment,
      zone: draft.zone,
      address: draft.address,
      contacts: draft.contacts,
      comment: draft.comment,
      paymentMethod: 'online',
      paymentStatus: 'paid',
      createdAt: new Date(),
    });

    clearPaymentDraft(resolvePaymentStorage());
    clearCheckoutDraft(resolveCheckoutStorage());
    clearCart();
    trackEvent('demo_payment_success', {
      orderNumber: order.number,
      paymentMethod: 'online',
    });
    trackEvent('order_created', {
      orderNumber: order.number,
      paymentMethod: 'online',
      fulfillment: order.fulfillment,
    });
    // `replace` keeps the payment screen out of history, so Back cannot
    // reopen it and pay the same draft twice.
    navigate(`/order/${order.number}`, { replace: true });
  }

  const composition = paymentComposition(draft);

  return (
    <Page
      config={config}
      title="Демо-платёж"
      lead="Проверьте сумму и состав заказа, затем выберите исход демонстрации."
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-6">
          <p
            role="note"
            className="rounded-2xl border border-vermilion/40 bg-vermilion/10 px-4 py-3 font-display text-lg font-semibold text-ink"
          >
            {PAYMENT_DEMO_BANNER}
          </p>

          <p className="max-w-2xl text-sm leading-relaxed text-ink/80">
            Карта не вводится: реальный платёжный провайдер не подключён, поэтому полей номера
            карты, CVV и срока действия здесь нет. Деньги не списываются ни при успехе, ни при
            отказе.
          </p>

          <section aria-labelledby="payment-composition-heading">
            <h2
              id="payment-composition-heading"
              className="font-display text-xl font-semibold text-ink"
            >
              Состав заказа
            </h2>
            <ul aria-label="Состав заказа" className="mt-3 border-t border-ink/10">
              {composition.map((line) => (
                <li
                  key={`${line.kind}-${line.id}`}
                  className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 border-b border-ink/10 py-3"
                >
                  <span className="min-w-0 flex-1 break-words font-medium text-ink">
                    {line.name}
                  </span>
                  <span className="text-sm text-ink/70">
                    {`${line.quantity} × ${formatRubles(line.price)}`}
                  </span>
                  <span className="min-w-20 text-right font-semibold text-ink">
                    {formatRubles(line.amount)}
                  </span>
                </li>
              ))}
            </ul>
          </section>
        </div>

        <div className="min-w-0 space-y-4">
          <section
            aria-label="Сумма к оплате"
            className="h-fit rounded-2xl border border-ink/10 bg-paper-raised p-4"
          >
            <dl className="space-y-2">
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-sm text-ink/70">Подытог</dt>
                <dd className="text-base font-medium text-ink">{formatRubles(draft.subtotal)}</dd>
              </div>
              <div className="flex items-baseline justify-between gap-3">
                <dt className="text-sm text-ink/70">Доставка</dt>
                <dd className="text-base font-medium text-ink">
                  {formatRubles(draft.deliveryCost)}
                </dd>
              </div>
              <div className="flex items-baseline justify-between gap-3 border-t border-ink/10 pt-2">
                <dt className="text-base font-medium text-ink">Итого</dt>
                <dd className="text-lg font-semibold text-ink">{formatRubles(draft.total)}</dd>
              </div>
            </dl>
          </section>

          {declined ? (
            <p
              role="alert"
              className="rounded-2xl border border-vermilion/40 bg-vermilion/10 px-4 py-3 text-sm font-medium leading-relaxed text-ink"
            >
              {PAYMENT_DECLINE_MESSAGE}
            </p>
          ) : null}

          <button
            type="button"
            onClick={handleSuccess}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
          >
            Оплатить демо-заказ
          </button>
          <button
            type="button"
            onClick={() => {
              setDeclined(true);
              trackEvent('demo_payment_fail', {});
            }}
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full border border-ink/20 bg-paper-raised px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
          >
            Смоделировать отказ банка
          </button>
          <Link
            to="/checkout"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full px-5 text-sm font-medium text-ink underline decoration-ink/30 underline-offset-2 transition-colors hover:text-vermilion-ink"
          >
            Вернуться к оформлению
          </Link>
        </div>
      </div>
    </Page>
  );
}
