const BASE = import.meta.env.VITE_API_URL ?? '';

export async function apiFetch(path, options = {}) {
  const res = await fetch(`${BASE}${path}`, options);
  if (!res.ok) {
    const err = await res.json().catch(() => ({ error: res.statusText }));
    throw new Error(err.error ?? `HTTP ${res.status}`);
  }
  return res.json();
}

export function buildJobsQuery(params) {
  const q = new URLSearchParams();
  if (params.q)                 q.set('q', params.q);
  if (params.source)            q.set('source', params.source);
  if (params.tag)               q.set('tag', params.tag);
  if (params.job_type)          q.set('job_type', params.job_type);
  if (params.experience_level)  q.set('experience_level', params.experience_level);
  if (params.days)              q.set('days', params.days);
  if (params.page)              q.set('page', params.page);
  if (params.limit)             q.set('limit', params.limit ?? 20);
  return q.toString();
}
