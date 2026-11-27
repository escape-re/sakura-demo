/**
 * Demo order numbering.
 *
 * Numbers are `D-1042`, `D-1043`, ... The stored counter is the last issued
 * sequence; it starts at 1041 so the first order is D-1042, and it never goes
 * back when orders are deleted. When the counter is missing or corrupted it is
 * rebuilt from the highest known order number.
 */

/** Last sequence before the first demo order in a fresh browser. */
export const INITIAL_ORDER_SEQUENCE = 1041;

const ORDER_NUMBER_PATTERN = /^D-(\d+)$/u;

export function formatOrderNumber(sequence: number): string {
  return `D-${sequence}`;
}

/** `D-1042` → `1042`; anything that is not a demo order number → `null`. */
export function parseOrderSequence(number: string): number | null {
  const match = ORDER_NUMBER_PATTERN.exec(number);

  if (match === null) {
    return null;
  }

  const sequence = Number(match[1]);

  return Number.isSafeInteger(sequence) && sequence > 0 ? sequence : null;
}

/** Sequence for the next demo order. */
export function nextOrderSequence(lastSequence: number): number {
  return lastSequence + 1;
}

/**
 * Last issued sequence resolved from the stored counter and existing orders.
 * The result is never below {@link INITIAL_ORDER_SEQUENCE} or the highest
 * existing number, so deleting an order cannot make numbers repeat.
 */
export function resolveLastSequence(
  storedLastSequence: number | null,
  orderNumbers: readonly string[],
): number {
  let last = INITIAL_ORDER_SEQUENCE;

  if (
    storedLastSequence !== null &&
    Number.isInteger(storedLastSequence) &&
    storedLastSequence >= INITIAL_ORDER_SEQUENCE
  ) {
    last = storedLastSequence;
  }

  for (const number of orderNumbers) {
    const sequence = parseOrderSequence(number);

    if (sequence !== null && sequence > last) {
      last = sequence;
    }
  }

  return last;
}
