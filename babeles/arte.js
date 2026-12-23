// Desenhos de Babelês, todos feitos em SVG.
import { CAMADAS, CONSTRUCOES } from './regras.js';

const FORMAS = {
  'mat-0': '<path d="M5 22L15 13H43L33 22Z" fill="#F0A581"/><path d="M5 22H33V37H5Z" fill="#D9764A"/><path d="M33 22L43 13V28L33 37Z" fill="#9E4223"/><path d="M10 27H22M16 32H28" stroke="#9E4223" stroke-width="2"/>',
  'mat-1': '<path d="M11 17C5 27 9 43 24 43S43 27 37 17Z" fill="#E3D0AC"/><path d="M11 17C5 27 9 43 24 43C15 40 13 27 17 17Z" fill="#B89F78"/><ellipse cx="24" cy="16" rx="14" ry="6" fill="#120B08" stroke="#E3D0AC" stroke-width="2.500"/><path d="M25 19V31A3 3 0 0 0 31 31V26A2.500 2.500 0 0 1 36 26V18Z" fill="#120B08"/>',
  'mat-2': '<path d="M24 46L11 23H37Z" fill="#3FA39B"/><path d="M24 46L24 23H37Z" fill="#2B7C77"/><path d="M21 24V18H27V24Z" fill="#CFE9E4"/><rect x="18.500" y="3" width="11" height="16" rx="5" fill="#C79A5B"/><path d="M24 3H24.500A5 5 0 0 1 29.500 8V14A5 5 0 0 1 24.500 19H24Z" fill="#96703A"/>',
  'mat-3': '<path d="M14 8H40A6 6 0 0 1 40 21H14Z" fill="#A87B40"/><circle cx="14" cy="14.500" r="6.500" fill="#EBCB95"/><circle cx="14" cy="14.500" r="2.800" fill="none" stroke="#A87B40" stroke-width="1.600"/><path d="M10 27H37A7 7 0 0 1 37 41H10Z" fill="#C79A5B"/><path d="M20 32H36M24 36.500H38" stroke="#96703A" stroke-width="1.800"/><circle cx="10" cy="34" r="7" fill="#F3DCB4"/><circle cx="10" cy="34" r="3.200" fill="none" stroke="#A87B40" stroke-width="1.700"/>',
  // ordens: uma cor só, a do texto
  'ord-0': '<path d="M4 36H44V44H4ZM4 25H14V33H4ZM34 25H44V33H34Z"/><path d="M24 3L35 16H28V32H20V16H13Z"/>',
  'ord-1': '<path d="M6 25H42L38 43A3 3 0 0 1 35 45H13A3 3 0 0 1 10 43Z"/><path d="M24 22L14 11H20.500V3H27.500V11H34Z"/>',
  'ord-2': '<path d="M20 45V30L10 20L6 24V8H22L17 13L24 20L31 13L26 8H42V24L38 20L28 30V45Z"/>',
  'ord-3': '<path fill-rule="evenodd" d="M2 24C8 13 15 8 24 8S40 13 46 24C40 35 33 40 24 40S8 35 2 24ZM24 14A10 10 0 1 0 24 34A10 10 0 0 0 24 14Z"/><circle cx="24" cy="24" r="5"/>',
  // detalhes das construções
  estatua: '<path d="M14 44H34V48H14Z" fill="#2B1D16"/><path d="M17 44L19.500 24H28.500L31 44Z" fill="#F1DDBB"/><path d="M19 28H29L29.500 32H18.500ZM18 38H30L30.400 41H17.600Z" fill="#3FA39B"/><path d="M19 12H29V20A5 7 0 0 1 19 20Z" fill="#F1DDBB"/><path d="M19.500 18H28.500V23A4.500 5 0 0 1 19.500 23Z" fill="#2B1D16"/><path d="M18 12L21 4H27L30 12Z" fill="#3FA39B"/>',
  relevo: `<circle cx="24" cy="26" r="20" fill="#2B1D16"/>${[0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<path transform="rotate(${a} 24 26)" d="M24 22C20 16 21 11 24 8C27 11 28 16 24 22Z" fill="${a % 90 ? '#3FA39B' : '#F1DDBB'}"/>`).join('')}<circle cx="24" cy="26" r="4" fill="#F1DDBB"/>`,
  porta: '<path d="M6 48V24A18 18 0 0 1 42 24V48Z" fill="#3FA39B"/><path d="M11 48V25A13 13 0 0 1 37 25V48Z" fill="#6B4526"/><path d="M24 12V48" stroke="#2B1D16" stroke-width="2"/><path d="M11 30H37M11 40H37" stroke="#2B1D16" stroke-width="2.500"/><circle cx="21" cy="35" r="1.800" fill="#F1DDBB"/><circle cx="27" cy="35" r="1.800" fill="#F1DDBB"/>',
  escada: '<path d="M6 48V24A18 18 0 0 1 42 24V48Z" fill="#2B1D16"/><path d="M8 42H40V48H8ZM12 35.500H36V41H12ZM16 29H32V34.500H16ZM19.500 22.500H28.500V28H19.500Z" fill="#F1DDBB"/>',
  fechada: '<rect x="4" y="4" width="40" height="40" rx="5" fill="#8C6E5B"/><path d="M4 17H44M4 31H44M17 4V17M31 17V31M17 31V44" stroke="#5B4335" stroke-width="2.500"/>',
  ideia: '<rect x="7" y="4" width="27" height="38" rx="4" fill="#5B4335"/><rect x="13" y="7" width="27" height="38" rx="4" fill="#3FA39B"/><path d="M20 18L26 21L20 24ZM29 18L35 21L29 24ZM20 29L26 32L20 35Z" fill="#CFE9E4"/>',
};
export const definicoes = () => `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>${Object.entries(FORMAS).map(([k, v]) => `<symbol id="d-${k}" viewBox="0 0 48 48">${v}</symbol>`).join('')}</defs></svg>`;
export const icone = (id, cls = '') => `<svg class="ic ${cls}" viewBox="0 0 48 48" aria-hidden="true"><use href="#d-${id}"/></svg>`;

const BARRO = ['#BF5630', '#D9764A', '#AD4B28'];
/** Um bloco da torre, com a arte da construção no meio. */
function bloco(x, y, w, h, c, i, novo) {
  const f = BARRO[i % 3], a = h - 6;
  return `<g class="${novo ? 'cai' : ''}"><rect x="${x + 1}" y="${y + 1}" width="${w - 2}" height="${h - 2}" rx="2.500" fill="${f}"/><path d="M${x + 3} ${y + h / 3}H${x + w - 3}M${x + 3} ${y + (2 * h) / 3}H${x + w - 3}M${x + 10} ${y + 2}V${y + h / 3}M${x + w - 10} ${y + 2}V${y + h / 3}M${x + 6} ${y + h / 3}V${y + (2 * h) / 3}M${x + w - 6} ${y + h / 3}V${y + (2 * h) / 3}M${x + 10} ${y + (2 * h) / 3}V${y + h - 2}M${x + w - 10} ${y + (2 * h) / 3}V${y + h - 2}" stroke="#2B1D16" stroke-width="1.500" opacity=".35"/><use href="#d-${CONSTRUCOES[c].arte}" x="${x + (w - a) / 2}" y="${y + 3}" width="${a}" height="${a}"/></g>`;
}
/** A torre em obra. montes: quantas ideias restam ao lado de cada camada. */
export function torre({ camadas, montes, atual = -1, monte = -1, nova = null, rotulo }) {
  const L = 380, w = 62, h = 48, chao = 222, cx = 230;
  let s = `<svg class="torre" viewBox="0 0 ${L} 236" role="img" aria-label="${rotulo}"><circle cx="336" cy="44" r="22" fill="#C79A5B" opacity=".9"/><path d="M0 ${chao}H${L}V236H0Z" fill="#5B3A28"/>`;
  CAMADAS.forEach((n, l) => {
    const y = chao - (l + 1) * h, x0 = cx - (n * w) / 2, viva = l === atual;
    for (let i = 0; i < n; i++) {
      const c = camadas[l][i];
      s += c === undefined ? `<rect x="${x0 + i * w + 2.500}" y="${y + 2.500}" width="${w - 5}" height="${h - 5}" rx="2.500" fill="none" stroke="${viva ? '#6FC4BC' : '#8C6E5B'}" stroke-width="${viva ? 2.500 : 1.500}" stroke-dasharray="5 4"/>` : bloco(x0 + i * w, y, w, h, c, i + l * 2, nova && nova[0] === l && nova[1] === i);
    }
    const m = montes[l], pega = l === monte, meio = y + h / 2;
    s += `<g ${m ? '' : 'opacity=".4"'}><path d="M78 ${meio}H${x0 - 5}" stroke="${pega ? '#6FC4BC' : '#8C6E5B'}" stroke-width="${pega ? 2.500 : 1.500}" stroke-dasharray="2 5"/><use href="#d-ideia" x="8" y="${meio - 18}" width="36" height="36"/><text x="50" y="${meio + 8}" class="qtd ${pega ? 'pega' : ''}">${m}</text></g>`;
  });
  return `${s}</svg>`;
}
/** Ilustração da abertura e do menu. */
export function cena() {
  const w = 52, h = 40, y0 = 268, obra = [[12, 4, 8, 13], [6, 0, 14], [9, 2], []], cx = 200;
  let s = '<svg class="cena" viewBox="0 0 400 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true"><rect width="400" height="320" fill="#3D2A20"/><circle cx="200" cy="150" r="118" fill="#5B3A28"/><circle cx="200" cy="150" r="92" fill="#8A4A2C"/><circle cx="200" cy="150" r="66" fill="#C79A5B"/><path d="M0 252C70 232 130 246 200 240S330 236 400 250V320H0Z" fill="#5B3A28"/>';
  obra.forEach((l, k) => { const n = CAMADAS[k], x0 = cx - (n * w) / 2, y = y0 - (k + 1) * h; for (let i = 0; i < n; i++) s += l[i] === undefined ? `<rect x="${x0 + i * w + 2}" y="${y + 2}" width="${w - 4}" height="${h - 4}" rx="2" fill="none" stroke="#F1DDBB" stroke-width="1.800" stroke-dasharray="5 4"/>` : bloco(x0 + i * w, y, w, h, l[i], i + k * 2); });
  const gente = (x, t, r, c) => `<g transform="translate(${x} 300) scale(${t})"><path d="M-15 0C-15-24-10-34 0-34S15-24 15 0Z" fill="${r}"/><path d="M-15-8H15L15 0H-15Z" fill="#2B1D16" opacity=".35"/><circle cy="-43" r="10" fill="${c}"/><path d="M-10-45A10 10 0 0 1 10-45Z" fill="#2B1D16"/></g>`;
  const fala = (x, y, l, t, d) => `<g><path d="M${x} ${y}h${l}a8 8 0 0 1 8 8v18a8 8 0 0 1-8 8h${-(l - (d + 14))}l-7 12l-7-12h${-d}a8 8 0 0 1-8-8v-18a8 8 0 0 1 8-8z" fill="#F1DDBB"/><text x="${x + l / 2}" y="${y + 24}" class="fala">${t}</text></g>`;
  return `${s}<path d="M0 270C90 262 310 262 400 270V320H0Z" fill="#2B1D16"/>${gente(66, 1.05, '#3FA39B', '#8A5A3C')}${gente(330, 1.1, '#D9764A', '#6B4327')}${gente(118, .85, '#C79A5B', '#A8714A')}${gente(284, .85, '#CFE9E4', '#8A5A3C')}${fala(30, 186, 66, 'GIDÔ?', 28)}${fala(296, 176, 78, 'TUBÁ!', 24)}</svg>`;
}
