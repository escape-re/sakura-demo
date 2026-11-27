import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';

import { ORDER_ADDITIONS } from '../additions';
import { isCartEmpty } from '../cart/cart';
import { useCart } from '../cart/CartProvider';
import type { SiteConfig } from '../config/site';
import { Page } from '../components/Page';
import { QuantityControl } from '../components/cart/QuantityControl';
import { ThresholdProgress } from '../components/cart/ThresholdProgress';
import { formatRubles } from '../lib/money';
import { menuItems } from '../menu';

const MENU_BY_ID = new Map(menuItems.map((item) => [item.id, item]));

interface CartPageProps {
  readonly config: SiteConfig;
}

/**
 * Cart page: menu lines with quantities, the six order additions, subtotal and
 * progress toward the minimum order and free delivery.
 *
 * The summary receives the money rules from the config; the exact delivery
 * cost appears at checkout once fulfillment and the zone are known, so the
 * progress texts keep the «для доставки» qualifier.
 */
export function CartPage({ config }: CartPageProps) {
  const {
    cart,
    totals,
    setMenuQuantity,
    removeMenuItem,
    setAdditionQuantity,
  } = useCart();
  const linesHeadingRef = useRef<HTMLHeadingElement>(null);
  const [restoreFocus, setRestoreFocus] = useState(false);

  // Removing a line unmounts the pressed button. Without this the focus falls
  // to <body>; instead it moves to the cart list heading, or to the page
  // heading when the cart just became empty.
  useEffect(() => {
    if (!restoreFocus) {
      return;
    }

    setRestoreFocus(false);
    const target = linesHeadingRef.current ?? document.querySelector<HTMLElement>('main h1');
    target?.focus();
  }, [restoreFocus, cart]);

  if (isCartEmpty(cart)) {
    return (
      <Page config={config} title="Корзина">
        <CartEmptyState />
      </Page>
    );
  }

  const menuLines = cart.menuLines.flatMap((line) => {
    const item = MENU_BY_ID.get(line.id);

    return item === undefined ? [] : [{ item, quantity: line.quantity }];
  });
  const additionQuantities = new Map(
    cart.additionLines.map((line) => [line.id, line.quantity] as const),
  );

  return (
    <Page config={config} title="Корзина">
      <div className="grid gap-8 lg:grid-cols-[minmax(0,1fr)_20rem]">
        <div className="min-w-0 space-y-8">
          <section aria-labelledby="cart-lines-heading">
            <h2
              ref={linesHeadingRef}
              id="cart-lines-heading"
              tabIndex={-1}
              className="font-display text-xl font-semibold text-ink"
            >
              Позиции в корзине
            </h2>
            <ul aria-label="Позиции в корзине" className="mt-3 border-t border-ink/10">
              {menuLines.map(({ item, quantity }) => (
                <li
                  key={item.id}
                  className="flex flex-col gap-3 border-b border-ink/10 py-4 sm:flex-row sm:items-center sm:gap-4"
                >
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-medium text-ink">{item.name}</p>
                    <p className="mt-0.5 text-sm text-ink/70">{`${formatRubles(item.price)} за штуку`}</p>
                  </div>
                  <div className="flex flex-wrap items-center gap-3">
                    <QuantityControl
                      quantity={quantity}
                      label={`«${item.name}»`}
                      onChange={(nextQuantity) => setMenuQuantity(item.id, nextQuantity)}
                    />
                    <p className="min-w-20 text-right font-semibold text-ink">
                      {formatRubles(item.price * quantity)}
                    </p>
                    <button
                      type="button"
                      aria-label={`Удалить «${item.name}»`}
                      onClick={() => {
                        setRestoreFocus(true);
                        removeMenuItem(item.id);
                      }}
                      className="inline-flex min-h-11 items-center text-sm text-ink/70 underline decoration-ink/30 underline-offset-4 transition-colors hover:text-vermilion-ink"
                    >
                      Удалить
                    </button>
                  </div>
                </li>
              ))}
            </ul>
          </section>

          <section
            aria-label="Дополнения к заказу"
            className="rounded-2xl border border-ink/10 bg-paper-raised p-4"
          >
            <h2 className="font-display text-xl font-semibold text-ink">Дополнения к заказу</h2>
            <p className="mt-1 text-sm text-ink/70">
              Соусы, имбирь, васаби и палочки — можно добавить к любому заказу.
            </p>
            <ul className="mt-3 border-t border-ink/10">
              {ORDER_ADDITIONS.map((addition) => {
                const quantity = additionQuantities.get(addition.id) ?? 0;

                return (
                  <li
                    key={addition.id}
                    className="flex flex-wrap items-center gap-3 border-b border-ink/10 py-3"
                  >
                    <div className="min-w-0 flex-1">
                      <p className="text-sm font-medium text-ink">{addition.name}</p>
                      <p className="mt-0.5 text-sm text-ink/70">{formatRubles(addition.price)}</p>
                    </div>
                    {quantity === 0 ? (
                      <button
                        type="button"
                        aria-label={`Добавить «${addition.name}»`}
                        onClick={() => setAdditionQuantity(addition.id, 1)}
                        className="inline-flex min-h-11 items-center rounded-full border border-ink/20 bg-paper px-4 text-sm font-medium text-ink transition-colors hover:border-ink"
                      >
                        Добавить
                      </button>
                    ) : (
                      <>
                        <p className="text-sm font-semibold text-ink">
                          {formatRubles(addition.price * quantity)}
                        </p>
                        <QuantityControl
                          quantity={quantity}
                          min={0}
                          label={`«${addition.name}»`}
                          onChange={(nextQuantity) => {
                            if (nextQuantity === 0) {
                              setRestoreFocus(true);
                            }
                            setAdditionQuantity(addition.id, nextQuantity);
                          }}
                        />
                      </>
                    )}
                  </li>
                );
              })}
            </ul>
          </section>
        </div>

        <section
          aria-label="Итог корзины"
          className="h-fit rounded-2xl border border-ink/10 bg-paper-raised p-4 lg:sticky lg:top-4"
        >
          <dl>
            <div className="flex items-baseline justify-between gap-3">
              <dt className="text-sm text-ink/70">Подытог</dt>
              <dd className="text-lg font-semibold text-ink">{formatRubles(totals.subtotal)}</dd>
            </div>
          </dl>
          <div className="mt-5 space-y-5 border-t border-ink/10 pt-4">
            <ThresholdProgress
              title="Минимальный заказ"
              progress={totals.minimumOrder}
              reachedText="Минимальный заказ для доставки набран."
              remainingText={(remaining) =>
                `Для доставки не хватает ${remaining} до минимального заказа.`
              }
            />
            {config.features.deliveryZones ? (
              <ThresholdProgress
                title="Бесплатная доставка"
                progress={totals.freeDelivery}
                reachedText="Для доставки бесплатно."
                remainingText={(remaining) =>
                  `Для доставки не хватает ${remaining} до бесплатной доставки.`
                }
              />
            ) : (
              <p className="text-sm text-ink/70">Доставка бесплатно.</p>
            )}
          </div>
          <Link
            to="/checkout"
            className="mt-5 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
          >
            Перейти к оформлению
          </Link>
        </section>
      </div>
    </Page>
  );
}

function CartEmptyState() {
  return (
    <div className="rounded-2xl border border-dashed border-ink/20 bg-paper-raised p-6 text-center">
      <p className="font-display text-xl font-semibold text-ink">В корзине пока пусто.</p>
      <p className="mt-2 text-sm leading-relaxed text-ink/70">
        Выберите блюда в меню — они появятся здесь.
      </p>
      <Link
        to="/menu"
        className="mt-4 inline-flex min-h-11 items-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
      >
        Перейти в меню
      </Link>
    </div>
  );
}
