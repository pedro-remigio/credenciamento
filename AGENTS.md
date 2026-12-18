# AGENTS.md

Guia para quem mexe neste repositório, pessoa ou agente de IA. Leia antes de mudar código.

## O que é

Sistema de credenciamento de eventos: a recepção procura a pessoa, credencia na porta, e o sistema garante que
ninguém entra duas vezes, mesmo com vários balcões e sem internet. Linguagem do negócio em `CONTEXT.md`;
decisões de arquitetura em `docs/adr/`; contrato da API em `openapi.yaml`.

## Comandos

| Comando              | Faz                                                                   |
| -------------------- | --------------------------------------------------------------------- |
| `npm ci`             | Instala exatamente o que está no lockfile                             |
| `npm run verify`     | Tudo o que a CI roda: lint, tipos, fronteiras, testes e eval da busca |
| `npm test`           | Testes (Vitest)                                                       |
| `npm run eval`       | Eval da busca; falha se alguma métrica piorar em relação ao baseline  |
| `npm run check:arch` | Fronteiras da arquitetura (dependency-cruiser)                        |
| `npm run dev`        | Servidor local com recarga                                            |
| `docker compose up`  | App + Postgres                                                        |

## Regras de arquitetura (a CI reprova quem quebrar)

- Hexagonal: `src/modules/<modulo>/{domain,application,adapters}` + `index.ts` público.
- `domain/` não importa nada além do próprio domínio e de `src/shared/`. Sem Fastify, sem Prisma, sem `Date.now()`:
  o relógio entra pela porta `Relogio`.
- `application/` fala com portas (`portas.ts`), nunca com um adaptador concreto.
- Um módulo usa outro só pelo `index.ts` dele.
- Só `src/main.ts` monta as dependências concretas.

## Como trabalhar

1. Regra de negócio nova ou bug: comece por um teste que falha (TDD). Os testes de regra ficam ao lado do módulo.
2. Mudou a busca? Rode `npm run eval`. Só grave novo baseline (`npm run eval -- --gravar`) se os números
   melhoraram, e diga no PR quais.
3. Não edite `test/legado/`: é a cópia literal da v1 usada nos testes de caracterização.
4. Mudança de API começa no `openapi.yaml`, depois o código.
5. Commits pequenos na `main` via PR curto (trunk-based). Funcionalidade inacabada entra desligada por feature flag.

## Nunca

- Colocar CPF, senha, token ou cookie em log, mensagem de erro ou fixture com dados reais. As fixtures são fictícias.
- Confiar no corpo do pedido para saber quem é o usuário, o papel ou o evento: isso vem da sessão.
- Salvar a lista de participantes no navegador.
- Desligar uma regra do ESLint ou do dependency-cruiser para "fazer passar".
