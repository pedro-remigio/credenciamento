/**
 * Eval da busca (eval-driven development). Mede se a recepcionista acha a pessoa certa
 * com os erros que se comete no balcão. Roda na CI e reprova se qualquer métrica piorar.
 *
 *   npm run eval              compara com evals/baseline.json
 *   npm run eval -- --gravar  grava os números atuais como nova referência
 */
import { readFileSync, writeFileSync } from 'node:fs';
import { buscar, indexar } from '../src/modules/cadastro/domain/busca.js';
import { gerarConsultas, type LinhaDemo, type TipoConsulta } from './consultas.js';

interface Metricas {
  acerto1: number;
  acerto5: number;
  mediaResultados: number;
}

const ARQ_BASE = new URL('./baseline.json', import.meta.url);
const TOLERANCIA_RUIDO = 0.25; // resultados a mais, em média, que ainda aceitamos

const linhas = JSON.parse(
  readFileSync(new URL('../test/fixtures/participantes-demo.json', import.meta.url), 'utf8'),
) as LinhaDemo[];
const indice = indexar(linhas.map((l) => ({ id: String(l[0]), nome: l[1], cpf: l[2] })));
const consultas = gerarConsultas(linhas);

function medir(tipo?: TipoConsulta): Metricas {
  const cs = consultas.filter((c) => !tipo || c.tipo === tipo);
  let a1 = 0;
  let a5 = 0;
  let soma = 0;
  for (const c of cs) {
    const ids = (buscar(indice, c.termo)?.itens ?? []).map((p) => p.id);
    if (ids[0] === c.alvo) a1++;
    if (ids.slice(0, 5).includes(c.alvo)) a5++;
    soma += ids.length;
  }
  const pct = (n: number) => Math.round((n / cs.length) * 1000) / 10;
  return { acerto1: pct(a1), acerto5: pct(a5), mediaResultados: Math.round((soma / cs.length) * 100) / 100 };
}

const tipos = [...new Set(consultas.map((c) => c.tipo))];
const atual = { geral: medir(), ...Object.fromEntries(tipos.map((t) => [t, medir(t)])) } as Record<
  string,
  Metricas
>;

console.log(`Eval da busca: ${consultas.length} consultas sobre ${linhas.length} participantes fictícios\n`);
console.table(atual);

if (process.argv.includes('--gravar')) {
  writeFileSync(ARQ_BASE, JSON.stringify(atual, null, 2) + '\n');
  console.log('Referência gravada em evals/baseline.json');
  process.exit(0);
}

const base = JSON.parse(readFileSync(ARQ_BASE, 'utf8')) as Record<string, Metricas>;
const piorou = Object.entries(base).flatMap(([grupo, b]) => {
  const a = atual[grupo];
  if (!a) return [`${grupo}: sumiu do eval`];
  const r: string[] = [];
  if (a.acerto1 < b.acerto1) r.push(`${grupo}: acerto@1 caiu de ${b.acerto1}% para ${a.acerto1}%`);
  if (a.acerto5 < b.acerto5) r.push(`${grupo}: acerto@5 caiu de ${b.acerto5}% para ${a.acerto5}%`);
  if (a.mediaResultados > b.mediaResultados + TOLERANCIA_RUIDO)
    r.push(`${grupo}: média de resultados subiu de ${b.mediaResultados} para ${a.mediaResultados}`);
  return r;
});

if (piorou.length) {
  console.error('\nA busca piorou:\n- ' + piorou.join('\n- '));
  process.exit(1);
}
console.log('\nNenhuma métrica piorou em relação a evals/baseline.json.');
