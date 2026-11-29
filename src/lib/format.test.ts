// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  formatCount,
  formatPhoneForDisplay,
  formatPhoneForInput,
  formatPositionCount,
  formatRubles,
  formatWeight,
} from './format';

describe('formatRubles', () => {
  it('formats integer rubles with grouped digits and the ruble sign', () => {
    expect(formatRubles(250)).toBe('250 ₽');
    expect(formatRubles(1000)).toBe('1 000 ₽');
    expect(formatRubles(1355)).toBe('1 355 ₽');
    expect(formatRubles(2800)).toBe('2 800 ₽');
    expect(formatRubles(6500)).toBe('6 500 ₽');
  });
});

describe('formatWeight and formatCount', () => {
  it('formats grams and pieces in Russian', () => {
    expect(formatWeight(170)).toBe('170 г');
    expect(formatWeight(1355)).toBe('1 355 г');
    expect(formatCount(18)).toBe('18 шт.');
    expect(formatCount(6)).toBe('6 шт.');
  });
});

describe('formatPositionCount', () => {
  it.each([
    [1, '1 позиция'],
    [2, '2 позиции'],
    [4, '4 позиции'],
    [7, '7 позиций'],
    [11, '11 позиций'],
    [12, '12 позиций'],
    [14, '14 позиций'],
    [21, '21 позиция'],
    [22, '22 позиции'],
    [39, '39 позиций'],
    [97, '97 позиций'],
    [111, '111 позиций'],
    [143, '143 позиции'],
  ])('pluralizes %i as %s', (count, expected) => {
    expect(formatPositionCount(count)).toBe(expected);
  });
});


describe('formatPhoneForDisplay', () => {
  it('formats a normalized Russian number for display', () => {
    expect(formatPhoneForDisplay('+79064032868')).toBe('+7 906 403-28-68');
    expect(formatPhoneForDisplay('+79377358585')).toBe('+7 937 735-85-85');
  });

  it('returns unexpected input unchanged instead of inventing digits', () => {
    expect(formatPhoneForDisplay('+1 555 0100')).toBe('+1 555 0100');
  });
});

describe('formatPhoneForInput', () => {
  it.each([
    ['', ''],
    ['8', '+7'],
    ['9', '+7 (9'],
    ['906', '+7 (906'],
    ['9064', '+7 (906) 4'],
    ['906403', '+7 (906) 403'],
    ['9064032', '+7 (906) 403-2'],
    ['90640328', '+7 (906) 403-28'],
    ['906403286', '+7 (906) 403-28-6'],
    ['9064032868', '+7 (906) 403-28-68'],
  ])('masks the partial input %j as %j', (input, expected) => {
    expect(formatPhoneForInput(input)).toBe(expected);
  });

  it.each([
    ['a pasted eleven-digit number with a leading eight', '8 (906) 403-28-68'],
    ['a pasted number with a leading seven', '+7 (906) 403-28-68'],
    ['a number without the country code', '9064032868'],
    ['a number with spaces and dashes', '8-906-403-28-68'],
    ['a number with surrounding spaces', '  +7 906 403 28 68  '],
  ])('normalizes %s to the mask', (_label, input) => {
    expect(formatPhoneForInput(input)).toBe('+7 (906) 403-28-68');
  });

  it('drops letters and other non-digits instead of storing them', () => {
    expect(formatPhoneForInput('позвоните мне')).toBe('');
    expect(formatPhoneForInput('8 (906) 403-28-68 доб. 12')).toBe('+7 (906) 403-28-68');
  });

  it('keeps at most eleven digits so the mask never grows', () => {
    expect(formatPhoneForInput('+7 906 403-28-68 99')).toBe('+7 (906) 403-28-68');
  });
});
