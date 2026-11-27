/**
 * Checkout form values, Russian phone normalization and field validation.
 *
 * Pure and DOM-free: the checkout page owns the form state and delegates every
 * rule here. Delivery cost lives in `lib/delivery` because it depends on the
 * cart subtotal, not on the text fields.
 */

/** How the visitor receives the order. Delivery is the default. */
export type FulfillmentMethod = 'delivery' | 'pickup';

/** Cash on delivery or the demo online payment handled by the payment screen. */
export type PaymentMethod = 'cash' | 'online';

export interface CheckoutFormValues {
  readonly name: string;
  readonly phone: string;
  readonly fulfillment: FulfillmentMethod;
  readonly zoneId: string;
  readonly address: string;
  readonly comment: string;
  readonly paymentMethod: PaymentMethod;
  readonly consent: boolean;
}

export const EMPTY_CHECKOUT_FORM: CheckoutFormValues = {
  name: '',
  phone: '',
  fulfillment: 'delivery',
  zoneId: '',
  address: '',
  comment: '',
  paymentMethod: 'cash',
  consent: false,
};

/** Fields that can carry a validation error, in the order they are focused. */
export type CheckoutField = 'name' | 'phone' | 'zone' | 'address' | 'consent';

export const CHECKOUT_FIELD_ORDER: readonly CheckoutField[] = [
  'name',
  'phone',
  'zone',
  'address',
  'consent',
];

export const CHECKOUT_ERROR_MESSAGES = {
  name: 'Укажите имя: минимум 2 символа.',
  phone: 'Укажите российский телефон: 10 или 11 цифр.',
  zone: 'Выберите зону доставки.',
  address: 'Укажите адрес доставки: минимум 5 символов.',
  consent: 'Подтвердите согласие с политикой конфиденциальности.',
} as const satisfies Record<CheckoutField, string>;

export interface CheckoutRules {
  /** Zone picker is shown and the zone is required for delivery. */
  readonly zonesEnabled: boolean;
  /** Ids from `money.deliveryZones`; an unknown stored id is invalid. */
  readonly zoneIds: readonly string[];
  /** Off hides the demo-payment option and forces cash on delivery. */
  readonly onlinePaymentEnabled: boolean;
}

export interface CheckoutValidatedValues {
  readonly name: string;
  /** Normalized to `+7XXXXXXXXXX`. */
  readonly phone: string;
  readonly fulfillment: FulfillmentMethod;
  /** `null` for pickup and when the zones flag is off. */
  readonly zoneId: string | null;
  /** `null` for pickup. */
  readonly address: string | null;
  readonly comment: string;
  readonly paymentMethod: PaymentMethod;
}

export interface CheckoutValidationResult {
  readonly valid: boolean;
  readonly errors: Readonly<Partial<Record<CheckoutField, string>>>;
  readonly values: CheckoutValidatedValues;
  readonly firstInvalidField: CheckoutField | null;
}

/**
 * Normalizes a Russian phone to `+7XXXXXXXXXX`, or returns `null`.
 *
 * All non-digits are dropped. Ten digits are a number without the country
 * code, eleven must start with 7 or 8; anything else is not a Russian number.
 */
export function normalizeRussianPhone(input: string): string | null {
  const digits = input.replace(/\D/gu, '');

  if (digits.length === 10) {
    return `+7${digits}`;
  }

  if (digits.length === 11 && (digits.startsWith('7') || digits.startsWith('8'))) {
    return `+7${digits.slice(1)}`;
  }

  return null;
}

/** First field with an error, in form order, for moving focus on submit. */
export function findFirstInvalidField(
  errors: Readonly<Partial<Record<CheckoutField, string>>>,
): CheckoutField | null {
  return CHECKOUT_FIELD_ORDER.find((field) => errors[field] !== undefined) ?? null;
}

/** Applies every checkout rule to the current form values. */
export function validateCheckout(input: {
  readonly values: CheckoutFormValues;
  readonly rules: CheckoutRules;
}): CheckoutValidationResult {
  const { values, rules } = input;
  const errors: Partial<Record<CheckoutField, string>> = {};

  const name = values.name.trim();
  if (name.length < 2) {
    errors.name = CHECKOUT_ERROR_MESSAGES.name;
  }

  const phone = normalizeRussianPhone(values.phone);
  if (phone === null) {
    errors.phone = CHECKOUT_ERROR_MESSAGES.phone;
  }

  const delivery = values.fulfillment === 'delivery';
  const zoneRequired = delivery && rules.zonesEnabled;
  if (zoneRequired && !rules.zoneIds.includes(values.zoneId)) {
    errors.zone = CHECKOUT_ERROR_MESSAGES.zone;
  }

  const address = delivery ? values.address.trim() : null;
  if (address !== null && address.length < 5) {
    errors.address = CHECKOUT_ERROR_MESSAGES.address;
  }

  if (!values.consent) {
    errors.consent = CHECKOUT_ERROR_MESSAGES.consent;
  }

  const zoneId = zoneRequired && errors.zone === undefined ? values.zoneId : null;

  return {
    valid: Object.keys(errors).length === 0,
    errors,
    firstInvalidField: findFirstInvalidField(errors),
    values: {
      name,
      phone: phone ?? '',
      fulfillment: values.fulfillment,
      zoneId,
      address,
      comment: values.comment.trim(),
      paymentMethod: rules.onlinePaymentEnabled ? values.paymentMethod : 'cash',
    },
  };
}
