import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface AboutPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for ticket #9: about the business. */
export function AboutPage({ config }: AboutPageProps) {
  return (
    <Page
      config={config}
      title="О нас"
      lead="Раздел о нас с публичными фактами о бизнесе появится позже."
    />
  );
}
