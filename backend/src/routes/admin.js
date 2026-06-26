import { Router } from 'express';
import { requireApiKey } from '../middleware/apiKey.js';
import { triggerAllSources } from '../workers/scrapeWorker.js';
import { getRecentLogs, getUnhealthySources } from '../db/scrapeLogs.js';

const router = Router();

// POST /trigger — manually fire a scrape run across all sources
// Protected by x-api-key header
router.post('/trigger', requireApiKey, async (req, res) => {
  try {
    const jobs = await triggerAllSources();
    res.json({
      message: 'Scrape triggered for all sources',
      jobs,
    });
  } catch (err) {
    console.error('[POST /trigger]', err.message);
    res.status(500).json({ error: 'Failed to trigger scrape' });
  }
});

// GET /health/scrapes — surfaces sources that haven't had a clean run in 24h
// No auth — useful for monitoring dashboards
router.get('/health/scrapes', async (req, res) => {
  try {
    const hours = parseInt(req.query.hours ?? '24');
    const [recentLogs, unhealthy] = await Promise.all([
      getRecentLogs(hours),
      getUnhealthySources(hours),
    ]);

    const urgent = unhealthy.filter(
      r => r.status === 'dom_structure_changed' ||
           r.status === 'zero_results' ||
           r.status === 'degraded_alert'
    );

    res.json({
      status: urgent.length > 0 ? 'unhealthy' : 'ok',
      urgent,
      all_issues: unhealthy,
      recent_logs: recentLogs,
    });
  } catch (err) {
    console.error('[GET /health/scrapes]', err.message);
    res.status(500).json({ error: 'Failed to fetch health' });
  }
});

export default router;
