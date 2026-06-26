import { useJobs } from '../hooks/useJobs.js';
import { useFilters } from '../hooks/useFilters.js';
import { FilterSidebar } from '../components/FilterSidebar.jsx';
import { JobList } from '../components/JobList.jsx';
import { Pagination } from '../components/Pagination.jsx';
import { SearchBar } from '../components/SearchBar.jsx';
import styles from './HomePage.module.css';

export function HomePage() {
  const { filters, setFilter, resetFilters, hasActiveFilters } = useFilters();
  const { jobs, pagination, loading, error } = useJobs(filters);

  const activeFilterLabels = [
    filters.source && `source: ${filters.source}`,
    filters.tag && `tag: ${filters.tag}`,
    filters.job_type && filters.job_type,
    filters.days && `last ${filters.days}d`,
    filters.q && `"${filters.q}"`,
  ].filter(Boolean);

  return (
    <div className={styles.page}>
      {/* Hero */}
      <div className={styles.hero}>
        <div className={styles.heroInner}>
          <div>
            <div className={styles.heroLabel}>
              <span className={styles.heroLabelLine} />
              <span className={styles.heroLabelText}>live job aggregator</span>
            </div>
            <h1 className={styles.heroTitle}>
              Dev jobs,<br />
              <span className={styles.heroAccent}>aggregated.</span>
            </h1>
            <p className={styles.heroSub}>
              Tarang aggregates dev jobs from Remotive, We Work Remotely, and more.
              Updated every few hours. No noise.
            </p>
          </div>
          <div className={styles.heroStats}>
            <Stat value={pagination?.total ?? '—'} label="active listings" loading={loading} />
            <Stat value="3" label="sources" />
            <Stat value="6h" label="max lag" />
          </div>
        </div>
      </div>

      {/* Search strip */}
      <div className={styles.searchStrip}>
        <div className={styles.searchStripInner}>
          <SearchBar value={filters.q} onChange={v => setFilter('q', v)} />
          {pagination && !loading && (
            <span className={styles.resultCount}>
              {pagination.total.toLocaleString()} results
            </span>
          )}
          {activeFilterLabels.length > 0 && (
            <div className={styles.activeFilters}>
              {activeFilterLabels.map(l => (
                <span key={l} className={styles.activePill}>{l}</span>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Main layout */}
      <div className={styles.layout}>
        <FilterSidebar
          filters={filters}
          setFilter={setFilter}
          resetFilters={resetFilters}
          hasActiveFilters={hasActiveFilters}
        />
        <main className={styles.main}>
          <JobList jobs={jobs} loading={loading} error={error} />
          <Pagination
            pagination={pagination}
            onPage={p => setFilter('page', p)}
          />
        </main>
      </div>
    </div>
  );
}

function Stat({ value, label, loading }) {
  return (
    <div className={styles.stat}>
      <span className={`${styles.statValue} ${loading ? styles.statLoading : ''}`}>
        {loading ? '···' : (typeof value === 'number' ? value.toLocaleString() : value)}
      </span>
      <div className={styles.statUnderline} />
      <span className={styles.statLabel}>{label}</span>
    </div>
  );
}
