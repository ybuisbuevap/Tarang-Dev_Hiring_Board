// scraper.config.js
// This is the single maintenance surface for all scraper sources.
// When a source changes its DOM or API, update only this file.
//
// Fields:
//   type            — 'api' | 'rss' | 'puppeteer' (explicit, no silent defaults)
//   url             — target URL or API endpoint
//   sanitySelector  — (puppeteer only) structural element that must exist before extraction
//                     must be a container element present on every listing, never a data field
//   expectedMin     — minimum jobs expected per run; below this = 'degraded'
//   interval        — BullMQ repeatable job schedule (ms or cron string)

export const SCRAPER_CONFIG = {
  remotive: {
    type: 'api',
    url: 'https://remotive.com/api/remote-jobs?category=software-dev',
    expectedMin: 40,
    interval: '2h',
  },

  weworkremotely: {
    type: 'rss',
    url: 'https://weworkremotely.com/remote-jobs.rss',
    expectedMin: 10,
    interval: '30m',
  },

  wellfound: {
    type: 'puppeteer',
    url: 'https://wellfound.com/jobs',
    // NOTE: Wellfound deploys Cloudflare Turnstile as of June 2026.
    // puppeteer-extra + stealth plugin is wired in and patches fingerprints,
    // but cannot bypass Turnstile's interactive CAPTCHA challenge.
    // Production solution: Browserless/ScrapingBee (paid) or authenticated session cookies.
    // Kept in config to demonstrate the scraper architecture; currently non-functional.
    //
    // Selector note: 'styles_jobLink__US40J' is a CSS-module hash — it regenerates on
    // Wellfound's next build. Don't invest time maintaining it while Turnstile is active.
    //
    // Taxonomy note: Turnstile blocks surface as 'dom_structure_changed' because the
    // CAPTCHA challenge page also fails the sanity selector check. This is a known
    // misdiagnosis — the real cause is CAPTCHA, not a DOM restructure. A precise taxonomy
    // would add a 'captcha_blocked' status; deferred since this scraper is non-functional.
    sanitySelector: 'a.styles_jobLink__US40J',
    expectedMin: 15,
    interval: '6h',
  },

  remoteok: {
    type: 'api',
    // Public JSON endpoint — no auth required, explicitly open for consumption
    // First element in response array is metadata, rest are job listings
    url: 'https://remoteok.com/api',
    expectedMin: 20,
    interval: '3h',
  },
};

export const SCRAPER_SOURCES = Object.keys(SCRAPER_CONFIG);