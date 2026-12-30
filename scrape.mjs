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
    const response = await page.goto(URL, { waitUntil: 'networkidle', timeout: 60000 });
    console.log(`[DEBUG] HTTP Status: ${response?.status()}`);

    // 1. Пробуємо забрати зі змінної window.DisconSchedule.fact
    let fact = await page
      .evaluate(() => (window.DisconSchedule && window.DisconSchedule.fact) || null)
      .catch(() => null);

    // 2. Якщо порожньо — вирізаємо рядок DisconSchedule.fact = {...} без вимоги ";" в кінці
    if (!fact) {
      const html = await page.content();
      const match = html.match(/DisconSchedule\.fact\s*=\s*(\{[^\r\n<]+?\})\s*(?:;|[\r\n<])/);
      if (match && match[1]) {
        fact = JSON.parse(match[1]);
      }
    }

    if (!fact) {
      const html = await page.content();
      fs.writeFileSync('debug-page.html', html, 'utf8');
      throw new Error('DisconSchedule.fact не знайдено. Збережено debug-page.html');
    }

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
  console.error('[ERROR]', err.message);
  process.exit(1);
});
