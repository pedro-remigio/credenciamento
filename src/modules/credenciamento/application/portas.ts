import type { Cancelamento, Credenciamento, Papel, Participante } from '../domain/credenciamento.js';

/** Quem está logado: o servidor monta isto a partir da sessão, nunca do corpo do pedido (OWASP A01). */
export interface Sessao {
  readonly membroId: string;
  readonly papel: Papel;
  readonly eventoId: string;
}

export interface Participantes {
  obter(eventoId: string, participanteId: string): Promise<Participante | null>;
}

export interface Credenciamentos {
  ativo(eventoId: string, participanteId: string): Promise<Credenciamento | null>;
  porChave(eventoId: string, chave: string): Promise<Credenciamento | null>;
  /** Deve garantir no armazenamento um só ativo por participante e evento (regra 1): no Postgres, índice único. */
  inserir(c: Credenciamento): Promise<'ok' | 'ja-existe'>;
  cancelar(
    eventoId: string,
    participanteId: string,
    cancelamento: Cancelamento,
  ): Promise<'ok' | 'nao-credenciado'>;
}

export interface Relogio {
  agora(): Date;
}
