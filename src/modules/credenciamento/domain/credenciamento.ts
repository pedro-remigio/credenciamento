/** Regras do credenciamento. Sem framework, sem banco, sem relógio do sistema (ADR 0001). */

export type Papel = 'recepcionista' | 'observador';

export interface Participante {
  readonly id: string;
  readonly eventoId: string;
  readonly nome: string;
  readonly tipo: 'Titular' | 'Acompanhante';
  /** Problema cadastral que impede credenciar (regra 2); null quando está tudo certo. */
  readonly pendencia: string | null;
}

export interface Cancelamento {
  readonly em: Date;
  readonly por: string;
  readonly motivo: string;
}

export interface Credenciamento {
  readonly eventoId: string;
  readonly participanteId: string;
  readonly em: Date;
  readonly por: string;
  readonly balcao: string;
  /** Idempotency-Key do pedido que criou este registro (regra 3). */
  readonly chave: string;
  readonly cancelamento: Cancelamento | null;
}

const JANELA_OFFLINE_MS = 12 * 3600_000;
const FOLGA_RELOGIO_MS = 60_000;

/** Regra 4: vale a hora do aparelho só se for das últimas 12 horas e não estiver no futuro. */
export function horaDoCredenciamento(informada: Date | undefined, agora: Date): Date {
  if (!informada) return agora;
  const dif = agora.getTime() - informada.getTime();
  const valida = dif >= -FOLGA_RELOGIO_MS && dif <= JANELA_OFFLINE_MS;
  return valida ? informada : agora;
}

export const podeAlterar = (papel: Papel): boolean => papel === 'recepcionista'; // regra 7
