# Linguagem do negócio

Os nomes abaixo são usados igual no código, nos testes, na API e na conversa com o cliente.

## Módulos

| Módulo         | Tipo      | Responsabilidade                                                           |
| -------------- | --------- | -------------------------------------------------------------------------- |
| Credenciamento | Principal | Credenciar, cancelar, regras de pendência e duplicidade, fila sem internet |
| Cadastro       | Apoio     | Organizações, eventos, participantes, importação da lista, busca           |
| Acesso         | Genérico  | Equipe do evento, papéis, login e sessões                                  |
| Painel         | Apoio     | Contadores e chegadas por horário, regional e recepcionista (só leitura)   |

## Termos

| Termo          | Significado                                                                                |
| -------------- | ------------------------------------------------------------------------------------------ |
| Organização    | Quem contrata o sistema (ex.: um sindicato)                                                |
| Evento         | Uma festa ou encontro, com data, local e lista de participantes                            |
| Participante   | Pessoa da lista: Titular (associado, convidado, funcionário) ou Acompanhante de um titular |
| Credenciamento | O registro de que o participante entrou: quando, em qual balcão, por quem                  |
| Pendência      | Problema cadastral que impede credenciar até alguém resolver                               |
| Recepcionista  | Membro da equipe que credencia e cancela                                                   |
| Observador     | Membro da equipe que só vê (na v1, "leitor")                                               |
| Balcão         | O aparelho de onde saiu o credenciamento; tem fila própria quando fica sem internet        |
| Chave          | A `Idempotency-Key` de um pedido de credenciamento; repetir a chave repete o resultado     |

## Regras

1. Um participante tem no máximo um credenciamento ativo por evento (índice único no banco).
2. Participante com pendência não é credenciado; a pendência volta para a tela.
3. O mesmo pedido (mesma chave) devolve o resultado original, sem duplicar. A mesma chave para outra pessoa é recusada.
4. Um credenciamento feito sem internet guarda a hora do aparelho, aceita só se for das últimas 12 h e não no futuro.
5. Se o pedido offline chega e outro balcão já credenciou, vale o primeiro; o segundo vira conflito para conferir.
6. Cancelar é um fato novo no histórico (quem, quando, motivo obrigatório), nunca um apagamento.
7. Observador nunca credencia nem cancela, e quem barra é o servidor.

Cada regra tem teste com o número dela em `src/modules/credenciamento/credenciamento.test.ts`.
