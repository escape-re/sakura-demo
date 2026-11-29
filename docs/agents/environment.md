# Среда разработки

Факты о песочнице и инструментах, которых нет ни в одном конфиге. Каждый проверен на практике и стоил вызовов при переоткрытии; держи файл коротким и дополняй только тем, что действительно ломало работу.

## Файловая система

- `/tmp` — временная ФС на каждый вызов bash: файл, созданный в одном вызове, недоступен в следующем.
- `$DSH_SCRATCH` — каталог сессии, который переживает вызовы: разовый скретч (скриншот, дамп, распаковка) держи там. Если переменная не задана (старый харнесс) — `.tmp/` в текущем дереве, не `/tmp`.
- `.agent-notes/` — артефакты прогона: спека, контекст, протокол субагентов, `findings.md`, `STATUS.md`. Живут до конца прогона, в git не попадают.
- `.worktrees/<тикет>/` — параллельные рабочие копии с отдельной веткой и своими `node_modules` и `dist/`. В рабочей копии нет `internal/` — так и должно быть, материалы не публикуются.
- Кеш npm — `.npm-cache` в корне дерева (`.npmrc`). Из рабочей копии, чтобы не качать пакеты заново: `npm ci --cache "$(dirname "$(git rev-parse --path-format=absolute --git-common-dir)")/.npm-cache"`.

## Инструменты

- Headless-браузер: `node scripts/find-browser.mjs` печатает путь к рабочему бинарю. Chromium из кеша Playwright с именем `chrome` падает с ошибкой crashpad; запускай найденный `chrome-headless-shell` с флагами `--no-sandbox --virtual-time-budget=5000 --screenshot="${DSH_SCRATCH:-.tmp}/shot.png"`.
- Живая карта в приёмке: `chrome-headless-shell` без WebGL, поэтому `npm run accept` на `/info` видит только фолбэк. Чтобы проверить метку, карточку, зум и панорамирование, запусти полный Chromium (не headless-shell) headed под Xvfb. Полный бинарь лежит в кеше Playwright как `chromium-*/chrome-linux64/chrome`; его путь передаётся переменной `PLAYWRIGHT_CHROMIUM`. Рецепт при запущенном `npm run preview` на 4173:

  ```bash
  PLAYWRIGHT_CHROMIUM="$(ls -d "$HOME"/.cache/ms-playwright/chromium-*/chrome-linux64/chrome | tail -1)" \
  xvfb-run -a node --input-type=module -e '
    import { chromium } from "playwright-core";
    const browser = await chromium.launch({
      executablePath: process.env.PLAYWRIGHT_CHROMIUM,
      headless: false,
      args: ["--no-sandbox"],
    });
    const page = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await page.goto("http://127.0.0.1:4173/sakura-demo/info");
    await page.waitForSelector("[data-map-status=ready]", { timeout: 20000 });
    await page.locator(".maplibregl-marker").click();
    console.log(await page.locator(".maplibregl-popup-content").innerText());
    await browser.close();
  '
  ```

  `data-map-status=ready` вместо `fallback` означает, что WebGL и тайлы заработали; карточка печатает название, адрес и часы.
- `npx tsc` ставит из реестра пакет-заглушку `tsc@2.0.4` и не проверяет типы; TypeScript — только `npm run typecheck`.
- Разовые инструменты ставить `npm install --no-save` в корне дерева: вложенная установка перезаписывает корневые `package.json` и `package-lock.json`.
- Реестр npm доступен; флаги `--offline` и `--prefer-offline` на пустом кеше дают `ENOTCACHED`.
- `jsdom` держим на `^29`: пин остался с образа на Node 22.22.1, где версия 30 не ставилась; на Node ≥ 22.22.2 ограничение снято, но пин пока не пересматривали.

## Git

- Ветка `integration/sakura-demo` существует только локально: `git fetch` её не найдёт. Проверять влитие тикета — `git merge-base --is-ancestor <sha> HEAD` или `git log --oneline main..HEAD`.
- Ветки тикетов и рабочие копии в `.worktrees/` невидимы для git, но видны инструментам обхода файлов; `vitest` их исключает, `tsc` смотрит только `src`.

## Проверки

- `npm run check` — единственный полный гейт: typecheck, тесты, сборка, проверка сборки, гигиена репозитория и языка. Тот же набор запускает хук `pre-push` из `.githooks/`.
