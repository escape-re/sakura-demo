import type { ReactNode } from 'react';

import type { SiteConfig } from '../config/site';
import { usePageTitle } from '../app/use-page-title';

interface PageProps {
  readonly config: SiteConfig;
  readonly title: string;
  readonly lead?: string;
  /** Optional wider or tighter lead frame; the default keeps the shared 2xl measure. */
  readonly leadClassName?: string;
  readonly children?: ReactNode;
}

/**
 * Standard page frame: one focusable `h1`, a lead paragraph and content.
 * Every page uses it so the heading, title and focus target stay consistent.
 */
export function Page({ config, title, lead, leadClassName, children }: PageProps) {
  usePageTitle(config, title);

  return (
    <section className="mx-auto w-full max-w-5xl px-4 py-10 sm:py-14">
      <h1
        tabIndex={-1}
        className="font-display text-3xl font-semibold leading-tight text-ink sm:text-4xl"
      >
        {title}
      </h1>
      {lead ? (
        <p
          className={
            leadClassName ?? 'mt-4 max-w-2xl text-base leading-relaxed text-ink/70'
          }
        >
          {lead}
        </p>
      ) : null}
      {children ? <div className="mt-8">{children}</div> : null}
    </section>
  );
}
