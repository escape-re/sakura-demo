import { Link } from 'react-router-dom';

import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface NotFoundPageProps {
  readonly config: SiteConfig;
}

export function NotFoundPage({ config }: NotFoundPageProps) {
  return (
    <Page
      config={config}
      title="Страница не найдена"
      lead="Такой страницы в демо нет или она отключена настройками."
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
    </Page>
  );
}
