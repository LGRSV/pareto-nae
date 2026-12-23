// Excel da seleção: preenche o modelo feito no Excel (modelo_excel.json) com os alimentadores da lista e os filtros da tela.
// Abas: Pareto e Causas (tabelas dinâmicas com as mesmas segmentações), Alimentadores e Base. Devolve { caminho: texto } de cada parte do .xlsx.
function montaExcel(modelo, als, linhas, valores, f, p, q, selecao, filtros) {
  const lista = p.r.slice(0, q), com = lista.filter(x => x.nae), S = soma(lista), E = modelo.estilos, K = Object.keys(PIC), T3 = ['T1', 'T2', 'T3'];
  const ex = t => String(t).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;'), col = c => String.fromCharCode(65 + c), textos = new Map();
  const cel = (r, c, v, s) => {
    if (v === null || v === undefined) return '';
    const e = s ? ` s="${s}"` : ''; if (typeof v === 'number') return `<c r="${col(c)}${r}"${e}><v>${v}</v></c>`;
    if (!textos.has(v)) textos.set(v, textos.size); return `<c r="${col(c)}${r}"${e} t="s"><v>${textos.get(v)}</v></c>`;
  };
  const corpo = (r0, L, es) => L.map((vs, k) => `<row r="${r0 + k}">${vs.map((v, c) => cel(r0 + k, c, v, es[c])).join('')}</row>`).join('');
  // Base: as linhas da seleção, na ordem da lista
  const passa = passaLinha(f, valores), de = new Map(com.map(x => [x.i, []])); for (const l of linhas) if (de.has(l[0]) && passa(l)) de.get(l[0]).push(l);
  const base = com.flatMap(x => de.get(x.i)).map(l => { const a = als[l[0]], c = valores.classe[l[1]], k = K[l[9]]; return [a.al, a.se, a.municipio, a.regional, a.polo, c, PIC[k], valores.causa[l[2]], valores.subcausa[l[3]], valores.recorte[l[4]], valores.expurgo[l[5]], l[6], l[7], l[8], ...T3.map(t => t === c ? l[6] : null), ...K.map(t => t === k ? l[6] : null)]; });
  const d = { agora: new Date().toISOString().slice(0, 19) + 'Z', selecao: ex(selecao), filtros: ex(filtros) }, itens = {};
  for (const i of modelo.lista) {
    const v = itens[i] = [...new Set(base.map(b => b[i]))].sort((a, b) => a.localeCompare(b, 'pt')), x = v.map((_, k) => `<item x="${k}"/>`).join('');
    d['itens' + i] = `<sharedItems count="${v.length}">${v.map(t => `<s v="${ex(t)}"/>`).join('')}</sharedItems>`;
    d['ordem' + i] = `<items count="${v.length + 1}">${x}<item t="default"/></items>`; d[`ordem${i}s`] = `<items count="${v.length}">${x}</items>`;
    d['seg' + i] = `<items count="${v.length}">${v.map((_, k) => `<i x="${k}" s="1"/>`).join('')}</items>`;
  }
  const indice = (i, t) => { const k = itens[i].indexOf(t); return k ? `<x v="${k}"/>` : '<x/>'; };
  // Pareto: uma linha por alimentador com NAE
  let ac = 0; const cols = x => [...T3, ...K].map(k => x[k]);
  d.corpo1 = corpo(16, com.map(x => [x.al, x.nae, x.nae / S.nae, (ac += x.nae) / S.nae, ...cols(x), x.dec, x.fec]), E.pareto);
  d.local1 = `A15:M${15 + com.length}`; d.linhas1 = `<rowItems count="${com.length}">${com.map(x => `<i>${indice(0, x.al)}</i>`).join('')}</rowItems>`;
  [com.length, S.nae, 1, 1, ...cols(S), S.dec, S.fec].forEach((v, c) => { d['t1' + col(c)] = v; });
  // Causas: PIC, causa e subcausa, cada nível do maior NAE para o menor
  const arv = new Map(), no = (m, k) => { if (!m.has(k)) m.set(k, { k, nae: 0, dec: 0, fec: 0, f: new Map() }); return m.get(k); }, desce = m => [...m.values()].sort((a, b) => b.nae - a.nae || a.k.localeCompare(b.k, 'pt'));
  for (const b of base) { let m = arv; for (const c of [6, 7, 8]) { const n = no(m, b[c]); n.nae += b[11]; n.dec += b[12] || 0; n.fec += b[13] || 0; m = n.f; } }
  const L2 = [], I2 = []; for (const a of desce(arv)) { let ra = 0; for (const b of desce(a.f)) { let rb = ra; for (const c of desce(b.f)) { L2.push([a.k, b.k, c.k, c.nae, c.nae / S.nae, c.dec, c.fec]); I2.push(`<i${rb ? ` r="${rb}"` : ''}>${[indice(6, a.k), indice(7, b.k), indice(8, c.k)].slice(rb).join('')}</i>`); rb = 2; } ra = 1; } }
  d.corpo2 = corpo(16, L2, E.causas); d.local2 = `A15:G${15 + L2.length}`; d.linhas2 = `<rowItems count="${I2.length}">${I2.join('')}</rowItems>`;
  [S.nae, 1, S.dec, S.fec].forEach((v, c) => { d['t2' + col(c + 3)] = v; });
  // Alimentadores: a lista da tela, com a porcentagem sobre o total dos filtros, e a linha de total
  const nomes = ['Nº', 'Alimentador', 'Subestação', 'Município', 'Regional', 'Polo', 'NAE', '% do NAE', '% acumulado', ...T3, ...Object.values(PIC), 'DEC (h)', 'FEC'], fim = lista.length + 2, tot = [null, lista.length, null, null, null, null, S.nae, S.nae / p.T, null, ...cols(S), S.dec, S.fec];
  d.corpo3 = corpo(2, lista.map(x => { const a = als[x.i]; return [x.pos, x.al, a.se, a.municipio, a.regional, a.polo, x.nae, x.nae / p.T, x.ac / p.T, ...cols(x), x.dec, x.fec]; }), E.al) +
    `<row r="${fim}">${cel(fim, 0, 'Total', 0)}${tot.map((v, c) => v === null ? '' : `<c r="${col(c)}${fim}"${E.al[c] ? ` s="${E.al[c]}"` : ''}><f>SUBTOTAL(${c === 1 ? 103 : 109},tbAlimentadores[${nomes[c]}])</f><v>${v}</v></c>`).join('')}</row>`;
  d.ref_al = `A1:R${fim}`; d.filtro_al = `A1:R${fim - 1}`; d.corpo4 = corpo(2, base, E.base); d.ref_base = d.filtro_base = `A1:U${base.length + 1}`;
  const partes = Object.fromEntries(Object.entries(modelo.partes).map(([k, t]) => [k, t.replace(/\{\{(\w+)\}\}/g, (_, c) => { if (!(c in d)) throw Error('falta ' + c); return d[c]; })]));
  partes['xl/sharedStrings.xml'] = `<?xml version="1.0" encoding="UTF-8" standalone="yes"?>\n<sst xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" uniqueCount="${textos.size}">${[...textos.keys()].map(t => `<si><t xml:space="preserve">${ex(t)}</t></si>`).join('')}</sst>`;
  return partes;
}
