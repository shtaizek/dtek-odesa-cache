import { chromium } from 'playwright';
import fs from 'fs';

const URL = 'https://www.dtek-oem.com.ua/ua/shutdowns';
const OUT_FILE = 'dtek-fact.json';

async function main() {
  const browser = await chromium.launch({ headless: true });
  const context = await browser.newContext({
    locale: 'uk-UA',
    userAgent:
      'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/134.0.0.0 Safari/537.36',
  });
  const page = await context.newPage();

  try {
    await page.goto(URL, { waitUntil: 'domcontentloaded', timeout: 60000 });

    // Чекаємо, поки Incapsula пропустить і на сторінці з'явиться DisconSchedule.fact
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
  } finally {
    await browser.close();
  }
}

main().catch((err) => {
  console.error('[ERROR]', err);
  process.exit(1);
});
