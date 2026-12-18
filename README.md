# Credenciamento

Check-in de participantes em eventos: a recepção procura a pessoa pelo nome ou CPF, mesmo com erro de digitação,
credencia na porta, e o sistema garante que ninguém entra duas vezes, mesmo com vários balcões e sem internet.

A v1 (Google Apps Script) credenciou 1.611 pessoas num evento real. Esta é a v2, em reescrita.
Demonstração da v1: https://credenciamento.pedroremigio.com.br

## Estado

| Fase               | Conteúdo                                                                                   | Situação |
| ------------------ | ------------------------------------------------------------------------------------------ | -------- |
| 1. Fundação        | Repositório, documentação, contrato, Docker, CI                                            | Feito    |
| 2. Domínio         | Busca portada com testes de caracterização, eval da busca, regras de credenciamento em TDD | Feito    |
| 3. API e banco     | Rotas do `openapi.yaml`, Prisma, login com Argon2                                          | Próxima  |
| 4. Front e demo    | Tela do balcão em módulos TS, service worker, demo no sistema real                         | —        |
| 5. Vários clientes | Importação, administração de organizações e eventos                                        | —        |
| 6. Ensaio geral    | Teste de carga, roteiro do dia do evento, contrato com LGPD                                | —        |

## Rodar

```bash
npm ci
npm run verify     # lint, tipos, fronteiras da arquitetura, testes e eval
npm run dev        # http://localhost:3000/health
docker compose up  # app + Postgres
```

## Documentação

- `CONTEXT.md` — linguagem do negócio e as 7 regras
- `AGENTS.md` — como trabalhar neste repositório (pessoas e agentes de IA)
- `docs/adr/` — decisões de arquitetura
- `openapi.yaml` — contrato da API
