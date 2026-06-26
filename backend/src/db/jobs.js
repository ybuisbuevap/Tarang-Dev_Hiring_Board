import crypto from 'crypto';
import { pool } from './pool.js';
import { extractTechTags } from '../config/tags.config.js';

export function hashUrl(url) {
  return crypto.createHash('sha256').update(url).digest('hex');
}

// Find or create company by name — returns company id
export async function upsertCompany(client, name, website = null) {
  const { rows } = await client.query(
    `INSERT INTO companies (name, website)
     VALUES ($1, $2)
     ON CONFLICT (name) DO UPDATE SET website = EXCLUDED.website
     RETURNING id`,
    [name, website]
  );
  return rows[0].id;
}

// Insert job if url_hash not already present — returns { inserted, jobId }
export async function upsertJob(client, job) {
  const urlHash = hashUrl(job.url);

  // Check for existing — dedup by url_hash
  const existing = await client.query(
    'SELECT id FROM jobs WHERE url_hash = $1',
    [urlHash]
  );
  if (existing.rows.length > 0) {
    return { inserted: false, jobId: existing.rows[0].id };
  }

  const { rows } = await client.query(
    `INSERT INTO jobs
       (company_id, title, description, location, job_type,
        experience_level, url, url_hash, source, posted_at)
     VALUES ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10)
     RETURNING id`,
    [
      job.companyId,
      job.title,
      job.description ?? null,
      job.location ?? null,
      job.jobType ?? 'unknown',
      job.experienceLevel ?? null,
      job.url,
      urlHash,
      job.source,
      job.postedAt ?? null,
    ]
  );

  return { inserted: true, jobId: rows[0].id };
}

// Upsert tech tags and link them to a job
export async function upsertTechTags(client, jobId, description) {
  const tags = extractTechTags(description);
  if (tags.length === 0) return;

  for (const tag of tags) {
    // Upsert the tag
    const { rows } = await client.query(
      `INSERT INTO tech_tags (name)
       VALUES ($1)
       ON CONFLICT (name) DO UPDATE SET name = EXCLUDED.name
       RETURNING id`,
      [tag]
    );
    const tagId = rows[0].id;

    // Link to job — ignore if already linked
    await client.query(
      `INSERT INTO job_tech_tags (job_id, tech_tag_id)
       VALUES ($1, $2)
       ON CONFLICT DO NOTHING`,
      [jobId, tagId]
    );
  }
}

// Full insert pipeline for one normalized job object
// Runs inside a transaction for atomicity
export async function insertNormalizedJob(job) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const companyId = job.company
      ? await upsertCompany(client, job.company, job.companyWebsite)
      : null;

    const { inserted, jobId } = await upsertJob(client, {
      ...job,
      companyId,
    });

    if (inserted) {
      await upsertTechTags(client, jobId, job.description);
    }

    await client.query('COMMIT');
    return { inserted, jobId };
  } catch (err) {
    await client.query('ROLLBACK');
    throw err;
  } finally {
    client.release();
  }
}
