require('dotenv').config();
import Redis from 'ioredis';
import Fastify from 'fastify';
import FastifyCors from '@fastify/cors';
import chalk from 'chalk';
import fs from 'fs';

// Route imports
import books from './routes/books';
import anime from './routes/anime';
import manga from './routes/manga';
import lightnovels from './routes/light-novels';
import movies from './routes/movies';
import meta from './routes/meta';
import news from './routes/news';
import Utils from './utils';

// 1. Global error handlers
process.on('uncaughtException', (error) => {
  console.error('CRITICAL (uncaughtException):', error);
});
process.on('unhandledRejection', (reason) => {
  console.error('CRITICAL (unhandledRejection):', reason);
});

// 2. Redis setup (optional)
export const redis = process.env.REDIS_HOST
  ? new Redis({
      host: process.env.REDIS_HOST,
      port: Number(process.env.REDIS_PORT),
      password: process.env.REDIS_PASSWORD,
    })
  : null;

// 3. Fastify instance
const fastify = Fastify({ logger: true, maxParamLength: 1000 });
const isDemo = process.env.NODE_ENV === 'DEMO';

(async () => {
  try {
    // 4. Optional demo mode session logic
    if (isDemo) {
      const sessionMap = new Map<string, number>();
      const sessionTTL = 1000 * 60 * 60 * 5; // 5 hrs

      fastify.addHook('onRequest', (req, reply, done) => {
        const now = Date.now();
        const ip = req.ip;
        const expires = sessionMap.get(ip);
        if (!expires || expires < now) {
          return req.url === '/apidemo' ? done() : reply.redirect('/apidemo');
        }
        return req.url === '/apidemo'
          ? reply.redirect('/')
          : done();
      });

      fastify.post('/apidemo', (req, reply) => {
        const ip = req.ip;
        sessionMap.set(ip, Date.now() + sessionTTL);
        reply.redirect('/');
      });

      fastify.get('/apidemo', (_, reply) => {
        try {
          const html = fs.readFileSync(__dirname + '/../demo/apidemo.html');
          return reply.type('text/html').send(html);
        } catch {
          return reply.status(500).send({ message: 'Demo page load failed' });
        }
      });

      setInterval(() => {
        const now = Date.now();
        for (const [ip, exp] of sessionMap) {
          if (exp < now) sessionMap.delete(ip);
        }
      }, 1000 * 60 * 60); // clean every hour
    }

    // 5. CORS registration
    await fastify.register(FastifyCors, { origin: '*', methods: 'GET' });

    // 6. Startup logs and warnings
    const port = Number(process.env.PORT) || 3000;
    fastify.log.info(`Starting server on port ${port}...`);
    if (!redis) fastify.log.warn('Redis not configured — cache disabled.');
    if (!process.env.TMDB_KEY) fastify.log.warn('TMDB key missing — meta routes may fail.');

    // 7. Register routes
    await fastify.register(books, { prefix: '/books' });
    await fastify.register(anime, { prefix: '/anime' });
    await fastify.register(manga, { prefix: '/manga' });
    await fastify.register(lightnovels, { prefix: '/light-novels' });
    await fastify.register(movies, { prefix: '/movies' });
    await fastify.register(meta, { prefix: '/meta' });
    await fastify.register(news, { prefix: '/news' });
    await fastify.register(Utils, { prefix: '/utils' });

    // 8. Root endpoint
    fastify.get('/', (_, reply) => {
      reply.send(`Welcome to the Consumet API${isDemo ? ' — Demo mode active.' : ''}`);
    });

    // 9. Catch-all 404 handler
    fastify.setNotFoundHandler((_, reply) => {
      reply.status(404).send({ error: 'Page not found', message: '' });
    });

    // 10. Start server
    await fastify.listen({ port, host: '0.0.0.0' });
  } catch (err) {
    fastify.log.error(err);
    process.exit(1);
  }
})();

// 11. For serverless environments (like Next.js)
export default async function handler(req: any, res: any) {
  await fastify.ready();
  fastify.server.emit('request', req, res);
}
