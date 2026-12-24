// Equilíbrio de O Semeador com jogadores automáticos: node semeador-simulacao.mjs [partidas por linha]
// São robôs simples, não pessoas: servem para comparar uma regra com outra, não para prever uma mesa de verdade.
import { partida } from './semeador-robo.mjs'; import * as R from '../semeador/regras.js';
const N = Number(process.argv[2] || 600), pct = (x, n = N) => `${Math.round((100 * x) / n)}%`, media = (l) => l.reduce((a, b) => a + b, 0) / l.length;
const jogar = (n, op = {}, estilos) => {
  const s = { ordem: Array(n).fill(0), vias: [0, 0, 0, 0], estilo: {}, rodadas: [], cheio: 0, desastres: [], cand: [] };
  for (let k = 0; k < N; k++) {
    const est = estilos ? R.embaralhar(estilos) : Array.from({ length: n }, () => R.acaso(7)), { e } = partida(n, { ...op, estilos: est }), f = 1 / e.fim.q.length;
    for (const w of e.fim.q) { s.ordem[e.ordem.indexOf(w)] += f; s.estilo[est[w]] = (s.estilo[est[w]] || 0) + f; R.caminhos(e, w).forEach((c) => { s.vias[c] += f; }); }
    s.rodadas.push(e.rodada); s.cand.push(e.fim.cand.length); if (e.terras.every((t) => t.dono !== null)) s.cheio++; s.desastres.push(Object.values(e.conta).reduce((a, c) => a + c.secas + c.cheias, 0) / n);
  }
  return s;
};
console.log(`${N} partidas por linha`);
console.log('\nUm robô para cada caminho, na mesma mesa:'); { const s = jogar(4, {}, [3, 4, 5, 6]); ['quatro tipos', 'três iguais', 'mesma região', 'pontos'].forEach((n, i) => console.log(`  ${n}: ${pct(s.estilo[i + 3] || 0)}`)); }
console.log('\nJogadores | rodadas | vitórias por ordem de turno | todos os terrenos vendidos | desastres por pessoa');
for (let n = R.MIN; n <= R.MAX; n++) { const s = jogar(n); console.log(`  ${n} | ${media(s.rodadas).toFixed(1)} | ${s.ordem.map((x) => pct(x)).join(' ')} | ${pct(s.cheio)} | ${media(s.desastres).toFixed(1)}`); }
console.log('\nCartas iniciais, com 4 jogadores | rodadas | candidatos no fim'); for (const mao of R.MAOS) { const s = jogar(4, { mao }); console.log(`  ${mao} | ${media(s.rodadas).toFixed(1)} | ${media(s.cand).toFixed(1)}`); }
console.log('\nPontos para vencer, com 4 jogadores | rodadas | vencedores que completaram: tipos, iguais, região, pontos'); for (const meta of [15, 20, 25, 30]) { const s = jogar(4, { meta }); console.log(`  ${meta} | ${media(s.rodadas).toFixed(1)} | ${s.vias.map((x) => pct(x)).join(' ')}`); }
console.log('\nPares de dados no fim da rodada, com 4 jogadores | rodadas | vitórias por ordem de turno | desastres por pessoa'); for (let dados = 3; dados <= 8; dados++) { const s = jogar(4, { dados }); console.log(`  ${dados} | ${media(s.rodadas).toFixed(1)} | ${s.ordem.map((x) => pct(x)).join(' ')} | ${media(s.desastres).toFixed(1)}`); }
console.log('\nSóis que trazem a seca, com 4 jogadores | desastres por pessoa'); for (const seca of R.SECAS) { const s = jogar(4, { seca }); console.log(`  ${seca} | ${media(s.desastres).toFixed(1)}`); }
console.log('\nPontos de quem completa primeiro, com 4 jogadores | vitórias por ordem de turno'); for (const bonus of R.BONUS_OP) { const s = jogar(4, { bonus }); console.log(`  ${bonus} | ${s.ordem.map((x) => pct(x)).join(' ')}`); }
