import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import { ORDER_ADDITIONS } from '../additions';
import { trackEvent } from '../analytics';
import type { SiteConfig } from '../config/site';
import { calculateCartTotals, type CartTotals, type MoneyLine } from '../lib/money';
import { menuItems } from '../menu';
import {
  EMPTY_CART,
  MAX_LINE_QUANTITY,
  addAdditionLine,
  addMenuLine,
  countMenuItems,
  removeAdditionLine,
  removeMenuLine,
  setAdditionLineQuantity,
  setMenuLineQuantity,
} from './cart';
import {
  readCart,
  resolveCartStorage,
  writeCart,
  type CartCatalog,
} from './storage';
import type { CartLine, CartState } from './types';

const MENU_PRICES: ReadonlyMap<string, number> = new Map(
  menuItems.map((item) => [item.id, item.price]),
);
const ADDITION_PRICES: ReadonlyMap<string, number> = new Map(
  ORDER_ADDITIONS.map((addition) => [addition.id, addition.price]),
);

const CART_CATALOG: CartCatalog = {
  menuItemIds: new Set(MENU_PRICES.keys()),
  additionIds: new Set(ADDITION_PRICES.keys()),
};

function toMoneyLines(
  lines: readonly CartLine[],
  prices: ReadonlyMap<string, number>,
): MoneyLine[] {
  return lines.flatMap((line) => {
    const price = prices.get(line.id);

    return price === undefined ? [] : [{ price, quantity: line.quantity }];
  });
}

/** Mirrors the clamp in `cart.ts` so analytics reports what the cart accepts. */
function clampQuantity(quantity: number): number {
  if (!Number.isFinite(quantity)) {
    return 0;
  }

  return Math.min(MAX_LINE_QUANTITY, Math.max(0, Math.trunc(quantity)));
}

function trackAdd(itemId: string, quantity: number): void {
  if (quantity > 0) {
    trackEvent('add_to_cart', { itemId, quantity });
  }
}

function trackRemove(itemId: string, quantity: number): void {
  if (quantity > 0) {
    trackEvent('remove_from_cart', { itemId, quantity });
  }
}

export interface CartContextValue {
  readonly cart: CartState;
  readonly totals: CartTotals;
  /** Header counter: menu-item quantities only, additions excluded. */
  readonly menuItemCount: number;
  readonly addMenuItem: (menuItemId: string, quantity?: number) => void;
  readonly setMenuQuantity: (menuItemId: string, quantity: number) => void;
  readonly removeMenuItem: (menuItemId: string) => void;
  readonly addAddition: (additionId: string, quantity?: number) => void;
  readonly setAdditionQuantity: (additionId: string, quantity: number) => void;
  readonly removeAddition: (additionId: string) => void;
  /** Empties the cart after a successful demo order. */
  readonly clearCart: () => void;
}

const CartContext = createContext<CartContextValue | null>(null);

interface CartProviderProps {
  readonly config: SiteConfig;
  readonly children: ReactNode;
}

/**
 * Cart state for the whole visit.
 *
 * The cart is restored from the versioned `localStorage` entry once on mount and
 * written back after every change. With unusable storage it simply lives in
 * memory: reading and writing never throw and never show a user-facing error.
 * Money totals come from the pure `lib/money` module and receive the config's
 * money rules, so ticket #5 can extend them with delivery cost in one place.
 */
export function CartProvider({ config, children }: CartProviderProps) {
  const [cart, setCart] = useState<CartState>(() =>
    readCart(resolveCartStorage(), CART_CATALOG),
  );

  useEffect(() => {
    writeCart(resolveCartStorage(), cart);
  }, [cart]);

  const addMenuItem = useCallback((menuItemId: string, quantity = 1) => {
    const added = clampQuantity(quantity);
    setCart((current) => addMenuLine(current, menuItemId, added));
    trackAdd(menuItemId, added);
  }, []);
  const setMenuQuantity = useCallback(
    (menuItemId: string, quantity: number) => {
      const next = clampQuantity(quantity);
      const previous =
        cart.menuLines.find((line) => line.id === menuItemId)?.quantity ?? 0;
      setCart((current) => setMenuLineQuantity(current, menuItemId, next));

      if (next > previous) {
        trackAdd(menuItemId, next - previous);
      } else if (next < previous) {
        trackRemove(menuItemId, previous - next);
      }
    },
    [cart.menuLines],
  );
  const removeMenuItem = useCallback(
    (menuItemId: string) => {
      const previous =
        cart.menuLines.find((line) => line.id === menuItemId)?.quantity ?? 0;
      setCart((current) => removeMenuLine(current, menuItemId));
      trackRemove(menuItemId, previous);
    },
    [cart.menuLines],
  );
  const addAddition = useCallback((additionId: string, quantity = 1) => {
    const added = clampQuantity(quantity);
    setCart((current) => addAdditionLine(current, additionId, added));
    trackAdd(additionId, added);
  }, []);
  const setAdditionQuantity = useCallback(
    (additionId: string, quantity: number) => {
      const next = clampQuantity(quantity);
      const previous =
        cart.additionLines.find((line) => line.id === additionId)?.quantity ?? 0;
      setCart((current) => setAdditionLineQuantity(current, additionId, next));

      if (next > previous) {
        trackAdd(additionId, next - previous);
      } else if (next < previous) {
        trackRemove(additionId, previous - next);
      }
    },
    [cart.additionLines],
  );
  const removeAddition = useCallback(
    (additionId: string) => {
      const previous =
        cart.additionLines.find((line) => line.id === additionId)?.quantity ?? 0;
      setCart((current) => removeAdditionLine(current, additionId));
      trackRemove(additionId, previous);
    },
    [cart.additionLines],
  );
  const clearCart = useCallback(() => {
    setCart(EMPTY_CART);
  }, []);

  const { minimumOrder, freeDeliveryThreshold } = config.money;
  const totals = useMemo(
    () =>
      calculateCartTotals({
        menuLines: toMoneyLines(cart.menuLines, MENU_PRICES),
        additionLines: toMoneyLines(cart.additionLines, ADDITION_PRICES),
        minimumOrder,
        freeDeliveryThreshold,
      }),
    [cart, minimumOrder, freeDeliveryThreshold],
  );

  const menuItemCount = useMemo(() => countMenuItems(cart), [cart]);

  const value = useMemo<CartContextValue>(
    () => ({
      cart,
      totals,
      menuItemCount,
      addMenuItem,
      setMenuQuantity,
      removeMenuItem,
      addAddition,
      setAdditionQuantity,
      removeAddition,
      clearCart,
    }),
    [
      cart,
      totals,
      menuItemCount,
      addMenuItem,
      setMenuQuantity,
      removeMenuItem,
      addAddition,
      setAdditionQuantity,
      removeAddition,
      clearCart,
    ],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

/** Cart state and actions; must be used inside {@link CartProvider}. */
export function useCart(): CartContextValue {
  const value = useContext(CartContext);

  if (value === null) {
    throw new Error('useCart must be used within CartProvider.');
  }

  return value;
}
