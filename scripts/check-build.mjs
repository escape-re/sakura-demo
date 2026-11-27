import { readdir, readFile, stat } from 'node:fs/promises';
import { join, relative, resolve, sep } from 'node:path';

import { BASE_PATH } from './base.mjs';

const distDir = resolve(process.cwd(), 'dist');
const basePrefix = BASE_PATH;
const failures = [];

function fail(message) {
  failures.push(message);
}

async function exists(path) {
  try {
    await stat(path);
    return true;
  } catch {
    return false;
  }
}

async function read(path) {
  return readFile(path, 'utf8');
}

function checkHtml(fileName, html) {
  if (!/<meta[^>]+name="robots"[^>]+content="[^"]*noindex/i.test(html)) {
    fail(`${fileName} is missing the noindex robots meta tag`);
  }

  const assetPattern = /<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]+)"/gi;
  const refs = [...html.matchAll(assetPattern)].map((match) => match[1]);

  if (refs.length === 0) {
    fail(`${fileName} references no built assets`);
  }

  for (const ref of refs) {
    if (!ref.startsWith(basePrefix)) {
      fail(`${fileName} references "${ref}" instead of a ${basePrefix} URL`);
    }
  }
}

async function checkNoInternalFiles(dir) {
  const entries = await readdir(dir, { withFileTypes: true });

  for (const entry of entries) {
    const fullPath = join(dir, entry.name);

    if (relative(distDir, fullPath).split(sep).includes('internal')) {
      fail(`dist contains a file from internal/: ${relative(distDir, fullPath)}`);
    }

    if (entry.isDirectory()) {
      await checkNoInternalFiles(fullPath);
    }
  }
}

if (!(await exists(distDir))) {
  console.error('[check-build] dist/ is missing. Run "npm run build" before "npm run check:build".');
  process.exit(1);
}

const indexPath = join(distDir, 'index.html');
const notFoundPath = join(distDir, '404.html');
const robotsPath = join(distDir, 'robots.txt');

if (!(await exists(indexPath))) {
  fail('dist/index.html is missing');
}
if (!(await exists(notFoundPath))) {
  fail('dist/404.html is missing; copy index.html to 404.html after the build');
}
if (!(await exists(robotsPath))) {
  fail('dist/robots.txt is missing');
}

if ((await exists(indexPath)) && (await exists(notFoundPath))) {
  const [indexHtml, notFoundHtml] = await Promise.all([read(indexPath), read(notFoundPath)]);

  if (indexHtml !== notFoundHtml) {
    fail('dist/404.html is not a copy of dist/index.html');
  }

  checkHtml('index.html', indexHtml);
  checkHtml('404.html', notFoundHtml);
}

if (await exists(robotsPath)) {
  const robots = await read(robotsPath);

  if (!/^User-agent:\s*\*$/m.test(robots)) {
    fail('dist/robots.txt is missing "User-agent: *"');
  }
  if (!/^Disallow:\s*\/$/m.test(robots)) {
    fail('dist/robots.txt is missing "Disallow: /"');
  }
}

await checkNoInternalFiles(distDir);

if (failures.length > 0) {
  console.error('[check-build] Build check failed:');
  for (const failure of failures) {
    console.error(`  - ${failure}`);
  }
  process.exit(1);
}

console.log(
  `[check-build] OK: 404.html exists, HTML assets use ${basePrefix}, robots.txt blocks indexing, no internal/ files in dist/.`,
);
