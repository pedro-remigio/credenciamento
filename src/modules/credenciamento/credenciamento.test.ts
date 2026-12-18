import { beforeEach, describe, expect, it } from 'vitest';
import {
  cancelar,
  credenciar,
  CredenciamentosEmMemoria,
  ParticipantesEmMemoria,
  type Sessao,
} from './index.js';

// As regras numeradas são as da seção "Domínio" do plano de arquitetura (CONTEXT.md).
const AGORA = new Date('2026-12-18T22:00:00Z');
const relogio = { agora: () => AGORA };
const EVENTO = 'evento-1';
const ana: Sessao = { membroId: 'ana', papel: 'recepcionista', eventoId: EVENTO };
const carlos: Sessao = { membroId: 'carlos', papel: 'recepcionista', eventoId: EVENTO };
const organizador: Sessao = { membroId: 'org', papel: 'observador', eventoId: EVENTO };

let participantes: ParticipantesEmMemoria;
let registros: CredenciamentosEmMemoria;
let deps: Parameters<typeof credenciar>[0];

beforeEach(() => {
  participantes = new ParticipantesEmMemoria([
    { id: 'p1', eventoId: EVENTO, nome: 'MARIA DA SILVA', tipo: 'Titular', pendencia: null },
    { id: 'p2', eventoId: EVENTO, nome: 'JOSÉ SANTOS', tipo: 'Titular', pendencia: 'CPF inválido' },
    { id: 'p3', eventoId: 'outro-evento', nome: 'ANA LIMA', tipo: 'Titular', pendencia: null },
  ]);
  registros = new CredenciamentosEmMemoria();
  deps = { participantes, credenciamentos: registros, relogio };
});

const pedido = (participanteId: string, chave: string, extra: { ocorridoEm?: Date } = {}) => ({
  participanteId,
  chave,
  balcao: 'balcao-1',
  ...extra,
});

describe('credenciar', () => {
  it('credencia um participante sem pendência', async () => {
    const r = await credenciar(deps)(ana, pedido('p1', 'k1'));
    expect(r).toMatchObject({ tipo: 'credenciado', novo: true, credenciamento: { por: 'ana', em: AGORA } });
  });

  it('regra 1: o segundo balcão recebe "já credenciado", com quem e quando', async () => {
    await credenciar(deps)(ana, pedido('p1', 'k1'));
    const r = await credenciar(deps)(carlos, pedido('p1', 'k2'));
    expect(r).toEqual({ tipo: 'ja-credenciado', por: 'ana', em: AGORA });
  });

  it('regra 1: 50 balcões ao mesmo tempo na mesma pessoa geram exatamente 1 credenciamento', async () => {
    const membros = Array.from({ length: 50 }, (_, i): Sessao => ({ ...ana, membroId: `m${i}` }));
    const rs = await Promise.all(membros.map((s, i) => credenciar(deps)(s, pedido('p1', `k${i}`))));
    expect(rs.filter((r) => r.tipo === 'credenciado')).toHaveLength(1);
    expect(rs.filter((r) => r.tipo === 'ja-credenciado')).toHaveLength(49);
    expect(registros.todos()).toHaveLength(1);
  });

  it('regra 2: participante com pendência não é credenciado', async () => {
    const r = await credenciar(deps)(ana, pedido('p2', 'k1'));
    expect(r).toEqual({ tipo: 'pendencia', motivo: 'CPF inválido' });
    expect(registros.todos()).toHaveLength(0);
  });

  it('regra 3: o mesmo pedido repetido devolve o resultado original, sem duplicar', async () => {
    const primeiro = await credenciar(deps)(ana, pedido('p1', 'k1'));
    const repetido = await credenciar(deps)(ana, pedido('p1', 'k1'));
    expect(repetido).toEqual({ ...primeiro, novo: false });
    expect(registros.todos()).toHaveLength(1);
  });

  it('regra 3: a mesma chave para outra pessoa é recusada', async () => {
    await credenciar(deps)(ana, pedido('p1', 'k1'));
    participantes.adicionar({ id: 'p4', eventoId: EVENTO, nome: 'B', tipo: 'Titular', pendencia: null });
    expect(await credenciar(deps)(ana, pedido('p4', 'k1'))).toEqual({ tipo: 'chave-reutilizada' });
  });

  it('regra 4: aceita a hora do aparelho dentro das últimas 12 horas', async () => {
    const ocorridoEm = new Date(AGORA.getTime() - 3 * 3600_000);
    const r = await credenciar(deps)(ana, pedido('p1', 'k1', { ocorridoEm }));
    expect(r).toMatchObject({ credenciamento: { em: ocorridoEm } });
  });

  it.each([
    ['no futuro', 5 * 60_000],
    ['com mais de 12 horas', -13 * 3600_000],
  ])('regra 4: hora do aparelho %s vira a hora do servidor', async (_, delta) => {
    const r = await credenciar(deps)(
      ana,
      pedido('p1', 'k1', { ocorridoEm: new Date(AGORA.getTime() + delta) }),
    );
    expect(r).toMatchObject({ credenciamento: { em: AGORA } });
  });

  it('regra 5: pedido offline que chega depois de outro balcão vira conflito e vale o primeiro', async () => {
    await credenciar(deps)(carlos, pedido('p1', 'k1'));
    const ocorridoEm = new Date(AGORA.getTime() - 60_000);
    const r = await credenciar(deps)(ana, pedido('p1', 'k2', { ocorridoEm }));
    expect(r).toEqual({ tipo: 'ja-credenciado', por: 'carlos', em: AGORA });
  });

  it('regra 7: observador não credencia', async () => {
    expect(await credenciar(deps)(organizador, pedido('p1', 'k1'))).toEqual({ tipo: 'sem-permissao' });
  });

  it('não enxerga participante de outro evento', async () => {
    expect(await credenciar(deps)(ana, pedido('p3', 'k1'))).toEqual({ tipo: 'nao-encontrado' });
  });
});

describe('cancelar', () => {
  it('regra 6: cancelar registra um fato novo e libera a pessoa para credenciar de novo', async () => {
    await credenciar(deps)(ana, pedido('p1', 'k1'));
    expect(
      await cancelar(deps)(carlos, { participanteId: 'p1', motivo: 'credenciou a pessoa errada' }),
    ).toEqual({
      tipo: 'cancelado',
    });
    expect(registros.todos()[0]).toMatchObject({
      cancelamento: { por: 'carlos', em: AGORA, motivo: 'credenciou a pessoa errada' },
    });
    expect(await credenciar(deps)(ana, pedido('p1', 'k2'))).toMatchObject({
      tipo: 'credenciado',
      novo: true,
    });
    expect(registros.todos()).toHaveLength(2);
  });

  it('cancelar quem não está credenciado é idempotente', async () => {
    expect(await cancelar(deps)(ana, { participanteId: 'p1', motivo: 'x' })).toEqual({
      tipo: 'nao-credenciado',
    });
  });

  it('exige motivo', async () => {
    await credenciar(deps)(ana, pedido('p1', 'k1'));
    expect(await cancelar(deps)(ana, { participanteId: 'p1', motivo: '  ' })).toEqual({
      tipo: 'motivo-obrigatorio',
    });
  });

  it('regra 7: observador não cancela', async () => {
    await credenciar(deps)(ana, pedido('p1', 'k1'));
    expect(await cancelar(deps)(organizador, { participanteId: 'p1', motivo: 'x' })).toEqual({
      tipo: 'sem-permissao',
    });
  });
});
