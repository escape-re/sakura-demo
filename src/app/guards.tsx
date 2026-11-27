import type { ReactNode } from 'react';
import { Navigate } from 'react-router-dom';

import type { SiteConfig } from '../config/site';
import { NotFoundPage } from '../pages/NotFoundPage';

interface ConfigGuardProps {
  readonly config: SiteConfig;
  readonly children: ReactNode;
}

/**
 * Cart-flow routes in phone-only mode. The whole order scenario disappears, so
 * `/cart`, `/checkout`, `/payment` and `/order/:number` send the visitor home.
 */
export function CartModeOnly({ config, children }: ConfigGuardProps) {
  if (config.features.orderMode === 'phone-only') {
    return <Navigate to="/" replace />;
  }

  return <>{children}</>;
}

interface FeatureRouteProps extends ConfigGuardProps {
  readonly enabled: boolean;
}

/** A feature-flagged page, or the 404 screen when the flag is off. */
export function FeatureRoute({ config, enabled, children }: FeatureRouteProps) {
  return enabled ? <>{children}</> : <NotFoundPage config={config} />;
}
