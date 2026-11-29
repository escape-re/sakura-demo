import type { MenuItem } from '../../menu';
import { formatItemMeta, formatRubles, itemMetaParts } from '../../lib/format';
import { MenuItemVisual } from './MenuItemVisual';

interface MenuCardProps {
  readonly item: MenuItem;
  readonly onOpen: (item: MenuItem) => void;
  /** Current cart quantity; `0` keeps only the add control on the card. */
  readonly quantity?: number;
  /** Present only in cart mode; phone-only cards keep no add control. */
  readonly onAdd?: (item: MenuItem) => void;
  /** Decrements by one and removes the line when the quantity reaches zero. */
  readonly onRemoveOne?: (item: MenuItem, quantity: number) => void;
}

/**
 * One menu item card. The card itself opens the item dialog; the cart controls
 * are sibling buttons (never nested) so both actions stay valid and
 * keyboard-safe.
 *
 * The controls sit at the bottom-right, next to the price: plus at the bottom
 * edge, minus stacked above it. On a phone the visible circles are 36 px while
 * the buttons keep a 44 px touch area.
 */
export function MenuCard({ item, onOpen, quantity = 0, onAdd, onRemoveOne }: MenuCardProps) {
  const meta = itemMetaParts(item.weight, item.count);
  // Spans are laid out as flex items, so their text runs together in the
  // accessible name. Name the card explicitly instead and keep the thumbnail
  // decorative, so the name is the dish, its weight/count and its price.
  const accessibleName = [item.name, ...meta, formatRubles(item.price)].join(', ');
  const inCart = quantity > 0;

  return (
    <div className="relative h-full min-w-0">
      <button
        type="button"
        aria-haspopup="dialog"
        aria-label={accessibleName}
        onClick={(event) => {
          // Keep the card as the element that had focus, so closing the dialog can return there.
          event.currentTarget.focus();
          onOpen(item);
        }}
        className="group flex h-full w-full min-w-0 flex-col overflow-hidden rounded-2xl border border-ink/10 bg-paper-raised text-left shadow-sm transition-[transform,box-shadow,border-color] hover:-translate-y-0.5 hover:border-vermilion/40 hover:shadow-md"
      >
        <MenuItemVisual item={item} />
        <span className="flex flex-1 flex-col gap-1 p-3">
          <span className="break-words text-sm font-medium leading-snug text-ink">{item.name}</span>
          {meta.length > 0 ? (
            <span className="text-xs leading-snug text-ink/70">{formatItemMeta(item.weight, item.count)}</span>
          ) : null}
          <span className="mt-auto block pr-14 pt-2 text-sm font-semibold text-ink">
            {formatRubles(item.price)}
          </span>
          {inCart ? (
            <span className="whitespace-nowrap pr-14 text-[11px] leading-tight font-medium text-vermilion-ink sm:text-xs">{`В корзине: ${quantity}`}</span>
          ) : null}
        </span>
      </button>

      {onAdd === undefined ? null : (
        <div className="pointer-events-none absolute inset-0">
          {inCart ? (
            <span
              // Remounting on every quantity change replays the scale animation.
              key={quantity}
              data-testid="cart-badge"
              aria-hidden="true"
              className="absolute right-2 top-2 inline-flex h-6 min-w-6 animate-cart-pop items-center justify-center rounded-full bg-vermilion px-1.5 text-xs font-semibold tabular-nums text-on-vermilion shadow-sm motion-reduce:animate-none"
            >
              {quantity}
            </span>
          ) : null}
          <div className="pointer-events-auto absolute bottom-3 right-3 flex flex-col items-center gap-1">
            {inCart ? (
              <CartControl
                label={`Убрать одну «${item.name}» из корзины`}
                variant="remove"
                onClick={() => onRemoveOne?.(item, quantity)}
              />
            ) : null}
            <CartControl
              label={inCart ? `Увеличить количество «${item.name}»` : `Добавить «${item.name}» в корзину`}
              variant="add"
              onClick={() => onAdd(item)}
            />
          </div>
        </div>
      )}
    </div>
  );
}

interface CartControlProps {
  readonly label: string;
  readonly variant: 'add' | 'remove';
  readonly onClick: () => void;
}

function CartControl({ label, variant, onClick }: CartControlProps) {
  const isAdd = variant === 'add';

  return (
    <button
      type="button"
      aria-label={label}
      onClick={onClick}
      className="group inline-flex h-11 w-11 shrink-0 items-center justify-center rounded-full"
    >
      <span
        aria-hidden="true"
        className={`inline-flex h-9 w-9 items-center justify-center rounded-full transition-colors sm:h-11 sm:w-11 ${
          isAdd
            ? 'bg-vermilion text-on-vermilion group-hover:bg-ink'
            : 'border border-ink/20 bg-paper-raised text-ink group-hover:border-ink group-hover:bg-paper'
        }`}
      >
        <svg
          viewBox="0 0 24 24"
          className="h-5 w-5"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          aria-hidden="true"
          focusable="false"
        >
          {isAdd ? <path d="M12 5v14M5 12h14" /> : <path d="M5 12h14" />}
        </svg>
      </span>
    </button>
  );
}
