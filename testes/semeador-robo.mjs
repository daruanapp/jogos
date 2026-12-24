// Um jogador automático de O Semeador, para simular partidas. estilo: 0 equilibrado, 1 corre pelos pontos, 2 espalha terrenos.
// De 3 a 6, persegue um caminho só: quatro tipos, três iguais, mesma região ou pontos.
import * as R from '../semeador/regras.js';
export function decidir(e, q, ver, estilo = 0) {
  const minhas = R.terrasDe(e, q), T = (i) => e.terras[i], mao = e.maos[q].map(ver), tem = (v) => mao.filter((x) => x === v).length;
  const pr = R.progresso(e, q), falta = [0, 1, 2, 3].filter((k) => !minhas.some((i) => T(i).tipo === k));
  const valor = (v) => (v === R.PROVIDENCIA ? 9 : v === R.PLACA ? (tem(0) ? 3 - tem(0) : 8) : v === R.MOEDA ? (tem(3) < 3 ? 6 : 1.500) : v === R.PEDRAS ? (tem(1) ? .5 : falta.includes(2) ? 5 : 2.500) : tem(2) ? .5 : falta.includes(1) ? 5 : 2.500);
  const foco = estilo - 3, livre = (fn) => e.terras.filter((t) => t.dono === null && fn(t)).length, conta = (fn) => minhas.filter((i) => fn(T(i))).length;
  // o tipo ou a região em que este jogador vai insistir: onde já tem mais e ainda há o que comprar
  const tipoAlvo = [1, 2, 3].map((k) => [k, conta((t) => t.tipo === k), livre((t) => t.tipo === k)]).filter((x) => x[1] + x[2] >= 3).sort((a, b) => b[1] - a[1] || b[2] - a[2])[0]?.[0];
  const regAlvo = [0, 1, 2, 3].map((k) => [k, conta((t) => t.reg === k), livre((t) => t.reg === k)]).filter((x) => x[1] + x[2] >= 4).sort((a, b) => b[1] - a[1] || b[2] - a[2])[0]?.[0];
  const quero = (t) => (foco === 0 ? falta.includes(t.tipo) : foco === 1 ? t.tipo === tipoAlvo : foco === 2 ? t.reg === regAlvo : t.tipo === 3);
  if (foco >= 0 && e.passo === 'comprar') {
    const precisa = [0, 0, 0, 0]; e.terras.forEach((t) => { if (t.dono === null && quero(t)) R.TERRENOS[t.tipo].custo.forEach((n, v) => { precisa[v] = Math.max(precisa[v], n); }); }); precisa[0] = Math.max(precisa[0], 2);
    const nota = (r) => { const v = ver(r); return v === 4 ? 9 : tem(v) < precisa[v] ? 6 - tem(v) : v === 0 ? 1.500 : .5; }, l = [...e.oferta].sort((a, b) => nota(b) - nota(a)), dif = l.find((r) => ver(r) !== ver(l[0]));
    return dif && (nota(dif) >= 4 || !R.temFechada(e)) ? ['comprar', [l[0], dif], false] : ['comprar', [l[0]], R.temFechada(e)];
  }
  if (e.passo === 'comprar') {
    const l = [...e.oferta].sort((a, b) => valor(ver(b)) - valor(ver(a))), dif = l.find((r) => ver(r) !== ver(l[0]));
    if (dif && (valor(ver(dif)) >= 4 || !R.temFechada(e))) return ['comprar', [l[0], dif], false];
    return ['comprar', [l[0]], R.temFechada(e)];
  }
  if (e.acoes > 0) {
    const vence = (i) => { const f = R.progresso(e, q).feitos.some(Boolean); if (f) return false; const c = JSON.parse(JSON.stringify(e)); c.terras[i].colhido = true; return R.caminhos(c, q).length > 0; };
    const prontas = minhas.filter((i) => R.produzidas(T(i))), risco = (t) => t.prot === undefined && (t.sol >= e.seca - 1 || t.agua >= 3);
    const alvo = prontas.filter((i) => vence(i))[0] ?? prontas.sort((a, b) => R.produzidas(T(b)) - R.produzidas(T(a))).find((i) => { const t = T(i), cheio = t.sem.every((s) => s === 2), nova = !t.colhido && estilo !== 1 && foco !== 3; return cheio || nova || risco(t) || R.produzidas(t) >= 7 || e.ultima; });
    if (alvo !== undefined) return ['colher', alvo];
    // completa a produção regando quem já tem sol
    const rega = minhas.find((i) => { const t = T(i); return t.sem.includes(1) && t.sol >= 1 && t.agua === 0; }); if (rega !== undefined) return ['regar', rega];
    const compra = e.terras.map((t, i) => i).filter((i) => T(i).dono === null && !(T(i).tipo === 0 && e.caminho) && !R.pagamento(e.maos[q], T(i).tipo, ver).falta.length)
      .map((i) => { const t = T(i); if (foco >= 0) return [i, quero(t) ? 20 + t.tipo : t.tipo / 3]; const reg = minhas.filter((j) => T(j).reg === t.reg).length, tip = minhas.filter((j) => T(j).tipo === t.tipo).length; return [i, (falta.includes(t.tipo) ? 5 : t.tipo && tip >= 1 ? 3 + tip : 1) + reg * 1.200 + (t.tipo === 3 ? (estilo === 1 ? 6 : 3) : 0) - (t.tipo === 0 ? 1 : 0)]; }).sort((a, b) => b[1] - a[1])[0];
    if (compra && (compra[1] >= 20 || minhas.length < (estilo === 2 ? 8 : 5) || e.acoes > 2)) return ['adquirir', compra[0]];
    const planta = minhas.filter((i) => T(i).sem.includes(0) && !e.plantou.includes(i)).sort((a, b) => (R.sementes(T(a)) - R.sementes(T(b))) || (!T(b).colhido) - (!T(a).colhido) || T(b).tipo - T(a).tipo)[0];
    if (planta !== undefined) return ['plantar', planta];
    const ama = minhas.find((i) => { const t = T(i); return t.sem.includes(1) && t.agua === 0; }); if (ama !== undefined) return ['regar', ama];
    if (compra) return ['adquirir', compra[0]];
    const ora = minhas.filter((i) => R.sementes(T(i)) && T(i).prot === undefined).sort((a, b) => R.produzidas(T(b)) - R.produzidas(T(a)))[0];
    if (ora !== undefined && e.orac.concat(e.odesc).some(Boolean)) return ['orar', ora];
    if (prontas.length) return ['colher', prontas[0]];
  }
  if (e.fe[q] >= 3) return ['trocarFe', 'acao'];
  return ['encerrar', [...e.oferta].sort((a, b) => valor(ver(a)) - valor(ver(b))).at(-1)];
}
export function aplicar(e, q, [a, ...x], ver, mais) {
  if (a === 'comprar') return R.comprar(e, q, x[0], x[1], ver);
  if (a === 'adquirir') return R.adquirir(e, q, x[0], ver);
  if (a === 'encerrar') return R.encerrar(e, q, x[0], mais);
  return R[a](e, q, x[0]);
}
/** Joga uma partida inteira. cada: chamado depois de cada jogada, para conferências. */
export function partida(n, { mao, meta, dados, seca, bonus, estilos = [], cada, primeiro = 0 } = {}) {
  const ordem = Array.from({ length: n }, (_, i) => i), val = new Map(), leitura = new Map();
  const guardar = (r) => { for (const [p, l] of Object.entries(r.esconder || {})) Object.entries(l).forEach(([i, v]) => { if (val.has(`${p}/${i}`)) throw Error('segredo reescrito'); val.set(`${p}/${i}`, v); });
    for (const [k, quem] of Object.entries(r.revelar || {})) { if (leitura.has(k)) throw Error(`revelado de novo ${k}`); leitura.set(k, quem); } return r.estado; };
  let e = guardar(R.preparar({ partida: 1, ordem, primeiro, mao, meta, dados, seca, bonus })), jogadas = 0;
  while (e.fase === 'jogo') {
    const q = e.vez, ver = (r) => { const l = leitura.get(r); if (l !== 'todos' && l !== q) throw Error(`${q} leu ${r}, que é de ${l}`); return val.get(r); };
    const d = decidir(e, q, ver, estilos[q] ?? 0); e = guardar(aplicar(e, q, d, ver)); jogadas++; cada?.(e, d, val);
    if (jogadas > 20000) throw Error('partida sem fim');
  }
  return { e, jogadas };
}
