import test from 'node:test'; import assert from 'node:assert/strict'; import { createRequire } from 'node:module';
const J = createRequire(import.meta.url)('../joio/js/motor.js'); const { criarPiloto, TEMPO, CHANCE_DE_MENTIR } = await import('../joio/js/piloto.js');
let sem = 1; const acaso = (n) => { sem = (sem + 0x6D2B79F5) | 0; let t = Math.imul(sem ^ (sem >>> 15), 1 | sem); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return Math.floor((((t ^ (t >>> 14)) >>> 0) / 4294967296) * n); }; const P = criarPiloto(J, acaso), um = (l) => l[acaso(l.length)];
const PAPEIS = J.PERSONAGENS.map((p) => p.id);

/** Uma partida inteira com robôs. escolha: como responder; fora: slots que nunca respondem. */
function jogar(n, { fora = [], escolha, papeis, maxDias = 60, olhar } = {}) {
  let agora = 1e6, cont = 0; const caixa = {}, falas = [], votos = {}, msgs = [];
  const ctx = { get agora() { return agora; }, enviar: (slot, o) => { const id = `m${++cont}`; caixa[id] = { slot, o: JSON.parse(JSON.stringify(o)) }; msgs.push({ slot, o, agora, id }); return [id, 1]; }, falar: (t) => falas.push({ t, agora }), online: (s) => !fora.includes(s), votou: (s, v) => votos[s] === v };
  const lista = P.permitidos(n), l = papeis || P.sortearPapeis(lista, n), f = P.fichas(l, null, n);
  let D = P.montar({ lugares: f.map((x, i) => ({ slot: i, nome: `J${i}`, ficha: x })), lista: null, seg: 2 }, ctx); const info = { falas, msgs, caixa, noites: 0, dormiu: 0 };
  for (let i = 0; i < n; i++) P.receber(D, i, { k: 'visto' }, ctx);
  const feitos = new Set(); let g = 0, ult = 0, dias = 0;
  while (D.etapa !== 'fim') {
    if (++g > 4e5) throw new Error(`não acaba: ${D.etapa} ${JSON.stringify(D.noite)}`);
    agora += 500; const mudou = P.tique(D, ctx); olhar?.(D, ctx);
    if (mudou) { D = JSON.parse(JSON.stringify(D)); const pub = JSON.stringify({ ...P.publico(D, ctx), ev: 0, res: 0 }); if (D.etapa !== 'fim') for (const r of PAPEIS) if (pub.includes(`"${r}"`)) throw new Error('papel no estado público: ' + r); assert.ok(pub.length < 19000); }
    if (D.etapa === 'numeros') D.noite.vivos.forEach((id) => { const s = D.mapa[id]; if (!fora.includes(s) && acaso(6) === 0) P.receber(D, s, { k: 'pronto' }, ctx); });
    if (D.etapa === 'chamada' && D.noite.sub === 'tela' && !feitos.has(D.noite.msg)) { const m = caixa[D.noite.msg]; if (!fora.includes(m.slot) && acaso(4) === 0) { feitos.add(D.noite.msg); const o = m.o; let r = { ok: 1 };
      if (o.t === 'esc') { r = escolha?.(D, m.slot, o); if (!r) { const a = [...o.ok]; const x = []; while (x.length < o.q) x.push(a.splice(acaso(a.length), 1)[0]); r = o.ps && acaso(12) === 0 ? { ps: 1 } : { a: x }; } } if (o.t === 'dis') r = { a: [um(o.ok)] }; P.receber(D, m.slot, { k: 'resp', id: D.noite.msg, r }, ctx); } }
    if (D.etapa === 'dia') { if (D.ini !== ult) { ult = D.ini; if (++dias > maxDias) return { D, ...info, dias, cansou: true }; }
      const s = D.estado, vivos = s.players.filter((p) => p.alive);
      if (s.pendingNomination && D.dia.def && acaso(10) === 0) P.receber(D, D.mapa[s.pendingNomination.targetId], { k: 'defesa', n: D.dia.def.n }, ctx);
      else if (D.dia.vot && !D.dia.vot.fim && D.dia.vot.pronto !== 1) { D.dia.vot.pronto = 1; s.players.forEach((p) => { votos[D.mapa[p.id]] = acaso(100) < 55 && !fora.includes(D.mapa[p.id]) ? D.dia.vot.n : ''; }); }
      else if (!s.pendingNomination && acaso(15) === 0) { const p = um(vivos), slot = D.mapa[p.id]; const q = fora.includes(slot) ? 5 : acaso(10);
        if (q < 3) P.receber(D, slot, { k: 'indicar', alvo: um(vivos).id }, ctx); else if (q < 8) P.receber(D, slot, { k: 'encerrar', on: 1 }, ctx); else if (q === 8) P.receber(D, slot, { k: 'anjo', alvo: um(vivos).id }, ctx); else P.receber(D, slot, { k: 'frase', sobre: um(vivos).id, tipo: 'papel', valor: um(PAPEIS) }, ctx); } }
  }
  return { D, ...info, dias, agora };
}
/** Separa as falas por noite e confere a sequência de chamadas. */
function noites(falas) { const l = []; for (const f of falas) { if (/Vejam o número/.test(f.t)) l.push([]); const m = /^Número (\d+)\. (Abra|Feche)/.exec(f.t); if (m) l.at(-1).push([+m[1], m[2], f.agora]); } return l; }

test('de 5 a 15 jogadores, a noite chama só quem precisa, e a conta não cai quando alguém morre', () => {
  let total = 0, curtas = 0, fingidas = 0, vivas = 0; const menos = {};
  for (let k = 0; k < 440; k++) { const n = 5 + (k % 11), planos = []; let teto, com = 0;
    const { D, falas } = jogar(n, { olhar: (D) => { if (D.etapa !== 'numeros' || planos[D.estado.round - 1]) return; const N = D.noite, s = D.estado, ids = N.ordem.filter(Boolean); teto ??= D.teto; assert.equal(D.teto, teto, 'a base não muda');
      const age = new Set(J.passosDaNoite(s).filter((x) => !x.feito).map((x) => x.playerId)); for (const id of [...age, ...Object.keys(N.avisos)]) assert.ok(ids.includes(id), 'quem tem o que ver é chamado'); const u = J.comPapel(s, 'usurpador'), at = J.passosDaNoite(s).find((x) => x.tipo === 'ataque');
      if (u?.alive && at) assert.ok(ids.indexOf(u.id) > ids.indexOf(at.playerId), 'o Usurpador vem depois do ataque'); for (const id of ids) assert.ok(age.has(id) || N.avisos[id] || id === u?.id, 'ninguém é chamado à toa'); assert.equal(new Set(ids).size, ids.length);
      assert.ok(ids.every((id) => s.players.find((p) => p.id === id).alive)); assert.ok(N.total <= n && N.total >= teto && N.total <= teto + 1, `${N.total} chamadas, base ${teto}, ${n} jogadores`); assert.equal(N.ordem.length, N.total);
      const nums = N.vivos.map((id) => N.num[id]); assert.equal(new Set(nums).size, nums.length); for (const id of N.vivos) assert.equal(N.num[id] <= N.total, ids.includes(id)); fingidas += N.total - ids.length; vivas += ids.length; planos[s.round - 1] = N.total; menos[n] = Math.max(menos[n] || 0, n - N.total); } }), l = noites(falas);
    assert.ok(['good', 'evil'].includes(D.estado.winner)); assert.equal(D.estado.inconsistency, null);
    l.forEach((x, i) => { total++; const abre = x.filter((y) => y[1] === 'Abra'); const interrompida = i === l.length - 1 && abre.length < planos[i]; if (interrompida) curtas++; else assert.equal(abre.length, planos[i], `${n} jogadores, noite ${i + 1}`); abre.forEach((y, q) => assert.equal(y[0], q + 1));
      for (let q = 0; q + 1 < x.length; q += 2) { assert.equal(x[q][0], x[q + 1][0]); assert.equal(x[q + 1][1], 'Feche'); assert.ok(x[q + 1][2] - x[q][2] >= TEMPO.minimo, 'pausa mínima'); if (x[q + 2]) assert.ok(x[q + 2][2] - x[q + 1][2] >= TEMPO.entre); } }); }
  console.log(`     ${total} noites, ${curtas} interrompidas porque a partida acabou nelas; ${vivas} chamadas de verdade e ${fingidas} fingidas; até quantas a menos que a mesa: ${JSON.stringify(menos)}`); assert.ok(fingidas > 100);
});
test('a chamada fingida cai em qualquer lugar da noite, e quem não é chamado sabe disso pelo próprio celular', () => {
  const pos = {}; let fora = 0; for (let k = 0; k < 500; k++) { jogar(7, { maxDias: 3, olhar: (D) => { if (D.etapa === 'numeros' && D.estado.round === 2 && !D.contou) { D.contou = 1; D.noite.ordem.forEach((id, i) => { if (!id) pos[i + 1] = (pos[i + 1] || 0) + 1; }); } } }).msgs.forEach((m) => { if (m.o.t === 'num' && m.o.fora) fora++; }); }
  assert.ok(Object.keys(pos).length >= 6, JSON.stringify(pos)); assert.ok(fora > 500);
});
test('cada mensagem da noite vai só para quem foi chamado, e quem morreu não recebe nada', () => {
  for (let k = 0; k < 120; k++) { let mortos = new Set(); const n = 5 + (k % 11); jogar(n, { olhar: (D) => { if (D.etapa === 'chamada' && D.noite.sub === 'tela') { const id = D.noite.ordem[D.noite.k], s = D.mapa[id]; assert.ok(D.noite.vivos.includes(id)); assert.equal(D.msgs[s].end[0], D.noite.msg); for (const [x, m] of Object.entries(D.msgs)) if (+x !== s) assert.equal(m.t, 'num'); } } }); }
});
test('o Neófito e o Perseguidor nunca recebem a verdade sobre si', () => {
  let neo = 0, per = 0; for (let k = 0; k < 400; k++) { const n = 5 + (k % 11), base = P.sortearPapeis(P.permitidos(n), n), v = base.findIndex((r) => J.categoria(r) === 'visitante'); base[v] = k % 2 ? 'neofito' : 'perseguidor';
    const { D, msgs } = jogar(n, { papeis: [...new Set(base)].length === base.length ? base : undefined }); const p = D.estado.players.find((x) => x.initialRoleId === (k % 2 ? 'neofito' : 'perseguidor')); if (!p) continue; const s = D.mapa[p.id], meus = msgs.filter((m) => m.slot === s).map((m) => m.o);
    if (k % 2) { neo++; const ap = p.apparentRoleId; assert.equal(meus[0].r, ap); for (const m of meus) { assert.ok(!m.r || m.r === ap, JSON.stringify(m)); if (m.k === 'papel') assert.ok(m.p !== 'neofito' || m.a[0] !== p.id); if (m.k === 'dupla' && m.a) assert.ok(!m.a.includes(p.id)); } }
    else { per++; const ini = D.estado.players.find((x) => x.initialRoleId === 'inimigo'), eq = meus.find((m) => m.t === 'equipe'), eqI = msgs.filter((m) => m.slot === D.mapa[ini.id]).map((m) => m.o).find((m) => m.t === 'equipe'); assert.equal(meus[0].r, 'inimigo'); assert.ok(meus.every((m) => !m.r || m.r === 'inimigo')); assert.equal(eq.bl.length, 3); assert.equal(eqI.bl.length, 3); if (n > 7) assert.equal(eq.al.length, eqI.al.length); } }
  assert.ok(neo > 150 && per > 150);
});
test('mentira: perto de 75% nas perguntas novas, a mesma resposta para a mesma pergunta, e verdade para quem está livre', () => {
  const c = [0, 0, 0, 0]; let iguais = 0, livres = 0;
  for (let k = 0; k < 900; k++) { const n = 5 + (k % 11), base = P.sortearPapeis(P.permitidos(n), n); if (!base.includes('neofito')) base[base.findIndex((r) => J.categoria(r) === 'visitante')] = 'neofito'; const { D } = jogar(n, { papeis: base });
    for (const [id, l] of Object.entries(D.ouvidas)) l.forEach((x, i) => { c[x.m]++; const ch = (y) => `${y.r}|${[...y.q].sort()}`, antes = l.slice(0, i).filter((y) => ch(y) === ch(x)).at(-1); if (x.m === 2) { assert.deepEqual(x.a, antes.a); iguais++; } if (x.m === 1 || x.m === 3) assert.ok(!antes); if (x.m === 0) livres++; }); }
  const t = c[3] / (c[1] + c[3]); console.log(`     verdade ${c[0]}, sorteou verdade ${c[1]}, mentiu ${c[3]} (${Math.round(t * 100)}%), repetiu ${c[2]}`); assert.ok(t > .66 && t < .82, String(t)); assert.ok(iguais > 100 && livres > 500);
});
test('a Profecia enganada não ouve respostas que se contradizem', () => {
  let casos = 0; for (let k = 0; k < 500; k++) { const n = 5 + (k % 8), base = P.sortearPapeis(P.permitidos(n).filter((r) => r !== 'profecia'), n); base[base.findIndex((r) => J.categoria(r) === 'visitante')] = 'neofito'; if (new Set(base).size !== base.length) continue;
    let agora = 0; const ctx = { agora: 0, enviar: () => ['m', 1], falar() {}, online: () => true, votou: () => false }, f = base.map((r) => ({ r, ap: r === 'neofito' ? 'profecia' : r === 'perseguidor' ? 'inimigo' : r })), D = P.montar({ lugares: f.map((x, i) => ({ slot: i, nome: 'J' + i, ficha: x })) }, ctx), eu = D.estado.players.find((p) => p.roleId === 'neofito').id, ids = D.estado.players.map((p) => p.id); D.estado.phase = 'night'; D.estado.round = 1;
    const ouviu = []; for (let q = 0; q < 6; q++) { const a = um(ids), b = um(ids.filter((x) => x !== a)), v = J.prophecyResult(D.estado, a, b); ouviu.push({ q: [a, b], a: P.responder(D, eu, { r: 'profecia', q: [a, b], verdade: v, mentiras: [!v], ativo: false }) }); D.estado.round++; }
    assert.ok(P.possivel(D, 'profecia', ouviu), JSON.stringify(ouviu)); casos++; }
  assert.ok(casos > 300);
});
test('distraído, livre e distraído de novo: repete o que ouviu por último', () => {
  const ctx = { agora: 0, enviar: () => ['m', 1], falar() {}, online: () => true, votou: () => false }, D = P.montar({ lugares: P.fichas(['inimigo', 'discernimento', 'fe', 'milagre', 'incredulo'], null, 5).map((x, i) => ({ slot: i, nome: 'J' + i, ficha: x })) }, ctx), id = D.estado.players.find((p) => p.roleId === 'discernimento').id;
  const q = ['j9', 'j8'], pede = (ativo, verdade) => { D.estado.round++; return P.responder(D, id, { r: 'discernimento', q, verdade, mentiras: [0, 1, 2].filter((x) => x !== verdade), ativo }); };
  const a = pede(false, 1), b = pede(false, 1); assert.equal(a, b); assert.equal(pede(true, 1), 1); assert.equal(pede(false, 1), 1); assert.equal(pede(false, 2), 1); assert.equal(pede(true, 2), 2);
});
test('sem resposta em 40 segundos, a vez passa; o Servo recebe um sorteio; a partida não trava', () => { let sorteios = 0;
  for (let k = 0; k < 40; k++) { const n = 7 + (k % 9), base = P.sortearPapeis(P.permitidos(n), n); if (k % 2 && !base.includes('servo')) base[base.findIndex((r) => J.categoria(r) === 'visitante')] = 'servo'; const { falas, msgs } = jogar(n, { fora: [0, 1], maxDias: 12, papeis: base }); sorteios += msgs.filter((m) => m.o.t === 'sorteado').length; for (const x of noites(falas)) for (let q = 0; q + 1 < x.length; q += 2) assert.ok(x[q + 1][2] - x[q][2] <= 4 * TEMPO.limite); } assert.ok(sorteios > 0);
});
test('quem indicou só abre a votação depois de 1 minuto, e o dia só acaba com mais da metade dos vivos', () => {
  let agora = 0; const caixa = [], ctx = { get agora() { return agora; }, enviar: (s, o) => { caixa.push([s, o]); return ['m' + caixa.length, 1]; }, falar() {}, online: () => true, votou: () => false }, D = P.montar({ lugares: P.fichas(['inimigo', 'fe', 'milagre', 'carpideira', 'incredulo', 'anjo'], null, 6).map((x, i) => ({ slot: i, nome: 'J' + i, ficha: x })) }, ctx);
  for (let i = 0; i < 6; i++) P.receber(D, i, { k: 'visto' }, ctx); while (D.etapa !== 'dia') { agora += 500; P.tique(D, ctx); if (D.etapa === 'numeros') for (let i = 0; i < 6; i++) P.receber(D, i, { k: 'pronto' }, ctx); if (D.etapa === 'chamada' && D.noite.sub === 'tela') P.receber(D, D.mapa[D.noite.ordem[D.noite.k]], { k: 'resp', id: D.noite.msg, r: { ps: 1 } }, ctx); }
  const id = (i) => D.estado.players.find((p) => D.mapa[p.id] === i).id; for (const i of [0, 1, 2]) assert.ok(P.receber(D, i, { k: 'encerrar', on: 1 }, ctx)); assert.equal(D.etapa, 'dia'); assert.ok(P.receber(D, 4, { k: 'indicar', alvo: id(5) }, ctx)); assert.equal(Object.keys(D.dia.encerrar).length, 0, 'uma indicação nova zera os pedidos');
  const nd = D.dia.def.n; assert.ok(!P.receber(D, 3, { k: 'defesa', n: nd }, ctx)); assert.ok(!P.receber(D, 4, { k: 'defesa', n: nd }, ctx)); assert.ok(!P.receber(D, 0, { k: 'encerrar', on: 1 }, ctx)); agora += TEMPO.defesa; assert.ok(!P.receber(D, 3, { k: 'defesa', n: nd }, ctx)); assert.ok(P.receber(D, 4, { k: 'defesa', n: nd }, ctx));
  while (!D.dia.vot.ok) { agora += 300; P.tique(D, ctx); } for (const i of [0, 1, 2]) P.receber(D, i, { k: 'encerrar', on: 1 }, ctx); assert.equal(D.etapa, 'dia'); P.receber(D, 3, { k: 'encerrar', on: 1 }, ctx); assert.equal(D.etapa, 'resultado');
});
test('lista do grupo: diz o que falta, e sorteia só entre os marcados, com blefes e ficha falsa de quem sobrou', () => {
  for (let n = 5; n <= 15; n++) { const tudo = P.permitidos(n); assert.equal(P.problemaDaEscolha(tudo, n), '', `todos, com ${n}`); assert.match(P.problemaDaEscolha(tudo.filter((r) => r !== 'inimigo'), n), /Inimigo/); assert.notEqual(P.problemaDaEscolha(['inimigo'], n), ''); }
  let menores = 0; for (let k = 0; k < 600; k++) { const n = 5 + (k % 11); let l = P.permitidos(n); for (const r of [...l].sort(() => acaso(3) - 1)) { const m = l.filter((x) => x !== r); if (!P.problemaDaEscolha(m, n) && acaso(3)) l = m; } if (l.length < P.permitidos(n).length) menores++;
    const papeis = P.sortearPapeis(l, n), f = P.fichas(papeis, l, n), r = J.referencia(n); assert.equal(papeis.length, n); assert.equal(new Set(papeis).size, n); assert.ok(papeis.every((x) => l.includes(x))); assert.equal(papeis.filter((x) => J.categoria(x) === 'membro').length, r.membros);
    const neo = f.find((x) => x.r === 'neofito'); if (neo) { assert.ok(l.includes(neo.ap) && !papeis.includes(neo.ap)); } const ctx = { agora: 0, enviar: () => ['m', 1], falar() {}, online: () => true, votou: () => false }, D = P.montar({ lista: l, lugares: f.map((x, i) => ({ slot: i, nome: 'J' + i, ficha: x })) }, ctx); assert.ok(J.validarPreparo(D.estado).pronto, J.validarPreparo(D.estado).erros[0]); assert.ok(D.estado.enemyBluffs.every((b) => l.includes(b)), 'blefes da lista'); }
  assert.ok(menores > 300);
});
test('as composições prontas também servem', () => { for (const c of J.COMPOSICOES) for (let k = 0; k < 6; k++) { const { D } = jogar(c.jogadores, { papeis: c.papeis }); assert.ok(D.estado.winner); } });
test('depois de uma pausa, a voz diz a mesma frase para quem está vivo e para quem já saiu, e ninguém perde a vez', () => {
  const vistas = {}; for (let k = 0; k < 60; k++) { let conta = acaso(41); jogar(6 + (k % 6), { maxDias: 12, olhar: (D, ctx) => {
    if (D.etapa !== 'chamada' || ++conta % 41) return; const N = D.noite, sub = N.sub, antes = JSON.stringify([N.k, N.msg]), f = []; P.adiar(D, 5000); P.retomar(D, { get agora() { return ctx.agora; }, falar: (t) => f.push(t) });
    assert.equal(f.length, 1); assert.equal(f[0], sub === 'pausa' ? 'Voltamos.' : `Voltamos. Número ${N.k + 1}. Abra os olhos.`); assert.equal(JSON.stringify([N.k, N.msg]), antes); vistas[sub] = (vistas[sub] || 0) + 1; } }); }
  for (const s of ['tela', 'falsa', 'esperar', 'pausa']) assert.ok(vistas[s] > 5, s + ' ' + vistas[s]);
});
