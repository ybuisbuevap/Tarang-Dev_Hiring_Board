import { useParams, Link } from 'react-router-dom';
import { useJob } from '../hooks/useJobs.js';
import styles from './JobDetailPage.module.css';

const SOURCE_LABELS = {
  remotive:       'Remotive',
  weworkremotely: 'We Work Remotely',
  wellfound:      'Wellfound',
  remoteok:       'RemoteOK',
};

function getTagClass(tag) {
  if (['ruby-on-rails','ruby','rails','django','laravel','spring','vue','nuxt'].includes(tag)) return styles.tagOlive;
  if (['flutter','dart','swift','kotlin','terraform','kafka','rust'].includes(tag)) return styles.tagOrange;
  return styles.tagBlue;
}

function sanitize(html) {
  return html
    .replace(/<script\b[^<]*(?:(?!<\/script>)<[^<]*)*<\/script>/gi, '')
    .replace(/on\w+="[^"]*"/g, '');
}

export function JobDetailPage() {
  const { id } = useParams();
  const { job, loading, error } = useJob(id);

  if (loading) {
    return (
      <div className={styles.page}>
        <div className={styles.loading}>
          <div className={styles.skeleton} style={{ width: '55%', height: 28 }} />
          <div className={styles.skeleton} style={{ width: '38%', height: 18 }} />
          <div className={styles.skeleton} style={{ width: '100%', height: 110, marginTop: 14 }} />
        </div>
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className={styles.page}>
        <div className={styles.error}>
          <p>Job not found or failed to load.</p>
          <Link to="/" className={styles.back}>← Back to listings</Link>
        </div>
      </div>
    );
  }

  const tags = (job.tags ?? []).filter(Boolean);
  const postedLabel = job.posted_at
    ? new Date(job.posted_at).toLocaleDateString('en-IN', {
        year: 'numeric', month: 'short', day: 'numeric',
      })
    : null;

  return (
    <div className={styles.page}>
      <div className={styles.inner}>
        <Link to="/" className={styles.back}>← Back to listings</Link>

        <div className={styles.card}>
          <div className={styles.cardHeader}>
            <div className={styles.headerLeft}>
              <h1 className={styles.title}>{job.title}</h1>
              <div className={styles.meta}>
                {job.company_name && <span className={styles.company}>{job.company_name}</span>}
                {job.location && (
                  <>
                    <span className={styles.sep}>·</span>
                    <span className={styles.metaItem}>{job.location}</span>
                  </>
                )}
                {job.job_type && <span className={styles.badge}>{job.job_type}</span>}
                {job.experience_level && <span className={styles.badge}>{job.experience_level}</span>}
              </div>
            </div>
            <a href={job.url} target="_blank" rel="noreferrer" className={styles.applyBtn}>
              Apply on {SOURCE_LABELS[job.source] ?? job.source} ↗
            </a>
          </div>

          {tags.length > 0 && (
            <div className={styles.tags}>
              {tags.map(tag => (
                <span key={tag} className={`${styles.tag} ${getTagClass(tag)}`}>{tag}</span>
              ))}
            </div>
          )}

          <div className={styles.metaStrip}>
            <div className={styles.metaBlock}>
              <span className={styles.metaLabel}>source</span>
              <span className={styles.metaValue}>{SOURCE_LABELS[job.source] ?? job.source}</span>
            </div>
            {postedLabel && (
              <div className={styles.metaBlock}>
                <span className={styles.metaLabel}>posted</span>
                <span className={styles.metaValue}>{postedLabel}</span>
              </div>
            )}
            <div className={styles.metaBlock}>
              <span className={styles.metaLabel}>scraped</span>
              <span className={styles.metaValue}>
                {new Date(job.scraped_at).toLocaleDateString('en-IN', {
                  year: 'numeric', month: 'short', day: 'numeric',
                })}
              </span>
            </div>
          </div>

          {job.description ? (
            <div
              className={styles.description}
              dangerouslySetInnerHTML={{ __html: sanitize(job.description) }}
            />
          ) : (
            <div className={styles.noDesc}>
              <p>No description available for this listing.</p>
              <a href={job.url} target="_blank" rel="noreferrer" className={styles.viewSource}>
                View full details on {SOURCE_LABELS[job.source] ?? job.source} ↗
              </a>
            </div>
          )}

          <div className={styles.cardFooter}>
            <a href={job.url} target="_blank" rel="noreferrer" className={styles.applyBtn}>
              Apply on {SOURCE_LABELS[job.source] ?? job.source} ↗
            </a>
          </div>
        </div>
      </div>
    </div>
  );
}
