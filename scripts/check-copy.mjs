// Language checks: glossary synonyms in prose and foreign-script garbage anywhere.
// The avoid list is read from GLOSSARY.md so the glossary stays the single source of truth;
// terms too broad to check automatically are skipped here and stay a reviewer's job.
// The avoid list applies to Markdown prose: code identifiers keep English domain words
// (`fulfillment: 'pickup'`), so scanning sources for synonyms only produces noise.
import { execFileSync } from 'node:child_process';
import { readFile } from 'node:fs/promises';

const TEXT_FILE = /\.(?:md|ts|tsx)$/;
const PROSE_FILE = /\.md$/;
const SKIPPED_FILES = new Set(['GLOSSARY.md']);
const SKIPPED_PREFIXES = ['docs/agents/'];
// These words are ordinary Russian in neighbouring contexts ("оплата при получении",
// "порог бесплатной доставки", "админка" inside "демо-админка"), so only a human judges them.
const TOO_GENERIC = new Set([
  'админка',
  'бесплатная доставка от',
  'вариант',
  'время доставки',
  'группа',
  'заказ',
  'комментарий',
  'набор',
  'настройка',
  'оплата',
  'опция',
  'панель',
  'платёж',
  'подраздел',
  'порог',
  'профиль',
  'раздел',
  'район',
  'рейтинг',
  'срок',
  'тема',
  'тип',
  'товар',
  'продукт',
]);
const CJK = /[\u3040-\u30ff\u3400-\u4dbf\u4e00-\u9fff\uac00-\ud7af]/;
const CYRILLIC = /[\u0400-\u04ff]/;
// Photo credits carry the original file titles from Wikimedia Commons, which may be Chinese or Japanese.
const CJK_ALLOWED = new Set(['docs/photo-credits.md', 'src/content/photo-credits.ts']);

function escapeRegExp(value) {
  return value.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
}

function avoidTerms(glossary) {
  const terms = new Map();
  for (const line of glossary.split('\n')) {
    const match = /^_Avoid_: (.+)$/.exec(line.trim());
    if (!match) continue;
    for (const raw of match[1].split(',')) {
      const term = raw.replace(/\(.*?\)/g, '').trim().toLowerCase();
      if (!term || TOO_GENERIC.has(term)) continue;
      const pattern = term
        .split(/\s+/)
        .map((word) => escapeRegExp(word))
        .join('\\s+');
      terms.set(term, new RegExp(`(?<![\\p{L}])${pattern}\\p{L}*(?![\\p{L}])`, 'giu'));
    }
  }
  return terms;
}

const failures = [];

function fail(file, line, message) {
  failures.push({ file, line, message });
}

const tracked = execFileSync('git', ['ls-files', '-z'], { encoding: 'utf8' })
  .split('\0')
  .filter((file) => file.length > 0 && TEXT_FILE.test(file));
const terms = avoidTerms(await readFile('GLOSSARY.md', 'utf8'));

for (const file of tracked) {
  if (SKIPPED_FILES.has(file) || SKIPPED_PREFIXES.some((prefix) => file.startsWith(prefix))) continue;

  const text = await readFile(file, 'utf8');
  let inCode = false;

  text.split('\n').forEach((line, index) => {
    if (line.trimStart().startsWith('```')) inCode = !inCode;
    const lineNumber = index + 1;

    if (CYRILLIC.test(line) && CJK.test(line)) {
      fail(file, lineNumber, 'Cyrillic and Chinese/Japanese/Korean characters mixed in one line');
    } else if (CJK.test(line) && !CJK_ALLOWED.has(file)) {
      fail(file, lineNumber, 'foreign-script characters outside the photo credits');
    }

    if (inCode || !PROSE_FILE.test(file)) return;
    for (const [term, pattern] of terms) {
      pattern.lastIndex = 0;
      if (pattern.test(line)) fail(file, lineNumber, `glossary term "${term}" is on the _Avoid_ list`);
    }
  });
}

if (failures.length > 0) {
  console.error('[check-copy] Language checks failed:');
  for (const failure of failures) {
    console.error(`  - ${failure.file}:${failure.line}: ${failure.message}`);
  }
  process.exit(1);
}

console.log('[check-copy] OK: no forbidden synonyms or foreign-script garbage in tracked documents.');
