// Prints the path of a headless browser that works in this sandbox.
// The Chromium binary shipped for Playwright as `chrome` (not `chrome-headless-shell`)
// fails with a crashpad error, so prefer the headless-shell build.
import { existsSync, readdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';

const cacheRoots = [
  process.env.PLAYWRIGHT_BROWSERS_PATH,
  join(homedir(), '.cache', 'ms-playwright'),
  join(homedir(), 'Library', 'Caches', 'ms-playwright'),
  join(homedir(), 'AppData', 'Local', 'ms-playwright'),
].filter(Boolean);

const names = new Set(['chrome-headless-shell', 'chrome-headless-shell.exe']);

function collect(dir, depth = 0) {
  if (depth > 3 || !existsSync(dir)) return [];
  const found = [];
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const fullPath = join(dir, entry.name);
    if (entry.isFile() && names.has(entry.name)) found.push(fullPath);
    else if (entry.isDirectory()) found.push(...collect(fullPath, depth + 1));
  }
  return found;
}

const candidates = [process.env.PLAYWRIGHT_CHROMIUM, ...cacheRoots.flatMap((root) => collect(root))].filter(
  (candidate) => candidate && existsSync(candidate),
);

for (const name of ['chromium', 'chromium-browser', 'google-chrome', 'google-chrome-stable']) {
  const which = spawnSync('which', [name], { encoding: 'utf8' });
  if (which.status === 0 && which.stdout.trim()) candidates.push(which.stdout.trim());
}

if (candidates.length === 0) {
  console.error(
    '[find-browser] No headless browser found. Install Playwright browsers or set PLAYWRIGHT_CHROMIUM to a chrome-headless-shell binary.',
  );
  process.exit(1);
}

console.log(candidates[0]);
