import { describe, expect, it } from 'vitest';

import { formatDateTime } from './datetime';

describe('formatDateTime', () => {
  it('shows a timestamp in Europe/Volgograd time', () => {
    expect(formatDateTime('2026-11-27T19:11:00.000Z')).toBe('27.11.2026, 22:11');
  });

  it('keeps the Volgograd offset in summer time', () => {
    expect(formatDateTime('2026-07-01T10:00:00.000Z')).toBe('01.07.2026, 13:00');
  });

  it('pads single-digit days, months, hours and minutes', () => {
    expect(formatDateTime('2026-01-05T05:07:00.000Z')).toBe('05.01.2026, 08:07');
  });
});
