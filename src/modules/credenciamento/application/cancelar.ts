import { podeAlterar } from '../domain/credenciamento.js';
import type { Credenciamentos, Participantes, Relogio, Sessao } from './portas.js';

export type ResultadoCancelamento =
  | { readonly tipo: 'cancelado' }
  | { readonly tipo: 'nao-credenciado' }
  | { readonly tipo: 'motivo-obrigatorio' }
  | { readonly tipo: 'nao-encontrado' }
  | { readonly tipo: 'sem-permissao' };

interface Deps {
  readonly participantes: Participantes;
  readonly credenciamentos: Credenciamentos;
  readonly relogio: Relogio;
}

/** Regra 6: cancelar grava quem, quando e por quê; o registro original continua no histórico. */
export const cancelar =
  ({ participantes, credenciamentos, relogio }: Deps) =>
  async (
    sessao: Sessao,
    pedido: { participanteId: string; motivo: string },
  ): Promise<ResultadoCancelamento> => {
    if (!podeAlterar(sessao.papel)) return { tipo: 'sem-permissao' };
    const motivo = pedido.motivo.trim();
    if (!motivo) return { tipo: 'motivo-obrigatorio' };
    const p = await participantes.obter(sessao.eventoId, pedido.participanteId);
    if (!p) return { tipo: 'nao-encontrado' };
    const r = await credenciamentos.cancelar(sessao.eventoId, p.id, {
      em: relogio.agora(),
      por: sessao.membroId,
      motivo,
    });
    return r === 'ok' ? { tipo: 'cancelado' } : { tipo: 'nao-credenciado' };
  };
