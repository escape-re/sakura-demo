import { describe, expect, it } from 'vitest';

import { PHOTO_SLUGS } from '../menu';
import {
  PHOTO_CREDIT_CHANGE_NOTE,
  PHOTO_CREDIT_SOURCE_NOTE,
  PHOTO_CREDITS,
} from './photo-credits';

describe('photo credits', () => {
  it('credits all 26 processed photos exactly once', () => {
    expect(PHOTO_CREDITS).toHaveLength(26);
    expect(new Set(PHOTO_CREDITS.map((credit) => credit.slug)).size).toBe(26);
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

  it('marks the 14 CC BY-SA crops as share-alike derivatives', () => {
    expect(PHOTO_CREDITS.filter((credit) => credit.shareAlike)).toHaveLength(14);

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
});
