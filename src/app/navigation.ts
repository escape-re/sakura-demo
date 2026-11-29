import type { SiteConfig } from '../config/site';

export interface NavItem {
  readonly to: string;
  readonly label: string;
}

/** Main navigation; hidden sections disappear together with their flags. */
export function buildNavItems(config: SiteConfig): NavItem[] {
  const items: NavItem[] = [{ to: '/#menu', label: 'Меню' }];

  if (config.features.reviews) {
    items.push({ to: '/reviews', label: 'Отзывы' });
  }

  items.push({ to: '/about', label: 'О нас' }, { to: '/contacts', label: 'Контакты' });

  return items;
}
