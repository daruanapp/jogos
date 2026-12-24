import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../tempo/regras.js'; import { EVENTOS, LIVROS, SECOES } from '../tempo/eventos.js';
import { ilustracao, feitas } from '../tempo/ilustracoes.js';
const id = (t) => { const l = EVENTOS.filter((x) => x.nome.includes(t)); assert.equal(l.length, 1, t); return l[0].id; };
const base = (mais) => ({ fase: 'jogo', p: 1, n: 0, modo: 'data', caixas: [1], mao: 1, ordem: [0, 1, 2], ativos: [0, 1, 2], vez: 0, rodada: 1, linha: [], monte: [], fora: [], desempate: 0, acertos: [], ult: {}, maos: { 0: [], 1: [], 2: [] }, ...mais });
const todas = (e) => [...e.linha, ...e.monte, ...e.fora, ...Object.values(e.maos).flat()].sort((a, b) => a - b);

test('são 240 cartas, em três grupos, sem nenhum empate', () => {
  assert.equal(EVENTOS.length, 240); assert.equal(LIVROS.length, 66); assert.equal(SECOES.length, 10);
  assert.deepEqual([1, 2, 3].map((x) => R.baralho([x]).length), [100, 70, 70]);
  for (const k of ['porData', 'porLivro', 'nome']) assert.equal(new Set(EVENTOS.map((x) => x[k])).size, 240, k);
});
test('a data ordena de trás para a frente antes de Cristo e pela letra no mesmo ano', () => {
  const ordem = ['Criação', 'Dilúvio', 'Torre de Babel', 'As 10 pragas', 'Primeira Páscoa', 'Travessia do Mar', 'Dez Mandamentos', 'Golias', 'Nascimento de Jesus', 'Batismo de Jesus', 'Crucificação', 'Ressurreição de Jesus', 'Pentecostes', 'Patmos'].map(id);
  assert.deepEqual([...ordem].reverse().sort((a, b) => R.chave('data', a) - R.chave('data', b)), ordem);
});
test('por livro, a ordem é a da Bíblia, não a do tempo', () => {
  const jo = id('Jó perde tudo'), davi = id('Golias'), caminho = id('Emaús'), magos = id('Visita dos magos');
  assert.ok(R.chave('livro', jo) > R.chave('livro', davi)); assert.ok(R.chave('data', jo) < R.chave('data', davi));
  assert.ok(R.chave('livro', magos) < R.chave('livro', caminho));
});
test('quem acerta fica com uma carta a menos; quem erra descarta e compra', () => {
  const [a, b, c, d] = ['Dilúvio', 'Golias', 'Torre de Babel', 'Pentecostes'].map(id), e = base({ linha: [a, b], maos: { 0: [c, d], 1: [d], 2: [d] }, monte: [5, 9] });
  let x = R.colocar(e, 0, c, 1).estado; assert.deepEqual(x.linha, [a, c, b]); assert.deepEqual(x.maos[0], [d]); assert.equal(x.vez, 1); assert.equal(x.ult.ok, true);
  x = R.colocar(e, 0, c, 0).estado; assert.deepEqual(x.linha, [a, b]); assert.deepEqual(x.maos[0], [d, 9]); assert.deepEqual(x.fora, [c]); assert.equal(x.ult.certo, 1);
  assert.throws(() => R.colocar(e, 1, d, 2), R.JogadaInvalida); assert.throws(() => R.colocar(e, 0, 77, 0), R.JogadaInvalida); assert.throws(() => R.colocar(e, 0, c, 3), R.JogadaInvalida);
  assert.deepEqual(e.maos[0], [c, d]);
});
test('a rodada termina antes de alguém vencer', () => {
  const [a, b, c, d] = ['Dilúvio', 'Golias', 'Pentecostes', 'Patmos'].map(id);
  let e = base({ linha: [a], maos: { 0: [b], 1: [c, d], 2: [c, d] }, monte: [1, 2, 3] });
  e = R.colocar(e, 0, b, 1).estado; assert.equal(e.fase, 'jogo'); assert.deepEqual(R.prontos(e), [0]);
  e = R.colocar(e, 1, c, 0).estado; e = R.colocar(e, 2, d, 0).estado; assert.equal(e.fase, 'fim'); assert.deepEqual(e.fim.q, [0]);
});
test('desempate: só quem terminou continua, com uma carta do monte por vez', () => {
  const [a, b, c, d] = ['Dilúvio', 'Golias', 'Pentecostes', 'Patmos'].map(id), [t, j] = ['Torre de Babel', 'Nascimento de Jesus'].map(id);
  let e = base({ linha: [a], maos: { 0: [b], 1: [c], 2: [d, 1] }, monte: [2, 3, 4, 7, j, t] });
  e = R.colocar(e, 0, b, 1).estado; e = R.colocar(e, 1, c, 2).estado; e = R.colocar(e, 2, d, 0).estado;
  assert.equal(e.desempate, 1); assert.deepEqual(e.ativos, [0, 1]); const m0 = e.maos[0][0]; assert.equal(e.maos[0].length, 1);
  // os dois erram: os dois tentam de novo
  const erra = (e) => R.colocar(e, e.vez, e.maos[e.vez][0], R.lugarCerto(e, e.maos[e.vez][0]) ? 0 : e.linha.length).estado, acerta = (e) => R.colocar(e, e.vez, e.maos[e.vez][0], R.lugarCerto(e, e.maos[e.vez][0])).estado;
  e = erra(e); assert.ok(e.fora.includes(m0)); assert.deepEqual(e.maos[0], []); e = erra(e); assert.equal(e.desempate, 2); assert.deepEqual(e.ativos, [0, 1]);
  // os dois acertam: de novo
  e = acerta(acerta(e)); assert.equal(e.fase, 'jogo'); assert.equal(e.desempate, 3);
  // só o segundo acerta: vence
  e = acerta(erra(e)); assert.equal(e.fase, 'fim'); assert.deepEqual(e.fim.q, [1]);
});
test('pular a vez de quem caiu não muda a mão, e no desempate conta como erro', () => {
  let e = R.preparar({ partida: 1, ordem: [0, 1], primeiro: 1 }).estado; assert.equal(e.vez, 1); const m = e.maos[1];
  e = R.pular(e, 1).estado; assert.equal(e.vez, 0); assert.deepEqual(e.maos[1], m); assert.throws(() => R.pular(e, 1), R.JogadaInvalida);
  e = base({ ordem: [0, 1], ativos: [0, 1], linha: [4], desempate: 1, maos: { 0: [5], 1: [] }, monte: [8, 9] }); e = R.pular(e, 0).estado; assert.deepEqual(e.maos[0], []); assert.deepEqual(e.fora, [5]);
});
test('2.000 partidas ao acaso terminam sem perder carta', () => {
  let desempates = 0, divididas = 0;
  for (let k = 0; k < 2000; k++) {
    const n = 2 + (k % 7), ordem = R.embaralhar([0, 1, 2, 3, 4, 5, 6, 7]).slice(0, n), caixas = [[1], [2], [3], [1, 2], [1, 2, 3]][k % 5], modo = k % 2 ? 'data' : 'livro', mao = [undefined, 4, 5, 6][k % 4], bom = [.95, .8, .5, .2][k % 4];
    let e = R.preparar({ partida: 1, ordem, primeiro: ordem[k % n], modo, caixas, mao }).estado; const antes = R.baralho(caixas); assert.equal(e.vez, ordem[k % n]);
    let g = 0; for (; e.fase === 'jogo'; g++) {
      assert.ok(g < 5000); const q = e.vez, c = e.maos[q][R.acaso(e.maos[q].length)], certo = R.lugarCerto(e, c); e = R.colocar(e, q, c, Math.random() < bom ? certo : R.acaso(e.linha.length + 1)).estado;
      assert.deepEqual(todas(e), antes); assert.deepEqual([...e.linha].sort((a, b) => R.chave(modo, a) - R.chave(modo, b)), e.linha); if (e.fase === 'jogo') assert.ok(e.maos[e.vez].length);
    }
    if (e.desempate) desempates++; if (e.fim.q.length > 1) { divididas++; assert.ok(e.monte.length + e.fora.length < e.fim.q.length); } assert.ok(JSON.stringify(e).length < 6000);
  }
  assert.ok(desempates > 50); assert.ok(divididas < 300, `${divididas} divididas`);
});
test('todas as cartas têm ilustração, cada uma diferente e sem texto', () => {
  assert.equal(feitas().length, 240); const l = EVENTOS.map((x) => ilustracao(x.id)); assert.equal(new Set(l).size, 240);
  l.forEach((s, i) => { assert.match(s, /^<svg viewBox="0 0 120 90"/, EVENTOS[i].nome); assert.doesNotMatch(s, /NaN|undefined|<text|url\(|id="/, EVENTOS[i].nome); });
});
