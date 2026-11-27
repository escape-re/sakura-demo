import type { MenuItem } from '../../menu';
import { formatCount, formatRubles, formatWeight } from '../../lib/format';
import { MenuItemVisual } from './MenuItemVisual';

interface MenuCardProps {
  readonly item: MenuItem;
  readonly onOpen: (item: MenuItem) => void;
}

/** One menu item card. The whole card is a button that opens the item dialog. */
export function MenuCard({ item, onOpen }: MenuCardProps) {
  const meta = [
    item.weight === null ? null : formatWeight(item.weight),
    item.count === null ? null : formatCount(item.count),
  ].filter((part): part is string => part !== null);

  return (
    <button
      type="button"
      aria-haspopup="dialog"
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
        <span className="mt-auto pt-2 text-sm font-semibold text-ink">{formatRubles(item.price)}</span>
      </span>
    </button>
  );
}
