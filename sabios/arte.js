// Desenhos de Sábios da Babilônia: a porta de Istar com bichos de sonho, as marcas das categorias e as das modalidades.
const AZUL = '#1747A6', FUNDO = '#0E2C69', JUNTA = '#2F63C4', OURO = '#F6B93B', OURO2 = '#C9821B', TURQ = '#63DCCB', TURQ2 = '#239C8E', BRANCO = '#FFFFFF';
const f1 = (n) => Math.round(n * 10) / 10;
/** Fileiras de tijolo dentro de um retângulo, só com as juntas. */
function tijolos(x, y, w, h, l = 26, a = 13) {
  let d = '';
  for (let r = 0; r * a <= h; r++) { const cy = f1(y + r * a); if (r) d += `M${x} ${cy}h${w}`; if ((r + 1) * a <= h + 1) for (let cx = x + (r % 2 ? l / 2 : l); cx < x + w; cx += l) d += `M${f1(cx)} ${cy}v${Math.min(a, y + h - cy)}`; }
  return `<path d="${d}" stroke="${JUNTA}" stroke-width="1.400" fill="none" opacity=".75"/>`;
}
/** Ameias em degraus, como as da Babilônia. */
const ameias = (x, y, w, n, cor = AZUL) => { const p = w / n; let d = ''; for (let i = 0; i < n; i++) { const a = x + i * p, g = p * 0.86, s = g / 5; d += `M${f1(a)} ${y + 1}v-9h${f1(s)}v-8h${f1(s)}v-8h${f1(s)}v8h${f1(s)}v8h${f1(s)}v9z`; } return `<path d="${d}" fill="${cor}"/>`; };
const faixa = (x, y, w) => { let d = ''; for (let cx = x + 7; cx < x + w - 3; cx += 14) d += `M${f1(cx - 5)} ${y + 8}l5-6 5 6z`; return `<path d="M${x} ${y}h${w}v10h${-w}z" fill="${OURO}"/><path d="${d}" fill="${FUNDO}"/>`; };

/** Leão de guarda-chuva. */
const LEAO = `<g><path d="M52 34V-8" stroke="${BRANCO}" stroke-width="3"/><path d="M14-4A38 32 0 0 1 90-4Q80-11 71-4 62-11 52-4 42-11 33-4 24-11 14-4Z" fill="${TURQ}"/><path d="M33-4Q36-26 52-36 40-36 27-26 16-16 14-4 24-11 33-4ZM71-4Q68-26 52-36 64-36 77-26 88-16 90-4 80-11 71-4Z" fill="${TURQ2}"/><path d="M52-36v-5" stroke="${BRANCO}" stroke-width="3" stroke-linecap="round"/>
<path d="M21 36C8 34 3 24 7 14" fill="none" stroke="${OURO}" stroke-width="4" stroke-linecap="round"/><circle cx="8" cy="11" r="5" fill="${OURO2}"/>
<path d="M66 44h10l4 26h8v5H73zM26 44h12l-7 26h7v5H23z" fill="${OURO2}"/><path d="M18 33C28 27 58 27 76 32L78 52C62 58 40 55 24 55Z" fill="${OURO}"/><path d="M20 46h13l4 24h7v5H28zM58 48h12l-2 22h8v5H58z" fill="${OURO}"/>
<path d="M84 8l7 4 7-1 3 7 6 4-1 7 3 7-5 5-1 7-7 1-5 5-7-3-7 2-4-6-7-2 0-7-5-5 3-7-2-7 6-4 2-7 7 0z" fill="${OURO2}"/><circle cx="92" cy="30" r="12" fill="${OURO}"/><path d="M99 28h9q4 0 3 5-2 7-12 7z" fill="${OURO}"/><path d="M107 28h5v4h-5z" fill="${FUNDO}"/><circle cx="96" cy="26" r="2" fill="${FUNDO}"/><path d="M101 36q5 1 9-1" stroke="${FUNDO}" stroke-width="1.600" fill="none"/><circle cx="85" cy="19" r="4.500" fill="${OURO}"/></g>`;
/** Galinha com coroa, de patins. */
const GALINHA = `<g><path d="M8 27C2 18 2 8 8 2c2 8 8 12 16 14L22 34z" fill="${BRANCO}"/><path d="M10 22C22 12 38 24 46 26 50 20 52 14 53 6 60-4 74 0 74 11 74 30 66 52 44 54 22 55 10 42 10 22Z" fill="${BRANCO}"/><path d="M22 30c8 12 22 12 28 2-1 14-24 18-28-2z" fill="${TURQ}"/>
<path d="M73 8l13 5-13 5z" fill="${OURO}"/><path d="M69 18q6 2 4 9-6-1-6-8z" fill="${OURO2}"/><circle cx="66" cy="9" r="2.300" fill="${FUNDO}"/><path d="M53-1l-2-13 7 6 5-9 5 9 7-5-3 12z" fill="${OURO}"/>
<path d="M36 53v12M50 52v13" stroke="${OURO}" stroke-width="4"/><path d="M29 64h15v6H27zM44 64h15v6H42z" fill="${TURQ}"/><g fill="${OURO}"><circle cx="31" cy="73" r="3.600"/><circle cx="40" cy="73" r="3.600"/><circle cx="47" cy="73" r="3.600"/><circle cx="56" cy="73" r="3.600"/></g></g>`;
/** Peixe de bicicleta. */
const PEIXE = `<g><g fill="none" stroke="${FUNDO}" stroke-width="3.600"><circle cx="15" cy="60" r="14"/><circle cx="67" cy="60" r="14"/><path d="M15 60L29 40H60L67 60M29 40L42 60H15M42 60L60 40M58 32L62 44M53 31H64M26 36H34" stroke-linecap="round" stroke-linejoin="round"/></g>
<path d="M14 18L0 8 3 20 0 33 14 25Z" fill="${TURQ2}"/><path d="M10 21C22 3 52 2 68 20 54 40 24 40 10 21Z" fill="${TURQ}"/><path d="M34 8Q38-4 48-3 46 4 47 9Z" fill="${TURQ2}"/><path d="M52 10Q46 21 52 32" fill="none" stroke="${TURQ2}" stroke-width="2.600"/><circle cx="59" cy="17" r="3" fill="${FUNDO}"/><path d="M61 25q4 0 5-3" fill="none" stroke="${FUNDO}" stroke-width="2"/><path d="M40 28Q46 34 55 33" fill="none" stroke="${TURQ2}" stroke-width="5" stroke-linecap="round"/><path d="M32 33L42 58M36 34L38 50" stroke="${TURQ2}" stroke-width="4" stroke-linecap="round"/></g>`;
const torre = (x) => `<path d="M${x} 84h118v240h-118z" fill="${AZUL}"/>${tijolos(x, 96, 118, 230)}${ameias(x + 1, 85, 118, 4)}${faixa(x, 86, 118)}${faixa(x, 226, 118)}`;
export function cena(caixa = '0 0 420 300') {
  return `<svg class="cena" viewBox="${caixa}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="Uma porta de tijolos azuis da Babilônia, com um leão de guarda-chuva, uma galinha de patins e um peixe de bicicleta."><path d="M-900-400H1320V320H-900Z" fill="${OURO}"/>
  <path d="M-900 142H1320V320H-900Z" fill="${FUNDO}"/>${ameias(-900, 143, 910, 26, FUNDO)}${ameias(410, 143, 910, 26, FUNDO)}
  <path d="M120 116h180v210H120z" fill="${AZUL}"/>${tijolos(120, 128, 180, 200)}${ameias(131, 117, 160, 5)}${faixa(120, 118, 180)}
  <path d="M152 330V214a58 58 0 0 1 116 0V330z" fill="${TURQ}"/><path d="M162 330V214a48 48 0 0 1 96 0V330z" fill="${BRANCO}"/>
  ${torre(8)}${torre(294)}
  <g transform="translate(14 148) scale(.92)">${LEAO}</g><g transform="translate(312 132) scale(1.080)">${GALINHA}</g><g transform="translate(168 192) scale(1.050)">${PEIXE}</g>
  <path d="M-900 274H1320V320H-900Z" fill="${AZUL}"/><path d="M162 274h96l14 46H148z" fill="${JUNTA}"/></svg>`;
}
export const ICONE = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 64 64"><rect width="64" height="64" rx="14" fill="${AZUL}"/><path d="M9 55V22h3v-5h3v-5h4v5h3v5h4v-5h3v-5h6v5h3v5h4v-5h3v-5h4v5h3v5h3v33z" fill="${OURO}"/><path d="M9 27h46v4H9z" fill="${AZUL}"/><path d="M20 55V46a12 12 0 0 1 24 0v9z" fill="${AZUL}"/><path d="M24 55V46a8 8 0 0 1 16 0v9z" fill="${TURQ}"/></svg>`;

// ---------- marcas das categorias ----------
const MARCAS = {
  animal: '<path d="M12 11.500c3.600 0 6.300 3.300 6.300 6 0 2.300-1.700 3.500-3.400 3.300-1.200-.1-1.900-.5-2.900-.5s-1.700.4-2.900.5c-1.700.2-3.400-1-3.400-3.300 0-2.700 2.700-6 6.300-6z"/><ellipse cx="4.700" cy="10.700" rx="2.100" ry="2.800"/><ellipse cx="9.200" cy="6" rx="2.200" ry="3.100"/><ellipse cx="14.800" cy="6" rx="2.200" ry="3.100"/><ellipse cx="19.300" cy="10.700" rx="2.100" ry="2.800"/>',
  objeto: '<path d="M8 2.500h8v3h-1.300c.2 1.300 1 2.200 2.200 3.200 1.500 1.300 2.300 2.900 2.300 4.900 0 3.400-2.200 6.200-4.700 7.900h-5c-2.500-1.700-4.700-4.500-4.700-7.900 0-2 .8-3.600 2.300-4.900 1.200-1 2-1.900 2.200-3.200H8zM7.200 12.300v2.200h9.600v-2.200z" fill-rule="evenodd"/>',
  lugar: '<path d="M9 3h6v4.500h3V12h3v4.500h2V21h-8v-4a3 3 0 0 0-6 0v4H1v-4.500h2V12h3V7.500h3z"/>',
  acao: '<path d="M14 1.500L4 13.500h6.500L8.500 22.500 20 9.500h-7.200z"/>',
  personagem: '<path d="M6.500 8.200L5.300 1.800l3.700 2.500L12 .8l3 3.500 3.700-2.500-1.200 6.400zM7 9.500h10a5 5 0 0 1-10 0zM2.500 22.500c0-4.300 3.600-6.700 9.500-6.700s9.500 2.400 9.500 6.700z"/>',
  traco: '<path d="M12 4.500c5 0 8.800 3.600 10.800 7.500-2 3.900-5.800 7.500-10.800 7.500S3.200 15.900 1.200 12C3.200 8.100 7 4.500 12 4.500zm0 2.700a4.800 4.800 0 1 0 0 9.600 4.800 4.800 0 0 0 0-9.600zm0 2.500a2.300 2.300 0 1 1 0 4.600 2.300 2.300 0 0 1 0-4.600z" fill-rule="evenodd"/>',
};
export const marca = (cat) => `<svg class="marca" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor">${MARCAS[cat]}</svg>`;

// ---------- marcas das modalidades ----------
const CORPO = '<circle cx="32" cy="12" r="7.500"/><path d="M24 23h16l2 19h-4v18h-5V44h-2v16h-5V42h-4z"/>';
const LAPIS = '<path d="M44 6l10 10-30 30-14 4 4-14zM40 14l6 6M12 44l4 4" stroke-linejoin="round"/>';
const BALAO = 'M10 8h44a4 4 0 0 1 4 4v28a4 4 0 0 1-4 4H32L20 56V44H10a4 4 0 0 1-4-4V12a4 4 0 0 1 4-4z';
const PERGUNTA = 'M26 20q0-7 7-7t7 6.500q0 4-4 6.500-3 2-3 5M33 36v.5';
const GLIFOS = {
  mimica: `<g fill="${BRANCO}">${CORPO}</g><path d="M25 26L9 14M39 26l16-12" stroke="${BRANCO}" stroke-width="5.500" stroke-linecap="round"/><path d="M4 24q-3-9 3-17M60 24q3-9-3-17" fill="none" stroke="${TURQ}" stroke-width="3.500" stroke-linecap="round"/>`,
  mimica2: `<g fill="${BRANCO}">${CORPO}</g><path d="M25 26q-9 6-5 15M39 26q9 6 5 15" fill="none" stroke="${BRANCO}" stroke-width="5.500" stroke-linecap="round"/><path d="M6 32l10 10m0-10L6 42M48 32l10 10m0-10L48 42" stroke="${TURQ}" stroke-width="3.500" stroke-linecap="round"/>`,
  desenho: `<g fill="${OURO}" stroke="${FUNDO}" stroke-width="2.500">${LAPIS}</g><path d="M8 58q9-7 16 0t16 0 16 0" fill="none" stroke="${TURQ}" stroke-width="3.500" stroke-linecap="round"/>`,
  desenho2: `<g fill="${OURO}" stroke="${FUNDO}" stroke-width="2.500" transform="translate(6 -2) scale(.86)">${LAPIS}</g><path d="M10 48q22 16 44 0M14 52l-5 6M25 57l-2 6M39 57l2 6M50 52l5 6" fill="none" stroke="${TURQ}" stroke-width="3.500" stroke-linecap="round"/>`,
  perguntas: `<path d="${BALAO}" fill="${BRANCO}"/><path d="${PERGUNTA}" fill="none" stroke="${AZUL}" stroke-width="5" stroke-linecap="round"/>`,
  perguntas2: `<path d="${BALAO}" fill="${TURQ}"/><path d="${PERGUNTA}" transform="rotate(180 32.500 26)" fill="none" stroke="${FUNDO}" stroke-width="5" stroke-linecap="round"/>`,
  pistas: `<path d="M5 6h24v16H19l-6 6v-6H5z" fill="${BRANCO}"/><path d="M35 14h24v16H49l-6 6v-6h-8z" fill="${OURO}"/><path d="M12 36h24v16H26l-6 6v-6h-8z" fill="${TURQ}"/>`,
};
export const glifo = (id) => `<svg class="glifo" viewBox="0 0 64 64" aria-hidden="true">${GLIFOS[id]}</svg>`;
