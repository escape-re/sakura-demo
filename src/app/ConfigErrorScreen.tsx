import { DEMO_STRIP_TEXT } from './copy';

interface ConfigErrorScreenProps {
  readonly issues: readonly string[];
}

/**
 * Production fallback for an invalid config. Dev and tests throw a
 * ConfigValidationError instead of rendering this screen.
 */
export function ConfigErrorScreen({ issues }: ConfigErrorScreenProps) {
  return (
    <div className="min-h-screen bg-paper text-ink">
      <div className="bg-hero px-3 py-2 text-center text-xs leading-snug text-paper sm:text-sm">
        <p>{DEMO_STRIP_TEXT}</p>
      </div>
      <main className="mx-auto w-full max-w-2xl px-4 py-16">
        <h1 className="font-display text-3xl font-semibold leading-tight sm:text-4xl">
          Ошибка конфигурации демо
        </h1>
        <p className="mt-4 text-base text-ink/70">
          Демо не может запуститься: в конфигурации сайта есть ошибки.
        </p>
        <ul className="mt-6 list-disc space-y-2 pl-5 text-sm text-ink/80">
          {issues.map((issue, index) => (
            <li key={`${index}-${issue}`}>{issue}</li>
          ))}
        </ul>
        <p className="mt-6 text-sm text-ink/70">
          Исправьте параметры в <code>src/config/site.ts</code> и пересоберите демо.
        </p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="mt-6 inline-flex min-h-11 items-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
        >
          Перезагрузить страницу
        </button>
      </main>
    </div>
  );
}
