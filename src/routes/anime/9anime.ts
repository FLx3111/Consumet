import { FastifyRequest, FastifyReply, FastifyInstance, RegisterOptions } from 'fastify';
import { ANIME } from '@consumet/extensions';
import { StreamingServers } from '@consumet/extensions/dist/models';

const routes = async (fastify: FastifyInstance, options: RegisterOptions) => {
  const nineanime = new ANIME.NineAnime(
    process.env.NINE_ANIME_HELPER_URL,
    {
      url: process.env.NINE_ANIME_PROXY as string,
    },
    process.env?.NINE_ANIME_HELPER_KEY as string,
  );

  // 📌 Root
  fastify.get('/', (_, rp) => {
    rp.status(200).send({
      intro: `Welcome to the 9anime provider: ${process.env.NINE_ANIME_PROXY || 'https://9anime.id/'}`,
      routes: [
        '/search/:query',
        '/info/:id',
        '/watch/:episodeId',
        '/servers/:episodeId',
        '/helper?action=...&query=...',
      ],
      documentation: 'https://docs.consumet.org/#tag/9anime',
    });
  });

  // 🔍 Search anime
  fastify.get('/search/:query', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const query = (request.params as { query: string }).query;
      const page = Number((request.query as { page?: number }).page ?? 1);

      if (!query) return reply.status(400).send({ message: 'query is required' });

      const res = await nineanime.search(query, page);
      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Search failed', error: String(err) });
    }
  });

  // 📖 Anime info
  fastify.get('/info/:id', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const id = (request.params as { id: string }).id;
      if (!id) return reply.status(400).send({ message: 'id is required' });

      const res = await nineanime.fetchAnimeInfo(id);
      reply.send(res);
    } catch (err) {
      reply.status(404).send({ message: 'Anime info not found', error: String(err) });
    }
  });

  // 🎥 Watch episode streams
  fastify.get('/watch/:episodeId', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const episodeId = (request.params as { episodeId: string }).episodeId;
      const server = (request.query as { server?: StreamingServers }).server;

      if (!episodeId) return reply.status(400).send({ message: 'episodeId is required' });
      if (server && !Object.values(StreamingServers).includes(server)) {
        return reply.status(400).send({ message: 'Invalid server' });
      }

      const res = await nineanime.fetchEpisodeSources(episodeId, server);
      reply.send(res);
    } catch (err) {
      reply.status(404).send({ message: 'Episode not found', error: String(err) });
    }
  });

  // 🎞️ Episode servers
  fastify.get('/servers/:episodeId', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const episodeId = (request.params as { episodeId: string }).episodeId;
      if (!episodeId) return reply.status(400).send({ message: 'episodeId is required' });

      const res = await nineanime.fetchEpisodeServers(episodeId);
      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Servers fetch failed', error: String(err) });
    }
  });

  // 🛠️ Helper utilities
  fastify.get('/helper', async (request: FastifyRequest, reply: FastifyReply) => {
    try {
      const { action, query } = request.query as { action?: string; query?: string };
      if (!action) return reply.status(400).send({ message: 'action is required' });
      if (!query) return reply.status(400).send({ message: 'query is required' });

      let res: any;
      switch (action) {
        case 'vrf':
          res = await nineanime.ev(query, true);
          break;
        case 'searchVrf':
          res = await nineanime.searchVrf(query, true);
          break;
        case 'decrypt':
          res = await nineanime.decrypt(query, true);
          break;
        case 'vizcloud':
          res = await nineanime.vizcloud(query);
          break;
        default:
          res = await nineanime.customRequest(query, action);
          break;
      }

      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Helper request failed', error: String(err) });
    }
  });
};

export default routes;
