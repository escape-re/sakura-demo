import { copyFile, stat } from 'node:fs/promises';
import { resolve } from 'node:path';

const distDir = resolve(process.cwd(), 'dist');
const indexPath = resolve(distDir, 'index.html');
const notFoundPath = resolve(distDir, '404.html');

try {
  await stat(indexPath);
} catch {
  console.error(`[copy-404] ${indexPath} is missing. Run "vite build" first.`);
  process.exit(1);
}

await copyFile(indexPath, notFoundPath);
console.log('[copy-404] dist/index.html -> dist/404.html');
