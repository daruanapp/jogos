// Peças das ilustrações: tudo é desenhado em um quadro de 120 por 90. O miolo de 90 por 90 é o que aparece na miniatura.
export const K = {
  L: '#23489E', L2: '#16306F', L3: '#6F8CCB', A: '#EAD9B8', D: '#DCC596', D2: '#B98F55', D3: '#8A6235', C: '#FFFBF0', T: '#1D2C55', V: '#B5512F', V2: '#8A3820',
  O: '#6E7B3D', O2: '#4C5829', G: '#E0A63A', G2: '#B57A1E', W: '#7A2638', W2: '#571827', P: '#9A6238', P2: '#B98055', P3: '#74452A', N: '#111B3A', B: '#4A3326', B2: '#2E1F18', K: '#C9C2B4', R: '#8E8A85', M: '#5F8F8A', F: '#F2C48D',
};
const { L, L2, L3, A, D, D2, D3, C, T, V, V2, O, O2, G, G2, W, P, N, B, B2, R } = K;
export const f = (n) => Math.round(n * 100) / 100;
export const em = (x, y, e, s, g = 0, vira = false) => `<g transform="translate(${f(x)} ${f(y)})${g ? ` rotate(${g})` : ''} scale(${vira ? -e : e} ${e})">${s}</g>`;
export const p = (d, c, mais = '') => `<path d="${d}" fill="${c}" ${mais}/>`;
export const li = (d, c, w = 2, mais = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round" ${mais}/>`;
export const r = (x, y, w, h, c, rx = 0, mais = '') => `<rect x="${f(x)}" y="${f(y)}" width="${f(w)}" height="${f(h)}" fill="${c}"${rx ? ` rx="${rx}"` : ''} ${mais}/>`;
export const c = (x, y, rr, cor, mais = '') => `<circle cx="${f(x)}" cy="${f(y)}" r="${f(rr)}" fill="${cor}" ${mais}/>`;
export const el = (x, y, rx, ry, cor, mais = '') => `<ellipse cx="${f(x)}" cy="${f(y)}" rx="${f(rx)}" ry="${f(ry)}" fill="${cor}" ${mais}/>`;

// ---------- fundos ----------
export const ceu = (cor) => r(0, 0, 120, 90, cor);
export const chao = (y, cor) => r(0, y, 120, 90 - y, cor);
export const colinas = (y, cor, h = 10) => p(`M0 ${y}C16 ${y - h} 34 ${y - h} 52 ${y - h * .2}S92 ${y - h * 1.1} 120 ${y - h * .5}V90H0Z`, cor);
export const morro = (x, y, w, h, cor) => p(`M${x - w / 2} ${y}C${x - w * .25} ${y} ${x - w * .2} ${y - h} ${x} ${y - h}S${x + w * .25} ${y} ${x + w / 2} ${y}Z`, cor);
export const monte = (x, y, w, h, cor, som = '#0003') => p(`M${x - w / 2} ${y}L${x - w * .16} ${y - h * .62}L${x - w * .08} ${y - h * .6}L${x} ${y - h}L${x + w * .12} ${y - h * .66}L${x + w * .2} ${y - h * .6}L${x + w / 2} ${y}Z`, cor) + p(`M${x} ${y - h}L${x + w * .12} ${y - h * .66}L${x + w * .2} ${y - h * .6}L${x + w / 2} ${y}H${x + w * .06}L${x - w * .03} ${y - h * .5}Z`, som);
export const sol = (x, y, rr, cor = C, raios = 0) => c(x, y, rr, cor) + (raios ? li(Array.from({ length: raios }, (_, i) => { const a = (i * 2 * Math.PI) / raios; return `M${f(x + (rr + 3) * Math.cos(a))} ${f(y + (rr + 3) * Math.sin(a))}L${f(x + (rr + 7) * Math.cos(a))} ${f(y + (rr + 7) * Math.sin(a))}`; }).join(''), cor, 2) : '');
export const lua = (x, y, rr, cor = C) => p(`M${x} ${y - rr}A${rr} ${rr} 0 1 0 ${x + rr} ${y}A${rr * .8} ${rr * .8} 0 0 1 ${x} ${y - rr}Z`, cor);
export const estrelas = (n = 14, s = 7, cor = C, ymax = 45) => Array.from({ length: n }, (_, i) => c(((i * .7548777 + s * .137) % 1) * 118 + 1, ((i * .5698403 + s * .291) % 1) * ymax + 2, i % 4 ? .7 : 1.1, cor)).join('');
export const estrela = (x, y, e, cor = C) => em(x, y, e, p('M0-10L2-2L10 0L2 2L0 10L-2 2L-10 0L-2-2Z', cor));
export const luz = (x, y, cor = C, op = .35, larg = 26, h = 95) => p(`M${x - 3} ${y}L${x - larg} ${y + h}H${x + larg}L${x + 3} ${y}Z`, cor, `opacity="${op}"`);
/** Raios de luz que saem de um ponto. */
export const brilho = (x, y, rr, cor = C, op = .5, n = 12) => p(Array.from({ length: n }, (_, i) => { const a = (i * 2 * Math.PI) / n, b = a + Math.PI / n; return `M${x} ${y}L${f(x + rr * Math.cos(a))} ${f(y + rr * Math.sin(a))}L${f(x + rr * Math.cos(b))} ${f(y + rr * Math.sin(b))}Z`; }).join(''), cor, `opacity="${op}"`);
export const nuvem = (x, y, e, cor = C, op = 1) => em(x, y, e, p('M-20 6A7 7 0 0 1-15-6A10 10 0 0 1 3-9A8 8 0 0 1 16-4A6 6 0 0 1 18 6Z', cor, `opacity="${op}"`));
/** Nuvem redonda por todos os lados, com o centro em (x, y). */
export const fofa = (x, y, w, h, cor = C) => [[0, 0, .3, .5], [-.27, .1, .22, .36], [.27, .08, .23, .38], [-.12, -.2, .2, .32], [.14, -.18, .19, .3], [0, .25, .25, .28], [-.4, .15, .1, .2], [.41, .14, .09, .18]].map(([a, b, rx, ry]) => el(x + a * w, y + b * h, rx * w, ry * h, cor)).join('');
/** Nuvens carregadas no alto do quadro, com a borda de baixo ondulada. */
export const tempestade = (y, cor = '#3A4262') => p(`M0 0H120V${y}a9 7 0 0 1-17 2a12 9 0 0 1-23 1a10 7 0 0 1-19 0a13 9 0 0 1-25-1a10 8 0 0 1-19 0a9 7 0 0 1-17-2Z`, cor);
export const agua = (y, cor = L, cr = L3) => r(0, y, 120, 90 - y, cor) + ondas(y + 5, cr);
export const ondas = (y, cor = L3, n = 3, w = 1.6) => li(Array.from({ length: n }, (_, i) => `M${-6 + (i % 2) * 9} ${y + i * 9}${'q4.500-3 9 0t9 0'.repeat(7)}`).join(''), cor, w);
export const chuva = (cor = C, n = 26, op = .6) => li(Array.from({ length: n }, (_, i) => { const x = (i * 37) % 124, y = (i * 23) % 80; return `M${x} ${y}l-3 8`; }).join(''), cor, 1.2, `opacity="${op}"`);

// ---------- pessoas ----------
const BRACOS = { // [cotovelo, mão] do lado esquerdo e do direito; a pessoa olha para a direita
  baixo: [[[-10, -25], [-8.500, -17]], [[10, -25], [8.500, -17]]],
  alto: [[[-13, -40], [-14, -51]], [[13, -40], [14, -51]]],
  abre: [[[-14, -29], [-20, -35]], [[14, -29], [20, -35]]],
  frente: [[[3, -26], [13, -28]], [[11, -27], [18, -31]]],
  orar: [[[-8, -25], [2, -30]], [[9, -24], [4, -30]]],
  aponta: [[[-10, -25], [-8, -17]], [[13, -36], [22, -41]]],
  colo: [[[-10, -25], [0, -22]], [[10, -25], [3, -22]]],
  rosto: [[[-10, -28], [-3, -40]], [[10, -28], [3, -40]]],
  um: [[[-10, -25], [-8, -17]], [[13, -40], [14, -51]]],
  cajado: [[[-10, -25], [-8, -17]], [[11, -27], [14, -30]]],
};
const CABECA = {
  nada: () => '',
  cabelo: (k) => p('M-6.200-42C-7.500-51-3-51.500 0-51.500S7.500-51 6.200-42C5-46.500 1-47-2-46.500S-5.500-45-6.200-42Z', k),
  longo: (k) => p('M-6-31C-9-38-8-51.500 0-51.500S9-38 6-31L4-35C6-41 5-46-1-46.500S-5-41-4-35Z', k),
  veu: (k) => p('M-8-29C-10-39-9-52.500 0-52.500S10-39 8-29L4.200-34.500C6.500-41 5-47 0-47S-6.500-41-4.200-34.500Z', k),
  pano: (k, k2 = T) => p('M-8-31C-9-40-8.500-52 0-52S8.500-40 8-31L5-36C6-42 5-46 0-46S-6-42-5-36Z', k) + li('M-7-46.500Q0-49.500 7-46.500', k2, 1.8),
  turbante: (k) => p('M-7.500-45C-8.500-53-4-55 0-55S8.500-53 7.500-45C4-47-4-47-7.500-45Z', k) + li('M-7-47Q0-53 6-51', '#0003', 1.2),
  coroa: (k = B) => CABECA.cabelo(k) + p('M-6.500-47L-7.500-55L-3.500-51.500L0-56.500L3.500-51.500L7.500-55L6.500-47Q0-49 -6.500-47Z', G),
  egito: () => p('M-10-31L-7-48C-5-53 5-53 7-48L10-31L5-33L5.200-44Q0-47-5.200-44L-5-33Z', L) + li('M-7.200-45L-9-34M7.200-45L9-34M-3-50.500L-3-47M3-50.500V-47', G, 1.3),
  capacete: (k = R) => p('M-6.800-41C-8-50-4-53 0-53S8-50 6.800-41L4.500-45H-4.500Z', k) + p('M-1.500-52C-2-58 6-59 8-52C5-54 3-54 1.500-52Z', V),
  elmo: (k = G2) => p('M-6.500-40L-6.500-46Q-6-52 0-57Q6-52 6.500-46L6.500-40L4.500-45H-4.500Z', k),
};
const PONTAS = {
  pe: { d: 'M-7-35.500Q0-38 7-35.500C9-24 10-10 11 0H-11C-10-10-9-24-7-35.500Z', s: 'M2-37Q5-37 7-35.500C9-24 10-10 11 0H4C5-12 4-26 2-37Z', dy: 0 },
  curto: { d: 'M-7-35.500Q0-38 7-35.500C8.500-26 9-18 10-11H-10C-9-18-8.500-26-7-35.500Z', s: 'M2-37Q5-37 7-35.500C8.500-26 9-18 10-11H4C5-18 4-28 2-37Z', dy: 0 },
  joelho: { d: 'M-7-35.500Q0-38 7-35.500C9-28 9-22 9-14H-21C-19-20-10-22-7-35.500Z', s: 'M2-37Q5-37 7-35.500C9-28 9-22 9-14H2C5-22 4-30 2-37Z', dy: 14 },
  sentado: { d: 'M-7-35.500Q0-38 7-35.500L8-25C13-25 15-23 15-19V-10H7V-15H-9C-9-22-9-28-7-35.500Z', s: 'M8-25C13-25 15-23 15-19V-10H10V-17Q9-21 4-21Z', dy: 10 },
};
/** Uma pessoa com os pés em (x, y). o: { r roupa, m manto, k cabelo, cab, b barba, pele, br braços, pose, vira, gira, t faixa, traz: desenho na mão, atras } */
export function gente(x, y, e = 1, o = {}) {
  const pele = o.pele || P, roupa = o.r || L, pose = PONTAS[o.pose || 'pe'], br = Array.isArray(o.br) ? o.br : BRACOS[o.br || 'baixo'];
  const braco = (l, i) => { if (!l) return ''; const s = i ? 6 : -6, m = o.mg || o.m || roupa; return li(`M${s}-33Q${l[0].join(' ')} ${l[1].join(' ')}`, m, 5) + c(l[1][0], l[1][1], 2.500, pele); };
  const pernas = o.pose === 'curto' ? li('M-4-12V-2M4-12V-2', pele, 3.800) + li('M-4-1H-1M4-1H7', B, 2.500) : o.pose === 'sentado' ? li('M11-12V-1.500', pele, 3.500) : Math.abs(o.gira) > 45 ? el(-4, 1, 2.200, 3.500, pele) + el(4, 1, 2.200, 3.500, pele) : '';
  const corpo = p(pose.d, roupa) + (Array.isArray(o.lis) ? o.lis.map((k, i) => { const y = -31 + (i * 29) / Math.max(1, o.lis.length - 1), w = 5.300 + ((y + 35) * 3.900) / 35; return li(`M${f(-w)} ${f(y)}H${f(w)}`, k, 2.600); }).join('') : o.lis ? li(o.pose === 'joelho' ? 'M-7.500-29H7.500M-9-22H8.500M-15-17H8.500' : o.pose === 'curto' ? 'M-7-29H7M-8-22H8M-9-15H9' : 'M-8-27H8M-9-19H9M-10-11H10M-10.500-4H10.500', o.lis, 1.4) : '') + (o.m ? p(o.pose === 'joelho' ? 'M-7-35.500Q0-38 7-35.500L3-30C0-24-4-18-12-14H-21C-19-20-10-22-7-35.500Z' : o.pose === 'sentado' ? 'M-7-35.500Q0-38 7-35.500L4-29C1-23 0-19 0-15H-9C-9-22-9-28-7-35.500Z' : 'M-7-35.500Q0-38 7-35.500L4-29C0-22-1-10-2 0H-11C-10-10-9-24-7-35.500Z', o.m) : '') + p(pose.s, '#000', 'opacity=".14"') + (o.t ? li('M-8.500-21Q0-18.500 8.500-21', o.t, 2.600) : '');
  const cabeca = c(0, -43, 6, pele) + (o.b ? p('M-6-43C-6.500-35-3-31.500 0-31.500S6.500-35 6-43C4-40-4-40-6-43Z', o.b) : '') + (CABECA[o.cab || 'cabelo'])(o.k || (o.cab === 'veu' || o.cab === 'pano' || o.cab === 'turbante' ? C : B));
  const alto = (o.atras || '') + (o.troca ? braco(br[1], 1) : braco(br[0], 0)) + corpo + r(-2, -38.500, 4, 4, pele) + cabeca + (o.colo || '') + (o.troca ? braco(br[0], 0) : braco(br[1], 1)) + (o.traz || '');
  return em(x, y, e, pernas + (pose.dy ? `<g transform="translate(0 ${pose.dy})">${alto}</g>` : alto), o.gira || 0, o.vira);
}
const ASA = 'M-3-33C-10-46-24-50-27-44C-29-34-26-20-15-10C-13-18-8-24-3-28Z';
export const anjo = (x, y, e = 1, o = {}) => gente(x, y, e, { r: C, k: G2, pele: K.P2, t: G, ...o, atras: p(ASA, o.asa || A) + li('M-24-40C-22-30-18-22-14-16M-18-42C-17-34-14-28-10-23', D, 1.2) + `<g transform="scale(-1 1)">${p(ASA, o.asa || A)}${li('M-24-40C-22-30-18-22-14-16M-18-42C-17-34-14-28-10-23', D, 1.2)}</g>` + (o.atras || '') });
// Personagens que se repetem, para serem reconhecidos de uma carta para outra.
export const jesus = (x, y, e = 1, o = {}) => gente(x, y, e, { r: C, m: L, mg: C, cab: 'longo', k: B, b: B, ...o });
export const moises = (x, y, e = 1, o = {}) => gente(x, y, e, { r: V, m: D2, cab: 'pano', k: C, b: C, ...o });
export const paulo = (x, y, e = 1, o = {}) => gente(x, y, e, { r: D, m: W, cab: 'nada', b: B2, ...o });
export const pedro = (x, y, e = 1, o = {}) => gente(x, y, e, { r: O, cab: 'cabelo', k: R, b: R, t: D, ...o });
export const elias = (x, y, e = 1, o = {}) => gente(x, y, e, { r: D3, m: B, cab: 'longo', k: B2, b: B2, t: D2, ...o });
export const rei = (x, y, e = 1, o = {}) => gente(x, y, e, { r: W, m: G2, mg: W, cab: 'coroa', b: B, ...o });
export const faraoo = (x, y, e = 1, o = {}) => gente(x, y, e, { r: C, cab: 'egito', t: G, pele: K.P, ...o });
export const soldado = (x, y, e = 1, o = {}) => gente(x, y, e, { r: V2, m: R, mg: R, cab: 'capacete', pose: 'curto', ...o });
/** Uma fila de pessoas ao longe. */
export const povo = (x, y, n, e = .4, dx = 7, cores = [V, L, O, D3, W, D2], o = {}) => Array.from({ length: n }, (_, i) => gente(x + i * dx, y + (i % 3) * 1.200 - 1, e * (i % 4 === 2 ? .85 : 1), { r: cores[i % cores.length], cab: ['pano', 'veu', 'cabelo'][i % 3], k: [A, C, B][i % 3], b: i % 3 ? '' : B, ...o })).join('');
export const bebe = (x, y, e = 1, g = 0, cor = C) => em(x, y, e, el(0, 0, 9, 4.500, cor) + c(-6, -1, 3.200, K.P2) + li('M-1-4L1 4M4-4L5 3', D, 1.2), g);

// ---------- objetos ----------
export const cajado = (x, y, h, cor = D3, curva = true) => li(`M${x} ${y}V${y - h}${curva ? 'q0-5 4-5t3.500 5' : ''}`, cor, 2.200);
export const espada = (x, y, e = 1, g = 0) => em(x, y, e, p('M-1.600-4L-1.200-24L0-28L1.200-24L1.600-4Z', C) + r(-5, -4.500, 10, 2, G2, 1) + r(-1.200, -3, 2.400, 6, B, 1), g);
export const lanca = (x, y, h, g = 0) => em(x, y, 1, li(`M0 0V${-h}`, D3, 1.8) + p(`M0 ${-h - 8}L2.600 ${-h}H-2.600Z`, C), g);
export const escudo = (x, y, rr, cor = V, k = G) => c(x, y, rr, k) + c(x, y, rr * .78, cor) + c(x, y, rr * .25, k);
export const fogo = (x, y, e = 1) => em(x, y, e, p('M0 0C-10 0-12-9-7-15C-6-11-4-11-3-13C-5-19 0-23 1-28C5-22 4-19 6-15C7-16 7-18 7-19C12-12 11 0 0 0Z', V) + p('M0 0C-6 0-7-6-4-10C-3-7-1-8 0-12C2-14 1-15 2-18C6-11 7 0 0 0Z', G) + p('M0 0C-3 0-3-4 0-8C3-4 3 0 0 0Z', C));
export const altar = (x, y, w = 26, h = 14) => r(x - w / 2, y - h, w, h, R) + li(`M${x - w / 2} ${y - h / 2}H${x + w / 2}M${x - w * .2} ${y - h}v${h / 2}M${x + w * .22} ${y - h}v${h / 2}M${x} ${y - h / 2}v${h / 2}`, '#6B6763', 1.2) + r(x - w / 2 - 2, y - h - 3, w + 4, 3, K.K);
export const lenha = (x, y, w = 20) => li(`M${x - w / 2} ${y}L${x + w / 2} ${y - 3}M${x - w / 2} ${y - 3}L${x + w / 2} ${y}`, D3, 2.600);
export const jarro = (x, y, e = 1, cor = V) => em(x, y, e, p('M-3-16H3V-13C8-11 9-7 8-4C7-1 4 0 0 0S-7-1-8-4C-9-7-8-11-3-13Z', cor) + li('M3-14Q9-14 7-8', cor, 1.6) + p('M1-13C6-11 5-2 1 0C6 0 8-3 8-5C9-9 7-12 3-13V-16H1Z', '#0002') + r(-4, -17.500, 8, 2, cor, 1));
export const rolo = (x, y, e = 1, g = 0, letras = true) => em(x, y, e, r(-10, -7, 20, 14, C) + (letras ? li('M-7-3.500H6M-7 0H7M-7 3.500H3', D2, 1.3) : '') + r(-13, -9, 4, 18, D2, 2) + r(9, -9, 4, 18, D2, 2), g);
export const tabuas = (x, y, e = 1) => em(x, y, e, p('M-13 9V-6A6 6 0 0 1-1-6V9ZM1 9V-6A6 6 0 0 1 13-6V9Z', K.K) + li('M-10-5H-4M-10-1H-4M-10 3H-4M4-5H10M4-1H10M4 3H10', '#6B6763', 1.4));
export const arca = (x, y, e = 1) => em(x, y, e, li('M-24-7H24', D3, 2.200) + r(-15, -14, 30, 14, G) + r(-15, -14, 30, 3, G2) + r(-15, -2, 30, 2, G2) + p('M-12-14C-13-21-9-24-7-22C-6-24 0-22-1-17C-5-19-7-17-6-14ZM12-14C13-21 9-24 7-22C6-24 0-22 1-17C5-19 7-17 6-14Z', G) + li('M-9-8H9', G2, 1.4));
export const coroa = (x, y, e = 1, g = 0, cor = G) => em(x, y, e, p('M-10 0L-12-12L-5-6L0-14L5-6L12-12L10 0Z', cor) + r(-10, 0, 20, 3.500, cor === G ? G2 : cor) + c(-12, -12, 1.600, C) + c(0, -14, 1.600, C) + c(12, -12, 1.600, C), g);
export const harpa = (x, y, e = 1, g = 0) => em(x, y, e, li('M-7 9C-11 0-10-9-7-12M-7 9H7C11 2 10-7 7-12M-9-10H9', G2, 2.400) + li('M-4-10V8M0-10V8M4-10V8', C, .9), g);
export const trombeta = (x, y, e = 1, g = 0, vira = false) => em(x, y, e, p('M0-1.500C8-1 14-4 20-12L27-8C22 2 12 4 0 1.500Z', A) + p('M20-12L27-8C27-11 24-14 20-12Z', D3), g, vira);
export const pao = (x, y, e = 1) => em(x, y, e, el(0, 0, 7, 4, D2) + li('M-3-2L-1.500 1M0-2.500L1.500 1M3-2L4.500 .5', C, 1));
export const cesto = (x, y, e = 1, cheio = '') => em(x, y, e, cheio + p('M-11-8H11L8 3Q0 5-8 3Z', D2) + li('M-10-5H10M-9-1.500H9M-6-8L-4 3M0-8V4M6-8L4 3', D3, 1));
export const vaso = (x, y, e = 1, cor = V) => em(x, y, e, p('M-7-10H7L5 0H-5Z', cor) + r(-8, -12, 16, 3, cor));
export const cruz = (x, y, e = 1, cor = D3) => em(x, y, e, r(-2, -40, 4, 40, cor) + r(-13, -32, 26, 4, cor));
export const coracao = (x, y, e = 1, cor = V) => em(x, y, e, p('M0 10C-14 0-13-11-6-11C-2-11 0-8 0-6C0-8 2-11 6-11C13-11 14 0 0 10Z', cor));
export const saco = (x, y, e = 1, cor = D2, boca = '') => em(x, y, e, p('M-9 0C-12-8-9-15-5-18H5C9-15 12-8 9 0Z', cor) + p('M3-18H5C9-15 12-8 9 0H3C7-6 6-14 3-18Z', '#0002') + (boca ? el(0, -18, 6, 2.600, boca) : p('M-5-18Q0-15 5-18L7-22Q0-19-7-22Z', cor) + li('M-5-18H5', B, 1.300)));
export const roda = (x, y, rr, cor = D3) => c(x, y, rr, 'none', `stroke="${cor}" stroke-width="2.600"`) + li([0, 45, 90, 135].map((g) => { const a = (g * Math.PI) / 180; return `M${f(x - rr * Math.cos(a))} ${f(y - rr * Math.sin(a))}L${f(x + rr * Math.cos(a))} ${f(y + rr * Math.sin(a))}`; }).join(''), cor, 1.500) + c(x, y, 1.800, cor);
export const nota = (x, y, e = 1, cor = G) => em(x, y, e, el(0, 0, 2.600, 2, cor) + li('M2.400-.5V-9Q6-8 6-5', cor, 1.4));
export const grade = (x, y, w, h, n = 4, cor = N) => li(Array.from({ length: n }, (_, i) => `M${f(x + (w * (i + .5)) / n)} ${y}v${h}`).join('') + `M${x} ${y + h * .3}h${w}M${x} ${y + h * .75}h${w}`, cor, 2.200);
export const corda = (d, cor = D2) => li(d, cor, 1.6);
export const correntes = (x, y, n, dx, dy, cor = R) => Array.from({ length: n }, (_, i) => `<ellipse cx="${f(x + i * dx)}" cy="${f(y + i * dy)}" rx="2.300" ry="1.500" fill="none" stroke="${cor}" stroke-width="1.200" transform="rotate(${i % 2 ? 70 : 20} ${f(x + i * dx)} ${f(y + i * dy)})"/>`).join('');

// ---------- bichos (olham para a direita) ----------
export const ovelha = (x, y, e = 1, o = {}) => em(x, y, e, li('M-7-4V0M-3-4V0M4-4V0M7-4V0', o.k || B2, 1.8) + p('M-10-9A5 5 0 0 1-7-15A5 5 0 0 1 0-16.500A5 5 0 0 1 8-14A5 5 0 0 1 9-6A5 5 0 0 1 3-3.500A6 6 0 0 1-5-3.500A5 5 0 0 1-10-9Z', o.la || C) + el(11, -13, 3.800, 3, o.k || B2, 'transform="rotate(25 11 -13)"') + li('M8-15L5.500-14', o.k || B2, 1.8), 0, o.vira);
export const carneiro = (x, y, e = 1, o = {}) => ovelha(x, y, e, { la: C, ...o }) + em(x, y, e, li('M9-16C4-20 4-12 8-12', D3, 2.200), 0, o.vira);
export const boi = (x, y, e = 1, cor = D3, vira = false) => em(x, y, e, li('M-13-8V0M-8-8V0M7-8V0M12-8V0', cor, 3.200) + p('M-17-20C-14-24 8-23 13-24L19-28L25-23L24-17L18-15C16-9 12-7 6-7H-10C-16-7-18-12-17-20Z', cor) + li('M18-28C17-33 21-34 23-32M21-28C22-33 26-33 27-31', C, 1.8) + li('M-17-19Q-21-14-19-7', cor, 1.6) + c(20, -22.500, 1, N), 0, vira);
export const jumento = (x, y, e = 1, cor = R, vira = false) => em(x, y, e, li('M-11-9V0M-7-9V0M7-9V0M11-9V0', cor, 2.600) + p('M-15-19C-12-23 4-21 9-22L15-32L20-31L27-24L24-20L18-22C16-14 14-8 8-7H-10C-15-8-16-14-15-19Z', cor) + p('M15-31L12-41L17-38L18-31ZM18-31L18-40L22-37L20-30Z', cor) + li('M9-22L15-32', N, 1.8) + li('M-15-19Q-19-15-18-8', cor, 1.6) + c(20, -27.500, .9, N), 0, vira);
export const camelo = (x, y, e = 1, cor = D2, vira = false) => em(x, y, e, li('M-12-14V0M-8-14V0M8-14V0M12-14V0', cor, 2.600) + p('M-17-20C-14-26-10-26-7-26C-5-34 4-34 6-26C10-26 12-24 15-21C20-21 20-34 22-41L29-42L33-38L31-35L27-36C27-26 24-12 15-12H-12C-17-12-18-16-17-20Z', cor) + li('M-17-20Q-20-16-19-10', cor, 1.6) + c(28, -39.500, .9, N), 0, vira);
export const cavalo = (x, y, e = 1, cor = B, vira = false) => em(x, y, e, li('M-12-11L-14-5V0M-8-11V0M8-11V0M12-12L17-8L16-3', cor, 3) + p('M-17-21C-12-26 6-23 10-25C13-31 15-37 20-39L22-42L23-38L31-31L28-27L21-29C20-20 17-11 10-10H-11C-17-11-18-16-17-21Z', cor) + li('M20-39C14-36 11-30 9-24', N, 2.600) + li('M-17-21C-24-19-22-10-23-6', N, 2.600) + c(24, -34, .9, C), 0, vira);
export const leao = (x, y, e = 1, vira = false) => em(x, y, e, li('M-13-8V-1M-8-8V-1M7-8V-1M11-8V-1', D2, 3.400) + p('M-17-17C-14-21 4-20 8-20C14-19 14-7 8-7H-12C-17-8-18-12-17-17Z', D2) + li('M-17-16C-24-15-23-24-26-24', D2, 1.800) + c(-26, -24, 2.200, V2) + c(13, -20, 10, V2) + c(14, -19.500, 6, D2) + el(18, -17.500, 3, 2.300, A) + c(20, -18.500, 1.100, N) + c(15, -21.500, .9, N) + c(8.500, -26, 2, D2), 0, vira);
export const leaoDeitado = (x, y, e = 1, vira = false) => em(x, y, e, p('M-18 0C-20-9-14-13-6-12C4-12 8-12 10-8V0Z', D2) + li('M4-1.500H20M-14-1.500H-6', D2, 3.400) + li('M-17-3C-24-3-24-9-27-8', D2, 1.8) + c(-27, -8, 2, V2) + c(11, -13, 9.500, V2) + c(12, -12.500, 5.800, D2) + el(16, -10.500, 2.900, 2.200, A) + c(18, -11.500, 1, N) + li('M11.500-14.500h2.500', N, 1) + c(6.500, -18.500, 1.900, D2), 0, vira);
export const passaro = (x, y, e = 1, cor = C, vira = false, g = 0) => em(x, y, e, p('M-12 1L-5-1C-7-9-4-14 2-16C2-10 4-6 5-3C7-6 11-6 12-3L16-2L12 0C10 5 3 6-2 4L-12 5Z', cor) + p('M-1-1C-2-6 0-10 2-16C2-10 4-6 5-3C3 0 0 0-1-1Z', '#0002') + c(10.500, -3, .7, N), g, vira);
export const pousado = (x, y, e = 1, cor = N, vira = false) => em(x, y, e, li('M-1-3V0M2-3V0', D3, 1) + p('M-13-2C-6-4-6-11 1-13C2-17 8-18 9-14L13-13L9-11C9-5 4-2-2-3Z', cor) + c(6, -14, .7, C), 0, vira);
export const peixe = (x, y, e = 1, cor = L3, g = 0, vira = false) => em(x, y, e, p('M-9 0C-5-6 4-6 9 0C4 6-5 6-9 0L-15-5V5Z', cor) + c(5, -1, .9, N) + li('M1-3.500Q3 0 1 3.500', '#0004', 1), g, vira);
export const cobra = (d, cor = O2, w = 4) => li(d, cor, w);
export const ra = (x, y, e = 1, cor = O, vira = false) => em(x, y, e, p('M-10 0C-12-6-6-11 1-11C3-14 7-14 8-11C12-11 13-7 10-5C9-3 8-1 9 0Z', cor) + p('M-10 0C-13-4-8-8-4-6S-1 0 2 0Z', O2) + c(6, -11.500, 1.500, C) + c(6.300, -11.500, .8, N) + li('M7-5L8 0M7 0H11', O2, 1.800), 0, vira);
export const gafanhoto = (x, y, e = 1, cor = O2, g = 0, vira = false) => em(x, y, e, p('M-11 0C-6-5 5-6 9-3C11-1 9 2 5 2H-8Z', cor) + p('M-12-2C-6-9 2-9 5-4L-8 0Z', D) + li('M-3 1L-7-6L-11 3M3 2L2 5M6 2L7 5M9-3L13-8M8-3.500L11-9', cor, 1.100) + c(8, -2, .8, C), g, vira);
/** Peixe grande, de boca para a direita. */
export const baleia = (x, y, e = 1, cor = L2, vira = false) => em(x, y, e, p('M-46-20C-40-22-36-18-35-12C-28-24-10-30 8-28C28-26 40-14 40-2L18 1L38 8C30 20 6 24-12 18C-24 14-32 6-37-4C-42-2-48-4-50-10C-46-10-44-12-46-20Z', cor) + p('M38 8C30 20 6 24-12 18C-6 10 6 4 18 1Z', L3) + c(17, -11, 2, C) + c(17.500, -11, 1, N) + li('M0 13Q6 12 10 9M-4 16Q4 17 12 13', cor, 1), 0, vira);

// ---------- construções ----------
export const casa = (x, y, w, h, cor = A, o = {}) => r(x, y - h, w, h, cor) + r(x + w * .68, y - h, w * .32, h, '#0000001f') + r(x - 1, y - h - 2.500, w + 2, 3, o.t || D2) + (o.porta === 0 ? '' : r(x + w * .2, y - Math.min(12, h * .55), w * .22, Math.min(12, h * .55), o.p || B)) + (o.jan === 0 ? '' : r(x + w * .56, y - h * .72, w * .16, h * .16, o.j || B));
export const ameias = (x, y, w, cor, n = 5, h = 5) => Array.from({ length: n }, (_, i) => r(x + (w * i * 2) / (2 * n - 1), y - h, w / (2 * n - 1), h, cor)).join('');
export const muralha = (x, y, w, h, cor = D2, n = 5) => r(x, y - h, w, h, cor) + ameias(x, y - h + .3, w, cor, n) + li(Array.from({ length: Math.floor(h / 7) }, (_, i) => `M${x} ${y - 5 - i * 7}h${w}` + Array.from({ length: Math.floor(w / 12) }, (_, j) => `M${x + 6 + j * 12 + (i % 2) * 5} ${y - 5 - i * 7}v-7`).join('')).join(''), '#0003', .9);
export const coluna = (x, y, h, cor = C, w = 7) => r(x - w / 2, y - h, w, h, cor) + r(x + w * .12, y - h, w * .38, h, '#0002') + r(x - w * .75, y - h - 3, w * 1.5, 3.500, cor) + r(x - w * .75, y - 3, w * 1.5, 3, cor);
export const templo = (x, y, e = 1, o = {}) => em(x, y, e, r(-34, -4, 68, 4, D2) + r(-30, -8, 60, 4, D) + r(-24, -44, 48, 36, o.c || C) + r(10, -44, 14, 36, '#0002') + r(-27, -48, 54, 5, G) + r(-7, -32, 14, 24, G2) + r(-5, -30, 10, 22, o.p || W) + r(-16, -36, 5, 28, G) + r(11, -36, 5, 28, G) + r(-18, -39, 9, 3.500, G2) + r(9, -39, 9, 3.500, G2));
export const tenda = (x, y, e = 1, cor = V2, o = {}) => em(x, y, e, p('M-26 0L-17-20L0-27L17-20L26 0Z', cor) + p('M0-27L17-20L26 0H8Z', '#0002') + p('M-7 0L0-22L7 0Z', o.d || B2) + li('M0-27V-31M-17-20L-30-1M17-20L30-1', D3, 1.3));
export const piramide = (x, y, w, cor = D) => p(`M${x - w / 2} ${y}L${x} ${y - w * .62}L${x + w / 2} ${y}Z`, cor) + p(`M${x} ${y - w * .62}L${x + w / 2} ${y}H${x + w * .12}Z`, '#0002');
export const trono = (x, y, e = 1, cor = G2, t = W) => em(x, y, e, p('M-14 0V-44Q0-54 14-44V0Z', cor) + p('M-10-18V-41Q0-48 10-41V-18Z', t) + r(-17, -20, 34, 5, G) + r(-17, -20, 4, 20, G) + r(13, -20, 4, 20, G));
export const arco = (x, y, w, h, cor, dentro) => p(`M${x - w / 2} ${y}V${y - h + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y - h + w / 2}V${y}Z`, cor) + (dentro ? p(`M${x - w * .36} ${y}V${y - h + w / 2}A${w * .36} ${w * .36} 0 0 1 ${x + w * .36} ${y - h + w / 2}V${y}Z`, dentro) : '');
export const mesa = (x, y, w, h = 12, cor = D3, toalha = '') => li(`M${x - w * .4} ${y - h}V${y}M${x + w * .4} ${y - h}V${y}`, cor, 3) + r(x - w / 2, y - h - 3, w, 4, cor, 1) + (toalha ? r(x - w * .44, y - h - 3.500, w * .88, 6, toalha) : '');
export const barco = (x, y, e = 1, o = {}) => em(x, y, e, (o.vela === 0 ? '' : li('M0-6V-46', D3, 2.200) + p(o.vento ? 'M2-44C20-40 22-22 18-12H2Z' : 'M2-44C15-38 18-24 16-12H2Z', o.v || C) + p('M-2-40C-10-30-12-20-12-12H-2Z', o.v2 || A)) + (o.dentro || '') + p('M-30-8C-22-6 22-6 32-11C30 2 22 7 12 7H-14C-24 7-29 0-30-8Z', o.c || D3) + li('M-27-2Q0 1 28-4', '#0004', 1.2), o.g || 0, o.vira);

// ---------- plantas e pedras ----------
export const palmeira = (x, y, e = 1) => em(x, y, e, li('M0 0C-2-12 1-24 4-34', D3, 3) + li('M4-34C-4-42-12-38-15-31M4-34C0-45-8-46-13-43M4-34C8-46 15-45 19-41M4-34C12-41 20-36 22-29M4-34C8-32 11-28 11-23M4-34C0-31-2-27-3-23', O, 3) + c(3, -31.500, 1.600, V2) + c(6.500, -32, 1.600, V2));
/** Um ramo de palmeira, seguro pela ponta de baixo. */
export const ramo = (x, y, e = 1, g = 0, cor = O) => em(x, y, e, p('M0 2C-9-6-11-20-3-32C5-22 7-8 0 2Z', cor) + li('M0 6V-28M-1-4L-7-11M-1-11L-8-18M-1-18L-6-25M0-4L5-10M0-11L5-17M-1-18L3-23', O2, 1.100), g);
export const arvore = (x, y, e = 1, cor = O, tr = D3) => em(x, y, e, li('M0 0V-18M0-12L-7-21M0-14L7-22', tr, 4) + p('M-18-22A9 9 0 0 1-13-37A11 11 0 0 1 6-43A10 10 0 0 1 19-30A8 8 0 0 1 14-18C4-14-10-15-18-22Z', cor) + p('M6-43A10 10 0 0 1 19-30A8 8 0 0 1 14-18Q6-15-2-16C8-22 11-32 6-43Z', '#0002'));
export const arbusto = (x, y, e = 1, cor = O) => em(x, y, e, p('M-12 0A6 6 0 0 1-10-9A7 7 0 0 1 2-12A7 7 0 0 1 12-6A5 5 0 0 1 11 0Z', cor));
export const junco = (x, y, h = 20, cor = O2) => li(`M${x} ${y}C${x - 1} ${y - h * .5} ${x + 1} ${y - h * .7} ${x + 2} ${y - h}`, cor, 1.800) + el(x + 2, y - h - 2, 1.500, 4, D3);
export const trigo = (x, y, h = 18, cor = G) => li(`M${x} ${y}V${y - h}M${x} ${y - h + 2}l-3-3M${x} ${y - h + 2}l3-3M${x} ${y - h + 6}l-3-3M${x} ${y - h + 6}l3-3M${x} ${y - h + 10}l-3-3M${x} ${y - h + 10}l3-3`, cor, 1.6);
export const pedra = (x, y, w, h, cor = R) => p(`M${x - w / 2} ${y}C${x - w / 2} ${y - h * .7} ${x - w * .25} ${y - h} ${x} ${y - h}S${x + w / 2} ${y - h * .6} ${x + w / 2} ${y}Z`, cor) + p(`M${x + w * .1} ${y - h * .98}C${x + w * .4} ${y - h * .9} ${x + w / 2} ${y - h * .5} ${x + w / 2} ${y}H${x + w * .12}C${x + w * .3} ${y - h * .4} ${x + w * .2} ${y - h * .8} ${x + w * .1} ${y - h * .98}Z`, '#0002');
export const gruta = (cor = B2, fundo = B) => ceu(fundo) + p('M0 0H120V90H108C112 60 104 22 60 16C16 22 8 60 12 90H0Z', cor);
export const interior = (parede = D, piso = D2, y = 68) => ceu(parede) + chao(y, piso) + r(0, y, 120, 2, '#0002');
export const janela = (x, y, w = 14, h = 20, cor = L) => p(`M${x - w / 2} ${y}V${y - h + w / 2}A${w / 2} ${w / 2} 0 0 1 ${x + w / 2} ${y - h + w / 2}V${y}Z`, cor);
