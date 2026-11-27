import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';

import './styles/fonts.css';
import './styles/index.css';

import { App } from './app/App';
import { ConfigErrorScreen } from './app/ConfigErrorScreen';
import { RootErrorBoundary } from './app/RootErrorBoundary';
import { activeConfig } from './config/site';
import { ConfigValidationError, validateSiteConfig } from './config/validate';

const rootElement = document.getElementById('root');

if (!rootElement) {
  throw new Error('Root element #root is missing in index.html.');
}

const issues = validateSiteConfig(activeConfig);
const root = createRoot(rootElement);

if (issues.length > 0) {
  if (import.meta.env.DEV) {
    throw new ConfigValidationError(issues);
  }

  root.render(
    <StrictMode>
      <ConfigErrorScreen issues={issues} />
    </StrictMode>,
  );
} else {
  root.render(
    <StrictMode>
      <RootErrorBoundary>
        <App config={activeConfig} />
      </RootErrorBoundary>
    </StrictMode>,
  );
}
