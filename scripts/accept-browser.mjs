// Smoke acceptance of the built demo in a real browser: things jsdom cannot check.
// With no argument it starts `vite preview` for the local `dist/` on a free port, so two
// worktrees never share a server. With a URL it checks that server and refuses a build
// that differs from the local `dist/`.
import { execFileSync, spawn } from 'node:child_process';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:net';
import { resolve } from 'node:path';

import { chromium } from 'playwright-core';

const explicitUrl = process.argv[2] ?? null;
const BUILD_DIR = resolve(process.cwd(), 'dist');
const LOOPBACK = new Set(['127.0.0.1', 'localhost', '::1', '[::1]']);
const ASSET_REF = /<(?:script|link)\b[^>]*?\b(?:src|href)="([^"]*\/assets\/[^"]+)"/gi;

function assetPaths(html) {
  return [...html.matchAll(ASSET_REF)].map((match) => match[1]).sort();
}

async function freePort() {
  const server = createServer();
  await new Promise((done, fail) => server.once('error', fail).listen(0, '127.0.0.1', done));
  const { port } = server.address();
  await new Promise((done) => server.close(done));
  return port;
}

async function waitForPreview(target, child, log) {
  for (let attempt = 0; attempt < 100; attempt += 1) {
    if (child.exitCode !== null) break;
    try {
      const response = await fetch(target, { signal: AbortSignal.timeout(1000) });
      if (response.ok) return;
    } catch {}
    await new Promise((done) => setTimeout(done, 100));
  }
  throw new Error(`vite preview did not answer on ${target}; run \`npm run build\` first\n${log.join('')}`);
}

/** Starts the local preview and returns its URL plus a stop function. */
async function startPreview() {
  const port = await freePort();
  const child = spawn(
    process.execPath,
    [
      resolve('node_modules/vite/bin/vite.js'),
      'preview',
      '--host',
      '127.0.0.1',
      '--port',
      String(port),
      '--strictPort',
    ],
    { stdio: ['ignore', 'pipe', 'pipe'], env: process.env },
  );
  const log = [];
  child.stdout.on('data', (chunk) => log.push(String(chunk)));
  child.stderr.on('data', (chunk) => log.push(String(chunk)));
  const target = `http://127.0.0.1:${port}/sakura-demo/`;
  const stop = () => {
    if (child.exitCode === null) child.kill('SIGTERM');
  };
  try {
    await waitForPreview(target, child, log);
  } catch (error) {
    stop();
    throw error;
  }
  return { target, stop };
}

/** Fails when the addressed server serves a build other than the local `dist/`. */
async function assertLocalBuild(target) {
  let local;
  try {
    local = assetPaths(await readFile(resolve(BUILD_DIR, 'index.html'), 'utf8'));
  } catch {
    throw new Error(`no ${BUILD_DIR}/index.html: run \`npm run build\` first`);
  }
  const served = assetPaths(await (await fetch(target)).text());
  const same =
    served.length > 0 &&
    served.length === local.length &&
    served.every((asset, index) => asset === local[index]);
  if (!same) {
    const show = (assets) => assets.join(', ') || 'none';
    throw new Error(
      `${target} serves another build: local ${show(local)}, served ${show(served)}; ` +
        'start the preview from this worktree',
    );
  }
}

let preview = null;
let baseUrl;
try {
  if (explicitUrl === null) preview = await startPreview();
  baseUrl = new URL(explicitUrl ?? preview.target);
  if (!baseUrl.pathname.endsWith('/')) baseUrl.pathname += '/';
  if (LOOPBACK.has(baseUrl.hostname)) await assertLocalBuild(baseUrl.href);
} catch (error) {
  preview?.stop();
  console.error(`accept: ${error.message}`);
  process.exit(1);
}
const url = (path) => new URL(path, baseUrl).href;
process.on('SIGINT', () => {
  preview?.stop();
  process.exit(130);
});
process.on('exit', () => preview?.stop());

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

/** Viewport widths from the brief: the phone, the tablet and the desktop. */
const WIDTHS = [
  { width: 360, height: 800 },
  { width: 768, height: 900 },
  { width: 1280, height: 900 },
];

function sameRow(...boxes) {
  if (boxes.some((box) => box === null)) return false;

  const centers = boxes.map((box) => box.y + box.height / 2);
  return Math.max(...centers) - Math.min(...centers) <= 8;
}

async function rect(locator) {
  return locator.boundingBox();
}

/** Geometry of the "Телефон: +7 906 403-28-68" row on the order screen. */
async function phoneRow(page) {
  return page.evaluate(() => {
    const terms = [...document.querySelectorAll('dt')].filter(
      (term) => term.textContent?.trim() === 'Телефон:',
    );
    if (terms.length !== 1) return { count: terms.length, found: false };

    const term = terms[0];
    const row = term.parentElement;
    const phone = row?.querySelector('dd a');
    if (!row || !phone) return { count: 1, found: false };

    const phoneRange = document.createRange();
    phoneRange.selectNodeContents(phone);
    const termRange = document.createRange();
    termRange.selectNodeContents(term);

    return {
      count: 1,
      found: true,
      lines: [...phoneRange.getClientRects()].length,
      topDelta: Math.round(
        Math.abs(termRange.getBoundingClientRect().top - phoneRange.getBoundingClientRect().top),
      ),
      rowHeight: Math.round(row.getBoundingClientRect().height),
      text: phone.textContent?.trim(),
    };
  });
}

function checkPhoneRow(label, info) {
  check(`${label}: the phone row has one formatted phone link`, info.found === true, JSON.stringify(info));
  check(
    `${label}: the phone label and the number share one line on a baseline`,
    info.lines === 1 && info.topDelta <= 2,
    JSON.stringify(info),
  );
  check(
    `${label}: the phone row does not wrap`,
    info.rowHeight <= 48 && info.text === '+7 906 403-28-68',
    JSON.stringify(info),
  );
}

const browser = await chromium.launch({ executablePath: browserPath, args: ['--no-sandbox'] });

try {
  console.log(`accept: ${baseUrl.href}`);

  for (const { width, height } of WIDTHS) {
    const page = await browser.newPage({ viewport: { width, height } });
    const prefix = `${width}px home`;

    await page.goto(baseUrl.href, { waitUntil: 'networkidle' });
    check(`${prefix}: title names the brand`, (await page.title()).includes('Сакура'), await page.title());
    check(`${prefix}: h1 is present`, (await page.locator('h1').count()) > 0);

    const homeText = await text(page);
    check(`${prefix}: demo strip shows the new text`, homeText.includes('Демо-версия сайта'));
    check(`${prefix}: the old demo strip text is gone`, !homeText.includes('Демонстрационный сайт'));
    check(`${prefix}: no horizontal overflow`, (await overflow(page)) <= 1, `overflow ${await overflow(page)} px`);

    const stickyContainer = page.locator('[data-slot="sticky-header"]');
    check(`${prefix}: demo strip and header share one sticky container`, (await stickyContainer.count()) === 1);

    if ((await stickyContainer.count()) === 1) {
      const style = await stickyContainer.evaluate((element) => {
        const computed = getComputedStyle(element);
        return {
          position: computed.position,
          top: computed.top,
          zIndex: computed.zIndex,
          background: computed.backgroundColor,
          backgroundImage: computed.backgroundImage,
          borderBottom: computed.borderBottomWidth,
          height: element.getBoundingClientRect().height,
        };
      });

      check(`${prefix}: the container is sticky at the top`, style.position === 'sticky' && style.top === '0px', JSON.stringify(style));
      check(`${prefix}: the container stays above the page content`, Number(style.zIndex) >= 50, style.zIndex);
      check(
        `${prefix}: the container owns the background and the bottom border`,
        (style.background !== 'rgba(0, 0, 0, 0)' || style.backgroundImage !== 'none') &&
          style.borderBottom !== '0px',
        `${style.background} / ${style.backgroundImage} / ${style.borderBottom}`,
      );
      check(`${prefix}: the sticky container has a positive height`, style.height > 0, `${style.height} px`);

      await page.evaluate(() => window.scrollTo(0, 1400));
      await page.waitForTimeout(150);
      const scrolledTop = await stickyContainer.evaluate((element) => Math.round(element.getBoundingClientRect().top));
      check(`${prefix}: header stays on screen after scrolling`, Math.abs(scrolledTop) <= 1, `top ${scrolledTop} px`);
      check(`${prefix}: no horizontal overflow after scrolling`, (await overflow(page)) <= 1, `overflow ${await overflow(page)} px`);

      const stickyHeightVariable = await page.evaluate(() =>
        getComputedStyle(document.documentElement).getPropertyValue('--sticky-header-height').trim(),
      );
      check(`${prefix}: the sticky header height is a CSS variable`, stickyHeightVariable !== '', stickyHeightVariable);
    }

    check(
      `${prefix}: three menu sections are rendered`,
      (await page.locator('#menu-sushi, #menu-rolls, #menu-sets').count()) === 3,
    );
    const cardCount = await page.locator('#menu button[aria-label$="₽"]').count();
    check(`${prefix}: all 143 menu cards are rendered`, cardCount === 143, String(cardCount));
    check(
      `${prefix}: the menu intro names only the item count`,
      homeText.includes('Суши, роллы и сеты — 143 позиции.') &&
        !homeText.includes('Цены, веса и состав'),
      homeText.match(/Суши, роллы и сеты[^\n]*/u)?.[0] ?? 'missing',
    );
    check(
      `${prefix}: only hero and three category banners keep photos`,
      (await page.locator('img').count()) === 4,
      String(await page.locator('img').count()),
    );
    const captionSize = await page
      .locator('#menu .item-visual span')
      .first()
      .evaluate((element) => getComputedStyle(element).fontSize);
    const expectedCaptionSize = width < 640 ? '13px' : '14px';
    check(
      `${prefix}: placeholder caption is ${expectedCaptionSize}`,
      captionSize === expectedCaptionSize,
      captionSize,
    );

    if ((await stickyContainer.count()) === 1) {
      const headerBox = await stickyContainer.boundingBox();
      const chipsTop = await page
        .getByRole('navigation', { name: 'Категории меню' })
        .evaluate((element) => Math.round(element.getBoundingClientRect().top));
      check(
        `${prefix}: menu chips stick below the header`,
        headerBox !== null && Math.abs(chipsTop - headerBox.height) <= 2,
        `chips top ${chipsTop}px, header ${headerBox === null ? 'missing' : `${headerBox.height}px`}`,
      );
    }

    const scrollMargin = await page.evaluate(() => {
      const probe = document.createElement('section');
      probe.id = 'menu-acceptance-probe';
      document.body.append(probe);
      const value = getComputedStyle(probe).scrollMarginTop;
      probe.remove();
      return value;
    });
    check(
      `${prefix}: menu anchors reserve the sticky header height`,
      Number.parseFloat(scrollMargin) > 0,
      scrollMargin,
    );

    const homeReviewCards = page.locator('ul[aria-label="Последние отзывы"] > li');
    const homeReviewCardCount = await homeReviewCards.count();
    const homeReviewStars = await page.getByRole('img', { name: /^Оценка/u }).count();
    check(
      `${prefix}: the three newest reviews are previewed with stars`,
      homeReviewCardCount === 3 &&
        homeReviewStars === 4 &&
        (await homeReviewCards.locator('[data-star-fill]').count()) > 0,
      JSON.stringify({ homeReviewCardCount, homeReviewStars }),
    );
    check(
      `${prefix}: the home aggregate says 4,3 of 5 by 51 reviews`,
      /4,3 из 5\s*·\s*51 отзыв/u.test(homeText),
      homeText.match(/4,3 из 5[^\n]*/u)?.[0] ?? 'missing',
    );
    check(
      `${prefix}: the home preview has no review source or snapshot date`,
      !/sakurakam|снимок|27\.11\.2026/iu.test(homeText),
    );

    const header = page.getByRole('banner');
    const brand = header.getByRole('link', { name: 'Сакура', exact: true });
    const call = header.getByRole('link', { name: 'Позвонить' });
    const cart = header.getByRole('link', { name: /Корзина/ });
    const nav = header.getByRole('navigation', { name: 'Основная навигация' });

    if (width === 360) {
      const brandBox = await rect(brand);
      const callBox = await rect(call);
      const cartBox = await rect(cart);
      const navBox = await rect(nav);

      check(
        `${prefix}: brand, call and cart share one row`,
        sameRow(brandBox, callBox, cartBox),
        JSON.stringify({ brandBox, callBox, cartBox }),
      );
      check(
        `${prefix}: navigation is a visible row below them`,
        navBox !== null &&
          navBox.height >= 40 &&
          brandBox !== null &&
          navBox.y >= brandBox.y + brandBox.height - 2 &&
          navBox.y + navBox.height <= height,
        JSON.stringify(navBox),
      );
      const navLinks = await nav.getByRole('link').all();
      const navLabels = await Promise.all(navLinks.map((link) => link.innerText()));
      const aboutHref = navLinks[2] === undefined ? null : await navLinks[2].getAttribute('href');
      const aboutPath = aboutHref === null ? null : new URL(aboutHref, baseUrl).pathname;
      check(
        `${prefix}: all three navigation links are visible`,
        navLinks.length === 3,
        String(navLinks.length),
      );
      check(
        `${prefix}: navigation is exactly Меню, Отзывы, О нас and about leads to /info`,
        JSON.stringify(navLabels) === JSON.stringify(['Меню', 'Отзывы', 'О нас']) &&
          aboutPath === new URL(url('info')).pathname,
        JSON.stringify({ navLabels, aboutHref, aboutPath }),
      );
    } else {
      const brandBox = await rect(brand);
      const callBox = await rect(call);
      const cartBox = await rect(cart);
      const navBox = await rect(nav);

      check(
        `${prefix}: brand, navigation and actions fit on one row`,
        sameRow(brandBox, callBox, cartBox, navBox),
        JSON.stringify({ brandBox, callBox, cartBox, navBox }),
      );

      const iconBox = await brand.locator('svg').first().boundingBox();
      const wordBottom = await brand.locator('span').first().evaluate((element) => {
        const range = document.createRange();
        range.selectNodeContents(element);
        return range.getBoundingClientRect().bottom;
      });
      const navBottoms = await nav.locator('a').evaluateAll((links) =>
        links.map((link) => {
          const range = document.createRange();
          range.selectNodeContents(link);
          return range.getBoundingClientRect().bottom;
        }),
      );
      check(
        `${prefix}: nav labels sit on the wordmark's bottom line`,
        iconBox !== null &&
          navBottoms.length === 3 &&
          navBottoms.every((bottom) => bottom <= wordBottom + 1 && bottom >= wordBottom - 3),
        JSON.stringify({ wordBottom, navBottoms }),
      );

      if (width === 1280) {
        await page.emulateMedia({ reducedMotion: 'reduce' });
        await page.evaluate(() => window.scrollTo(0, 4000));
        await header.getByRole('link', { name: 'Меню' }).click();
        await page.waitForTimeout(200);
        const firstMenuTop = await page
          .locator('#menu')
          .evaluate((element) => Math.round(element.getBoundingClientRect().top));
        await page.evaluate(() => window.scrollTo(0, 5000));
        await header.getByRole('link', { name: 'Меню' }).click();
        await page.waitForTimeout(200);
        const secondMenuTop = await page
          .locator('#menu')
          .evaluate((element) => Math.round(element.getBoundingClientRect().top));
        const stickyHeight = await stickyContainer.evaluate((element) =>
          Math.round(element.getBoundingClientRect().height),
        );
        check(
          `${prefix}: a repeated click on the same anchor scrolls back to it`,
          Math.abs(firstMenuTop - stickyHeight) <= 8 && Math.abs(secondMenuTop - stickyHeight) <= 8,
          JSON.stringify({ firstMenuTop, secondMenuTop, stickyHeight }),
        );
      }
    }

    await page.close();
  }

  const footerPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await footerPage.goto(baseUrl.href, { waitUntil: 'networkidle' });
  const footer = footerPage.locator('footer');
  const footerText = await footer.innerText();
  const demoNote = 'Демонстрационная версия, не официальный сайт. Заказы в демо не принимаются и никуда не отправляются.';
  check('footer: full demo note is visible', footerText.includes(demoNote), footerText.slice(0, 160));

  const noteBox = await footer.getByText(demoNote, { exact: true }).boundingBox();
  const adminBox = await footer.getByRole('link', { name: 'Демо-админка' }).boundingBox();
  check(
    'footer: demo admin link sits under the demo note',
    noteBox !== null && adminBox !== null && adminBox.y >= noteBox.y + noteBox.height - 2,
    JSON.stringify({ noteBox, adminBox }),
  );

  const footerColumns = footer.locator(':scope > div > *');
  const footerColumnCount = await footerColumns.count();
  check('footer: the three columns are preserved', footerColumnCount === 3, String(footerColumnCount));

  const sectionsNav = footer.getByRole('navigation', { name: 'Навигация в подвале' });
  const sectionLinks = sectionsNav.getByRole('link');
  const sectionLabels = await sectionLinks.allInnerTexts();
  check(
    'footer: the sections column is exactly Меню, Отзывы, О нас',
    JSON.stringify(sectionLabels) === JSON.stringify(['Меню', 'Отзывы', 'О нас']),
    JSON.stringify(sectionLabels),
  );

  const documentsNav = footer.getByRole('navigation', { name: 'Документы сайта' });
  const documentLinks = documentsNav.getByRole('link');
  const documentLabels = await documentLinks.allInnerTexts();
  const documentHrefs = await documentLinks.evaluateAll((links) =>
    links.map((link) => link.getAttribute('href')),
  );
  const documentUrls = documentHrefs.map((href) => (href === null ? null : new URL(href, baseUrl).href));
  check(
    'footer: service links form their own documents navigation with the right targets',
    (await documentLinks.count()) === 2 &&
      JSON.stringify(documentLabels) ===
        JSON.stringify(['Политика конфиденциальности', 'Атрибуции фотографий']) &&
      JSON.stringify(documentUrls) === JSON.stringify([url('privacy'), url('privacy#photo-credits')]),
    JSON.stringify({ documentLabels, documentUrls }),
  );
  check(
    'footer: the sections navigation carries no service links',
    (await sectionsNav
      .getByRole('link', { name: /Политика конфиденциальности|Атрибуции фотографий/u })
      .count()) === 0,
  );

  const documentsNavBox = await documentsNav.boundingBox();
  const sectionsNavBox = await sectionsNav.boundingBox();
  const brandColumnDocuments = await footerColumns
    .first()
    .getByRole('navigation', { name: 'Документы сайта' })
    .count();
  check(
    'footer: the documents navigation sits in the brand column under the demo admin link',
    brandColumnDocuments === 1 &&
      noteBox !== null &&
      adminBox !== null &&
      documentsNavBox !== null &&
      documentsNavBox.y >= adminBox.y + adminBox.height - 2 &&
      sectionsNavBox !== null &&
      sectionsNavBox.x > documentsNavBox.x,
    JSON.stringify({ brandColumnDocuments, adminBox, documentsNavBox, sectionsNavBox }),
  );

  check(
    'footer: no menu snapshot date, map address link or demo column',
    !/Дата снимка меню|27\.11\.2026/u.test(footerText) &&
      !footerText.includes('Адрес на карте') &&
      !/^\s*Демо\s*$/mu.test(footerText),
    footerText.slice(0, 240),
  );

  // The map is lazy: a home-page visit must not reach the tile host or load the
  // maplibre chunk. Only /info may pay for the library and the tiles.
  const homeNetwork = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const homeTileRequests = [];
  const homeScripts = [];
  homeNetwork.on('request', (request) => {
    const requestUrl = request.url();
    if (requestUrl.includes('openfreemap.org')) homeTileRequests.push(requestUrl);
    if (requestUrl.endsWith('.js')) homeScripts.push(requestUrl);
  });
  await homeNetwork.goto(baseUrl.href, { waitUntil: 'networkidle' });
  check(
    'home: no requests to the tile host',
    homeTileRequests.length === 0,
    JSON.stringify(homeTileRequests.slice(0, 3)),
  );
  check(
    'home: the maplibre chunk is never loaded',
    !homeScripts.some((scriptUrl) => /maplibre/iu.test(scriptUrl)),
    JSON.stringify(homeScripts.filter((scriptUrl) => /maplibre/iu.test(scriptUrl))),
  );
  await homeNetwork.close();

  const infoPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  const infoScripts = [];
  infoPage.on('request', (request) => {
    if (request.url().endsWith('.js')) infoScripts.push(request.url());
  });
  await infoPage.goto(url('info'), { waitUntil: 'domcontentloaded' });
  await infoPage.getByRole('heading', { level: 1, name: 'О нас и контакты' }).waitFor();
  await infoPage.waitForSelector('[data-map-status="ready"], [data-map-status="fallback"]', { timeout: 15000 });
  check('info: title names the combined page', (await infoPage.title()).includes('О нас и контакты'), await infoPage.title());
  const infoText = await text(infoPage);
  check(
    'info: address, hours, phones and delivery terms are visible',
    infoText.includes('г. Камышин, ул. 5 МКР, д. 52а') &&
      infoText.includes('пн–вс 10:00–22:00') &&
      infoText.includes('+7 906 403-28-68') &&
      infoText.includes('Доставка по городу — 50 ₽, бесплатно от 900 ₽'),
  );
  check(
    'info: the address link is gone from the contact facts',
    !infoText.includes('Открыть адрес в Яндекс.Картах'),
    infoText.slice(0, 220),
  );
  const infoLeadLines = await infoPage.locator('main h1 + p').evaluate((element) => {
    const style = getComputedStyle(element);
    return Math.round(element.getBoundingClientRect().height / Number.parseFloat(style.lineHeight));
  });
  check('info: the lead fits one line on desktop', infoLeadLines === 1, String(infoLeadLines));
  const visibleMapHeading =
    (await infoPage.getByRole('heading', { name: 'Карта', exact: true }).count()) > 0;
  check('info: the visible «Карта» heading is gone', !visibleMapHeading);
  check(
    'info: the maplibre chunk is loaded lazily here',
    infoScripts.some((scriptUrl) => /maplibre/iu.test(scriptUrl)),
    JSON.stringify(infoScripts.filter((scriptUrl) => /maplibre/iu.test(scriptUrl))),
  );

  const infoStatus = await infoPage.locator('[data-testid="map-card"]').getAttribute('data-map-status');
  check(
    'info: the map block settles into the map or the fallback, never an empty box',
    infoStatus === 'ready' || infoStatus === 'fallback',
    String(infoStatus),
  );
  check(
    'info: no placeholder wording is left',
    !/временная заглушка/iu.test(infoText),
    infoText.slice(0, 160),
  );
  check(
    'info: the map attribution names OpenStreetMap',
    infoText.includes('© OpenStreetMap contributors'),
    infoText.slice(-180),
  );
  check('info: the map is not an iframe', (await infoPage.locator('iframe').count()) === 0);
  const infoMainBox = await infoPage.locator('main').boundingBox();
  const infoMapBox = await infoPage.locator('[data-testid="map-card"]').boundingBox();
  const infoMapCentered =
    infoMainBox !== null &&
    infoMapBox !== null &&
    Math.abs(
      infoMapBox.x - infoMainBox.x - (infoMainBox.x + infoMainBox.width - (infoMapBox.x + infoMapBox.width)),
    ) <= 2;
  check(
    'info: the map is wider than the old 2xl block and centred in the content',
    infoMapBox !== null && infoMapBox.width > 800 && infoMapCentered,
    JSON.stringify({ infoMainBox, infoMapBox }),
  );

  const infoMarkerCount = await infoPage.locator('.maplibregl-marker').count();
  const infoFallbackCount = await infoPage.locator('[data-testid="map-fallback"]').count();
  check(
    'info: the map shows one kitchen point or the fallback block',
    infoStatus === 'ready' ? infoMarkerCount === 1 : infoFallbackCount === 1,
    JSON.stringify({ infoStatus, infoMarkerCount, infoFallbackCount }),
  );

  let infoCard;
  let infoCardName;
  if (infoStatus === 'ready' && infoMarkerCount === 1) {
    await infoPage.locator('.maplibregl-marker').first().click();
    infoCard = infoPage.locator('.maplibregl-popup-content').first();
    await infoCard.waitFor({ timeout: 5000 });
    infoCardName = 'marker card';
  } else {
    infoCard = infoPage.locator('[data-testid="map-fallback"]').first();
    infoCardName = 'fallback';
  }

  const infoCardText = await infoCard.innerText();
  check(
    `info: the ${infoCardName} shows the brand, address and hours`,
    infoCardText.includes('Сакура') &&
      infoCardText.includes('г. Камышин, ул. 5 МКР, д. 52а') &&
      infoCardText.includes('пн–вс 10:00–22:00'),
    infoCardText.slice(0, 180),
  );
  const infoRoute = infoCard.getByRole('link', { name: 'Построить маршрут' });
  const infoRouteCount = await infoRoute.count();
  const infoRouteHref = infoRouteCount === 0 ? null : await infoRoute.first().getAttribute('href');
  const infoRouteTarget = infoRouteCount === 0 ? null : await infoRoute.first().getAttribute('target');
  check(
    `info: the ${infoCardName} route link opens Yandex Maps in a new tab`,
    infoRouteHref !== null && infoRouteHref.startsWith('https://yandex.ru/maps/') && infoRouteTarget === '_blank',
    JSON.stringify({ infoRouteHref, infoRouteTarget }),
  );
  check(
    'info: the fallback has no empty map rectangle',
    infoStatus === 'ready' || (await infoPage.locator('[data-testid="map"]').count()) === 0,
  );

  // Tile host blocked: the map must degrade to the address block within the
  // eight second budget, and the block must keep the route link.
  const offlineInfo = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await offlineInfo.route('https://tiles.openfreemap.org/**', (route) => route.abort());
  await offlineInfo.goto(url('info'), { waitUntil: 'domcontentloaded' });
  await offlineInfo.waitForSelector('[data-map-status="fallback"]', { timeout: 15000 });
  const offlineFallback = offlineInfo.locator('[data-testid="map-fallback"]');
  const offlineText = await offlineFallback.innerText();
  check(
    'info offline: the map degrades to the address fallback',
    /карта не загрузилась/iu.test(offlineText) && offlineText.includes('г. Камышин, ул. 5 МКР, д. 52а'),
    offlineText.slice(0, 160),
  );
  check(
    'info offline: the fallback keeps the hours and the Yandex route link',
    offlineText.includes('пн–вс 10:00–22:00') &&
      (await offlineFallback.getByRole('link', { name: 'Построить маршрут' }).count()) === 1,
  );
  check(
    'info offline: no empty map canvas is left behind',
    (await offlineInfo.locator('[data-testid="map"]').count()) === 0,
  );
  await offlineInfo.close();

  for (const legacy of ['about', 'contacts']) {
    const legacyPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
    await legacyPage.goto(url(legacy), { waitUntil: 'networkidle' });
    const legacyUrl = new URL(legacyPage.url());
    check(
      `redirect: /${legacy} lands on /info`,
      legacyUrl.pathname === new URL(url('info')).pathname,
      legacyPage.url(),
    );
    check(
      `redirect: /${legacy} shows the combined heading`,
      (await text(legacyPage)).includes('О нас и контакты'),
    );
    await legacyPage.close();
  }

  // Reviews: ten per page with side arrows, all 51 reachable, the aggregate and
  // the per-rating star tones, with no provenance label or snapshot date.
  const reviewsPage = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await reviewsPage.goto(url('reviews'), { waitUntil: 'networkidle' });
  await reviewsPage.getByRole('heading', { level: 1, name: 'Отзывы' }).waitFor();
  const reviewsText = await text(reviewsPage);
  const reviewCards = reviewsPage.locator('ul[aria-label="Список отзывов"] > li');
  const nextReviewsPage = reviewsPage.getByRole('button', { name: 'Следующая страница' });
  const previousReviewsPage = reviewsPage.getByRole('button', { name: 'Предыдущая страница' });
  const reviewCardCount = await reviewCards.count();
  check(
    'reviews: the first page renders ten cards',
    reviewCardCount === 10,
    String(reviewCardCount),
  );
  check(
    'reviews: the aggregate says 4,3 of 5 by 51 reviews',
    /4,3 из 5\s*·\s*51 отзыв/u.test(reviewsText),
    reviewsText.match(/4,3 из 5[^\n]*/u)?.[0] ?? 'missing',
  );
  check(
    'reviews: the aggregate shows five stars',
    (await reviewsPage.getByRole('img', { name: 'Оценка 4,3 из 5', exact: true }).count()) === 1,
  );
  const firstCardBox = await reviewCards.first().boundingBox();
  check(
    'reviews: one card per row is wider than the old two-column card',
    firstCardBox !== null && firstCardBox.width > 700,
    JSON.stringify(firstCardBox),
  );
  check(
    'reviews: the pager starts on page 1 of 6 with the previous arrow disabled',
    (await previousReviewsPage.isDisabled()) &&
      (await reviewsPage.getByText('Страница 1 из 6', { exact: true }).count()) === 1,
  );
  check(
    'reviews: the old verbatim lead is gone',
    !reviewsText.includes('51 отзыв гостей — текст, автор, дата и оценка сохранены дословно.'),
  );

  const ratingTotals = { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 };
  const starTones = new Set();
  let totalReviewCards = 0;
  for (let pageIndex = 0; pageIndex < 6; pageIndex += 1) {
    const expectedCount = pageIndex === 5 ? 1 : 10;
    const pageCards = await reviewCards.count();
    totalReviewCards += pageCards;
    check(
      `reviews: page ${pageIndex + 1} shows ${expectedCount} review card(s)`,
      pageCards === expectedCount,
      String(pageCards),
    );

    const pageStarCount = await reviewsPage.getByRole('img', { name: /^Оценка/u }).count();
    check(
      `reviews: page ${pageIndex + 1} shows stars on every card and the aggregate`,
      pageStarCount === pageCards + 1,
      String(pageStarCount),
    );

    for (const rating of [5, 4, 3, 2, 1]) {
      ratingTotals[rating] += await reviewsPage
        .getByRole('img', { name: `Оценка ${rating} из 5`, exact: true })
        .count();
    }

    const pageTones = await reviewsPage.locator('[data-star-fill]').evaluateAll((elements) =>
      elements.map((element) => getComputedStyle(element).color),
    );
    pageTones.forEach((tone) => starTones.add(tone));

    if (pageIndex < 5) {
      await nextReviewsPage.click();
    }
  }

  check(
    'reviews: all 51 cards are reachable through the pager',
    totalReviewCards === 51,
    String(totalReviewCards),
  );
  check(
    'reviews: stars match the 34/8/3/2/4 rating distribution',
    JSON.stringify([ratingTotals[5], ratingTotals[4], ratingTotals[3], ratingTotals[2], ratingTotals[1]]) ===
      JSON.stringify([34, 8, 3, 2, 4]),
    JSON.stringify(ratingTotals),
  );
  const expectedTones = [
    'rgb(255, 193, 7)',
    'rgb(255, 160, 0)',
    'rgb(245, 124, 0)',
    'rgb(229, 57, 53)',
    'rgb(198, 40, 40)',
  ];
  check(
    'reviews: each rating tone from the spec is used',
    starTones.size === expectedTones.length &&
      expectedTones.every((tone) => starTones.has(tone)),
    JSON.stringify([...starTones]),
  );
  check(
    'reviews: the pager ends on page 6 of 6 with the next arrow disabled',
    (await nextReviewsPage.isDisabled()) &&
      (await previousReviewsPage.isEnabled()) &&
      (await reviewsPage.getByText('Страница 6 из 6', { exact: true }).count()) === 1,
  );
  check(
    'reviews: no source, snapshot date or captured aggregate date',
    !/sakurakam|снимок|27\.11\.2026/iu.test(reviewsText),
    reviewsText.slice(0, 160),
  );

  const reviewsPhone = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await reviewsPhone.goto(url('reviews'), { waitUntil: 'networkidle' });
  check(
    'reviews: no horizontal overflow at 360px',
    (await overflow(reviewsPhone)) <= 1,
    `overflow ${await overflow(reviewsPhone)} px`,
  );

  // Cart controls on a phone: add gives a counter, a minus and the cart line;
  // the minus steps down and removes the line at one.
  const cardCart = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await cardCart.goto(baseUrl.href, { waitUntil: 'networkidle' });
  const chukaCardPhone = cardCart
    .locator('li')
    .filter({ has: cardCart.getByRole('button', { name: 'Чука салат, 170 г, 250 ₽' }) })
    .first();
  await chukaCardPhone.scrollIntoViewIfNeeded();

  const addChukaPhone = chukaCardPhone.getByRole('button', { name: 'Добавить «Чука салат» в корзину' });
  const removeChukaPhone = chukaCardPhone.getByRole('button', { name: 'Убрать одну «Чука салат» из корзины' });
  const increaseChukaPhone = chukaCardPhone.getByRole('button', { name: 'Увеличить количество «Чука салат»' });
  const badgePhone = chukaCardPhone.getByTestId('cart-badge');

  await addChukaPhone.click();
  check(
    '360px cart: + adds the item and the header announces it',
    (await cardCart.getByRole('status').innerText()).includes('В корзине 1 позиция'),
    await cardCart.getByRole('status').innerText(),
  );
  check('360px cart: the visual corner shows the counter', (await badgePhone.innerText()) === '1', await badgePhone.innerText());
  const removeBox = await removeChukaPhone.boundingBox();
  const increaseBox = await increaseChukaPhone.boundingBox();
  check(
    '360px cart: the minus appears above the plus',
    (await removeChukaPhone.count()) === 1 &&
      removeBox !== null &&
      increaseBox !== null &&
      Math.abs(removeBox.x - increaseBox.x) <= 1 &&
      removeBox.y + removeBox.height <= increaseBox.y + 1,
    JSON.stringify({ removeBox, increaseBox }),
  );
  const cartLineBox = await chukaCardPhone.getByText('В корзине: 1', { exact: true }).boundingBox();
  const priceBox = await chukaCardPhone.getByText('250 ₽', { exact: true }).boundingBox();
  const phoneCardBox = await chukaCardPhone.boundingBox();
  check(
    '360px cart: plus sits at the bottom right of the price in one lower corner',
    increaseBox !== null &&
      priceBox !== null &&
      phoneCardBox !== null &&
      increaseBox.x > priceBox.x &&
      increaseBox.y >= priceBox.y &&
      increaseBox.y + increaseBox.height >= phoneCardBox.y + phoneCardBox.height - 16,
    JSON.stringify({ increaseBox, priceBox, phoneCardBox }),
  );
  check(
    '360px cart: the cart line sits under the price on one line',
    (await chukaCardPhone.innerText()).includes('В корзине: 1') &&
      cartLineBox !== null &&
      priceBox !== null &&
      cartLineBox.y > priceBox.y &&
      cartLineBox.height <= 18,
    JSON.stringify({ cartLineBox, priceBox }),
  );

  const removeVisualBox = await removeChukaPhone.locator('span').first().boundingBox();
  check(
    '360px cart: controls keep 44 px hit targets with 36 px visuals',
    removeBox !== null &&
      increaseBox !== null &&
      removeVisualBox !== null &&
      removeBox.width === 44 &&
      removeBox.height === 44 &&
      increaseBox.width === 44 &&
      increaseBox.height === 44 &&
      removeVisualBox.width === 36 &&
      removeVisualBox.height === 36,
    JSON.stringify({ removeBox, increaseBox, removeVisualBox }),
  );

  const popAnimation = await badgePhone.evaluate((element) => getComputedStyle(element).animationName);
  check('360px cart: the counter pops in with a scale animation', popAnimation === 'cart-pop', popAnimation);

  await increaseChukaPhone.click();
  check(
    '360px cart: + increments the counter and the cart line',
    (await badgePhone.innerText()) === '2' && (await chukaCardPhone.innerText()).includes('В корзине: 2'),
    `${await badgePhone.innerText()} / ${(await chukaCardPhone.innerText()).slice(-40)}`,
  );

  await removeChukaPhone.click();
  check(
    '360px cart: − decrements the counter and the cart line',
    (await badgePhone.innerText()) === '1' && (await chukaCardPhone.innerText()).includes('В корзине: 1'),
    `${await badgePhone.innerText()} / ${(await chukaCardPhone.innerText()).slice(-40)}`,
  );

  await removeChukaPhone.click();
  check(
    '360px cart: − at one removes the line and the minus',
    (await badgePhone.count()) === 0 &&
      (await removeChukaPhone.count()) === 0 &&
      !(await chukaCardPhone.innerText()).includes('В корзине:') &&
      (await addChukaPhone.count()) === 1,
  );

  await cardCart.emulateMedia({ reducedMotion: 'reduce' });
  await addChukaPhone.click();
  const reducedAnimation = await badgePhone.evaluate((element) => getComputedStyle(element).animationName);
  check(
    '360px cart: reduced motion disables the counter animation',
    reducedAnimation === 'none',
    reducedAnimation,
  );

  const menu = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await menu.goto(url('menu/rolls/slozhnye'), { waitUntil: 'networkidle' });
  await menu.waitForTimeout(900);
  const deepLink = new URL(menu.url());
  check(
    'deep link: old menu route redirects to the home page',
    deepLink.pathname.replace(/\/+$/u, '') === baseUrl.pathname.replace(/\/+$/u, ''),
    menu.url(),
  );
  check('deep link: redirect sets the subcategory hash', deepLink.hash === '#menu-rolls-slozhnye', menu.url());
  check('deep link: home title is shown', (await menu.title()).includes('Главная'), await menu.title());
  check('deep link: 143 cards are rendered after the redirect', (await menu.locator('#menu button[aria-label$="₽"]').count()) === 143);

  const menuHeader = menu.locator('[data-slot="sticky-header"]');
  const menuHeaderHeight = await menuHeader.evaluate((element) => element.getBoundingClientRect().height);
  const menuChips = menu.getByRole('navigation', { name: 'Категории меню' });
  const menuChipsHeight = await menuChips.evaluate((element) => element.getBoundingClientRect().height);
  const anchorsStop = menuHeaderHeight + menuChipsHeight;
  const subHeadingTop = await menu
    .locator('#menu-rolls-slozhnye h4')
    .evaluate((element) => Math.round(element.getBoundingClientRect().top));
  check(
    'deep link: subcategory heading is scrolled below the sticky header and chips',
    subHeadingTop >= 0 && Math.abs(subHeadingTop - anchorsStop) <= 2,
    `heading top ${subHeadingTop}px, expected ${anchorsStop}px`,
  );

  await menu.getByRole('navigation', { name: 'Категории меню' }).getByRole('link', { name: 'Сеты' }).click();
  await menu.waitForTimeout(900);
  const chipLink = new URL(menu.url());
  check('menu chips: sets chip updates the hash', chipLink.hash === '#menu-sets', menu.url());
  const setsTop = await menu
    .locator('#menu-sets')
    .evaluate((element) => Math.round(element.getBoundingClientRect().top));
  check(
    'menu chips: sets section stops below the sticky header and chips',
    Math.abs(setsTop - anchorsStop) <= 2,
    `section top ${setsTop}px, expected ${anchorsStop}px`,
  );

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
  await checkout.getByRole('button', { name: 'Увеличить количество «Чука салат»' }).click();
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
  check(
    'checkout: cash payment says "Оплата наличными" and not the old wording',
    checkoutText.includes('Оплата наличными') && !checkoutText.includes('Оплата при получении'),
  );
  const checkoutDelivery = await checkout
    .locator('section[aria-label="Итог заказа"] dl > div')
    .nth(1)
    .innerText();
  check('checkout: fixed 50 ₽ city delivery', checkoutDelivery.includes('50 ₽'), checkoutDelivery);
  await checkout.getByLabel('Имя').fill('Анна');
  const checkoutPhone = checkout.getByLabel('Телефон');
  await checkoutPhone.fill('8 (906) 403-28-68');
  check(
    'checkout: a pasted phone is cleaned and masked',
    (await checkoutPhone.inputValue()) === '+7 (906) 403-28-68',
    await checkoutPhone.inputValue(),
  );
  await checkout.getByLabel('Адрес доставки').fill('1');
  await checkout.getByRole('checkbox', { name: /политик/u }).check();
  await checkout.getByRole('button', { name: 'Оформить заказ' }).click();
  await checkout.getByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }).waitFor();
  const orderText = await text(checkout);
  check('order: no zone row', !/Зона доставки/iu.test(orderText));
  check(
    'order: keeps the 50 ₽ delivery row',
    (await checkout
      .locator('section[aria-label="Итог заказа"] dl > div')
      .nth(1)
      .innerText()).includes('50 ₽'),
  );
  check(
    'order: cash payment says "Оплата наличными" and not the old wording',
    orderText.includes('Оплата наличными') && !orderText.includes('Оплата при получении'),
  );
  check(
    'order: accepts a single-character address',
    orderText.includes('Доставка по адресу: 1.'),
    orderText.slice(0, 160),
  );
  check(
    'labels: cart, checkout and order say "Сумма заказа" and never "Подытог"',
    [cartText, checkoutText, orderText].every(
      (screenText) => screenText.includes('Сумма заказа') && !screenText.includes('Подытог'),
    ),
  );
  checkPhoneRow('order 1280px', await phoneRow(checkout));

  const narrow = await browser.newPage({ viewport: { width: 360, height: 800 } });
  await narrow.goto(url('menu/sushi'), { waitUntil: 'networkidle' });
  await narrow.getByRole('button', { name: 'Добавить «Чука салат» в корзину' }).click();
  await narrow.getByRole('button', { name: 'Увеличить количество «Чука салат»' }).click();
  await narrow.getByRole('link', { name: /Корзина/u }).click();
  await narrow.getByRole('heading', { level: 1, name: 'Корзина' }).waitFor();
  await narrow.getByRole('link', { name: 'Перейти к оформлению' }).click();
  await narrow.getByRole('heading', { level: 1, name: 'Оформление' }).waitFor();
  await narrow.getByLabel('Имя').fill('Анна');
  const narrowPhone = narrow.getByLabel('Телефон');
  await narrowPhone.fill('');
  await narrowPhone.pressSequentially('89064032868', { delay: 10 });
  check(
    'checkout 360px: typed digits are masked',
    (await narrowPhone.inputValue()) === '+7 (906) 403-28-68',
    await narrowPhone.inputValue(),
  );
  await narrow.getByLabel('Адрес доставки').fill('1');
  await narrow.getByRole('checkbox', { name: /политик/u }).check();
  await narrow.getByRole('button', { name: 'Оформить заказ' }).click();
  await narrow.getByRole('heading', { level: 1, name: 'Демо-заказ D-1042' }).waitFor();
  const narrowText = await text(narrow);
  check(
    'order 360px: cash payment says "Оплата наличными"',
    narrowText.includes('Оплата наличными') && !narrowText.includes('Оплата при получении'),
  );
  check(
    'order 360px: accepts a single-character address',
    narrowText.includes('Доставка по адресу: 1.'),
    narrowText.slice(0, 160),
  );
  checkPhoneRow('order 360px', await phoneRow(narrow));

  const missing = await browser.newPage({ viewport: { width: 1280, height: 900 } });
  await missing.goto(url('definitely-missing-page'), { waitUntil: 'networkidle' });
  check('404: unknown route shows the explanation', (await text(missing)).includes('Страница не найдена'));
} finally {
  await browser.close();
  preview?.stop();
}

if (failures.length > 0) {
  console.error(`accept: ${failures.length} check(s) failed`);
  process.exit(1);
}

console.log('accept: all checks passed');
