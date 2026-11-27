import { readFile } from 'node:fs/promises';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

import { PHOTO_SLUGS } from '../menu';
import {
  PHOTO_CREDIT_CHANGE_NOTE,
  PHOTO_CREDIT_SOURCE_NOTE,
  PHOTO_CREDITS,
} from './photo-credits';

const CREDITS_DOC = join(process.cwd(), 'docs', 'photo-credits.md');

interface DocumentedCredit {
  readonly slug: string;
  readonly title: string;
  readonly author: string;
  readonly licence: string;
  readonly licenceUrl: string;
  readonly sourceUrl: string;
}

/** Reads the attributions table so the markdown cannot drift from the typed data. */
function documentedCredits(markdown: string): DocumentedCredit[] {
  return markdown
    .split('\n')
    .filter((line) => line.startsWith('| `'))
    .map((line) => {
      const cells = line
        .split('|')
        .slice(1, -1)
        .map((cell) => cell.trim());
      const [slugCell, title = '', author = '', licenceCell = '', sourceCell = ''] = cells;
      const licence = /^\[([^\]]+)\]\(([^)]+)\)$/u.exec(licenceCell);
      const source = /^\[Commons\]\(<([^>]+)>\)$/u.exec(sourceCell);

      if (slugCell === undefined || licence === null || source === null) {
        throw new Error(`Unparseable photo credit row: ${line}`);
      }

      return {
        slug: slugCell.replace(/`/gu, ''),
        title,
        author,
        licence: licence[1] ?? '',
        licenceUrl: licence[2] ?? '',
        sourceUrl: source[1] ?? '',
      };
    });
}

function creditsFromData(): DocumentedCredit[] {
  return PHOTO_CREDITS.map(({ slug, title, author, licence, licenceUrl, sourceUrl }) => ({
    slug,
    title,
    author,
    licence,
    licenceUrl,
    sourceUrl,
  }));
}

describe('photo credits', () => {
  it('credits all 21 used photos exactly once', () => {
    expect(PHOTO_CREDITS).toHaveLength(21);
    expect(new Set(PHOTO_CREDITS.map((credit) => credit.slug)).size).toBe(21);
    expect([...PHOTO_CREDITS.map((credit) => credit.slug)].sort()).toEqual([...PHOTO_SLUGS].sort());
  });

  it('records a title, author, licence URL and source page for every photo', () => {
    for (const credit of PHOTO_CREDITS) {
      expect(credit.title.trim().length).toBeGreaterThan(0);
      expect(credit.author.trim().length).toBeGreaterThan(0);
      expect(credit.licence).toMatch(/^CC(?:0| BY)/u);
      expect(credit.licenceUrl).toMatch(/^https:\/\/creativecommons\.org\//u);
      expect(credit.sourceUrl).toMatch(/^https:\/\/commons\.wikimedia\.org\/wiki\/File:/u);
    }
  });

  it('marks the 10 CC BY-SA crops as share-alike derivatives', () => {
    expect(PHOTO_CREDITS.filter((credit) => credit.shareAlike)).toHaveLength(10);

    for (const credit of PHOTO_CREDITS) {
      expect(credit.shareAlike).toBe(credit.licence.includes('BY-SA'));
    }
  });

  it('states the change and the Wikimedia Commons source', () => {
    expect(PHOTO_CREDIT_CHANGE_NOTE).toMatch(/4:3/u);
    expect(PHOTO_CREDIT_CHANGE_NOTE).toMatch(/WebP/u);
    expect(PHOTO_CREDIT_SOURCE_NOTE).toMatch(/Wikimedia Commons/u);
    expect(PHOTO_CREDIT_SOURCE_NOTE).toMatch(/CC BY-SA/u);
  });

  it('keeps docs/photo-credits.md in exact sync with the typed data', async () => {
    const markdown = await readFile(CREDITS_DOC, 'utf8');
    const documented = documentedCredits(markdown);

    expect(documented).toEqual(creditsFromData());

    const shareAlike = PHOTO_CREDITS.filter((credit) => credit.shareAlike).length;
    const ccBy = PHOTO_CREDITS.filter((credit) => credit.licence.startsWith('CC BY ')).length;
    const cc0 = PHOTO_CREDITS.filter((credit) => credit.licence === 'CC0 1.0').length;

    expect(markdown).toContain(`Все ${PHOTO_CREDITS.length} `);
    expect(markdown).toContain(`- ${shareAlike} фотографий — CC BY-SA`);
    expect(markdown).toContain(`- ${ccBy} фотографий — CC BY:`);
    expect(markdown).toContain(`- ${cc0} фотография — CC0`);
  });
});
