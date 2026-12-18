/** Gera buscas realistas (com os erros que a recepção comete) a partir de uma lista de participantes. */

export type LinhaDemo = [number, string, string, string, string, string, string];

export type TipoConsulta =
  | 'nome-parcial'
  | 'erro-digitacao'
  | 'fonetica'
  | 'nome-pela-metade'
  | 'cpf-completo'
  | 'cpf-um-erro'
  | 'cpf-trecho';

export interface Consulta {
  readonly tipo: TipoConsulta;
  readonly termo: string;
  /** id do participante que a recepcionista procura */
  readonly alvo: string;
}

const TIPOS: readonly TipoConsulta[] = [
  'nome-parcial',
  'erro-digitacao',
  'fonetica',
  'nome-pela-metade',
  'cpf-completo',
  'cpf-um-erro',
  'cpf-trecho',
];

function rng(seed: number): () => number {
  return () => {
    seed = (seed + 0x6d2b79f5) | 0;
    let t = Math.imul(seed ^ (seed >>> 15), 1 | seed);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const TROCAS_DE_SOM: readonly [RegExp, string][] = [
  [/G(?=[EI])/, 'J'],
  [/J(?=[EI])/, 'G'],
  [/S(?=[AEIOU])/, 'Z'],
  [/C(?=[EI])/, 'S'],
  [/CH/, 'X'],
  [/PH/, 'F'],
  [/Y/, 'I'],
  [/LL/, 'L'],
  [/SS/, 'S'],
  [/I(?=[AEOU])/, 'Y'],
];

function errarUmaLetra(w: string, r: () => number): string {
  const i = 1 + Math.floor(r() * (w.length - 2));
  const letra = 'AEIOURSTLMN'.charAt(Math.floor(r() * 11));
  switch (Math.floor(r() * 4)) {
    case 0:
      return w.slice(0, i) + w.slice(i + 1); // faltou uma
    case 1:
      return w.slice(0, i) + letra + w.slice(i); // sobrou uma
    case 2:
      return w.slice(0, i) + w[i + 1] + w[i] + w.slice(i + 2); // vizinhas trocadas
    default:
      return w.slice(0, i) + letra + w.slice(i + 1); // trocada
  }
}

function termoPara(tipo: TipoConsulta, nome: string, cpf: string, r: () => number): string | null {
  const ps = nome.split(' ');
  const [primeiro = ''] = ps;
  const ultimo = ps.at(-1) ?? '';
  const d = cpf.replace(/\D/g, '');
  switch (tipo) {
    case 'nome-parcial':
      return `${primeiro} ${ultimo}`;
    case 'erro-digitacao': {
      const alvo = ultimo.length >= 5 ? ultimo : primeiro;
      if (alvo.length < 5) return null;
      return alvo === ultimo
        ? `${primeiro} ${errarUmaLetra(ultimo, r)}`
        : `${errarUmaLetra(primeiro, r)} ${ultimo}`;
    }
    case 'fonetica': {
      const troca = TROCAS_DE_SOM.find(([re]) => re.test(primeiro));
      return troca ? `${primeiro.replace(troca[0], troca[1])} ${ultimo}` : null;
    }
    case 'nome-pela-metade':
      return ultimo.length >= 6 ? `${primeiro} ${ultimo.slice(0, 4)}` : null;
    case 'cpf-completo':
      return cpf;
    case 'cpf-um-erro': {
      const i = Math.floor(r() * 11);
      return d.slice(0, i) + ((Number(d[i]) + 1 + Math.floor(r() * 8)) % 10) + d.slice(i + 1);
    }
    case 'cpf-trecho': {
      const i = 2 + Math.floor(r() * 3);
      return d.slice(i, i + 6);
    }
  }
}

/** Sempre as mesmas `n` consultas para a mesma lista e semente: o eval compara números entre versões. */
export function gerarConsultas(linhas: readonly LinhaDemo[], n = 300, seed = 2026): Consulta[] {
  const r = rng(seed);
  const titulares = linhas.filter((l) => l[5] !== 'Acompanhante');
  const out: Consulta[] = [];
  for (let k = 0; out.length < n && k < n * 20; k++) {
    const l = titulares[Math.floor(r() * titulares.length)];
    const tipo = TIPOS[out.length % TIPOS.length];
    if (!l || !tipo) break;
    const termo = termoPara(tipo, l[1], l[2], r);
    if (termo) out.push({ tipo, termo, alvo: String(l[0]) });
  }
  return out;
}
