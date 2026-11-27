/**
 * Photo attributions for the 26 local Wikimedia Commons originals.
 *
 * The same typed list feeds the privacy page section `#photo-credits` and
 * `docs/photo-credits.md`, so the documentation and the live attribution cannot
 * drift apart. Authors, titles and licences come from
 * `.agent-notes/photos/catalog.md` and were not invented here.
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
  'Все фотографии взяты с Wikimedia Commons. Для CC BY и CC BY-SA указаны автор, название, лицензия и страница-источник. Производные изображения под CC BY-SA распространяются по той же лицензии; у фото под CC0 атрибуция не требуется, но указана для полноты.';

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
  photoCredit(
    'sub-classic-hosomaki',
    'Hosomaki-zushi (sushi)',
    '石焼ビビンバ',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Hosomaki-zushi_(sushi).jpg',
  ),
  photoCredit(
    'sub-complex-dragon',
    'Double dragon roll (3432813605)',
    'Geoff Peters',
    'CC BY 2.0',
    'https://commons.wikimedia.org/wiki/File:Double_dragon_roll_(3432813605).jpg',
  ),
  photoCredit(
    'sub-fried-tempura',
    '4 perisa Sushi bersama kotak sushi',
    'Meandkancil2020',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:4_perisa_Sushi_bersama_kotak_sushi.jpg',
  ),
  photoCredit(
    'sub-baked-cheese',
    'Sushi mini set 01',
    'Pannet',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Sushi_mini_set_01.jpg',
  ),
  photoCredit(
    'item-philadelphia',
    'Norwegia Roll Salmon Sushi',
    'Gunawan Kartapranata',
    'CC BY-SA 3.0',
    'https://commons.wikimedia.org/wiki/File:Norwegia_Roll_Salmon_Sushi.jpg',
  ),
  photoCredit(
    'item-california',
    'Sunny Sushi 49ers roll',
    'BrokenSphere',
    'CC BY 3.0',
    'https://commons.wikimedia.org/wiki/File:Sunny_Sushi_49ers_roll.JPG',
  ),
  photoCredit(
    'item-dynamite',
    'Salmon maki Solaire Resort North food court5',
    'Valenzuela400 (загрузивший участник; автор в метаданных не указан)',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Salmon_maki_Solaire_Resort_North_food_court5.jpg',
  ),
  photoCredit(
    'item-vulkan',
    'Sushi 101 - Volcano Roll (4734845489)',
    'Quinn Dombrowski',
    'CC BY-SA 2.0',
    'https://commons.wikimedia.org/wiki/File:Sushi_101_-_Volcano_Roll_(4734845489).jpg',
  ),
  photoCredit(
    'item-ginza',
    'DFC 0308 Crispy golden-brown fried rolls filled with creamy cheese served on skewers with a sweet chili dipping sauce',
    'PattayaPatrol',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:DFC_0308_Crispy_golden-brown_fried_rolls_filled_with_creamy_cheese_served_on_skewers_with_a_sweet_chili_dipping_sauce.jpg',
  ),
  photoCredit(
    'item-ebi-maki',
    'Tempura Roll sushi at Mizuya',
    'Julie Corsi',
    'CC BY 2.0',
    'https://commons.wikimedia.org/wiki/File:Tempura_Roll_sushi_at_Mizuya.jpg',
  ),
  photoCredit(
    'item-boston',
    'Unagi Cream Cheese Sushi Roll - Jugemu and Shimbashi AUD18 - by Julia (3723771474)',
    'Alpha',
    'CC BY-SA 2.0',
    'https://commons.wikimedia.org/wiki/File:Unagi_Cream_Cheese_Sushi_Roll_-_Jugemu_and_Shimbashi_AUD18_-_by_Julia_(3723771474).jpg',
  ),
  photoCredit(
    'item-roll-salmon',
    'Salmon sushi',
    'Think Draw',
    'CC BY 2.0',
    'https://commons.wikimedia.org/wiki/File:Salmon_sushi.jpg',
  ),
  photoCredit(
    'item-sushi-salmon',
    'Nigiri Sushi (25966163204)',
    'Tim Reckmann',
    'CC BY 2.0',
    'https://commons.wikimedia.org/wiki/File:Nigiri_Sushi_(25966163204).jpg',
  ),
  photoCredit(
    'item-sushi-shrimp',
    'Sushi SaitoAV4A1927 (50345404617)',
    'City Foodsters',
    'CC BY 2.0',
    'https://commons.wikimedia.org/wiki/File:Sushi_SaitoAV4A1927_(50345404617).jpg',
  ),
  photoCredit(
    'item-sushi-ikura',
    'Ikura gunkan maki sushi by LWY in Fukuoka',
    'LWY',
    'CC BY 2.0',
    'https://commons.wikimedia.org/wiki/File:Ikura_gunkan_maki_sushi_by_LWY_in_Fukuoka.jpg',
  ),
  photoCredit(
    'item-sushi-crab',
    'Kani gunkan maki',
    'RightCowLeftCoast',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Kani_gunkan_maki.jpg',
  ),
  photoCredit(
    'item-chuka-salad',
    'Salade wakame (Paris)',
    'Benoît Prieur',
    'CC0 1.0',
    'https://commons.wikimedia.org/wiki/File:Salade_wakame_(Paris).JPG',
  ),
  photoCredit(
    'alt-hero-dark',
    'Teriyaki Chicken Sushi Roll and Avocado and Prawn Tempura Sushi Rolls - Sakura Kaiten Sushi',
    'Alpha',
    'CC BY-SA 2.0',
    'https://commons.wikimedia.org/wiki/File:Teriyaki_Chicken_Sushi_Roll_and_Avocado_and_Prawn_Tempura_Sushi_Rolls_-_Sakura_Kaiten_Sushi.jpg',
  ),
  photoCredit(
    'alt-philly-roll',
    'Philly roll',
    'Quinn Dombrowski',
    'CC BY-SA 2.0',
    'https://commons.wikimedia.org/wiki/File:Philly_roll.jpg',
  ),
  photoCredit(
    'alt-california-square',
    'California Crab Sushi Roll',
    'Satdeep Gill',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:California_Crab_Sushi_Roll.jpg',
  ),
  photoCredit(
    'alt-rolls-overhead',
    'Sushi in Arabia 1',
    'Marifer Veloz',
    'CC BY-SA 4.0',
    'https://commons.wikimedia.org/wiki/File:Sushi_in_Arabia_1.jpg',
  ),
  photoCredit(
    'alt-salmon-roll-clean',
    'Sushi mit Lachs (26545054116)',
    'Tim Reckmann',
    'CC BY 2.0',
    'https://commons.wikimedia.org/wiki/File:Sushi_mit_Lachs_(26545054116).jpg',
  ),
];
