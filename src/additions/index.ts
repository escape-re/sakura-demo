/**
 * Order additions (sauces, ginger, wasabi, chopsticks).
 *
 * Additions are not menu items: they have their own ids and are only added from
 * the cart page. Prices are integer rubles from the brief.
 */

export interface OrderAddition {
  readonly id: string;
  readonly name: string;
  readonly price: number;
}

export const ORDER_ADDITIONS: readonly OrderAddition[] = [
  { id: 'sauce-cheese', name: 'Соус сырный', price: 50 },
  { id: 'sauce-spicy', name: 'Соус спайси', price: 50 },
  { id: 'sauce-teriyaki', name: 'Соус терияки', price: 50 },
  { id: 'ginger', name: 'Имбирь', price: 30 },
  { id: 'wasabi', name: 'Васаби', price: 20 },
  { id: 'chopsticks', name: 'Палочки', price: 10 },
];

/** Resolves an addition by id, or `null` for an unknown id. */
export function findOrderAddition(id: string): OrderAddition | null {
  return ORDER_ADDITIONS.find((addition) => addition.id === id) ?? null;
}
