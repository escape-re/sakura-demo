import type { MouseEvent, ReactNode } from 'react';

import { DemoStrip } from '../components/DemoStrip';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import type { SiteConfig } from '../config/site';
import { useRouteEffects } from './use-route-effects';

const MAIN_CONTENT_ID = 'main-content';

interface AppLayoutProps {
  readonly config: SiteConfig;
  readonly children: ReactNode;
}

/** Shell shared by every route: demo strip, header, main content, footer. */
export function AppLayout({ config, children }: AppLayoutProps) {
  useRouteEffects();

  function focusMainContent(event: MouseEvent<HTMLAnchorElement>): void {
    event.preventDefault();
    const main = document.getElementById(MAIN_CONTENT_ID);
    main?.focus();
  }

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <a href={`#${MAIN_CONTENT_ID}`} onClick={focusMainContent} className="skip-link">
        Перейти к содержимому
      </a>
      <div
        data-slot="sticky-header"
        className="sticky top-0 z-50 border-b border-ink/10 bg-[linear-gradient(180deg,var(--color-header)_0%,var(--color-header-end)_100%)]"
      >
        <DemoStrip />
        <SiteHeader config={config} />
      </div>
      <main id={MAIN_CONTENT_ID} tabIndex={-1} className="flex-1">
        {children}
      </main>
      <SiteFooter config={config} />
    </div>
  );
}
