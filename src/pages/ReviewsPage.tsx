import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface ReviewsPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for ticket #9: published reviews with source and snapshot date. */
export function ReviewsPage({ config }: ReviewsPageProps) {
  return (
    <Page
      config={config}
      title="Отзывы"
      lead="Опубликованные отзывы с оценкой, датой и пометкой источника появятся позже."
    />
  );
}
