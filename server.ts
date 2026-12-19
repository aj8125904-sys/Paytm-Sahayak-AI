import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { createApiApp } from './server/app';
import { safeLog } from './server/security';

const PORT = Number(process.env.PORT || 3000);
const isProd = process.env.NODE_ENV === 'production';

async function bootstrap() {
  const app = createApiApp();

  if (!isProd) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      const indexHtml = path.join(distDir, 'index.html');
      if (fs.existsSync(indexHtml)) {
        res.sendFile(indexHtml);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    safeLog('server_started', { port: PORT, mode: isProd ? 'production' : 'development' });
  });
}

bootstrap().catch((err) => {
  safeLog('server_boot_failed', { message: err instanceof Error ? err.message : String(err) });
  process.exit(1);
});
