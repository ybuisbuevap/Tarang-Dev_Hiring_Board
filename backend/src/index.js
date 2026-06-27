import 'dotenv/config';
import express from 'express';
import { pool } from './db/pool.js';
import { migrate } from './db/migrate.js';
import { startWorker, registerRepeatableJobs } from './workers/scrapeWorker.js';
import jobsRouter from './routes/jobs.js';
import adminRouter from './routes/admin.js';

const app = express();
const PORT = process.env.PORT ?? 4000;

app.use(express.json());

// CORS — allow local React dev server and Vercel frontend
app.use((req, res, next) => {
  const allowed = [
    'http://localhost:5173',
    process.env.FRONTEND_URL,
  ].filter(Boolean);

  const origin = req.headers.origin;
  if (allowed.includes(origin)) {
    res.setHeader('Access-Control-Allow-Origin', origin);
  }
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, x-api-key');
  if (req.method === 'OPTIONS') return res.sendStatus(204);
  next();
});

app.use('/jobs', jobsRouter);
app.use('/', adminRouter);

app.get('/ping', (_, res) => res.json({ ok: true }));

async function start() {
  // Verify DB connection before starting
  try {
    await pool.query('SELECT 1');
    console.log('[db] connected');
  } catch (err) {
    console.error('[db] connection failed:', err.message);
    process.exit(1);
  }

  // Run migrations on startup
  await migrate();

  // Start BullMQ worker
  startWorker();

  // Register repeatable scrape jobs
  await registerRepeatableJobs();

  app.listen(PORT, () => {
    console.log(`[api] listening on port ${PORT}`);
  });
}

start();