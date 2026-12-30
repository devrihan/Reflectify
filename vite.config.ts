import { mkdirSync, readFileSync } from 'node:fs';
import { defineConfig, loadEnv, type Plugin } from 'vite';
import react from '@vitejs/plugin-react';
import type { Database } from './api/_db';
import { POST as community } from './api/community';
import { POST as summary } from './api/summary';
import { POST as token } from './api/token';

const routes: Record<string, (request: Request) => Promise<Response>> = {
  '/api/token': token,
  '/api/summary': summary,
  '/api/community': community,
};

/** A small Postgres inside this process, stored in .data. Only used while developing. */
async function openLocalDatabase(): Promise<Database> {
  const { PGlite } = await import('@electric-sql/pglite');
  mkdirSync('.data', { recursive: true });
  const db = await PGlite.create(process.env.COMMUNITY_DATA ?? '.data/community');
  await db.exec(readFileSync('db/community.sql', 'utf8'));
  // So the review page can be tried without a separate account.
  await db.exec('alter table reflectify.members alter column moderator set default true');
  return db;
}

/** Runs the files in api/ during `npm run dev`; in production the host runs them. */
function localApi(): Plugin {
  return {
    name: 'local-api',
    configureServer(server) {
      if (!process.env.DATABASE_URL) globalThis.localCommunityDb ??= openLocalDatabase();
      server.middlewares.use(async (req, res, next) => {
        const handler = routes[(req.url ?? '').split('?')[0]];
        if (!handler) return next();
        if (req.method !== 'POST') {
          res.statusCode = 405;
          return res.end();
        }
        try {
          const chunks: Buffer[] = [];
          for await (const chunk of req) chunks.push(chunk as Buffer);
          const response = await handler(
            new Request(`http://${req.headers.host}${req.url}`, {
              method: 'POST',
              headers: {
                host: req.headers.host ?? '',
                origin: req.headers.origin ?? '',
                cookie: req.headers.cookie ?? '',
                'x-real-ip': req.socket.remoteAddress ?? '',
              },
              body: Buffer.concat(chunks).toString('utf8') || undefined,
            })
          );
          res.statusCode = response.status;
          response.headers.forEach((value, name) => res.setHeader(name, value));
          res.end(await response.text());
        } catch (error) {
          next(error);
        }
      });
    },
  };
}

// https://vitejs.dev/config/
export default defineConfig(({ mode }) => {
  // Server-side only: names without the VITE_ prefix are never sent to the browser.
  // Vite re-runs this when .env.local changes, and loadEnv prefers existing variables,
  // so clear what the last run set or an edited key would be ignored.
  for (const name of (process.env.REFLECTIFY_LOADED ?? '').split(',')) {
    if (name) delete process.env[name];
  }
  const env = loadEnv(mode, process.cwd(), ['GEMINI_', 'DATABASE_', 'COMMUNITY_']);
  process.env.REFLECTIFY_LOADED = Object.keys(env).filter((name) => !(name in process.env)).join(',');
  Object.assign(process.env, env);
  return {
    plugins: [react(), localApi()],
  };
});
