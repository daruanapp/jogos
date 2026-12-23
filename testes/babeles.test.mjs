import test from 'node:test'; import assert from 'node:assert/strict'; import fs from 'node:fs'; import targaryen from 'targaryen';
import * as R from '../babeles/regras.js';
// Banco de mentira: aplica as regras de "revelado" do Firebase e recusa leitura de segredo alheio.
function banco() {
  const oculto = {}, revelado = {};
  return { oculto, revelado,
    por(r) { for (const [p, l] of Object.entries(r.esconder)) for (const [i, v] of Object.entries(l)) { const k = `${p}/${i}`; assert.ok(!(k in oculto), 'segredo regravado ' + k); oculto[k] = v; }
      for (const [k, q] of Object.entries(r.revelar)) { const a = revelado[k], n = String(q); assert.ok(a === undefined || a === n || n === 'todos', `dono trocado em ${k}: ${a} para ${n}`); assert.ok(k in oculto, 'revelou o que não existe ' + k); revelado[k] = n; } },
    ver: (q) => (k) => { assert.ok(revelado[k] === 'todos' || revelado[k] === String(q), `lugar ${q} leu segredo alheio ${k}`); return oculto[k]; } };
}
const S = (l) => l[Math.floor(Math.random() * l.length)];
function conferir(e, b, n) { // nenhuma carta some ou se duplica
  const v = (k) => b.oculto[k], pal = [...Object.values(e.maos).flat(), ...e.pdesc, ...e.ideias.flat()].map(v).filter((x) => x[0] === 'P'), con = [...Object.values(e.cons).flat().map((c) => v(c.r)), ...e.torre.flat().map((c) => 'C' + c), ...e.ideias.flat().map(v).filter((x) => x[0] === 'C')];
  if (e.pend && ['ideia', 'trocada'].includes(e.pend.t)) (v(e.pend.r)[0] === 'P' ? pal : con).push(v(e.pend.r));
  const falta = e.fase === 'fim' && !e.fim.ganhou ? 1 : 0, tp = [5 * n + [0, 0, 16, 17, 18, 19][n]][0], tc = n + [0, 0, 10, 9, 8, 8][n];
  assert.equal(pal.length + con.length + falta, tp + tc); if (!falta) { assert.equal(pal.length, tp); assert.equal(con.length, tc); }
  assert.equal(new Set(con).size, con.length, 'construção duplicada'); const novas = pal.filter((x) => x[2] > 3); assert.equal(new Set(novas).size, novas.length, 'palavra nova duplicada');
  const mats = [...Object.values(e.mat).flat().map(v)], c = R.contar(mats).map((x, i) => x + e.md[i]); for (let i = e.mm.topo; i < e.mm.n; i++) c[v(`m${e.p}-${e.mm.k}/${i}`)]++; assert.deepEqual(c, [9, 9, 9, 9], 'materiais');
  for (const q of e.ordem) { const os = e.maos[q].map((k) => R.palavraDe(v(k)).ordem); assert.equal(new Set(os).size, os.length, 'ordem repetida na mão'); if (!e.conf) assert.equal(os.length, 4); }
  e.torre.forEach((l, i) => { assert.ok(l.length <= R.CAMADAS[i]); if (i && l.length) assert.equal(e.torre[i - 1].length, R.CAMADAS[i - 1]); });
}
function partida(n, conf, esperto) {
  const b = banco(), ordem = R.embaralhar([0, 1, 2, 3, 4].slice(0, n)); let r = R.preparar({ partida: 1, ordem, primeiro: S(ordem), confusao: conf }); b.por(r); let e = r.estado; const vistos = new Set();
  const faz = (x) => { b.por(x); e = x.estado; assert.ok(JSON.stringify(e).length < 6000); conferir(e, b, n); };
  for (let g = 0; g < 4000 && e.fase === 'jogo'; g++) {
    const ex = R.excedidos(e); if (ex.length) { vistos.add('excesso'); const q = S(ex), v = b.ver(q); faz(R.descartar(e, q, R.embaralhar(e.mat[q]).slice(R.LIMITE), v)); continue; }
    const p = e.pend; if (p) { const q = p.q, v = b.ver(q), outros = e.ordem.filter((x) => x !== q); vistos.add(p.t);
      if (p.t === 'ideia') faz(R.guardarIdeia(e, q, v)); else if (p.t === 'trocada') faz(R.guardarTrocada(e, q, v));
      else if (p.t === 'ordem' && p.o === 0) faz(R.erguer(e, q, S(R.possiveis(e, q, v)).r, v));
      else if (p.t === 'ordem' && p.o === 2) faz(R.repartir(e, q, R.embaralhar([...e.mat[q], ...e.cons[q].map((c) => c.r)]).slice(0, Math.floor(Math.random() * 4)).map((r) => ({ r, para: S(outros) })), v));
      else if (p.t === 'ordem') faz(R.mostrarVarias(e, q, R.embaralhar([...e.maos[q], ...e.cons[q].filter((c) => c.v === undefined).map((c) => c.r)]).slice(0, Math.floor(Math.random() * 3)), v));
      else { const c = v(p.r), a = R.castigo(e, q, c); vistos.add('f' + c); faz(R.confundir(e, q, a.tirar ? S(a.tirar) : a.descartar !== undefined ? R.embaralhar(e.mat[q]).slice(0, a.descartar) : S(e.maos[q]), v)); } continue; }
    if (!e.acoes) { faz(R.pegarIdeia(e, e.vez)); continue; }
    const q = S(e.ordem.filter((x) => x !== e.vez && !e.mesa[x])), x = Math.random();
    if (q === undefined || x < .08) { const v = b.ver(e.vez); faz(R.mostrarUma(e, e.vez, S([...e.maos[e.vez], ...e.cons[e.vez].filter((c) => c.v === undefined).map((c) => c.r)]), v)); continue; }
    if (x < .25 && !esperto) { faz(R.naoEntendi(e, q)); continue; }
    const v = b.ver(q); let k = S(e.maos[q]); if (esperto) { const alvo = e.ordem.filter((y) => y !== e.vez && !e.mesa[y]).map((y) => [y, e.maos[y].find((m) => R.palavraDe(b.oculto[m]).ordem === 0)]).find(([y, m]) => m && R.possiveis(e, y, (z) => b.oculto[z]).length); if (alvo) { faz(R.entender(e, alvo[0], alvo[1], b.ver(alvo[0]))); continue; } const aj = e.maos[q].find((m) => R.palavraDe(b.oculto[m]).ordem === 1); if (aj && Math.random() < .85) k = aj; }
    faz(R.entender(e, q, k, v));
  }
  assert.equal(e.fase, 'fim'); if (e.fim.ganhou) assert.equal(e.torre.flat().length, 10); return { e, vistos };
}
test('as cartas batem com o jogo original', () => {
  assert.equal(R.CONSTRUCOES.length, 16); for (const a of Object.keys(R.ARTES)) assert.equal(R.CONSTRUCOES.filter((c) => c.arte === a).length, 4);
  assert.equal(new Set(R.CONSTRUCOES.map((c) => [...c.custo].sort().join())).size, 16, 'custos repetidos'); assert.deepEqual(R.contar(R.CONSTRUCOES.flatMap((c) => c.custo)), [12, 12, 12, 12]);
  assert.equal(R.CONFUSOES.length, 9); assert.equal(new Set(R.PALAVRAS).size, 10);
});
test('preparo de 2 a 5 jogadores', () => {
  for (const [n, d1] of [[2, 13], [3, 13], [4, 13], [5, 14]]) { const r = R.preparar({ partida: 3, ordem: [0, 1, 2, 3, 4].slice(0, n), primeiro: 0 }), e = r.estado; assert.deepEqual(e.ideias.map((l) => l.length), [d1, 7, 4, 2]);
    for (const q of e.ordem) { assert.equal(e.maos[q].length, 4); assert.equal(e.mat[q].length, 3); assert.equal(e.cons[q].length, 1); const vs = e.maos[q].map((k) => r.esconder.c3[k.split('/')[1]]); assert.equal(vs.filter((v) => v[2] > 3).length, 1, 'uma palavra nova'); assert.deepEqual(vs.map((v) => +v[1]).sort(), [0, 1, 2, 3]); } }
  assert.throws(() => R.preparar({ partida: 1, ordem: [0], primeiro: 0 }), /2 a 5/);
});
test('1.200 partidas ao acaso, com e sem Confusão', () => { const v = new Set(); for (let i = 0; i < 1200; i++) for (const x of partida(2 + i % 4, i % 2 === 1, false).vistos) v.add(x); for (const x of ['excesso', 'ideia', 'trocada', 'ordem', ...R.CONFUSOES.map((_, i) => 'f' + i)]) assert.ok(v.has(x), 'faltou exercitar ' + x); });
test('dá para ganhar jogando bem', () => { for (const n of [2, 3, 4, 5]) { let g = 0; for (let i = 0; i < 150; i++) g += partida(n, false, true).e.fim.ganhou; console.log(`${n} jogadores: ${Math.round(g / 1.5)}% de vitórias com um robô que sabe todas as palavras e joga ao acaso no resto`); assert.ok(g > 0); } });
test('perde ao pegar a última ideia com a camada aberta, e só nesse caso', () => {
  const r = R.preparar({ partida: 1, ordem: [0, 1], primeiro: 0 }), b = banco(); b.por(r); const e = r.estado; e.acoes = 0; e.ideias[0] = e.ideias[0].slice(0, 1); let f = R.pegarIdeia(e, 0).estado; assert.equal(f.fase, 'fim'); assert.equal(f.fim.ganhou, 0);
  e.torre[0] = [0, 1, 2, 3]; f = R.pegarIdeia(e, 0).estado; assert.equal(f.fase, 'jogo'); assert.equal(R.monteAtual(f), 1);
});
test('jogadas fora de hora são recusadas', () => {
  const r = R.preparar({ partida: 1, ordem: [0, 1, 2], primeiro: 0 }), b = banco(); b.por(r); const e = r.estado, v = b.ver(1);
  assert.throws(() => R.entender(e, 0, e.maos[0][0], b.ver(0)), /você quem dá/); assert.throws(() => R.entender(e, 1, e.maos[2][0], v), /não está com você/); assert.throws(() => R.mostrarUma(e, 1, e.maos[1][0], v), /Não é a sua vez/); assert.throws(() => R.pegarIdeia(e, 0), /duas ações/);
  e.mesa[1] = 1; assert.throws(() => R.naoEntendi(e, 1), /na mesa/); delete e.mesa[1]; e.acoes = 0; assert.throws(() => R.naoEntendi(e, 1), /já foram/); e.acoes = 1; e.mat[2] = Array(8).fill('m1-0/0'); assert.throws(() => R.naoEntendi(e, 1), /Espere/);
});
test('as regras do banco que já estão publicadas aceitam 5 lugares', () => {
  const regras = JSON.parse(fs.readFileSync(new URL('../firebase/regras.json', import.meta.url))), db = targaryen.database(regras, {}, Date.now()).as({ uid: 'u0' }); const agora = db.timestamp ?? Date.now();
  const w = db.update('salas/babeles/BCDF', { info: { criada: { '.sv': 'timestamp' }, lugares: { 0: true, 1: true, 2: true, 3: true, 4: true } }, 'jogadores/0': { uid: 'u0', nome: 'Ana' }, 'membros/u0': '0' }, undefined, agora); assert.ok(w.allowed, w.info);
});
