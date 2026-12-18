# 0003 — A busca continua rodando no aparelho do balcão

- Status: aceita
- Data: 2026-12-18

## Contexto

A busca tolerante da v1 (chave fonética, distância de edição, CPF com um dígito errado) roda no navegador sobre a
lista inteira. Isso a deixa instantânea e funcionando sem internet, que é quando o balcão mais precisa dela.

## Decisão

- A busca vira código de domínio puro em `src/modules/cadastro/domain/busca.ts`, usado pelo front.
- O porte é fiel: um teste de caracterização compara o resultado com a cópia literal da v1 (`test/legado/`) em 1.573 buscas, incluindo buscas vagas, com erro e por CPF.
- Qualquer mudança de comportamento passa pelo eval (`npm run eval`): 300 buscas sintéticas, acerto@1, acerto@5 e
  média de resultados. A CI reprova se alguma métrica piorar.

## Consequências

- A lista do evento vai para o aparelho da recepção. Mitigações (LGPD): só recepcionistas recebem o CPF completo,
  só durante o evento, e a lista nunca é salva no navegador.
- Melhorar a busca deixa de ser "no olho": o primeiro alvo é a busca por som, com 69,8% de acerto@1 no baseline.
