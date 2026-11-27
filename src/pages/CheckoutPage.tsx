import { useEffect, useMemo, useRef, useState, type FormEvent } from 'react';
import { Link, Navigate, useNavigate } from 'react-router-dom';

import { ORDER_ADDITIONS } from '../additions';
import { trackEvent } from '../analytics';
import { isCartEmpty } from '../cart/cart';
import { useCart } from '../cart/CartProvider';
import { clearCheckoutDraft, readCheckoutDraft, resolveCheckoutStorage, writeCheckoutDraft } from '../checkout/storage';
import { CheckoutSummary } from '../components/checkout/CheckoutSummary';
import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';
import {
  CHECKOUT_FIELD_ORDER,
  EMPTY_CHECKOUT_FORM,
  type CheckoutField,
  type CheckoutFormValues,
  type CheckoutRules,
  validateCheckout,
} from '../lib/checkout';
import { calculateDeliveryCost } from '../lib/delivery';
import { formatRubles } from '../lib/format';
import { menuItems } from '../menu';
import { buildOrderLines } from '../orders/order';
import { useOrders } from '../orders/OrdersProvider';
import type { OrderZoneSnapshot } from '../orders/types';
import { createPaymentDraft } from '../payment/payment';
import {
  clearPaymentDraft,
  resolvePaymentStorage,
  writePaymentDraft,
} from '../payment/storage';

const FIELD_CLASS =
  'mt-1 min-h-11 w-full rounded-xl border border-ink/20 bg-paper-raised px-3 py-2 text-base text-ink focus:border-vermilion';
const LABEL_CLASS = 'block text-sm font-medium text-ink';
const ERROR_CLASS = 'mt-1 text-sm text-vermilion-ink';

const CHECKOUT_FIELDS: ReadonlySet<string> = new Set(CHECKOUT_FIELD_ORDER);

function isCheckoutField(value: string): value is CheckoutField {
  return CHECKOUT_FIELDS.has(value);
}

function describeZoneSurcharge(surcharge: number): string {
  return surcharge === 0 ? 'без надбавки' : formatRubles(surcharge);
}

function toDraft(values: CheckoutFormValues) {
  return {
    name: values.name,
    phone: values.phone,
    fulfillment: values.fulfillment,
    zoneId: values.zoneId,
    address: values.address,
    comment: values.comment,
    paymentMethod: values.paymentMethod,
  };
}

interface CheckoutPageProps {
  readonly config: SiteConfig;
}

/**
 * Checkout for delivery and pickup.
 *
 * The form state lives here; every rule comes from `lib/checkout` and every
 * amount from `lib/delivery`. Cash on delivery creates a demo order and opens
 * its screen; the online option snapshots the validated order into the demo
 * payment draft and opens `/payment`, leaving the cart and the checkout draft
 * in place until the payment succeeds.
 */
export function CheckoutPage({ config }: CheckoutPageProps) {
  const navigate = useNavigate();
  const { cart, totals, clearCart } = useCart();
  const { createOrder } = useOrders();
  const storage = resolveCheckoutStorage();

  const [values, setValues] = useState<CheckoutFormValues>(() => ({
    ...EMPTY_CHECKOUT_FORM,
    ...readCheckoutDraft(storage),
  }));
  const [errors, setErrors] = useState<Readonly<Partial<Record<CheckoutField, string>>>>({});

  // The empty-cart guard must not hijack the order screen right after a
  // successful submit, when the cart is cleared before navigation commits.
  const submittedRef = useRef(false);
  const beginCheckoutTracked = useRef(false);
  const nameRef = useRef<HTMLInputElement>(null);
  const phoneRef = useRef<HTMLInputElement>(null);
  const zoneRef = useRef<HTMLSelectElement>(null);
  const addressRef = useRef<HTMLInputElement>(null);
  const consentRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    writeCheckoutDraft(storage, toDraft(values));
  }, [storage, values]);

  // `begin_checkout` marks entering the screen with something to order. A
  // submit does not repeat it: the goal answers "did the visitor start
  // checkout?", while `order_created` covers the completed order.
  useEffect(() => {
    if (beginCheckoutTracked.current || isCartEmpty(cart)) {
      return;
    }
    beginCheckoutTracked.current = true;
    trackEvent('begin_checkout', {
      items: [...cart.menuLines, ...cart.additionLines].map((line) => ({
        itemId: line.id,
        quantity: line.quantity,
      })),
    });
  }, [cart]);

  const zonesEnabled = config.features.deliveryZones;
  const onlinePaymentEnabled = config.features.onlinePayment;
  const zones = config.money.deliveryZones;
  const zoneSurcharge = zonesEnabled
    ? (zones.find((zone) => zone.id === values.zoneId)?.surcharge ?? null)
    : null;
  const delivery = useMemo(
    () =>
      calculateDeliveryCost({
        fulfillment: values.fulfillment,
        subtotal: totals.subtotal,
        zoneSurcharge,
        zonesEnabled,
        minimumOrder: config.money.minimumOrder,
        freeDeliveryThreshold: config.money.freeDeliveryThreshold,
      }),
    [
      values.fulfillment,
      totals.subtotal,
      zoneSurcharge,
      zonesEnabled,
      config.money.minimumOrder,
      config.money.freeDeliveryThreshold,
    ],
  );

  function updateField<K extends keyof CheckoutFormValues>(
    field: K,
    value: CheckoutFormValues[K],
  ): void {
    setValues((current) => ({ ...current, [field]: value }));

    if (isCheckoutField(field)) {
      setErrors((current) => {
        if (current[field] === undefined) {
          return current;
        }

        const next = { ...current };
        delete next[field];

        return next;
      });
    }
  }

  function focusField(field: CheckoutField | null): void {
    if (field === null) {
      return;
    }

    const refs = {
      name: nameRef,
      phone: phoneRef,
      zone: zoneRef,
      address: addressRef,
      consent: consentRef,
    };
    refs[field].current?.focus();
  }

  function handleSubmit(event: FormEvent<HTMLFormElement>): void {
    event.preventDefault();

    if (submittedRef.current) {
      return;
    }

    const rules: CheckoutRules = {
      zonesEnabled,
      zoneIds: zones.map((zone) => zone.id),
      onlinePaymentEnabled,
    };
    const result = validateCheckout({ values, rules });

    setErrors(result.errors);

    if (!result.valid) {
      focusField(result.firstInvalidField);

      return;
    }

    if (delivery.status === 'below-minimum') {
      // The form is valid but delivery is blocked: move focus to the summary
      // that explains the missing amount instead of leaving the press silent.
      document.getElementById('checkout-summary')?.focus();
      return;
    }

    const selectedZoneId = result.values.zoneId;
    const zone = selectedZoneId === null ? null : (zones.find((item) => item.id === selectedZoneId) ?? null);
    const zoneSnapshot: OrderZoneSnapshot | null =
      zone === null
        ? null
        : { id: zone.id, label: zone.label, surcharge: zone.surcharge };
    const lines = buildOrderLines(cart, menuItems, ORDER_ADDITIONS);
    const deliveryCost = delivery.deliveryCost ?? 0;

    if (result.values.paymentMethod === 'online') {
      writePaymentDraft(
        resolvePaymentStorage(),
        createPaymentDraft({
          lines,
          subtotal: totals.subtotal,
          deliveryCost,
          fulfillment: result.values.fulfillment,
          zone: zoneSnapshot,
          address: result.values.address,
          contacts: { name: result.values.name, phone: result.values.phone },
          comment: result.values.comment,
        }),
      );
      navigate('/payment');

      return;
    }

    const order = createOrder({
      lines,
      subtotal: totals.subtotal,
      deliveryCost,
      total: delivery.total,
      fulfillment: result.values.fulfillment,
      zone: zoneSnapshot,
      address: result.values.address,
      contacts: { name: result.values.name, phone: result.values.phone },
      comment: result.values.comment,
      paymentMethod: 'cash',
      paymentStatus: 'pending',
      createdAt: new Date(),
    });

    submittedRef.current = true;
    trackEvent('order_created', {
      orderNumber: order.number,
      paymentMethod: 'cash',
      fulfillment: order.fulfillment,
    });
    clearCart();
    clearCheckoutDraft(storage);
    // A draft left over from an abandoned demo payment must not outlive a
    // cash order: its deep link would otherwise offer to pay an old snapshot.
    clearPaymentDraft(resolvePaymentStorage());
    navigate(`/order/${order.number}`);
  }

  if (isCartEmpty(cart) && !submittedRef.current) {
    return <Navigate to="/cart" replace />;
  }

  const nameError = errors.name;
  const phoneError = errors.phone;
  const zoneError = errors.zone;
  const addressError = errors.address;
  const consentError = errors.consent;
  const deliveryChosen = values.fulfillment === 'delivery';
  const paymentMethod = onlinePaymentEnabled ? values.paymentMethod : 'cash';

  return (
    <Page config={config} title="Оформление">
      <form noValidate onSubmit={handleSubmit} className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          <fieldset>
            <legend className="font-display text-xl font-semibold text-ink">Способ получения</legend>
            <div className="mt-3 flex flex-col gap-2 sm:flex-row sm:gap-6">
              <label className="inline-flex min-h-11 items-center gap-2 text-sm text-ink">
                <input
                  type="radio"
                  name="fulfillment"
                  value="delivery"
                  checked={values.fulfillment === 'delivery'}
                  onChange={() => updateField('fulfillment', 'delivery')}
                  className="h-4 w-4 accent-vermilion"
                />
                Доставка
              </label>
              <label className="inline-flex min-h-11 items-center gap-2 text-sm text-ink">
                <input
                  type="radio"
                  name="fulfillment"
                  value="pickup"
                  checked={values.fulfillment === 'pickup'}
                  onChange={() => updateField('fulfillment', 'pickup')}
                  className="h-4 w-4 accent-vermilion"
                />
                Самовывоз
              </label>
            </div>
            {deliveryChosen ? null : (
              <p className="mt-2 text-sm text-ink/70">
                Заберите заказ по адресу: {config.brand.address}.
              </p>
            )}
          </fieldset>

          <section aria-labelledby="checkout-contacts-heading">
            <h2
              id="checkout-contacts-heading"
              className="font-display text-xl font-semibold text-ink"
            >
              Контакты
            </h2>
            <div className="mt-3 grid gap-4 sm:grid-cols-2">
              <div>
                <label htmlFor="checkout-name" className={LABEL_CLASS}>
                  Имя
                </label>
                <input
                  id="checkout-name"
                  ref={nameRef}
                  value={values.name}
                  onChange={(event) => updateField('name', event.target.value)}
                  aria-invalid={nameError !== undefined}
                  aria-describedby={nameError === undefined ? undefined : 'checkout-name-error'}
                  autoComplete="name"
                  className={FIELD_CLASS}
                />
                {nameError === undefined ? null : (
                  <p id="checkout-name-error" className={ERROR_CLASS}>
                    {nameError}
                  </p>
                )}
              </div>
              <div>
                <label htmlFor="checkout-phone" className={LABEL_CLASS}>
                  Телефон
                </label>
                <input
                  id="checkout-phone"
                  ref={phoneRef}
                  value={values.phone}
                  onChange={(event) => updateField('phone', event.target.value)}
                  aria-invalid={phoneError !== undefined}
                  aria-describedby={phoneError === undefined ? undefined : 'checkout-phone-error'}
                  autoComplete="tel"
                  inputMode="tel"
                  className={FIELD_CLASS}
                />
                {phoneError === undefined ? null : (
                  <p id="checkout-phone-error" className={ERROR_CLASS}>
                    {phoneError}
                  </p>
                )}
              </div>
            </div>
          </section>

          {deliveryChosen ? (
            <section aria-labelledby="checkout-delivery-heading">
              <h2
                id="checkout-delivery-heading"
                className="font-display text-xl font-semibold text-ink"
              >
                Доставка
              </h2>
              <div className="mt-3 space-y-4">
                {zonesEnabled ? (
                  <div>
                    <label htmlFor="checkout-zone" className={LABEL_CLASS}>
                      Зона доставки
                    </label>
                    <select
                      id="checkout-zone"
                      ref={zoneRef}
                      value={values.zoneId}
                      onChange={(event) => updateField('zoneId', event.target.value)}
                      aria-invalid={zoneError !== undefined}
                      aria-describedby={
                        zoneError === undefined ? undefined : 'checkout-zone-error'
                      }
                      className={FIELD_CLASS}
                    >
                      <option value="">Выберите зону доставки</option>
                      {zones.map((zone) => (
                        <option key={zone.id} value={zone.id}>
                          {`${zone.label} — ${describeZoneSurcharge(zone.surcharge)}`}
                        </option>
                      ))}
                    </select>
                    {zoneError === undefined ? null : (
                      <p id="checkout-zone-error" className={ERROR_CLASS}>
                        {zoneError}
                      </p>
                    )}
                  </div>
                ) : null}
                <div>
                  <label htmlFor="checkout-address" className={LABEL_CLASS}>
                    Адрес доставки
                  </label>
                  <input
                    id="checkout-address"
                    ref={addressRef}
                    value={values.address}
                    onChange={(event) => updateField('address', event.target.value)}
                    aria-invalid={addressError !== undefined}
                    aria-describedby={
                      addressError === undefined ? undefined : 'checkout-address-error'
                    }
                    autoComplete="street-address"
                    className={FIELD_CLASS}
                  />
                  {addressError === undefined ? null : (
                    <p id="checkout-address-error" className={ERROR_CLASS}>
                      {addressError}
                    </p>
                  )}
                </div>
              </div>
            </section>
          ) : null}

          <div>
            <label htmlFor="checkout-comment" className={LABEL_CLASS}>
              Комментарий
            </label>
            <p id="checkout-comment-hint" className="mt-1 text-sm text-ink/70">
              Необязательно: домофон, этаж или пожелания к заказу.
            </p>
            <textarea
              id="checkout-comment"
              value={values.comment}
              onChange={(event) => updateField('comment', event.target.value)}
              aria-describedby="checkout-comment-hint"
              rows={3}
              className={FIELD_CLASS}
            />
          </div>

          <fieldset>
            <legend className="font-display text-xl font-semibold text-ink">Оплата</legend>
            <div className="mt-3 flex flex-col gap-2">
              <label className="inline-flex min-h-11 items-center gap-2 text-sm text-ink">
                <input
                  type="radio"
                  name="payment"
                  value="cash"
                  checked={paymentMethod === 'cash'}
                  onChange={() => updateField('paymentMethod', 'cash')}
                  className="h-4 w-4 accent-vermilion"
                />
                Оплата при получении
              </label>
              {onlinePaymentEnabled ? (
                <label className="inline-flex min-h-11 items-center gap-2 text-sm text-ink">
                  <input
                    type="radio"
                    name="payment"
                    value="online"
                    checked={paymentMethod === 'online'}
                    onChange={() => updateField('paymentMethod', 'online')}
                    className="h-4 w-4 accent-vermilion"
                  />
                  Демо-платёж онлайн
                </label>
              ) : null}
            </div>
          </fieldset>

          <div>
            <label
              htmlFor="checkout-consent"
              className="flex min-h-11 items-start gap-2 py-1 text-sm leading-relaxed text-ink"
            >
              <input
                type="checkbox"
                id="checkout-consent"
                ref={consentRef}
                checked={values.consent}
                onChange={(event) => updateField('consent', event.target.checked)}
                aria-invalid={consentError !== undefined}
                aria-describedby={
                  consentError === undefined ? undefined : 'checkout-consent-error'
                }
                className="mt-0.5 h-4 w-4 accent-vermilion"
              />
              <span>
                Я согласен с{' '}
                <Link
                  to="/privacy"
                  target="_blank"
                  rel="noreferrer"
                  className="underline decoration-ink/30 underline-offset-2 hover:text-vermilion-ink"
                >
                  политикой конфиденциальности
                </Link>
              </span>
            </label>
            {consentError === undefined ? null : (
              <p id="checkout-consent-error" className={ERROR_CLASS}>
                {consentError}
              </p>
            )}
          </div>
        </div>

        <div className="min-w-0 space-y-4">
          <CheckoutSummary subtotal={totals.subtotal} delivery={delivery} />
          <button
            type="submit"
            className="inline-flex min-h-11 w-full items-center justify-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
          >
            Оформить заказ
          </button>
          <p className="text-xs leading-relaxed text-ink/70">
            Это демонстрационный заказ: он не отправляется на кухню и ни к чему не обязывает.
          </p>
        </div>
      </form>
    </Page>
  );
}
