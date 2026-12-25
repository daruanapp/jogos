// Desenhos de O Sonho do Rei: a estátua de treze peças, a cena da capa e os símbolos dos grupos.
const T = '#1D2730', COR = { barro: ['#C4532A', '#9C3B18'], ferro: ['#5B6B79', '#3F4D59'], bronze: ['#B8763A', '#8E5424'], prata: ['#C3CFD8', '#94A5B2'], ouro: ['#E5B02E', '#B98512'] };
const espelho = (s) => `<g transform="translate(200 0) scale(-1 1)">${s}</g>`;
const p = (d, f, extra = '') => `<path d="${d}" fill="${f}" ${extra}/>`;
const risco = (d, w = 2.5, extra = '') => `<path d="${d}" fill="none" stroke="${T}" stroke-width="${w}" ${extra}/>`;
const contorno = `stroke="${T}" stroke-width="3.5"`;

const PE = 'M54 394V382Q56 368 70 366H93V394Z', CANELA = 'M63 366 60 322Q59 306 64 298H92Q95 330 92 366Z';
const COXA = 'M61 298Q56 280 60 262H95V298Z', SAIA = 'M52 270 60 222H140L148 270Q100 282 52 270Z', CINTO = 'M57 206Q100 198 143 206V224Q100 216 57 224Z', VENTRE = 'M62 206 58 168H142L138 206Q100 198 62 206Z';
const BRACO = 'M56 112Q36 114 33 138L30 196Q29 212 42 213 54 213 55 198L60 150Z', PEITO = 'M50 116Q74 100 100 102 126 100 150 116L142 170Q100 180 58 170Z';
const ROSTO = 'M74 50H126V84Q128 118 122 140 100 150 78 140 72 118 74 84Z', COROA = 'M70 54 76 18Q100 2 124 18L130 54Q100 44 70 54Z';
// Cada peça: metal, contorno cheio e detalhes. A ordem é a de montar, dos pés à cabeça.
const PECAS = [
  ['barro', PE, (c) => p('M80 366H93V394H76Z', c[1]) + p('M70 366l-4 14 8 14h5l-6-15 5-13z', COR.ferro[0]) + risco('M62 394v-8M70 394v-7M78 394v-7M86 394v-8', 2)],
  ['barro', PE, (c) => p('M54 394V382Q56 372 62 369V394Z', c[1]) + p('M82 366l5 13-6 15h5l6-16-4-12z', COR.ferro[0]) + risco('M62 394v-8M70 394v-7M78 394v-7M86 394v-8', 2), 1],
  ['ferro', CANELA, (c) => p('M82 298H92Q95 330 92 366H80Q84 330 82 298Z', c[1]) + risco('M68 306Q78 312 88 306M68 356h19', 2.5)],
  ['ferro', CANELA, (c) => p('M63 366 60 322Q59 306 64 298H71Q68 330 72 366Z', c[1]) + risco('M68 306Q78 312 88 306M68 356h19', 2.5), 1],
  ['ferro', [COXA, 1], (c) => p('M84 262H95V298H84Z', c[1]) + espelho(p('M61 298Q56 280 60 262H69V298Z', c[1]))],
  ['bronze', SAIA, (c) => p('M118 222H140L148 270Q134 274 122 275Z', c[1]) + risco('M56 256Q100 268 144 256', 2.5) + risco('M64 262v10M76 265v10M88 266v11M100 267v11M112 266v11M124 265v10M136 262v10', 2.2) + risco('M82 226l-6 30M118 226l6 30', 2.2)],
  ['bronze', CINTO, (c) => p('M120 203Q134 204 143 206V224Q134 221 120 219Z', c[1]) + `<circle cx="100" cy="211" r="8" fill="${COR.ouro[0]}" stroke="${T}" stroke-width="2.5"/>` + risco('M66 208v12M78 206v12M122 206v12M134 208v12', 2.2)],
  ['bronze', VENTRE, (c) => p('M122 168H142L138 206Q130 203 120 203Z', c[1]) + risco('M78 184q8 5 16 0M106 184q8 5 16 0M100 176v20', 2.2)],
  ['prata', BRACO, (c) => p('M48 114Q56 112 56 112L60 150 55 198Q54 213 43 213 50 170 48 114Z', c[1]) + risco('M35 150q12 5 23 0M33 160q12 5 24 0M33 190q11 5 22 0', 2.5) + risco('M37 212v-9M44 213v-9', 2)],
  ['prata', BRACO, (c) => p('M56 112Q36 114 33 138L30 196Q29 210 38 212 40 170 47 130Z', c[1]) + risco('M35 150q12 5 23 0M33 160q12 5 24 0M33 190q11 5 22 0', 2.5) + risco('M37 212v-9M44 213v-9', 2), 1],
  ['prata', PEITO, (c) => p('M124 103Q140 108 150 116L142 170Q134 174 122 175Z', c[1]) + risco('M66 126Q84 146 100 146 116 146 134 126', 2.5) + `<g fill="${COR.ouro[0]}" stroke="${T}" stroke-width="2"><circle cx="78" cy="141" r="5"/><circle cx="100" cy="150" r="6.5"/><circle cx="122" cy="141" r="5"/></g>`],
  ['ouro', ROSTO, (c) => p('M112 50H126V84Q128 118 122 140 116 144 108 145Q116 100 112 50Z', c[1]) + risco('M77 92Q88 100 100 98 112 100 123 92M77 104h46M78 116h44M79 128h42', 2.2) + risco('M86 98v46M100 98v49M114 98v46', 2) + `<path d="M80 66Q87 60 94 66 87 72 80 66ZM106 66Q113 60 120 66 113 72 106 66Z" fill="#FFF8E4" stroke="${T}" stroke-width="2.2"/><circle cx="87" cy="66" r="2.6" fill="${T}"/><circle cx="113" cy="66" r="2.6" fill="${T}"/>` + risco('M78 58Q87 53 96 58M104 58Q113 53 122 58', 3) + risco('M100 66v14q-5 3-7 0M91 90q9 4 18 0', 2.4)],
  ['ouro', COROA, (c) => p('M112 9Q120 13 124 18L130 54Q124 50 114 48Z', c[1]) + risco('M72 42Q100 32 128 42M74 31Q100 21 126 31', 2.5) + risco('M100 6v24M88 10l2 16M112 10l-2 16', 2.2)],
];
const forma = (f) => (Array.isArray(f) ? [f[0], true] : [f, false]);
/** A estátua com as n primeiras peças prontas. nova: quantas das últimas entram com movimento. */
export function estatua(n, { nova = 0, rotulo = '' } = {}) {
  return `<svg class="estatua" viewBox="22 0 156 398" ${rotulo ? `role="img" aria-label="${rotulo}"` : 'aria-hidden="true"'}>${PECAS.map(([m, f, det, vira], i) => {
    const [d, dois] = forma(f), pronta = i < n, c = COR[m], cheio = pronta ? `fill="${c[0]}"` : 'class="falta"';
    const corpo = `<path d="${d}" ${cheio}/>${dois ? espelho(`<path d="${d}" ${cheio}/>`) : ''}${pronta ? det(c) : ''}${pronta ? `<path d="${d}" fill="none" ${contorno}/>${dois ? espelho(`<path d="${d}" fill="none" ${contorno}/>`) : ''}` : ''}`;
    return `<g class="peca ${pronta && i >= n - nova ? 'nova' : ''}" style="--i:${i - (n - nova)}">${vira ? espelho(corpo) : corpo}</g>`;
  }).join('')}</svg>`;
}
/** Só a cabeça ou outra faixa, para o ícone. */
export const faixa = (vb) => estatua(13).replace(/viewBox="[^"]*"/, `viewBox="${vb}"`);

export const LEAO = `<svg class="simbolo" viewBox="0 0 48 48" aria-hidden="true"><path d="M24 3l6 4 7-1 2 7 6 4-2 7 2 7-6 4-2 7-7-1-6 4-6-4-7 1-2-7-6-4 2-7-2-7 6-4 2-7 7 1z" fill="currentColor"/><path d="M14 18q10-7 20 0l1 9q-3 10-11 11-8-1-11-11z" fill="var(--fundo)"/><path d="M17 22h5M26 22h5M20 28h8l-4 4zM24 32v2M18 35q6 3 12 0" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linejoin="round"/></svg>`;
export const TOURO = `<svg class="simbolo" viewBox="0 0 48 48" aria-hidden="true"><path d="M3 4q-2 15 13 17l3-4h10l3 4Q47 19 45 4q-4 9-13 9H16Q7 13 3 4z" fill="currentColor"/><path d="M3 24l10-2 3-5h16l3 5 10 2-9 5-2 7q3 4-1 7-9 5-18 0-4-3-1-7l-2-7z" fill="currentColor"/><path d="M17 26l4 2M31 26l-4 2" fill="none" stroke="var(--fundo)" stroke-width="3" stroke-linecap="round"/><path d="M19 38h2M27 38h2" stroke="var(--fundo)" stroke-width="3.600" stroke-linecap="round"/></svg>`;
export const SIMBOLOS = [LEAO, TOURO];

/** O rei sentado na cama, no susto, e o sonho que ele não conta a ninguém. */
export function cena(cls = 'cena') {
  const F = '#33414D', F2 = '#2A3640', F3 = '#3E4E5B';
  const tijolos = Array.from({ length: 12 }, (_, y) => `<path d="M${(y % 2) * 28 - 870} ${y * 30 - 82}H1300" stroke="${F2}" stroke-width="3" stroke-dasharray="34 22"/>`).join('');
  const coluna = (x) => `<g transform="translate(${x} 0)"><path d="M-17-60h34v330h-34z" fill="#8FA1AE"/><path d="M6-60h11v330H6z" fill="#74879A"/><path d="M-9-60v330M-1-60v330" stroke="#74879A" stroke-width="3"/><path d="M-24 262h48v22h-48z" fill="#C3CFD8"/><path d="M4 262h20v22H4z" fill="#94A5B2"/></g>`;
  const nuvem = 'M136 214C98 220 84 186 104 166 78 150 86 110 116 108 110 72 150 52 176 68 190 36 242 36 256 66 290 52 322 80 312 112 344 122 342 164 312 172 320 204 284 222 258 206 236 228 188 230 172 210 162 218 148 220 136 214Z';
  return `<svg class="${cls}" viewBox="0 0 420 330" preserveAspectRatio="xMidYMax meet" aria-hidden="true">
    <path d="M-900-400H1320V340H-900Z" fill="${F}"/>${tijolos}<path d="M-900 284H1320V400H-900Z" fill="${F2}"/>
    ${coluna(38)}${coluna(382)}
    <path d="${nuvem}" fill="#EEF2F4"/><path d="M258 206C284 222 320 204 312 172 342 164 344 122 312 112 318 90 306 72 288 66 306 100 296 120 296 130 318 148 302 166 290 172 292 196 262 206 258 206Z" fill="#CBD5DC"/>
    <circle cx="262" cy="230" r="10" fill="#EEF2F4"/><circle cx="270" cy="250" r="6" fill="#EEF2F4"/>
    <g transform="translate(180 48) scale(.4)">${estatua(13).replace(/<svg[^>]*>|<\/svg>/g, '')}</g>
    <path d="M188 206H252" stroke="#94A5B2" stroke-width="4" stroke-linecap="round"/>
    <g stroke="${T}" stroke-width="3" stroke-linejoin="round">
      <path d="M92 246q-10-26 6-40 14 14 10 40z" fill="#E5B02E"/><path d="M92 246h18v66H92z" fill="#B98512"/>
      <path d="M108 262h28q14-8 26 0h166v46H108z" fill="#9C3B18"/>
      <path d="M112 262q-4-26 22-28 26 2 24 28z" fill="#F7F9FA"/>
      <path d="M216 300q-4-36 20-44l34 0q26 8 24 44z" fill="#C3CFD8"/>
      <path d="M150 300q30-26 84-24 60-6 100 24l4 14H146z" fill="#C4532A"/>
      <path d="M150 300q40-14 90-13 56-3 94 13" fill="none"/>
      <path d="M322 312v-52q0-14 12-14t12 14v52z" fill="#B98512"/><circle cx="334" cy="240" r="10" fill="#E5B02E"/>
    </g>
    <g fill="#E5B02E"><path d="M176 299l5 6-5 6-5-6zM206 293l5 6-5 6-5-6zM238 291l5 6-5 6-5-6zM270 291l5 6-5 6-5-6zM302 295l5 6-5 6-5-6z"/></g>
    <g transform="translate(255 252)" stroke="${T}" stroke-width="3" stroke-linejoin="round">
      <path d="M-25-14q-2-26 25-28 27 2 25 28-6 10-6 22h-38q0-12-6-22z" fill="#1D2730"/>
      <path d="M-16-12q0-17 16-17t16 17v14H-16z" fill="#B98058"/>
      <path d="M-17-6q3 6 9 4 4-4 8-4t8 4q6 2 9-4 5 22-3 32-14 9-28 0-8-10-3-32z" fill="#1D2730"/>
      <g stroke-width="2" ><circle cx="-7" cy="-13" r="5" fill="#FFF8E4"/><circle cx="7" cy="-13" r="5" fill="#FFF8E4"/></g>
      <circle cx="-7" cy="-14" r="1.900" fill="${T}" stroke="none"/><circle cx="7" cy="-14" r="1.900" fill="${T}" stroke="none"/>
      <path d="M-13-22q5-5 10-2M3-24q5-3 10 2" fill="none" stroke-width="2.600"/><ellipse cy="4" rx="4" ry="4.500" fill="#7A2A1A" stroke-width="2"/>
      <path d="M-9 13q9 4 18 0M-8 20q8 4 16 0" fill="none" stroke="#5B6B79" stroke-width="2"/>
      <path d="M-24-24q24-12 48 0l-2-9q-22-10-44 0z" fill="#E5B02E" stroke-width="2.500"/>
      <path d="M-40 40q-4-12 6-14 8 0 8 12zM40 40q4-12-6-14-8 0-8 12z" fill="#B98058"/>
    </g></svg>`;
}
