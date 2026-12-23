// Ilustrações do jogo, desenhadas em SVG. Cada carta é um campo de cor com um objeto.
const CAMELO_CORPO = 'M8 37C8 31 12 28.500 17 28C20 21.500 24 17 28.500 17C33 17 36.500 22 39.500 27C42.500 28.800 45 27.500 46 24L48 16.500C48.600 13.800 50.500 12 53.500 12L54.500 9.800L56 12.300C59.500 12.800 62 14.500 62 16.600C62 18.400 60 19 57.500 18.900L54 19.300C53.400 25.500 51.500 32.500 46.500 36.200L46 41L45.600 55H42.600L41.800 42.500L40 39.200C34 41 27 41 21.500 39.300L20 43.500L19.600 55H16.600L15.900 43.500L13 39.500C12 38.700 11.300 37.800 11 36.800C10.700 39 10.300 41.500 9 44.500L7.600 44C8.200 41.500 8 39.500 8 37Z';
const PERNAS_TRAS = 'M23 39L25.500 44L25.200 55H22.400L22 45L19 40ZM38 39.500L38.800 45L38.400 55H35.600L35.500 45.500L34 40Z';

export const COR = {
  pedras: ['#1FA79A', '#04302C'], ouro: ['#F0B429', '#4A2C00'], prata: ['#C9D0D8', '#2B3440'],
  tecidos: ['#E0588F', '#430A22'], especiarias: ['#E8683A', '#451400'], cedro: ['#A9703F', '#2B1503'],
  camelo: ['#F6DDB2', '#4A2412'],
};

const DESENHO = {
  pedras: `
    <path d="M32 55L9 27L18 13H46L55 27Z" fill="#D9FFF7"/><path d="M9 27H55L32 55Z" fill="#7FE3D3"/>
    <path d="M23 27L32 13L41 27L32 55Z" fill="#B4F5E9"/><path d="M41 27H55L32 55Z" fill="#46BFAF"/><path d="M41 27L46 13L55 27Z" fill="#9BEBDD"/>
    <path d="M9 27L18 13L23 27Z" fill="#F4FFFC"/>
    <path d="M12 57L5 49L8 44H16L19 49Z" fill="#E2375B"/><path d="M5 49H19L12 57Z" fill="#A81A3D"/>
    <path d="M53 58L45 49L48.500 43H57.500L61 49Z" fill="#FFD25A"/><path d="M45 49H61L53 58Z" fill="#E09A1B"/>`,
  ouro: `
    <path d="M20 14H42L47 27H15Z" fill="#FFF6CF"/><path d="M15 27H47V33H15Z" fill="#C67F0C"/>
    <path d="M8 35H27L31 47H4Z" fill="#FFF0B0"/><path d="M4 47H31V54H4Z" fill="#A9680A"/>
    <path d="M37 35H56L60 47H33Z" fill="#FFF0B0"/><path d="M33 47H60V54H33Z" fill="#A9680A"/>
    <path d="M23 18H39L41 23H21Z" fill="#FFD95E"/><path d="M11 38.500H24.500L26.500 43.500H9Z" fill="#FFD95E"/><path d="M40 38.500H53.500L55.500 43.500H38Z" fill="#FFD95E"/>`,
  prata: `
    <path d="M44 20C56 18 57 34 44 38" fill="none" stroke="#6C7988" stroke-width="4" stroke-linecap="round"/>
    <path d="M22 10H40L43 15C43 17 41 18 40 18L39 22C46 27 48 33 46 40C44 46 39 49 36 50H26C22 49 17 46 16 40C14 33 16 27 23 22L22 18L13 13Z" fill="#F9FCFF"/>
    <path d="M36 18L36 22C41 27 42 35 40 41C38 46 35 49 32 50H36C39 49 44 46 46 40C48 33 46 27 39 22L40 18Z" fill="#9FACBA"/>
    <path d="M22 50H40L44 56H18Z" fill="#75828F"/><path d="M15.500 32H46.700V36H15.500Z" fill="#7A2B73"/><path d="M22 18H40V21H22Z" fill="#B7C2CD"/>`,
  tecidos: `
    <path d="M10 12H46C52 12 55 15 55 19.500C55 24 52 27 46 27H10Z" fill="#8E1F52"/><path d="M10 12H40V27H10Z" fill="#FFD9E6"/>
    <path d="M16 12H20V27H16ZM26 12H30V27H26Z" fill="#F0B429"/><circle cx="46" cy="19.500" r="7.500" fill="#B63A70"/><path d="M46 19.500m-4 0a4 4 0 1 1 4 4" fill="none" stroke="#FFD9E6" stroke-width="1.800"/>
    <path d="M6 28H42C48 28 51 31.500 51 36C51 40.500 48 44 42 44H6Z" fill="#43123F"/><path d="M12 28H15V44H12ZM19 28H27V44H19ZM31 28H34V44H31Z" fill="#8A3FA0"/>
    <circle cx="42" cy="36" r="8" fill="#6A2A6A"/><path d="M42 36m-4.300 0a4.300 4.300 0 1 1 4.300 4.300" fill="none" stroke="#E9C3F2" stroke-width="1.800"/>
    <path d="M14 45H50C55 45 58 47.500 58 51.500C58 55.500 55 58 50 58H14Z" fill="#FBEBDD"/><path d="M20 45H24V58H20ZM34 45H38V58H34Z" fill="#1FA79A"/>
    <circle cx="51.500" cy="51.500" r="6.500" fill="#E6CDB8"/><path d="M51.500 51.500m-3.300 0a3.300 3.300 0 1 1 3.300 3.300" fill="none" stroke="#8E1F52" stroke-width="1.600"/>`,
  especiarias: `
    <path d="M32 7C38 15 46 23 50 32H14C18 23 26 15 32 7Z" fill="#FFC23D"/><path d="M32 7C38 15 46 23 50 32H36C37 22 35 14 32 7Z" fill="#E8930F"/>
    <path d="M12 32H52C60 40 60 57 48 58H16C4 57 4 40 12 32Z" fill="#FFE9CB"/><path d="M42 32H52C60 40 60 57 48 58H38C49 52 48 40 42 32Z" fill="#E0B27E"/>
    <path d="M9 29C16 26 48 26 55 29C58 31 57 36 54 36C44 33 20 33 10 36C7 36 6 31 9 29Z" fill="#B97838"/>
    <path d="M26 40C31 42 33 47 26 54C19 47 21 42 26 40Z" fill="#B3341A"/><path d="M26 42V55" stroke="#FFE9CB" stroke-width="1.600"/>`,
  cedro: `
    <path d="M20 9H50L59 18L50 27H20Z" fill="#6E3E19"/><circle cx="20" cy="18" r="10" fill="#F0C895"/><circle cx="20" cy="18" r="6.300" fill="none" stroke="#A9703F" stroke-width="2"/><circle cx="20" cy="18" r="2" fill="#A9703F"/>
    <path d="M28 14H49M31 20H52" stroke="#91592B" stroke-width="2" stroke-linecap="round"/>
    <circle cx="17" cy="42" r="13" fill="#5A3113"/><circle cx="17" cy="42" r="10.500" fill="#F0C895"/><circle cx="17" cy="42" r="6.500" fill="none" stroke="#A9703F" stroke-width="2"/><circle cx="17" cy="42" r="2.300" fill="#A9703F"/>
    <circle cx="45" cy="42" r="13" fill="#5A3113"/><circle cx="45" cy="42" r="10.500" fill="#FAD9AC"/><circle cx="45" cy="42" r="6.500" fill="none" stroke="#A9703F" stroke-width="2"/><circle cx="45" cy="42" r="2.300" fill="#A9703F"/>`,
  camelo: `
    <path d="${PERNAS_TRAS}" fill="#6B351B"/><path d="${CAMELO_CORPO}" fill="#9A5429"/>
    <path d="M20 26C22 20 25 17 28.500 17C32 17 35 20.500 37 25L38 34C32 36.500 25 36.500 19.500 34Z" fill="#7A2B73"/><path d="M19.500 34C25 36.500 32 36.500 38 34L38.200 37C32 39.500 25 39.500 19.300 37Z" fill="#F0B429"/>
    <path d="M26 17.200H31L33 36H24Z" fill="#E0588F"/><circle cx="55" cy="15" r="1" fill="#2B1003"/>
    <path d="M47.300 24L53.500 25.500" stroke="#F0B429" stroke-width="2"/>`,
};

export function definicoes() {
  return `<svg width="0" height="0" style="position:absolute" aria-hidden="true"><defs>
    ${Object.entries(DESENHO).map(([k, d]) => `<symbol id="d-${k}" viewBox="0 0 64 64">${d}</symbol>`).join('')}
    <symbol id="d-selo" viewBox="0 0 64 64"><path d="M20 38L12 62L23 57L30 63L34 42ZM44 38L52 62L41 57L34 63L30 42Z" fill="#B63A70"/><circle cx="32" cy="25" r="23" fill="#F0B429"/><circle cx="32" cy="25" r="18" fill="#FFD766"/><path d="M19 32L17 17L25 23L32 13L39 23L47 17L45 32Z" fill="#7A3E00"/><path d="M19 34H45V37H19Z" fill="#7A3E00"/></symbol>
    <symbol id="d-moeda" viewBox="0 0 24 24"><circle cx="12" cy="12" r="11" fill="#C98A12"/><circle cx="12" cy="12" r="9" fill="#FFD766"/><path d="M6.500 15.500L5.800 9L9.300 11.300L12 7L14.700 11.300L18.200 9L17.500 15.500Z" fill="#7A3E00"/></symbol>
    <symbol id="d-silhueta" viewBox="0 0 64 64"><path d="${PERNAS_TRAS}"/><path d="${CAMELO_CORPO}"/><path d="M18 14H38V33H18Z"/><path d="M15 20H24V36H15ZM32 20H42V36H32Z"/></symbol>
    <symbol id="d-verso" viewBox="0 0 40 56"><rect width="40" height="56" rx="5" fill="#F0B429"/><rect x="2.500" y="2.500" width="35" height="51" rx="3.500" fill="#7A2B73"/><path d="M20 8L34 28L20 48L6 28Z" fill="none" stroke="#F0B429" stroke-width="2"/><path d="M12 33L11 23L16 27L20 20L24 27L29 23L28 33Z" fill="#F0B429"/></symbol>
  </defs></svg>`;
}
export const figura = (k) => `<svg viewBox="0 0 64 64" aria-hidden="true"><use href="#d-${k}"/></svg>`;

// Cena da abertura: caravana ao pôr do sol chegando às colunas do palácio.
export function cena() {
  const coluna = (x) => `<g transform="translate(${x} 0)"><rect x="-4" y="296" width="48" height="12" fill="#2A0828"/><rect x="2" y="86" width="36" height="210" fill="#2A0828"/><path d="M2 86H38L46 66H-6Z" fill="#2A0828"/><rect x="-10" y="54" width="60" height="12" fill="#2A0828"/>
    <path d="M10 96V290M20 96V290M30 96V290" stroke="#5E2159" stroke-width="3"/><path d="M-6 66H46" stroke="#F0B429" stroke-width="4"/><path d="M2 88H38" stroke="#F0B429" stroke-width="3"/>
    ${[4, 12, 20, 28, 36].map((c) => `<circle cx="${c}" cy="77" r="3.200" fill="#E0588F"/>`).join('')}</g>`;
  const camelo = (x, y, s) => `<use href="#d-silhueta" x="${x}" y="${y}" width="${s}" height="${s}" fill="#2A0828"/>`;
  return `<svg class="cena" viewBox="0 0 400 320" preserveAspectRatio="xMidYMax slice" aria-hidden="true">
    <rect width="400" height="320" fill="#7A2B73"/><rect width="400" height="150" fill="#5E2159"/><rect width="400" height="70" fill="#43123F"/>
    <circle cx="222" cy="188" r="104" fill="#B63A70"/><circle cx="222" cy="188" r="82" fill="#E8683A"/><circle cx="222" cy="188" r="62" fill="#F0B429"/>
    ${[[40, 30], [92, 52], [150, 24], [262, 34], [330, 20], [372, 58], [118, 88]].map(([x, y]) => `<path d="M${x} ${y - 4}L${x + 1.300} ${y - 1.300}L${x + 4} ${y}L${x + 1.300} ${y + 1.300}L${x} ${y + 4}L${x - 1.300} ${y + 1.300}L${x - 4} ${y}L${x - 1.300} ${y - 1.300}Z" fill="#FBEBDD"/>`).join('')}
    <path d="M0 226C60 196 110 214 170 226C240 240 300 200 400 222V320H0Z" fill="#9C3A6B"/>
    <path d="M0 262C80 236 150 262 230 256C300 250 350 236 400 246V320H0Z" fill="#5E2159"/>
    ${camelo(118, 196, 72)}${camelo(196, 200, 66)}${camelo(268, 197, 62)}
    <path d="M178 240C186 246 192 246 201 238M252 238C260 246 266 244 272 236" fill="none" stroke="#2A0828" stroke-width="1.800"/>
    <path d="M0 292C90 270 190 296 280 284C330 278 370 282 400 288V320H0Z" fill="#43123F"/>
    ${coluna(22)}${coluna(352)}</svg>`;
}
