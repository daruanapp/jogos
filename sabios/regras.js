// Sábios da Babilônia: regras da partida, sem tela e sem rede.
//
// O estado é visível para a sala inteira. Por isso, nele nunca aparecem as palavras ainda não descobertas nem a frase do sonho:
// elas ficam em segredos da sala, um por carta, e cada celular só lê a própria. Pilhas de cada partida p:
//   c{p}        as palavras, uma por carta            rA{p}, rB{p}   reservas da mesma categoria, para quando alguém cai
//   x{p}-{k}    palavras de desempate, uma por equipe e{p}           qual é a frase do sonho
import { CATEGORIAS, ESTRUTURAS, FRAGMENTOS } from './fragmentos.js';

export { CATEGORIAS, ESTRUTURAS, FRAGMENTOS };
export const SEGUNDOS = 60, CONTAGEM = 3500, FOLGA = 1500, LUGARES = 12, MINIMO = 2, DESEMPATES = 4;
export const EQUIPES = ['Amarela', 'Turquesa'];
const POR_ID = new Map(FRAGMENTOS.map((f) => [f.id, f]));
export const fragmento = (id) => POR_ID.get(Number(id));
export const categoria = (chave) => CATEGORIAS.find((c) => c.chave === chave);
export class JogadaInvalida extends Error {}
export const acaso = (n) => { const a = new Uint32Array(1), lim = 2 ** 32 - (2 ** 32 % n); do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
export const embaralhar = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = acaso(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

/** As sete modalidades. sabio: o que faz quem comunica. equipe: o que fazem os outros. */
export const MODALIDADES = [
  { id: 'mimica', nome: 'Mímica', nivel: 'Padrão', sabio: 'Use só o corpo. Não fale, não faça sons, não desenhe e não escreva.', equipe: 'Olhem os movimentos e deem quantos palpites quiserem.' },
  { id: 'desenho', nome: 'Desenho', nivel: 'Padrão', papel: 1, sabio: 'Desenhe no papel, sem falar. Não valem palavras, letras, números nem códigos.', equipe: 'Olhem o desenho e deem quantos palpites quiserem.' },
  { id: 'perguntas', nome: 'Interrogatório', nivel: 'Padrão', sabio: 'Responda só “sim” ou “não”, sempre com a verdade.', equipe: 'Façam perguntas de sim ou não e deem quantos palpites quiserem.' },
  { id: 'mimica2', nome: 'Mímica sem as mãos', nivel: 'Avançado', sabio: 'Não use as mãos para gesticular, apontar ou pegar objetos. Valem rosto, cabeça, braços, tronco e pernas. Sem sons.', equipe: 'Olhem os movimentos e deem quantos palpites quiserem.' },
  { id: 'desenho2', nome: 'Desenho cego', nivel: 'Avançado', papel: 1, sabio: 'Leia sua palavra, feche os olhos e desenhe no papel, sem falar. Não valem palavras, letras, números nem códigos.', equipe: 'Confiram se os olhos estão fechados e deem quantos palpites quiserem.' },
  { id: 'perguntas2', nome: 'Interrogatório invertido', nivel: 'Avançado', sabio: 'Responda ao contrário: “não” quando a verdade é sim, e “sim” quando a verdade é não.', equipe: 'Façam perguntas de sim ou não. Cada resposta vale o contrário.' },
  { id: 'pistas', nome: 'Três pistas, um chute', nivel: 'Expert', sabio: 'Diga três palavras soltas, sem frases, gestos nem sons. Depois, fique em silêncio e não reaja.', equipe: 'Ouçam as três pistas, conversem e escolham um palpite só.' },
];
export const modalidade = (id) => MODALIDADES.find((m) => m.id === id);

// ---------- sala ----------
export const salaNova = (e) => ({ fase: 'sala', p: e?.p || 0, escolha: e?.escolha || {}, usadas: e?.usadas || [], sonhos: e?.sonhos || [] });
/** Quem está em cada equipe: as escolhas valem, e o resto completa a equipe menor. */
export function dividir(escolha, gente) {
  const g = [[], []], livres = [];
  for (const l of gente) (escolha[l] === 0 || escolha[l] === 1 ? g[escolha[l]] : livres).push(l);
  for (const l of livres) (g[1].length < g[0].length ? g[1] : g[0]).push(l);
  return g.map((x) => x.sort((a, b) => a - b));
}
export function sortearEquipes(gente) { const l = embaralhar(gente), k = acaso(2); return Object.fromEntries(l.map((x, i) => [x, (i + k) % 2])); }
/** O que falta para começar, ou '' se está tudo pronto. */
export function problemaDaSala(e, gente) {
  const n = gente.length, t = dividir(e.escolha, gente).map((g) => g.length);
  if (n < MINIMO * 2) return `${MINIMO * 2 - n === 1 ? 'Falta 1 pessoa' : `Faltam ${MINIMO * 2 - n} pessoas`} para começar.`;
  if (Math.abs(t[0] - t[1]) > 1) return `A equipe ${EQUIPES[t[0] > t[1] ? 0 : 1]} tem ${Math.abs(t[0] - t[1])} pessoas a mais. A diferença pode ser de uma só.`;
  return '';
}

// ---------- sorteio do sonho ----------
const MIUDAS = new Set('um uma de do da dos das no na nos nas os as com ate o a ao muito par rolo tocar fazer jogar andar pintar enorme enormes gigante gigantes comprida compridas curtos pequenas cabeca'.split(' '));
const raizes = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().split(/[^a-z]+/).filter((w) => w.length > 2 && !MIUDAS.has(w)).map((w) => w.slice(0, 5));
const RAIZES = new Map(FRAGMENTOS.map((f) => [f.id, raizes(f.texto)]));
/** Traços que o bicho já tem de verdade: "um camelo com uma corcova" não tem graça nenhuma. */
const NATURAL = { 'uma tromba': ['elefante'], 'uma corcova': ['camelo'], chifres: ['vaca', 'cabra', 'rinoceronte', 'ovelha'], 'um bico': ['galinha', 'pinguim', 'pato', 'avestruz', 'coruja', 'águia', 'flamingo', 'pavão', 'polvo', 'tartaruga'], 'asas pequenas': ['galinha', 'pinguim', 'abelha', 'avestruz'], 'pés de pato': ['pinguim', 'flamingo'], 'um pescoço muito comprido': ['girafa', 'avestruz', 'flamingo'], 'orelhas enormes': ['elefante'], 'língua comprida': ['sapo', 'lagartixa'], 'uma boca enorme': ['hipopótamo', 'jacaré', 'baleia'], 'uma antena na cabeça': ['borboleta', 'formiga', 'abelha', 'lesma'], 'uma barba enorme': [], 'uma barriga enorme': ['hipopótamo'], 'braços curtos': [], 'unhas compridas': [] };
const natural = (a, b) => [[a, b], [b, a]].some(([x, y]) => NATURAL[x.texto]?.some((n) => y.texto.endsWith(` ${n}`)));
export const combina = (a, b) => a.id !== b.id && !RAIZES.get(a.id).some((r) => RAIZES.get(b.id).includes(r)) && !natural(a, b);

/** Tira um fragmento da categoria que ninguém viu ainda e que não se parece com os que já saíram nesta partida. */
function tirar(cat, ja, usadas) {
  const da = FRAGMENTOS.filter((f) => f.cat === cat && !ja.includes(f.id)), limpa = (f) => ja.every((i) => combina(f, fragmento(i)));
  for (const l of [da.filter((f) => !usadas.includes(f.id) && limpa(f)), da.filter(limpa), da]) if (l.length) { const f = l[acaso(l.length)]; ja.push(f.id); return f.id; }
  throw new Error(`sem fragmentos de ${cat}`);
}
export function comecar(e, gente) {
  const s = salaNova(e), falta = problemaDaSala(s, gente);
  if (falta) throw new JogadaInvalida(falta);
  const times = dividir(s.escolha, gente), n = Math.max(...times.map((t) => t.length)), p = s.p + 1;
  s.escolha = Object.fromEntries(times.flatMap((t, i) => t.map((l) => [l, i]))); // para as equipes voltarem iguais na próxima
  const cabem = ESTRUTURAS.filter((x) => x.tamanho === n), novas = cabem.filter((x) => !s.sonhos.includes(x.codigo)), l = novas.length ? novas : cabem, sonho = l[acaso(l.length)];
  s.sonhos = [...(novas.length ? s.sonhos : s.sonhos.filter((c) => Number(c[0]) !== n)), sonho.codigo];
  const ja = [], cartas = [], palavras = [], rA = [], rB = [];
  times.forEach((time, t) => {
    const donos = embaralhar(time); while (donos.length < n) donos.push(time[acaso(time.length)]); // na equipe menor, alguém guarda duas
    embaralhar(sonho.pede).forEach((cat, i) => { cartas.push({ t, l: donos[i] }); palavras.push([tirar(cat, ja, s.usadas), cat]); });
  });
  for (const [, cat] of palavras) { rA.push(tirar(cat, ja, s.usadas)); rB.push(tirar(cat, ja, s.usadas)); }
  const esconder = { [`c${p}`]: palavras.map(([id]) => id), [`rA${p}`]: rA, [`rB${p}`]: rB, [`e${p}`]: [ESTRUTURAS.indexOf(sonho)] };
  for (let k = 0; k < DESEMPATES; k++) { const cat = CATEGORIAS[acaso(CATEGORIAS.length)].chave; esconder[`x${p}-${k}`] = [tirar(cat, ja, s.usadas), tirar(cat, ja, s.usadas)]; }
  const livres = FRAGMENTOS.length - s.usadas.length - palavras.length; s.usadas = [...(livres < 120 ? [] : s.usadas), ...palavras.map(([id]) => id)];
  const estado = { ...s, fase: 'jogo', p, times, n, pede: CATEGORIAS.flatMap((c) => sonho.pede.filter((x) => x === c.chave)), cartas, ordem: 0, monte: [], rod: 0, x: [0, 0], passo: 'resumo' };
  return { ...novaRodada(estado), esconder, revelar: Object.fromEntries(cartas.map((c, i) => [`c${p}/${i}`, c.l])) };
}

// ---------- leitura do estado ----------
export const equipeDe = (e, l) => e.times?.findIndex((t) => t.includes(l)) ?? -1;
export const valendo = (c) => !c.fora && !c.w;
/** As cartas ainda não descobertas de uma pessoa. No desempate, só valem as de desempate. */
export const cartasDe = (e, l) => e.cartas.map((c, i) => ({ ...c, i })).filter((c) => c.l === l && valendo(c) && !!c.x === !!e.empate);
/** Onde está escrita a palavra de uma carta. */
export function lugarDaPalavra(e, i) { const c = e.cartas[i]; return c.x ? [`x${e.p}-${c.x - 1}`, c.t] : [`${['c', 'rA', 'rB'][c.k || 0]}${e.p}`, i]; }
export const doSonho = (e, t) => e.cartas.map((c, i) => ({ ...c, i })).filter((c) => c.t === t && !c.x);
export const achadas = (e, t) => doSonho(e, t).filter((c) => c.w).sort((a, b) => a.o - b.o);
/** Quais categorias a equipe ainda procura, com as que já achou marcadas. */
export function procura(e, t) {
  const l = achadas(e, t).map((c) => ({ cat: fragmento(c.w).cat, w: c.w }));
  return e.pede.map((cat) => { const i = l.findIndex((x) => x.cat === cat); return { cat, w: i < 0 ? 0 : l.splice(i, 1)[0].w }; });
}
export const chaveDaRodada = (e) => `${e.p}.${e.rod}`;

// ---------- rodada ----------
export function novaRodada(e) {
  if (e.passo !== 'resumo') return null;
  if (e.empate) e.mod = embaralhar(MODALIDADES.filter((m) => m.nivel === 'Padrão' && m.id !== e.mod))[0].id;
  else { if (!e.monte.length) e.monte = MODALIDADES.map((m) => m.id); const l = e.monte.filter((m) => m !== e.mod); e.mod = l[acaso(l.length)]; e.monte = e.monte.filter((m) => m !== e.mod); }
  e.rod++; e.passo = 'escolher'; e.pronto = [0, 0]; e.parou = [0, 0]; e.dec = [0, 0]; e.chute = [0, 0]; e.fez = [[], []]; e.ini = 0; e.ate = 0;
  e.vez = [0, 1].map((t) => { const i = e.empate ? e.cartas.findIndex((c) => c.x && c.t === t && valendo(c)) : -1; return i < 0 ? null : i; }); // no desempate, a palavra continua com a mesma pessoa
  return { estado: e };
}
const daEquipe = (e, l) => { const t = equipeDe(e, l); if (t < 0) throw new JogadaInvalida('Você está assistindo a esta partida.'); return t; };
const noTempo = (e, agora) => e.passo === 'correndo' && agora <= e.ate + FOLGA;
/** Alguém assume a vez com uma das próprias cartas. No desempate, a carta chega nesta hora. */
export function assumirVez(e, l, i, agora = 0) {
  const t = daEquipe(e, l);
  if (e.vez?.[t] !== null || !(e.passo === 'escolher' || (noTempo(e, agora) && !e.parou[t]))) throw new JogadaInvalida('Alguém da equipe já assumiu a vez.');
  if (e.empate) {
    const k = e.x[t]; if (k >= DESEMPATES) throw new JogadaInvalida('Acabaram as palavras de desempate.');
    e.x[t]++; e.cartas.push({ t, l, x: k + 1 }); e.vez[t] = e.cartas.length - 1;
    return { estado: e, revelar: { [`x${e.p}-${k}/${t}`]: l } };
  }
  const c = e.cartas[i]; if (!c || c.l !== l || !valendo(c)) throw new JogadaInvalida('Essa palavra já foi descoberta.');
  e.vez[t] = i; return { estado: e };
}
export function deixarVez(e, l) { const t = daEquipe(e, l), i = e.vez?.[t]; if (e.passo !== 'escolher' || e.empate || i === null || e.cartas[i].l !== l || e.pronto[t]) return null; e.vez[t] = null; return { estado: e }; }
/** Quando os dois sábios estão prontos, a rodada começa para as duas equipes no mesmo instante. */
export function ficarPronto(e, l, agora) {
  const t = daEquipe(e, l), i = e.vez?.[t];
  if (e.passo !== 'escolher' || i === null || e.cartas[i].l !== l) throw new JogadaInvalida('Essa parte já passou.');
  e.pronto[t] = 1;
  if (e.pronto.every(Boolean)) { if (e.mod === 'pistas') e.passo = 'pistas'; else { e.passo = 'correndo'; e.ini = agora + CONTAGEM; e.ate = e.ini + SEGUNDOS * 1000; } }
  return { estado: e };
}
const completa = (e, t) => (e.empate ? e.cartas.some((c) => c.x && c.t === t && c.w) : doSonho(e, t).every((c) => c.w));
function descobrir(e, t, i, id) { const c = e.cartas[i]; c.w = Number(id); c.o = ++e.ordem; e.fez[t].push(i); e.vez[t] = null; }
const minhaVez = (e, l) => { const t = daEquipe(e, l), i = e.vez?.[t]; if (i === null || i === undefined || e.cartas[i].l !== l) throw new JogadaInvalida('Essa parte já passou.'); return [t, i]; };
/** A equipe acertou com o tempo correndo. A carta aparece, e outra pessoa pode assumir na hora. */
export function acertar(e, l, id, agora) {
  const [t, i] = minhaVez(e, l);
  if (e.passo !== 'correndo' || agora > e.ate + FOLGA) throw new JogadaInvalida('O tempo já tinha acabado.');
  if (agora < e.ini) return null;
  descobrir(e, t, i, id);
  return completa(e, t) ? vencer(e, t) : { estado: e };
}
/** O sábio quebrou a regra da modalidade: a carta continua com ele, e a equipe espera o tempo acabar. */
export function quebrarRegra(e, l) {
  const [t] = minhaVez(e, l); if (e.passo !== 'correndo') throw new JogadaInvalida('Essa parte já passou.');
  e.parou[t] = 1; if (e.parou.every(Boolean)) e.passo = 'resumo';
  return { estado: e };
}
export const acabouOTempo = (e, agora) => e.passo === 'correndo' && agora > e.ate + FOLGA;
export function encerrarTempo(e, agora) { if (!acabouOTempo(e, agora)) return null; e.passo = 'resumo'; return { estado: e }; }

/** Três pistas: a equipe fechou o palpite. Os dois palpites são falados juntos, quando as duas equipes decidiram. */
export function decidimos(e, l) { const t = daEquipe(e, l); if (e.passo !== 'pistas' || e.dec[t]) return null; e.dec[t] = 1; if (e.dec.every(Boolean)) e.passo = 'chutes'; return conferirChutes(e); }
export function julgar(e, l, valeu, id) {
  const [t, i] = minhaVez(e, l); if (e.passo !== 'chutes' || e.chute[t]) throw new JogadaInvalida('Essa parte já passou.');
  e.chute[t] = valeu ? 1 : 2; if (valeu) descobrir(e, t, i, id);
  return conferirChutes(e);
}
function conferirChutes(e) {
  if (e.passo !== 'chutes' || !e.chute.every(Boolean)) return { estado: e };
  const fim = [0, 1].filter((t) => completa(e, t));
  if (fim.length === 1) return vencer(e, fim[0]);
  if (fim.length === 2) e.empate = 1; // as duas completaram o sonho juntas: desempate
  e.passo = 'resumo'; return { estado: e };
}
/** Quem segurava a carta caiu: alguém da equipe fica com outra palavra da mesma categoria. */
export function herdar(e, l, i, online) {
  const t = daEquipe(e, l), c = e.cartas[i];
  if (e.fase !== 'jogo' || !c || c.t !== t || !valendo(c) || c.l === l || online(c.l)) return null;
  const extra = {}, naVez = e.vez?.[t] === i;
  if (c.x) c.fora = 1;
  else { const k = (c.k || 0) + 1; if (k > 2) throw new JogadaInvalida('Não há mais palavras de reserva para esta carta.'); c.k = k; c.l = l; extra.revelar = { [`${['', 'rA', 'rB'][k]}${e.p}/${i}`]: l }; }
  if (naVez) {
    e.vez[t] = null; e.pronto[t] = 0;
    if (e.passo === 'pistas' || e.passo === 'chutes') { e.dec[t] = 1; e.chute[t] ||= 2; if (e.passo === 'pistas' && e.dec.every(Boolean)) e.passo = 'chutes'; return { ...conferirChutes(e), ...juntarRevelar(e, extra) }; }
  }
  return { estado: e, ...extra };
}
const juntarRevelar = (e, extra) => (e.fase === 'fim' ? { revelar: { ...extra.revelar, ...abrirTudo(e) } } : extra);
/** Cartas que ainda têm dono desconectado, para a equipe poder herdar. */
export const orfas = (e, t, online) => e.cartas.map((c, i) => ({ ...c, i })).filter((c) => c.t === t && valendo(c) && !!c.x === !!e.empate && !online(c.l) && (c.k || 0) < 2);

// ---------- fim ----------
const abrirTudo = (e) => Object.fromEntries([[`e${e.p}/0`, 'todos'], ...e.cartas.map((c, i) => [c, i]).filter(([c]) => !c.x && !c.w).map(([, i]) => [lugarDaPalavra(e, i).join('/'), 'todos'])]);
/** A primeira equipe que completa o sonho vence, e os dois sonhos são abertos para todos. */
function vencer(e, t) { e.fase = 'fim'; e.passo = 'fim'; e.venceu = t; return { estado: e, revelar: abrirTudo(e) }; }
/**
 * Encaixa as palavras nas lacunas. Se uma categoria se repete, vale a ordem de descoberta, e as que faltaram completam o resto.
 * palavras: { indiceDaCarta: id }. Devolve pedaços: textos soltos e { w, achou }.
 */
export function montarSonho(e, t, estrutura, palavras) {
  const l = doSonho(e, t).map((c) => ({ w: c.w || palavras[c.i], achou: !!c.w, o: c.o ?? 1000 + c.i })).sort((a, b) => a.o - b.o);
  return ESTRUTURAS[estrutura].frase.split(/(\[\w+\])/).filter(Boolean).map((x) => {
    const m = x.match(/^\[(\w+)\]$/); if (!m) return x;
    const i = l.findIndex((c) => fragmento(c.w)?.cat === m[1]); return i < 0 ? '…' : (({ w, achou }) => ({ w, achou }))(l.splice(i, 1)[0]);
  });
}
