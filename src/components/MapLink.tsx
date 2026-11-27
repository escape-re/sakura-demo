import type { SiteConfig } from '../config/site';

interface MapLinkProps {
  readonly config: SiteConfig;
  readonly label?: string;
  readonly className?: string;
}

const DEFAULT_CLASS_NAME =
  'inline-flex min-h-11 items-center text-sm font-medium text-vermilion-ink hover:underline';

/**
 * Opens the kitchen address in Yandex Maps in a new tab.
 *
 * The map is never embedded: the link leaves the demo and keeps the current
 * page state intact.
 */
export function MapLink({
  config,
  label = 'Открыть адрес в Яндекс.Картах',
  className = DEFAULT_CLASS_NAME,
}: MapLinkProps) {
  return (
    <a href={config.brand.mapUrl} target="_blank" rel="noreferrer" className={className}>
      {label}
    </a>
  );
}
