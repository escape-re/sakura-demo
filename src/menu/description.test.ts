// @vitest-environment node
import { describe, expect, it } from 'vitest';

import { cleanDescription } from './description';

/**
 * Cleaning keeps the source wording and only removes the leading name plus the
 * trailing weight/count/price fragments. Expected values come from the snapshot
 * text, not from re-running the cleaner.
 */
describe('cleanDescription', () => {
  it('strips the leading item name and the trailing weight and price', () => {
    expect(
      cleanDescription(
        'Чука салат',
        'Чука салат чука,соус ореховый, кунжут белый. 170гр. 250 р.',
      ),
    ).toBe('чука,соус ореховый, кунжут белый');
  });

  it('removes a malformed price with a space inside the digits', () => {
    expect(
      cleanDescription('Чука', 'Чука Рис, салат Чука, кунжут, соус ореховый, 40гр. 13 0 р.'),
    ).toBe('Рис, салат Чука, кунжут, соус ореховый');
  });

  it('removes trailing commas and periods left after the tail fragments', () => {
    expect(cleanDescription('Альбинос', 'Альбинос рис, нори, сыр, эсколар. 145гр. 280р.')).toBe(
      'рис, нори, сыр, эсколар',
    );
    expect(cleanDescription('Огурец', 'Огурец Рис, нори, кунжут белый, огурец, 115гр. 150 р.')).toBe(
      'Рис, нори, кунжут белый, огурец',
    );
  });

  it('keeps the composition counts and drops only the trailing total count', () => {
    expect(
      cleanDescription(
        'Бомба',
        'Бомба Роллы: Сложные ; Филадельфия, Канада, Калифорния, Классические; Лосось, Угорь. Суши : Краб 3 шт, Лосось 3 шт, Креветка 3 шт, Икура 3 шт. 52 шт. 1 355гр. 2800 р.',
      ),
    ).toBe(
      'Роллы: Сложные ; Филадельфия, Канада, Калифорния, Классические; Лосось, Угорь. Суши : Краб 3 шт, Лосось 3 шт, Креветка 3 шт, Икура 3 шт',
    );
  });

  it('drops a trailing count when the snapshot has no count field', () => {
    expect(
      cleanDescription('Солнечный', 'Солнечный Роллы: Запеченые: Вулкан, Гома. 16шт. 480гр. 800 р.'),
    ).toBe('Роллы: Запеченые: Вулкан, Гома');
  });

  it('strips the name when the snapshot text spells it slightly differently', () => {
    expect(
      cleanDescription(
        'Калифорния с Лососсем',
        'Калифорния с Лососем Рис, нори, лосось, майонез, огурец, масаго оранжевая. 205гр. 380 р.',
      ),
    ).toBe('Рис, нори, лосось, майонез, огурец, масаго оранжевая');
    expect(
      cleanDescription('Шире-Харе', 'Шире-Хари Роллы: Запеченные: Сахара, Яки Ролл. Классический: Гари. 24 шт. 605гр. 1000 р.'),
    ).toBe('Роллы: Запеченные: Сахара, Яки Ролл. Классический: Гари');
  });

  it('ignores name spacing differences inside hyphenated words', () => {
    expect(
      cleanDescription('Лосось-Огурец', 'Лосось- Огурец Рис, нори, лосось, огурец, кунжут белый. 205гр. 330 р.'),
    ).toBe('Рис, нори, лосось, огурец, кунжут белый');
  });

  it('normalizes whitespace without rewriting the wording', () => {
    expect(cleanDescription('Тест', 'Тест  Рис,   нори,\nсыр. 100гр. 250 р.')).toBe('Рис, нори, сыр');
  });

  it('returns null for an empty or unusable description', () => {
    expect(cleanDescription('Сет MIX', '')).toBeNull();
    expect(cleanDescription('Сет MIX', '   ')).toBeNull();
    expect(cleanDescription('Сет MIX', 'Сет MIX 955гр. 2400 р.')).toBeNull();
    expect(cleanDescription('Тест', 'Тест 123 456 р.')).toBeNull();
  });

  it('does not invent a description when the snapshot has only the name and tails', () => {
    expect(cleanDescription('Креветка', 'Креветка 35гр. 130 р.')).toBeNull();
  });
});
