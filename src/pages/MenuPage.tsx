import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface MenuPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for ticket #3: menu categories and subcategories. */
export function MenuPage({ config }: MenuPageProps) {
  return (
    <Page
      config={config}
      title="Меню"
      lead="Каталог меню с категориями, подкатегориями и карточками позиций появится на следующем шаге демо."
    />
  );
}
