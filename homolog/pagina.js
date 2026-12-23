{
const V = document.currentScript.src.split('?')[1] || '';
const $ = s => document.querySelector(s), esc = t => String(t).replace(/[&<>"']/g, c => `&#${c.charCodeAt(0)};`), limpo = t => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
const [N0, N1, N2, N4] = [0, 1, 2, 4].map(d => new Intl.NumberFormat('pt-BR', { minimumFractionDigits: d, maximumFractionDigits: d }).format);
const pct = (a, b) => N2(b ? 100 * a / b : 0) + '%', dec = n => n && n < .1 ? N4(n) : N2(n);
const NOMES = { regional: 'Regional', polo: 'Polo', classe: 'Classe', pic: 'PIC', causa: 'Causa', subcausa: 'Subcausa', recorte: 'Recorte', expurgo: 'Expurgo' };
const CLASSE = { T1: '#3b82f6', T2: '#22c55e', T3: '#facc15' }, CIRC = { P: '#b794ff', I: '#2dd4ee', C: '#ff7a90', X: '#94a3b8' }, COR = { a: '#f08a5d', b: '#facc15', c: '#c3ccd2', z: '#8b959c' };
const CIDADES = [['Palmas', -48.33, -10.18], ['Araguaína', -48.21, -7.19], ['Gurupi', -49.07, -11.73], ['Porto Nacional', -48.41, -10.70], ['Paraíso', -48.88, -10.17], ['Guaraí', -48.51, -8.83], ['Dianópolis', -46.82, -11.62], ['Augustinópolis', -47.89, -5.47]];
const M = 84, ANOS = M / 12;      // meses de jan/2020 a dez/2026
let picSalvo = true; try { picSalvo = localStorage.getItem('pareto-nae-pic') !== '0'; } catch (e) {}      // PIC é opcional: quem desmarca não vê mais, neste navegador
const est = { pic: picSalvo, vis: '80', n: 10, cor: 'classe', base: 'sat', tela: 'mapa', sel: null, busca: '', de: M - 12, ate: M - 1, prev: false, vis2: '80', mais: [150, 150] }, F = {};
let als, base, valores, geo, tracos, caixas, trechos, mapa, pronto = false, quadro = 0, refaz = false, area = '', pendente = null;
let cub, anual;       // dos filtros: NAE por alimentador e mês, e por alimentador e ano
let p, T, porAl;      // do período: o Pareto, os totais e cada alimentador
let q, L;             // da lista: quantos alimentadores e as somas deles
const maior = (x, cs) => Object.keys(cs).reduce((a, b) => x[b] > x[a] ? b : a);      // T1, T2 ou T3, ou o círculo do PIC, com mais NAE no alimentador
const grupo = x => !x.nae ? 'z' : x.em20 ? 'a' : x.em80 ? 'b' : 'c', naLista = () => new Set(p.r.slice(0, q).map(x => x.i));

// Tudo na tela sai daqui. Mudou filtro: filtra(). Mudou o período: recorta(). Mudou visualização, quantidade, seleção ou tela: mostra().
function filtra() {
  cub = cubo(base, als, valores, F, est.prev);
  anual = als.map((_, i) => Array.from({ length: ANOS }, (_, a) => { let t = 0; for (let m = i * M + a * 12, fim = m + 12; m < fim; m++) t += cub.T1[m] + cub.T2[m] + cub.T3[m]; return t; }));
  recorta();
  const a = [...F.regional, ...F.polo].join(); if (a !== area) { area = a; enquadra(a ? p.r.map(x => x.i) : als.map((_, i) => i)); }      // regional ou polo: o mapa vai até lá
}
function recorta() {
  est.mais = [150, 150];      // "Ver mais" do 2º Pareto volta ao começo quando a lista muda
  p = pareto(als, valores, F, cub, est.de, est.ate); T = soma(p.r); porAl = new Map(p.r.map(x => [x.i, x]));
  if (!porAl.has(est.sel)) est.sel = null;
  mostra();
}
function mostra() { soltaTrecho(); q = quantos(p, est.vis, est.n); L = soma(p.r.slice(0, q)); numeros(); faixa(); lista(); curva(); detalhe(); tempo(); if (est.tela === 'grafico') calor(); if (est.tela === 'segundo') segundo(); pinta(); filtros(); }
const logo = periodo => { refaz ||= !!periodo; quadro ||= requestAnimationFrame(() => { const r = refaz; quadro = 0; refaz = false; r ? recorta() : mostra(); }); };

function numeros() {
  const c = (nome, v, sub, cor) => `<div${cor ? ` class="k"` : ''}><span${cor ? ` style="color:${cor}"` : ''}>${nome}</span><b>${v}</b><small>${sub}</small></div>`, visaoPic = est.cor === 'pic';
  const k = visaoPic ? Object.keys(PIC).filter(k => k !== 'X' || T.X) : Object.keys(CLASSE), semDec = est.ate < valores.semDec; $('#cards').className = 'k' + k.length;
  $('#cards').innerHTML = c('<i>Alimentadores</i><u>AL</u>', N0(q), `${pct(q, p.N)} de ${N0(p.N)}`) + c('NAE', N0(L.nae), `${pct(L.nae, T.nae)} de ${N0(T.nae)}`) +
    k.map(k => visaoPic ? c(k === 'X' ? '<i>Sem causa</i><u>?</u>' : `${k}<i>${PIC[k].slice(1)}</i>`, N0(L[k]), pct(L[k], L.nae) + ' do NAE', CIRC[k]) : c(k, N0(L[k]), `${pct(L[k], T[k])} de ${N0(T[k])}`, CLASSE[k])).join('') +
    [['DEC (h)', 'dec'], ['FEC', 'fec']].map(([n, k]) => semDec ? c(n, '–', 'só desde 2023') : c(n, dec(L[k]), `${est.de < valores.semDec ? 'desde 2023: ' : ''}${pct(L[k], T[k])} de ${dec(T[k])}`)).join('');
  const alvo = { 20: [p.k, pct(p.A, p.T) + ' do NAE'], 80: [p.b, N0(p.b) + ' AL'], todos: [p.N, N0(p.N) + ' AL'] };
  for (const b of $('#seg').children) { const [n, t] = alvo[b.value]; b.lastChild.textContent = t; b.setAttribute('aria-pressed', est.vis === b.value || est.vis === 'n' && q === n); }
}
function faixa() {
  const r = $('#faixa'), c = $('#qtd');
  r.disabled = c.disabled = !p.T; $('#xls').disabled = gerando || !p.T; r.max = c.max = Math.max(1, p.N); r.value = q; if (document.activeElement !== c || est.vis !== 'n') c.value = q;
  r.style.setProperty('--p', (p.N > 1 ? 100 * Math.max(0, q - 1) / (p.N - 1) : 100) + '%');
  $('#de').textContent = '/ ' + N0(p.N); $('#fpct').textContent = pct(L.nae, T.nae);
}
const barra = (x, cs) => `<div class="barra">${Object.keys(cs).map(c => x[c] ? `<i style="width:${(100 * x[c] / x.nae).toFixed(2)}%;background:${cs[c]}"></i>` : '').join('')}</div>`;
const noPeriodo = a => a >= (est.de / 12 | 0) && a <= (est.ate / 12 | 0);
const setAnos = i => { const m = Math.max(...anual[i]) || 1; return `<div class="sete">${anual[i].map((v, a) => `<i${noPeriodo(a) ? ' class="on"' : ''} style="height:${Math.round(100 * v / m)}%"></i>`).join('')}</div>`; };      // 2020 a 2026 do alimentador, na escala dele
function lista() {
  const b = limpo(est.busca.trim()), r = b ? p.r.filter(x => limpo(`${x.al} ${als[x.i].se} ${als[x.i].municipio}`).includes(b)) : p.r.slice(0, q);
  $('#lista tbody').innerHTML = r.map(x => `<tr data-i="${x.i}" class="${x.i === est.sel ? 'sel ' : ''}${x.pos > q ? 'fora' : ''}"><td style="color:${COR[grupo(x)]}">${x.pos}</td><td><button>${esc(x.al)}</button><small>${esc(als[x.i].se)}, ${esc(als[x.i].polo)}</small>${est.cor === 'pic' ? barra(x, CIRC) : ''}</td><td>${setAnos(x.i)}</td><td>${N0(x.nae)}</td><td>${pct(x.nae, p.T)}</td><td>${pct(x.ac, p.T)}</td></tr>`).join('') ||
    `<tr><td colspan="6" class="vazio">${b ? 'Nenhum alimentador encontrado.' : 'Nenhum NAE com esses filtros.'}</td></tr>`;
}
function curva() {
  const s = $('#curva'), w = s.clientWidth, h = s.clientHeight || 130, b = h - 24, t = Math.min(25, h * .2), n = p.N, m = p.r[0]?.nae || 1, X = j => j * w / n, Y = v => b - (b - t) * v;
  if (!n || !w) { s.innerHTML = ''; return; }
  const marca = (k, cor) => { const x = X(k), fim = x > w - 70; return `<line x1="${x}" x2="${x}" y1="${t - 4}" y2="${b}" stroke="${cor}" stroke-dasharray="3 3"/><text x="${fim ? x - 5 : x + 5}" y="${h - 6}" text-anchor="${fim ? 'end' : 'start'}">${k} AL</text>`; };
  const coluna = (j, de, ate, cor) => `<rect x="${X(j).toFixed(2)}" y="${Y(ate / m).toFixed(1)}" width="${Math.max(w / n - .2, .6).toFixed(2)}" height="${((ate - de) / m * (b - t)).toFixed(1)}" fill="${cor}" opacity="${j < q ? 1 : .3}"/>`;
  s.innerHTML = p.r.map((x, j) => { if (est.cor !== 'pic') return coluna(j, 0, x.nae, COR[grupo(x)]); let de = 0; return ['C', 'I', 'P', 'X'].map(k => x[k] ? coluna(j, de, de += x[k], CIRC[k]) : '').join(''); }).join('') +
    `<path fill="none" stroke="#eef1f2" stroke-width="2" d="M0 ${b}${p.r.map((x, j) => `L${X(j + 1).toFixed(1)} ${Y(p.T ? x.ac / p.T : 0).toFixed(1)}`).join('')}"/><text x="${w}" y="12" text-anchor="end">NAE acumulado</text>` +
    marca(p.k, COR.a) + (p.b && Math.abs(X(p.b) - X(p.k)) > 60 ? marca(p.b, COR.b) : '') + (q ? `<circle cx="${Math.min(w - 7, X(q)).toFixed(1)}" cy="${Y(p.T ? L.nae / p.T : 0).toFixed(1)}" r="5" fill="#fff" stroke="${COR.a}" stroke-width="3"/>` : '');
}
function detalhe() {
  const d = $('#det'), x = porAl.get(est.sel); d.hidden = !x; if (!x) return;
  const a = als[x.i], ca = {}, visaoPic = est.cor === 'pic', semDec = est.ate < valores.semDec;      // na visão PIC, subcausa com a cor do círculo
  cada(base, als, valores, F, est.de, est.ate, est.prev, k => { if (base.al[k] !== x.i) return; const c = visaoPic ? 'PICX'[base.pic[k]] + valores.subcausa[base.subcausa[k]] : valores.causa[base.causa[k]]; ca[c] = (ca[c] || 0) + base.nae[k]; });
  const partes = cs => barra(x, cs) + `<div class="cl">${Object.keys(cs).filter(c => c !== 'X' || x.X).map(c => `<span style="color:${cs[c]}">${c === 'X' ? '?' : c} <b>${N0(x[c])}</b></span>`).join('')}</div>`;
  d.innerHTML = `<button id="fecha" aria-label="Fechar">×</button><h2>${esc(x.al)}</h2><p>${esc(a.se)}, ${esc(a.municipio)}<br>Regional ${esc(a.regional)}, polo ${esc(a.polo)}</p>
   <dl><dt>Posição em ${nomePeriodo(valores, est.de, est.ate)}</dt><dd>${x.pos}º de ${p.N}</dd><dt>NAE</dt><dd>${N0(x.nae)}</dd><dt>% do NAE</dt><dd>${pct(x.nae, p.T)}</dd><dt>% acumulado</dt><dd>${pct(x.ac, p.T)}</dd><dt>DEC (h)</dt><dd>${semDec ? '–' : dec(x.dec)}</dd><dt>FEC</dt><dd>${semDec ? '–' : dec(x.fec)}</dd></dl>
   ${partes(CLASSE)}${est.pic ? partes(CIRC) : ''}
   ${x.nae ? `<h3>Maiores ${visaoPic ? 'subcausas' : 'causas'}</h3>` : ''}<div class="cau">${Object.entries(ca).sort((a, b) => b[1] - a[1]).slice(0, 5).map(([k, n]) => `<span>${visaoPic ? `<i style="background:${CIRC[k[0]]}"></i>${esc(k.slice(1))}` : esc(k)}</span><span class="n">${N0(n)}</span>`).join('')}</div>`;
}

// ---------------------------------------------------------------- linha do tempo: NAE por mês de quem está na lista (ou do alimentador escolhido), nas cores da visão
let ser, sobre = null, arrasta = null, tocando = 0;
const ano = a => valores.inicio + a, margemX = () => est.tela === 'grafico' ? 52 : 0, poeTexto = (s, t) => { const e = $(s); if (e.textContent !== t) e.textContent = t; };
function serie() {
  const cs = est.cor === 'pic' ? CIRC : est.cor === 'pareto' ? { a: COR.a, b: COR.b, c: COR.c } : CLASSE, k = Object.keys(cs), s = k.map(() => new Float64Array(M)), t = new Float64Array(M);
  for (const x of est.sel === null ? p.r.slice(0, q) : [porAl.get(est.sel)]) {
    const o = x.i * M, g = s['abc'.indexOf(grupo(x).replace('z', 'c'))];
    for (let m = 0; m < M; m++) if (est.cor === 'pareto') { const n = cub.T1[o + m] + cub.T2[o + m] + cub.T3[o + m]; g[m] += n; t[m] += n; } else k.forEach((c, j) => { const n = cub[c][o + m]; s[j][m] += n; t[m] += n; });
  }
  return { cs, k, s, t };
}
function tempo() {
  ser = serie(); const { cs, k, s, t } = ser, e = $('#meses'), w = e.clientWidth, h = e.clientHeight, grande = est.tela === 'grafico', x0 = margemX(), larg = (w - x0) / ANOS, topo = grande && larg > 60 ? 48 : 6, b = h - 19, passo = (w - x0) / M, X = m => x0 + m * passo, mx = Math.max(1, ...t), alt = v => (b - topo) * v / mx;
  poeTexto('#periodo', nomePeriodo(valores, est.de, est.ate)); textoTempo();
  for (const a of $('#anos').children) a.setAttribute('aria-pressed', a.value === 'tudo' ? est.de === 0 && est.ate === M - 1 : est.de === a.value * 12 && est.ate === est.de + 11);
  if (w < 40 || h < 30) return;
  let o = ''; const cheios = +valores.ate.slice(3, 5) - 1;      // meses completos do último ano
  if (grande) { const d = 10 ** Math.floor(Math.log10(mx)), u = mx / d > 5 ? 2 * d : mx / d > 2 ? d : d / 2; for (let v = 0; v <= mx; v += u) o += `<line x1="${x0}" x2="${w}" y1="${(b - alt(v)).toFixed(1)}" y2="${(b - alt(v)).toFixed(1)}" stroke="#ffffff1c"/><text x="${x0 - 8}" y="${(b - alt(v) + 4).toFixed(1)}" text-anchor="end">${N0(v)}</text>`; }
  o += `<rect x="${X(est.de).toFixed(1)}" y="0" width="${((est.ate - est.de + 1) * passo).toFixed(1)}" height="${b}" fill="#ffffff17"/>`;
  for (let m = 0; m < M; m++) { let y = b; const op = m >= est.de && m <= est.ate ? 1 : .38; k.forEach((c, j) => { const v = alt(s[j][m]); if (v) { y -= v; o += `<rect x="${(X(m) + passo * .08).toFixed(1)}" y="${y.toFixed(1)}" width="${(passo * .84).toFixed(1)}" height="${v.toFixed(1)}" fill="${cs[c]}" opacity="${op}"/>`; } }); }
  for (let a = 0; a < ANOS; a++) {
    const xc = X(a * 12 + 6), em = (d, n) => { let v = 0; for (let m = 0; m < n; m++) v += t[d * 12 + m]; return v; };
    o += `${a ? `<line x1="${X(a * 12).toFixed(1)}" x2="${X(a * 12).toFixed(1)}" y1="${topo - 4}" y2="${h}" stroke="#ffffff2e"/>` : ''}<text x="${xc.toFixed(1)}" y="${h - 5}" text-anchor="middle" class="${noPeriodo(a) ? 'on' : ''}">${ano(a)}</text>`;
    if (topo > 10) {
      const n = a === ANOS - 1 ? cheios : 12, antes = a ? em(a - 1, n) : 0; o += `<text x="${xc.toFixed(1)}" y="17" text-anchor="middle" class="tot">${N0(em(a, 12))}</text>`;
      if (antes) { const v = 100 * (em(a, n) / antes - 1); o += `<text x="${xc.toFixed(1)}" y="35" text-anchor="middle">${v < 0 ? '−' : '+'}${N2(Math.abs(v))}%${n < 12 && larg > 130 ? ` jan a ${MESES[n - 1]}` : ''}</text>`; }
    }
  }
  o += `<rect x="${X(est.de).toFixed(1)}" y="1" width="${((est.ate - est.de + 1) * passo).toFixed(1)}" height="${b - 1}" fill="none" stroke="${COR.a}" stroke-width="2" rx="3"/>` + [X(est.de), X(est.ate + 1)].map(x => `<rect x="${(x - 3).toFixed(1)}" y="${(b / 2 - 11).toFixed(1)}" width="6" height="22" rx="3" fill="${COR.a}"/>`).join('');
  e.innerHTML = o;
}
function textoTempo() {
  if (sobre === null || !ser) { const x = porAl.get(est.sel); poeTexto('#t-texto', x ? `${x.al}: ${N0(x.nae)} NAE, ${x.pos}º` : `${N0(q)} alimentadores, ${N0(L.nae)} NAE, ${pct(L.nae, T.nae)}`); return; }
  const n = { a: 'nos 20%', b: 'até 80%', c: 'demais', X: 'sem causa' }; poeTexto('#t-texto', `${MESES[sobre % 12]}/${ano(sobre / 12 | 0)}: ${N0(ser.t[sobre])} NAE (${ser.k.filter((_, j) => ser.s[j][sobre]).map(c => `${n[c] || PIC[c] || c} ${N0(ser.s[ser.k.indexOf(c)][sobre])}`).join(', ')})`);
}
const mesEm = e => { const r = $('#meses').getBoundingClientRect(), x0 = margemX(); return Math.max(0, Math.min(M - 1, Math.floor((e.clientX - r.left - x0) / (r.width - x0) * M))); };
function pega(e) {
  const r = $('#meses').getBoundingClientRect(), x0 = margemX(), X = m => x0 + m * (r.width - x0) / M, x = e.clientX - r.left, m = mesEm(e); para();
  arrasta = { m, de: est.de, ate: est.ate, mexeu: false, modo: Math.abs(x - X(est.de)) < 8 ? 'de' : Math.abs(x - X(est.ate + 1)) < 8 ? 'ate' : m >= est.de && m <= est.ate ? 'move' : 'novo' }; $('#meses').setPointerCapture(e.pointerId);
}
function puxa(e) {
  const m = mesEm(e), a = arrasta; if (!a) { sobre = m; textoTempo(); return; } if (m === a.m && !a.mexeu) return; a.mexeu = true; sobre = null;
  if (a.modo === 'de') est.de = Math.min(m, est.ate); else if (a.modo === 'ate') est.ate = Math.max(m, est.de); else if (a.modo === 'novo') { est.de = Math.min(m, a.m); est.ate = Math.max(m, a.m); }
  else { const d = Math.max(-a.de, Math.min(M - 1 - a.ate, m - a.m)); est.de = a.de + d; est.ate = a.ate + d; }
  logo(true);
}
function larga() {      // clique sem arrastar: escolhe o ano; de novo no mesmo ano, só o mês
  const a = arrasta; arrasta = null; if (!a || a.mexeu || a.modo === 'de' || a.modo === 'ate') return;
  const j = a.m - a.m % 12, so = est.de === j && est.ate === j + 11; est.de = so ? a.m : j; est.ate = so ? a.m : j + 11; recorta();
}
function para() { clearTimeout(tocando); tocando = 0; poeTexto('#toca', 'Tocar'); }
function passo() {      // período de anos cheios anda de ano em ano; qualquer outro, de mês em mês
  const n = est.ate - est.de + 1, d = est.de % 12 === 0 && n % 12 === 0 ? 12 : 1; if (est.ate + d >= M) return para();
  est.de += d; est.ate += d; recorta(); tocando = setTimeout(passo, d === 12 ? 1400 : 380);
}
function toca() {
  if (tocando) return para(); const n = est.ate - est.de + 1; if (n === M) { est.de = 0; est.ate = 11; } else if (est.ate === M - 1) { est.de = 0; est.ate = n - 1; }
  poeTexto('#toca', 'Parar'); recorta(); tocando = setTimeout(passo, 1200);
}
// visão Gráfico: cada alimentador da lista, ano a ano
function calor() {
  const r = p.r.slice(0, q), mx = Math.max(1, ...r.map(x => Math.max(...anual[x.i])));
  $('#calor').innerHTML = `<table><thead><tr><th>Nº</th><th>Alimentador</th>${anual[0].map((_, a) => `<th><button value="${a}" class="${noPeriodo(a) ? 'on' : ''}">${ano(a)}</button></th>`).join('')}</tr></thead><tbody>${r.map(x => `<tr data-i="${x.i}" class="${x.i === est.sel ? 'sel' : ''}"><td style="color:${COR[grupo(x)]}">${x.pos}</td><td><button>${esc(x.al)}</button></td>${anual[x.i].map(v => { const f = Math.sqrt(v / mx); return `<td style="background:rgba(240,138,93,${(v ? .06 + .84 * f : 0).toFixed(2)})${f > .62 ? ';color:#0b0e10' : ''}">${N0(v)}</td>`; }).join('')}</tr>`).join('')}</tbody></table>`;
}

// ---------------------------------------------------------------- segundo Pareto: os trechos dos alimentadores da lista, T1 e T2 juntos e T3 separado
let g2 = [], pedeTrechos;
const GRUPOS = [['T1 e T2', [1, 2]], ['T3', [3]]];
function calcula2(lista, o = { f: F, de: est.de, ate: est.ate, prev: est.prev }) { const s = naePorTrecho(base, als, valores, o.f, o.de, o.ate, o.prev, trechos, lista); return GRUPOS.map(([nome, c]) => ({ nome, ...paretoTrechos(s, als, trechos, lista, c) })); }
const carregaTrechos = () => pedeTrechos ||= fetch(`trechos.json?${V}`).then(r => r.ok ? r.json() : Promise.reject(Error('trechos'))).then(t => { trechos = t; }).catch(e => { pedeTrechos = null; throw e; });
function segundo() {
  const s = $('#segundo');
  if (!trechos) { s.innerHTML = '<p class="vazio">Carregando os trechos…</p>'; carregaTrechos().then(() => { if (est.tela === 'segundo') segundo(); }, () => { s.innerHTML = '<p class="vazio">Os trechos não carregaram. Atualize a página.</p>'; }); return; }
  const quem = est.sel === null ? p.r.slice(0, q) : [porAl.get(est.sel)], tot = soma(quem).nae; g2 = calcula2(quem.map(x => x.i));
  const n = (t, v, sub) => `<div><span>${t}</span><b>${v}</b><small>${sub}</small></div>`, quant = g => est.vis2 === '20' ? Math.min(g.k, g.r.length) : est.vis2 === '80' ? g.b : g.r.length;
  s.innerHTML = `<div id="s-topo"><b>Trechos de ${est.sel === null ? `${N0(q)} alimentadores` : esc(quem[0].al)}</b><div class="seg" id="seg2" role="group" aria-label="Visualização do segundo Pareto">${[['20', '20% dos trechos'], ['80', '80% do NAE'], ['todos', 'Todos']].map(([v, t]) => `<button value="${v}" aria-pressed="${est.vis2 === v}">${t}</button>`).join('')}</div></div>` + g2.map((g, j) => {
    const m = quant(g), ver = Math.min(m, est.mais[j]);
    return `<article><h2>${g.nome}</h2><div class="n2">${n('Trechos', N0(g.N), `${N0(g.r.length)} com NAE`)}${n('NAE', N0(g.T), `${pct(g.T, tot)} da lista`)}${n('20% dos trechos', pct(g.A, g.T), `do NAE, em ${N0(g.k)}`)}${n('80% do NAE', N0(g.b), `trechos, ${pct(g.b, g.N)}`)}</div><svg class="c2" data-g="${j}"></svg>
     <div class="t2"><table><thead><tr><th>Nº</th><th>Trecho</th><th>km</th><th>NAE</th><th>%</th><th>% acum.</th></tr></thead><tbody>${g.r.slice(0, ver).map(x => `<tr data-i="${x.i}" data-t="${x.t}"><td style="color:${x.em20 ? COR.a : x.em80 ? COR.b : COR.c}">${N0(x.pos)}</td><td><button><i style="background:${CLASSE['T' + x.classe]}"></i>${esc(x.nome)}</button><small>${esc(x.al)}, ${esc(als[x.i].polo)}</small></td><td>${N1(x.metros / 1000)}</td><td>${N0(x.nae)}</td><td>${pct(x.nae, g.T)}</td><td>${pct(x.ac, g.T)}</td></tr>`).join('') || '<tr><td colspan="6" class="vazio">Nenhum NAE com esses filtros.</td></tr>'}${m > ver ? `<tr><td colspan="6"><button class="mais" value="${j}">Ver mais (${N0(m - ver)})</button></td></tr>` : ''}</tbody></table></div>${g.sem ? `<p>${N0(g.sem)} NAE sem trecho identificado</p>` : ''}</article>`;
  }).join('');
  s.querySelectorAll('.c2').forEach(e => curva2(e, g2[e.dataset.g], quant(g2[e.dataset.g])));
}
function curva2(s, g, m) {      // milhares de trechos: uma coluna por ponto de tela
  const w = s.clientWidth, h = s.clientHeight, b = h - 20, t = 20; if (!g.N || !g.T || w < 40) { s.innerHTML = ''; return; }
  const mx = g.r[0].nae, j = x => Math.min(g.N - 1, Math.floor(x / w * g.N)), X = k => k / g.N * w; let o = '', d = `M0 ${b}`;
  for (let x = 0; x < w; x++) { const r = g.r[j(x)]; if (r) o += `<rect x="${x}" y="${(b - (b - t) * r.nae / mx).toFixed(1)}" width="1.05" height="${((b - t) * r.nae / mx).toFixed(1)}" fill="${r.em20 ? COR.a : r.em80 ? COR.b : COR.c}" opacity="${r.pos <= m ? 1 : .3}"/>`; d += `L${x + 1} ${(b - (b - t) * (r ? r.ac / g.T : 1)).toFixed(1)}`; }
  const marca = (k, cor) => { const x = X(k), fim = x > w - 110; return `<line x1="${x}" x2="${x}" y1="${t - 4}" y2="${b}" stroke="${cor}" stroke-dasharray="3 3"/><text x="${fim ? x - 5 : x + 5}" y="${h - 5}" text-anchor="${fim ? 'end' : 'start'}">${N0(k)} trechos</text>`; };
  s.innerHTML = o + `<path fill="none" stroke="#eef1f2" stroke-width="2" d="${d}"/>` + marca(g.b, COR.b) + (Math.abs(X(g.k) - X(g.b)) > 110 ? marca(g.k, COR.a) : '');
}

// ---------------------------------------------------------------- Excel da seleção
let modelo, gerando = false; const ROTULO = '<span>Baixar </span>Excel';
const traz = src => new Promise((ok, erro) => { const s = document.createElement('script'); s.src = src; s.onload = ok; s.onerror = () => erro(Error(src)); document.head.append(s); });
async function excel() {
  if (gerando || !p.T) return; gerando = true;
  const b = $('#xls'), s = { p, q, L, T, de: est.de, ate: est.ate, prev: est.prev, f: Object.fromEntries(Object.entries(F).map(([k, v]) => [k, new Set(v)])) }; let fim = ROTULO;      // a seleção do clique, mesmo que a tela mude durante a espera
  b.disabled = true; b.textContent = 'Gerando…';
  try {
    if (!modelo) [modelo] = await Promise.all([fetch(`modelo_excel.json?${V}`).then(r => r.ok ? r.json() : Promise.reject(Error('modelo'))), traz('https://unpkg.com/fflate@0.8.2/umd/index.js'), carregaTrechos()]);
    else await carregaTrechos();
    await new Promise(r => setTimeout(r, 30)); const per = nomePeriodo(valores, s.de, s.ate);
    const f = Object.keys(NOMES).filter(c => s.f[c].size).map(c => [NOMES[c], [...s.f[c]].join(', ')]), semNae = s.q - s.p.r.slice(0, s.q).filter(x => x.nae).length, hoje = new Date().toLocaleDateString('pt-BR').replaceAll('/', '-');
    const selecao = `${N0(s.q)} de ${N0(s.p.N)} alimentadores, do maior NAE para o menor${semNae ? ` (${semNae} sem NAE)` : ''}: ${N0(s.L.nae)} de ${N0(s.T.nae)} NAE, ${pct(s.L.nae, s.T.nae)}. Período: ${per}${s.prev ? ', com as substituições preventivas de conexão' : ''}.${s.de < valores.semDec ? ' DEC e FEC só existem a partir de 2023.' : ''}`;
    const partes = montaExcel(modelo, { als, base, valores, f: s.f, de: s.de, ate: s.ate, prev: s.prev, p: s.p, q: s.q, g2: calcula2(s.p.r.slice(0, s.q).map(x => x.i), s), selecao, filtros: f.length ? 'Filtros: ' + f.map(([c, v]) => `${c}: ${v}`).join('; ') : 'Sem filtros' });
    const zip = fflate.zipSync(Object.fromEntries(Object.entries(partes).map(([k, t]) => [k, fflate.strToU8(t)])), { level: 6 }), curto = f.map(x => x[1]).join(', ');
    const a = document.createElement('a'); a.href = URL.createObjectURL(new Blob([zip], { type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet' }));
    a.download = `Pareto NAE - ${per.replace(/[\\/:*?"<>|]/g, '-')} - ${curto ? (curto.length > 50 ? 'filtrado' : curto.replace(/[\\/:*?"<>|]/g, '-')) + ' - ' : ''}${s.q} maiores - ${hoje}.xlsx`; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
  } catch (e) { console.error(e); fim = 'Não gerou. Tentar de novo'; }
  gerando = false; b.innerHTML = fim; b.disabled = !p.T;
}

// ---------------------------------------------------------------- filtros
function filtros() {
  for (const c in NOMES) { const b = $('#f-' + c), s = [...F[c]]; b.textContent = NOMES[c] + (s.length ? ': ' + (s.length > 1 ? s.length + ' marcados' : s[0]) : ''); b.className = s.length ? 'on' : ''; }
  $('#limpar').disabled = !Object.values(F).some(s => s.size);
  const d = $('.pop'); if (!d) return;
  const n = contagem(base, als, valores, F, est.de, est.ate, est.prev, d.dataset.c, naLista());
  for (const l of d.querySelectorAll('label')) { const v = n.get(l.firstChild.value) || [0, 0]; l.children[2].textContent = N0(v[0]); l.children[3].textContent = N0(v[1]); }
}
function fechaPop() { const d = $('.pop'); if (d) { d.parentNode.firstChild.setAttribute('aria-expanded', 'false'); d.remove(); } }
function abrePop(c) {
  const b = $('#f-' + c), aberto = b.nextSibling; fechaPop(); if (aberto) return;
  const o = [...contagem(base, als, valores, F, est.de, est.ate, est.prev, c, naLista())].sort(c === 'pic' ? (a, b) => valores.pic.indexOf(a[0]) - valores.pic.indexOf(b[0]) : c.endsWith('causa') ? (a, b) => b[1][1] - a[1][1] || (a[0] < b[0] ? -1 : 1) : (a, b) => a[0].localeCompare(b[0], 'pt'));
  const d = document.createElement('div'); d.className = 'pop'; d.dataset.c = c;
  d.innerHTML = (o.length > 10 ? `<input type="search" id="q-${c}" placeholder="Buscar" aria-label="Buscar ${NOMES[c]}">` : '') + '<div class="cab"><span>NAE</span><span>Na lista</span><span>Total</span></div><div class="ops">' +
    o.map(([v, n]) => `<label><input type="checkbox" value="${esc(v)}" ${F[c].has(v) ? 'checked' : ''}><span>${esc(v)}</span><span>${N0(n[0])}</span><span>${N0(n[1])}</span></label>`).join('') + '</div>';
  d.oninput = e => {
    if (e.target.type === 'search') { const t = limpo(e.target.value); d.querySelectorAll('label').forEach(l => l.hidden = !limpo(l.children[1].textContent).includes(t)); return; }
    F[c][e.target.checked ? 'add' : 'delete'](e.target.value); filtra(); $('aside').scrollTop = 0;
  };
  b.after(d); b.setAttribute('aria-expanded', 'true');
  const sobra = d.getBoundingClientRect().right - document.documentElement.clientWidth + 16; if (sobra > 0) d.style.left = -sobra + 'px';
}

// ---------------------------------------------------------------- mapa
const trecho = ([i, c, l], id) => ({ type: 'Feature', id, properties: { i, c }, geometry: { type: 'MultiLineString', coordinates: l } });
const solta = (fonte, i) => { if (solta[fonte] !== i) { solta[fonte] = i; mapa.getSource(fonte).setData({ type: 'FeatureCollection', features: i === null ? [] : geo.filter(g => g[0] === i).map(trecho) }); } };
const aceso = [], bolas = [], CORCLASSE = ['match', ['get', 'c'], 'T1', CLASSE.T1, 'T2', CLASSE.T2, CLASSE.T3];
function pinta() {
  for (const k of ['cor', 'base', 'tela']) for (const b of $('#' + k).children) b.setAttribute('aria-pressed', b.value === est[k]);
  const g = { a: 0, b: 0, c: 0, z: 0, P: 0, I: 0, C: 0, X: 0 }; for (const x of p.r.slice(0, q)) { g[grupo(x)]++; if (x.nae) g[maior(x, CIRC)]++; }
  $('#leg').innerHTML = (est.cor === 'classe' ? Object.entries(CLASSE).map(([c, k]) => [k, c]) : est.cor === 'pic' ? Object.entries(PIC).filter(([c]) => T[c]).map(([c, t]) => [CIRC[c], t, g[c] || '']) : [[COR.a, 'Nos 20%', g.a], [COR.b, 'Até 80%', g.b], [COR.c, 'Demais', g.c]]).concat([[COR.z, 'Sem NAE', g.z], [COR.z, 'Fora da lista', als.length - q]])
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
// margem do zoom: nunca maior que uma parte do mapa, senão o zoom não tem para onde ir em janela baixa
const folga = (l, r, t, b) => { const m = $('#mapa'), w = m.clientWidth, h = m.clientHeight, f = (x, k) => Math.round(Math.max(0, Math.min(x, k))); return innerWidth > 820 ? { left: f(l, w * .4), right: f(r, w * .1), top: f(t, h * .15), bottom: f(b, h * .2) } : f(30, Math.min(w, h) * .1); };
const margem = () => folga(est.sel === null ? 24 : 350, 40, 24, 70);
function enquadra(ids) {
  if (!pronto || !ids.length) return; if (est.tela !== 'mapa') { pendente = ids; return; } pendente = null;
  const b = ids.map(i => caixas[i]);
  mapa.fitBounds([[Math.min(...b.map(b => b[0])), Math.min(...b.map(b => b[1]))], [Math.max(...b.map(b => b[2])), Math.max(...b.map(b => b[3]))]],
    { padding: margem(), maxZoom: 13, duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 800 });
}
function escolhe(i, voa) {
  soltaTrecho(); est.sel = i; est.mais = [150, 150]; mostra(); if (i === null) return;
  const largo = innerWidth > 820;
  if (voa) enquadra([i]);
  if (voa && !largo) $('main').scrollIntoView();
  if (!voa && largo) $('#lista tr.sel')?.scrollIntoView({ block: 'center' });
}
function trocaTela(t) {
  est.tela = t; $('main').className = t; if (t === 'mapa' && pronto) mapa.resize();
  mostra(); if (t === 'mapa' && pendente) enquadra(pendente);
}
// trecho do segundo Pareto: acende no mapa, com a ficha dele
const tracado = {}; let ficha = null;
function soltaTrecho() { if (!ficha) return; const f = ficha; ficha = null; f.remove(); mapa.getSource('um-tre').setData({ type: 'FeatureCollection', features: [] }); }
async function vaiTrecho(i, t) {
  const j = g2.findIndex(g => g.r.some(x => x.i === i && x.t === t)), g = g2[j], x = g.r.find(x => x.i === i && x.t === t), al = als[i].al;
  soltaTrecho(); est.sel = i; pendente = null; trocaTela('mapa'); if (!pronto) return;
  const l = (await (tracado[al] ||= fetch(`tracado/${al}.json?${V}`).then(r => r.json())))[t], c = l.flat(); if (est.sel !== i || est.tela !== 'mapa') return;
  mapa.getSource('um-tre').setData({ type: 'FeatureCollection', features: [{ type: 'Feature', properties: { c: 'T' + x.classe }, geometry: { type: 'MultiLineString', coordinates: l } }] });
  const xs = c.map(c => c[0]), ys = c.map(c => c[1]); mapa.fitBounds([[Math.min(...xs), Math.min(...ys)], [Math.max(...xs), Math.max(...ys)]], { padding: folga(370, 60, 90, 80), maxZoom: 15, duration: matchMedia('(prefers-reduced-motion:reduce)').matches ? 0 : 900 });
  ficha = new maplibregl.Popup({ closeOnClick: false, offset: 12, maxWidth: '300px' }).setLngLat(c[0]).setHTML(`<b>Trecho ${esc(x.nome)}</b> de ${esc(al)}<br>${N0(x.nae)} NAE em ${N1(x.metros / 1000)} km<br>${N0(x.pos)}º de ${N0(g.N)} trechos ${g.nome}, ${pct(x.nae, g.T)}`).addTo(mapa); ficha.on('close', soltaTrecho);
  if (innerWidth <= 820) $('main').scrollIntoView();
}
function telaCheia(sim) { document.body.classList.toggle('cheia', sim); poeTexto('#cheia', sim ? 'Sair da tela cheia' : 'Tela cheia'); if (pronto && est.tela === 'mapa') mapa.resize(); mostra(); }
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
    fonte('al', geo.map(trecho), { maxzoom: 12 }); fonte('um-sel', []); fonte('um-hov', []); fonte('um-tre', []);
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
      linha('sel-borda', '#fff', esp(T1, T2, T3, 3), {}, 'um-sel'), linha('sel', CORCLASSE, esp(T1, T2, T3, .6), {}, 'um-sel'), linha('hov', COR.a, esp(T1, T2, T3, 1.5), {}, 'um-hov'), linha('tre-borda', '#0b0e10', esp(T1, T2, T3, 7), {}, 'um-tre'), linha('tre', COR.a, esp(T1, T2, T3, 3.5), {}, 'um-tre'),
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
  const nomes = ['alimentadores', 'valores', 'geometria', 'contorno', 'subestacoes', 'pic']; let feitos = 0, contorno, ses, pic;
  const passou = d => { $('#aviso').textContent = `Carregando o mapa… ${++feitos} de ${nomes.length + 1}`; return d; }, abre = async n => { const r = await fetch(`${n}?${V}`); if (!r.ok) throw Error(n); return r; }; let buf;
  [buf, als, valores, geo, contorno, ses, pic] = await Promise.all([abre('nae.bin.gz').then(r => r.arrayBuffer()).then(b => { const u = new Uint8Array(b, 0, 2); return u[0] === 0x1f && u[1] === 0x8b ? new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream('gzip'))).arrayBuffer() : b; }).then(passou), ...nomes.map(n => abre(n + '.json').then(r => r.json()).then(passou))]);
  base = leBase(buf, valores, pic);
  tracos = als.map(() => []); caixas = als.map(() => [180, 90, -180, -90, 0, 0, 0]);      // caixa e centro de cada alimentador
  for (const [i, c, l] of geo) { tracos[i].push(c); const b = caixas[i]; for (const q of l) for (const [x, y] of q) { b[0] = Math.min(b[0], x); b[1] = Math.min(b[1], y); b[2] = Math.max(b[2], x); b[3] = Math.max(b[3], y); b[4] += x; b[5] += y; b[6]++; } }
  for (const b of caixas) { b[4] /= b[6]; b[5] /= b[6]; }
  for (const c in NOMES) F[c] = new Set();
  $('#filtros').innerHTML = Object.keys(NOMES).map(c => `<div class="f"><button id="f-${c}" aria-expanded="false"></button></div>`).join('') + '<button id="limpar">Limpar filtros</button>';
  for (const c in NOMES) $('#f-' + c).onclick = () => abrePop(c);
  $('#limpar').onclick = () => { for (const c in F) F[c].clear(); fechaPop(); filtra(); };
  document.addEventListener('pointerdown', e => { if (!e.target.closest('.f')) fechaPop(); });
  document.addEventListener('keydown', e => { if (e.key === 'Escape') { if ($('.pop')) fechaPop(); else if (est.sel !== null) escolhe(null); } });
  $('#seg').onclick = e => { const b = e.target.closest('button'); if (b) { est.vis = b.value; mostra(); $('aside').scrollTop = 0; } };
  for (const k of ['cor', 'base']) $('#' + k).onclick = e => { const b = e.target.closest('button'); if (b) { est[k] = b.value; mostra(); if (k === 'cor' && innerWidth > 820) $('#lista tr.sel')?.scrollIntoView({ block: 'center' }); } };
  $('#faixa').oninput = $('#qtd').oninput = e => { const n = Math.round(+e.target.value); if (n >= 1) { est.vis = 'n'; est.n = n; logo(); } };
  $('#tela').onclick = e => { const b = e.target.closest('button'); if (b) trocaTela(b.value); };
  $('#cheia').onclick = () => { const d = document; if (d.fullscreenElement) d.exitFullscreen(); else if (d.documentElement.requestFullscreen) d.documentElement.requestFullscreen().catch(() => telaCheia(true)); else telaCheia(!d.body.classList.contains('cheia')); };
  document.addEventListener('fullscreenchange', () => telaCheia(!!document.fullscreenElement));
  $('#anos').innerHTML = Array.from({ length: ANOS }, (_, a) => `<button value="${a}">${ano(a)}</button>`).join('') + '<button value="tudo">Tudo</button>';
  const poeAno = v => { para(); est.de = v === 'tudo' ? 0 : v * 12; est.ate = v === 'tudo' ? M - 1 : est.de + 11; recorta(); };
  $('#anos').onclick = e => { const b = e.target.closest('button'); if (b) poeAno(b.value); };
  const poePic = sim => { est.pic = sim; document.body.classList.toggle('sem-pic', !sim); $('#mostraPic').checked = sim; try { localStorage.setItem('pareto-nae-pic', sim ? '1' : '0'); } catch (e) {} if (!sim && est.cor === 'pic') est.cor = 'classe'; if (!sim && $('.pop')?.dataset.c === 'pic') fechaPop(); if (!sim && F.pic.size) { F.pic.clear(); filtra(); } else mostra(); };
  $('#mostraPic').onchange = e => poePic(e.target.checked); document.body.classList.toggle('sem-pic', !est.pic); $('#mostraPic').checked = est.pic;
  $('#toca').onclick = toca; $('#prev').onchange = e => { est.prev = e.target.checked; filtra(); };
  const t = $('#meses'); t.onpointerdown = pega; t.onpointermove = puxa; t.onpointerup = larga; t.onpointercancel = () => { arrasta = null; }; t.onpointerleave = () => { if (!arrasta) { sobre = null; textoTempo(); } };
  t.onkeydown = e => {      // setas andam um mês; com Shift, mudam só o fim do período; Home e End vão ao começo e ao fim
    const d = { ArrowLeft: -1, ArrowRight: 1, Home: -M, End: M }[e.key]; if (d === undefined) return; e.preventDefault(); para();
    if (e.shiftKey) est.ate = Math.max(est.de, Math.min(M - 1, est.ate + d)); else { const n = Math.max(-est.de, Math.min(M - 1 - est.ate, d)); est.de += n; est.ate += n; }
    logo(true);
  };
  $('#calor').onclick = e => { const b = e.target.closest('th button'), i = e.target.closest('tr')?.dataset.i; if (b) poeAno(b.value); else if (i) escolhe(+i === est.sel ? null : +i, true); };
  $('#segundo').onclick = e => { const b = e.target.closest('#seg2 button'), m = e.target.closest('.mais'), r = e.target.closest('tr[data-t]'); if (b) { est.vis2 = b.value; segundo(); } else if (m) { est.mais[m.value] += 300; const y = m.closest('.t2').scrollTop, j = +m.value; segundo(); document.querySelectorAll('.t2')[j].scrollTop = y; } else if (r) vaiTrecho(+r.dataset.i, +r.dataset.t); };
  $('#qtd').onblur = faixa; $('#xls').onclick = excel;
  $('#busca').oninput = e => { est.busca = e.target.value; lista(); };
  $('#lista tbody').onclick = e => { const i = e.target.closest('tr')?.dataset.i; if (i) escolhe(+i === est.sel ? null : +i, true); };
  $('#det').onclick = e => { if (e.target.id === 'fecha') escolhe(null); };
  $('#curva').onclick = e => { const x = p.r[Math.floor(e.offsetX / $('#curva').clientWidth * p.N)]; if (x) escolhe(x.i, true); };
  filtra(); const ro = new ResizeObserver(() => { curva(); tempo(); if (est.tela === 'segundo') segundo(); }); ro.observe($('#curva')); ro.observe($('#tempo'));
  await document.fonts?.load('600 16px "IBM Plex Sans"').catch(() => {});
  try { montaMapa(contorno, ses); } catch (e) { console.error(e); $('#aviso').textContent = 'O mapa não abriu neste navegador. A lista ao lado funciona.'; }
}
if (location.pathname.includes('/homolog/')) { document.title = '[HOMOLOG] ' + document.title; $('h1').insertAdjacentHTML('beforeend', ' <em>homologação</em>'); }
inicia().catch(e => { console.error(e); $('#aviso').textContent = 'Os dados não carregaram. Atualize a página.'; });
}
