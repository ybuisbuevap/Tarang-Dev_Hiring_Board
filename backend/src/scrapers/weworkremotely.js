import Parser from 'rss-parser';
import { SCRAPER_CONFIG } from '../config/scraper.config.js';

const config = SCRAPER_CONFIG.weworkremotely;
const parser = new Parser();

export async function scrapeWeWorkRemotely() {
  const feed = await parser.parseURL(config.url);
  const listings = feed.items ?? [];

  if (listings.length === 0) {
    throw new Error('ZERO_RESULTS:weworkremotely');
  }

  if (listings.length < config.expectedMin) {
    return { jobs: normalize(listings), degraded: true };
  }

  return { jobs: normalize(listings), degraded: false };
}

function normalize(listings) {
  return listings.map(item => {
    // WWR RSS title format: "Company: Job Title"
    const titleParts = item.title?.split(':') ?? [];
    const company = titleParts.length > 1
      ? titleParts[0].trim()
      : 'Unknown';
    const title = titleParts.length > 1
      ? titleParts.slice(1).join(':').trim()
      : item.title?.trim() ?? '';

    return {
      source:          'weworkremotely',
      title,
      company,
      companyWebsite:  null,
      description:     item.content ?? item.contentSnippet ?? '',
      location:        'remote',
      jobType:         'full-time', // WWR is primarily full-time listings
      experienceLevel: null,
      url:             item.link ?? '',
      postedAt:        item.pubDate ? new Date(item.pubDate) : null,
    };
  }).filter(j => j.url && j.title);
}
