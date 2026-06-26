import puppeteer from 'puppeteer-extra';
import StealthPlugin from 'puppeteer-extra-plugin-stealth';
import { SCRAPER_CONFIG } from '../config/scraper.config.js';

puppeteer.use(StealthPlugin());

const config = SCRAPER_CONFIG.wellfound;

export async function scrapeWellfound() {
  const browser = await puppeteer.launch({
    executablePath: process.env.PUPPETEER_EXECUTABLE_PATH,
    headless: 'new',
    args: [
      '--no-sandbox',
      '--disable-setuid-sandbox',
      '--disable-dev-shm-usage',
    ],
  });

  const page = await browser.newPage();

  try {
    await page.setUserAgent(
      'Mozilla/5.0 (X11; Linux x86_64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/122.0.0.0 Safari/537.36'
    );

    await page.goto(config.url, {
      waitUntil: 'networkidle2',
      timeout: 30000,
    });

    // DOM sanity check — runs BEFORE extraction.
    // Checks for a structural element (card container), not a data field.
    // If this selector is missing, Wellfound has changed its DOM structure
    // and all downstream selectors are unreliable — fail fast.
    const sanityEl = await page.$(config.sanitySelector);
    if (!sanityEl) {
      throw new Error(`DOM_SANITY_FAIL:wellfound — selector "${config.sanitySelector}" not found`);
    }

    const listings = await page.evaluate(() => {
      const cards = document.querySelectorAll('[data-test="JobSearchCard"]');
      return Array.from(cards).map(card => ({
        title:    card.querySelector('[data-test="JobSearchCard-title"]')?.textContent?.trim() ?? '',
        company:  card.querySelector('[data-test="JobSearchCard-companyName"]')?.textContent?.trim() ?? '',
        location: card.querySelector('[data-test="JobSearchCard-location"]')?.textContent?.trim() ?? '',
        url:      card.querySelector('a[href]')?.href ?? '',
        jobType:  card.querySelector('[data-test="JobSearchCard-compensation"]')?.textContent?.trim() ?? '',
      }));
    });

    if (listings.length === 0) {
      throw new Error('ZERO_RESULTS:wellfound');
    }

    if (listings.length < config.expectedMin) {
      return { jobs: normalize(listings), degraded: true };
    }

    return { jobs: normalize(listings), degraded: false };

  } finally {
    await browser.close();
  }
}

function normalize(listings) {
  return listings.map(item => ({
    source:          'wellfound',
    title:           item.title,
    company:         item.company,
    companyWebsite:  null,
    description:     '',   // detail page scrape would be a separate job — v2
    location:        item.location || 'remote',
    jobType:         normalizeJobType(item.jobType),
    experienceLevel: null,
    url:             item.url,
    postedAt:        null, // Wellfound listing cards don't expose posted date
  })).filter(j => j.url && j.title);
}

function normalizeJobType(raw) {
  if (!raw) return 'unknown';
  const lower = raw.toLowerCase();
  if (lower.includes('full')) return 'full-time';
  if (lower.includes('part')) return 'part-time';
  if (lower.includes('contract')) return 'contract';
  return 'unknown';
}
