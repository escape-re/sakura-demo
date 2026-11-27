import { render, type RenderResult } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

import { AppContent } from '../app/App';
import { type SiteConfig, presets } from '../config/site';

export interface RenderAppOptions {
  config?: SiteConfig;
  route?: string;
}

const defaultRoute = '/';

export function renderApp({ config = presets.full, route = defaultRoute }: RenderAppOptions = {}): RenderResult {
  return render(
    <MemoryRouter initialEntries={[route]}>
      <AppContent config={config} />
    </MemoryRouter>,
  );
}
