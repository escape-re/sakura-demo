import type { SiteConfig } from '../config/site';
import { MapLink } from './MapLink';

interface ContactFactsProps {
  readonly config: SiteConfig;
}

/** Public contact facts shared by the home page, about and contacts screens. */
export function ContactFacts({ config }: ContactFactsProps) {
  return (
    <div className="space-y-4">
      <address className="space-y-2 not-italic">
        <p className="text-base leading-relaxed text-ink">{config.brand.address}</p>
        <p className="text-sm leading-relaxed text-ink/70">Часы работы: {config.brand.hours}</p>
        <ul className="space-y-1">
          {config.brand.phones.map((phone) => (
            <li key={phone.tel}>
              <a
                href={`tel:${phone.tel}`}
                className="inline-flex min-h-11 items-center text-base font-medium text-ink hover:underline"
              >
                {phone.label}
              </a>
            </li>
          ))}
        </ul>
      </address>
      <p>
        <MapLink config={config} />
      </p>
    </div>
  );
}
