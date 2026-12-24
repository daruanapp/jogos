// Desenhos de Tudo Tem Seu Tempo, todos em SVG.
// Um símbolo para cada parte da história, na ordem de SECOES. Só aparecem depois que a carta é revelada.
const SIMBOLOS = [
  '<path d="M2 19A10 10 0 0 1 22 19H18.500A6.500 6.500 0 0 0 5.500 19ZM7.500 19A4.500 4.500 0 0 1 16.500 19H13.500A1.500 1.500 0 0 0 10.500 19Z"/>',                         // Origens: arco-íris
  '<path d="M11 6L9.500 3H11.500L12 4L12.500 3H14.500L13 6L23 20H15L12 11L9 20H1Z"/>',                                                                    // Patriarcas: tenda
  '<path fill-rule="evenodd" d="M2 21V8A4.500 4.500 0 0 1 11 8V21ZM4.500 9H8.500V10.500H4.500ZM4.500 13H8.500V14.500H4.500ZM4.500 17H8.500V18.500H4.500ZM13 21V8A4.500 4.500 0 0 1 22 8V21ZM15.500 9H19.500V10.500H15.500ZM15.500 13H19.500V14.500H15.500ZM15.500 17H19.500V18.500H15.500Z"/>', // Êxodo: tábuas da Lei
  '<path fill-rule="evenodd" d="M2 21V5H6V8H10V5H14V8H18V5H22V21ZM9.500 21H14.500V16A2.500 2.500 0 0 0 9.500 16Z"/>',                                        // Conquista: muralha
  '<path d="M9 2H15V4H14V7C18 8.500 20 11 20 14C20 18 17 20 15 20.500V22H9V20.500C7 20 4 18 4 14C4 11 6 8.500 10 7V4H9Z"/>',                              // Juízes: cântaro
  '<path d="M3 18L1.500 7L7 11L12 4L17 11L22.500 7L21 18ZM3 19.500H21V22H3Z"/>',                                                                          // Reino unido: coroa
  '<path fill-rule="evenodd" d="M12 1C13 6 19 9 19 15A7 7 0 0 1 5 15C5 12 7 10.500 8 8C9 9.500 9.500 10 10 11C11 8 11 4 12 1ZM12 13C11 15 9.500 16 9.500 18A2.500 2.500 0 0 0 14.500 18C14.500 16 13 15 12 13Z"/>', // Reino dividido: fogo
  '<path fill-rule="evenodd" d="M2 22V3H7V6H17V3H22V22ZM8 22H16V14A4 4 0 0 0 8 14Z"/>',                                                                   // Exílio e retorno: porta da Babilônia
  '<path d="M10 2H14V8H20V12H14V22H10V12H4V8H10Z"/>',                                                                                                     // Vida de Jesus: cruz
  '<path fill-rule="evenodd" d="M1 12C5 5 13 4 18 10L23 6V18L18 14C13 20 5 19 1 12ZM6.500 10A1.300 1.300 0 1 0 6.500 12.600A1.300 1.300 0 0 0 6.500 10Z"/>', // Igreja primitiva: peixe
];
export const simbolo = (s, cls = '') => `<svg class="sim ${cls}" viewBox="0 0 24 24" aria-hidden="true">${SIMBOLOS[s]}</svg>`;

const ponto = (r, g) => [210 + r * Math.cos((g * Math.PI) / 180), 246 - r * Math.sin((g * Math.PI) / 180)].map((x) => Math.round(x * 10) / 10).join(' ');
/** O relógio de sol da capa: cada hora é uma parte da história, da Criação à igreja, e a sombra passa por elas. */
export function cena() {
  const setores = SIMBOLOS.map((d, i) => {
    const a = 180 - i * 18, b = a - 18, m = a - 9, [x, y] = ponto(124, m).split(' ');
    return `<path d="M${ponto(74, a)}L${ponto(158, a)}A158 158 0 0 1 ${ponto(158, b)}L${ponto(74, b)}A74 74 0 0 0 ${ponto(74, a)}Z" fill="${i % 2 ? '#EAD9B8' : '#DCC596'}"/><g transform="translate(${x - 14} ${y - 14}) scale(1.170)" fill="#23489E">${d}</g>`;
  }).join('');
  const riscos = Array.from({ length: 61 }, (_, i) => `M${ponto(162, i * 3)}L${ponto(i % 6 ? 168 : 174, i * 3)}`).join('');
  const tijolos = Array.from({ length: 13 }, (_, l) => `M-600 ${l * 20 + 6}H1020${Array.from({ length: 41 }, (_, c) => `M${-600 + c * 40 + (l % 2) * 20} ${l * 20 + 6}v20`).join('')}`).join('');
  return `<svg class="cena" viewBox="0 0 420 266" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Um relógio de sol com dez símbolos da história da Bíblia, do arco-íris de Noé ao peixe dos primeiros cristãos.">
    <path d="M-600-600H1020V266H-600Z" fill="#23489E"/><path d="${tijolos}" stroke="#1C3C86" stroke-width="2" fill="none"/>
    <circle cx="48" cy="52" r="21" fill="#FFFBF0"/><path d="${Array.from({ length: 12 }, (_, i) => { const p = (r) => `${Math.round((48 + r * Math.cos((i * Math.PI) / 6)) * 10) / 10} ${Math.round((52 + r * Math.sin((i * Math.PI) / 6)) * 10) / 10}`; return `M${p(27)}L${p(i % 2 ? 33 : 38)}`; }).join('')}" stroke="#FFFBF0" stroke-width="3.500" stroke-linecap="round"/>
    <path d="M32 246A178 178 0 0 1 388 246Z" fill="#FFFBF0"/><path d="${riscos}" stroke="#1D2C55" stroke-width="1.600"/>${setores}
    <path d="M136 246A74 74 0 0 1 284 246Z" fill="#FFFBF0"/>
    <path class="sombra" d="M210 246L203 240L210 94L217 240Z" fill="#1D2C55" opacity=".82"/>
    <path d="M178 246C178 226 192 214 210 214S242 226 242 246Z" fill="#23489E"/><path d="M203 246L210 176L217 246Z" fill="#FFFBF0"/><path d="M210 176L217 246H210Z" fill="#DCC596"/>
    <path d="M-600 246H1020V266H-600Z" fill="#DCC596"/><path d="M-600 246H1020V250H-600Z" fill="#FFFBF0"/></svg>`;
}
