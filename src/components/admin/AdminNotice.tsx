/** Permanent honesty note at the top of the demo admin. */
export function AdminNotice() {
  return (
    <aside
      role="note"
      aria-label="Пометка о демо-админке"
      className="rounded-2xl border border-vermilion/30 bg-vermilion/5 p-4 text-sm leading-relaxed text-ink/80"
    >
      <p className="font-medium text-ink">Это демо-админка без авторизации.</p>
      <p className="mt-1">
        Экран открыт без авторизации и показывает демо-заказы, созданные в этом браузере. В рабочей
        версии понадобится вход в систему.
      </p>
    </aside>
  );
}
