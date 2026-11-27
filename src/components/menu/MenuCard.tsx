import type { MenuItem } from '../../menu';
import { formatCount, formatRubles, formatWeight } from '../../lib/format';
import { MenuItemVisual } from './MenuItemVisual';

interface MenuCardProps {
  readonly item: MenuItem;
  readonly onOpen: (item: MenuItem) => void;
  /** Present only in cart mode; phone-only cards keep no add control. */
  readonly onAdd?: (item: MenuItem) => void;
}

/**
 * One menu item card. The card itself opens the item dialog; the add control is
 * a sibling button (never nested) so both actions stay valid and keyboard-safe.
 */
export function MenuCard({ item, onOpen, onAdd }: MenuCardProps) {
  const meta = [
    item.weight === null ? null : formatWeight(item.weight),
    item.count === null ? null : formatCount(item.count),
  ].filter((part): part is string => part !== null);
  // Spans are laid out as flex items, so their text runs together in the
  // accessible name. Name the card explicitly instead and keep the thumbnail
  // decorative, so the name is the dish, its weight/count and its price.
  const accessibleName = [item.name, ...meta, formatRubles(item.price)].join(', ');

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
            <span className="text-xs leading-snug text-ink/70">{meta.join(' · ')}</span>
          ) : null}
          <span className="mt-auto pr-11 pt-2 text-sm font-semibold text-ink">
            {formatRubles(item.price)}
          </span>
        </span>
      </button>

      {onAdd === undefined ? null : (
        <button
          type="button"
          aria-label={`Добавить «${item.name}» в корзину`}
          onClick={() => onAdd(item)}
          className="absolute bottom-2 right-2 z-10 inline-flex min-h-11 min-w-11 items-center justify-center rounded-full bg-vermilion text-on-vermilion shadow-sm transition-colors hover:bg-ink"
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
            <path d="M12 5v14M5 12h14" />
          </svg>
        </button>
      )}
    </div>
  );
}
