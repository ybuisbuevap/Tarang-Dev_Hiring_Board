import styles from './Pagination.module.css';

export function Pagination({ pagination, onPage }) {
  if (!pagination || pagination.pages <= 1) return null;

  const { page, pages, total } = pagination;
  const start = (page - 1) * pagination.limit + 1;
  const end = Math.min(page * pagination.limit, total);

  // Build page numbers to show — always show first, last, current ±1
  const visible = new Set([1, pages, page, page - 1, page + 1].filter(
    n => n >= 1 && n <= pages
  ));
  const pageNums = [...visible].sort((a, b) => a - b);

  return (
    <div className={styles.pagination}>
      <span className={styles.count}>
        {start}–{end} of {total} jobs
      </span>
      <div className={styles.pages}>
        <button
          className={styles.btn}
          disabled={page === 1}
          onClick={() => onPage(page - 1)}
        >
          ←
        </button>

        {pageNums.map((num, i) => {
          const prev = pageNums[i - 1];
          return (
            <span key={num} className={styles.pageGroup}>
              {prev && num - prev > 1 && (
                <span className={styles.ellipsis}>…</span>
              )}
              <button
                className={`${styles.btn} ${num === page ? styles.btnActive : ''}`}
                onClick={() => onPage(num)}
              >
                {num}
              </button>
            </span>
          );
        })}

        <button
          className={styles.btn}
          disabled={page === pages}
          onClick={() => onPage(page + 1)}
        >
          →
        </button>
      </div>
    </div>
  );
}
