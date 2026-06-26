import { useState, useEffect } from 'react';
import { Link } from 'react-router-dom';
import { apiFetch } from '../api.js';
import styles from './HealthPage.module.css';

const STATUS_COLOR = {
  success:               '#486B1F',
  degraded:              '#FF9932',
  degraded_alert:        '#C0392B',
  zero_results:          '#C0392B',
  dom_structure_changed: '#C0392B',
  navigation_failed:     '#C0392B',
  partial_success:       '#FF9932',
};

export function HealthPage() {
  const [data, setData] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  useEffect(() => {
    apiFetch('/health/scrapes')
      .then(setData)
      .catch(err => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.inner}>
          <p className={styles.loading}>Fetching scrape health…</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.page}>
        <div className={styles.inner}>
          <p className={styles.errorMsg}>Failed to load: {error}</p>
        </div>
      </div>
    );
  }

  const isHealthy = data.status === 'ok';

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <div className={styles.pageHeader}>
          <div>
            <Link to="/" className={styles.back}>← Back to listings</Link>
            <h1 className={styles.title}>Scrape Health</h1>
          </div>
          <div
            className={styles.overallStatus}
            style={{ color: isHealthy ? '#486B1F' : '#C0392B' }}
          >
            <span
              className={styles.statusDot}
              style={{ background: isHealthy ? '#486B1F' : '#C0392B' }}
            />
            {isHealthy
              ? 'All sources healthy'
              : `${data.urgent.length} urgent issue${data.urgent.length !== 1 ? 's' : ''}`}
          </div>
        </div>

        {data.urgent.length > 0 && (
          <section className={styles.section}>
            <h2 className={styles.sectionTitle}>Urgent</h2>
            <div className={styles.logList}>
              {data.urgent.map((row, i) => (
                <LogRow key={i} row={row} />
              ))}
            </div>
          </section>
        )}

        <section className={styles.section}>
          <h2 className={styles.sectionTitle}>Recent runs (24h)</h2>
          {data.recent_logs.length === 0 ? (
            <p className={styles.empty}>No scrape runs in the last 24 hours.</p>
          ) : (
            <div className={styles.logList}>
              {data.recent_logs.map((row, i) => (
                <LogRow key={i} row={row} />
              ))}
            </div>
          )}
        </section>
      </div>
    </div>
  );
}

function LogRow({ row }) {
  const color = STATUS_COLOR[row.status] ?? '#8A9BB0';
  const finishedAt = row.finished_at
    ? new Date(row.finished_at).toLocaleString('en-IN', {
        month: 'short', day: 'numeric',
        hour: '2-digit', minute: '2-digit',
      })
    : '—';

  return (
    <div className={styles.logRow}>
      <span className={styles.logDot} style={{ background: color }} />
      <span className={styles.logSource}>{row.source}</span>
      <span className={styles.logStatus} style={{ color }}>{row.status}</span>
      <span className={styles.logMeta}>
        {row.jobs_found ?? '—'} found · {row.jobs_inserted ?? '—'} inserted
      </span>
      <span className={styles.logTime}>{finishedAt}</span>
      {row.errors && (
        <span className={styles.logError} title={row.errors}>⚠ error</span>
      )}
    </div>
  );
}
