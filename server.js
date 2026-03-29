import express from 'express';
import cors from 'cors';
import dotenv from 'dotenv';
import path from 'path';
import { fileURLToPath } from 'url';

import connectionsRouter from './routes/connections.js';
import llmRouter from './routes/llm.js';
import issuesRouter from './routes/issues.js';
import testplanRouter from './routes/testplan.js';

dotenv.config();

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

// ── Middleware ──
app.use(cors());
app.use(express.json({ limit: '10mb' }));

// ── API Routes ──

// ── API Routes ──
app.use('/api/connections', connectionsRouter);
app.use('/api/llm', llmRouter);
app.use('/api/issues', issuesRouter);
app.use('/api/testplan', testplanRouter);

// ── Health check ──
app.get('/api/health', (req, res) => {
  res.json({ status: 'ok', time: new Date().toISOString() });
});

// ── Serve React frontend in production ──
const clientDist = path.join(__dirname, 'client', 'dist');
app.use(express.static(clientDist, { index: false })); // Prevent static from serving index.html with default caching
app.get('*', (req, res) => {
  if (!req.path.startsWith('/api')) {
    res.setHeader('Cache-Control', 'no-store, no-cache, must-revalidate, proxy-revalidate');
    res.setHeader('Pragma', 'no-cache');
    res.setHeader('Expires', '0');
    res.sendFile(path.join(clientDist, 'index.html'));
  }
});

// ── Start server (Local only) ──
if (!process.env.VERCEL) {
  app.listen(PORT, () => {
    console.log(`\n  Intelligent Test Planning Agent`);
    console.log(`  Backend running at http://localhost:${PORT}`);
    console.log(`  API endpoints ready\n`);
  });
}

export default app;
