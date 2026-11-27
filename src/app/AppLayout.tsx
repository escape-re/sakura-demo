import type { ReactNode } from 'react';

import { DemoStrip } from '../components/DemoStrip';
import { SiteFooter } from '../components/SiteFooter';
import { SiteHeader } from '../components/SiteHeader';
import type { SiteConfig } from '../config/site';
import { useRouteEffects } from './use-route-effects';

interface AppLayoutProps {
  readonly config: SiteConfig;
  readonly children: ReactNode;
}

/** Shell shared by every route: demo strip, header, main content, footer. */
export function AppLayout({ config, children }: AppLayoutProps) {
  useRouteEffects();

  return (
    <div className="flex min-h-screen flex-col bg-paper text-ink">
      <a href="#main-content" className="skip-link">
        Перейти к содержимому
      </a>
      <DemoStrip />
      <SiteHeader config={config} />
      <main id="main-content" tabIndex={-1} className="flex-1">
        {children}
      </main>
      <SiteFooter config={config} />
    </div>
  );
}
