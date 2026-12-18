import type { Cancelamento, Credenciamento, Participante } from '../domain/credenciamento.js';
import type { Credenciamentos, Participantes } from '../application/portas.js';

// Adaptadores em memória: usados nos testes e na demo local. O de Postgres (fase 3) cumpre o mesmo contrato.
// shortcut: perde tudo ao reiniciar o processo, trocar pelo adaptador Prisma antes de qualquer evento real.

const proximoTique = () => new Promise<void>((r) => setImmediate(r)); // simula a ida e volta ao banco

export class ParticipantesEmMemoria implements Participantes {
  readonly #porId = new Map<string, Participante>();
  constructor(iniciais: readonly Participante[] = []) {
    iniciais.forEach((p) => this.adicionar(p));
  }
  adicionar(p: Participante): void {
    this.#porId.set(p.id, p);
  }
  async obter(eventoId: string, id: string): Promise<Participante | null> {
    await proximoTique();
    const p = this.#porId.get(id);
    return p && p.eventoId === eventoId ? p : null;
  }
}

export class CredenciamentosEmMemoria implements Credenciamentos {
  #registros: Credenciamento[] = [];

  todos(): readonly Credenciamento[] {
    return this.#registros;
  }
  async ativo(eventoId: string, participanteId: string): Promise<Credenciamento | null> {
    await proximoTique();
    return this.#ativoAgora(eventoId, participanteId);
  }
  async porChave(eventoId: string, chave: string): Promise<Credenciamento | null> {
    await proximoTique();
    return this.#registros.find((c) => c.eventoId === eventoId && c.chave === chave) ?? null;
  }
  async inserir(c: Credenciamento): Promise<'ok' | 'ja-existe'> {
    await proximoTique();
    // checar e gravar sem await no meio: é o "índice único" desta implementação
    if (this.#ativoAgora(c.eventoId, c.participanteId)) return 'ja-existe';
    this.#registros.push(c);
    return 'ok';
  }
  async cancelar(eventoId: string, participanteId: string, cancelamento: Cancelamento) {
    await proximoTique();
    const ativo = this.#ativoAgora(eventoId, participanteId);
    if (!ativo) return 'nao-credenciado' as const;
    this.#registros = this.#registros.map((c) => (c === ativo ? { ...c, cancelamento } : c));
    return 'ok' as const;
  }

  #ativoAgora(eventoId: string, participanteId: string): Credenciamento | null {
    return (
      this.#registros.find(
        (c) => c.eventoId === eventoId && c.participanteId === participanteId && !c.cancelamento,
      ) ?? null
    );
  }
}
