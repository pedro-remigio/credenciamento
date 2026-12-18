import Fastify, { type FastifyServerOptions } from 'fastify';

/** Monta o servidor HTTP (adaptador de entrada). As rotas do contrato openapi.yaml entram na fase 3. */
export function criarApp(opts: FastifyServerOptions = {}) {
  const app = Fastify({
    // logs em JSON; dados pessoais e segredos nunca vão para o log (OWASP A09, LGPD)
    logger: { redact: ['req.headers.authorization', 'req.headers.cookie', '*.cpf', '*.senha', '*.password'] },
    ...opts,
  });
  app.get('/health', async () => ({ status: 'ok' }));
  return app;
}
