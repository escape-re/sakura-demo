import { Link } from 'react-router-dom';

import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface NotFoundPageProps {
  readonly config: SiteConfig;
}

/**
 * Shared 404 screen for unknown routes and disabled sections. It explains what
 * happened and always offers a way back instead of a blank page.
 */
export function NotFoundPage({ config }: NotFoundPageProps) {
  return (
    <Page
      config={config}
      title="Страница не найдена"
      lead="Такой страницы в демо нет или она отключена настройками. Проверьте ссылку — возможно, в ней опечатка."
    >
      <div className="flex flex-wrap gap-3">
        <Link
          to="/"
          className="inline-flex min-h-11 items-center rounded-full bg-vermilion px-5 text-sm font-medium text-on-vermilion transition-colors hover:bg-ink"
        >
          На главную
        </Link>
        <Link
          to="/menu"
          className="inline-flex min-h-11 items-center rounded-full border border-ink/20 px-5 text-sm font-medium text-ink transition-colors hover:border-ink"
        >
          В меню
        </Link>
      </div>
      <p className="mt-6 max-w-xl text-sm leading-relaxed text-ink/70">
        Если вы перешли по ссылке из закладок, обновите её: в демо адреса страниц могли измениться.
        Меню, контакты и условия доставки доступны из шапки и подвала сайта.
      </p>
    </Page>
  );
}
