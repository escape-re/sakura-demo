import type { SiteConfig } from '../config/site';
import { describeDeliveryTerms } from '../content/delivery';

interface DeliveryTermsProps {
  readonly config: SiteConfig;
}

/** Delivery and pickup terms with their money rules, shared by content screens. */
export function DeliveryTerms({ config }: DeliveryTermsProps) {
  const terms = describeDeliveryTerms(config);

  return (
    <div className="grid gap-6 sm:grid-cols-2">
      <div>
        <h3 className="font-display text-lg font-semibold text-ink">Доставка</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink/80">
          {terms.delivery.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
      <div>
        <h3 className="font-display text-lg font-semibold text-ink">Самовывоз</h3>
        <ul className="mt-2 list-disc space-y-1 pl-5 text-sm leading-relaxed text-ink/80">
          {terms.pickup.map((line) => (
            <li key={line}>{line}</li>
          ))}
        </ul>
      </div>
    </div>
  );
}
