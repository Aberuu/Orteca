import http from 'node:http';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import { createApiApp, UPLOADS_DIR } from './src/server/app.js';

const PORT = Number(process.env.PORT ?? 3000);
const HOST = process.env.HOST?.trim();

async function startServer() {
  const app = createApiApp();
  const httpServer = http.createServer(app);

  app.use(
    '/uploads',
    express.static(UPLOADS_DIR, {
      maxAge: '7d',
      fallthrough: false,
    })
  );

  app.use(
    (
      err: Error & { status?: number },
      req: Request,
      res: Response,
      next: NextFunction
    ) => {
      if (req.path.startsWith('/uploads')) {
        res.status(404).send('Image not found.');
        return;
      }
      next(err);
    }
  );

  if (process.env.NODE_ENV !== 'production') {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: {
        middlewareMode: true,
        hmr: process.env.DISABLE_HMR === 'true' ? false : { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve('dist');
    app.use(express.static(distDir));
    app.use((_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  }

  // Omit explicit host so Node binds dual-stack (IPv6 ::1 + IPv4 127.0.0.1) on Windows.
  const onListening = () => {
    const addr = httpServer.address();
    const activePort =
      typeof addr === 'object' && addr ? addr.port : PORT;
    console.log(
      `[orteca-server] Running on http://localhost:${activePort} (mode: ${process.env.NODE_ENV || 'development'})`
    );
    if (!process.env.ADMIN_PASSWORD) {
      console.log(
        '[orteca-server] ADMIN_PASSWORD not set in .env; using local default "orteca-admin".'
      );
    }
  };
  if (HOST) {
    httpServer.listen(PORT, HOST, onListening);
  } else {
    httpServer.listen(PORT, onListening);
  }
}

startServer().catch((err) => {
  console.error('[orteca-server] Fatal startup error:', err);
  process.exit(1);
});
