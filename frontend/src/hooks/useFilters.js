import { useState, useCallback } from 'react';

const DEFAULT_FILTERS = {
  q: '',
  source: '',
  tag: '',
  job_type: '',
  experience_level: '',
  days: '',
  page: 1,
  limit: 20,
};

export function useFilters() {
  const [filters, setFilters] = useState(DEFAULT_FILTERS);

  const setFilter = useCallback((key, value) => {
    setFilters(prev => ({
      ...prev,
      [key]: value,
      // reset to page 1 whenever a filter changes
      page: key === 'page' ? value : 1,
    }));
  }, []);

  const resetFilters = useCallback(() => {
    setFilters(DEFAULT_FILTERS);
  }, []);

  const hasActiveFilters = Object.entries(filters).some(
    ([key, val]) => key !== 'page' && key !== 'limit' && val !== ''
  );

  return { filters, setFilter, resetFilters, hasActiveFilters };
}
