import { useEffect } from 'react';

import type { SiteConfig } from '../config/site';

/** Sets `document.title` as `<brand> — <page>` on every route change. */
export function usePageTitle(config: SiteConfig, title: string): void {
  const brandName = config.brand.name;

  useEffect(() => {
    document.title = `${brandName} — ${title}`;
  }, [brandName, title]);
}
