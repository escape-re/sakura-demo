import { Page } from '../components/Page';
import type { SiteConfig } from '../config/site';

interface PrivacyPageProps {
  readonly config: SiteConfig;
}

/** Placeholder for ticket #9: privacy policy and photo attributions. */
export function PrivacyPage({ config }: PrivacyPageProps) {
  return (
    <Page
      config={config}
      title="Политика и атрибуции"
      lead="Политика конфиденциальности и атрибуции фотографий появятся позже."
    />
  );
}
