import { useEffect, useId, useRef, useState } from 'react';

import type { PhoneLink } from '../../config/site';
import type { MenuItem } from '../../menu';
import { formatCount, formatRubles, formatWeight } from '../../lib/format';
import { QuantityControl } from '../cart/QuantityControl';
import { MenuItemVisual } from './MenuItemVisual';

interface MenuItemDialogProps {
  readonly item: MenuItem;
  readonly onClose: () => void;
  /** Present only in cart mode; phone-only keeps the dialog without add actions. */
  readonly onAdd?: (item: MenuItem, quantity: number) => void;
  /** First brand phone, rendered as the call action when the cart is off. */
  readonly callPhone?: PhoneLink;
}

const FOCUSABLE_SELECTOR =
  'button:not([disabled]), [href], input:not([disabled]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])';

/**
 * Item dialog: larger visual, composition, weight/count and price.
 *
 * Closing works with Escape, the backdrop and the close control. Focus moves to
 * the close control on open, stays inside the dialog (Tab wrap plus a focusin
 * guard) and returns to the card because the dialog unmounts and restores the
 * element that was focused when it opened.
 */
export function MenuItemDialog({ item, onClose, onAdd, callPhone }: MenuItemDialogProps) {
  const titleId = useId();
  const panelRef = useRef<HTMLDivElement>(null);
  const closeButtonRef = useRef<HTMLButtonElement>(null);
  const [quantity, setQuantity] = useState(1);

  useEffect(() => {
    const previouslyFocused =
      document.activeElement instanceof HTMLElement ? document.activeElement : null;
    const previousOverflow = document.body.style.overflow;

    document.body.style.overflow = 'hidden';
    closeButtonRef.current?.focus();

    const focusableElements = (): HTMLElement[] => {
      const panel = panelRef.current;
      return panel === null ? [] : Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR));
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        event.preventDefault();
        onClose();
        return;
      }

      if (event.key !== 'Tab') {
        return;
      }

      const focusable = focusableElements();
      const first = focusable[0];
      const last = focusable.at(-1);
      const panel = panelRef.current;
      const active = document.activeElement;

      if (first === undefined || last === undefined || panel === null) {
        event.preventDefault();
        panel?.focus();
        return;
      }

      if (event.shiftKey && (active === first || !panel.contains(active))) {
        event.preventDefault();
        last.focus();
        return;
      }

      if (!event.shiftKey && (active === last || !panel.contains(active))) {
        event.preventDefault();
        first.focus();
      }
    };

    const handleFocusIn = (event: FocusEvent) => {
      const panel = panelRef.current;
      if (panel !== null && event.target instanceof Node && !panel.contains(event.target)) {
        closeButtonRef.current?.focus();
      }
    };

    document.addEventListener('keydown', handleKeyDown);
    document.addEventListener('focusin', handleFocusIn);

    return () => {
      document.removeEventListener('keydown', handleKeyDown);
      document.removeEventListener('focusin', handleFocusIn);
      document.body.style.overflow = previousOverflow;
      previouslyFocused?.focus();
    };
  }, [onClose]);

  return (
    <div
      data-testid="dialog-backdrop"
      onClick={onClose}
      className="fixed inset-0 z-50 flex items-end justify-center bg-ink/60 sm:items-center sm:p-6"
    >
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        onClick={(event) => event.stopPropagation()}
        className="max-h-[90vh] w-full max-w-lg overflow-y-auto rounded-t-2xl bg-paper shadow-2xl sm:rounded-2xl"
      >
        <div className="flex items-start gap-4 p-4 pb-3">
          <h2
            id={titleId}
            className="flex-1 break-words font-display text-2xl font-semibold leading-tight text-ink"
          >
            {item.name}
          </h2>
          <button
            ref={closeButtonRef}
            type="button"
            aria-label="Закрыть"
            onClick={onClose}
            className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center rounded-full border border-ink/20 text-ink transition-colors hover:border-ink"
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
              <path d="M6 6l12 12M18 6L6 18" />
            </svg>
          </button>
        </div>

        <div className="px-4 pb-5">
          <MenuItemVisual item={item} variant="dialog" />

          {item.description !== null ? (
            <section className="mt-4">
              <h3 className="font-display text-lg font-semibold text-ink">Состав</h3>
              <p className="mt-1 text-sm leading-relaxed text-ink/80">{item.description}</p>
            </section>
          ) : null}

          <dl className="mt-4 grid grid-cols-2 gap-3 border-t border-ink/10 pt-4 text-sm">
            {item.weight !== null ? (
              <div>
                <dt className="text-ink/60">Вес</dt>
                <dd className="font-medium text-ink">{formatWeight(item.weight)}</dd>
              </div>
            ) : null}
            {item.count !== null ? (
              <div>
                <dt className="text-ink/60">Количество</dt>
                <dd className="font-medium text-ink">{formatCount(item.count)}</dd>
              </div>
            ) : null}
            <div>
              <dt className="text-ink/60">Цена</dt>
              <dd className="font-semibold text-ink">{formatRubles(item.price)}</dd>
            </div>
          </dl>

          {onAdd === undefined ? null : (
            <div className="mt-5 border-t border-ink/10 pt-4">
              <div className="flex flex-wrap items-center justify-between gap-3">
                <QuantityControl quantity={quantity} onChange={setQuantity} />
                <p className="text-sm text-ink/70">{`Итого: ${formatRubles(item.price * quantity)}`}</p>
              </div>
              <button
                type="button"
                onClick={() => {
                  onAdd(item, quantity);
                  onClose();
                }}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
              >
                Добавить в корзину
              </button>
            </div>
          )}

          {onAdd === undefined && callPhone !== undefined ? (
            <div className="mt-5 border-t border-ink/10 pt-4">
              <p className="text-sm leading-relaxed text-ink/70">
                Заказ принимаем по телефону: позвоните, и мы соберём его для вас.
              </p>
              <a
                href={`tel:${callPhone.tel}`}
                className="mt-3 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
              >
                Позвонить: {callPhone.label}
              </a>
            </div>
          ) : null}
        </div>
      </div>
    </div>
  );
}
