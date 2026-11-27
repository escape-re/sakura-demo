// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  EMPTY_CHECKOUT_FORM,
  type CheckoutFormValues,
  type CheckoutRules,
  validateCheckout,
  normalizeRussianPhone,
} from './checkout';

const fullRules: CheckoutRules = {
  zonesEnabled: true,
  zoneIds: ['mkr5', 'center', 'remote'],
  onlinePaymentEnabled: true,
};

function values(patch: Partial<CheckoutFormValues> = {}): CheckoutFormValues {
  return {
    ...EMPTY_CHECKOUT_FORM,
    name: 'Анна',
    phone: '+7 906 403-28-68',
    fulfillment: 'delivery',
    zoneId: 'center',
    address: 'ул. Ленина, 1',
    consent: true,
    ...patch,
  };
}

describe('normalizeRussianPhone', () => {
  it.each([
    ['+7 906 403-28-68', '+79064032868'],
    ['8 (906) 403-28-68', '+79064032868'],
    ['9064032868', '+79064032868'],
    ['89064032868', '+79064032868'],
    ['7-937-735-85-85', '+79377358585'],
    ['  +7 (937) 735 85 85  ', '+79377358585'],
  ])('normalizes %s to %s', (input, expected) => {
    expect(normalizeRussianPhone(input)).toBe(expected);
  });

  it.each([
    ['an empty string', ''],
    ['spaces only', '   '],
    ['too few digits', '906403286'],
    ['too many digits', '+7 906 403-28-681'],
    ['a non-Russian eleven-digit number', '99064032868'],
    ['letters instead of digits', 'позвоните мне'],
  ])('rejects %s', (_label, input) => {
    expect(normalizeRussianPhone(input)).toBeNull();
  });
});

describe('validateCheckout with delivery', () => {
  it('accepts a filled delivery form and returns normalized values', () => {
    const result = validateCheckout({
      values: values({ name: '  Анна ', address: '  ул. Ленина, 1  ', comment: '  без лука ' }),
      rules: fullRules,
    });

    expect(result.valid).toBe(true);
    expect(result.firstInvalidField).toBeNull();
    expect(result.errors).toEqual({});
    expect(result.values.name).toBe('Анна');
    expect(result.values.phone).toBe('+79064032868');
    expect(result.values.address).toBe('ул. Ленина, 1');
    expect(result.values.comment).toBe('без лука');
    expect(result.values.zoneId).toBe('center');
    expect(result.values.paymentMethod).toBe('cash');
  });

  it('requires a name of at least two characters', () => {
    expect(validateCheckout({ values: values({ name: 'Я' }), rules: fullRules }).errors.name).toMatch(
      /имя/i,
    );
    expect(validateCheckout({ values: values({ name: 'Ян' }), rules: fullRules }).errors.name).toBeUndefined();
    expect(validateCheckout({ values: values({ name: '   ' }), rules: fullRules }).errors.name).toMatch(
      /имя/i,
    );
  });

  it('requires a valid Russian phone and reports it with the field', () => {
    const result = validateCheckout({ values: values({ phone: '12345' }), rules: fullRules });

    expect(result.valid).toBe(false);
    expect(result.errors.phone).toMatch(/телефон/i);
    expect(result.firstInvalidField).toBe('phone');
  });

  it('requires a zone for delivery while the zones flag is on', () => {
    const result = validateCheckout({ values: values({ zoneId: '' }), rules: fullRules });

    expect(result.valid).toBe(false);
    expect(result.errors.zone).toMatch(/зону доставки/i);
  });

  it('rejects a zone that is not in the config', () => {
    const result = validateCheckout({ values: values({ zoneId: 'atlantis' }), rules: fullRules });

    expect(result.errors.zone).toMatch(/зону доставки/i);
  });

  it('requires an address of at least five characters', () => {
    expect(
      validateCheckout({ values: values({ address: 'дом1' }), rules: fullRules }).errors.address,
    ).toMatch(/адрес/i);
    expect(
      validateCheckout({ values: values({ address: 'дом12' }), rules: fullRules }).errors.address,
    ).toBeUndefined();
  });

  it('does not ask for a zone when the zones flag is off', () => {
    const result = validateCheckout({
      values: values({ zoneId: '' }),
      rules: { ...fullRules, zonesEnabled: false },
    });

    expect(result.valid).toBe(true);
    expect(result.errors.zone).toBeUndefined();
    expect(result.values.zoneId).toBeNull();
  });

  it('requires privacy consent', () => {
    const result = validateCheckout({ values: values({ consent: false }), rules: fullRules });

    expect(result.valid).toBe(false);
    expect(result.errors.consent).toMatch(/политик/i);
  });

  it('returns the first invalid field in form order', () => {
    const result = validateCheckout({
      values: values({ name: '', phone: 'x', zoneId: '', address: '', consent: false }),
      rules: fullRules,
    });

    expect(result.firstInvalidField).toBe('name');
    expect(Object.keys(result.errors).sort()).toEqual(['address', 'consent', 'name', 'phone', 'zone']);
  });

  it('keeps the chosen online payment method only when it is enabled', () => {
    const enabled = validateCheckout({
      values: values({ paymentMethod: 'online' }),
      rules: fullRules,
    });
    const disabled = validateCheckout({
      values: values({ paymentMethod: 'online' }),
      rules: { ...fullRules, onlinePaymentEnabled: false },
    });

    expect(enabled.values.paymentMethod).toBe('online');
    expect(disabled.values.paymentMethod).toBe('cash');
  });
});

describe('validateCheckout with pickup', () => {
  it('ignores zone and address and clears both from the result', () => {
    const result = validateCheckout({
      values: values({ fulfillment: 'pickup', zoneId: '', address: '' }),
      rules: fullRules,
    });

    expect(result.valid).toBe(true);
    expect(result.errors.zone).toBeUndefined();
    expect(result.errors.address).toBeUndefined();
    expect(result.values.fulfillment).toBe('pickup');
    expect(result.values.zoneId).toBeNull();
    expect(result.values.address).toBeNull();
  });

  it('still validates contacts and consent', () => {
    const result = validateCheckout({
      values: values({ fulfillment: 'pickup', phone: '', consent: false }),
      rules: fullRules,
    });

    expect(result.errors.phone).toMatch(/телефон/i);
    expect(result.errors.consent).toMatch(/политик/i);
  });
});
