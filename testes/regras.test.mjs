import assert from 'node:assert/strict';
import test from 'node:test';
import * as R from '../salomao/regras.js';
const { MERC, ORDEM, CAMELO } = R;

function mesa(baralho, extra = {}) {
  const d = R.distribuir({ partida: 1, rodada: 1, selos: [0, 0], primeiro: 0, baralho, ...extra });
  const esc = d.esconder;
  const m = { e: d.estado, esc, rev: { ...d.revelar } };
  m.ver = (id) => (id === 'c' ? CAMELO : baralho[id]);
  m.verB = (t, i) => esc[R.pilhaDeBonus(m.e, t)][i];
  m.joga = (a) => { const r = R.aplicar(m.e, m.e.vez, a, m.ver); m.e = r.estado; Object.assign(m.rev, r.revelar); return m.e; };
  return m;
}
const falha = (m, a, re) => assert.throws(() => R.aplicar(m.e, m.e.vez, a, m.ver), re);
// baralho com começo escolhido
function com(...ini) {
  const conta = Object.fromEntries(ORDEM.map((x) => [x, MERC[x].cartas])); conta[CAMELO] = 8;
  for (const x of ini) { conta[x]--; assert(conta[x] >= 0); }
  const resto = []; for (const k in conta) for (let i = 0; i < conta[k]; i++) resto.push(k);
  return [...ini, ...R.embaralhar(resto)];
}
const P = 'pedras', O = 'ouro', A = 'prata', T = 'tecidos', E = 'especiarias', C = 'cedro', K = CAMELO;

test('componentes conferem com o original', () => {
  assert.equal(R.montarBaralho().length, 52);
  assert.equal(52 + 3, 55);
  assert.equal(ORDEM.reduce((s, m) => s + MERC[m].fichas.length, 0), 38);
  assert.equal(R.BONUS[3].length + R.BONUS[4].length + R.BONUS[5].length, 18);
});
test('distribuição: camelos saem da mão, mercado com 3 camelos e 2 cartas', () => {
  const m = mesa(com(P, K, O, K, A, T, T, E, C, C, O, K));
  assert.deepEqual(m.e.maos.map((x) => x.length), [3, 5]);
  assert.deepEqual(m.e.camelos, [2, 0]);
  assert.deepEqual(m.e.mercado, ['c', 'c', 'c', 10, 11]);
  assert.equal(m.rev['p1r1-baralho/0'], '0');
  assert.equal(m.rev['p1r1-baralho/5'], '1');
  assert.equal(m.rev['p1r1-baralho/12'], undefined);
});
test('pegar uma: repõe o mercado, passa a vez, respeita 7 cartas', () => {
  const m = mesa(com(P, P, O, O, A, T, T, E, C, C, O, A, C, C, C, C));
  m.joga({ t: 'pegar', pos: 3 });
  assert.equal(m.e.maos[0].length, 6); assert.equal(m.e.mercado[3], 12); assert.equal(m.e.vez, 1);
  assert.equal(m.rev['p1r1-baralho/12'], 'todos');
  falha(m, { t: 'pegar', pos: 0 }, /todos juntos/);
  m.joga({ t: 'pegar', pos: 3 }); m.joga({ t: 'pegar', pos: 3 });
  assert.equal(m.e.maos[0].length, 7);
  m.joga({ t: 'camelos' });
  assert.equal(m.e.camelos[1], 3);
  falha(m, { t: 'pegar', pos: 4 }, /7 cartas/);
  assert.throws(() => R.aplicar(m.e, 1, { t: 'camelos' }, m.ver), /sua vez/);
});
test('troca: mínimo 2, mesma quantidade, tipos diferentes, limite de 7 com camelos', () => {
  const m = mesa(com(P, K, K, O, A, T, T, E, C, C, O, T));
  falha(m, { t: 'trocar', pos: [4], dar: [], camelos: 1 }, /pelo menos 2/);
  falha(m, { t: 'trocar', pos: [3, 4], dar: [0], camelos: 0 }, /mesmo número/);
  falha(m, { t: 'trocar', pos: [3, 4], dar: [3, 4], camelos: 0 }, /mesma mercadoria/);
  falha(m, { t: 'trocar', pos: [0, 4], dar: [0, 4], camelos: 0 }, /Camelos não entram/);
  falha(m, { t: 'trocar', pos: [3, 4], dar: [], camelos: 3 }, /mesmo número/);
  m.joga({ t: 'trocar', pos: [3, 4], dar: [0], camelos: 1 });
  assert.equal(m.e.camelos[0], 1); assert.equal(m.e.maos[0].length, 4);
  assert.deepEqual(m.e.mercado, ['c', 'c', 'c', 0, 'c']);
  assert.equal(m.rev['p1r1-baralho/0'], 'todos');
});
test('troca só com camelos não passa de 7', () => {
  const m = mesa(com(P, P, O, O, A, T, T, E, C, C, E, T, C, C, C));
  m.e.camelos[0] = 5; m.e.mercado = [12, 13, 14, 10, 11];
  falha(m, { t: 'trocar', pos: [0, 1, 2], dar: [], camelos: 3 }, /mais de 7/);
  m.joga({ t: 'trocar', pos: [0, 1], dar: [], camelos: 2 });
  assert.equal(m.e.maos[0].length, 7);
});
test('venda: mínimo 2 nas caras, fichas mais altas primeiro, bônus por quantidade', () => {
  const m = mesa(com(P, P, P, O, T, T, T, T, T, T, E, C));
  falha(m, { t: 'vender', ids: [3] }, /pelo menos 2/);
  falha(m, { t: 'vender', ids: [0, 3] }, /um tipo/);
  m.joga({ t: 'vender', ids: [0, 1, 2] });
  assert.deepEqual(m.e.fichas[0], [[P, 7], [P, 7], [P, 5]]);
  assert.deepEqual(m.e.bonus[0], [[3, 0]]);
  assert.equal(m.rev['p1r1-bonus3/0'], '0');
  m.joga({ t: 'vender', ids: [5, 6, 7, 8, 9] });
  assert.deepEqual(m.e.bonus[1], [[5, 0]]);
  assert.equal(m.e.fichas[1].reduce((s, f) => s + f[1], 0), 15);
  m.joga({ t: 'vender', ids: [4] });
  assert.deepEqual(m.e.fichas[0].at(-1), [T, 1]);
});
test('venda com mais cartas que fichas ainda dá o bônus pelas cartas', () => {
  const m = mesa(com(A, A, A, A, O, T, T, E, C, C, E, T));
  m.e.tiradas.prata = 4;
  m.joga({ t: 'vender', ids: [0, 1, 2, 3] });
  assert.equal(m.e.fichas[0].length, 1); assert.deepEqual(m.e.bonus[0], [[4, 0]]);
});
test('rodada acaba com 3 pilhas vazias ou sem carta para repor', () => {
  let m = mesa(com(A, A, O, O, O, T, T, E, C, C, E, T));
  m.e.tiradas.prata = 4; m.e.tiradas.pedras = 5; m.e.tiradas.cedro = 9;
  m.joga({ t: 'vender', ids: [0, 1] });
  assert.equal(m.e.fase, 'fim'); assert.equal(m.e.motivo, 'fichas');
  m = mesa(com(A, A, O, O, O, T, T, E, C, C, E, T));
  m.e.topo = 51; m.joga({ t: 'pegar', pos: 3 });
  assert.equal(m.e.fase, 'jogando');
  m.joga({ t: 'pegar', pos: 4 });
  assert.equal(m.e.fase, 'fim'); assert.equal(m.e.motivo, 'baralho');
});
test('contagem: caravana, empate de camelos e desempates', () => {
  const b = { partida: 1, rodada: 1, primeiro: 0, selos: [0, 1], fichas: [[[O, 6]], [[T, 5], [T, 1]]], bonus: [[], []], camelos: [4, 4] };
  let r = R.contar(b, () => 0);
  assert.equal(r.caravana, null); assert.equal(r.vencedor, 1); assert.equal(r.desempate, 'fichas'); assert.equal(r.campeao, 1);
  r = R.contar({ ...b, camelos: [5, 4] }, () => 0);
  assert.equal(r.lados[0].total, 11); assert.equal(r.vencedor, 0); assert.equal(r.campeao, null);
  r = R.contar({ ...b, fichas: [[[O, 5]], [[T, 5], [T, 1]]], bonus: [[[3, 0]], []] }, () => 1);
  assert.equal(r.vencedor, 0); assert.equal(r.desempate, 'bonus');
  r = R.contar({ ...b, fichas: [[[O, 6]], [[P, 6]]] }, () => 0);
  assert.equal(r.vencedor, null); assert.deepEqual(r.selos, [0, 1]);
});

export function jogadasPossiveis(e, q, ver) {
  const js = [];
  const mer = e.mercado.map((x) => (x === 'c' ? CAMELO : ver(x)));
  const mao = e.maos[q];
  const bens = [0, 1, 2, 3, 4].filter((p) => mer[p] !== CAMELO);
  if (mao.length < 7) for (const p of bens) js.push({ t: 'pegar', pos: p });
  if (mer.includes(CAMELO)) js.push({ t: 'camelos' });
  for (const m of ORDEM) { const ids = mao.filter((i) => ver(i) === m); for (let n = MERC[m].minimo; n <= ids.length; n++) js.push({ t: 'vender', ids: ids.slice(0, n) }); }
  for (let s = 0; s < 32; s++) {
    const pos = bens.filter((p) => s & (1 << p)); if (pos.length < 2 || pos.length !== [0, 1, 2, 3, 4].filter((p) => s & (1 << p)).length) continue;
    for (let h = 0; h < 1 << mao.length; h++) {
      const dar = mao.filter((_, i) => h & (1 << i)); const nc = pos.length - dar.length;
      if (nc < 0 || nc > e.camelos[q] || mao.length - dar.length + pos.length > 7) continue;
      if (dar.some((d) => pos.some((p) => mer[p] === ver(d)))) continue;
      js.push({ t: 'trocar', pos, dar, camelos: nc });
    }
  }
  return js;
}
test('2.000 rodadas aleatórias: nada se perde, toda jogada listada é válida, sempre há jogada', () => {
  let turnos = 0; const fins = { fichas: 0, baralho: 0 };
  for (let g = 0; g < 2000; g++) {
    const baralho = R.montarBaralho(); const m = mesa(baralho, { primeiro: g % 2 });
    let n = 0;
    while (m.e.fase === 'jogando') {
      const js = jogadasPossiveis(m.e, m.e.vez, m.ver); assert(js.length, 'sem jogada');
      const tipos = [...new Set(js.map((j) => j.t))]; const t = tipos[Math.floor(Math.random() * tipos.length)];
      const doTipo = js.filter((j) => j.t === t);
      const q = m.e.vez; m.joga(doTipo[Math.floor(Math.random() * doTipo.length)]);
      assert(m.e.maos[q].length <= 7);
      const cm = m.e.mercado.filter((x) => x === 'c' || (x !== null && m.ver(x) === CAMELO)).length;
      const noBaralho = baralho.slice(m.e.topo).filter((x) => x === CAMELO).length;
      assert.equal(cm + noBaralho + m.e.camelos[0] + m.e.camelos[1], 11);
      for (const id of m.e.mercado) if (typeof id === 'number') assert.equal(m.rev[`p1r1-baralho/${id}`], 'todos');
      if (m.e.fase === 'jogando') assert(!m.e.mercado.includes(null));
      assert(++n < 5000);
    }
    turnos += n; fins[m.e.motivo]++;
    const r = R.contar(m.e, m.verB);
    for (const l of r.lados) assert(Number.isFinite(l.total));
    const px = R.proximaRodada(m.e, r); assert.equal(px.estado.rodada, 2);
    if (r.vencedor !== null) assert.equal(px.estado.primeiro, 1 - r.vencedor);
  }
  console.log('média de turnos por rodada (jogadores aleatórios):', (turnos / 2000).toFixed(1), fins);
});
