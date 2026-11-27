import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from 'react';

import type { OrderStatus } from '../lib/order-status';
import { appendDemoOrder, changeOrderStatus } from './order';
import { readOrders, resolveOrdersStorage, writeOrders } from './storage';
import type { DemoOrder, NewOrderInput, OrdersState } from './types';

export interface OrdersContextValue {
  readonly orders: readonly DemoOrder[];
  /** Numbers and persists the next demo order, returning it for navigation. */
  readonly createOrder: (input: NewOrderInput) => DemoOrder;
  /** Applies an allowed lifecycle transition and persists it immediately. */
  readonly changeStatus: (number: string, status: OrderStatus) => void;
}

const OrdersContext = createContext<OrdersContextValue | null>(null);

interface OrdersProviderProps {
  readonly children: ReactNode;
}

/**
 * Demo orders for the whole visit, restored from the versioned `localStorage`
 * entry once on mount and written back after every change. With unavailable
 * storage orders still live in memory until the page is reloaded.
 */
export function OrdersProvider({ children }: OrdersProviderProps) {
  const [state, setState] = useState<OrdersState>(() => readOrders(resolveOrdersStorage()));

  useEffect(() => {
    writeOrders(resolveOrdersStorage(), state);
  }, [state]);

  const createOrder = useCallback(
    (input: NewOrderInput): DemoOrder => {
      const next = appendDemoOrder(state, input);
      setState(next.state);

      return next.order;
    },
    [state],
  );

  const changeStatus = useCallback((number: string, status: OrderStatus): void => {
    setState((current) => changeOrderStatus(current, number, status, new Date()) ?? current);
  }, []);

  const value = useMemo<OrdersContextValue>(
    () => ({ orders: state.orders, createOrder, changeStatus }),
    [state.orders, createOrder, changeStatus],
  );

  return <OrdersContext.Provider value={value}>{children}</OrdersContext.Provider>;
}

/** Demo orders and creation; must be used inside {@link OrdersProvider}. */
export function useOrders(): OrdersContextValue {
  const value = useContext(OrdersContext);

  if (value === null) {
    throw new Error('useOrders must be used within OrdersProvider.');
  }

  return value;
}
