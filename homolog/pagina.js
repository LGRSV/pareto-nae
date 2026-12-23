{
const V = document.currentScript.src.split('?')[1] || '';
const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), limpo = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const [N0, N2, N4] = [0, 2, 4].map(d => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).format);
const pct = (a, b) => N2(b ? 100 * a / b : 0) + '%', dec = n => n && n < .1 ? N4(n) : N2(n);
const NOMES = { regional: 'Regional', polo: 'Polo', classe: 'Classe', pic: 'PIC', causa: 'Causa', subcausa: 'Subcausa', recorte: 'Recorte', expurgo: 'Expurgo' };
const CLASSE = { T1: '#3b82f6', T2: '#22c55e', T3: '#facc15' }, CIRC = { P: '#b794ff', I: '#2dd4ee', C: '#ff7a90', X: '#94a3b8' }, COR = { a: '#f08a5d', b: '#facc15', c: '#c3ccd2', z: '#8b959c' };
const CIDADES = [['Palmas', -48.33, -10.18], ['Araguaína', -48.21, -7.19], ['Gurupi', -49.07, -11.73], ['Porto Nacional', -48.41, -10.70], ['Paraíso', -48.88, -10.17], ['Guaraí', -48.51, -8.83], ['Dianópolis', -46.82, -11.62], ['Augustinópolis', -47.89, -5.47]];
const est = { vis: '80', n: 10, cor: 'classe', base: 'sat', sel: null, busca: '' }, F = {};
let als, linhas, valores, geo, tracos, caixas, mapa, pronto = false, quadro = 0, area = '';
let p, T, porAl;      // do filtro: o Pareto, os totais e cada alimentador
let q, L;             // da lista: quantos alimentadores e as somas deles
const maior = (x, cs) => Object.keys(cs).reduce((a, b) => x[b] > x[a] ? b : a);      // T1, T2 ou T3, ou o círculo do PIC, com mais NAE no alimentador
const grupo = x => !x.nae ? 'z' : x.em20 ? 'a' : x.em80 ? 'b' : 'c', naLista = () => new Set(p.r.slice(0, q).map(x => x.i));

// Tudo na tela sai daqui: mudou filtro, chama filtra(); mudou visualização, quantidade ou seleção, chama mostra().
function filtra() {
  p = pareto(als, linhas, valores, F); T = soma(p.r); porAl = new Map(p.r.map(x => [x.i, x]));
  if (!porAl.has(est.sel)) est.sel = null;
  mostra();
  const a = [...F.regional, ...F.polo].join(); if (a !== area) { area = a; enquadra(a ? p.r.map(x => x.i) : als.map((_, i) => i)); }      // regional ou polo: o mapa vai até lá
}
function mostra() { q = quantos(p, est.vis, est.n); L = soma(p.r.slice(0, q)); numeros(); faixa(); lista(); curva(); detalhe(); pinta(); filtros(); }
const logo = () => { quadro ||= requestAnimationFrame(() => { quadro = 0; mostra(); }); };

function numeros() {
  const c = (nome, v, sub, cor) => `<div${cor ? ` class="k"` : ''}><span${cor ? ` style="color:${cor}"` : ''}>${nome}</span><b>${v}</b><small>${sub}</small></div>`, visaoPic = est.cor === 'pic';
  const k = visaoPic ? Object.keys(PIC).filter(k => k !== 'X' || T.X) : Object.keys(CLASSE); $('#cards').className = 'k' + k.length;
  $('#cards').innerHTML = c('Alimentadores', N0(q), `${pct(q, p.N)} de ${N0(p.N)}`) + c('NAE', N0(L.nae), `${pct(L.nae, T.nae)} de ${N0(T.nae)}`) +
    k.map(k => visaoPic ? c(k === 'X' ? '<i>Sem causa</i><u>?</u>' : `${k}<i>${PIC[k].slice(1)}</i>`, N0(L[k]), pct(L[k], L.nae) + ' do NAE', CIRC[k]) : c(k, N0(L[k]), `${pct(L[k], T[k])} de ${N0(T[k])}`, CLASSE[k])).join('') +
    [['DEC (h)', 'dec'], ['FEC', 'fec']].map(([n, k]) => c(n, dec(L[k]), `${pct(L[k], T[k])} de ${dec(T[k])}`)).join('');
  const alvo = { 20: [p.k, pct(p.A, p.T) + ' do NAE'], 80: [p.b, N0(p.b) + ' AL'], todos: [p.N, N0(p.N) + ' AL'] };
  for (const b of $('#seg').children) { const [n, t] = alvo[b.value]; b.lastChild.textContent = t; b.setAttribute('aria-pressed', est.vis === b.value || est.vis === 'n' && q === n); }
}
function faixa() {
  const r = $('#faixa'), c = $('#qtd');
  r.disabled = c.disabled = $('#xls').disabled = !p.T; r.max = c.max = Math.max(1, p.N); r.value = q; if (document.activeElement !== c || est.vis !== 'n') c.value = q;
  r.style.setProperty('--p', (p.N > 1 ? 100 * Math.max(0, q - 1) / (p.N - 1) : 100) + '%');
  $('#de').textContent = '/ ' + N0(p.N); $('#fpct').textContent = pct(L.nae, T.nae);
}
function lista() {
  const b = limpo(est.busca.trim()), r = b ? p.r.filter(x => limpo(`${x.al} ${als[x.i].se} ${als[x.i].municipio}`).includes(b)) : p.r.slice(0, q);
  $('tbody').innerHTML = r.map(x => `<tr data-i="${x.i}" class="${x.i === est.sel ? 'sel ' : ''}${x.pos > q ? 'fora' : ''}"><td style="color:${COR[grupo(x)]}">${x.pos}</td><td><button>${esc(x.al)}</button><small>${esc(als[x.i].se)}, ${esc(als[x.i].polo)}</small>${est.cor === 'pic' ? barra(x, CIRC) : ''}</td><td>${N0(x.nae)}</td><td>${pct(x.nae, p.T)}</td><td>${pct(x.ac, p.T)}</td></tr>`).join('') ||
    `<tr><td colspan="5" class="vazio">${b ? 'Nenhum alimentador encontrado.' : 'Nenhum NAE com esses filtros.'}</td></tr>`;
}
const barra = (x, cs) => `<div class="barra">${Object.keys(cs).map(c => x[c] ? `<i style="width:${(100 * x[c] / x.nae).toFixed(2)}%;background:${cs[c]}"></i>` : '').join('')}</div>`;
function curva() {
  const s = $('#curva'), w = s.clientWidth, h = 130, b = 106, t = 25, n = p.N, m = p.r[0]?.nae || 1, X = j => j * w / n, Y = v => b - (b - t) * v;
  if (!n || !w) { s.innerHTML = ''; return; }
  const marca = (k, cor) => { const x = X(k), fim = x > w - 70; return `<line x1="${x}" x2="${x}" y1="${t - 4}" y2="${b}" stroke="${cor}" stroke-dasharray="3 3"/><text x="${fim ? x - 5 : x + 5}" y="${h - 6}" text-anchor="${fim ? 'end' : 'start'}">${k} AL</text>`; };
  const coluna = (j, de, ate, cor) => `<rect x="${X(j).toFixed(2)}" y="${Y(ate / m).toFixed(1)}" width="${Math.max(w / n - .2, .6).toFixed(2)}" height="${((ate - de) / m * (b - t)).toFixed(1)}" fill="${cor}" opacity="${j < q ? 1 : .3}"/>`;
  s.innerHTML = p.r.map((x, j) => { if (est.cor !== 'pic') return coluna(j, 0, x.nae, COR[grupo(x)]); let de = 0; return ['C', 'I', 'P', 'X'].map(k => x[k] ? coluna(j, de, de += x[k], CIRC[k]) : '').join(''); }).join('') +
    `<path fill="none" stroke="#eef1f2" stroke-width="2" d="M0 ${b}${p.r.map((x, j) => `L${X(j + 1).toFixed(1)} ${Y(p.T ? x.ac / p.T : 0).toFixed(1)}`).join('')}"/><text x="${w}" y="12" text-anchor="end">NAE acumulado</text>` +
    marca(p.k, COR.a) + (p.b && Math.abs(X(p.b) - X(p.k)) > 60 ? marca(p.b, COR.b) : '') + (q ? `<circle cx="${Math.min(w - 7, X(q)).toFixed(1)}" cy="${Y(p.T ? L.nae / p.T : 0).toFixed(1)}" r="5" fill="#fff" stroke="${COR.a}" stroke-width="3"/>` : '');
}
function detalhe() {
  const d = $('#det'), x = porAl.get(est.sel); d.hidden = !x; if (!x) return;
  const a = als[x.i], ca = {}, passa = passaLinha(F, valores), visaoPic = est.cor === 'pic';      // na visão PIC, subcausa com a cor do círculo
  for (const l of linhas) if (l[0] === x.i && passa(l)) { const k = visaoPic ? 'PICX'[l[9]] + valores.subcausa[l[3]] : valores.causa[l[2]]; ca[k] = (ca[k] || 0) + l[6]; }
  const partes = cs => barra(x, cs) + `<div class="cl">${Object.keys(cs).filter(c => c !== 'X' || x.X).map(c => `<span style="color:${cs[c]}">${c === 'X' ? '?' : c} <b>${N0(x[c])}</b></span>`).join('')}</div>`;
  d.innerHTML = `<button id="fecha" aria-label="Fechar">×</button><h2>${esc(x.al)}</h2><p>${esc(a.se)}, ${esc(a.municipio)}<br>Regional ${esc(a.regional)}, polo ${esc(a.polo)}</p>
   <dl><dt>Posição</dt><dd>${x.pos}º de ${p.N}</dd><dt>NAE</dt><dd>${N0(x.nae)}</dd><dt>% do NAE</dt><dd>${pct(x.nae, p.T)}</dd><dt>% acumulado</dt><dd>${pct(x.ac, p.T)}</dd><dt>DEC (h)</dt><dd>${dec(x.dec)}</dd><dt>FEC</dt><dd>${dec(x.fec)}</dd></dl>
   ${partes(CLASSE)}${partes(CIRC)}
   ${x.nae ? `<h3>Maiores ${visaoPic ? 'subcausas' : 'causas'}</h3>` : ''}<div class="cau">${Object.entries(ca).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `<span>${visaoPic ? `<i style="background:${CIRC[k[0]]}"></i>${esc(k.slice(1))}` : esc(k)}</span><span class="n">${N0(n)}</span>`).join('')}</div>`;
}

// ---------------------------------------------------------------- Excel da seleção
let modelo;
const traz = src => new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => erro(Error(src)); document.head.append(s); });
async function excel() {
  const b = $('#xls'), rotulo = b.innerHTML; b.disabled = true; b.textContent = 'Gerando…';
  try {
    if (!modelo) [modelo] = await Promise.all([fetch(`modelo_excel.json?${V}`).then(r => r.ok ? r.json() : Promise.reject(Error('modelo'))), traz('https://unpkg.com/fflate@0.8.2/umd/index.js')]);
    await new Promise(r => setTimeout(r, 30));
    const f = Object.keys(NOMES).filter(c => F[c].size).map(c => [NOMES[c], [...F[c]].join(', ')]), semNae = q - p.r.slice(0, q).filter(x => x.nae).length, hoje = new Date().toLocaleDateString('pt-BR').replaceAll('/', '-');
    const selecao = `${N0(q)} de ${N0(p.N)} alimentadores, do maior NAE para o menor${semNae ? ` (${semNae} sem NAE)` : ''}: ${N0(L.nae)} de ${N0(T.nae)} NAE, ${pct(L.nae, T.nae)}. Período: ${valores.periodo}.`;
    const partes = montaExcel(modelo, als, linhas, valores, F, p, q, selecao, f.length ? 'Filtros: ' + f.map(([c, v]) => `${c}: ${v}`).join('; ') : 'Sem filtros');
    const zip = fflate.zipSync(Object.fromEntries(Object.entries(partes).map(([k, t]) => [k, fflate.strToU8(t)])), { level: 6 }), curto = f.map(x => x[1]).join(', ');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([zip], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = `Pareto NAE - ${curto ? (curto.length > 50 ? 'filtrado' : curto.replace(/[\\/:*?"<>|]/g, '-')) + ' - ' : ''}${q} maiores - ${hoje}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
    b.innerHTML = rotulo;
  } catch (e) { console.error(e); b.textContent = 'Não gerou. Tentar de novo'; }
  b.disabled = !p.T;
}

// ---------------------------------------------------------------- filtros
function filtros() {
  for (const c in NOMES) { const b = $('#f-' + c), s = [...F[c]]; b.textContent = NOMES[c] + (s.length ? ': ' + (s.length > 1 ? s.length + ' marcados' : s[0]) : ''); b.className = s.length ? 'on' : ''; }
  $('#limpar').disabled = !Object.values(F).some(s => s.size);
  const d = $('.pop'); if (!d) return;
  const n = contagem(als, linhas, valores, F, d.dataset.c, naLista());
  for (const l of d.querySelectorAll('label')) { const v = n.get(l.firstChild.value) || [0, 0]; l.children[2].textContent = N0(v[0]); l.children[3].textContent = N0(v[1]); }
}
function fechaPop() { const d = $('.pop'); if (d) { d.parentNode.firstChild.setAttribute('aria-expanded', 'false'); d.remove(); } }
function abrePop(c) {
  const b = $('#f-' + c), aberto = b.nextSibling; fechaPop(); if (aberto) return;
  const o = [...contagem(als, linhas, valores, F, c, naLista())].sort(c === 'pic' ? (a, b) => valores.pic.indexOf(a[0]) - valores.pic.indexOf(b[0]) : c.endsWith('causa') ? (a, b) => b[1][1] - a[1][1] || (a[0] < b[0] ? -1 : 1) : (a, b) => a[0].localeCompare(b[0], 'pt'));
  const d = document.createElement('div'); d.className = 'pop'; d.dataset.c = c;
  d.innerHTML = (o.length > 10 ? `<input type="search" id="q-${c}" placeholder="Buscar" aria-label="Buscar ${NOMES[c]}">` : '') + '<div class="cab"><span>NAE</span><span>Na lista</span><span>Total</span></div><div class="ops">' +
    o.map(([v, n]) => `<label><input type="checkbox" value="${esc(v)}" ${F[c].has(v) ? 'checked' : ''}><span>${esc(v)}</span><span>${N0(n[0])}</span><span>${N0(n[1])}</span></label>`).join('') + '</div>';
  d.oninput = e => {
    if (e.target.type === 'search') { const t = limpo(e.target.value); d.querySelectorAll('label').forEach(l => l.hidden = !limpo(l.children[1].textContent).includes(t)); return; }
    F[c][e.target.checked ? 'add' : 'delete'](e.target.value); filtra(); $('#lista').scrollTop = 0;
  };
  b.after(d); b.setAttribute('aria-expanded', 'true');
  const sobra = d.getBoundingClientRect().right - document.documentElement.clientWidth + 16; if (sobra > 0) d.style.left = -sobra + 'px';
}

// ---------------------------------------------------------------- mapa
const trecho = ([i, c, l], id) => ({ type: 'Feature', id, properties: { i, c }, geometry: { type: 'MultiLineString', coordinates: l } });
const solta = (fonte, i) => { if (solta[fonte] !== i) { solta[fonte] = i; mapa.getSource(fonte).setData({ type: 'FeatureCollection', features: i === null ? [] : geo.filter(g => g[0] === i).map(trecho) }); } };
const aceso = [], bolas = [], CORCLASSE = ['match', ['get', 'c'], 'T1', CLASSE.T1, 'T2', CLASSE.T2, CLASSE.T3];
function pinta() {
  for (const k of ['cor', 'base']) for (const b of $('#' + k).children) b.setAttribute('aria-pressed', b.value === est[k]);
  const g = { a: 0, b: 0, c: 0, z: 0, P: 0, I: 0, C: 0, X: 0 }; for (const x of p.r.slice(0, q)) { g[grupo(x)]++; if (x.nae) g[maior(x, CIRC)]++; }
  $('#leg').innerHTML = (est.cor === 'classe' ? Object.entries(CLASSE).map(([c, k]) => [k, c]) : est.cor === 'pic' ? Object.entries(PIC).map(([c, t]) => [CIRC[c], t, g[c]]) : [[COR.a, 'Nos 20%', g.a], [COR.b, 'Até 80%', g.b], [COR.c, 'Demais', g.c]]).concat([[COR.z, 'Sem NAE', g.z], [COR.z, 'Fora da lista', als.length - q]])
    .filter(l => l[2] !== 0).map(([k, t, n]) => `<span><i style="background:${k}"></i>${t}${n ? ` <b>${N0(n)}</b>` : ''}</span>`).join('');
  if (!pronto) return;
  // aceso = alimentador na lista e com NAE naquela classe; muda só a cor do trecho, sem refazer o mapa
  const brilho = i => est.sel === null || est.sel === i ? 1 : .35, cor1 = x => est.cor === 'pareto' ? COR[grupo(x)] : est.cor === 'pic' ? CIRC[maior(x, CIRC)] : CLASSE[maior(x, CLASSE)];
  geo.forEach(([i, c], id) => {
    const x = porAl.get(i), on = x && x.pos <= q && x.nae && (x[c] || !tracos[i].some(k => x[k]));
    const cor = !on ? '' : est.cor === 'classe' && x[c] ? CLASSE[c] : cor1(x), op = on ? brilho(i) : 0;
    if (aceso[id] !== cor + op) { aceso[id] = cor + op; mapa.setFeatureState({ source: 'al', id }, { cor: cor || COR.z, op }); }
  });
  // bolinha do alimentador que é pequeno demais para o zoom: cor da classe com mais NAE, tamanho pelo NAE
  als.forEach((_, i) => {
    const x = porAl.get(i), on = x && x.pos <= q && x.nae, cor = !on ? '' : cor1(x), op = on ? brilho(i) : 0, r = on ? +(3.5 + 5.5 * Math.sqrt(x.nae / p.r[0].nae)).toFixed(2) : 0;
    if (bolas[i] !== cor + op + r) { bolas[i] = cor + op + r; mapa.setFeatureState({ source: 'pt', id: i }, { cor: cor || COR.z, op, r }); }
  });
  solta('um-sel', est.sel);
  const x = porAl.get(est.sel), corSel = est.cor === 'classe' || !x || !x.nae ? CORCLASSE : cor1(x); if (corSel !== pinta.sel) { pinta.sel = corSel; mapa.setPaintProperty('sel', 'line-color', corSel); }
  for (const b of ['sat', 'rua']) mapa.setLayoutProperty(b, 'visibility', est.base === b ? 'visible' : 'none');
  mapa.setLayoutProperty('uf-f', 'visibility', est.base === 'nada' ? 'visible' : 'none');
}
const margem = () => innerWidth > 820 ? { left: est.sel === null ? 24 : 350, right: 40, top: 24, bottom: 70 } : 30;
function enquadra(ids) {
  if (!pronto || !ids.length) return;
  const b = ids.map(i => caixas[i]);
  mapa.fitBounds([[Math.min(...b.map(b => b[0])), Math.min(...b.map(b => b[1]))], [Math.max(...b.map(b => b[2])), Math.max(...b.map(b => b[3]))]],
    { padding: margem(), maxZoom: 13, duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 800 });
}
function escolhe(i, voa) {
  est.sel = i; mostra(); if (i === null) return;
  const largo = innerWidth > 820;
  if (voa) enquadra([i]);
  if (voa && !largo) $('main').scrollIntoView();
  if (!voa && largo) $('tr.sel')?.scrollIntoView({ block: 'center' });
}
function montaMapa(contorno, ses) {
  const xs = contorno.map(c => c[0]), ys = contorno.map(c => c[1]);
  const arcgis = n => ({ type: 'raster', tileSize: 256, maxzoom: 19, tiles: [`https://server.arcgisonline.com/ArcGIS/rest/services/${n}/MapServer/tile/{z}/{y}/{x}`] });
  mapa = window.mapa = new maplibregl.Map({ container: 'mapa', bounds: [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], fitBoundsOptions: { padding: margem() }, attributionControl: false, dragRotate: false, pitchWithRotate: false, fadeDuration: 0, minZoom: 4, maxZoom: 18, maxTileCacheZoomLevels: 2,
    style: { version: 8, sources: { sat: arcgis('World_Imagery'), rua: arcgis('World_Street_Map') },
      layers: [{ id: 'fundo', type: 'background', paint: { 'background-color': '#0b0e10' } }, { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-brightness-max': .7 } }, { id: 'rua', type: 'raster', source: 'rua', layout: { visibility: 'none' } }] } });
  mapa.touchZoomRotate.disableRotation(); mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  // espessura por classe em cada zoom, as mesmas do ARGOS 2.1
  const esp = (t1, t2, t3, mais = 0) => ['interpolate', ['linear'], ['zoom'], ...[5, 9, 14, 19].flatMap((z, k) => [z, ['match', ['get', 'c'], 'T1', t1[k] + mais, 'T2', t2[k] + mais, t3[k] + mais]])];
  const T1 = [1.7, 2.9, 4.6, 9], T2 = [1.2, 2.3, 4, 8], T3 = [.7, 1.3, 3, 7], op = ['number', ['feature-state', 'op'], 0];
  const linha = (id, cor, w, paint = {}, source = 'al') => ({ id, type: 'line', source, layout: { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': ['match', ['get', 'c'], 'T1', 3, 'T2', 2, 1] }, paint: { 'line-color': cor, 'line-width': w, ...paint } });
  mapa.once('style.load', () => {
    const fonte = (id, features, mais) => mapa.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features }, ...mais });
    const ponto = (t, x, y) => ({ type: 'Feature', properties: { t }, geometry: { type: 'Point', coordinates: [x, y] } });
    fonte('uf', [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...contorno, contorno[0]]] } }]);
    fonte('al', geo.map(trecho), { maxzoom: 12 }); fonte('um-sel', []); fonte('um-hov', []);
    // z = zoom em que o alimentador passa de 24 pontos de tela e a bolinha dá lugar ao traçado
    fonte('pt', caixas.map((b, i) => ({ type: 'Feature', id: i, properties: { i, z: Math.log2(24 * 360 / 512 / Math.max(1e-4, Math.hypot(b[2] - b[0], b[3] - b[1]))) }, geometry: { type: 'Point', coordinates: [b[4], b[5]] } })), { maxzoom: 12 }); solta['um-sel'] = solta['um-hov'] = null;
    fonte('se', ses.map(s => ponto(...s))); fonte('cid', CIDADES.map(c => ponto(...c)));
    for (const [t, tam] of [...ses.map(s => [s[0], 13]), ...CIDADES.map(c => [c[0], 16])]) {
      const c = document.createElement('canvas'), x = c.getContext('2d'), letra = `600 ${tam * 2}px "IBM Plex Sans",sans-serif`; x.font = letra;
      c.width = Math.ceil(x.measureText(t).width) + 12; c.height = tam * 2 + 16; x.font = letra; x.textBaseline = 'middle'; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = '#0b0e10'; x.fillStyle = tam > 13 ? '#fff' : '#cfd6da';
      x.strokeText(t, 6, c.height / 2); x.fillText(t, 6, c.height / 2);
      if (!mapa.hasImage(t)) mapa.addImage(t, x.getImageData(0, 0, c.width, c.height), { pixelRatio: 2 });
    }
    const c = document.createElement('canvas'), x = c.getContext('2d'); c.width = c.height = 20; x.fillStyle = '#0b0e10'; x.fillRect(0, 0, 20, 20); x.fillStyle = '#fff'; x.fillRect(4, 4, 12, 12); mapa.addImage('subestação', x.getImageData(0, 0, 20, 20), { pixelRatio: 2 });
    [{ id: 'uf-f', type: 'fill', source: 'uf', layout: { visibility: 'none' }, paint: { 'fill-color': '#151b1f' } }, { id: 'uf-l', type: 'line', source: 'uf', paint: { 'line-color': '#fff', 'line-width': 1.4, 'line-opacity': .75 } },
      linha('fora', COR.z, esp([.9, 1.4, 2.6, 5], [.7, 1.2, 2.4, 5], [.5, 1, 2.2, 5]), { 'line-opacity': ['case', ['>', op, 0], 0, .45] }),
      linha('borda', '#0b0e10', esp([2.6, 4.7, 7.6, 13], [2, 4, 7, 12], [1.4, 2.6, 5, 10]), { 'line-opacity': op }), linha('al', ['to-color', ['feature-state', 'cor'], COR.z], esp(T1, T2, T3), { 'line-opacity': op }),
      linha('sel-borda', '#fff', esp(T1, T2, T3, 3), {}, 'um-sel'), linha('sel', CORCLASSE, esp(T1, T2, T3, .6), {}, 'um-sel'), linha('hov', COR.a, esp(T1, T2, T3, 1.5), {}, 'um-hov'),
      { id: 'pt', type: 'circle', source: 'pt', filter: ['<', ['zoom'], ['get', 'z']], paint: { 'circle-radius': ['number', ['feature-state', 'r'], 0], 'circle-color': ['to-color', ['feature-state', 'cor'], COR.z], 'circle-opacity': op, 'circle-stroke-color': '#0b0e10', 'circle-stroke-width': 1.5, 'circle-stroke-opacity': op } },
      { id: 'se', type: 'symbol', source: 'se', minzoom: 7, layout: { 'icon-image': 'subestação', 'icon-allow-overlap': true, 'icon-ignore-placement': true } },
      { id: 'cid', type: 'symbol', source: 'cid', maxzoom: 9, layout: { 'icon-image': ['get', 't'], 'icon-padding': 4, 'icon-anchor': 'bottom', 'icon-offset': [0, -9] } },
      { id: 'se-t', type: 'symbol', source: 'se', minzoom: 8, layout: { 'icon-image': ['get', 't'], 'icon-anchor': 'top', 'icon-offset': [0, 5] } }].forEach(l => mapa.addLayer(l));
    pronto = true; $('#aviso').hidden = true; pinta();
  });
  const balao = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12 });
  const acha = pt => pronto ? mapa.queryRenderedFeatures([[pt.x - 5, pt.y - 5], [pt.x + 5, pt.y + 5]], { layers: ['al', 'pt'] }).map(f => porAl.get(f.properties.i)).filter(Boolean).sort((a, b) => a.pos - b.pos)[0] : null;
  let ev = null;
  mapa.on('mousemove', e => {
    if (ev) { ev = e; return; } ev = e;
    requestAnimationFrame(() => {
      const e = ev; ev = null; if (mapa.isMoving() || roda.on) return;
      const x = acha(e.point); mapa.getCanvas().style.cursor = x ? 'pointer' : ''; solta('um-hov', x ? x.i : null);
      if (x) balao.setLngLat(e.lngLat).setHTML(`<b>${esc(x.al)}</b><br>${esc(als[x.i].se)}<br>${x.pos}º, ${N0(x.nae)} NAE, ${pct(x.nae, p.T)}`).addTo(mapa); else balao.remove();
    });
  });
  mapa.on('mouseout', () => { if (pronto) solta('um-hov', null); balao.remove(); });
  mapa.on('click', e => { const x = acha(e.point); escolhe(x ? x.i : null); });
  // um giro da roda = um nível de zoom, com o ponto do mouse parado, igual ao ARGOS 2.1 (com o Windows em 1 linha por giro, o zoom padrão quase não anda)
  const roda = { on: false }, lim = z => Math.max(mapa.getMinZoom(), Math.min(mapa.getMaxZoom(), z));
  const giro = e => { const w = e.wheelDeltaY || 0; if (e.ctrlKey && !e.deltaMode && Math.abs(e.deltaY) < 20) return -e.deltaY / 69.3; if (e.deltaMode && !w) return -Math.sign(e.deltaY); return w && Math.abs(Math.abs(w) - 3 * Math.abs(e.deltaY)) > .05 * Math.abs(w) ? w / 120 : -e.deltaY / (e.ctrlKey ? 45 : 130); };
  const gira = t => { if (!roda.on) return; const z = mapa.getZoom(), dt = Math.min(60, Math.max(8, t - roda.t)), f = roda.z - z, n = Math.abs(f) < .004 ? roda.z : z + f * (1 - Math.exp(-dt / 85)); roda.t = t; mapa.easeTo({ zoom: n, around: mapa.unproject(roda.p), duration: 0 }); if (n === roda.z) roda.on = false; else requestAnimationFrame(gira); };
  mapa.scrollZoom.disable();
  mapa.getContainer().addEventListener('wheel', e => {
    e.preventDefault(); const r = mapa.getCanvas().getBoundingClientRect(), passo = Math.max(-2, Math.min(2, giro(e)));
    roda.p = [e.clientX - r.left, e.clientY - r.top]; roda.z = lim((roda.on ? roda.z : mapa.getZoom()) + passo);
    if (!roda.on) { roda.on = true; roda.t = performance.now(); mapa.stop(); balao.remove(); requestAnimationFrame(gira); }
  }, { passive: false });
  mapa.getCanvasContainer().addEventListener('pointerdown', () => { roda.on = false; }, true);
}

async function inicia() {
  const nomes = ['alimentadores', 'nae', 'valores', 'geometria', 'contorno', 'subestacoes', 'pic']; let feitos = 0, contorno, ses, pic;
  [als, linhas, valores, geo, contorno, ses, pic] = await Promise.all(nomes.map(async n => { const r = await fetch(`${n}.json?${V}`); if (!r.ok) throw Error(n); const d = await r.json(); $('#aviso').textContent = `Carregando o mapa… ${++feitos} de ${nomes.length}`; return d; }));
  marcaPic(linhas, valores, pic);
  tracos = als.map(() => []); caixas = als.map(() => [180, 90, -180, -90, 0, 0, 0]);      // caixa e centro de cada alimentador
  for (const [i, c, l] of geo) { tracos[i].push(c); const b = caixas[i]; for (const q of l) for (const [x, y] of q) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); b[4] += x; b[5] += y; b[6]++; } }
  for (const b of caixas) { b[4] /= b[6]; b[5] /= b[6]; }
  for (const c in NOMES) F[c] = new Set();
  $('#filtros').innerHTML = Object.keys(NOMES).map(c => `<div class="f"><button id="f-${c}" aria-expanded="false"></button></div>`).join('') + '<button id="limpar">Limpar filtros</button>';
  for (const c in NOMES) $('#f-' + c).onclick = () => abrePop(c);
  $('#limpar').onclick = () => { for (const c in F) F[c].clear(); fechaPop(); filtra(); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.f')) fechaPop(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.pop')) fechaPop(); else if (est.sel !== null) escolhe(null); } });
  $('#seg').onclick = e => { const b = e.target.closest('button'); if (b) { est.vis = b.value; mostra(); $('#lista').scrollTop = 0; } };
  for (const k of ['cor', 'base']) $('#' + k).onclick = e => { const b = e.target.closest('button'); if (b) { est[k] = b.value; mostra(); } };
  $('#faixa').oninput = $('#qtd').oninput = e => { const n = Math.round(+e.target.value); if (n >= 1) { est.vis = 'n'; est.n = n; logo(); } };
  $('#qtd').onblur = faixa; $('#xls').onclick = excel;
  $('#busca').oninput = e => { est.busca = e.target.value; lista(); };
  $('tbody').onclick = e => { const i = e.target.closest('tr')?.dataset.i; if (i) escolhe(+i === est.sel ? null : +i, true); };
  $('#det').onclick = e => { if (e.target.id === 'fecha') escolhe(null); };
  $('#curva').onclick = e => { const x = p.r[Math.floor(e.offsetX / $('#curva').clientWidth * p.N)]; if (x) escolhe(x.i, true); };
  filtra(); const ro = new ResizeObserver(curva); ro.observe($('#curva'));
  await document.fonts?.load('600 16px "IBM Plex Sans"').catch(() => {});
  try { montaMapa(contorno, ses); } catch (e) { console.error(e); $('#aviso').textContent = 'O mapa não abriu neste navegador. A lista ao lado funciona.'; }
}
if (location.pathname.includes('/homolog/')) { document.title = '[HOMOLOG] ' + document.title; $('h1').insertAdjacentHTML('beforeend', ' <em>homologação</em>'); }
inicia().catch(e => { console.error(e); $('#aviso').textContent = 'Os dados não carregaram. Atualize a página.'; });
}
