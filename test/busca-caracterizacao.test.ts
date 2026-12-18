import { readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { buscar, indexar } from '../src/modules/cadastro/domain/busca.js';
import { gerarConsultas, type LinhaDemo } from '../evals/consultas.js';
import { criarBuscaLegada } from './legado/busca-legada.js';

// Teste de caracterização: a busca nova tem de devolver exatamente o que a v1 devolvia.
const linhas = JSON.parse(
  readFileSync(new URL('./fixtures/participantes-demo.json', import.meta.url), 'utf8'),
) as LinhaDemo[];
const legada = criarBuscaLegada(linhas) as (
  t: string,
) => (Array<{ l: number }> & { total?: number; aprox?: boolean }) | null;
const indice = indexar(linhas.map((l) => ({ id: String(l[0]), nome: l[1], cpf: l[2] })));

function comoV1(termo: string) {
  const r = legada(termo);
  return r === null
    ? null
    : { ids: r.map((x) => String(x.l)), total: r.total ?? r.length, aproximado: !!r.aprox };
}
function comoV2(termo: string) {
  const r = buscar(indice, termo);
  return r === null ? null : { ids: r.itens.map((p) => p.id), total: r.total, aproximado: r.aproximado };
}

const bordas = [
  '',
  'a',
  'ab',
  'ana',
  'ANA',
  'maria',
  'maria silva',
  'jose',
  'josé',
  'da silva',
  'jeane',
  'geane',
  'sesilia',
  'mychelly',
  'phelipe',
  'gilvaneide',
  'everaldo torez',
  'everaldotorres',
  'a b c',
  '618',
  '618.871',
  '618.871.567-31',
  '61887156731',
  '618871567-32',
  '6l8.87l.567-3l',
  'O18',
  '123456789',
  '000.000.000-00',
  '  maria  ',
  'MARIA-JOSÉ',
  "d'avila",
  'xyzxyz',
  'acompanhante',
];

describe('busca: mesmo resultado da v1', () => {
  it.each(bordas)('caso de borda %j', (termo) => {
    expect(comoV2(termo)).toEqual(comoV1(termo));
  });

  it('buscas vagas: cada palavra dos nomes, sozinha, pela metade, com erro e em trios', () => {
    const tokens = [...new Set(linhas.flatMap((l) => l[1].split(' ')))].filter((w) => w.length > 2);
    const termos = tokens.flatMap((w, i) => [
      w,
      w.slice(0, 4),
      w.slice(0, -1) + 'X',
      w.slice(1, 2) + w.slice(0, 1) + w.slice(2),
      `${w} ${tokens.at(i - 1)} ${tokens.at(i - 7)}`,
    ]);
    const diferentes = termos.filter((t) => JSON.stringify(comoV2(t)) !== JSON.stringify(comoV1(t)));
    expect(diferentes).toEqual([]);
  });

  it('1.000 buscas sintéticas com erros de digitação, som e CPF', () => {
    const diferentes = gerarConsultas(linhas, 1000, 7)
      .filter((c) => JSON.stringify(comoV2(c.termo)) !== JSON.stringify(comoV1(c.termo)))
      .map((c) => c.termo);
    expect(diferentes).toEqual([]);
  });
});
