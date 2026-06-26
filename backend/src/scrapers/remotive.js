import fetch from 'node-fetch';
import { SCRAPER_CONFIG } from '../config/scraper.config.js';

const config = SCRAPER_CONFIG.remotive;

export async function scrapeRemotive() {
  const res = await fetch(config.url);

  if (!res.ok) {
    throw new Error(`Remotive API returned ${res.status}: ${res.statusText}`);
  }

  const data = await res.json();
  const listings = data.jobs ?? [];

  if (listings.length === 0) {
    throw new Error('ZERO_RESULTS:remotive');
  }

  if (listings.length < config.expectedMin) {
    // Return listings but flag as degraded in the worker
    return { jobs: normalize(listings), degraded: true };
  }

  return { jobs: normalize(listings), degraded: false };
}

function normalize(listings) {
  return listings.map(job => ({
    source:          'remotive',
    title:           job.title?.trim() ?? '',
    company:         job.company_name?.trim() ?? '',
    companyWebsite:  job.company_logo_url ?? null,
    description:     job.description ?? '',
    location:        job.candidate_required_location ?? 'remote',
    jobType:         normalizeJobType(job.job_type),
    experienceLevel: null, // Remotive API doesn't expose this field
    url:             job.url ?? '',
    postedAt:        job.publication_date ? new Date(job.publication_date) : null,
  })).filter(j => j.url && j.title);
}

function normalizeJobType(raw) {
  if (!raw) return 'unknown';
  const lower = raw.toLowerCase();
  if (lower.includes('full')) return 'full-time';
  if (lower.includes('part')) return 'part-time';
  if (lower.includes('contract')) return 'contract';
  if (lower.includes('freelance')) return 'freelance';
  return raw.toLowerCase();
}
