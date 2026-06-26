import { Link } from 'react-router-dom';
import styles from './Header.module.css';

export function Header() {
  return (
    <header className={styles.header}>
      <div className={styles.inner}>
        <Link to="/" className={styles.logo}>
          <span className={styles.logoMark}>T</span>
          <span className={styles.logoText}>Tarang</span>
        </Link>
        <nav className={styles.nav}>
          <Link to="/health" className={styles.navLink}>
            scrape health
          </Link>
          <a
            href="https://github.com"
            target="_blank"
            rel="noreferrer"
            className={styles.navLink}
          >
            {/* github ↗ */}
          </a>
        </nav>
      </div>
    </header>
  );
}
