# 0001 — Monólito modular com arquitetura hexagonal

- Status: aceita
- Data: 2026-12-18

## Contexto

A v1 rodou num evento com 1.611 pessoas em dois arquivos de Apps Script (cerca de 1.880 linhas de HTML/JS e 600 de
`.gs`), sem testes, presa às cotas do Google e a um evento por planilha. O sistema vai ser vendido para outros
eventos e mostrado no portfólio.

## Decisão

Um único serviço em TypeScript (Node 22, Fastify, PostgreSQL via Prisma), dividido em módulos pelos contextos do
domínio (`CONTEXT.md`). Cada módulo é hexagonal: `domain/` puro, `application/` com casos de uso e portas,
`adapters/` com a tecnologia. O dependency-cruiser reprova na CI os imports que quebram essas fronteiras.

## Consequências

- Um só deploy e um só banco: simples de operar no dia do evento.
- As regras são testadas sem banco e sem rede, em milissegundos.
- Trocar banco, forma de importar ou telemetria é trocar um adaptador.
- Microsserviços, Kubernetes e mensageria ficam de fora até existir um problema que peça isso (ver o plano de
  arquitetura, seção "O que fica de fora").
