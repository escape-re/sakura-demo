// Smoke acceptance of the built demo in a real browser: things jsdom cannot check.
// Run against a served build: `npm run preview`, then `npm run accept [url]`.
import { execFileSync } from 'node:child_process';

import { chromium } from 'playwright-core';

const DEFAULT_URL = 'http://127.0.0.1:4173/sakura-demo/';
const baseUrl = new URL(process.argv[2] ?? DEFAULT_URL);
if (!baseUrl.pathname.endsWith('/')) baseUrl.pathname += '/';
const url = (path) => new URL(path, baseUrl).href;

const browserPath = execFileSync(process.execPath, ['scripts/find-browser.mjs'], { encoding: 'utf8' }).trim();
const failures = [];

function check(name, passed, detail = '') {
  if (passed) console.log(`  ok   ${name}`);
  else {
    console.log(`  FAIL ${name}${detail ? ` — ${detail}` : ''}`);
    failures.push(name);
  }
}

async function text(page) {
  return page.evaluate(() => document.body.innerText);
}

async function overflow(page) {
  return page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
}

const browser = await chromium.launch({ executablePath: browserPath, args: ['--no-sandbox'] });

try {
  const page = await browser.newPage({ viewport: { width: 360, height: 800 } });

  console.log(`accept: ${baseUrl.href}`);

  await page.goto(baseUrl.href, { waitUntil: 'networkidle' });
  check('home: title names the brand', (await page.title()).includes('Сакура'), await page.title());
  check('home: h1 is present', (await page.locator('h1').count()) > 0);
  check('home: demo strip is visible', (await text(page)).includes('Демонстрационный сайт'));
  check('home: no horizontal overflow at 360 px', (await overflow(page)) <= 1, `overflow ${await overflow(page)} px`);

  const menu = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await menu.goto(url('menu/rolls/klassicheskie'), { waitUntil: 'networkidle' });
  check('deep link: menu route opens after a direct visit', menu.url().includes('/menu/rolls/klassicheskie'), menu.url());
  check('deep link: menu page renders', (await menu.title()).includes('Меню'), await menu.title());
  check('deep link: subcategory heading is visible', (await text(menu)).includes('Классические'));
  check('deep link: menu items are rendered', (await menu.locator('button[aria-label^="Добавить"]').count()) > 0);

  const privacy = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await privacy.goto(url('privacy#photo-credits'), { waitUntil: 'networkidle' });
  await privacy.waitForTimeout(500);
  const hashTop = await privacy.evaluate(() => {
    const section = document.querySelector('#photo-credits');
    return section ? Math.round(section.getBoundingClientRect().top) : null;
  });
  check('hash link: #photo-credits exists', hashTop !== null);
  check('hash link: #photo-credits is scrolled into view', hashTop !== null && Math.abs(hashTop) <= 120, `top ${hashTop} px`);

  const admin = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await admin.goto(url('admin'), { waitUntil: 'networkidle' });
  const adminText = await text(admin);
  check('admin: demo notice is visible', adminText.toLowerCase().includes('демо-админка'), adminText.slice(0, 120));

  const checkout = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await checkout.goto(url('menu/sushi'), { waitUntil: 'networkidle' });
  const addChuka = checkout.getByRole('button', { name: 'Добавить «Чука салат» в корзину' });
  await addChuka.click();
  await addChuka.click();
  await checkout.getByRole('link', { name: /Корзина/u }).click();
  await checkout.getByRole('heading', { level: 1, name: 'Корзина' }).waitFor();
  const cartText = await text(checkout);
  check('cart: free-delivery progress is visible', cartText.includes('Бесплатная доставка'));
  check('cart: no zone wording', !/зон/iu.test(cartText), cartText.slice(0, 120));
  await checkout.getByRole('link', { name: 'Перейти к оформлению' }).click();
  await checkout.getByRole('heading', { level: 1, name: 'Оформление' }).waitFor();
  const checkoutText = await text(checkout);
  check(
    'checkout: no zone picker',
    (await checkout.locator('select').count()) === 0 && !/Зона доставки/iu.test(checkoutText),
  );
  const checkoutDelivery = await checkout
    .locator('section[aria-label="Итог заказа"] dl > div')
    .nth(1)
    .innerText();
  check('checkout: fixed 50 ₽ city delivery', checkoutDelivery.includes('50 ₽'), checkoutDelivery);
  await checkout.getByLabel('Имя').fill('Анна');
  await checkout.getByLabel('Телефон').fill('+7 906 403-28-68');
  await checkout.getByLabel('Адрес доставки').fill('ул. Ленина, 1');
  await checkout.getByRole('checkbox', { name: /политик/u }).check();
  await checkout.getByRole('button', { name: 'Оформить заказ' }).click();
  await checkout.getByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }).waitFor();
  const orderText = await text(checkout);
  check('order: no zone row', !/Зона доставки/iu.test(orderText));
  const orderDelivery = await checkout
    .locator('section[aria-label="Итог заказа"] dl > div')
    .nth(1)
    .innerText();
  check('order: keeps the 50 ₽ delivery row', orderDelivery.includes('50 ₽'), orderDelivery);

  const missing = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await missing.goto(url('definitely-missing-page'), { waitUntil: 'networkidle' });
  check('404: unknown route shows the explanation', (await text(missing)).includes('Страница не найдена'));
} finally {
  await browser.close();
}

if (failures.length > 0) {
  console.error(`accept: ${failures.length} check(s) failed`);
  process.exit(1);
}

console.log('accept: all checks passed');
