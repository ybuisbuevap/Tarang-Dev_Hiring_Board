import { useState } from 'react';
import styles from './SearchBar.module.css';

export function SearchBar({ value, onChange }) {
  const [draft, setDraft] = useState(value);

  function handleSubmit(e) {
    e.preventDefault();
    onChange(draft.trim());
  }

  function handleChange(e) {
    const v = e.target.value;
    setDraft(v);
    // Clear search immediately when field is emptied
    if (v === '') onChange('');
  }

  return (
    <form className={styles.form} onSubmit={handleSubmit}>
      <span className={styles.icon}>⌕</span>
      <input
        className={styles.input}
        type="text"
        placeholder="Search jobs, companies, technologies..."
        value={draft}
        onChange={handleChange}
        spellCheck={false}
      />
      {draft && (
        <button
          type="button"
          className={styles.clear}
          onClick={() => { setDraft(''); onChange(''); }}
        >
          ✕
        </button>
      )}
    </form>
  );
}
