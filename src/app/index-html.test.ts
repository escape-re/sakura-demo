// @vitest-environment node
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { presets } from '../config/site';

/**
 * The static shell is served before React runs and before the config is known.
 * Brand-specific copy would duplicate the config (ADR-0002) and go stale when
 * the demo is adapted for another business, so the head stays generic.
 */
const INDEX_HTML = join(process.cwd(), 'index.html');

async function readHead(): Promise<{ readonly title: string; readonly description: string }> {
  const html = await readFile(INDEX_HTML, 'utf8');
  const title = /<title>([^<]*)<\/title>/u.exec(html)?.[1] ?? '';
  const description = /<meta\s+name="description"\s+content="([^"]*)"/u.exec(html)?.[1] ?? '';

  return { title, description };
}

describe('static document head', () => {
  it('keeps brand, city and runtime page titles out of the hardcoded markup', async () => {
    const { title, description } = await readHead();
    const { brand } = presets.full;

    expect(title.length).toBeGreaterThan(0);
    expect(description.length).toBeGreaterThan(0);
    expect(title).not.toContain(brand.name);
    expect(description).not.toContain(brand.name);
    expect(title).not.toContain(brand.city);
    expect(description).not.toContain(brand.city);
    expect(title).not.toMatch(/ — /u);
  });

  it('describes a generic demo delivery site', async () => {
    const { title, description } = await readHead();

    expect(title.toLocaleLowerCase('ru')).toMatch(/демо/u);
    expect(description.toLocaleLowerCase('ru')).toMatch(/демо/u);
    expect(description).toMatch(/ролл/u);
  });
});
