/**
 * Photo attributions for the four local Wikimedia Commons originals.
 *
 * This typed list is the single source of truth: it feeds the privacy page
 * section `#photo-credits` and `docs/photo-credits.md`, and the documentation
 * test fails when the two drift apart. Authors, titles and licences came from
 * the Wikimedia Commons file pages and were not invented here.
 */

import type { PhotoSlug } from '../menu';

export interface PhotoCredit {
  readonly slug: PhotoSlug;
  /** Wikimedia Commons file title without the `File:` prefix. */
  readonly title: string;
  readonly author: string;
  readonly licence: string;
  readonly licenceUrl: string;
  readonly sourceUrl: string;
  /** CC BY-SA derivatives must stay under the same licence. */
  readonly shareAlike: boolean;
}

export type LicenceName =
  | 'CC BY 2.0'
  | 'CC BY 2.5'
  | 'CC BY 3.0'
  | 'CC BY-SA 2.0'
  | 'CC BY-SA 3.0'
  | 'CC BY-SA 4.0'
  | 'CC0 1.0';

const LICENCE_URLS: Readonly<Record<LicenceName, string>> = {
  'CC BY 2.0': 'https://creativecommons.org/licenses/by/2.0',
  'CC BY 2.5': 'https://creativecommons.org/licenses/by/2.5',
  'CC BY 3.0': 'https://creativecommons.org/licenses/by/3.0',
  'CC BY-SA 2.0': 'https://creativecommons.org/licenses/by-sa/2.0',
  'CC BY-SA 3.0': 'https://creativecommons.org/licenses/by-sa/3.0',
  'CC BY-SA 4.0': 'https://creativecommons.org/licenses/by-sa/4.0',
  'CC0 1.0': 'https://creativecommons.org/publicdomain/zero/1.0/',
};

export const PHOTO_CREDIT_SOURCE_NOTE =
  'Все фотографии взяты с Wikimedia Commons. Для CC BY и CC BY-SA указаны автор, название, лицензия и страница-источник. Производные изображения под CC BY-SA распространяются по той же лицензии.';

export const PHOTO_CREDIT_CHANGE_NOTE = 'Кадрировано до 4:3 и переведено в WebP.';

function photoCredit(
  slug: PhotoSlug,
  title: string,
  author: string,
  licence: LicenceName,
  sourceUrl: string,
): PhotoCredit {
  return {
    slug,
    title,
    author,
    licence,
    licenceUrl: LICENCE_URLS[licence],
    sourceUrl,
    shareAlike: licence.includes('BY-SA'),
  };
}

export const PHOTO_CREDITS: readonly PhotoCredit[] = [
  photoCredit(
    'hero-sushi-platter',
    '2007feb-sushi-odaiba-manytypes',
    'Nesnad',
    'CC BY 2.5',
    'https://commons.wikimedia.org/wiki/File:2007feb-sushi-odaiba-manytypes.jpg',
  ),
  photoCredit(
    'cat-sushi-nigiri',
    'Nigiri Sushi (26478725732)',
    'Tim Reckmann',
    'CC BY 2.0',
    'https://commons.wikimedia.org/wiki/File:Nigiri_Sushi_(26478725732).jpg',
  ),
  photoCredit(
    'cat-rolls-maki',
    'Fresh and delicious maki roll from Phengphian Laogumnerd Cuisine',
    'Phengphian Laogumnerd Cuisine',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Fresh_and_delicious_maki_roll_from_Phengphian_Laogumnerd_Cuisine.jpg',
  ),
  photoCredit(
    'cat-sets-bento',
    'Sushi-Box (14744350659)',
    'Tim Reckmann',
    'CC BY 2.0',
    'https://commons.wikimedia.org/wiki/File:Sushi-Box_(14744350659).jpg',
  ),
];
