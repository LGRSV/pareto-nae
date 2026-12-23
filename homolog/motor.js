// A conta do Pareto do NAE, com a mesma regra da planilha, para qualquer período de jan/2020 a dez/2026.
// f = { regional: Set, polo: Set, classe: Set, pic: Set, causa: Set, subcausa: Set, recorte: Set, expurgo: Set }; vazio = tudo.
const CAMPOS = ['classe', 'pic', 'causa', 'subcausa', 'recorte', 'expurgo'], PIC = { P: 'Preocupação', I: 'Influência', C: 'Controle', X: 'Sem causa' };
const MEDIDAS = ['T1', 'T2', 'T3', 'P', 'I', 'C', 'X', 'dec', 'fec'], MESES = ['jan', 'fev', 'mar', 'abr', 'mai', 'jun', 'jul', 'ago', 'set', 'out', 'nov', 'dez'];
const usa = (f, c) => f[c] && f[c].size > 0;
const passaAl = (f, a) => (!usa(f, 'regional') || f.regional.has(a.regional)) && (!usa(f, 'polo') || f.polo.has(a.polo));

// Base em colunas (nae.bin.gz): uma linha por mês, alimentador, trecho, classe, causa, subcausa, recorte e expurgo, em ordem de mês.
// v = valores.json: nomes e tamanhos. pic = pic.json: círculo de cada causa e subcausa; par fora da lista fica em "Sem causa".
function leBase(buf, v, pic) {
  const n = v.linhas, de = new Map(pic.map(([c, s, p]) => [c + '|' + s, 'PICX'.indexOf(p)])); let o = 0;
  const col = T => { const a = new T(buf, o, n); o += n * T.BYTES_PER_ELEMENT; return a; };
  const b = { n, dec: col(Float32Array), fec: col(Float32Array), al: col(Uint16Array), nae: col(Uint16Array), tre: col(Uint16Array), mes: col(Uint8Array), par: col(Uint8Array) }, misto = col(Uint8Array);
  v.pic = Object.values(PIC); const par = v.pares.map(([c, s]) => [c, s, de.get(v.causa[c] + '|' + v.subcausa[s]) ?? 3, +(v.subcausa[s] === 'SUBSTITUICAO PREVENTIVA DE CONEXAO')]);
  b.classe = misto.map(x => x / 10); b.recorte = misto.map(x => x % 10 >> 1); b.expurgo = misto.map(x => x % 2);
  ['causa', 'subcausa', 'pic', 'prev'].forEach((c, j) => { b[c] = b.par.map(x => par[x][j]); });
  b.ini = new Uint32Array(v.meses + 1).fill(n); for (let k = n - 1; k >= 0; k--) b.ini[b.mes[k]] = k;
  return b;
}

// chama fn(k) para cada linha do período de..ate (meses, 0 = jan/2020) que passa nos filtros; prev = contar as substituições preventivas de conexão
function cada(b, als, v, f, de, ate, prev, fn) {
  const t = CAMPOS.filter(c => usa(f, c)).map(c => [b[c], Uint8Array.from(v[c], x => f[c].has(x))]), dentro = Uint8Array.from(als, a => passaAl(f, a)), fim = b.ini[ate + 1];
  linha: for (let k = b.ini[de]; k < fim; k++) {
    if (!dentro[b.al[k]] || !prev && b.prev[k]) continue;
    for (let j = 0; j < t.length; j++) if (!t[j][1][t[j][0][k]]) continue linha;
    fn(k);
  }
}

// NAE de cada alimentador em cada mês, por classe e por círculo do PIC, com DEC e FEC: c.T1[i * meses + m]. Mudar o período não relê a base.
function cubo(b, als, v, f, prev) {
  const c = Object.fromEntries(MEDIDAS.map(k => [k, new Float64Array(als.length * v.meses)])), cl = v.classe.map(k => c[k]), ci = [...'PICX'].map(k => c[k]);
  cada(b, als, v, f, 0, v.meses - 1, prev, k => { const j = b.al[k] * v.meses + b.mes[k], q = b.nae[k]; cl[b.classe[k]][j] += q; ci[b.pic[k]][j] += q; c.dec[j] += b.dec[k]; c.fec[j] += b.fec[k]; });
  return c;
}

// alimentadores do filtro no período, do maior NAE para o menor, com os cortes de 20% dos alimentadores (k) e de 80% do NAE (b)
function pareto(als, v, f, c, de, ate) {
  const r = [];
  als.forEach((a, i) => {
    if (!passaAl(f, a)) return;
    const x = { i, al: a.al }; for (const k of MEDIDAS) { let t = 0; for (let j = i * v.meses + de, fim = i * v.meses + ate; j <= fim; j++) t += c[k][j]; x[k] = t; }
    x.nae = x.T1 + x.T2 + x.T3; r.push(x);
  });
  r.sort((a, b) => b.nae - a.nae || (a.al < b.al ? -1 : 1));
  const T = r.reduce((t, x) => t + x.nae, 0), N = r.length, k = N ? Math.max(1, Math.floor(N * .2 + .5)) : 0; let ac = 0, b = 0, A = 0, B = 0;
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
const soma = r => r.reduce((t, x) => { for (const c in t) t[c] += x[c]; return t; }, { nae: 0, ...Object.fromEntries(MEDIDAS.map(k => [k, 0])) });

// NAE de cada opção do campo c no período, com os outros filtros valendo: [na lista, total]
function contagem(b, als, v, f, de, ate, prev, c, naLista) {
  const n = new Map(), nome = b[c] ? k => v[c][b[c][k]] : k => als[b.al[k]][c];
  cada(b, als, v, { ...f, [c]: null }, de, ate, prev, k => { const x = nome(k); let o = n.get(x); if (!o) n.set(x, o = [0, 0]); o[1] += b.nae[k]; if (naLista.has(b.al[k])) o[0] += b.nae[k]; });
  for (const x of f[c] || []) if (!n.has(x)) n.set(x, [0, 0]);
  return n;
}

// "2025", "2020 a 2026 até 06/12", "mar/2023 a ago/2024"
function nomePeriodo(v, de, ate) {
  const ano = m => v.inicio + (m / 12 | 0), mes = m => `${MESES[m % 12]}/${ano(m)}`, fim = ate === v.meses - 1;
  if (de % 12 === 0 && ate % 12 === 11) return (ano(de) === ano(ate) ? ano(de) : `${ano(de)} a ${ano(ate)}`) + (fim ? ' até ' + v.ate.slice(0, 5) : '');
  return de === ate ? mes(de) + (fim ? ' até ' + v.ate.slice(0, 5) : '') : `${mes(de)} a ${fim ? v.ate : mes(ate)}`;
}

// Segundo Pareto: os trechos dos alimentadores escolhidos no primeiro, no período. classes = [1, 2] ou [3].
// trechos = trechos.json: por alimentador, [nome, metros, lat, lon]; o trecho t da base é o t-1 da lista (0 = sem trecho). Trecho sem NAE conta nos 20%.
function naePorTrecho(b, als, v, f, de, ate, prev, trechos, lista) {
  const ini = new Int32Array(als.length).fill(-1); let n = 0; for (const i of lista) { ini[i] = n; n += trechos[i].length; }
  const s = { ini, nae: new Float64Array(n), dec: new Float64Array(n), fec: new Float64Array(n), sem: [0, 0, 0, 0] };
  cada(b, als, v, f, de, ate, prev, k => { const i = ini[b.al[k]]; if (i < 0) return; const t = b.tre[k]; if (!t) { s.sem[b.classe[k] + 1] += b.nae[k]; return; } const j = i + t - 1; s.nae[j] += b.nae[k]; s.dec[j] += b.dec[k]; s.fec[j] += b.fec[k]; });
  return s;
}
function paretoTrechos(s, als, trechos, lista, classes) {
  const r = []; let N = 0;
  for (const i of lista) trechos[i].forEach((t, j) => { const c = +t[0][1]; if (!classes.includes(c)) return; N++; const o = s.ini[i] + j; if (s.nae[o]) r.push({ i, t: j, al: als[i].al, nome: t[0], classe: c, metros: t[1], nae: s.nae[o], dec: s.dec[o], fec: s.fec[o] }); });
  r.sort((a, b) => b.nae - a.nae || (a.al < b.al ? -1 : a.al > b.al ? 1 : a.t - b.t));
  const T = r.reduce((t, x) => t + x.nae, 0), k = N ? Math.max(1, Math.floor(N * .2 + .5)) : 0; let ac = 0, b = 0, A = 0;
  r.forEach((x, j) => { x.pos = j + 1; x.em20 = j < k; x.em80 = ac * 5 < 4 * T; ac += x.nae; x.ac = ac; if (x.em20) A = ac; if (x.em80) b++; });
  return { r, N, T, k, A, b, sem: classes.reduce((t, c) => t + s.sem[c], 0) };
}
