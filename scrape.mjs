import { chromium } from 'playwright';
import fs from 'fs';

const URL = 'https://www.dtek-oem.com.ua/ua/shutdowns';
const OUT_FILE = 'dtek-fact.json';

async function main() {
  const browser = await chromium.launch({
    headless: true,
    args: ['--disable-blink-features=AutomationControlled'],
  });
  const context = await browser.newContext({
    locale: 'uk-UA',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
  });
  const page = await context.newPage();

  await page.addInitScript(() => {
    Object.defineProperty(navigator, 'webdriver', { get: () => undefined });
  });

  try {
    const response = await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });
    console.log(`[DEBUG] HTTP Status: ${response?.status()}`);
    console.log(`[DEBUG] Final URL: ${page.url()}`);

    await page.waitForFunction(
      () => typeof window.DisconSchedule !== 'undefined' && window.DisconSchedule.fact,
      { timeout: 45000 }
    );

    const fact = await page.evaluate(() => window.DisconSchedule.fact);
    const payload = {
      fetchedAt: new Date().toISOString(),
      fact,
    };

    fs.writeFileSync(OUT_FILE, JSON.stringify(payload, null, 2), 'utf8');
    console.log(`[OK] Збережено ${OUT_FILE}, update: ${fact.update || '—'}`);
  } catch (err) {
    const html = await page.content().catch(() => '');
    console.error(`[DEBUG] HTML (first 500 chars):\n${html.slice(0, 500)}`);
    throw err;
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[ERROR]', err);
  process.exit(1);
});
