{
const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`);
const int = n => n.toLocaleString('pt-BR'), dec = n => n.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
const pct = (a, b) => (b ? 100 * a / b : 0).toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + '%';
const NOMES = { regional: 'Regional', polo: 'Polo', classe: 'Classe', causa: 'Causa', subcausa: 'Subcausa', recorte: 'Recorte', expurgo: 'Expurgo' };
const COR = { a: '#f08a5d', b: '#facc15', c: '#7d8791', z: '#343c42', f: '#6b757c' }, CLASSE = { T1: '#3b82f6', T2: '#22c55e', T3: '#facc15' };
const CIDADES = [['Palmas', -48.33, -10.18], ['Araguaína', -48.21, -7.19], ['Gurupi', -49.07, -11.73], ['Porto Nacional', -48.41, -10.70], ['Paraíso', -48.88, -10.17], ['Guaraí', -48.51, -8.83], ['Dianópolis', -46.82, -11.62], ['Augustinópolis', -47.89, -5.47]];
let als, linhas, valores, geo, p, mapa, pronto = false, balao;
const est = { vis: '80', n: 0, cor: 'classe', base: 'sat', f: {}, sel: null, busca: '' }, F = {};
const guarda = () => ({ ...est, f: Object.fromEntries(Object.entries(F).map(([c, s]) => [c, [...s]])) });
const naLista = x => est.vis === 'todos' || est.vis === 'n' && x.pos <= est.n || est.vis !== 'n' && (est.vis === '20' ? x.em20 : x.em80);
const grupo = x => !x.nae ? 'z' : x.em20 ? 'a' : x.em80 ? 'b' : 'c';

function opcoes(c) {
  const g = { ...F, [c]: null }, n = new Map(), usa = k => g[k] && g[k].size, j = CAMPOS.indexOf(c);
  if (j < 0) for (const a of als) n.set(a[c], 0);
  for (const l of linhas) {
    const a = als[l[0]];
    if (usa('regional') && !g.regional.has(a.regional) || usa('polo') && !g.polo.has(a.polo)) continue;
    if (CAMPOS.some((k, i) => usa(k) && !g[k].has(valores[k][l[i + 1]]))) continue;
    const v = j < 0 ? a[c] : valores[c][l[j + 1]];
    n.set(v, (n.get(v) || 0) + l[6]);
  }
  for (const v of F[c] || []) if (!n.has(v)) n.set(v, 0);
  const o = [...n]; return ['causa', 'subcausa'].includes(c) ? o.sort((a, b) => b[1] - a[1]) : o.sort((a, b) => a[0].localeCompare(b[0], 'pt'));
}
function rotulos() {
  for (const c in NOMES) {
    const b = $('#f-' + c), s = [...F[c]];
    b.textContent = NOMES[c] + (s.length === 1 ? ': ' + s[0] : s.length ? ': ' + s.length + ' marcados' : ' ▾'); b.className = s.length ? 'on' : '';
  }
  $('#limpar').hidden = !Object.values(F).some(s => s.size);
}
function fechaPop() { const x = $('.pop'); if (x) { x.parentNode.firstChild.setAttribute('aria-expanded', 'false'); x.remove(); } }
function abrePop(c) {
  const ja = $('#f-' + c).nextSibling; fechaPop(); if (ja) return;
  const o = opcoes(c), d = document.createElement('div'); d.className = 'pop';
  d.innerHTML = (o.length > 10 ? `<input type="search" id="q-${c}" placeholder="Buscar" aria-label="Buscar ${NOMES[c]}">` : '') + '<div class="ops">' +
    o.map(([v, n], i) => `<label><input type="checkbox" value="${esc(v)}" ${F[c].has(v) ? 'checked' : ''}><span>${esc(v)}</span><span>${int(n)}</span></label>`).join('') + '</div>';
  d.oninput = e => {
    if (e.target.type === 'search') { const q = e.target.value.toLowerCase(); d.querySelectorAll('label').forEach(l => l.hidden = !l.textContent.toLowerCase().includes(q)); return; }
    F[c][e.target.checked ? 'add' : 'delete'](e.target.value); tudo();
  };
  $('#f-' + c).after(d); $('#f-' + c).setAttribute('aria-expanded', 'true');
  const dir = d.getBoundingClientRect().right - innerWidth + 16; if (dir > 0) d.style.left = -dir + 'px';
}

function cartoes() {
  const L = p.r.filter(naLista), n = L.reduce((t, x) => t + x.nae, 0), S = k => L.reduce((t, x) => t + x[k], 0);
  $('#cards').innerHTML = [['20% AL', pct(p.A, p.T), `${int(p.k)} AL, ${int(p.A)} NAE`], ['80% NAE', int(p.b) + ' AL', `${pct(p.b, p.N)} dos AL, ${int(p.B)} NAE`],
    ['Todos', int(p.N) + ' AL', `${int(p.T)} NAE`], ['Na lista', pct(n, p.T), `${int(L.length)} AL, ${int(n)} NAE`]]
    .map(([t, v, s]) => `<div><b>${v}</b><strong>${t}</strong><span>${s}</span></div>`).join('');
  $('#total').innerHTML = `<span>NAE <b>${int(n)}</b></span><span>DEC (h) <b>${dec(S('dec'))}</b></span><span>FEC <b>${dec(S('fec'))}</b></span>`;
  document.querySelectorAll('#seg button').forEach(b => b.setAttribute('aria-pressed', b.dataset.v === est.vis));
}
function faixa() {
  const n = p.r.filter(naLista).length, r = $('#faixa'), q = $('#qtd');
  r.max = q.max = p.N; r.min = q.min = Math.min(1, p.N); r.value = n; if (document.activeElement !== q) q.value = n;
  r.style.setProperty('--p', (p.N > 1 ? 100 * (n - 1) / (p.N - 1) : 100) + '%');
  $('#de').textContent = '/ ' + int(p.N); $('#fpct').textContent = pct(n ? p.r[n - 1].ac : 0, p.T);
}
let espera;
function quantos(v) {
  const n = Math.round(+v); if (!(n >= 1)) return;
  est.vis = 'n'; est.n = Math.min(n, p.N); cartoes(); faixa(); lista(); curva(); $('#lista').scrollTop = 0;
  clearTimeout(espera); espera = setTimeout(pinta, 120);
}
function lista() {
  const q = est.busca.trim().toLowerCase();
  $('tbody').innerHTML = p.r.filter(x => naLista(x) && (!q || [x.al, als[x.i].se, als[x.i].municipio].join(' ').toLowerCase().includes(q))).map(x =>
    `<tr data-i="${x.i}" class="${x.i === est.sel ? 'sel' : ''}"><td style="color:${COR[grupo(x) === 'z' ? 'c' : grupo(x)]}">${x.pos}</td><td><button>${esc(x.al)}</button><small>${esc(als[x.i].se)}, ${esc(als[x.i].polo)}</small></td><td>${int(x.nae)}</td><td>${pct(x.nae, p.T)}</td><td>${pct(x.ac, p.T)}</td></tr>`).join('');
}
function curva() {
  const s = $('#curva'), w = s.clientWidth, h = 130, b = 106, t = 18, n = p.N, m = p.r[0]?.nae || 1, X = j => j * w / n, Y = v => b - (b - t) * v;
  if (!n || !w) return s.innerHTML = '';
  const marca = (k, txt, c) => { const x = X(k), fim = x > w - 120; return `<line x1="${x}" x2="${x}" y1="${t - 4}" y2="${b}" stroke="${c}" stroke-dasharray="3 3"/><text x="${fim ? x - 5 : x + 5}" y="${h - 6}" text-anchor="${fim ? 'end' : 'start'}">${txt}</text>`; };
  s.innerHTML = p.r.map((x, j) => `<rect x="${X(j)}" y="${Y(x.nae / m)}" width="${Math.max(w / n - .2, .6)}" height="${b - Y(x.nae / m)}" fill="${COR[grupo(x)]}" opacity="${naLista(x) ? 1 : .35}"/>`).join('') +
    `<path fill="none" stroke="#eef1f2" stroke-width="2" d="M0 ${b}${p.r.map((x, j) => `L${X(j + 1).toFixed(1)} ${Y(p.T ? x.ac / p.T : 0).toFixed(1)}`).join('')}"/>` +
    marca(p.k, `${p.k} AL`, COR.a) + (p.b && Math.abs(X(p.b) - X(p.k)) > 60 ? marca(p.b, `${p.b} AL`, COR.b) : '') + `<text x="${w}" y="12" text-anchor="end">NAE acumulado</text>`;
}
function detalhe() {
  const d = $('#det'), x = p.r.find(x => x.i === est.sel); d.hidden = !x; if (!x) return;
  const a = als[x.i], ca = {}, usa = c => F[c].size;
  for (const l of linhas) if (l[0] === x.i && !CAMPOS.some((c, i) => usa(c) && !F[c].has(valores[c][l[i + 1]]))) { const k = valores.causa[l[2]]; ca[k] = (ca[k] || 0) + l[6]; }
  d.innerHTML = `<button id="fecha" aria-label="Fechar">×</button><h2>${esc(x.al)}</h2><p>${esc(a.se)}, ${esc(a.municipio)}<br>Regional ${esc(a.regional)}, polo ${esc(a.polo)}</p>
   <dl><dt>Posição</dt><dd>${x.pos}º de ${p.N}</dd><dt>NAE</dt><dd>${int(x.nae)}</dd><dt>% do NAE</dt><dd>${pct(x.nae, p.T)}</dd><dt>% acumulado</dt><dd>${pct(x.ac, p.T)}</dd><dt>DEC (h)</dt><dd>${dec(x.dec)}</dd><dt>FEC</dt><dd>${dec(x.fec)}</dd></dl>
   <div class="barra">${Object.keys(CLASSE).map(c => `<i style="width:${x.nae ? 100 * x[c] / x.nae : 0}%;background:${CLASSE[c]}"></i>`).join('')}</div>
   <div class="cl">${Object.keys(CLASSE).map(c => `<span style="color:${CLASSE[c]}">${c} <b>${int(x[c])}</b></span>`).join('')}</div>
   ${x.nae ? '<h3>Maiores causas</h3>' : ''}<div class="cau">${Object.entries(ca).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `<span>${esc(k)}</span><span class="n">${int(n)}</span>`).join('')}</div>`;
  $('#fecha').onclick = () => escolhe(null);
}
const um = i => ({ type: 'FeatureCollection', features: i === null ? [] : geo.filter(g => g[0] === i).map(trecho) });
const trecho = ([i, c, l]) => ({ type: 'Feature', id: i, properties: { i, c }, geometry: { type: 'MultiLineString', coordinates: l } });
const solta = (fonte, i) => mapa.getSource(fonte).setData(um(i));
function pinta() {
  const g = { a: [], b: [], c: [], z: [] }; let fora = 0;
  for (const x of p.r) if (naLista(x)) g[grupo(x)].push(x.i); else fora++;
  const usa = [...g.a, ...g.b, ...g.c], porClasse = est.cor === 'classe', cs = Object.keys(CLASSE).filter(c => !F.classe.size || F.classe.has(c));
  $('#grupos').hidden = false;
  document.querySelectorAll('#cor button').forEach(b => b.setAttribute('aria-pressed', b.dataset.c === est.cor));
  document.querySelectorAll('#base button').forEach(b => b.setAttribute('aria-pressed', b.dataset.b === est.base));
  const T = c => p.r.reduce((t, x) => t + (naLista(x) ? x[c] : 0), 0);
  $('#leg').innerHTML = (porClasse ? cs.map(c => [CLASSE[c], c, int(T(c)) + ' NAE']) : [[COR.a, 'Nos 20% com mais NAE', g.a.length], [COR.b, 'Até 80% do NAE', g.b.length], [COR.c, 'Os demais', g.c.length]].filter(l => l[2]).map(l => [l[0], l[1], l[2] + ' AL']))
    .concat([[COR.f, 'Sem NAE', g.z.length], [COR.f, 'Fora da lista', fora]].filter(l => l[2]).map(l => [l[0], l[1], l[2] + ' AL'])).map(([k, t, n]) => `<div><i style="background:${k}"></i>${t}<span class="n">${n}</span></div>`).join('');
  if (!pronto) return;
  const dentro = ['all', ['in', ['get', 'i'], ['literal', usa]], ['in', ['get', 'c'], ['literal', cs]]];
  mapa.setFilter('fora', ['!', dentro]); mapa.setFilter('borda', dentro); mapa.setFilter('al', dentro);
  mapa.setPaintProperty('al', 'line-color', porClasse ? COR_CLASSE : ['case', ['in', ['get', 'i'], ['literal', g.a]], COR.a, ['in', ['get', 'i'], ['literal', g.b]], COR.b, COR.c]);
  for (const id of ['al', 'borda']) mapa.setPaintProperty(id, 'line-opacity', est.sel === null ? 1 : .35);
  solta('um-sel', est.sel); fundo();
}
const COR_CLASSE = ['match', ['get', 'c'], 'T1', CLASSE.T1, 'T2', CLASSE.T2, 'T3', CLASSE.T3, '#aab3b9'];
function fundo() { for (const b of ['sat', 'rua']) mapa.setLayoutProperty(b, 'visibility', est.base === b ? 'visible' : 'none'); mapa.setLayoutProperty('uf-f', 'visibility', est.base === 'nada' ? 'visible' : 'none'); }
function tudo() { p = pareto(als, linhas, valores, F); if (est.sel !== null && !p.r.some(x => x.i === est.sel)) est.sel = null; if (est.vis === 'n') est.n = Math.min(est.n, p.N) || 1; rotulos(); cartoes(); faixa(); lista(); curva(); detalhe(); pinta(); }
const caixa = i => { let a = 180, b = 90, c = -180, d = -90; for (const g of geo) if (g[0] === i) for (const l of g[2]) for (const [x, y] of l) { a = Math.min(a, x); c = Math.max(c, x); b = Math.min(b, y); d = Math.max(d, y); } return [[a, b], [c, d]]; };
function escolhe(i, voa) {
  est.sel = i; lista(); detalhe(); pinta();
  if (i === null) return;
  const m = innerWidth > 820;
  if (voa && pronto) mapa.fitBounds(caixa(i), { padding: m ? { left: 350, right: 50, top: 50, bottom: 50 } : 40, maxZoom: 13, duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 900 });
  if (voa && !m) $('main').scrollIntoView();
  if (!voa && m) $('tr.sel')?.scrollIntoView({ block: 'center' });
}

function montaMapa(contorno, ses) {
  const xs = contorno.map(c => c[0]), ys = contorno.map(c => c[1]), lim = [[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]];
  const arcgis = n => ({ type: 'raster', tileSize: 256, maxzoom: 19, tiles: [`https://server.arcgisonline.com/ArcGIS/rest/services/${n}/MapServer/tile/{z}/{y}/{x}`] });
  // espessura por classe em cada zoom, as mesmas do ARGOS 2.1
  const esp = (t1, t2, t3, mais = 0) => ['interpolate', ['linear'], ['zoom'], ...[5, 9, 14, 19].flatMap((z, k) => [z, ['match', ['get', 'c'], 'T1', t1[k] + mais, 'T2', t2[k] + mais, t3[k] + mais]])];
  const T1 = [1.7, 2.9, 4.6, 9], T2 = [1.2, 2.3, 4, 8], T3 = [.7, 1.3, 3, 7];
  const linha = (id, cor, w, extra = {}, source = 'al') => ({ id, type: 'line', source, layout: { 'line-cap': 'round', 'line-join': 'round', 'line-sort-key': ['match', ['get', 'c'], 'T1', 3, 'T2', 2, 1] }, paint: { 'line-color': cor, 'line-width': w, ...extra } });
  mapa = new maplibregl.Map({ container: 'mapa', bounds: lim, fitBoundsOptions: { padding: 24 }, attributionControl: false, dragRotate: false, pitchWithRotate: false, minZoom: 4, maxZoom: 17,
    style: { version: 8, sources: { sat: arcgis('World_Imagery'), rua: arcgis('World_Street_Map') },
      layers: [{ id: 'fundo', type: 'background', paint: { 'background-color': '#0b0e10' } }, { id: 'sat', type: 'raster', source: 'sat', paint: { 'raster-brightness-max': .7 } }, { id: 'rua', type: 'raster', source: 'rua', layout: { visibility: 'none' } }] } });
  mapa.touchZoomRotate.disableRotation(); mapa.addControl(new maplibregl.NavigationControl({ showCompass: false }), 'top-right');
  mapa.on('load', () => {
    const fonte = (id, features) => mapa.addSource(id, { type: 'geojson', data: { type: 'FeatureCollection', features } });
    const ponto = (t, x, y) => ({ type: 'Feature', properties: { t }, geometry: { type: 'Point', coordinates: [x, y] } });
    fonte('uf', [{ type: 'Feature', properties: {}, geometry: { type: 'Polygon', coordinates: [[...contorno, contorno[0]]] } }]);
    fonte('al', geo.map(trecho));
    fonte('um-sel', []); fonte('um-hov', []);
    fonte('se', ses.map(s => ponto(...s))); fonte('cid', CIDADES.map(c => ponto(...c)));
    for (const [t, tam] of [...ses.map(s => [s[0], 13]), ...CIDADES.map(c => [c[0], 16])]) {
      const c = document.createElement('canvas'), x = c.getContext('2d'), fo = `600 ${tam * 2}px "IBM Plex Sans",sans-serif`; x.font = fo;
      c.width = Math.ceil(x.measureText(t).width) + 12; c.height = tam * 2 + 16; x.font = fo; x.textBaseline = 'middle'; x.lineWidth = 7; x.lineJoin = 'round'; x.strokeStyle = '#0b0e10'; x.fillStyle = tam > 13 ? '#fff' : '#cfd6da';
      x.strokeText(t, 6, c.height / 2); x.fillText(t, 6, c.height / 2);
      if (!mapa.hasImage(t)) mapa.addImage(t, x.getImageData(0, 0, c.width, c.height), { pixelRatio: 2 });
    }
    [{ id: 'uf-f', type: 'fill', source: 'uf', paint: { 'fill-color': '#151b1f' } }, { id: 'uf-l', type: 'line', source: 'uf', paint: { 'line-color': '#fff', 'line-width': 1.4, 'line-opacity': .75 } },
      linha('fora', '#8b959c', esp([.9, 1.4, 2.6, 5], [.7, 1.2, 2.4, 5], [.5, 1, 2.2, 5]), { 'line-opacity': .45 }), linha('borda', '#0b0e10', esp([2.6, 4.7, 7.6, 13], [2, 4, 7, 12], [1.4, 2.6, 5, 10])), linha('al', COR_CLASSE, esp(T1, T2, T3)),
      linha('sel-borda', '#fff', esp(T1, T2, T3, 3), {}, 'um-sel'), linha('sel', COR_CLASSE, esp(T1, T2, T3, .6), {}, 'um-sel'), linha('hov', '#f08a5d', esp(T1, T2, T3, 1.5), {}, 'um-hov'),
      { id: 'se', type: 'circle', source: 'se', minzoom: 7, paint: { 'circle-radius': 4, 'circle-color': '#fff', 'circle-stroke-color': '#0b0e10', 'circle-stroke-width': 2 } },
      { id: 'cid', type: 'symbol', source: 'cid', maxzoom: 9, layout: { 'icon-image': ['get', 't'], 'icon-padding': 4 } },
      { id: 'se-t', type: 'symbol', source: 'se', minzoom: 8, layout: { 'icon-image': ['get', 't'], 'icon-anchor': 'top', 'icon-offset': [0, 5] } }].forEach(l => mapa.addLayer(l));
    pronto = true; $('#aviso').hidden = true; pinta();
    balao = new maplibregl.Popup({ closeButton: false, closeOnClick: false, offset: 12 });
    const acha = pt => { const q = mapa.queryRenderedFeatures([[pt.x - 5, pt.y - 5], [pt.x + 5, pt.y + 5]], { layers: ['sel', 'al', 'fora'] }); return q.length ? q[0].id : null; };
    let h = null;
    mapa.on('mousemove', e => {
      const i = acha(e.point), x = i === null ? null : p.r.find(x => x.i === i);
      mapa.getCanvas().style.cursor = x ? 'pointer' : '';
      if (h !== i) { h = i; solta('um-hov', x ? i : null); }
      if (x) balao.setLngLat(e.lngLat).setHTML(`<b>${esc(x.al)}</b><br>${esc(als[i].se)}<br>${x.pos}º, ${int(x.nae)} NAE, ${pct(x.nae, p.T)}`).addTo(mapa); else balao.remove();
    });
    mapa.on('mouseout', () => { h = null; solta('um-hov', null); balao.remove(); });
    mapa.on('click', e => { const i = acha(e.point); escolhe(i !== null && p.r.some(x => x.i === i) ? i : null); });
  });
}

async function inicia(antes) {
  const pega = async n => { const r = await fetch(n); if (!r.ok) throw Error(n); return r.json(); };
  let ses, cont, feitos = 0; const nomes = ['alimentadores', 'nae', 'valores', 'geometria', 'contorno', 'subestacoes'];
  [als, linhas, valores, geo, cont, ses] = await Promise.all(nomes.map(n => pega(n + '.json').then(d => { $('#aviso').textContent = `Carregando o mapa… ${++feitos} de ${nomes.length}`; return d; })));
  for (const c in NOMES) F[c] = new Set(antes?.f?.[c] || []);
  if (antes) { est.vis = antes.vis || '80'; est.n = antes.n || 0; est.cor = antes.cor || 'classe'; est.base = antes.base || 'sat'; est.sel = antes.sel ?? null; est.busca = $('#busca').value = antes.busca || ''; }
  $('#filtros').innerHTML = Object.keys(NOMES).map(c => `<div class="f"><button id="f-${c}" aria-expanded="false"></button></div>`).join('') + '<div id="qt"><label for="faixa">Maiores NAE</label><input type="range" id="faixa" min="1" step="1" aria-label="Quantidade de alimentadores, do maior NAE para o menor"><input type="number" id="qtd" min="1" inputmode="numeric" aria-label="Quantidade de alimentadores"><span id="de"></span><b id="fpct"></b></div><button id="limpar">Limpar filtros</button>';
  for (const c in NOMES) $('#f-' + c).onclick = () => abrePop(c);
  $('#limpar').onclick = () => { for (const c in F) F[c].clear(); fechaPop(); tudo(); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.f')) fechaPop(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.pop')) fechaPop(); else escolhe(null); } });
  $('#seg').onclick = e => { const v = e.target.dataset.v; if (v) { est.vis = v; tudo(); $('#lista').scrollTop = 0; } };
  $('#cor').onclick = e => { if (e.target.dataset.c) { est.cor = e.target.dataset.c; pinta(); } };
  $('#base').onclick = e => { if (e.target.dataset.b) { est.base = e.target.dataset.b; pinta(); } };
  $('#faixa').oninput = e => quantos(e.target.value); $('#qtd').oninput = e => quantos(e.target.value); $('#qtd').onblur = faixa;
  $('#busca').oninput = e => { est.busca = e.target.value; lista(); };
  $('tbody').onclick = e => { const t = e.target.closest('tr'); if (t) { const i = +t.dataset.i; escolhe(i === est.sel ? null : i, true); } };
  $('#curva').onclick = e => { const x = p.r[Math.floor(e.offsetX / $('#curva').clientWidth * p.N)]; if (x) escolhe(x.i, true); };
  tudo(); const ro = new ResizeObserver(curva); ro.observe($('#curva'));
  await document.fonts?.load('600 16px "IBM Plex Sans"').catch(() => {});
  try { montaMapa(cont, ses); } catch (e) { console.error(e); $('#aviso').textContent = 'O mapa não abriu neste navegador. A lista ao lado funciona.'; }
}
const falhou = e => { console.error(e); $('#aviso').textContent = 'Os dados não carregaram. Atualize a página.'; };
const h = window.claude?.hot; h?.snapshot?.(guarda);
if (h?.ready) h.ready(d => inicia(d?.f ? d : null).catch(falhou)); else inicia(h?.data?.f ? h.data : null).catch(falhou);
}
