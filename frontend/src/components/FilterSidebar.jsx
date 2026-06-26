import { useTags } from '../hooks/useJobs.js';
import styles from './FilterSidebar.module.css';

const SOURCES = ['remotive', 'weworkremotely', 'wellfound', 'remoteok'];
const JOB_TYPES = ['full-time', 'part-time', 'contract', 'freelance'];
const RECENCY = [
  { label: 'last 24h', value: '1' },
  { label: 'last 7 days', value: '7' },
  { label: 'last 30 days', value: '30' },
];

export function FilterSidebar({ filters, setFilter, resetFilters, hasActiveFilters }) {
  const { tags } = useTags();
  const topTags = tags.slice(0, 24);

  return (
    <aside className={styles.sidebar}>
      <div className={styles.sidebarHeader}>
        <span className={styles.sidebarTitle}>Filters</span>
        {hasActiveFilters && (
          <button className={styles.resetBtn} onClick={resetFilters}>
            clear all
          </button>
        )}
      </div>

      <FilterGroup label="Source">
        {SOURCES.map(src => (
          <FilterChip
            key={src}
            label={src}
            active={filters.source === src}
            onClick={() => setFilter('source', filters.source === src ? '' : src)}
          />
        ))}
      </FilterGroup>

      <FilterGroup label="Job type">
        {JOB_TYPES.map(type => (
          <FilterChip
            key={type}
            label={type}
            active={filters.job_type === type}
            onClick={() => setFilter('job_type', filters.job_type === type ? '' : type)}
          />
        ))}
      </FilterGroup>

      <FilterGroup label="Posted within">
        {RECENCY.map(r => (
          <FilterChip
            key={r.value}
            label={r.label}
            active={filters.days === r.value}
            onClick={() => setFilter('days', filters.days === r.value ? '' : r.value)}
          />
        ))}
      </FilterGroup>

      {topTags.length > 0 && (
        <FilterGroup label="Tech stack">
          <div className={styles.tagGrid}>
            {topTags.map(tag => (
              <button
                key={tag.name}
                className={`${styles.tagChip} ${filters.tag === tag.name ? styles.tagChipActive : ''}`}
                onClick={() => setFilter('tag', filters.tag === tag.name ? '' : tag.name)}
              >
                {tag.name}
              </button>
            ))}
          </div>
        </FilterGroup>
      )}
    </aside>
  );
}

function FilterGroup({ label, children }) {
  return (
    <div className={styles.group}>
      <span className={styles.groupLabel}>{label}</span>
      <div className={styles.groupItems}>{children}</div>
    </div>
  );
}

function FilterChip({ label, active, onClick }) {
  return (
    <button
      className={`${styles.chip} ${active ? styles.chipActive : ''}`}
      onClick={onClick}
    >
      <span style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span className={`${styles.chipDot} ${active ? styles.chipActiveDot : ''}`} />
        {label}
      </span>
    </button>
  );
}
