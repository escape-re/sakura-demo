import type { MenuCategoryId, MenuItem } from '../../menu';
import { PhotoImage } from '../PhotoImage';

interface MenuItemVisualProps {
  readonly item: MenuItem;
  readonly variant?: 'card' | 'dialog';
}

const CARD_SIZES = '(min-width: 1024px) 25vw, (min-width: 640px) 33vw, 50vw';
const DIALOG_SIZES = '(min-width: 512px) 480px, 100vw';

/**
 * Menu item visual with a branded placeholder fallback.
 *
 * Since the menu moved to the home page no dish photo is attached to an item,
 * so every card renders the category silhouette and the «Здесь ваше фото»
 * caption (13 px on phones, 14 px from the `sm` breakpoint). The photo branch
 * stays for a caller that passes `photo`, and renders lazily at a fixed 4:3
 * ratio; a missing photo never turns into an empty grey box.
 */
export function MenuItemVisual({ item, variant = 'card' }: MenuItemVisualProps) {
  const frame = variant === 'card' ? 'aspect-[4/3] w-full' : 'aspect-[4/3] w-full rounded-xl';
  const isCard = variant === 'card';

  if (item.photo !== null) {
    return (
      // A card already carries the dish name, weight and price in text, so the
      // thumbnail is decorative and must not repeat the photo alt in the
      // card's accessible name. The dialog keeps the descriptive alt.
      <div
        className={`${frame} overflow-hidden bg-paper`}
        aria-hidden={isCard ? true : undefined}
      >
        <PhotoImage
          photo={item.photo}
          sizes={isCard ? CARD_SIZES : DIALOG_SIZES}
          alt={isCard ? '' : item.photo.alt}
          loading="lazy"
          className="h-full w-full object-cover"
        />
      </div>
    );
  }

  const captionTone = item.category === 'sets' ? 'text-paper/70' : 'text-ink/70';

  return (
    <div
      className={`item-visual item-visual--${item.category} ${frame} flex-col gap-1`}
      aria-hidden="true"
    >
      <Silhouette category={item.category} />
      <span className={`pb-2 text-[13px] leading-none sm:text-sm ${captionTone}`}>
        Здесь ваше фото
      </span>
    </div>
  );
}

function Silhouette({ category }: { readonly category: MenuCategoryId }) {
  const tone = category === 'sets' ? 'text-paper' : 'text-vermilion';
  const className = `${tone} min-h-0 w-full flex-1 p-6`;

  if (category === 'sushi') {
    return (
      <svg viewBox="0 0 120 90" className={className} aria-hidden="true" focusable="false">
        <path
          d="M32 61c0-8 12-13 28-13s28 5 28 13-12 12-28 12-28-4-28-12Z"
          fill="currentColor"
          opacity="0.2"
        />
        <path
          d="M34 53c4-13 48-13 52 0-6 6-46 6-52 0Z"
          fill="currentColor"
          opacity="0.62"
        />
        <rect x="55" y="43" width="10" height="25" rx="2" fill="currentColor" opacity="0.85" />
        <path
          d="M44 51c8-3 24-3 32 0"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          opacity="0.5"
        />
      </svg>
    );
  }

  if (category === 'rolls') {
    return (
      <svg viewBox="0 0 120 90" className={className} aria-hidden="true" focusable="false">
        <circle cx="60" cy="45" r="27" fill="none" stroke="currentColor" strokeWidth="3" opacity="0.85" />
        <circle cx="60" cy="45" r="21" fill="currentColor" opacity="0.14" />
        <circle cx="60" cy="45" r="9" fill="currentColor" opacity="0.72" />
        <circle cx="44" cy="37" r="4" fill="currentColor" opacity="0.45" />
        <circle cx="76" cy="53" r="4" fill="currentColor" opacity="0.45" />
        <path
          d="M60 24a21 21 0 0 1 20 17"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          opacity="0.5"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 120 90" className={className} aria-hidden="true" focusable="false">
      <rect x="22" y="58" width="76" height="9" rx="4.5" fill="currentColor" opacity="0.35" />
      <circle cx="40" cy="46" r="12" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.9" />
      <circle cx="40" cy="46" r="6" fill="currentColor" opacity="0.55" />
      <circle cx="62" cy="39" r="14" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.9" />
      <circle cx="62" cy="39" r="7" fill="currentColor" opacity="0.55" />
      <circle cx="83" cy="46" r="12" fill="none" stroke="currentColor" strokeWidth="2.5" opacity="0.9" />
      <circle cx="83" cy="46" r="6" fill="currentColor" opacity="0.55" />
      <path
        d="M28 22l18 8M34 17l18 8"
        fill="none"
        stroke="currentColor"
        strokeWidth="2.5"
        strokeLinecap="round"
        opacity="0.7"
      />
    </svg>
  );
}
