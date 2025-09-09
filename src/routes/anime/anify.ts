import { FastifyRequest, FastifyReply, FastifyInstance, RegisterOptions } from 'fastify';
import { ANIME } from '@consumet/extensions';

const routes = async (fastify: FastifyInstance, options: RegisterOptions) => {
  const anify = new ANIME.Anify();

  //  Root endpoint
  fastify.get('/', (_, rp) => {
    rp.status(200).send({
      intro: `Welcome to the Anify provider: ${process.env.ANIFY_URL || 'https://anify.tv/'}`,
      routes: [
        '/search/:query',
        '/info?id=:id',
        '/watch?episodeId=&episodeNumber=&animeId=',
      ],
      documentation: 'https://docs.consumet.org/#tag/anify',
    });
  });

  //  Search route
  fastify.get('/search/:query', async (request: FastifyRequest, reply: FastifyReply) => {
    const query = (request.params as { query: string }).query;
    if (!query) {
      return reply.status(400).send({ message: 'query parameter is required' });
    }

    try {
      const res = await anify.search(query);
      reply.send(res);
    } catch (err) {
      reply.status(500).send({ message: 'Search failed', error: String(err) });
    }
  });

  //  Info route
  fastify.get('/info', async (request: FastifyRequest, reply: FastifyReply) => {
    const id = (request.query as { id?: string }).id;
    if (!id) {
      return reply.status(400).send({ message: 'id query parameter is required' });
    }

    try {
      const res = await anify.fetchAnimeInfo(id);
      reply.send(res);
    } catch (err) {
      reply.status(404).send({ message: 'Anime info not found', error: String(err) });
    }
  });

  //  Watch route
  fastify.get('/watch', async (request: FastifyRequest, reply: FastifyReply) => {
    const { episodeId, episodeNumber, animeId } = request.query as {
      episodeId?: string;
      episodeNumber?: string;
      animeId?: string;
    };

    if (!episodeId || !episodeNumber || !animeId) {
      return reply.status(400).send({
        message: 'episodeId, episodeNumber, and animeId are all required',
      });
    }

    const epNum = Number(episodeNumber);
    const aniId = Number(animeId);

    if (isNaN(epNum) || isNaN(aniId)) {
      return reply.status(400).send({
        message: 'episodeNumber and animeId must be valid numbers',
      });
    }

    try {
      const res = await anify.fetchEpisodeSources(episodeId, epNum, aniId);
      reply.send(res);
    } catch (err) {
      reply.status(404).send({
        message: 'Episode not found or unable to fetch sources',
        error: String(err),
      });
    }
  });
};

export default routes;
