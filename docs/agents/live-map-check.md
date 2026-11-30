# Проверка живой карты

`npm run accept` запускает `chrome-headless-shell`, а в нём нет WebGL: на `/info` приёмка видит только фолбэк карты. Чтобы проверить метку, карточку, зум и панорамирование, нужен полный Chromium (не headless-shell), headed под Xvfb.

Полный бинарь лежит в кеше Playwright как `chromium-*/chrome-linux64/chrome`; путь к нему передаётся переменной `PLAYWRIGHT_CHROMIUM`. Рецепт при поднятом `npm run preview` (по умолчанию 4173):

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
