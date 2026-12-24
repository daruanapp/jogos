import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../semeador/regras.js'; import { partida } from './semeador-robo.mjs';
const invalida = (fn, msg) => assert.throws(fn, (e) => e instanceof R.JogadaInvalida && msg.test(e.message));
/** Uma mesa montada à mão. As cartas têm o valor no próprio nome: "0:a" é uma Placa. */
const ver = (r) => Number(r.split(':')[0]);
const terra = (tipo, reg, mais) => ({ tipo, reg, dono: null, sem: [0, 0, 0], sol: 0, agua: 0, ...mais });
const mesa = (terras, mais) => ({ fase: 'jogo', p: 1, n: 0, meta: 20, mao: 5, dados: 1, seca: 4, bonus: 0, ordem: [0, 1], vez: 0, rodada: 1, inicio: 0, terras, k: 0, monte: ['0:m1', '3:m2', '1:m3', '2:m4', '0:m5', '3:m6'], desc: [], vistas: [], oferta: ['0:x', '1:x', '2:x', '3:x'], maos: { 0: [], 1: [] }, pontos: { 0: 0, 1: 0 }, fe: { 0: 0, 1: 0 }, frutos: [5, 20, 10], fdesc: [0, 0, 0], orac: [1, 2, 1], odesc: [0, 0, 0], conta: { 0: { colheitas: 0, frutos: 0, secas: 0, cheias: 0, perdidas: 0, oracoes: 0 }, 1: { colheitas: 0, frutos: 0, secas: 0, cheias: 0, perdidas: 0, oracoes: 0 } }, acoes: 9, plantou: [], caminho: false, passo: 'agir', ult: {}, ...mais });
const passa = (e) => R.encerrar(e, e.vez, e.oferta[0], { dados: [] }).estado;
/** Encerra a rodada: o clima só vem depois do último jogador, então o outro passa a vez antes. */
const fim = (e, ...pares) => { let x = e; if (x.vez === x.ordem[0]) { x = passa(x); if (x.fase === 'fim') return x; x.passo = 'agir'; } return R.encerrar({ ...x, dados: pares.length }, x.vez, x.oferta[0], { dados: pares }).estado; };

const e0 = () => R.preparar({ partida: 1, ordem: [0, 1], primeiro: 0 }).estado;
test('3 e 4. componentes e preparação', () => {
  assert.equal(R.CARTAS.reduce((a, c) => a + c.qtd, 0), 65); assert.equal(R.FRUTOS.reduce((a, b) => a + b), 35); assert.equal(R.ORACOES.reduce((a, o) => a + o.qtd, 0), 4);
  for (let n = 2; n <= 5; n++) {
    const { estado: e, esconder, revelar } = R.preparar({ partida: 1, ordem: Array.from({ length: n }, (_, i) => i), primeiro: 1 });
    for (const reg of [0, 1, 2, 3]) { const t = e.terras.filter((x) => x.reg === reg); assert.equal(t.length, 6); assert.equal(new Set(t.map((x) => x.tipo)).size, 4); assert.equal(e.terras.filter((x) => x.tipo === reg).length, 6); }
    assert.equal(e.vez, 1); assert.equal(e.acoes, 1); assert.equal(e.oferta.length, 4); for (const m of Object.values(e.maos)) assert.equal(m.length, 3);
    assert.equal(e.monte.length, 65 - 4 - 3 * n); assert.deepEqual(R.CARTAS.map((_, v) => esconder['m1-0'].filter((x) => x === v).length), [26, 8, 8, 20, 3]);
    assert.equal(Object.keys(revelar).length, 4 + 3 * n);
  }
  assert.deepEqual([e0().dados, e0().seca, e0().bonus, e0().meta], [5, 4, 1, 20]);
  for (const n of [1, 6]) invalida(() => R.preparar({ partida: 1, ordem: Array.from({ length: n }, (_, i) => i), primeiro: 0 }), /2 a 5/);
});
test('6.1 compra: duas abertas diferentes, ou uma aberta e uma fechada', () => {
  const e = mesa([terra(0, 0)], { passo: 'comprar', oferta: ['0:x', '0:y', '3:x', '1:x'] });
  invalida(() => R.comprar(e, 0, ['0:x', '0:y'], false, ver), /diferentes/); invalida(() => R.comprar(e, 0, [], true, ver), /aberta/); invalida(() => R.comprar(e, 0, ['0:x'], false, ver), /duas/); invalida(() => R.comprar(e, 0, ['0:x', '3:x'], true, ver), /duas/); invalida(() => R.comprar(e, 1, ['0:x', '3:x'], false, ver), /sua vez/);
  let x = R.comprar(e, 0, ['0:x', '3:x'], false, ver).estado; assert.deepEqual(x.maos[0], ['0:x', '3:x']); assert.deepEqual(x.oferta, ['0:y', '1:x']); assert.equal(x.passo, 'agir'); invalida(() => R.comprar(x, 0, ['0:y', '1:x'], false, ver), /já comprou/);
  const f = R.comprar(e, 0, ['3:x'], true, ver); assert.deepEqual(f.estado.maos[0], ['3:x', '3:m6']); assert.deepEqual(f.revelar, { '3:m6': 0 });
  invalida(() => R.plantar(e, 0, 0), /Compre/);
});
test('6.2 e 7.1 ações, custo, Providência e um Caminho por turno', () => {
  const e = mesa([terra(0, 0), terra(0, 1), terra(1, 0), terra(2, 0), terra(3, 0), terra(3, 1, { dono: 1 })], { maos: { 0: ['0:a', '0:b', '0:c', '4:a', '4:b', '3:a', '3:b'], 1: [] }, acoes: 3 });
  invalida(() => R.adquirir(e, 0, 5, ver), /dono/);
  let x = R.adquirir(e, 0, 0, ver).estado; assert.equal(x.terras[0].dono, 0); assert.equal(x.acoes, 2); assert.deepEqual(x.desc, [0]); invalida(() => R.adquirir(x, 0, 1, ver), /um Caminho/);
  // Boa Terra: Placa + 2 Moedas + 1 Providência no lugar da terceira Moeda
  x = R.adquirir(x, 0, 4, ver).estado; assert.deepEqual([...x.desc].sort(), [0, 0, 3, 3, 4]); assert.deepEqual(x.maos[0], ['0:c', '4:a']);
  x = R.adquirir(x, 0, 2, ver).estado; assert.equal(x.acoes, 0); assert.deepEqual(x.maos[0], []); invalida(() => R.regar(x, 0, 0), /sementes/);
  assert.deepEqual(R.pagamento(['0:a', '3:a'], R.BOA, ver).falta, [3, 3]); assert.equal(R.pagamento(['4:a', '4:b'], R.T_PEDRAS, ver).falta.length, 0);
  // o terreno novo só dá a ação extra no turno seguinte do dono
  x = passa(x); assert.equal(x.vez, 1); assert.equal(x.acoes, 2); assert.equal(x.rodada, 1); assert.equal(x.ult.t, 'passou'); x.passo = 'agir'; x = passa(x); assert.equal(x.rodada, 2); assert.equal(x.acoes, 4); assert.equal(x.caminho, false); assert.equal(x.passo, 'comprar');
});
test('7.2 plantar: menor espaço primeiro e uma semente por terreno em cada turno', () => {
  let e = mesa([terra(3, 0, { dono: 0 }), terra(3, 1, { dono: 0 })]); e = R.plantar(e, 0, 0).estado; assert.deepEqual(e.terras[0].sem, [1, 0, 0]); invalida(() => R.plantar(e, 0, 0), /já plantou/);
  e = R.plantar(e, 0, 1).estado; assert.equal(e.acoes, 7); e.plantou = []; e = R.plantar(e, 0, 0).estado; assert.deepEqual(e.terras[0].sem, [1, 1, 0]);
  const pronto = R.plantar(mesa([terra(0, 0, { dono: 0, sem: [2, 0, 0], sol: 1, agua: 2 })]), 0, 0); assert.deepEqual(pronto.estado.terras[0], terra(0, 0, { dono: 0, sem: [2, 2, 0], sol: 0, agua: 1 })); assert.equal(pronto.estado.ult.r.ev, 'produziu');
  invalida(() => R.plantar(mesa([terra(0, 0, { dono: 0, sem: [1, 1, 2] })]), 0, 0), /espaço/); invalida(() => R.plantar(mesa([terra(0, 0, { dono: 1 })]), 0, 0), /não é seu/);
});
test('7.3 regar: várias vezes, com desastre na quarta água', () => {
  let e = mesa([terra(1, 0, { dono: 0, sem: [1, 0, 0] })]); invalida(() => R.regar(mesa([terra(1, 0, { dono: 0 })]), 0, 0), /sementes/);
  for (let k = 1; k <= 3; k++) { e = R.regar(e, 0, 0).estado; assert.equal(e.terras[0].agua, k); }
  e = R.regar(e, 0, 0).estado; assert.deepEqual(e.terras[0], terra(1, 0, { dono: 0 })); assert.equal(e.ult.r.ev, 'cheia'); assert.equal(e.conta[0].perdidas, 1);
});
test('7.4 colher: exemplos 1 e 2 do manual', () => {
  let e = R.colher(mesa([terra(3, 0, { dono: 0, sem: [2, 2, 2], sol: 1, agua: 2 })]), 0, 0).estado; assert.equal(e.ult.vs.length, 12); assert.equal(e.pontos[0], e.ult.vs.reduce((a, b) => a + b)); assert.deepEqual(e.terras[0], terra(3, 0, { dono: 0, colhido: true }));
  e = R.colher(mesa([terra(3, 0, { dono: 0, sem: [2, 1, 0] })]), 0, 0).estado; assert.equal(e.ult.vs.length, 3); assert.equal(e.ult.perdidas, 1); assert.deepEqual(e.terras[0].sem, [0, 0, 0]);
  invalida(() => R.colher(mesa([terra(3, 0, { dono: 0, sem: [1, 0, 0] })]), 0, 0), /produziu/);
  // baralho de frutos no fim: compra o que há e reembaralha o descarte
  e = R.colher(mesa([terra(3, 0, { dono: 0, sem: [2, 2, 2] })], { frutos: [0, 2, 0], fdesc: [5, 18, 10] }), 0, 0).estado; assert.equal(e.ult.vs.length, 12); assert.deepEqual(e.ult.vs.slice(0, 2), [1, 1]); assert.equal([...e.frutos, ...e.fdesc].reduce((a, b) => a + b), 35);
});
test('8. clima: só no fim da rodada, e vale para todos os donos da região, só com sementes', () => {
  const l = [terra(0, 1, { dono: 0, sem: [1, 0, 0] }), terra(0, 1, { dono: 1, sem: [1, 0, 0] }), terra(0, 1, { dono: 1 }), terra(0, 1), terra(0, 2, { dono: 0, sem: [1, 0, 0] })];
  let e = R.encerrar(mesa(l), 0, '0:x', { dados: [[6, 6]] }).estado; assert.deepEqual(e.terras.map((t) => t.sol + t.agua), [0, 0, 0, 0, 0]); assert.equal(e.ult.rolos, undefined);
  e = fim(mesa(l), [2, 5]); assert.deepEqual(e.terras.map((t) => t.sol), [1, 1, 0, 0, 0]); assert.equal(e.ult.t, 'clima'); assert.equal(e.ult.rodada, 1); assert.equal(e.rodada, 2); e = fim(mesa(l), [5, 6]); assert.deepEqual(e.terras.map((t) => t.agua), [1, 1, 0, 0, 1]);
  e = fim(mesa(l), [2, 2]); assert.deepEqual(e.terras[0], terra(0, 1, { dono: 0, sem: [2, 0, 0] })); assert.equal(e.ult.rolos[0].fx.length, 2);
  // com tudo produzido, o clima só acumula
  e = fim(mesa([terra(0, 0, { dono: 0, sem: [2, 0, 0], sol: 1, agua: 1 })]), [1, 1]); assert.deepEqual([e.terras[0].sol, e.terras[0].agua], [2, 2]);
});
test('os pares de dados rolam um de cada vez, com efeito na hora', () => {
  // o primeiro par produz e gasta os marcadores, então os três sóis seguintes não chegam a quatro
  let e = fim(mesa([terra(1, 0, { dono: 0, sem: [1, 0, 0] })]), [1, 1], [1, 5], [1, 5], [1, 5]); assert.deepEqual(e.terras[0], terra(1, 0, { dono: 0, sem: [2, 0, 0], sol: 3 })); assert.deepEqual(e.ult.rolos.map((r) => r.fx[0].r?.ev), ['produziu', undefined, undefined, undefined]);
  // mais um sol: a seca zera tudo, e o par seguinte já não encontra sementes
  e = fim(mesa([terra(1, 0, { dono: 0, sem: [2, 0, 0], sol: 3 })]), [6, 5], [1, 1]); assert.deepEqual(e.terras[0], terra(1, 0, { dono: 0 })); assert.equal(e.ult.rolos[0].fx[0].r.ev, 'seca'); assert.equal(e.ult.rolos[1].fx.length, 0);
  // quantos pares e quantos sóis vêm das opções da sala
  const { estado } = R.preparar({ partida: 1, ordem: [0, 1], primeiro: 0, dados: 3, seca: 3 }); let x = estado; for (let k = 0; k < 2; k++) x = R.encerrar({ ...x, passo: 'agir' }, k, x.oferta[0]).estado; assert.equal(x.ult.rolos.length, 3);
  e = fim(mesa([terra(1, 0, { dono: 0, sem: [1, 0, 0], sol: 2 })], { seca: 3 }), [1, 5]); assert.equal(e.ult.rolos[0].fx[0].r.ev, 'seca');
});
test('8.6 o desastre vem antes da produção; com Proteção, produz e depois zera', () => {
  const t = { dono: 0, sem: [1, 2, 0], sol: 3 };
  let e = fim(mesa([terra(1, 0, t)]), [1, 1]); assert.deepEqual(e.terras[0], terra(1, 0, { dono: 0 })); assert.equal(e.ult.rolos[0].fx[0].r.ev, 'seca'); assert.equal(e.conta[0].secas, 1);
  // a Proteção de quem orou no turno 0 continua valendo quando os dados rolam, e acaba no começo do próximo turno dele
  e = fim(mesa([terra(1, 0, { ...t, prot: 0 })], { prots: { 0: 1 }, orac: [1, 1, 1] }), [1, 1]); assert.deepEqual(e.ult.rolos[0].fx[0].r, { ev: 'protegido', de: 'seca', n: 1 }); assert.deepEqual(e.terras[0], terra(1, 0, { dono: 0, sem: [2, 2, 0] })); assert.equal(e.odesc[1], 1); assert.equal(e.vez, 0);
  e = fim(mesa([terra(1, 0, { ...t, prot: 1, dono: 1 })], { prots: { 1: 1 }, vez: 1 }), [1, 5]); assert.deepEqual(e.terras[0].sem, [1, 2, 0]); assert.equal(e.terras[0].sol, 0); assert.equal(e.terras[0].prot, 1);
});
test('9. oração: Milagre, Proteção, Espere e fichas de fé', () => {
  const orar = (orac, t = {}) => R.orar(mesa([terra(3, 0, { dono: 0, sem: [1, 2, 1], sol: 2, agua: 0, ...t })], { orac }), 0, 0).estado;
  let e = orar([1, 0, 0]); assert.deepEqual(e.terras[0], terra(3, 0, { dono: 0, sem: [2, 2, 2] })); assert.equal(e.ult.n, 2); assert.deepEqual(e.odesc, [1, 0, 0]);
  e = orar([0, 1, 0]); assert.equal(e.terras[0].prot, 0); assert.deepEqual(e.odesc, [0, 0, 0]); invalida(() => R.orar(e, 0, 0), /em uso/);
  e = orar([0, 0, 1]); assert.equal(e.fe[0], 1); invalida(() => R.trocarFe(e, 0, 'acao'), /três/);
  e = mesa([terra(0, 0)], { fe: { 0: 4, 1: 0 }, acoes: 0 }); let x = R.trocarFe(e, 0, 'acao').estado; assert.equal(x.acoes, 1); assert.equal(x.fe[0], 1);
  x = R.trocarFe(e, 0, '1:x').estado; assert.deepEqual(x.maos[0], ['1:x']); assert.equal(x.oferta.length, 3); const m = R.trocarFe(e, 0, 'monte'); assert.deepEqual(m.revelar, { '3:m6': 0 });
});
test('5. renovar a oferta: uma vai para o fundo, e o descarte volta quando o baralho acaba', () => {
  let r = R.encerrar(mesa([terra(0, 0)], { oferta: ['0:x', '1:x'] }), 0, '1:x', { dados: [[5, 5]] }), e = r.estado; assert.equal(e.monte[0], '1:x'); assert.deepEqual(e.oferta, ['0:x', '3:m6', '0:m5', '2:m4']); assert.deepEqual(r.revelar, { '3:m6': 'todos', '0:m5': 'todos', '2:m4': 'todos' });
  invalida(() => R.encerrar(mesa([terra(0, 0)]), 0, '9:z', { dados: [[5, 5]] }), /fundo/);
  r = R.encerrar(mesa([terra(0, 0)], { oferta: ['0:x', '1:x'], monte: [], desc: [3, 3, 0] }), 0, '1:x', { dados: [[5, 5]] }); e = r.estado; assert.equal(e.oferta.length, 4); assert.ok(e.oferta.includes('1:x')); assert.deepEqual([...r.esconder['m1-1']].sort(), [0, 3, 3]); assert.equal(e.desc.length, 0); assert.ok(!('1:x' in r.revelar));
});
test('2 e 11. os quatro caminhos, a última rodada e o desempate', () => {
  const c = (l) => l.map(([tipo, reg, dono = 0]) => terra(tipo, reg, { dono, colhido: true }));
  assert.deepEqual(R.caminhos(mesa(c([[0, 0], [1, 1], [2, 2], [3, 3]])), 0), [0]); assert.deepEqual(R.caminhos(mesa(c([[1, 0], [1, 1], [1, 2]])), 0), [1]);
  assert.deepEqual(R.caminhos(mesa(c([[0, 0], [0, 1], [0, 2], [0, 3]])), 0), []); assert.deepEqual(R.caminhos(mesa(c([[0, 0], [0, 0], [1, 0], [2, 0]])), 0), [2]); assert.deepEqual(R.caminhos(mesa([], { pontos: { 0: 20, 1: 19 } }), 0), [3]);
  // quem não completou um caminho não vence, mesmo com mais pontos
  let e = mesa(c([[1, 0], [1, 1], [1, 2]]), { pontos: { 0: 3, 1: 15 } }); e = passa(e); assert.equal(e.fase, 'jogo'); assert.equal(e.ultima, true); e.passo = 'agir'; e = passa(e); assert.equal(e.fase, 'fim'); assert.deepEqual(e.fim.q, [0]); assert.equal(e.ult.rolos, undefined);
  const dois = c([[1, 0], [1, 1], [1, 2], [2, 0, 1], [2, 1, 1], [2, 2, 1]]);
  for (const [a, b, q] of [[3, 9, [1]], [9, 3, [0]], [7, 7, [0, 1]]]) { e = passa(mesa(dois, { pontos: { 0: a, 1: b } })); e.passo = 'agir'; e = passa(e); assert.deepEqual(e.fim.q, q); }
  // o primeiro a completar ganha o ponto extra uma vez só, e ele entra no desempate
  e = passa(mesa(dois, { pontos: { 0: 7, 1: 7 }, bonus: 1 })); assert.deepEqual(e.pontos, { 0: 8, 1: 7 }); assert.equal(e.abriu, 0); assert.equal(e.ult.bonus, 1); e.passo = 'agir'; e = passa(e); assert.deepEqual(e.pontos, { 0: 8, 1: 7 }); assert.deepEqual(e.fim.q, [0]);
  // o último da rodada encerra no próprio turno
  e = passa(mesa(c([[1, 0, 1], [1, 1, 1], [1, 2, 1]]), { vez: 1 })); assert.equal(e.fase, 'fim'); assert.deepEqual(e.fim.q, [1]);
});
test('pular a vez de quem caiu mantém a rodada e o clima', () => {
  const pula = (vez) => R.encerrar(mesa([terra(0, 0, { dono: 1, sem: [1, 0, 0] })], { passo: 'comprar', vez }), vez, null, { dados: [[1, 5]], pulou: true }).estado;
  let e = pula(1); assert.equal(e.vez, 0); assert.equal(e.rodada, 2); assert.equal(e.terras[0].sol, 1); assert.equal(e.ult.pulou, true); e = pula(0); assert.equal(e.vez, 1); assert.equal(e.terras[0].sol, 0); assert.equal(e.oferta.length, 4); assert.equal(e.ult.pulou, true);
});
test('500 partidas automáticas terminam sem perder nenhuma carta', () => {
  for (let k = 0; k < 500; k++) {
    const n = 2 + (k % 4), dados = 1 + (k % 8), seca = R.SECAS[k % 3], mao = R.MAOS[k % 5], meta = [20, 12, 30][k % 3];
    const { e } = partida(n, { mao, meta, dados, seca, primeiro: k % n, estilos: [0, 1, 2, 0, 1, 2], cada: (e, d, val) => {
      const vals = [...e.monte, ...e.oferta, ...Object.values(e.maos).flat()]; assert.equal(new Set(vals).size, vals.length); const cont = [0, 0, 0, 0, 0]; vals.forEach((r) => cont[val.get(r)]++); e.desc.forEach((v) => cont[v]++); assert.deepEqual(cont, [26, 8, 8, 20, 3]);
      assert.deepEqual(e.frutos.map((x, i) => x + e.fdesc[i]), [5, 20, 10]); const pr = Object.values(e.prots || {}).reduce((a, b) => a + b, 0); assert.deepEqual(e.orac.map((x, i) => x + e.odesc[i] + (i === 1 ? pr : 0)), [1, 2, 1]);
      for (const t of e.terras) { assert.ok(t.sol < seca && t.agua < 4); if (!t.sem.some(Boolean)) assert.equal(t.sol + t.agua, 0); if (t.dono === null) assert.ok(!t.sem.some(Boolean)); assert.ok(!(t.sol && t.agua && t.sem.includes(1))); }
      if (e.fase === 'jogo') { assert.ok(e.acoes >= 0); assert.equal(e.oferta.length === 4 || e.passo === 'agir' || !e.monte.length, true); }
    } });
    assert.ok(e.fim.q.length); assert.ok(JSON.stringify(e).length < 9000, JSON.stringify(e).length);
  }
});
