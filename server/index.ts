import 'dotenv/config';
import express from 'express';
import fs from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import { createApiRouter } from './api.js';
import { closeDefaultDb, resolveDatabasePath } from './db.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

export function createApp() {
  const app = express();
  app.set('trust proxy', 1);
  app.disable('x-powered-by');
  app.use(express.json({ limit: '2mb' }));
  app.use('/api', createApiRouter());

  // Serve built frontend in production if dist/ exists
  const distCandidates = [
    path.resolve(__dirname, '../dist'),
    path.resolve(__dirname, '../../dist'),
  ];
  const distDir = distCandidates.find((d) => fs.existsSync(path.join(d, 'index.html')));

  if (distDir) {
    app.use(
      express.static(distDir, {
        setHeaders(res, filePath) {
          const normalized = filePath.split(path.sep).join('/');
          if (normalized.endsWith('/index.html')) {
            res.setHeader('Cache-Control', 'no-cache');
          } else if (normalized.includes('/assets/')) {
            res.setHeader('Cache-Control', 'public, max-age=31536000, immutable');
          } else {
            res.setHeader('Cache-Control', 'public, max-age=86400');
          }
        },
      })
    );
    app.get('/{*splat}', (_req, res) => {
      res.setHeader('Cache-Control', 'no-cache');
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  return app;
}

function getLanAddress(): string | null {
  const nets = os.networkInterfaces();
  for (const list of Object.values(nets)) {
    for (const info of list ?? []) {
      if (info.family === 'IPv4' && !info.internal) {
        return info.address;
      }
    }
  }
  return null;
}

const PORT = Number(process.env.PORT || 3001);
const HOST = process.env.HOST || '0.0.0.0';

const app = createApp();
const server = app.listen(PORT, HOST, () => {
  const lan = getLanAddress();
  console.log(`[Three Kingdoms AI] Server running on http://${HOST}:${PORT}`);
  console.log(`[Three Kingdoms AI] SQLite database:  ${resolveDatabasePath()}`);
  if (lan && HOST === '0.0.0.0') {
    console.log(`[Three Kingdoms AI] Network access:   http://${lan}:${PORT}`);
  }
});

let shuttingDown = false;
function shutdown(signal: string): void {
  if (shuttingDown) return;
  shuttingDown = true;
  console.log(`[Three Kingdoms AI] Received ${signal}, shutting down gracefully...`);

  const forceTimer = setTimeout(() => {
    server.closeAllConnections?.();
    closeDefaultDb();
    process.exit(0);
  }, 5_000);
  forceTimer.unref();

  server.close(() => {
    clearTimeout(forceTimer);
    closeDefaultDb();
    process.exit(0);
  });

  // Drain idle keep-alive sockets immediately and close long-lived SSE streams after 1s
  server.closeIdleConnections?.();
  setTimeout(() => {
    server.closeAllConnections?.();
  }, 1_000).unref();
}

process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));
