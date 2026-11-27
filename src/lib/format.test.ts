// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { formatCount, formatPhone, formatPositionCount, formatRubles, formatWeight } from './format';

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


describe('formatPhone', () => {
  it('formats a normalized Russian number for display', () => {
    expect(formatPhone('+79064032868')).toBe('+7 906 403-28-68');
    expect(formatPhone('+79377358585')).toBe('+7 937 735-85-85');
  });

  it('returns unexpected input unchanged instead of inventing digits', () => {
    expect(formatPhone('+1 555 0100')).toBe('+1 555 0100');
  });
});
