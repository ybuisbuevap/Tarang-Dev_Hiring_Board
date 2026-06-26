-- migrations/001_initial_schema.sql

CREATE TABLE companies (
  id         SERIAL PRIMARY KEY,
  name       TEXT NOT NULL,
  website    TEXT,
  logo_url   TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE UNIQUE INDEX idx_companies_name ON companies (name);

CREATE TABLE jobs (
  id               SERIAL PRIMARY KEY,
  -- SET NULL is defensive; nothing in the pipeline deletes companies today.
  -- Only relevant for manual cleanup. Not load-bearing.
  company_id       INTEGER REFERENCES companies(id) ON DELETE SET NULL,
  title            TEXT NOT NULL,
  description      TEXT,
  location         TEXT,
  job_type         TEXT NOT NULL,   -- TEXT not ENUM; real postings are messy
  experience_level TEXT,            -- TEXT not ENUM; "2+ years" vs "mid-level" etc.
  url              TEXT NOT NULL,
  url_hash         TEXT NOT NULL UNIQUE, -- UNIQUE implicitly creates the index; no separate idx needed
  source           TEXT NOT NULL,
  posted_at        TIMESTAMPTZ,
  scraped_at       TIMESTAMPTZ DEFAULT NOW(),
  is_active        BOOLEAN DEFAULT TRUE,
  -- Generated column locks FTS expression in one place —
  -- prevents silent index miss from query/index expression drift
  fts_vector       TSVECTOR GENERATED ALWAYS AS (
    to_tsvector('english', coalesce(title, '') || ' ' || coalesce(description, ''))
  ) STORED,
  created_at       TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX idx_jobs_fts ON jobs USING GIN (fts_vector);
-- join + SET NULL cascade check
CREATE INDEX idx_jobs_company_id ON jobs (company_id);
-- sort-only queries (no source filter)
CREATE INDEX idx_jobs_posted_at ON jobs (posted_at DESC);
-- real query shape: "active jobs from source X, newest first"
CREATE INDEX idx_jobs_source_active_posted ON jobs (source, is_active, posted_at DESC);

CREATE TABLE tech_tags (
  id   SERIAL PRIMARY KEY,
  name TEXT NOT NULL UNIQUE
);

CREATE TABLE job_tech_tags (
  job_id      INTEGER NOT NULL REFERENCES jobs(id) ON DELETE CASCADE,
  tech_tag_id INTEGER NOT NULL REFERENCES tech_tags(id) ON DELETE CASCADE,
  PRIMARY KEY (job_id, tech_tag_id)
);

CREATE INDEX idx_job_tech_tags_tag_id ON job_tech_tags (tech_tag_id);

CREATE TABLE scrape_logs (
  id            SERIAL PRIMARY KEY,
  source        TEXT NOT NULL,
  status        TEXT NOT NULL,  -- app-validated; tighten to CHECK once taxonomy is final
  started_at    TIMESTAMPTZ NOT NULL,
  finished_at   TIMESTAMPTZ,
  jobs_found    INTEGER,
  jobs_inserted INTEGER,
  errors        TEXT,
  created_at    TIMESTAMPTZ DEFAULT NOW()
);

-- every escalation/suppression/health query hits this exact shape
CREATE INDEX idx_scrape_logs_source_finished
  ON scrape_logs (source, finished_at DESC);
