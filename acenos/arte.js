// Desenhos de Por Acenos, todos em SVG. As pessoas da capa vêm das ilustrações de Tudo Tem Seu Tempo.
import { p, li, r, c, el, em, gente, fofa } from '../tempo/traco.js';

const CEU = '#BFE3F2', CEU2 = '#9CCDE4', NEVOA = '#E8F6FC', B = '#FFFFFF', M = '#12305A', M2 = '#0B2145', M3 = '#2C5488', K = '#FF8A70', K2 = '#E9694C', PELE = '#9A6238';

const coluna = (x) => r(x - 6, 18, 12, 66, B) + li(`M${x - 2.500} 20V82M${x + 1.500} 20V82`, CEU2, 1.2) + r(x - 8.500, 13, 17, 5, B) + r(x - 7.500, 80, 15, 5, B);
const balao = (x, y, w, t, cor, tinta, bico) => em(x, y, 1, r(0, 0, w, 13, cor, 6.500) + p(bico ? `M${w - 16} 12L${w - 9} 19L${w - 9} 12Z` : 'M9 12L9 19L16 12Z', cor) + `<text x="${w / 2}" y="9.100" text-anchor="middle" font-family="'Bagel Fat One','Arial Rounded MT Bold',sans-serif" font-size="7.100" fill="${tinta}">${t}</text>`);
/** Gente de costas, olhando para Zacarias. */
const costas = (x, y, e, roupa, cabelo, bracos = '') => em(x, y, e, bracos + p('M-13 30C-13 14-9 8 0 8S13 14 13 30Z', roupa) + r(-2.500, 3, 5, 7, PELE) + c(0, 0, 7, PELE) + p('M-7.500 2C-8.500-9-3-9 0-9S8.500-9 7.500 2C6 7-6 7-7.500 2Z', cabelo));

/** Lucas 1: Zacarias saiu do templo mudo, e tentava contar por gestos o que tinha visto. */
export const desenhoCena = () => r(-200, -200, 560, 360, CEU) + r(-200, 66, 560, 100, CEU2)
  + r(20, 4, 120, 9, B) + p('M14 4H146L80-22Z', B) + p('M30 1H130L80-17Z', CEU2)
  + r(44, 13, 72, 71, M) + coluna(38) + coluna(122)
  + r(24, 84, 112, 5, B) + r(16, 89, 128, 6, NEVOA) + r(8, 95, 144, 30, B)
  // a fumaça do incenso sai pela porta
  + `<g class="fumo">${fofa(80, 74, 66, 24, CEU2)}${fofa(62, 48, 32, 28, CEU2)}${fofa(100, 42, 34, 30, CEU2)}${fofa(80, 26, 50, 26, CEU2)}${fofa(80, 78, 52, 18, NEVOA)}${fofa(66, 50, 20, 18, NEVOA)}${fofa(97, 46, 22, 20, NEVOA)}${fofa(80, 27, 34, 16, NEVOA)}</g>`
  + gente(80, 91, 1.32, { r: B, m: K, mg: B, cab: 'turbante', k: K, b: '#E4E9EE', br: [[[-15, -30], [-25, -39]], [[15, -30], [25, -39]]], pele: PELE, t: K2 })
  + li('M61 36L57 32M60 42H54M99 36L103 32M100 42H106', M, 1.6)
  + costas(31, 86, .98, M3, '#3A2A22') + costas(131, 87, .96, K2, '#241812') + costas(54, 95, .86, M, NEVOA) + costas(109, 96, .86, M2, '#4A3326') + costas(4, 90, .95, K, '#4A3326') + costas(157, 91, .95, M, NEVOA)
  + balao(17, 57, 47, 'Um pássaro?', B, M, 0) + balao(106, 59, 37, 'Um anjo?', K, '#3A120A', 1);
export const cena = (cabe = 'slice') => `<svg class="cena" viewBox="0 0 160 100" preserveAspectRatio="xMidYMax ${cabe}" role="img" aria-label="Zacarias sai do templo no meio da fumaça do incenso e tenta contar, por gestos, o que viu. O povo tenta adivinhar.">${desenhoCena()}</svg>`;

// Um sinal para cada rodada, em uma cor só.
const SINAIS = [
  '<path d="M8 6H40A5 5 0 0 1 45 11V29A5 5 0 0 1 40 34H24L13 44V34H8A5 5 0 0 1 3 29V11A5 5 0 0 1 8 6Z"/><path d="M11 14H37M11 20H37M11 26H27" stroke="var(--vao)" stroke-width="3.200" stroke-linecap="round"/>',
  '<path d="M8 6H40A5 5 0 0 1 45 11V29A5 5 0 0 1 40 34H24L13 44V34H8A5 5 0 0 1 3 29V11A5 5 0 0 1 8 6Z"/><path d="M15 20H33" stroke="var(--vao)" stroke-width="6" stroke-linecap="round"/>',
  '<circle cx="24" cy="11" r="6.500"/><path d="M6 9L14 23C17 21 31 21 34 23L42 9" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/><path d="M15 22H33L36 45H12Z"/>',
];
export const sinal = (i, cls = '') => `<svg class="sinal ${cls}" viewBox="0 0 48 48" aria-hidden="true">${SINAIS[i]}</svg>`;
