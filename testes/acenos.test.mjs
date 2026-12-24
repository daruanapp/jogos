import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../acenos/regras.js'; import { PALAVRAS, CATEGORIAS } from '../acenos/palavras.js';
const conta = (e) => [...e.monte, ...(e.turno ? [...e.turno.fora, ...e.turno.acertos, ...(e.turno.carta === null ? [] : [e.turno.carta])] : [])];
const ate = (d = 2, o = {}) => { let e = R.preparar({ duplas: d, ...o }); while (e.fase === 'curadoria') e = R.pronto(R.ver(e)); return e; };
const vez = (e) => { if (e.abre) e = R.abrirRodada(e); if (e.maoDe[e.vez] === null) e = R.escolher(e, 0); return R.comecar(e); };

test('a lista: 300 palavras, 120, 100 e 80 por nível, sem repetir e sem Deus, Jesus ou o Espírito Santo', () => {
  assert.equal(PALAVRAS.length, 300); assert.equal(new Set(PALAVRAS.map((x) => x.palavra.toLowerCase())).size, 300);
  assert.deepEqual([1, 2, 3].map((n) => R.palavras([n]).length), [120, 100, 80]);
  for (const x of PALAVRAS) { assert.ok(x.dica && /\d+:\d+/.test(x.ref) && CATEGORIAS[x.categoria], x.palavra); assert.ok(!/\b(Deus|Jesus|Cristo|Espírito)\b/.test(x.palavra) || x.palavra === 'Armadura de Deus', x.palavra); }
});
test('curadoria: 40 cartas divididas por igual, ou quase, de 2 a 6 duplas', () => {
  for (let d = 2; d <= 6; d++) { const e = R.preparar({ duplas: d, estrelas: [1, 2, 3] }), t = e.maos.map((m) => m.length); assert.equal(e.maos.length, d * 2); assert.equal(R.soma(t), 40); assert.ok(Math.max(...t) - Math.min(...t) <= 1); assert.equal(new Set(e.maos.flat()).size, 40); }
  assert.throws(() => R.preparar({ duplas: 1 })); assert.throws(() => R.preparar({ duplas: 7 }));
});
test('curadoria: troca quantas quiser, do mesmo nível, e a que sai não volta', () => {
  let e = R.ver(R.preparar({ duplas: 2, estrelas: [2] })); const saiu = new Set();
  for (let i = 0; i < 60; i++) { const c = e.maos[0][i % 10]; saiu.add(c); e = R.trocar(e, c); assert.ok(!e.maos.flat().some((x) => saiu.has(x))); assert.ok(e.maos.flat().every((x) => PALAVRAS[x].estrelas === 2)); }
  assert.throws(() => R.trocar(e, e.maos[0][0]), /Acabaram/); assert.throws(() => R.trocar(e, e.maos[1][0]));
  assert.equal(new Set(e.maos.flat()).size, 40);
});
test('jogar de novo evita as cartas da partida anterior', () => {
  const a = R.preparar({ duplas: 2 }).maos.flat(), b = R.preparar({ duplas: 2, recentes: a }).maos.flat(); assert.ok(!b.some((c) => a.includes(c)));
  assert.equal(new Set(R.preparar({ duplas: 2, estrelas: [3], recentes: R.palavras([3]) }).maos.flat()).size, 40);
});
test('rodada 1: não tem erro nem pular', () => { const e = vez(ate()); assert.throws(() => R.marcar(e, 'erro', 9e3)); assert.throws(() => R.marcar(e, 'pulo', 9e3)); assert.equal(R.marcar(e, 'acerto', 9e3).turno.acertos.length, 1); });
test('o baralho alterna entre os dois da dupla, e só pergunta na primeira vez', () => {
  let e = ate(3); const quem = [[], [], []];
  for (let i = 0; i < 12; i++) { if (e.abre) e = R.abrirRodada(e); if (i < 3) { assert.equal(e.maoDe[e.vez], null); assert.throws(() => R.comecar(e)); e = R.escolher(e, i % 2); } else assert.notEqual(e.maoDe[e.vez], null); quem[e.vez].push(R.comBaralho(e)); assert.equal(R.dupla(R.adivinha(e)), e.vez); assert.notEqual(R.adivinha(e), R.comBaralho(e)); e = R.seguir(R.acabarTempo(R.comecar(e))); }
  for (const l of quem) { assert.equal(l.length, 4); assert.equal(l[0], l[2]); assert.equal(l[1], l[3]); assert.notEqual(l[0], l[1]); }
});
test('acabou o tempo: a carta da mão volta ao monte', () => { let e = vez(ate()); const c = e.turno.carta; e = R.marcar(e, 'acerto', 5000); const d = e.turno.carta; e = R.acabarTempo(e); assert.ok(e.monte.includes(d) && !e.monte.includes(c)); e = R.seguir(e); assert.equal(e.monte.length, 39); assert.equal(R.soma(e.pontos.flat()), 1); });
test('erradas e puladas só voltam na vez da próxima dupla', () => {
  let e = ate(); while (e.rodada === 0) { e = vez(e); while (!e.turno.fim) e = R.marcar(e, 'acerto', 9000); e = R.seguir(e); }
  assert.equal(e.rodada, 1); assert.equal(e.monte.length, 40); e = vez(e); const sep = [];
  for (let i = 0; i < 40; i++) { sep.push(e.turno.carta); e = R.marcar(e, i % 2 ? 'erro' : 'pulo', 9000); if (e.turno.carta !== null) assert.ok(!sep.includes(e.turno.carta)); }
  assert.equal(e.turno.fim, 'separadas'); e = R.seguir(e); assert.equal(e.monte.length, 40); assert.equal(e.rodada, 1);
});
test('o monte acaba antes do tempo: a próxima dupla abre a rodada seguinte', () => { let e = vez(ate()); const d = e.vez; for (let i = 0; i < 40; i++) e = R.marcar(e, 'acerto', 9000); assert.equal(e.turno.fim, 'monte'); e = R.seguir(e); assert.equal(e.rodada, 1); assert.equal(e.vez, (d + 1) % 2); assert.ok(e.abre); assert.equal(R.comecar(R.escolher(R.abrirRodada(e), 1)).turno.resta, 30000); });
test('desfazer volta à última carta, com o tempo que faltava', () => {
  let e = vez(ate()); const a = e.turno.carta; e = R.marcar(e, 'acerto', 20000); const b = e.turno.carta; e = R.desfazer(R.parar(e, 18000));
  assert.equal(e.turno.carta, a); assert.equal(e.monte.at(-1), b); assert.equal(e.turno.resta, 18000); assert.equal(e.turno.acertos.length, 0); assert.throws(() => R.desfazer(e)); assert.equal(new Set(conta(e)).size, 40);
  for (let i = 0; i < 40; i++) e = R.marcar(e, 'acerto', 7000); e = R.desfazer(e); assert.equal(e.turno.fim, ''); assert.equal(e.turno.resta, 7000); assert.equal(e.turno.acertos.length, 39);
});
test('depois do tempo, dá para corrigir a última carta e desistir da correção', () => {
  let e = vez(ate()); e = R.acabarTempo(R.marcar(e, 'acerto', 100)); assert.throws(() => R.desfazer(e)); e = R.corrigir(e); assert.equal(e.turno.acertos.length, 0); assert.equal(e.turno.fora.length, 1); e = R.corrigir(e); assert.equal(e.turno.acertos.length, 1); assert.equal(e.turno.fora.length, 0);
});
test('partidas inteiras ao acaso: nenhuma carta some, 120 pontos no total, empate divide a vitória', () => {
  let empates = 0;
  for (let k = 0; k < 400; k++) {
    let e = ate(2 + (k % 5), { estrelas: [1 + (k % 3)] }), v = 0; const sorteada = e.vez; assert.ok(sorteada < e.duplas);
    while (e.fase === 'jogo') {
      e = vez(e); if (++v > 900) assert.fail('não acaba'); const m = R.acaso(9);
      for (let i = 0; i < m && !e.turno.fim; i++) { const t = e.rodada ? ['acerto', 'acerto', 'erro', 'pulo'][R.acaso(4)] : 'acerto'; e = R.marcar(e, t, 25000 - i * 2000); assert.equal(new Set(conta(e)).size, 40 - R.soma(e.pontos.map((l) => l[e.rodada]))); if (!R.acaso(8)) e = R.desfazer(e); }
      if (!e.turno.fim) e = R.acabarTempo(e); if (e.turno.hist.length && e.turno.fim === 'tempo' && !R.acaso(6)) e = R.corrigir(e); e = R.seguir(e);
    }
    for (let r = 0; r < 3; r++) assert.equal(R.soma(e.pontos.map((l) => l[r])), 40);
    const t = e.pontos.map(R.soma), m = Math.max(...t); assert.deepEqual(e.venceram, t.flatMap((x, d) => (x === m ? [d] : []))); if (e.venceram.length > 1) empates++;
  }
  assert.ok(empates > 0);
});
