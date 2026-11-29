import { useEffect } from 'react';
import { render, type RenderResult } from '@testing-library/react';
import {
  MemoryRouter,
  useLocation,
  useNavigationType,
  type Location,
  type NavigationType,
} from 'react-router-dom';

import { AppContent } from '../app/App';
import { type SiteConfig, presets } from '../config/site';

export interface RenderAppOptions {
  config?: SiteConfig;
  route?: string;
  /** Reports every router navigation action; tests assert `REPLACE` when Back must not return. */
  onNavigationType?: (type: NavigationType) => void;
  /** Reports the current router location, including the hash set by a redirect. */
  onLocation?: (location: Pick<Location, 'pathname' | 'hash'>) => void;
}

const defaultRoute = '/';

function NavigationTypeObserver({
  onChange,
}: {
  readonly onChange: (type: NavigationType) => void;
}) {
  const type = useNavigationType();

  useEffect(() => {
    onChange(type);
  }, [onChange, type]);

  return null;
}

function LocationObserver({
  onChange,
}: {
  readonly onChange: (location: Pick<Location, 'pathname' | 'hash'>) => void;
}) {
  const { pathname, hash } = useLocation();

  useEffect(() => {
    onChange({ pathname, hash });
  }, [onChange, pathname, hash]);

  return null;
}

export function renderApp({
  config = presets.full,
  route = defaultRoute,
  onNavigationType,
  onLocation,
}: RenderAppOptions = {}): RenderResult {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppContent config={config} />
      {onNavigationType === undefined ? null : (
        <NavigationTypeObserver onChange={onNavigationType} />
      )}
      {onLocation === undefined ? null : <LocationObserver onChange={onLocation} />}
    </MemoryRouter>,
  );
}
