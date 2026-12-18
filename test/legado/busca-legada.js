// Cópia literal da busca do sistema v1 (Index.html, Apps Script). NÃO EDITAR: é a referência dos testes de caracterização.
// Só foi embrulhada numa fábrica, porque no original BASE e FREQ eram variáveis globais.
export function criarBuscaLegada(rows) {
let BASE = [], FREQ = {};
const norm = s => String(s == null ? '' : s).normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();
const dig = s => String(s == null ? '' : s).replace(/\D/g, '');
// texto só com letras/números, sem acento, separado por espaço (ignora ponto, hífen, apóstrofo...)
const fnorm = s => norm(s).replace(/[^a-z0-9]+/g, ' ').trim();
// chave "de som" (Geane = Jeane, Cecília = Sesília, Rozângela = Rosângela, Philipe = Filipe, Mychelly = Michele...)
function fon(w) {
  return w.replace(/ph/g, 'f').replace(/ch/g, 'x').replace(/h/g, '')
    .replace(/qu/g, 'k').replace(/c(?=[ei])/g, 's').replace(/[ck]/g, 'k')
    .replace(/gu(?=[ei])/g, 'g').replace(/j/g, 'g').replace(/y/g, 'i').replace(/w/g, 'v')
    .replace(/z/g, 's').replace(/(.)\1+/g, '$1');
}
// distância de edição (troca, falta, sobra ou letras vizinhas invertidas); para cedo se passar do limite
function dl(a, b, max) {
  const la = a.length, lb = b.length;
  if (Math.abs(la - lb) > max) return max + 1;
  let p2 = null, p1 = [];
  for (let j = 0; j <= lb; j++) p1[j] = j;
  for (let i = 1; i <= la; i++) {
    const cur = [i];
    for (let j = 1; j <= lb; j++) {
      let v = Math.min(p1[j] + 1, cur[j - 1] + 1, p1[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) v = Math.min(v, p2[j - 2] + 1);
      cur[j] = v;
    }
    p2 = p1; p1 = cur;
  }
  return p1[lb];
}
function buscaAprox(termo) {
  const fqs = fnorm(termo).split(' ').filter(Boolean).map(fon).filter(q => q.length >= 2);   // letras soltas (iniciais) não entram
  if (!fqs.length) return [];
  const compacto = fqs.join('');
  const out = [];
  BASE.forEach(x => {
    let total = 0, falhas = 0;
    for (const fq of fqs) {
      const max = fq.length <= 3 ? 0 : (fq.length <= 6 ? 1 : 2);
      let best = 9, raro = 0;
      for (const tk of x.ft) {
        if (tk.indexOf(fq) === 0) { best = 0; raro = FREQ[tk] || 0; break; }
        if (fq.length >= 3 && tk.indexOf(fq) > 0 && best > 0.5) { best = 0.5; raro = FREQ[tk] || 0; }
        if (max) {
          let d = dl(fq, tk, max);
          if (d > max) d = dl(fq, tk.slice(0, fq.length), max);   // palavra digitada pela metade
          if (d < best) { best = d; raro = FREQ[tk] || 0; }
        }
      }
      if (best > max) { falhas++; total += 3; } else total += best + raro / 1e5;   // empate: vence o nome mais raro
    }
    if (falhas === 0 || (fqs.length >= 3 && falhas === 1)) out.push([total, x]);
    else if (compacto.length >= 5 && x.fc.indexOf(compacto) >= 0) out.push([1, x]);   // espaços a mais ou a menos
  });
  if (!out.length) return [];
  out.sort((p, q) => p[0] - q[0]);
  const corte = out[0][0] + 0.9;
  return out.filter(p => p[0] <= corte).slice(0, 14).map(p => p[1]);
}
function buscaCpfAprox(d) {
  if (d.length < 9) return [];
  return BASE.filter(x => {
    if (d.length >= 10 && d.length <= 12 && dl(d, x.cd, 1) <= 1) return true;     // um dígito errado, a mais ou a menos
    if (d.length <= 11) {
      for (let o = 0; o + d.length <= x.cd.length; o++) {
        let e = 0;
        for (let k = 0; k < d.length && e < 2; k++) if (d[k] !== x.cd[o + k]) e++;
        if (e <= 1) return true;
      }
    }
    return false;
  }).slice(0, 20);
}

// mostra até 30 e guarda o total, para avisar quando houver mais
function limitar(r) { const t = r.length, s = r.slice(0, 30); s.total = t; return s; }

function filtrar(termo) {
  let bruto = String(termo || '');
  // só números com "o" no lugar do zero ou "l"/"i" no lugar do um: trata como CPF
  if (/^[\d.\-\s/oOlIi]+$/.test(bruto) && (bruto.match(/\d/g) || []).length >= 6) bruto = bruto.replace(/[oO]/g, '0').replace(/[lIi]/g, '1');
  const t = norm(bruto), d = dig(bruto);
  if (!/[a-z]/.test(t)) {                       // só números: busca por CPF
    if (d.length < 3) return null;
    let r = BASE.filter(x => x.cd.indexOf(d) >= 0);
    if (r.length) return limitar(r);
    r = buscaCpfAprox(d);
    r.aprox = r.length > 0;
    return r;
  }
  if (t.length < 3) return null;                // nome: todas as palavras digitadas precisam aparecer
  const ps = t.split(/\s+/).filter(Boolean);
  let r = BASE.filter(x => ps.every(p => x.nn.indexOf(p) >= 0));
  if (r.length) {
    if (r.length > 1) {   // quem começa com o que foi digitado vem primeiro
      const pont = x => ps.reduce((s, p) => s + ((' ' + x.nn).indexOf(' ' + p) >= 0 ? 0 : 1), 0) - (x.nn.indexOf(ps[0]) === 0 ? 0.5 : 0);
      r = r.map(x => [pont(x), x]).sort((p, q) => p[0] - q[0]).map(p => p[1]);
    }
    return limitar(r);
  }
  r = buscaAprox(bruto);
  r.aprox = r.length > 0;
  return r;
}
BASE = rows.map(x => ({ l: x[0], n: x[1], c: x[2], rg: x[3], cl: x[4], t: x[5], nn: norm(x[1]), cd: dig(x[2]), pd: x[6] || '' }));
      BASE.forEach(b => { b.ft = fnorm(b.n).split(' ').filter(Boolean).map(fon); b.fc = b.ft.join(''); b.ft.forEach(t => { FREQ[t] = (FREQ[t] || 0) + 1; }); });
      // homônimos: mesmo nome (sem acento) com CPFs diferentes
      const gr = {};
      BASE.forEach(b => {
        const k = b.nn.replace(/\s*-\s*acompanhante.*$/, '').replace(/\s+/g, ' ');
        (gr[k] = gr[k] || {})[b.cd] = 1;
        b.k = k;
      });
      BASE.forEach(b => { b.hom = Object.keys(gr[b.k]).length > 1; });
return filtrar;
}
