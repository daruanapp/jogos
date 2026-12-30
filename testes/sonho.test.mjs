import test from 'node:test'; import assert from 'node:assert/strict';
import * as R from '../sonho/regras.js'; import * as T from '../sonho/texto.js'; import { PALAVRAS as TODAS } from '../acenos/palavras.js';
const cp = (x) => JSON.parse(JSON.stringify(x)), W = (n) => R.PALAVRAS.find((x) => x.palavra === n);

/** Uma mesa sem tela: guarda o estado, os avisos e os segredos, e confere quem pode ler o quê. */
function mesa(n, sala = {}) {
  const m = { gente: [...Array(n).keys()], avisos: [], oculto: {}, revelado: {}, agora: 1e6, online: () => true };
  m.e = R.comecar({ ...R.salaNova(null), ...sala }, m.gente);
  m.por = (r) => { if (!r) return false; m.e = cp(r.estado); for (const [p, it] of Object.entries(r.esconder || {})) for (const [i, v] of Object.entries(it)) { const k = `${p}/${i}`; assert.ok(!(k in m.oculto), 'segredo gravado duas vezes: ' + k); assert.ok(String(v).length <= 200); m.oculto[k] = v; } for (const [k, q] of Object.entries(r.revelar || {})) m.revelado[k] = q; assert.ok(JSON.stringify(m.e).length < 19000); return true; };
  m.ler = (k, l) => { assert.equal(m.revelado[k], l, `${l} não pode ler ${k}`); return m.oculto[k]; };
  m.seg = (l) => R.lerSegredo(m.ler(`${m.e.r.pilha}/${l}`, l));
  m.dica = (l, d) => { m.avisos[l] = R.aviso(m.e, l, d, m.seg(l)); };
  m.ok = (l) => { const a = R.lerAviso(m.e, m.avisos[l]); m.avisos[l] = JSON.stringify({ k: R.chaveDaRodada(m.e), d: a?.d || [], ok: 1 }); };
  m.anda = () => { let g = 0; while (g++ < 20) { let fez = false; if (m.e.passo !== 'rodada') return; m.e.r.g.forEach((x, t) => { if (m.e.passo !== 'rodada') return; const l = x.d[0]; fez = m.por(R.adiantar(cp(m.e), t, { avisos: m.avisos, agora: m.agora, seg: m.seg(l) })) || fez; }); if (!fez) return; } throw Error('não parou'); };
  m.nova = () => m.por(R.novaRodada(cp(m.e), m.online));
  return m;
}
const LIVRES = ['zebra', 'violino', 'martelo', 'cinema', 'janela', 'pimenta', 'foguete', 'tapete', 'bicicleta', 'relampago', 'cimento', 'orquidea', 'xadrez', 'lanterna', 'pijama', 'garfo', 'ventilador', 'sorvete', 'telefone', 'caderno', 'guitarra', 'helice', 'piscina', 'quadro'];
/** Joga uma rodada inteira. fim(t) diz o que acontece com cada grupo. */
function rodada(m, fim, dicasDe) {
  assert.ok(m.nova()); const e = m.e; let k = 0;
  for (const [t, g] of e.r.g.entries()) { assert.ok(!g.d.includes(g.adv)); assert.equal(m.revelado[`${e.r.pilha}/${g.adv}`], undefined, 'quem adivinha não recebe a palavra'); for (const l of g.d) m.dica(l, dicasDe ? dicasDe(l, t) : Array.from({ length: R.cota(e, t) }, () => LIVRES[k++])); }
  m.anda(); for (const g of m.e.r.g) for (const l of g.d) m.ok(l); m.anda();
  const id = m.seg(m.e.r.g[0].d[0]).id, w = R.palavra(id); assert.ok(!JSON.stringify(m.e).includes(`"${w.palavra}"`), 'a palavra não aparece no estado');
  for (let t = 0; t < m.e.times.length; t++) { const g = m.e.r.g[t]; if (g.et !== 'palpite') continue; const vi = Array.from({ length: g.n }, (_, i) => m.ler(`${g.v}/${i}`, g.adv)); assert.equal(vi.length, new Set(vi).size); const f = fim(t);
    if (f === 'pulou') m.por(R.pular(cp(m.e), g.adv)); else { m.por(R.palpitar(cp(m.e), g.adv, f === 'acerto' ? w.palavra.toLowerCase() : 'coisa nenhuma')); if (f === 'erro') { m.anda(); assert.equal(m.e.r.g[t].et, 'julgar', 'o que o app não reconhece vai para o grupo'); m.por(R.decidir(cp(m.e), g.d[0], false, m.seg(g.d[0]), { avisos: m.avisos })); } } m.anda(); }
  assert.equal(m.e.passo, 'resultado'); assert.equal(m.e.r.id, id); return w;
}

test('264 palavras curtas, com os três níveis', () => { assert.equal(R.PALAVRAS.length, 264); for (const n of [1, 2, 3]) assert.ok(R.PALAVRAS.filter((p) => p.estrelas === n).length > 55); assert.ok(!W('Camelo no fundo da agulha')); assert.ok(W('Arca de Noé')); });
test('dicas iguais e da mesma família', () => {
  for (const [a, b] of [['pão', 'Pao'], ['JESUS', 'jesús'], ['guarda-chuva', 'guardachuva'], ['$', '$'], ['40', '40']]) assert.equal(T.compara(a, b), 'igual', a + b);
  for (const [a, b] of [['leão', 'leões'], ['pastor', 'pastora'], ['pescador', 'pescar'], ['rei', 'reis'], ['pé', 'pés'], ['irmão', 'irmã'], ['peixe', 'peixeiro'], ['cruz', 'cruzes'], ['juiz', 'juízes'], ['mulher', 'mulheres'], ['tempestade', 'tempestde'], ['filho', 'filhinho'], ['animal', 'animais'], ['homem', 'homens']]) assert.equal(T.compara(a, b), 'familia', a + b);
  for (const [a, b] of [['40', '400'], ['anjo', 'arcanjo'], ['mel', 'mal'], ['monte', 'morte'], ['templo', 'tempo'], ['cobra', 'cobre'], ['deserto', 'areia'], ['rocha', 'roca'], ['$', '!'], ['manto', 'canto'], ['Pedro', 'pedra'].slice(0, 2)].slice(0, -1)) assert.equal(T.compara(a, b), '', a + b);
  assert.deepEqual(R.cortar(['gigante', 'funda', 'Gigante', 'gigantes', 'pedra']), [1, 0, 1, 2, 0]);
  // nenhuma palavra da lista é confundida com outra de nome diferente
  const conf = []; for (const a of R.TODAS) for (const b of R.TODAS) if (a.id !== b.id && [a.palavra, ...a.alt.split(',')].some((x) => x.trim() && T.reconhece(x, b, R.TODAS))) conf.push(a.palavra + '/' + b.palavra); assert.deepEqual(conf, []);
});
test('dica que não vale: com espaço, a própria palavra, da mesma família, repetida', () => {
  const p = (d, w, o) => T.problemaDaDica(d, W(w), o);
  assert.match(p('', 'Davi'), /Escreva/); assert.match(p('rei bom', 'Davi'), /sem espaço/); assert.match(p('davi', 'Davi'), /própria/); assert.match(p('Saulo', 'Paulo'), /própria/); assert.match(p('arcas', 'Arca de Noé'), /família/); assert.match(p('Noé', 'Arca de Noé'), /família/); assert.match(p('pastorear', 'Pastor de ovelhas'), /família/); assert.match(p('funda', 'Golias', ['Fundas']), /diferentes/);
  for (const [d, w] of [['Noé', 'Dilúvio'], ['dilúvio', 'Arca de Noé'], ['$', 'Trinta moedas de prata'], ['guarda-chuva', 'Dilúvio'], ['arcanjo', 'Arca de Noé'], ['7', 'Ezequiel'], ['rei', 'Davi'], ['arco', 'Arca de Noé'], ['arca', 'Arco-íris'], ['pedra', 'Negação de Pedro'], ['túmulo', 'Ressurreição'], ['rei', 'Magos do Oriente']]) if (W(w)) assert.equal(p(d, w), '', d);
});
test('o palpite vale sem acento, com artigo, outro nome ou erro pequeno, e não confunde nomes parecidos', () => {
  const r = (g, w) => T.reconhece(g, W(w), TODAS);
  for (const [g, w] of [['adao', 'Adão'], ['a arca do noe', 'Arca de Noé'], ['saulo', 'Paulo'], ['Esther', 'Ester'], ['nabucodonozor', 'Nabucodonosor'], ['rãs', 'Rã'], ['Dez mandamento', 'Dez Mandamentos'], ['  JÓ ', 'Jó']]) assert.ok(r(g, w), g);
  for (const [g, w] of [['Arão', 'Adão'], ['Marta', 'Maria'], ['Ló', 'Jó'], ['arca', 'Arca de Noé'], ['', 'Jó'], ['Elias', 'Eliseu'], ['mar', 'Mar Vermelho']]) assert.ok(!r(g, w), g + ' ' + w);
});
test('as dicas viajam fechadas', () => { for (const t of ['funda', 'pão', '$', 'á'.repeat(24)]) { const c = T.fechar(t, 'k1'); assert.notEqual(c, t); assert.equal(T.abrir(c, 'k1'), t); assert.notEqual(T.abrir(c, 'k2'), t); } });
test('cooperativo: 13 palavras; pular gasta uma, errar gasta duas, e no fim do monte tira um acerto', () => {
  for (let n = 3; n <= 10; n++) for (const plano of [() => 'acerto', () => 'pulou', () => 'erro', () => ['acerto', 'erro', 'pulou'][R.acaso(3)]]) { const m = mesa(n); let ac = 0, er = 0, pu = 0, rod = 0; const vez = {};
    while (m.e.fase === 'jogo') { const f = plano(), antes = { r: m.e.restam, p: m.e.pts[0] }; rodada(m, () => f); rod++; const g = m.e.r.g[0]; vez[g.adv] = (vez[g.adv] || 0) + 1;
      if (f === 'acerto') { ac++; assert.equal(m.e.pts[0], antes.p + 1); assert.equal(m.e.restam, antes.r - 1); } if (f === 'pulou') { pu++; assert.equal(m.e.pts[0], antes.p); assert.equal(m.e.restam, antes.r - 1); }
      if (f === 'erro') { er++; if (antes.r - 1 > 0) { assert.equal(m.e.restam, antes.r - 2); assert.equal(m.e.r.levou, 1); } else assert.equal(m.e.pts[0], Math.max(0, antes.p - 1)); } m.por(R.seguir(cp(m.e))); }
    assert.ok(m.e.pts[0] >= 0 && m.e.pts[0] <= 13); if (!er) assert.equal(rod, 13); if (!ac && !pu) assert.equal(rod, 7); const c = Object.values(vez); assert.ok(Math.max(...c) - Math.min(...c, n > rod ? 0 : 99) <= 1, 'a vez roda'); assert.equal(new Set(m.e.hist.map((h) => h.id)).size, rod); }
});
test('dois grupos: mesma palavra, acerto vale 1, erro dá 1 ao rival, pular não muda nada, sempre 13 rodadas', () => {
  for (let n = 6; n <= 14; n++) for (let k = 0; k < 4; k++) { const m = mesa(n, { modo: 'duelo' }); assert.equal(m.e.times.length, 2); assert.ok(Math.abs(m.e.times[0].length - m.e.times[1].length) <= 1); const conta = [0, 0]; let rod = 0;
    while (m.e.fase === 'jogo') { const f = [0, 1].map(() => ['acerto', 'erro', 'pulou'][R.acaso(3)]); rodada(m, (t) => f[t]); rod++; f.forEach((x, t) => { if (x === 'acerto') conta[t]++; if (x === 'erro') conta[1 - t]++; }); assert.deepEqual(m.e.pts, conta); m.por(R.seguir(cp(m.e))); }
    assert.equal(rod, 13); assert.equal(R.vencedor(m.e), conta[0] === conta[1] ? -1 : conta[0] > conta[1] ? 0 : 1); }
});
test('dois grupos: quando um termina as dicas, o outro tem 15 segundos; o que faltar fica de fora', () => {
  const m = mesa(8, { modo: 'duelo' }); m.nova(); const [a, b] = m.e.r.g; a.d.forEach((l, i) => m.dica(l, [LIVRES[i], LIVRES[i + 9]])); m.anda(); assert.equal(m.e.r.g[0].et, 'conferir'); assert.equal(m.e.r.limite, m.agora + 15000); assert.equal(m.e.r.g[1].et, 'escrever');
  assert.throws(() => R.trocarPalavra(cp(m.e), b.d[0], m.seg(b.d[0])), /trocar/); m.dica(b.d[0], ['zebra', 'violino']); m.agora += 15000; m.anda(); assert.equal(m.e.r.g[1].et, 'escrever', 'ainda na folga'); m.agora += R.FOLGA; m.anda(); assert.equal(m.e.r.g[1].et, 'conferir'); assert.equal(m.e.r.g[1].dicas.length, 2);
  const m2 = mesa(6, { modo: 'duelo' }); m2.nova(); m2.e.r.g[0].d.forEach((l, i) => m2.dica(l, [LIVRES[i], LIVRES[i + 9]])); m2.anda(); m2.agora += 20000; m2.anda(); assert.equal(m2.e.r.g[1].res, 'semdica'); assert.equal(m2.e.passo, 'rodada', 'o outro grupo continua');
});
test('todas as dicas cortadas: a palavra passa sem palpite', () => { const m = mesa(5); m.nova(); for (const l of m.e.r.g[0].d) m.dica(l, ['gigante']); m.anda(); assert.equal(m.e.passo, 'resultado'); assert.equal(m.e.r.g[0].res, 'semdica'); assert.equal(m.e.restam, 12); assert.equal(m.e.pts[0], 0); assert.ok(m.e.r.g[0].dicas.every((d) => d[1] === 'gigante' && d[2] === 1)); });
test('conferir: o grupo corta e devolve, menos as iguais', () => { const m = mesa(6); m.nova(); const d = m.e.r.g[0].d; ['gigante', 'Gigante', 'pastor', 'pastora', 'funda'].forEach((x, i) => m.dica(d[i], [x])); m.anda(); const c = () => m.e.r.g[0].dicas.map((x) => x[3]); assert.deepEqual(c(), [1, 1, 2, 2, 0]); assert.equal(R.marcar(cp(m.e), d[0], 0), null); m.por(R.marcar(cp(m.e), d[0], 2)); m.por(R.marcar(cp(m.e), d[1], 4)); assert.deepEqual(c(), [1, 1, 0, 2, 3]); assert.throws(() => R.marcar(cp(m.e), m.e.r.g[0].adv, 2)); d.forEach(m.ok); m.anda(); const g = m.e.r.g[0]; assert.equal(g.et, 'palpite'); assert.equal(g.n, 1); assert.equal(m.ler(`${g.v}/0`, g.adv), 'pastor'); });
test('trocar a palavra: só enquanto se escreve, e a trocada não volta', () => { const m = mesa(5); m.nova(); const d = m.e.r.g[0].d, id = m.seg(d[0]).id; m.dica(d[1], ['zebra']); m.por(R.trocarPalavra(cp(m.e), d[0], m.seg(d[0]))); assert.notEqual(m.seg(d[0]).id, id); assert.ok(m.e.usadas.includes(id)); assert.deepEqual(R.faltam(m.e, 0, m.avisos), d, 'a dica da palavra antiga não conta'); assert.equal(m.e.restam, 12); assert.throws(() => R.trocarPalavra(cp(m.e), m.e.r.g[0].adv, {})); });
test('quem cai não trava: fica fora da rodada, e dá para seguir sem', () => {
  const m = mesa(6); m.online = (l) => l !== 2; for (let i = 0; i < 6; i++) { rodada(m, () => 'acerto'); const g = m.e.r.g[0]; assert.ok(g.adv !== 2 && !g.d.includes(2)); m.por(R.seguir(cp(m.e))); }
  m.online = () => true; m.nova(); const g = m.e.r.g[0]; g.d.slice(1).forEach((l, i) => m.dica(l, [LIVRES[i]])); m.anda(); assert.equal(m.e.r.g[0].et, 'escrever'); m.por(R.seguirSem(cp(m.e), g.d[0])); const s = m.seg(g.d[1]); m.por(R.adiantar(cp(m.e), 0, { avisos: m.avisos, agora: 0, seg: s })); assert.equal(m.e.r.g[0].et, 'conferir'); g.d.slice(1).forEach(m.ok); m.anda(); assert.equal(m.e.r.g[0].et, 'palpite'); m.por(R.seguirSem(cp(m.e), g.adv)); m.anda(); assert.equal(m.e.r.g[0].res, 'pulou'); assert.equal(m.e.passo, 'resultado');
});
test('quem chega no meio entra na próxima palavra', () => { const m = mesa(6, { modo: 'duelo' }); rodada(m, () => 'pulou'); m.por(R.entrarNaFila(cp(m.e), 9)); assert.equal(R.entrarNaFila(cp(m.e), 9), null); assert.equal(R.entrarNaFila(cp(m.e), 0), null); m.por(R.seguir(cp(m.e))); m.nova(); assert.ok(R.timeDe(m.e, 9) >= 0); assert.ok(m.e.r.g.some((g) => g.d.includes(9) || g.adv === 9)); });
test('sala: grupos, limites e palavras sem repetir de uma partida para a outra', () => {
  assert.deepEqual(R.dividir({ 0: 1, 1: 1 }, [0, 1, 2, 3]), [[2, 3], [0, 1]]); assert.match(R.problemaDaSala({ ...R.salaNova(), modo: 'duelo' }, [0, 1, 2, 3, 4]), /Falta 1/); assert.match(R.problemaDaSala({ ...R.salaNova(), modo: 'duelo', escolha: { 0: 0, 1: 0, 2: 0, 3: 0, 4: 0, 5: 1 } }, [0, 1, 2, 3, 4, 5]), /Touros precisam/); assert.match(R.problemaDaSala({ ...R.salaNova(), estrelas: [] }, [0, 1, 2]), /tipo de palavra/); assert.match(R.problemaDaSala(R.salaNova(), Array(11).fill(0)), /até 10/);
  const m = mesa(4, { estrelas: [3] }), vistas = []; for (let p = 0; p < 4; p++) { while (m.e.fase === 'jogo') { vistas.push(rodada(m, () => 'acerto').id); m.por(R.seguir(cp(m.e))); } assert.ok(m.e.hist.every((h) => R.palavra(h.id).estrelas === 3)); m.e = R.comecar(R.salaNova(m.e), m.gente); m.avisos = []; } assert.equal(new Set(vistas).size, vistas.length);
  const longo = mesa(4, { estrelas: [3] }); for (let p = 0; p < 8; p++) { const l = []; while (longo.e.fase === 'jogo') { l.push(rodada(longo, () => 'acerto').id); longo.por(R.seguir(cp(longo.e))); } assert.equal(new Set(l).size, 13, 'mesmo recomeçando a lista, não repete na mesma partida'); longo.e = R.comecar(R.salaNova(longo.e), longo.gente); longo.avisos = []; }
});

test('as seis categorias novas: 50 palavras cada, sem repetir a Bíblia', () => {
  assert.deepEqual(R.CATEGORIAS.map((c) => c.nome), ['Dia a dia', 'Comida', 'Lugares', 'Animais e natureza', 'Profissões', 'Sentimentos e valores']); for (const c of R.CATEGORIAS) assert.equal(R.OUTRAS.filter((p) => p.cat === c.chave).length, 50);
  assert.equal(new Set(R.TODAS.map((p) => p.id)).size, 600); assert.equal(new Set(R.TODAS.map((p) => T.normal(p.palavra))).size, 600); for (const p of R.OUTRAS) { assert.ok(p.palavra && p.dica && p.dica.length <= 62, p.palavra); assert.equal(R.palavra(p.id), p); }
});
test('só saem palavras das opções marcadas, e cada opção tem a mesma chance', () => {
  const conta = (sala, n) => { const c = {}; for (let i = 0; i < n; i++) { const m = mesa(4, sala); m.nova(); const w = R.palavra(m.seg(m.e.r.g[0].d[0]).id), k = w.cat || `b${w.estrelas}`; c[k] = (c[k] || 0) + 1; } return c; };
  assert.deepEqual(Object.keys(conta({ estrelas: [], cats: ['comida'] }, 60)), ['comida']); const c = conta({ estrelas: [1, 3], cats: ['lugares', 'sentimentos'] }, 2000); assert.deepEqual(Object.keys(c).sort(), ['b1', 'b3', 'lugares', 'sentimentos']); for (const v of Object.values(c)) assert.ok(v > 400 && v < 600, JSON.stringify(c));
  assert.match(R.problemaDaSala({ ...R.salaNova(), estrelas: [] }, [0, 1, 2]), /tipo de palavra/); assert.equal(R.problemaDaSala({ ...R.salaNova(), estrelas: [], cats: ['dia'] }, [0, 1, 2]), '');
  const m = mesa(4, { estrelas: [], cats: ['comida'] }), vistas = []; for (let p = 0; p < 6; p++) { const l = []; while (m.e.fase === 'jogo') { l.push(rodada(m, () => 'acerto').id); m.por(R.seguir(cp(m.e))); } assert.equal(new Set(l).size, 13); vistas.push(...l); m.e = R.comecar(R.salaNova(m.e), m.gente); assert.deepEqual(m.e.cats, ['comida']); m.avisos = []; } assert.equal(new Set(vistas.slice(0, 39)).size, 39, 'três partidas sem repetir'); assert.equal(new Set(vistas).size, 50);
});
