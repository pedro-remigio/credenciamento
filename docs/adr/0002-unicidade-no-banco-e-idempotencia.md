# 0002 — Unicidade garantida pelo banco e chave de idempotência por pedido

- Status: aceita
- Data: 2026-12-18

## Contexto

Na v1, uma "reserva" por linha nas Propriedades do script, mais a trava geral do Apps Script, impedia dois balcões
de credenciar a mesma pessoa. Funcionou, mas é código delicado (vencimento de reserva, gravação pendente, releitura).
A fila sem internet reenvia pedidos cuja resposta se perdeu.

## Decisão

- Índice único parcial no Postgres: um credenciamento sem cancelamento por `(evento, participante)`.
  Quem grava primeiro vence; o segundo recebe a violação e o caso de uso responde "já credenciado, por quem, quando".
- Cada pedido carrega uma `Idempotency-Key` gerada no balcão e guardada com o credenciamento. Reenviar a mesma
  chave devolve o resultado original; a mesma chave para outra pessoa é recusada.
- A identidade do participante é um UUID, nunca a posição numa planilha.

## Consequências

- A regra de duplicidade fica numa linha de SQL, testada por concorrência (50 pedidos simultâneos, 1 vence).
- Some todo o código de reserva, vencimento e "linha deslocada" da v1.
- O adaptador em memória imita o índice único checando e gravando sem `await` no meio.
