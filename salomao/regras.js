// Regras de Os Mercadores de Salomão.
// Funções puras: recebem um estado e devolvem outro. Nada aqui conhece tela nem internet.
//
// O estado é público e fala de cartas pelo NÚMERO delas no baralho (0 a 51).
// O que cada número é fica escondido no banco e só aparece para quem pode ver.
// Camelos no mercado aparecem como a letra 'c', porque todos sabem que são camelos.

export const CAMELO = 'camelo';
export const ORDEM = ['pedras', 'ouro', 'prata', 'tecidos', 'especiarias', 'cedro'];
export const MERC = {
  pedras:      { nome: 'Pedras preciosas', um: 'pedra', varios: 'pedras', curto: 'Pedras',     cartas: 6,  minimo: 2, fichas: [7, 7, 5, 5, 5] },
  ouro:        { nome: 'Ouro',             um: 'ouro',             varios: 'ouros',             curto: 'Ouro',       cartas: 6,  minimo: 2, fichas: [6, 6, 5, 5, 5] },
  prata:       { nome: 'Prata',            um: 'prata',            varios: 'pratas',            curto: 'Prata',      cartas: 6,  minimo: 2, fichas: [5, 5, 5, 5, 5] },
  tecidos:     { nome: 'Tecidos finos',    um: 'tecido', varios: 'tecidos', curto: 'Tecidos',    cartas: 8,  minimo: 1, fichas: [5, 3, 3, 2, 2, 1, 1] },
  especiarias: { nome: 'Especiarias',      um: 'especiaria',       varios: 'especiarias',       curto: 'Especiarias', cartas: 8, minimo: 1, fichas: [5, 3, 3, 2, 2, 1, 1] },
  cedro:       { nome: 'Madeira de cedro', um: 'cedro', varios: 'cedros', curto: 'Cedro',      cartas: 10, minimo: 1, fichas: [4, 3, 2, 1, 1, 1, 1, 1, 1] },
};
export const CAMELOS = 11;
export const CAMELOS_NO_MERCADO = 3;
export const BONUS = { 3: [1, 1, 2, 2, 2, 3, 3], 4: [4, 4, 5, 5, 6, 6], 5: [8, 8, 9, 10, 10] };
export const CARAVANA_DE_SABA = 5;
export const LIMITE_DA_MAO = 7;
export const SELOS_PARA_VENCER = 2;
export const BARALHO = 52;

const copia = (x) => JSON.parse(JSON.stringify(x));
const erro = (msg) => { throw new Error(msg); };
export const rival = (q) => 1 - q;
export const quantos = (n, m) => `${n} ${n === 1 ? MERC[m].um : MERC[m].varios}`;
export const camelos = (n) => `${n} ${n === 1 ? 'camelo' : 'camelos'}`;

function sorteio(max) {
  const limite = Math.floor(4294967296 / max) * max;
  const b = new Uint32Array(1);
  do { crypto.getRandomValues(b); } while (b[0] >= limite);
  return b[0] % max;
}
export function embaralhar(lista) {
  const a = [...lista];
  for (let i = a.length - 1; i > 0; i--) { const j = sorteio(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}
export const sortearQuemComeca = () => sorteio(2);

export function montarBaralho() {
  const b = [];
  for (const m of ORDEM) for (let i = 0; i < MERC[m].cartas; i++) b.push(m);
  for (let i = 0; i < CAMELOS - CAMELOS_NO_MERCADO; i++) b.push(CAMELO);
  return embaralhar(b);
}

export const pilhaDoBaralho = (e) => `p${e.partida}r${e.rodada}-baralho`;
export const pilhaDeBonus = (e, tipo) => `p${e.partida}r${e.rodada}-bonus${tipo}`;

// Prepara uma rodada. Devolve o estado público, o que vai escondido para o banco
// e quais cartas cada um já pode ver.
export function distribuir({ partida, rodada, selos, primeiro, baralho = montarBaralho() }) {
  const e = {
    partida, rodada, fase: 'jogando', primeiro, vez: primeiro,
    topo: 12, mercado: ['c', 'c', 'c', 10, 11],
    maos: [[], []], camelos: [0, 0],
    tiradas: Object.fromEntries(ORDEM.map((m) => [m, 0])),
    fichas: [[], []], bonus: [[], []], bonusTopo: { 3: 0, 4: 0, 5: 0 },
    selos: [...selos], ultima: null, motivo: null,
  };
  const revelar = {};
  const pb = pilhaDoBaralho(e);
  for (let i = 0; i < 10; i++) {
    const q = i < 5 ? 0 : 1;
    if (baralho[i] === CAMELO) { e.camelos[q]++; revelar[`${pb}/${i}`] = 'todos'; }
    else { e.maos[q].push(i); revelar[`${pb}/${i}`] = String(q); }
  }
  revelar[`${pb}/10`] = 'todos';
  revelar[`${pb}/11`] = 'todos';
  const esconder = { [pb]: baralho };
  for (const t of [3, 4, 5]) esconder[pilhaDeBonus(e, t)] = embaralhar(BONUS[t]);
  return { estado: e, esconder, revelar };
}

export const fichasRestantes = (e, m) => MERC[m].fichas.slice(e.tiradas[m]);
export const pilhasVazias = (e) => ORDEM.filter((m) => e.tiradas[m] >= MERC[m].fichas.length);

// Aplica uma jogada. `ver(id)` diz o que é a carta de número id.
//   { t: 'pegar', pos }                      uma mercadoria do mercado
//   { t: 'camelos' }                         todos os camelos do mercado
//   { t: 'trocar', pos: [], dar: [], camelos } várias do mercado por cartas da mão e/ou camelos
//   { t: 'vender', ids: [] }                 cartas iguais da mão
export function aplicar(estado, quem, a, ver) {
  if (estado.fase !== 'jogando') erro('A rodada já terminou.');
  if (estado.vez !== quem) erro('Ainda não é a sua vez.');
  const e = copia(estado);
  const mao = e.maos[quem];
  const pb = pilhaDoBaralho(e);
  const revelar = {};
  const noMercado = (p) => (e.mercado[p] === 'c' ? CAMELO : ver(e.mercado[p]));
  let faltouCarta = false;

  const repor = () => {
    for (let p = 0; p < 5; p++) {
      if (e.mercado[p] !== null) continue;
      if (e.topo >= BARALHO) { faltouCarta = true; continue; }
      e.mercado[p] = e.topo;
      revelar[`${pb}/${e.topo}`] = 'todos';
      e.topo++;
    }
  };

  if (a.t === 'pegar') {
    const m = noMercado(a.pos);
    if (!m) erro('Escolha uma carta do mercado.');
    if (m === CAMELO) erro('Camelos só podem ser levados todos juntos.');
    if (mao.length >= LIMITE_DA_MAO) erro('Sua mão já tem 7 cartas.');
    mao.push(e.mercado[a.pos]);
    e.mercado[a.pos] = null;
    repor();
    e.ultima = { quem, t: 'pegar', pegou: [m], pos: [a.pos] };
  } else if (a.t === 'camelos') {
    const ps = [0, 1, 2, 3, 4].filter((p) => noMercado(p) === CAMELO);
    if (!ps.length) erro('Não há camelos no mercado.');
    for (const p of ps) e.mercado[p] = null;
    e.camelos[quem] += ps.length;
    repor();
    e.ultima = { quem, t: 'camelos', n: ps.length, pos: ps };
  } else if (a.t === 'trocar') {
    const { pos, dar } = a;
    const nc = a.camelos || 0;
    if (new Set(pos).size !== pos.length || new Set(dar).size !== dar.length) erro('Carta repetida na troca.');
    if (pos.length < 2) erro('Uma troca precisa de pelo menos 2 cartas.');
    if (pos.length !== dar.length + nc) erro('Dê o mesmo número de cartas que você pega.');
    if (nc > e.camelos[quem]) erro('Você não tem tantos camelos.');
    if (dar.some((id) => !mao.includes(id))) erro('Essa carta não está na sua mão.');
    const pegou = pos.map(noMercado);
    const deu = dar.map(ver);
    if (pegou.includes(CAMELO)) erro('Camelos não entram na troca do mercado: leve todos juntos.');
    if (pegou.some((m) => deu.includes(m))) erro('Não dá para pegar e devolver a mesma mercadoria.');
    if (mao.length - dar.length + pos.length > LIMITE_DA_MAO) erro('Você ficaria com mais de 7 cartas na mão.');
    const ids = pos.map((p) => e.mercado[p]);
    const volta = [...dar, ...Array(nc).fill('c')];
    pos.forEach((p, i) => { e.mercado[p] = volta[i]; });
    for (const id of dar) revelar[`${pb}/${id}`] = 'todos';
    e.maos[quem] = mao.filter((id) => !dar.includes(id)).concat(ids);
    e.camelos[quem] -= nc;
    e.ultima = { quem, t: 'trocar', pegou, deu, camelos: nc, pos };
  } else if (a.t === 'vender') {
    const { ids } = a;
    if (!ids.length) erro('Escolha as cartas para vender.');
    if (new Set(ids).size !== ids.length || ids.some((id) => !mao.includes(id))) erro('Essa carta não está na sua mão.');
    const m = ver(ids[0]);
    if (ids.some((id) => ver(id) !== m)) erro('Venda um tipo de mercadoria por vez.');
    if (ids.length < MERC[m].minimo) erro(`${MERC[m].nome}: venda pelo menos 2 cartas.`);
    const ganhas = fichasRestantes(e, m).slice(0, ids.length);
    e.tiradas[m] += ganhas.length;
    for (const v of ganhas) e.fichas[quem].push([m, v]);
    e.maos[quem] = mao.filter((id) => !ids.includes(id));
    for (const id of ids) revelar[`${pb}/${id}`] = 'todos';
    const tipo = ids.length >= 5 ? 5 : ids.length >= 3 ? ids.length : 0;
    let bonus = 0;
    if (tipo && e.bonusTopo[tipo] < BONUS[tipo].length) {
      const i = e.bonusTopo[tipo]++;
      e.bonus[quem].push([tipo, i]);
      revelar[`${pilhaDeBonus(e, tipo)}/${i}`] = String(quem);
      bonus = tipo;
    }
    e.ultima = { quem, t: 'vender', m, n: ids.length, siclos: ganhas.reduce((s, v) => s + v, 0), bonus };
  } else erro('Jogada desconhecida.');

  if (pilhasVazias(e).length >= 3) e.motivo = 'fichas';
  else if (faltouCarta) e.motivo = 'baralho';
  if (e.motivo) {
    e.fase = 'fim';
    for (const q of [0, 1]) for (const [t, i] of e.bonus[q]) revelar[`${pilhaDeBonus(e, t)}/${i}`] = 'todos';
  } else e.vez = rival(quem);
  return { estado: e, revelar };
}

// Conta a rodada. `verBonus(tipo, i)` diz quanto vale uma ficha de bônus.
export function contar(e, verBonus) {
  const [c0, c1] = e.camelos;
  const caravana = c0 === c1 ? null : c0 > c1 ? 0 : 1;
  const lados = [0, 1].map((q) => {
    const porMerc = Object.fromEntries(ORDEM.map((m) => [m, 0]));
    for (const [m, v] of e.fichas[q]) porMerc[m] += v;
    const mercadorias = e.fichas[q].reduce((s, [, v]) => s + v, 0);
    const bonus = e.bonus[q].map(([t, i]) => ({ tipo: t, valor: verBonus(t, i) }));
    const totalBonus = bonus.reduce((s, b) => s + b.valor, 0);
    const saba = caravana === q ? CARAVANA_DE_SABA : 0;
    return { porMerc, mercadorias, bonus, totalBonus, camelos: e.camelos[q], saba, total: mercadorias + totalBonus + saba };
  });
  const [a, b] = lados;
  let vencedor = null, desempate = null;
  if (a.total !== b.total) vencedor = a.total > b.total ? 0 : 1;
  else if (a.bonus.length !== b.bonus.length) { vencedor = a.bonus.length > b.bonus.length ? 0 : 1; desempate = 'bonus'; }
  else if (e.fichas[0].length !== e.fichas[1].length) { vencedor = e.fichas[0].length > e.fichas[1].length ? 0 : 1; desempate = 'fichas'; }
  const selos = [...e.selos];
  if (vencedor !== null) selos[vencedor]++;
  const campeao = selos[0] >= SELOS_PARA_VENCER ? 0 : selos[1] >= SELOS_PARA_VENCER ? 1 : null;
  return { lados, caravana, vencedor, desempate, selos, campeao };
}

// Próxima rodada: quem perdeu começa. Em empate total ninguém leva o selo e a rodada se repete,
// com o outro jogador começando.
export function proximaRodada(e, resultado, baralho) {
  const { vencedor, selos, campeao } = resultado;
  if (campeao !== null) return distribuir({ partida: e.partida + 1, rodada: 1, selos: [0, 0], primeiro: rival(campeao), baralho });
  const primeiro = vencedor === null ? rival(e.primeiro) : rival(vencedor);
  return distribuir({ partida: e.partida, rodada: e.rodada + 1, selos, primeiro, baralho });
}
