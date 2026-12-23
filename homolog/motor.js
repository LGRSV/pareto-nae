// A conta do Pareto do NAE, com a mesma regra da planilha.
// f = { regional: Set, polo: Set, classe: Set, pic: Set, causa: Set, subcausa: Set, recorte: Set, expurgo: Set }; vazio = tudo.
const COLUNA = { classe: 1, causa: 2, subcausa: 3, recorte: 4, expurgo: 5, pic: 9 }, CAMPOS = Object.keys(COLUNA);
const PIC = { P: 'Preocupação', I: 'Influência', C: 'Controle', X: 'Sem causa' };
// PIC de cada linha, pela causa e subcausa (pic.json); par que não estiver na lista fica em "Sem causa"
function marcaPic(linhas, valores, pic) {
  const k = Object.keys(PIC), de = new Map(pic.map(([c, s, p]) => [c + '|' + s, k.indexOf(p)])); valores.pic = Object.values(PIC);
  for (const l of linhas) l[9] = de.get(valores.causa[l[2]] + '|' + valores.subcausa[l[3]]) ?? 3;
}
const usa = (f, c) => f[c] && f[c].size > 0;
const passaAl = (f, a) => (!usa(f, 'regional') || f.regional.has(a.regional)) && (!usa(f, 'polo') || f.polo.has(a.polo));
const passaLinha = (f, valores) => { const m = CAMPOS.filter(c => usa(f, c)).map(c => [COLUNA[c], valores[c].map(v => f[c].has(v))]); return l => m.every(([j, p]) => p[l[j]]); };

// alimentadores do filtro, do maior NAE para o menor, com os cortes de 20% dos alimentadores (k) e de 80% do NAE (b)
function pareto(als, linhas, valores, f) {
  const s = als.map((a, i) => ({ i, al: a.al, nae: 0, T1: 0, T2: 0, T3: 0, P: 0, I: 0, C: 0, X: 0, dec: 0, fec: 0, dentro: passaAl(f, a) })), passa = passaLinha(f, valores);
  for (const l of linhas) {
    const x = s[l[0]];
    if (!x.dentro || !passa(l)) continue;
    x.nae += l[6]; x[valores.classe[l[1]]] += l[6]; x['PICX'[l[9]]] += l[6]; x.dec += l[7] || 0; x.fec += l[8] || 0;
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

// quantos alimentadores entram na lista; vis = '20', '80', 'todos' ou 'n' (os n maiores)
const quantos = (p, vis, n) => vis === '20' ? p.k : vis === '80' ? p.b : vis === 'n' ? Math.min(Math.max(1, n), p.N) : p.N;

const soma = r => r.reduce((t, x) => { for (const c in t) t[c] += x[c]; return t; }, { nae: 0, T1: 0, T2: 0, T3: 0, P: 0, I: 0, C: 0, X: 0, dec: 0, fec: 0 });

// NAE de cada opção do campo c, com os outros filtros valendo: [na lista, total]
function contagem(als, linhas, valores, f, c, naLista) {
  const g = { ...f, [c]: null }, passa = passaLinha(g, valores), dentro = als.map(a => passaAl(g, a)), j = COLUNA[c], n = new Map();
  for (const l of linhas) {
    if (!dentro[l[0]] || !passa(l)) continue;
    const v = j ? valores[c][l[j]] : als[l[0]][c];
    if (!n.has(v)) n.set(v, [0, 0]);
    const o = n.get(v); o[1] += l[6]; if (naLista.has(l[0])) o[0] += l[6];
  }
  for (const v of f[c] || []) if (!n.has(v)) n.set(v, [0, 0]);
  return n;
}
