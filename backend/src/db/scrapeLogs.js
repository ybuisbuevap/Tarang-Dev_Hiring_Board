import { pool } from './pool.js';

// Valid status values — app-level validation (not DB constraint yet)
// Tighten to a CHECK constraint in a migration once the taxonomy is final
export const STATUS = {
  SUCCESS:           'success',
  DEGRADED:          'degraded',
  DEGRADED_ALERT:    'degraded_alert',
  ZERO_RESULTS:      'zero_results',
  DOM_CHANGED:       'dom_structure_changed',
  NAV_FAILED:        'navigation_failed',
  PARTIAL_SUCCESS:   'partial_success',
};

const VALID_STATUSES = new Set(Object.values(STATUS));

function assertValidStatus(status) {
  if (!VALID_STATUSES.has(status)) {
    throw new Error(`Unknown scrape status: "${status}"`);
  }
}

export async function insertScrapeLog(source, status, startedAt) {
  assertValidStatus(status);
  const { rows } = await pool.query(
    `INSERT INTO scrape_logs (source, status, started_at)
     VALUES ($1, $2, $3)
     RETURNING id`,
    [source, status, startedAt]
  );
  return rows[0].id;
}

export async function updateScrapeLog(logId, fields) {
  if (fields.status) assertValidStatus(fields.status);

  const { status, finishedAt, jobsFound, jobsInserted, errors } = fields;
  await pool.query(
    `UPDATE scrape_logs
     SET status        = COALESCE($1, status),
         finished_at   = COALESCE($2, finished_at),
         jobs_found    = COALESCE($3, jobs_found),
         jobs_inserted = COALESCE($4, jobs_inserted),
         errors        = COALESCE($5, errors)
     WHERE id = $6`,
    [status, finishedAt, jobsFound, jobsInserted, errors, logId]
  );
}

// Insert raw status first, then call this to check if escalation is needed.
// Queries AFTER insert so the current row is included in the count.
export async function resolveFinalStatus(source) {
  const { rows } = await pool.query(
    `SELECT status FROM scrape_logs
     WHERE source = $1
     ORDER BY finished_at DESC
     LIMIT 3`,
    [source]
  );

  const statuses = rows.map(r => r.status);

  // Already in an alerted streak — stay at degraded_alert until a success resets it
  if (statuses[1] === STATUS.DEGRADED_ALERT) return STATUS.DEGRADED_ALERT;

  // First escalation: all 3 consecutive runs are degraded or degraded_alert
  const allDegraded =
    statuses.length === 3 &&
    statuses.every(s => s === STATUS.DEGRADED || s === STATUS.DEGRADED_ALERT);

  return allDegraded ? STATUS.DEGRADED_ALERT : STATUS.DEGRADED;
}

// shouldNotify takes currentStatus as a VALUE (not re-derived from DB)
// to avoid any implicit dependency on write ordering.
// Returns true only on the transition into degraded_alert —
// i.e. this is the first run in a new alerted streak.
export async function shouldNotify(source, currentStatus) {
  if (currentStatus !== STATUS.DEGRADED_ALERT) return false;

  const { rows } = await pool.query(
    `SELECT status FROM scrape_logs
     WHERE source = $1
     ORDER BY finished_at DESC
     LIMIT 2`,
    [source]
  );

  // rows[0] = current run (just written), rows[1] = previous run
  // Notify only on the transition: previous run must NOT already be degraded_alert
  return rows[1]?.status !== STATUS.DEGRADED_ALERT;
}

export async function getRecentLogs(hours = 24) {
  const { rows } = await pool.query(
    `SELECT source, status, started_at, finished_at, jobs_found, jobs_inserted, errors
     FROM scrape_logs
     WHERE started_at > NOW() - ($1 || ' hours')::INTERVAL
     ORDER BY started_at DESC`,
    [hours]
  );
  return rows;
}

export async function getUnhealthySources(hours = 24) {
  const { rows } = await pool.query(
    `SELECT source, status, finished_at, errors
     FROM scrape_logs
     WHERE finished_at > NOW() - ($1 || ' hours')::INTERVAL
       AND status != $2
     ORDER BY finished_at DESC`,
    [hours, STATUS.SUCCESS]
  );
  return rows;
}
