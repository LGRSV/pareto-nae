// Excel da seleção: preenche o modelo feito no Excel (modelo_excel.json) com os alimentadores da lista, o período e os filtros da tela.
// Abas: Pareto, Causas e Linha do tempo (tabelas dinâmicas com as mesmas segmentações), Alimentadores, Trechos T1 e T2, Trechos T3 e Base.
// d = { als, base, valores, f, de, ate, prev, p, q, g2, selecao, filtros }. Devolve { caminho: texto } de cada parte do .xlsx.
// Até 12 meses a Base sai mês a mês; acima disso, ano a ano, para o arquivo não ficar pesado.
function montaExcel(modelo, { als, base: b, valores: v, f, de, ate, prev, p, q, g2, selecao, filtros }) {
  const lista = p.r.slice(0, q), com = lista.filter(x => x.nae), S = soma(lista), E = modelo.estilos, K = [...'PICX'], T3 = ['T1', 'T2', 'T3'], semDec = ate < v.semDec, mensal = ate - de < 12;
  const ex = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), col = c => String.fromCharCode(65 + c), textos = new Map(), num = x => semDec ? null : x;
  const cel = (r, c, x, s) => {
    if (x === null || x === undefined) return '';
    const e = s ? ` s="${s}"` : ''; if (typeof x === 'number') return `<c r="${col(c)}${r}"${e}><v>${x}</v></c>`;
    if (!textos.has(x)) textos.set(x, textos.size); return `<c r="${col(c)}${r}"${e} t="s"><v>${textos.get(x)}</v></c>`;
  };
  const corpo = (r0, L, es) => L.map((xs, k) => `<row r="${r0 + k}">${xs.map((x, c) => cel(r0 + k, c, x, es[c])).join('')}</row>`).join('');
  // Base: soma por mês (ou ano), alimentador, classe, causa, subcausa, recorte e expurgo
  const pos = new Int32Array(als.length).fill(-1); com.forEach((x, j) => { pos[x.i] = j; }); const junta = new Map();
  cada(b, als, v, f, de, ate, prev, k => {
    const j = pos[b.al[k]]; if (j < 0) return; const t = mensal ? b.mes[k] : b.mes[k] / 12 | 0, c = ((((j * 84 + t) * 3 + b.classe[k]) * 256 + b.par[k]) * 5 + b.recorte[k]) * 2 + b.expurgo[k];
    let o = junta.get(c); if (!o) junta.set(c, o = { j, t, k, nae: 0, dec: 0, fec: 0 }); o.nae += b.nae[k]; o.dec += b.dec[k]; o.fec += b.fec[k];
  });
  const anoDe = t => { const i = Math.max(de, t * 12), z = Math.min(ate, t * 12 + 11); return z === v.meses - 1 && i % 12 === 0 ? 'até ' + v.ate.slice(0, 5) : i % 12 || z % 12 < 11 ? `${MESES[i % 12]} a ${MESES[z % 12]}` : 'Ano todo'; };      // parte do ano que está no período
  const linhas = [...junta.values()].sort((x, y) => x.t - y.t || x.j - y.j).map(({ j, t, k, nae, dec, fec }) => {
    const a = als[com[j].i], c = v.classe[b.classe[k]], r = K[b.pic[k]], m = mensal ? t % 12 : -1;
    return [v.inicio + (mensal ? t / 12 | 0 : t), m < 0 ? anoDe(t) : `${String(m + 1).padStart(2, '0')} ${MESES[m]}`, a.al, a.se, a.municipio, a.regional, a.polo, c, PIC[r], v.causa[b.causa[k]], v.subcausa[b.subcausa[k]], v.recorte[b.recorte[k]], v.expurgo[b.expurgo[k]], nae, dec || null, fec || null, ...T3.map(x => x === c ? nae : null), ...K.map(x => x === r ? nae : null)];
  });
  const d = { agora: new Date().toISOString().slice(0, 19) + 'Z', selecao: ex(selecao), filtros: ex(filtros) }, itens = {}, C = n => modelo.campos.indexOf(n);
  for (const i of modelo.lista) {
    const n = typeof linhas[0][i] === 'number', x = itens[i] = [...new Set(linhas.map(l => l[i]))].sort(n ? (a, b) => a - b : (a, b) => a.localeCompare(b, 'pt')), o = x.map((_, k) => `<item x="${k}"/>`).join('');
    d['itens' + i] = n ? `<sharedItems containsSemiMixedTypes="0" containsString="0" containsNumber="1" containsInteger="1" minValue="${x[0]}" maxValue="${x.at(-1)}" count="${x.length}">${x.map(t => `<n v="${t}"/>`).join('')}</sharedItems>` : `<sharedItems count="${x.length}">${x.map(t => `<s v="${ex(t)}"/>`).join('')}</sharedItems>`;
    d['ordem' + i] = `<items count="${x.length + 1}">${o}<item t="default"/></items>`; d[`ordem${i}s`] = `<items count="${x.length}">${o}</items>`;
    d['seg' + i] = `<items count="${x.length}">${x.map((_, k) => `<i x="${k}" s="1"/>`).join('')}</items>`;
  }
  const indice = (i, t) => { const k = itens[i].indexOf(t); return k ? `<x v="${k}"/>` : '<x/>'; }, linhasT = L => `<rowItems count="${L.length}">${L.join('')}</rowItems>`, totais = (t, c0, L) => L.forEach((x, c) => { d[`t${t}${col(c0 + c)}`] = x; });
  // tabela com vários campos de linha: repete os nomes nas células e, no índice, só o que mudou da linha de cima
  const niveis = (L, cs) => L.map((l, k) => { let r = 0; if (k) while (r < cs.length - 1 && L[k - 1][r] === l[r]) r++; return `<i${r ? ` r="${r}"` : ''}>${cs.slice(r).map((c, j) => indice(c, l[r + j])).join('')}</i>`; });
  // Pareto: uma linha por alimentador com NAE
  let ac = 0; const cols = x => [...T3, ...K].map(k => x[k]);
  d.corpo1 = corpo(16, com.map(x => [x.al, x.nae, x.nae / S.nae, (ac += x.nae) / S.nae, ...cols(x), num(x.dec), num(x.fec)]), E.pareto); d.local1 = `A15:M${15 + com.length}`; d.linhas1 = linhasT(com.map(x => `<i>${indice(C('Alimentador'), x.al)}</i>`));
  totais(1, 0, [com.length, S.nae, 1, 1, ...cols(S), S.dec, S.fec]);
  // Causas: PIC, causa e subcausa, cada nível do maior NAE para o menor
  const no = (m, k) => { if (!m.has(k)) m.set(k, { k, nae: 0, dec: 0, fec: 0, f: new Map() }); return m.get(k); }, desce = m => [...m.values()].sort((a, b) => b.nae - a.nae || a.k.localeCompare(b.k, 'pt')), arv = new Map(), cc = ['PIC', 'Causa', 'Subcausa'].map(C), cn = C('NAE');
  for (const l of linhas) { let m = arv; for (const c of cc) { const n = no(m, l[c]); n.nae += l[cn]; n.dec += l[cn + 1] || 0; n.fec += l[cn + 2] || 0; m = n.f; } }
  const L2 = desce(arv).flatMap(a => desce(a.f).flatMap(b => desce(b.f).map(c => [a.k, b.k, c.k, c.nae, c.nae / S.nae, num(c.dec), num(c.fec)])));
  d.corpo2 = corpo(16, L2, E.causas); d.local2 = `A15:G${15 + L2.length}`; d.linhas2 = linhasT(niveis(L2, cc)); totais(2, 3, [S.nae, 1, S.dec, S.fec]);
  // Linha do tempo: ano e mês
  const tm = new Map(); for (const l of linhas) { const k = l[0] + l[1]; if (!tm.has(k)) tm.set(k, [l[0], l[1], 0, 0, ...Array(9).fill(0)]); const o = tm.get(k); o[2] += l[cn]; for (let j = 0; j < 7; j++) o[4 + j] += l[cn + 3 + j] || 0; o[11] += l[cn + 1] || 0; o[12] += l[cn + 2] || 0; }
  const L3 = [...tm.values()].sort((a, b) => a[0] - b[0] || (a[1] < b[1] ? -1 : 1)); for (const l of L3) { l[3] = l[2] / S.nae; if (l[0] < v.inicio + v.semDec / 12) l[11] = l[12] = null; }
  d.corpo3 = corpo(16, L3, E.tempo); d.local3 = `A15:M${15 + L3.length}`; d.linhas3 = linhasT(niveis(L3, [C('Ano'), C('Mês')])); totais(3, 2, [S.nae, 1, ...cols(S), S.dec, S.fec]);
  // tabelas com linha de total: SUBTOTAL muda com o filtro da tabela
  const tabela = (n, chave, tb, nomes, L, es, conta, somas) => {
    const fim = L.length + 2, tot = nomes.map((nome, c) => c === 0 ? cel(fim, 0, 'Total', es[0]) : nome === conta ? [103, L.filter(l => l[c] !== null && l[c] !== undefined).length] : somas.includes(nome) ? [109, L.reduce((t, l) => t + (l[c] || 0), 0)] : '');
    d['corpo' + n] = corpo(2, L, es) + `<row r="${fim}">${tot.map((t, c) => Array.isArray(t) ? `<c r="${col(c)}${fim}"${es[c] ? ` s="${es[c]}"` : ''}><f>SUBTOTAL(${t[0]},${tb}[${nomes[c]}])</f><v>${t[1]}</v></c>` : t).join('')}</row>`;
    d['ref_' + chave] = `A1:${col(nomes.length - 1)}${fim}`; d['filtro_' + chave] = `A1:${col(nomes.length - 1)}${fim - 1}`;
  };
  tabela(4, 'al', 'tbAlimentadores', ['Nº', 'Alimentador', 'Subestação', 'Município', 'Regional', 'Polo', 'NAE', '% do NAE', '% acumulado', ...T3, ...Object.values(PIC), 'DEC (h)', 'FEC'], lista.map(x => { const a = als[x.i]; return [x.pos, x.al, a.se, a.municipio, a.regional, a.polo, x.nae, x.nae / p.T, x.ac / p.T, ...cols(x), num(x.dec), num(x.fec)]; }), E.al, 'Alimentador', ['NAE', '% do NAE', ...T3, ...Object.values(PIC), 'DEC (h)', 'FEC']);
  g2.forEach((g, j) => tabela(5 + j, ['t12', 't3'][j], ['tbTrechosT1T2', 'tbTrechosT3'][j], ['Nº', 'Alimentador', 'Trecho', 'Classe', 'Regional', 'Polo', 'km', 'NAE', '% do NAE', '% acumulado', 'DEC (h)', 'FEC'],
    [...(g.r.length ? g.r : [{ vazio: 1 }]).map(x => x.vazio ? [null, 'Sem NAE nesta classe'] : [x.pos, x.al, x.nome, 'T' + x.classe, als[x.i].regional, als[x.i].polo, x.metros / 1000, x.nae, x.nae / g.T, x.ac / g.T, num(x.dec), num(x.fec)]), ...(g.sem ? [[null, 'Sem trecho identificado', null, null, null, null, null, g.sem]] : [])], E[['t12', 't3'][j]], 'Trecho', ['km', 'NAE', '% do NAE', 'DEC (h)', 'FEC']));
  d.corpo7 = corpo(2, linhas, E.base); d.ref_base = d.filtro_base = `A1:W${linhas.length + 1}`;
  const partes = Object.fromEntries(Object.entries(modelo.partes).map(([k, t]) => [k, t.replace(/\{\{(\w+)\}\}/g, (_, c) => { if (!(c in d)) throw Error('falta ' + c); return d[c]; })]));
  partes['xl/sharedStrings.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" uniqueCount="${textos.size}">${[...textos.keys()].map(t => `<si><t xml:space="preserve">${ex(t)}</t></si>`).join('')}</sst>`;
  return partes;
}
