# Атрибуции фотографий

Все 4 фотографии демо «Сакура» скачаны с [Wikimedia Commons](https://commons.wikimedia.org/) и обработаны локально. Единственный источник данных — `src/content/photo-credits.ts`: он же наполняет раздел `#photo-credits` на странице [политики](../src/pages/PrivacyPage.tsx), а тест `src/content/photo-credits.test.ts` сверяет таблицу ниже с типизированным списком, поэтому они не расходятся.

После переезда меню на главную остались только hero-фото и три баннера категорий. Фотографии блюд и подсекций удалены вместе с записями в этом файле.

## Условия использования

- Все 4 изображения изменены: **кадрированы до 4:3 и переведены в WebP** (качество ≈80, ширины 600 и 1200 px, метаданные удалены).
- 1 фотография — CC BY-SA: производные изображения (наши кропы) распространяются по той же лицензии, что и оригинал.
- 3 фотографии — CC BY: указаны автор, название, лицензия и изменение.
- Авторы и лицензии взяты из страниц-источников, а не придуманы.

## Таблица

| Slug | Название | Автор | Лицензия | Страница-источник |
|---|---|---|---|---|
| `hero-sushi-platter` | 2007feb-sushi-odaiba-manytypes | Nesnad | [CC BY 2.5](https://creativecommons.org/licenses/by/2.5) | [Commons](<https://commons.wikimedia.org/wiki/File:2007feb-sushi-odaiba-manytypes.jpg>) |
| `cat-sushi-nigiri` | Nigiri Sushi (26478725732) | Tim Reckmann | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](<https://commons.wikimedia.org/wiki/File:Nigiri_Sushi_(26478725732).jpg>) |
| `cat-rolls-maki` | Fresh and delicious maki roll from Phengphian Laogumnerd Cuisine | Phengphian Laogumnerd Cuisine | [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0) | [Commons](<https://commons.wikimedia.org/wiki/File:Fresh_and_delicious_maki_roll_from_Phengphian_Laogumnerd_Cuisine.jpg>) |
| `cat-sets-bento` | Sushi-Box (14744350659) | Tim Reckmann | [CC BY 2.0](https://creativecommons.org/licenses/by/2.0) | [Commons](<https://commons.wikimedia.org/wiki/File:Sushi-Box_(14744350659).jpg>) |
