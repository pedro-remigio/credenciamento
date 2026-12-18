import { digitos, normalizar } from '../../../shared/texto.js';

/**
 * Busca tolerante a erros de digitação, feita no aparelho do balcão (ADR 0003).
 * Porte fiel da busca da v1; test/busca-caracterizacao.test.ts garante resultados idênticos.
 * Mudou o comportamento? O eval (npm run eval) precisa melhorar ou empatar.
 */

export interface ParticipanteBuscavel {
  readonly id: string;
  readonly nome: string;
  readonly cpf: string;
}

interface Entrada<P> {
  readonly p: P;
  readonly nome: string;
  readonly cpf: string;
  readonly tokens: readonly string[];
  readonly compacto: string;
}

export interface Indice<P> {
  readonly entradas: readonly Entrada<P>[];
  readonly frequencia: ReadonlyMap<string, number>;
}

export interface ResultadoBusca<P> {
  readonly itens: readonly P[];
  /** Quantos combinaram antes do corte de exibição (maior que itens.length quando há mais). */
  readonly total: number;
  /** true quando nada combinou exatamente e os itens são parecidos. */
  readonly aproximado: boolean;
}

const MAX_EXIBIDOS = 30;

const palavras = (s: string): string =>
  normalizar(s)
    .replace(/[^a-z0-9]+/g, ' ')
    .trim();

/** Chave "de som": Geane = Jeane, Cecília = Sesília, Philipe = Filipe, Mychelly = Michele. */
export const chaveFonetica = (w: string): string =>
  w
    .replace(/ph/g, 'f')
    .replace(/ch/g, 'x')
    .replace(/h/g, '')
    .replace(/qu/g, 'k')
    .replace(/c(?=[ei])/g, 's')
    .replace(/[ck]/g, 'k')
    .replace(/gu(?=[ei])/g, 'g')
    .replace(/j/g, 'g')
    .replace(/y/g, 'i')
    .replace(/w/g, 'v')
    .replace(/z/g, 's')
    .replace(/(.)\1+/g, '$1');

/** Distância de edição com troca de vizinhas (Damerau); para cedo acima de `max`. */
export function distancia(a: string, b: string, max: number): number {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let antes: number[] = [];
  let linha = Array.from({ length: b.length + 1 }, (_, j) => j);
  for (let i = 1; i <= a.length; i++) {
    const atual = [i];
    for (let j = 1; j <= b.length; j++) {
      let v = Math.min(
        (linha[j] ?? 0) + 1,
        (atual[j - 1] ?? 0) + 1,
        (linha[j - 1] ?? 0) + (a[i - 1] === b[j - 1] ? 0 : 1),
      );
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1])
        v = Math.min(v, (antes[j - 2] ?? 0) + 1);
      atual[j] = v;
    }
    antes = linha;
    linha = atual;
  }
  return linha[b.length] ?? max + 1;
}

export function indexar<P extends ParticipanteBuscavel>(participantes: readonly P[]): Indice<P> {
  const frequencia = new Map<string, number>();
  const entradas = participantes.map((p) => {
    const tokens = palavras(p.nome).split(' ').filter(Boolean).map(chaveFonetica);
    for (const t of tokens) frequencia.set(t, (frequencia.get(t) ?? 0) + 1);
    return { p, nome: normalizar(p.nome), cpf: digitos(p.cpf), tokens, compacto: tokens.join('') };
  });
  return { entradas, frequencia };
}

const limitar = <P>(itens: readonly P[]): ResultadoBusca<P> => ({
  itens: itens.slice(0, MAX_EXIBIDOS),
  total: itens.length,
  aproximado: false,
});

const aproximado = <P>(itens: readonly P[]): ResultadoBusca<P> => ({
  itens,
  total: itens.length,
  aproximado: itens.length > 0,
});

/** null = termo curto demais para buscar (a tela fica vazia). */
export function buscar<P>(indice: Indice<P>, termo: string): ResultadoBusca<P> | null {
  const bruto = corrigirLetrasNoCpf(termo);
  const t = normalizar(bruto);
  if (!/[a-z]/.test(t)) return buscarCpf(indice, digitos(bruto));
  if (t.length < 3) return null;
  const ps = t.split(/\s+/).filter(Boolean);
  const exatos = indice.entradas.filter((e) => ps.every((p) => e.nome.includes(p)));
  if (exatos.length) return limitar(ordenarPorInicio(exatos, ps).map((e) => e.p));
  return aproximado(buscarAproximado(indice, bruto));
}

/** "o" no lugar do zero e "l"/"i" no lugar do um, num termo que é claramente um CPF. */
function corrigirLetrasNoCpf(termo: string): string {
  const pareceCpf = /^[\d.\-\s/oOlIi]+$/.test(termo) && (termo.match(/\d/g) ?? []).length >= 6;
  return pareceCpf ? termo.replace(/[oO]/g, '0').replace(/[lIi]/g, '1') : termo;
}

function buscarCpf<P>(indice: Indice<P>, d: string): ResultadoBusca<P> | null {
  if (d.length < 3) return null;
  const contem = indice.entradas.filter((e) => e.cpf.includes(d));
  if (contem.length) return limitar(contem.map((e) => e.p));
  return aproximado(buscarCpfAproximado(indice, d));
}

/** Quem começa com o que foi digitado vem primeiro. */
function ordenarPorInicio<P>(itens: readonly Entrada<P>[], ps: readonly string[]): readonly Entrada<P>[] {
  if (itens.length < 2) return itens;
  const [primeira = ''] = ps;
  const nota = (e: Entrada<P>): number =>
    ps.reduce((s, p) => s + ((' ' + e.nome).includes(' ' + p) ? 0 : 1), 0) -
    (e.nome.startsWith(primeira) ? 0.5 : 0);
  return itens
    .map((e) => [nota(e), e] as const)
    .sort((x, y) => x[0] - y[0])
    .map(([, e]) => e);
}

/** Um dígito errado, a mais ou a menos; ou um trecho do CPF com no máximo um dígito errado. */
function buscarCpfAproximado<P>(indice: Indice<P>, d: string): P[] {
  if (d.length < 9) return [];
  const umErro = (cpf: string): boolean => {
    if (d.length >= 10 && d.length <= 12 && distancia(d, cpf, 1) <= 1) return true;
    return d.length <= 11 && trechoComUmErro(d, cpf);
  };
  return indice.entradas
    .filter((e) => umErro(e.cpf))
    .slice(0, 20)
    .map((e) => e.p);
}

function trechoComUmErro(d: string, cpf: string): boolean {
  for (let o = 0; o + d.length <= cpf.length; o++) {
    let erros = 0;
    for (let k = 0; k < d.length && erros < 2; k++) if (d[k] !== cpf[o + k]) erros++;
    if (erros <= 1) return true;
  }
  return false;
}

/** Nota de uma palavra digitada contra os tokens de um nome (menor = melhor), mais a raridade para desempate. */
function notaDaPalavra(fq: string, tokens: readonly string[], freq: ReadonlyMap<string, number>) {
  const max = fq.length <= 3 ? 0 : fq.length <= 6 ? 1 : 2;
  let melhor = 9;
  let raro = 0;
  for (const tk of tokens) {
    if (tk.startsWith(fq)) return { nota: 0 + (freq.get(tk) ?? 0) / 1e5, falhou: false };
    if (fq.length >= 3 && tk.indexOf(fq) > 0 && melhor > 0.5) [melhor, raro] = [0.5, freq.get(tk) ?? 0];
    if (!max) continue;
    let d = distancia(fq, tk, max);
    if (d > max) d = distancia(fq, tk.slice(0, fq.length), max); // palavra digitada pela metade
    if (d < melhor) [melhor, raro] = [d, freq.get(tk) ?? 0];
  }
  return melhor > max ? { nota: 3, falhou: true } : { nota: melhor + raro / 1e5, falhou: false };
}

function buscarAproximado<P>(indice: Indice<P>, termo: string): P[] {
  const fqs = palavras(termo)
    .split(' ')
    .filter(Boolean)
    .map(chaveFonetica)
    .filter((q) => q.length >= 2); // letras soltas (iniciais) não entram
  if (!fqs.length) return [];
  const compacto = fqs.join('');
  const achados: [number, P][] = [];
  for (const e of indice.entradas) {
    const notas = fqs.map((fq) => notaDaPalavra(fq, e.tokens, indice.frequencia));
    const falhas = notas.filter((n) => n.falhou).length;
    const total = notas.reduce((s, n) => s + n.nota, 0);
    if (falhas === 0 || (fqs.length >= 3 && falhas === 1)) achados.push([total, e.p]);
    else if (compacto.length >= 5 && e.compacto.includes(compacto)) achados.push([1, e.p]); // espaços a mais ou a menos
  }
  if (!achados.length) return [];
  achados.sort((x, y) => x[0] - y[0]);
  const corte = (achados[0]?.[0] ?? 0) + 0.9;
  return achados
    .filter(([n]) => n <= corte)
    .slice(0, 14)
    .map(([, p]) => p);
}
