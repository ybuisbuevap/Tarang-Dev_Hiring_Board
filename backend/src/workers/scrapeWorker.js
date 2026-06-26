import { Worker, Queue } from 'bullmq';
import IORedis from 'ioredis';
import { SCRAPER_CONFIG, SCRAPER_SOURCES } from '../config/scraper.config.js';
import { scrapeRemotive } from '../scrapers/remotive.js';
import { scrapeWeWorkRemotely } from '../scrapers/weworkremotely.js';
import { scrapeWellfound } from '../scrapers/wellfound.js';
import { scrapeRemoteOK } from '../scrapers/remoteok.js';
import { insertNormalizedJob } from '../db/jobs.js';
import {
  STATUS,
  insertScrapeLog,
  updateScrapeLog,
  resolveFinalStatus,
  shouldNotify,
} from '../db/scrapeLogs.js';

const connection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null,
});

export const scrapeQueue = new Queue('scrape', { connection });

// Dispatch by source name — each source has its own scraper function.
// Adding a new source = add entry to SCRAPER_CONFIG + add case here.
async function runScrape(source) {
  switch (source) {
    case 'remotive':       return scrapeRemotive();
    case 'weworkremotely': return scrapeWeWorkRemotely();
    case 'wellfound':      return scrapeWellfound();
    case 'remoteok':       return scrapeRemoteOK();
    default:
      throw new Error(`No scraper registered for source: "${source}"`);
  }
}

async function sendAlert(source, status) {
  // Pluggable alert destination — log to console for now.
  // In production: send to a webhook, email, or Slack.
  console.warn(`[ALERT] Source "${source}" escalated to ${status}`);
}

export function startWorker() {
  const worker = new Worker(
    'scrape',
    async (job) => {
      const source = job.data.source;
      const startedAt = new Date();

      console.log(`[worker] starting scrape: ${source}`);

      // Step 1: Insert log with initial status — updated throughout lifecycle
      const logId = await insertScrapeLog(source, STATUS.NAV_FAILED, startedAt);

      let rawStatus = STATUS.SUCCESS;
      let jobsFound = 0;
      let jobsInserted = 0;
      let errors = null;

      try {
        // Step 2: Run the appropriate scraper
        const { jobs, degraded } = await runScrape(source);
        jobsFound = jobs.length;
        rawStatus = degraded ? STATUS.DEGRADED : STATUS.SUCCESS;

        // Step 3: Insert normalized jobs into PostgreSQL
        let insertErrors = [];
        for (const job of jobs) {
          try {
            const { inserted } = await insertNormalizedJob(job);
            if (inserted) jobsInserted++;
          } catch (err) {
            insertErrors.push(`${job.url}: ${err.message}`);
          }
        }

        if (insertErrors.length > 0) {
          errors = insertErrors.slice(0, 10).join('\n');
          if (rawStatus === STATUS.SUCCESS) {
            rawStatus = STATUS.PARTIAL_SUCCESS;
          }
        }

      } catch (err) {
        errors = err.message;

        if (err.message.startsWith('ZERO_RESULTS')) {
          rawStatus = STATUS.ZERO_RESULTS;
        } else if (err.message.startsWith('DOM_SANITY_FAIL')) {
          rawStatus = STATUS.DOM_CHANGED;
        } else {
          rawStatus = STATUS.NAV_FAILED;
          // Re-throw nav failures so BullMQ retries them
          await updateScrapeLog(logId, {
            status: rawStatus,
            finishedAt: new Date(),
            jobsFound,
            jobsInserted,
            errors,
          });
          throw err;
        }
      }

      const finishedAt = new Date();

      // Step 4: Write raw status to DB first
      await updateScrapeLog(logId, {
        status: rawStatus,
        finishedAt,
        jobsFound,
        jobsInserted,
        errors,
      });

      // Step 5: Resolve final status (escalation check — only for degraded)
      let finalStatus = rawStatus;
      if (rawStatus === STATUS.DEGRADED) {
        finalStatus = await resolveFinalStatus(source);
        if (finalStatus !== rawStatus) {
          await updateScrapeLog(logId, { status: finalStatus });
        }
      }

      // Step 6: Notify on transition into degraded_alert
      // currentStatus passed directly — avoids re-querying a row whose
      // freshness depends on call-site ordering
      if (await shouldNotify(source, finalStatus)) {
        await sendAlert(source, finalStatus);
      }

      console.log(
        `[worker] ${source} done — status: ${finalStatus}, ` +
        `found: ${jobsFound}, inserted: ${jobsInserted}`
      );
    },
    {
      connection,
      concurrency: 2,
    }
  );

  worker.on('failed', (job, err) => {
    console.error(`[worker] job failed: ${job?.data?.source} — ${err.message}`);
  });

  console.log('[worker] scrape worker started');
  return worker;
}

// Register repeatable jobs for all sources
export async function registerRepeatableJobs() {
  for (const source of SCRAPER_SOURCES) {
    const config = SCRAPER_CONFIG[source];
    await scrapeQueue.add(
      `scrape:${source}`,
      { source },
      {
        repeat: { every: parseInterval(config.interval) },
        jobId: `repeatable:${source}`,
      }
    );
    console.log(`[queue] registered repeatable job: ${source} every ${config.interval}`);
  }
}

// Parse interval string to milliseconds
function parseInterval(interval) {
  const match = interval.match(/^(\d+)(h|m|s)$/);
  if (!match) throw new Error(`Invalid interval format: "${interval}"`);
  const [, num, unit] = match;
  const ms = { h: 3600000, m: 60000, s: 1000 };
  return parseInt(num) * ms[unit];
}

// Manually enqueue all sources — used by POST /trigger
export async function triggerAllSources() {
  const jobs = [];
  for (const source of SCRAPER_SOURCES) {
    const job = await scrapeQueue.add(
      `scrape:${source}`,
      { source },
      { priority: 1 }
    );
    jobs.push({ source, jobId: job.id });
  }
  return jobs;
}
