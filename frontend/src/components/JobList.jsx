import { Link } from 'react-router-dom';
import styles from './JobList.module.css';

const SOURCE_LABELS = {
  remotive:       'Remotive',
  weworkremotely: 'WWR',
  wellfound:      'Wellfound',
  remoteok:       'RemoteOK',
};

const SOURCE_BADGE_CLASS = {
  remotive:       styles.sourceRemotive,
  weworkremotely: styles.sourceWWR,
  wellfound:      styles.sourceWellfound,
  remoteok:       styles.sourceRemoteOK,
};

const SOURCE_HOVER_CLASS = {
  remotive:       styles.rowHoverBlue,
  weworkremotely: styles.rowHoverYellow,
  wellfound:      styles.rowHoverOlive,
  remoteok:       styles.rowHoverOrange,
};

// Rotate tag colours to use the full palette
function getTagClass(tag, index) {
  if (['ruby-on-rails', 'ruby', 'rails', 'django', 'laravel', 'spring'].includes(tag)) {
    return styles.tagOlive;
  }
  if (['flutter', 'dart', 'swift', 'kotlin', 'terraform', 'kafka'].includes(tag)) {
    return styles.tagOrange;
  }
  return styles.tagBlue;
}

export function JobList({ jobs, loading, error }) {
  if (loading) {
    return (
      <div className={styles.state}>
        {Array.from({ length: 7 }).map((_, i) => (
          <div key={i} className={styles.skeleton} style={{ opacity: 1 - i * 0.08 }} />
        ))}
      </div>
    );
  }

  if (error) {
    return (
      <div className={styles.errorMsg}>
        <span className={styles.errorDot} />
        Failed to load — {error}
      </div>
    );
  }

  if (jobs.length === 0) {
    return (
      <div className={styles.empty}>
        <span className={styles.emptyIcon}>∅</span>
        <p>No jobs match these filters.</p>
        <p className={styles.emptyHint}>Try removing a filter or broadening your search.</p>
      </div>
    );
  }

  return (
    <div className={styles.list}>
      {jobs.map(job => <JobRow key={job.id} job={job} />)}
    </div>
  );
}

function JobRow({ job }) {
  const badgeClass = SOURCE_BADGE_CLASS[job.source] ?? styles.sourceDefault;
  const hoverClass = SOURCE_HOVER_CLASS[job.source] ?? styles.rowHoverBlue;
  const label = SOURCE_LABELS[job.source] ?? job.source;
  const postedLabel = job.posted_at ? timeAgo(job.posted_at) : 'recently';
  const tags = (job.tags ?? []).filter(Boolean).slice(0, 4);

  return (
    <Link to={`/jobs/${job.id}`} className={`${styles.row} ${hoverClass}`}>
      <div className={styles.rowMain}>
        <div className={styles.rowTop}>
          <span className={styles.jobTitle}>{job.title}</span>
          {job.job_type && job.job_type !== 'unknown' && (
            <span className={styles.jobType}>{job.job_type}</span>
          )}
        </div>
        <div className={styles.rowMeta}>
          {job.company_name && (
            <span className={styles.company}>{job.company_name}</span>
          )}
          {job.location && (
            <>
              <span className={styles.sep}>·</span>
              <span className={styles.location}>{job.location}</span>
            </>
          )}
          {tags.map((tag, i) => (
            <span key={tag} className={`${styles.tag} ${getTagClass(tag, i)}`}>
              {tag}
            </span>
          ))}
        </div>
      </div>
      <div className={styles.rowRight}>
        <span className={`${styles.source} ${badgeClass}`}>{label}</span>
        <span className={styles.postedAt}>{postedLabel}</span>
      </div>
    </Link>
  );
}

function timeAgo(dateStr) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const h = Math.floor(diff / 3600000);
  const d = Math.floor(diff / 86400000);
  if (h < 1) return 'just now';
  if (h < 24) return `${h}h ago`;
  if (d < 30) return `${d}d ago`;
  return `${Math.floor(d / 30)}mo ago`;
}
