# Tarang — Dev Hiring Board

A distributed job aggregation engine that scrapes dev roles from multiple sources, normalizes them into a PostgreSQL schema, and serves a searchable UI.

**Sources:** Remotive (REST API) · We Work Remotely (RSS) · Wellfound (Puppeteer + stealth)  
**Stack:** Node.js · Express · PostgreSQL · Redis · BullMQ · React · Vite · Docker Compose

---

## Local development

### Prerequisites
- Docker + Docker Compose
- Node.js 20+

### Run the full stack

```bash
# Clone and enter
git clone <your-repo-url>
cd dev-hiring-board

# Create backend .env
cp backend/.env.example backend/.env
# Edit ADMIN_API_KEY to something secret

# Start everything
docker compose up --build
```

This starts:
- PostgreSQL on `localhost:5432`
- Redis on `localhost:6379`
- API on `localhost:4000`

### Run migrations

```bash
cd backend
npm run migrate
```

### Run the frontend

```bash
cd frontend
npm install
npm run dev
# → http://localhost:5173
```

### Trigger a manual scrape

```bash
curl -X POST http://localhost:4000/trigger \
  -H "x-api-key: your-secret-key"
```

### Check scrape health

```bash
curl http://localhost:4000/health/scrapes
```

---

## API

| Method | Path | Auth | Description |
|--------|------|------|-------------|
| GET | `/jobs` | — | List jobs with filters |
| GET | `/jobs/:id` | — | Single job detail |
| GET | `/jobs/tags/all` | — | All tech tags with counts |
| POST | `/trigger` | `x-api-key` | Fire a manual scrape |
| GET | `/health/scrapes` | — | Scrape run health |

### GET /jobs query params

| Param | Example | Description |
|-------|---------|-------------|
| `q` | `react node` | Full-text search |
| `source` | `remotive` | Filter by source |
| `tag` | `typescript` | Filter by tech tag |
| `job_type` | `full-time` | Filter by job type |
| `experience_level` | `mid` | Filter by level |
| `days` | `7` | Posted within N days |
| `page` | `2` | Page number |
| `limit` | `20` | Results per page |

---

## Scrape failure taxonomy

| Status | Meaning | Response |
|--------|---------|----------|
| `success` | Clean run | Nothing |
| `degraded` | Below expected minimum count | Warn, monitor |
| `degraded_alert` | 3 consecutive degraded runs | Alert once per streak |
| `zero_results` | Extracted 0 jobs | Alert, investigate |
| `dom_structure_changed` | Sanity selector missing | Alert, needs code fix |
| `navigation_failed` | Network/page load error | BullMQ auto-retry |
| `partial_success` | Some inserts failed | Log count, continue |

---

## Deploy (Vercel + Render)

### Frontend → Vercel

```bash
cd frontend
vercel deploy
```

Set `VITE_API_URL` environment variable to your Render API URL.

### Backend → Render

1. Create a new **Web Service** on Render pointing to `./backend`
2. Build command: `npm install && npm run migrate`
3. Start command: `node src/index.js`
4. Add environment variables: `DATABASE_URL`, `REDIS_URL`, `ADMIN_API_KEY`, `FRONTEND_URL`
5. Create a **PostgreSQL** database and **Redis** instance on Render (free tier)
6. Connect the DATABASE_URL and REDIS_URL to the web service

### Notes on free tier
- Render web services sleep after 15 minutes of inactivity — first request after sleep takes ~30s
- Render PostgreSQL free tier expires after 90 days — recreate and re-seed when it does
- Scheduled scraping may miss runs while the service is asleep — use `POST /trigger` for live demos

---

## Architecture decisions

- **Puppeteer only where necessary** — Remotive and WWR have public APIs/RSS feeds; Puppeteer is used only for Wellfound which has no programmatic access
- **Generated `fts_vector` column** — locks FTS expression in one place, prevents silent index miss from expression drift
- **`TEXT` not `ENUM`** for `status`, `job_type`, `experience_level` — real postings are messy; constraints tightened once taxonomy is stable
- **`UNIQUE` on `url_hash`** — deduplication key, implicit index (no redundant explicit index)
- **Escalation logic** — 3 consecutive `degraded` runs → `degraded_alert`; notification suppressed until a `success` resets the streak
