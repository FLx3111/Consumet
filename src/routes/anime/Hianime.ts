import { FastifyRequest, FastifyReply, FastifyInstance, RegisterOptions } from 'fastify';
import { ANIME } from '@consumet/extensions';
import { StreamingServers, SubOrSub } from '@consumet/extensions/dist/models';

const routes = async (fastify: FastifyInstance, options: RegisterOptions) => {
  // Use Hianime provider (Zoro got merged here)
  const hianime = new ANIME.Hianime(process.env.HIANIME_URL || "hianime.to");
  const baseUrl = `https://${process.env.HIANIME_URL || "hianime.to"}`;

  // Root route: overview
  fastify.get('/', async (_, rp) => {
    rp.status(200).send({
      intro: `Welcome to the HiAnime provider: check out the provider's website @ ${baseUrl}`,
      routes: [
        '/:query',
        '/recent-episodes',
        '/top-airing',
        '/most-popular',
        '/most-favorite',
        '/latest-completed',
        '/recent-added',
        '/info?id',
        '/watch/:episodeId',
        '/genre/list',
        '/genre/:genre',
        '/movies',
        '/ona',
        '/ova',
        '/specials',
        '/tv',
      ],
      documentation: 'https://docs.consumet.org/#tag/hianime',
    });
  });

  // Search anime
  fastify.get('/:query', async (request: FastifyRequest, reply: FastifyReply) => {
    const query = (request.params as { query: string }).query;
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.search(query, page);
    reply.status(200).send(res);
  });

  // Recent episodes
  fastify.get('/recent-episodes', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchRecentlyUpdated(page);
    reply.status(200).send(res);
  });

  // Top airing
  fastify.get('/top-airing', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchTopAiring(page);
    reply.status(200).send(res);
  });

  // Most popular
  fastify.get('/most-popular', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchMostPopular(page);
    reply.status(200).send(res);
  });

  // Most favorite
  fastify.get('/most-favorite', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchMostFavorite(page);
    reply.status(200).send(res);
  });

  // Latest completed
  fastify.get('/latest-completed', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchLatestCompleted(page);
    reply.status(200).send(res);
  });

  // Recently added
  fastify.get('/recent-added', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchRecentlyAdded(page);
    reply.status(200).send(res);
  });

  // Anime info
  fastify.get('/info', async (request: FastifyRequest, reply: FastifyReply) => {
    const id = (request.query as { id: string }).id;
    const res = await hianime.fetchAnimeInfo(id);
    reply.status(200).send(res);
  });

  // Watch / Episode sources
  fastify.get('/watch/:episodeId', async (request: FastifyRequest, reply: FastifyReply) => {
    const episodeId = (request.params as { episodeId: string }).episodeId;

    let dub = (request.query as { dub?: string | boolean }).dub;
    if (dub === 'true' || dub === '1') dub = true;
    else dub = false;

    const server = (request.query as { server: string }).server || StreamingServers.VidStreaming;
    const res = await hianime.fetchEpisodeSources(episodeId, server, dub ? SubOrSub.DUB : SubOrSub.SUB);
    reply.status(200).send(res);
  });

  // Genre list
  fastify.get('/genre/list', async (_: FastifyRequest, reply: FastifyReply) => {
    const res = await hianime.fetchGenreList();
    reply.status(200).send(res);
  });

  // Genre search
  fastify.get('/genre/:genre', async (request: FastifyRequest, reply: FastifyReply) => {
    const genre = (request.params as { genre: string }).genre;
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchAnimeByGenre(genre, page);
    reply.status(200).send(res);
  });

  // Movies
  fastify.get('/movies', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchMovies(page);
    reply.status(200).send(res);
  });

  // ONA
  fastify.get('/ona', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchONA(page);
    reply.status(200).send(res);
  });

  // OVA
  fastify.get('/ova', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchOVA(page);
    reply.status(200).send(res);
  });

  // Specials
  fastify.get('/specials', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchSpecials(page);
    reply.status(200).send(res);
  });

  // TV shows
  fastify.get('/tv', async (request: FastifyRequest, reply: FastifyReply) => {
    const page = Number((request.query as { page?: string }).page) || 1;
    const res = await hianime.fetchTVSeries(page);
    reply.status(200).send(res);
  });
};

export default routes;
