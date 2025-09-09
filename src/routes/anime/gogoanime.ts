import { FastifyRequest, FastifyReply, FastifyInstance, RegisterOptions } from 'fastify';
import { ANIME } from '@consumet/extensions';
import { StreamingServers } from '@consumet/extensions/dist/models';
import cache from '../../utils/cache';
import { redis } from '../../main';
import { Redis } from 'ioredis';

const routes = async (fastify: FastifyInstance, options: RegisterOptions) => {
  const gogoanime = new ANIME.Gogoanime(process.env.GOGOANIME_URL || 'https://gogoanime.by');
  const redisCacheTime = 60 * 60; // 1 hour
  const redisPrefix = 'gogoanime:';

  // 📌 Root route
  fastify.get('/', (_, rp) => {
    rp.status(200).send({
      intro: `Welcome to the gogoanime provider: ${process.env.GOGOANIME_URL || 'https://gogoanime.by'}`,
      routes: [
        '/search/:query',
        '/info/:id',
        '/watch/:episodeId',
        '/servers/:episodeId',
        '/genre/:genre',
        '/genre/list',
        '/top-airing',
        '/movies',
        '/popular',
        '/recent-episodes',
        '/anime-list',
        '/download',
      ],
      documentation: 'https://docs.consumet.org/#tag/gogoanime',
    });
  });

  // 🔍 Search anime
  fastify.get('/search/:query', async (request, reply) => {
    try {
      const query = (request.params as { query: string }).query;
      const page = Number((request.query as { page?: number }).page ?? 1);

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}search;${page};${query}`,
        () => gogoanime.search(query, page),
        redisCacheTime,
      ) : await gogoanime.search(query, page);

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Search failed', error: String(err) });
    }
  });

  // 📖 Anime info
  fastify.get('/info/:id', async (request, reply) => {
    try {
      const id = decodeURIComponent((request.params as { id: string }).id);

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}info;${id}`,
        () => gogoanime.fetchAnimeInfo(id),
        redisCacheTime,
      ) : await gogoanime.fetchAnimeInfo(id);

      reply.send(res);
    } catch (err) {
      reply.status(404).send({ message: 'Anime info not found', error: String(err) });
    }
  });

  // 🎥 Watch episode streams
  fastify.get('/watch/:episodeId', async (request, reply) => {
    try {
      const episodeId = (request.params as { episodeId: string }).episodeId;
      const server = (request.query as { server?: StreamingServers }).server;

      if (server && !Object.values(StreamingServers).includes(server)) {
        return reply.status(400).send({ message: 'Invalid server' });
      }

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}watch;${server ?? 'default'};${episodeId}`,
        () => gogoanime.fetchEpisodeSources(episodeId, server),
        redisCacheTime,
      ) : await gogoanime.fetchEpisodeSources(episodeId, server);

      reply.send(res);
    } catch (err) {
      reply.status(404).send({ message: 'Episode not found', error: String(err) });
    }
  });

  // 🎞️ Episode servers
  fastify.get('/servers/:episodeId', async (request, reply) => {
    try {
      const episodeId = (request.params as { episodeId: string }).episodeId;

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}servers;${episodeId}`,
        () => gogoanime.fetchEpisodeServers(episodeId),
        redisCacheTime,
      ) : await gogoanime.fetchEpisodeServers(episodeId);

      reply.send(res);
    } catch (err) {
      reply.status(404).send({ message: 'Servers not found', error: String(err) });
    }
  });

  // 📚 Genre list
  fastify.get('/genre/list', async (_, reply) => {
    try {
      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}genre-list`,
        () => gogoanime.fetchGenreList(),
        redisCacheTime * 24,
      ) : await gogoanime.fetchGenreList();

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Genre list failed', error: String(err) });
    }
  });

  // 📚 Genre info
  fastify.get('/genre/:genre', async (request, reply) => {
    try {
      const genre = (request.params as { genre: string }).genre;
      const page = Number((request.query as { page?: number }).page ?? 1);

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}genre;${page};${genre}`,
        () => gogoanime.fetchGenreInfo(genre, page),
        redisCacheTime,
      ) : await gogoanime.fetchGenreInfo(genre, page);

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Genre fetch failed', error: String(err) });
    }
  });

  // ⭐ Top airing
  fastify.get('/top-airing', async (request, reply) => {
    try {
      const page = Number((request.query as { page?: number }).page ?? 1);

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}top-airing;${page}`,
        () => gogoanime.fetchTopAiring(page),
        redisCacheTime,
      ) : await gogoanime.fetchTopAiring(page);

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Top airing failed', error: String(err) });
    }
  });

  // 🎬 Movies
  fastify.get('/movies', async (request, reply) => {
    try {
      const page = Number((request.query as { page?: number }).page ?? 1);

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}movies;${page}`,
        () => gogoanime.fetchRecentMovies(page),
        redisCacheTime,
      ) : await gogoanime.fetchRecentMovies(page);

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Movies fetch failed', error: String(err) });
    }
  });

  // 🔥 Popular
  fastify.get('/popular', async (request, reply) => {
    try {
      const page = Number((request.query as { page?: number }).page ?? 1);

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}popular;${page}`,
        () => gogoanime.fetchPopular(page),
        redisCacheTime,
      ) : await gogoanime.fetchPopular(page);

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Popular fetch failed', error: String(err) });
    }
  });

  // 🆕 Recent episodes
  fastify.get('/recent-episodes', async (request, reply) => {
    try {
      const type = Number((request.query as { type?: number }).type ?? 1);
      const page = Number((request.query as { page?: number }).page ?? 1);

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}recent-episodes;${page};${type}`,
        () => gogoanime.fetchRecentEpisodes(page, type),
        redisCacheTime,
      ) : await gogoanime.fetchRecentEpisodes(page, type);

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Recent episodes failed', error: String(err) });
    }
  });

  // 📃 Anime list
  fastify.get('/anime-list', async (request, reply) => {
    try {
      const page = Number((request.query as { page?: number }).page ?? 1);

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}anime-list;${page}`,
        () => gogoanime.fetchAnimeList(page),
        redisCacheTime,
      ) : await gogoanime.fetchAnimeList(page);

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Anime list failed', error: String(err) });
    }
  });

  // ⬇️ Download link
  fastify.get('/download', async (request, reply) => {
    try {
      const downloadLink = (request.query as { link?: string }).link;
      if (!downloadLink) return reply.status(400).send({ message: 'Invalid link' });

      const res = redis ? await cache.fetch(
        redis as Redis,
        `${redisPrefix}download-${downloadLink}`,
        () => gogoanime.fetchDirectDownloadLink(downloadLink),
        redisCacheTime * 24,
      ) : await gogoanime.fetchDirectDownloadLink(downloadLink);

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Download failed', error: String(err) });
    }
  });
};

export default routes;
