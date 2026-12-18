import { horaDoCredenciamento, podeAlterar, type Credenciamento } from '../domain/credenciamento.js';
import type { Credenciamentos, Participantes, Relogio, Sessao } from './portas.js';

export interface PedidoCredenciamento {
  readonly participanteId: string;
  /** Idempotency-Key gerada no balcão; a mesma em cada reenvio da fila offline. */
  readonly chave: string;
  readonly balcao: string;
  /** Hora em que o balcão credenciou sem internet. */
  readonly ocorridoEm?: Date;
}

export type ResultadoCredenciamento =
  | { readonly tipo: 'credenciado'; readonly novo: boolean; readonly credenciamento: Credenciamento }
  | { readonly tipo: 'ja-credenciado'; readonly por: string; readonly em: Date }
  | { readonly tipo: 'pendencia'; readonly motivo: string }
  | { readonly tipo: 'chave-reutilizada' }
  | { readonly tipo: 'nao-encontrado' }
  | { readonly tipo: 'sem-permissao' };

interface Deps {
  readonly participantes: Participantes;
  readonly credenciamentos: Credenciamentos;
  readonly relogio: Relogio;
}

const respostaPara = (sessao: Sessao, ativo: Credenciamento): ResultadoCredenciamento =>
  ativo.por === sessao.membroId
    ? { tipo: 'credenciado', novo: false, credenciamento: ativo } // a mesma recepcionista confirmando
    : { tipo: 'ja-credenciado', por: ativo.por, em: ativo.em }; // regras 1 e 5: vale o primeiro

export const credenciar =
  ({ participantes, credenciamentos, relogio }: Deps) =>
  async (sessao: Sessao, pedido: PedidoCredenciamento): Promise<ResultadoCredenciamento> => {
    if (!podeAlterar(sessao.papel)) return { tipo: 'sem-permissao' };
    const p = await participantes.obter(sessao.eventoId, pedido.participanteId);
    if (!p) return { tipo: 'nao-encontrado' };

    const mesmoPedido = await credenciamentos.porChave(sessao.eventoId, pedido.chave);
    if (mesmoPedido) {
      return mesmoPedido.participanteId === p.id
        ? { tipo: 'credenciado', novo: false, credenciamento: mesmoPedido }
        : { tipo: 'chave-reutilizada' };
    }

    const ativo = await credenciamentos.ativo(sessao.eventoId, p.id);
    if (ativo) return respostaPara(sessao, ativo);
    if (p.pendencia) return { tipo: 'pendencia', motivo: p.pendencia };

    const novo: Credenciamento = {
      eventoId: sessao.eventoId,
      participanteId: p.id,
      em: horaDoCredenciamento(pedido.ocorridoEm, relogio.agora()),
      por: sessao.membroId,
      balcao: pedido.balcao,
      chave: pedido.chave,
      cancelamento: null,
    };
    if ((await credenciamentos.inserir(novo)) === 'ok')
      return { tipo: 'credenciado', novo: true, credenciamento: novo };

    // outro balcão gravou entre a leitura e a escrita: o armazenamento decidiu quem foi o primeiro
    const vencedor = await credenciamentos.ativo(sessao.eventoId, p.id);
    if (!vencedor) throw new Error('Credenciamento recusado por duplicidade, mas nenhum ativo encontrado.');
    return respostaPara(sessao, vencedor);
  };
