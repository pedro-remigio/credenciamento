import { criarApp } from './app.js';

// Composition root: o único lugar que conhece adaptadores concretos.
const app = criarApp();
const porta = Number(process.env.PORT ?? 3000);

for (const sinal of ['SIGTERM', 'SIGINT'] as const) {
  process.once(sinal, () => void app.close().then(() => process.exit(0)));
}

await app.listen({ host: '0.0.0.0', port: porta });
