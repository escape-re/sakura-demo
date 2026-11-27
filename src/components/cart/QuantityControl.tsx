import { MAX_LINE_QUANTITY } from '../../cart/cart';

interface QuantityControlProps {
  readonly quantity: number;
  /** Used in the accessible names of the buttons, e.g. `«Чука салат»`. */
  readonly label?: string;
  /** Lowest quantity the minus control may reach; menu rows and the dialog use 1. */
  readonly min?: number;
  readonly onChange: (quantity: number) => void;
}

const buttonClassName =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-full text-lg font-medium text-ink transition-colors hover:bg-ink/5 disabled:cursor-not-allowed disabled:opacity-40';

/** Minus / current quantity / plus, with buttons at least 44 px for touch. */
export function QuantityControl({
  quantity,
  label,
  min = 1,
  onChange,
}: QuantityControlProps) {
  const suffix = label === undefined ? '' : ` ${label}`;

  return (
    <div
      role="group"
      aria-label={label === undefined ? 'Количество' : `Количество ${label}`}
      className="inline-flex items-center rounded-full border border-ink/20 bg-paper-raised"
    >
      <button
        type="button"
        aria-label={`Уменьшить количество${suffix}`}
        onClick={() => onChange(quantity - 1)}
        disabled={quantity <= min}
        className={buttonClassName}
      >
        −
      </button>
      <span className="min-w-8 text-center text-sm font-semibold tabular-nums text-ink">
        {quantity}
      </span>
      <button
        type="button"
        aria-label={`Увеличить количество${suffix}`}
        onClick={() => onChange(quantity + 1)}
        disabled={quantity >= MAX_LINE_QUANTITY}
        className={buttonClassName}
      >
        +
      </button>
    </div>
  );
}
