// Desenhos de O Semeador, todos em SVG. A cena da capa usa as peças das ilustrações de Tudo Tem Seu Tempo.
import { K, p, li, r, c, el, ceu, colinas, sol, gente, passaro, pousado, trigo, fofa, cobra } from '../tempo/traco.js';
import { TERRENOS, PLANTADA, PRODUZIDA } from './regras.js';

const FORMAS = {
  // cartas do baralho principal
  'carta-0': '<path d="M21 22H27V46H21Z" fill="#8A6235"/><path d="M5 7H34L44 16.500L34 26H5Z" fill="#B98F55"/><path d="M5 7H34L44 16.500H5Z" fill="#CBA56B"/><path d="M11 13H30M11 20H26" stroke="#6A4A2C" stroke-width="2.200" stroke-linecap="round"/>',
  'carta-1': '<path d="M3 44C2 34 9 28 17 29S30 36 30 44Z" fill="#82857A"/><path d="M19 29C27 30 30 37 30 44H22C24 38 23 32 19 29Z" fill="#6B6E64"/><path d="M27 44C27 38 32 35 37 36S45 40 45 44Z" fill="#A3A596"/><path d="M12 30L36 11" stroke="#8A6235" stroke-width="4" stroke-linecap="round"/><path d="M24 3C33 2 42 9 44 20C39 13 32 9 22 9Z" fill="#4C5A63"/>',
  'carta-2': '<path d="M6 45C12 36 9 28 16 22M10 36L4 33M12 29L18 32M13 26L8 22" stroke="#4C6B25" stroke-width="2.600" fill="none" stroke-linecap="round"/><path d="M27 4C43 5 48 22 37 33C40 22 35 13 22 12Z" fill="#8E9AA0"/><path d="M27 4C43 5 48 22 37 33C42 21 38 9 27 4Z" fill="#6E7A80"/><path d="M38 31L31 43" stroke="#8A6235" stroke-width="5.500" stroke-linecap="round"/>',
  'carta-3': '<circle cx="24" cy="24" r="19" fill="#B57A1E"/><circle cx="24" cy="24" r="16" fill="#E6AC3D"/><path d="M24 35V15M24 18l-4-4M24 18l4-4M24 24l-5-4.500M24 24l5-4.500M24 30l-5-4.500M24 30l5-4.500" stroke="#8A5A12" stroke-width="2.400" fill="none" stroke-linecap="round"/>',
  'carta-4': `<circle cx="24" cy="23" r="16" fill="#5C93B0"/><path d="${Array.from({ length: 12 }, (_, i) => { const a = (i * Math.PI) / 6, q = (d) => `${(24 + d * Math.cos(a)).toFixed(1)} ${(22 + d * Math.sin(a)).toFixed(1)}`; return `M${q(18.500)}L${q(i % 2 ? 21 : 23)}`; }).join('')}" stroke="#E6AC3D" stroke-width="2.600" stroke-linecap="round"/><path d="M11 28L19 25C16 16 20 10 28 8C28 14 30 18 32 21C34 17 38 17 39 21L42 23L38 24.500C36 31 29 33 22 31L11 33Z" fill="#fff"/><path d="M24 25C22 18 24 12 28 8C28 14 30 18 32 21C30 25 27 26 24 25Z" fill="#D5DDC0"/><circle cx="36" cy="21" r="1.100" fill="#1F3D1C"/>`,
  // oração
  'orar-0': '<path d="M24 46V22" stroke="#4C8A2F" stroke-width="4" stroke-linecap="round"/><path d="M24 34C14 34 9 28 9 19C19 19 24 25 24 34ZM24 28C24 19 29 13 39 13C39 22 34 28 24 28Z" fill="#6FB03E"/><path d="M24 2V9M12 6L15.500 11M36 6L32.500 11M5 13L10 15" stroke="#E6AC3D" stroke-width="3" stroke-linecap="round"/>',
  'orar-1': '<path d="M24 3L42 9V23C42 34 34 41 24 46C14 41 6 34 6 23V9Z" fill="#24779A"/><path d="M24 3L42 9V23C42 34 34 41 24 46Z" fill="#1B5C78"/><path d="M24 37V22" stroke="#fff" stroke-width="3" stroke-linecap="round"/><path d="M24 30C17 30 14 26 14 20C21 20 24 24 24 30ZM24 26C24 20 27 16 34 16C34 22 31 26 24 26Z" fill="#fff"/>',
  'orar-2': '<path d="M11 3H37V7H11ZM11 41H37V45H11Z" fill="#8A6235"/><path d="M14 7H34C34 17 27 20 26 24C27 28 34 31 34 41H14C14 31 21 28 22 24C21 20 14 17 14 7Z" fill="#fff"/><path d="M17 12H31C30 17 26 19 24 22C22 19 18 17 17 12ZM16 40C17 34 21 32 24 29C27 32 31 34 32 40Z" fill="#E6AC3D"/>',
  // marcas pequenas, em uma cor só
  sol: '<circle cx="24" cy="24" r="10"/><path d="M24 4V10M24 38V44M4 24H10M38 24H44M10 10L14 14M34 34L38 38M38 10L34 14M14 34L10 38" stroke="currentColor" stroke-width="5" stroke-linecap="round"/>',
  agua: '<path d="M24 3C15 17 9 23 9 31A15 15 0 0 0 39 31C39 23 33 17 24 3Z"/>',
  escudo: '<path d="M24 2L43 9V23C43 35 35 42 24 47C13 42 5 35 5 23V9Z"/>',
  cesto: '<path d="M4 20H44L39 43A3 3 0 0 1 36 45H12A3 3 0 0 1 9 43Z"/><path d="M11 20C11 0 37 0 37 20" fill="none" stroke="currentColor" stroke-width="4.500"/>',
  fe: '<path d="M24 2C27 12 38 18 38 31A14 14 0 0 1 10 31C10 24 15 21 17 14C20 17 21 19 22 22C25 15 25 9 24 2Z"/>',
  acao: '<path d="M10 24V12a4 4 0 0 1 8 0V6a4 4 0 0 1 8 0v4a4 4 0 0 1 8 0v5a4 4 0 0 1 8 0V30C42 40 35 46 26 46C17 46 14 41 11 35L5 26a4 4 0 0 1 5-4Z"/>',
  mao: '<rect x="4" y="9" width="24" height="33" rx="4" transform="rotate(-10 16 25)"/><rect x="19" y="8" width="24" height="33" rx="4" transform="rotate(10 31 25)" stroke="var(--claro,#fff)" stroke-width="2.500"/>',
};
export const definicoes = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(FORMAS).map(([k, v]) => `<symbol id="d-${k}" viewBox="0 0 48 48">${v}</symbol>`).join('')}</defs></svg>`;
export const icone = (id, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 48 48" aria-hidden="true"><use href="#d-${id}"/></svg>`;

// ---------- terrenos ----------
const espinho = (d) => d.map(([x, y, g]) => `<path d="M-2.500 0L0-7L2.500 0Z" transform="translate(${x} ${y}) rotate(${g})" fill="#33471A"/>`).join('');
const FUNDOS = [
  '<path d="M0 0H108V66H0Z" fill="#DCC79A"/><path d="M-4 40C24 26 44 40 66 28S100 14 112 18V44C92 40 82 52 60 56S16 50-4 62Z" fill="#EBDDB9"/><path d="M12 24q3-2 5 0M80 60q3-2 5 0M92 12q3-2 5 0" stroke="#B99E68" stroke-width="1.600" fill="none" stroke-linecap="round"/><path d="M66 27c2-4 8-5 10-2l3 .5l-3 1.500c-2 3-6 3-9 1l-4 1Z" fill="#6A5233"/>',
  `<path d="M0 0H108V66H0Z" fill="#7C9A42"/><path d="M-4 30C16 12 26 34 44 22S78 12 112 28" fill="none" stroke="#33471A" stroke-width="3"/><path d="M-4 66C14 56 26 68 44 62S88 58 112 66" fill="none" stroke="#33471A" stroke-width="3"/>${espinho([[8, 24, -20], [20, 23, 15], [33, 26, 20], [47, 20, -14], [62, 18, 0], [76, 18, 8], [92, 21, 14], [14, 31, 170], [40, 27, 200], [70, 21, 180], [98, 27, 190], [20, 62, 0], [60, 60, 0], [96, 62, 8]])}`,
  '<path d="M0 0H108V66H0Z" fill="#B4B6A6"/><path d="M2 30c0-7 6-11 12-10s9 5 8 10Z M78 28c0-8 7-12 13-11s11 6 10 11Z M44 24c0-5 5-8 9-7s7 4 6 7Z" fill="#82857A"/><path d="M14 20c6 1 9 5 8 10h-5c1-4 0-7-3-10ZM91 17c7 1 11 6 10 11h-6c1-4-1-8-4-11ZM53 17c4 1 7 4 6 7h-4c1-3 0-5-2-7Z" fill="#6B6E64"/><path d="M34 34l5-3l6 2l-2 3h-7ZM64 38l4-3l6 1l1 3h-9ZM4 64l5-5l8 2l1 4ZM88 66l3-6l10-1l5 6Z" fill="#94978A"/>',
  '<path d="M0 0H108V66H0Z" fill="#7A5533"/><path d="M-4 24Q54 14 112 24M-4 36Q54 27 112 36M-4 66Q54 58 112 66" fill="none" stroke="#5F4025" stroke-width="4"/><path d="M98 19q-1-6-4-8M98 19q1-7 4-9M98 19V8" stroke="#8DB750" stroke-width="2" fill="none" stroke-linecap="round"/>',
];
const broto = (x, y) => `<path d="M${x} ${y}V${y - 13}" stroke="#4C8A2F" stroke-width="2.400" stroke-linecap="round"/><path d="M${x} ${y - 7}c-7 0-10-4-10-10c7 0 10 4 10 10ZM${x} ${y - 10}c0-6 3-9 9-9c0 6-3 9-9 9Z" fill="#B9E06A" stroke="#4C8A2F" stroke-width="1"/>`;
const espiga = (x, y) => `<path d="M${x} ${y}V${y - 19}M${x} ${y - 3}q-6-1-7-7M${x} ${y - 3}q6-1 7-7" stroke="#6E7F1F" stroke-width="2.200" fill="none" stroke-linecap="round"/>${[0, 1, 2].map((k) => `<path d="M${x} ${y - 10 - k * 4.500}c-6 0-7-4-6-6.500c4 0 6 3 6 6.500ZM${x} ${y - 10 - k * 4.500}c6 0 7-4 6-6.500c-4 0-6 3-6 6.500Z" fill="#F7C548" stroke="#A8700F" stroke-width=".9"/>`).join('')}<path d="M${x} ${y - 21}c-3.500-2-3-6 0-7.500c3 1.500 3.500 5.500 0 7.500Z" fill="#F7C548" stroke="#A8700F" stroke-width=".9"/>`;
/** Um terreno com seus três espaços: o número é quantas cartas de frutos cada espaço rende. */
export function terreno(tipo, sem = [0, 0, 0]) {
  const cor = tipo === 3 ? '#FFF4DC' : '#1F2A10';
  return `<svg class="solo" viewBox="0 0 108 66" aria-hidden="true">${FUNDOS[tipo]}${TERRENOS[tipo].espacos.map((v, i) => { const x = 20 + i * 34, s = sem[i]; return `<ellipse cx="${x}" cy="49" rx="13" ry="5" fill="#3B2714"/>${s === PLANTADA ? broto(x, 49) : s === PRODUZIDA ? espiga(x, 49) : ''}<circle cx="${x + 11}" cy="56" r="7" fill="${tipo === 3 ? '#3B2714' : '#FBFCEF'}"/><text x="${x + 11}" y="60.200" text-anchor="middle" fill="${cor}">${v}</text>`; }).join('')}</svg>`;
}

// ---------- frutos e dados ----------
const figo = (x, y, e = 1) => `<g transform="translate(${x} ${y}) scale(${e})"><path d="M0-14C2-9 12-4 12 6A12 11 0 0 1-12 6C-12-4-2-9 0-14Z" fill="#8E2F5C"/><path d="M0-14C2-9 12-4 12 6A12 11 0 0 1 3 16.500C10 6 5-5 0-14Z" fill="#6E2147"/><path d="M0-13V-18M0-16q5-4 9-2q-3 5-9 2" fill="#6FB03E" stroke="#4C8A2F" stroke-width="1.800" stroke-linecap="round"/></g>`;
export const fruto = (v) => `<svg viewBox="0 0 48 48" aria-hidden="true">${v === 0 ? '<path d="M8 34C18 38 32 38 41 32M14 35c-2-9 4-15 12-16c1 9-4 15-12 16ZM28 36c1-8 6-12 13-12c-1 7-5 11-13 12Z" fill="#B6A57A" stroke="#8A7A50" stroke-width="2" stroke-linecap="round"/>' : v === 1 ? figo(24, 27, 1.150) : figo(15, 24) + figo(33, 30)}</svg>`;
const PONTOS = { 1: [[24, 24]], 2: [[15, 15], [33, 33]], 3: [[14, 14], [24, 24], [34, 34]], 4: [[15, 15], [33, 15], [15, 33], [33, 33]], 5: [[14, 14], [34, 14], [24, 24], [14, 34], [34, 34]], 6: [[15, 13], [33, 13], [15, 24], [33, 24], [15, 35], [33, 35]] };
export const dado = (n, cor = '#1F3D1C') => `<svg class="dado" viewBox="0 0 48 48" aria-hidden="true"><rect x="2" y="2" width="44" height="44" rx="10" fill="#FBFCEF" stroke="${cor}" stroke-width="3"/>${PONTOS[n].map(([x, y]) => `<circle cx="${x}" cy="${y}" r="4.200" fill="${cor}"/>`).join('')}</svg>`;

// ---------- capa ----------
/** O semeador lança as sementes sobre os quatro solos da parábola. */
export function cena() {
  const graos = [[78, 34], [84, 40], [90, 37], [88, 47], [95, 45], [99, 52], [93, 55], [102, 41], [106, 49], [83, 51]].map(([x, y], i) => el(x, y, 1.300, .8, i % 3 ? '#8A5A12' : '#C98A1E', `transform="rotate(${i * 40} ${x} ${y})"`)).join('');
  return `<svg class="cena" viewBox="0 0 160 100" preserveAspectRatio="xMidYMax slice" role="img" aria-label="Um semeador lança sementes sobre os quatro solos da parábola: o caminho com pássaros, as pedras, os espinhos e a boa terra com trigo.">
  <path d="M-200-120H360V100H-200Z" fill="#CFE6D6"/>${sol(114, 21, 9, '#D9781E', 12)}${fofa(46, 17, 38, 14, '#FBFCEF')}${li('M37 27l-2 6M45 27l-2 6M53 27l-2 6', '#24779A', 1.500)}
  <path d="M-200 58C-60 40 0 56 40 48S110 40 170 52S300 50 360 54V100H-200Z" fill="#9FBE68"/>
  <path d="M-200 66C-40 56 10 62 60 60S200 62 360 60V72H-200Z" fill="#E6D5A8"/>${pousado(18, 64, .55, '#4B3A22')}${pousado(30, 67, .5, '#6A5233', true)}${pousado(132, 64, .5, '#4B3A22', true)}
  <path d="M-200 70C-40 64 20 70 70 68S220 70 360 68V82H-200Z" fill="#B4B6A6"/>${[[6, 74, 10], [24, 77, 13], [100, 75, 11], [118, 78, 14], [146, 75, 11]].map(([x, y, w]) => `<path d="M${x - w / 2} ${y}c0-${w * .5} ${w * .3}-${w * .65} ${w * .5}-${w * .65}s${w * .5} ${w * .2} ${w * .5} ${w * .65}Z" fill="#82857A"/>`).join('')}
  <path d="M-200 80C-40 74 20 80 70 78S220 80 360 78V92H-200Z" fill="#6F8E38"/>${li('M-20 84C0 76 14 88 34 82S66 78 80 85S120 88 134 81S160 82 180 86', '#33471A', 2)}${[[4, 82, -10], [20, 84, 12], [40, 81, 0], [90, 86, -8], [112, 86, 6], [140, 82, -6]].map(([x, y, g]) => `<path d="M-2 0L0-6L2 0Z" transform="translate(${x} ${y}) rotate(${g})" fill="#33471A"/>`).join('')}
  <path d="M-200 90C-40 86 20 90 70 89S220 90 360 89V104H-200Z" fill="#6A4A2C"/>${Array.from({ length: 34 }, (_, i) => trigo(-92 + i * 9 + (i % 3), 100, 9 + (i % 4), i % 3 ? '#E6AC3D' : '#C98A1E')).join('')}
  ${gente(62, 93, 1.250, { r: '#B5512F', m: '#EBDDB9', mg: '#B5512F', cab: 'pano', k: '#FBFCEF', b: K.B, t: '#6A4A2C', br: [[[-9, -24], [-3, -17]], [[13, -35], [15, -45]]], traz: p('M-12-20C-13-10-2-8 3-13L4-22Z', '#C9A45A') + li('M-7-35L5-21', '#8A6235', 1.600) })}${graos}</svg>`;
}
