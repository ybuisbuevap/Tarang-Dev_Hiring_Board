import { Router } from 'express';
import { pool } from '../db/pool.js';

const router = Router();

// GET /jobs
// Query params: q, source, tag, job_type, experience_level, days, page, limit
router.get('/', async (req, res) => {
  try {
    const {
      q,
      source,
      tag,
      job_type,
      experience_level,
      days,
      page = 1,
      limit = 20,
    } = req.query;

    const conditions = ['j.is_active = true'];
    const params = [];
    let p = 1;

    // Full-text search — uses the generated fts_vector column (index guaranteed)
    if (q) {
      conditions.push(`j.fts_vector @@ plainto_tsquery('english', $${p})`);
      params.push(q);
      p++;
    }

    if (source) {
      conditions.push(`j.source = $${p}`);
      params.push(source);
      p++;
    }

    if (job_type) {
      conditions.push(`j.job_type = $${p}`);
      params.push(job_type);
      p++;
    }

    if (experience_level) {
      conditions.push(`j.experience_level = $${p}`);
      params.push(experience_level);
      p++;
    }

    if (days) {
      conditions.push(`j.posted_at > NOW() - ($${p} || ' days')::INTERVAL`);
      params.push(parseInt(days));
      p++;
    }

    // Tag filter — join through job_tech_tags
    let tagJoin = '';
    if (tag) {
      tagJoin = `
        JOIN job_tech_tags jtt ON jtt.job_id = j.id
        JOIN tech_tags tt ON tt.id = jtt.tech_tag_id AND tt.name = $${p}
      `;
      params.push(tag);
      p++;
    }

    const where = conditions.length ? `WHERE ${conditions.join(' AND ')}` : '';
    const offset = (parseInt(page) - 1) * parseInt(limit);

    // Count query for pagination
    const countSql = `
      SELECT COUNT(DISTINCT j.id) AS total
      FROM jobs j
      ${tagJoin}
      ${where}
    `;
    const countResult = await pool.query(countSql, params);
    const total = parseInt(countResult.rows[0].total);

    // Main query
    const jobsSql = `
      SELECT
        j.id, j.title, j.location, j.job_type, j.experience_level,
        j.source, j.url, j.posted_at, j.scraped_at,
        c.name AS company_name, c.logo_url AS company_logo,
        ARRAY_AGG(DISTINCT tt2.name) FILTER (WHERE tt2.name IS NOT NULL) AS tags
      FROM jobs j
      ${tagJoin}
      LEFT JOIN companies c ON c.id = j.company_id
      LEFT JOIN job_tech_tags jtt2 ON jtt2.job_id = j.id
      LEFT JOIN tech_tags tt2 ON tt2.id = jtt2.tech_tag_id
      ${where}
      GROUP BY j.id, c.name, c.logo_url
      ORDER BY j.posted_at DESC NULLS LAST, j.scraped_at DESC
      LIMIT $${p} OFFSET $${p + 1}
    `;
    params.push(parseInt(limit), offset);

    const { rows } = await pool.query(jobsSql, params);

    res.json({
      jobs: rows,
      pagination: {
        total,
        page: parseInt(page),
        limit: parseInt(limit),
        pages: Math.ceil(total / parseInt(limit)),
      },
    });
  } catch (err) {
    console.error('[GET /jobs]', err.message);
    res.status(500).json({ error: 'Failed to fetch jobs' });
  }
});

// GET /jobs/:id
router.get('/:id', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT
         j.*,
         c.name AS company_name, c.website AS company_website, c.logo_url AS company_logo,
         ARRAY_AGG(DISTINCT tt.name) FILTER (WHERE tt.name IS NOT NULL) AS tags
       FROM jobs j
       LEFT JOIN companies c ON c.id = j.company_id
       LEFT JOIN job_tech_tags jtt ON jtt.job_id = j.id
       LEFT JOIN tech_tags tt ON tt.id = jtt.tech_tag_id
       WHERE j.id = $1
       GROUP BY j.id, c.name, c.website, c.logo_url`,
      [req.params.id]
    );

    if (rows.length === 0) {
      return res.status(404).json({ error: 'Job not found' });
    }

    res.json(rows[0]);
  } catch (err) {
    console.error('[GET /jobs/:id]', err.message);
    res.status(500).json({ error: 'Failed to fetch job' });
  }
});

// GET /tags — all tech tags for filter UI
router.get('/tags/all', async (req, res) => {
  try {
    const { rows } = await pool.query(
      `SELECT tt.name, COUNT(jtt.job_id) AS job_count
       FROM tech_tags tt
       JOIN job_tech_tags jtt ON jtt.tech_tag_id = tt.id
       JOIN jobs j ON j.id = jtt.job_id AND j.is_active = true
       GROUP BY tt.name
       ORDER BY job_count DESC
       LIMIT 50`
    );
    res.json(rows);
  } catch (err) {
    console.error('[GET /tags/all]', err.message);
    res.status(500).json({ error: 'Failed to fetch tags' });
  }
});

export default router;
