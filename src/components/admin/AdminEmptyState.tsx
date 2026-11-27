import { Link } from 'react-router-dom';

/** Empty demo admin: no orders exist in this browser yet. */
export function AdminEmptyState() {
  return (
    <section
      aria-labelledby="admin-empty-heading"
      className="rounded-2xl border border-ink/10 bg-paper-raised p-6"
    >
      <h2 id="admin-empty-heading" className="font-display text-xl font-semibold text-ink">
        Пока пусто
      </h2>
      <p className="mt-2 text-sm leading-relaxed text-ink/80">
        Демо-заказов пока нет. Оформите заказ в демо.
      </p>
      <Link
        to="/menu"
        className="mt-4 inline-flex min-h-11 items-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
      >
        В меню
      </Link>
    </section>
  );
}

/** The status filter matched no order; offers the way back to the full list. */
export function AdminFilterEmptyState({ onReset }: { readonly onReset: () => void }) {
  return (
    <section aria-labelledby="admin-filter-empty-heading" className="space-y-3">
      <h2
        id="admin-filter-empty-heading"
        className="font-display text-xl font-semibold text-ink"
      >
        Нет заказов с таким статусом
      </h2>
      <p className="text-sm text-ink/80">Выберите другой статус или покажите все демо-заказы.</p>
      <button
        type="button"
        className="inline-flex min-h-11 items-center rounded-full border border-ink/20 bg-paper-raised px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
        onClick={onReset}
      >
        Показать все
      </button>
    </section>
  );
}
