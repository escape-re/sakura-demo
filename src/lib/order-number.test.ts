// @vitest-environment node
import { describe, expect, it } from 'vitest';

import {
  INITIAL_ORDER_SEQUENCE,
  formatOrderNumber,
  nextOrderSequence,
  parseOrderSequence,
  resolveLastSequence,
} from './order-number';

describe('demo order numbers', () => {
  it('formats the sequence as a D- number', () => {
    expect(formatOrderNumber(1042)).toBe('D-1042');
    expect(formatOrderNumber(2000)).toBe('D-2000');
  });

  it('parses a D- number back to its sequence', () => {
    expect(parseOrderSequence('D-1042')).toBe(1042);
    expect(parseOrderSequence('D-1043')).toBe(1043);
  });

  it.each(['', 'D-', '1042', 'd-1042', 'D-abc', 'D-1042x', 'D-0', 'D--2'])(
    'rejects %s as an order number',
    (number) => {
      expect(parseOrderSequence(number)).toBeNull();
    },
  );
});

describe('order sequence', () => {
  it('starts at 1041, so the first demo order is D-1042', () => {
    expect(INITIAL_ORDER_SEQUENCE).toBe(1041);
    expect(nextOrderSequence(INITIAL_ORDER_SEQUENCE)).toBe(1042);
    expect(formatOrderNumber(nextOrderSequence(INITIAL_ORDER_SEQUENCE))).toBe('D-1042');
  });

  it('increments by one', () => {
    expect(nextOrderSequence(1042)).toBe(1043);
    expect(nextOrderSequence(1043)).toBe(1044);
  });

  it('initializes from the stored counter or the highest existing order', () => {
    expect(resolveLastSequence(null, [])).toBe(1041);
    expect(resolveLastSequence(1045, [])).toBe(1045);
    expect(resolveLastSequence(null, ['D-1042', 'D-1045'])).toBe(1045);
    expect(resolveLastSequence(100, ['D-1050'])).toBe(1050);
  });

  it('never decreases when orders are deleted', () => {
    expect(resolveLastSequence(1043, ['D-1042'])).toBe(1043);
    expect(resolveLastSequence(1043, [])).toBe(1043);
  });

  it('ignores corrupted stored counters', () => {
    expect(resolveLastSequence(Number.NaN, [])).toBe(1041);
    expect(resolveLastSequence(10.5, [])).toBe(1041);
  });
});
