import fetch from 'node-fetch';
import { SCRAPER_CONFIG } from '../config/scraper.config.js';

const config = SCRAPER_CONFIG.remoteok;

export async function scrapeRemoteOK() {
  const res = await fetch(config.url, {
    headers: {
      // RemoteOK asks for a User-Agent — be honest about what we are
      'User-Agent': 'dev-hiring-board/1.0 (job aggregator, contact: your@email.com)',
    },
  });

  if (!res.ok) {
    throw new Error(`RemoteOK API returned ${res.status}: ${res.statusText}`);
  }

  const data = await res.json();

  // First element is always a metadata object, not a job — skip it
  const listings = data.slice(1).filter(item => item.id && item.position);

  if (listings.length === 0) {
    throw new Error('ZERO_RESULTS:remoteok');
  }

  if (listings.length < config.expectedMin) {
    return { jobs: normalize(listings), degraded: true };
  }

  return { jobs: normalize(listings), degraded: false };
}

function normalize(listings) {
  return listings.map(job => ({
    source:          'remoteok',
    title:           job.position?.trim() ?? '',
    company:         job.company?.trim() ?? '',
    companyWebsite:  job.company_logo ?? null,
    description:     job.description ?? '',
    location:        job.location || 'remote',
    jobType:         'full-time', // RemoteOK is primarily full-time remote
    experienceLevel: null,
    url:             job.url ?? `https://remoteok.com/remote-jobs/${job.slug}`,
    postedAt:        job.date ? new Date(job.date) : null,
  })).filter(j => j.url && j.title);
}
