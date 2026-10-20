import assert from 'node:assert/strict';
import path from 'node:path';
import {fileURLToPath, pathToFileURL} from 'node:url';
import {createRequire} from 'node:module';

const require = createRequire(import.meta.url);
const {chromium} = require('playwright');
const root = fileURLToPath(new URL('..', import.meta.url));
const browser = await chromium.launch({headless: true, executablePath: 'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'});
const page = await browser.newPage({viewport: {width: 1484, height: 360}});

try {
  await page.goto(pathToFileURL(path.join(root, 'dashboard.html')).href, {waitUntil: 'domcontentloaded'});
  await page.waitForFunction(() => !!window.__dash);
  const box = selector => page.locator(selector).boundingBox();

  await page.locator('button[data-set="grain"][data-v="week"]').click();
  await page.waitForFunction(() => document.querySelector('#selAt')?.options[0]?.textContent?.includes('주차'));
  await page.locator('#selAt').selectOption({index: 2});
  await page.locator('#selAt').evaluate(el => {
    el.options[0].textContent = '최근 · 10월 4주차 (10/19~10/19)';
    el.selectedOptions[0].textContent = '10월 4주차 (10/19~10/19)';
  });
  await page.locator('#filtSum').evaluate(el => {
    el.textContent = '회원구분 전체 · 채널 전체 · BPU 전체 · 상품군 전체 · 조직 카테고리 전체';
  });

  for (const width of [1484, 1366, 1024]) {
    await page.setViewportSize({width, height: 360});
    const [controls, firstControl, comparisonYear] = await Promise.all([
      box('.period-controls'), box('.period-controls > :first-child'), box('#fCmpY'),
    ]);
    assert.ok(controls && firstControl && comparisonYear, `period controls must be visible at ${width}px`);
    assert.ok(Math.abs(comparisonYear.y - firstControl.y) < 8,
      `comparison year must stay on the period controls row at ${width}px`);
    assert.ok(controls.height <= 40, `period controls must remain a single row at ${width}px`);
  }

  await page.setViewportSize({width: 1484, height: 360});
  for (const grain of ['month', 'day']) {
    await page.locator(`button[data-set="grain"][data-v="${grain}"]`).click();
    const [firstControl, comparisonYear] = await Promise.all([
      box('.period-controls > :first-child'), box('#fCmpY'),
    ]);
    assert.ok(firstControl && comparisonYear, `${grain} controls must be visible`);
    assert.ok(Math.abs(comparisonYear.y - firstControl.y) < 8,
      `comparison year must stay on the ${grain} controls row`);
  }
} finally {
  await browser.close();
}

console.log('OK: comparison year stays on the period controls row');
