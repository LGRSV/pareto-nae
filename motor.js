// Pareto do NAE: mesma regra da planilha. f = {regional:Set, polo:Set, classe:Set, ...}; ausente ou vazio = tudo.
const CAMPOS = ['classe', 'causa', 'subcausa', 'recorte', 'expurgo'];
function pareto(als, linhas, valores, f) {
  const usa = c => f[c] && f[c].size;
  const s = als.map((a, i) => ({ i, al: a.al, nae: 0, T1: 0, T2: 0, T3: 0, dec: 0, fec: 0,
    dentro: (!usa('regional') || f.regional.has(a.regional)) && (!usa('polo') || f.polo.has(a.polo)) }));
  const passa = CAMPOS.map(c => usa(c) ? valores[c].map(v => f[c].has(v)) : null);
  for (const l of linhas) {
    const x = s[l[0]];
    if (!x.dentro || passa.some((p, j) => p && !p[l[j + 1]])) continue;
    x.nae += l[6]; x[valores.classe[l[1]]] += l[6]; x.dec += l[7] || 0; x.fec += l[8] || 0;
  }
  const r = s.filter(x => x.dentro).sort((a, b) => b.nae - a.nae || (a.al < b.al ? -1 : 1));
  const T = r.reduce((t, x) => t + x.nae, 0), N = r.length, k = N ? Math.max(1, Math.floor(N * .2 + .5)) : 0;
  let ac = 0, b = 0, A = 0, B = 0;
  r.forEach((x, j) => {
    x.pos = j + 1; x.em20 = j < k; x.em80 = ac * 5 < 4 * T;
    ac += x.nae; x.ac = ac;
    if (x.em20) A = ac;
    if (x.em80) { b++; B = ac; }
  });
  return { r, N, T, k, A, b, B };
}
