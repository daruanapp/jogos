// Regras de Por Acenos. Só funções puras: recebem o estado e devolvem o estado novo.
// Uma carta é o número dela em palavras.js. Um jogador é dupla × 2 + lugar na dupla (0 ou 1).
import { PALAVRAS } from './palavras.js';

export const MIN = 2, MAX = 6, CARTAS = 40, TEMPO = 30000;
export const RODADAS = [
  { nome: 'Falando', curto: 'Fale à vontade', pula: false, erra: false },
  { nome: 'Uma palavra', curto: 'Uma palavra só', pula: true, erra: true },
  { nome: 'Por acenos', curto: 'Só gestos e sons', pula: true, erra: true },
];

export class JogadaInvalida extends Error {}
const exigir = (ok, msg) => { if (!ok) throw new JogadaInvalida(msg); };
const copia = (e) => JSON.parse(JSON.stringify(e));

export function acaso(n) {
  const b = new Uint32Array(1), lim = 4294967296 - (4294967296 % n);
  do crypto.getRandomValues(b); while (b[0] >= lim);
  return b[0] % n;
}
export function embaralhar(l) {
  const a = [...l];
  for (let i = a.length - 1; i > 0; i--) { const j = acaso(i + 1); [a[i], a[j]] = [a[j], a[i]]; }
  return a;
}

export const palavras = (estrelas) => PALAVRAS.filter((x) => estrelas.includes(x.estrelas)).map((x) => x.id);
export const dupla = (q) => q >> 1;
/** Quem fica com o baralho nesta vez, e quem adivinha. Só existe depois da escolha da dupla. */
export const comBaralho = (e) => (e.maoDe[e.vez] === null ? null : e.vez * 2 + e.maoDe[e.vez]);
export const adivinha = (e) => (e.maoDe[e.vez] === null ? null : e.vez * 2 + 1 - e.maoDe[e.vez]);
export const soma = (l) => l.reduce((a, b) => a + b, 0);
/** Pontos de uma dupla com o que ela já acertou na vez que está em andamento. */
export const pontos = (e, d) => soma(e.pontos[d]) + (e.turno && d === e.vez ? e.turno.acertos.length : 0);
/** Cartas que ainda faltam nesta rodada, sem contar as já acertadas. */
export const faltam = (e) => e.monte.length + (e.turno ? e.turno.fora.length + (e.turno.carta === null ? 0 : 1) : 0);

// ---------- preparo e curadoria ----------
/** recentes: as cartas da partida anterior, que só voltam se faltar palavra. */
export function preparar({ partida = 1, duplas, estrelas = [1], recentes = [] }) {
  exigir(duplas >= MIN && duplas <= MAX, 'O jogo é para 2 a 6 duplas.');
  exigir(estrelas.length, 'Escolha pelo menos um nível.');
  const todas = palavras(estrelas), novas = todas.filter((c) => !recentes.includes(c)), velhas = todas.filter((c) => recentes.includes(c));
  const reserva = [...embaralhar(velhas), ...embaralhar(novas)];       // o fim da fila sai primeiro
  const n = duplas * 2, maos = Array.from({ length: n }, () => []);
  for (let i = 0; i < CARTAS; i++) maos[i % n].push(reserva.pop());
  return { fase: 'curadoria', p: partida, n: 0, estrelas, duplas, quem: 0, viu: false, maos, reserva, trocas: 0 };
}
/** O celular chegou na mão certa: as cartas aparecem. */
export function ver(e0) { const e = copia(e0); exigir(e.fase === 'curadoria' && !e.viu, 'As cartas já estão abertas.'); e.viu = true; e.n++; return e; }
/** Troca uma carta por outra das mesmas estrelas escolhidas. A que sai não volta. */
export function trocar(e0, c) {
  const e = copia(e0), i = e.fase === 'curadoria' ? e.maos[e.quem].indexOf(c) : -1;
  exigir(i >= 0 && e.viu, 'Essa carta não está com você.');
  exigir(e.reserva.length, 'Acabaram as palavras novas desses níveis.');
  e.maos[e.quem][i] = e.reserva.pop(); e.trocas++; e.n++;
  return e;
}
/** Passa para o próximo jogador. Depois do último, embaralha tudo e começa a partida. */
export function pronto(e0) {
  const e = copia(e0); exigir(e.fase === 'curadoria' && e.viu, 'Veja as cartas primeiro.');
  e.n++; e.quem++; e.viu = false;
  if (e.quem < e.maos.length) return e;
  const baralho = e.maos.flat(), d = e.duplas;
  return { fase: 'jogo', p: e.p, n: e.n, estrelas: e.estrelas, duplas: d, baralho, monte: embaralhar(baralho), rodada: 0, abre: true, vez: acaso(d), maoDe: Array(d).fill(null), pontos: Array.from({ length: d }, () => [0, 0, 0]), turno: null };
}

// ---------- a vez de uma dupla ----------
const emJogo = (e) => exigir(e.fase === 'jogo', 'A partida não está em andamento.');
export function abrirRodada(e0) { const e = copia(e0); emJogo(e); e.abre = false; e.n++; return e; }
/** Na primeira vez da dupla, ela diz quem começa com o baralho. Depois, os dois se alternam. */
export function escolher(e0, k) {
  const e = copia(e0); emJogo(e);
  exigir(e.maoDe[e.vez] === null, 'Esta dupla já escolheu.'); exigir(k === 0 || k === 1, 'Escolha um dos dois.');
  e.maoDe[e.vez] = k; e.primeira = true; e.n++;
  return e;
}
/** Só antes de o tempo correr, para o caso de um toque errado. */
export function desescolher(e0) { const e = copia(e0); emJogo(e); exigir(e.primeira && !e.turno, 'A dupla já começou.'); e.maoDe[e.vez] = null; e.primeira = false; e.n++; return e; }
export function comecar(e0) {
  const e = copia(e0); emJogo(e);
  exigir(!e.turno && !e.abre && e.maoDe[e.vez] !== null, 'Ainda não dá para começar.');
  e.primeira = false; e.turno = { carta: e.monte.pop(), acertos: [], fora: [], hist: [], resta: TEMPO, fim: '' }; e.n++;
  return e;
}
/** t: 'acerto', 'erro' ou 'pulo'. resta: quanto falta do tempo, em milésimos. */
export function marcar(e0, t, resta) {
  const e = copia(e0), u = e.turno, r = RODADAS[e.rodada]; emJogo(e);
  exigir(u && !u.fim && u.carta !== null, 'A vez já acabou.');
  exigir(['acerto', 'erro', 'pulo'].includes(t), 'Jogada desconhecida.');
  exigir(t !== 'erro' || r.erra, 'Na rodada 1 não tem erro: continuem até acertar.');
  exigir(t !== 'pulo' || r.pula, 'Na rodada 1 não dá para pular.');
  (t === 'acerto' ? u.acertos : u.fora).push(u.carta);
  u.hist.push([u.carta, t]); u.resta = Math.max(0, Math.round(resta)); e.n++;
  u.carta = e.monte.length ? e.monte.pop() : null;                    // erradas e puladas só voltam na próxima vez
  if (u.carta === null) u.fim = u.fora.length ? 'separadas' : 'monte';
  return e;
}
/** Guarda o tempo que falta, para a vez continuar de onde parou. */
export function parar(e0, resta) { const e = copia(e0); if (e.turno && !e.turno.fim) e.turno.resta = Math.max(0, Math.round(resta)); return e; }
export function acabarTempo(e0) {
  const e = copia(e0), u = e.turno; emJogo(e); exigir(u && !u.fim, 'A vez já acabou.');
  u.resta = 0; u.fim = 'tempo'; e.n++;
  if (u.carta !== null) { e.monte.push(u.carta); u.carta = null; }
  return e;
}
/** Volta à última carta, com o tempo que faltava. Serve durante a vez ou quando o monte acabou antes do tempo. */
export function desfazer(e0) {
  const e = copia(e0), u = e.turno; emJogo(e); exigir(u && u.hist.length && u.fim !== 'tempo', 'Não há carta para desfazer.');
  const [c, t] = u.hist.pop();
  (t === 'acerto' ? u.acertos : u.fora).pop();
  if (u.carta !== null) e.monte.push(u.carta);
  u.carta = c; u.fim = ''; e.n++;
  return e;
}
/** Depois que o tempo acabou, muda a última carta marcada: de acerto para não, ou de não para acerto. */
export function corrigir(e0) {
  const e = copia(e0), u = e.turno; emJogo(e); exigir(u && u.hist.length && u.fim === 'tempo', 'Não há carta para corrigir.');
  const h = u.hist.at(-1), c = h[0];
  if (h[1] === 'acerto') { u.acertos.pop(); u.fora.push(c); h[2] = h[1]; h[1] = 'tirada'; }
  else { u.fora.splice(u.fora.lastIndexOf(c), 1); u.acertos.push(c); h[2] ||= h[1]; h[1] = 'acerto'; }
  e.n++;
  return e;
}
/** Fecha a vez: soma os pontos, devolve ao monte o que não saiu e chama a próxima dupla. */
export function seguir(e0) {
  const e = copia(e0), u = e.turno; emJogo(e); exigir(u && u.fim, 'A vez ainda não acabou.');
  e.pontos[e.vez][e.rodada] += u.acertos.length;
  e.monte = embaralhar([...e.monte, ...u.fora]); e.turno = null; e.n++;
  e.maoDe[e.vez] = 1 - e.maoDe[e.vez]; e.vez = (e.vez + 1) % e.duplas;
  if (e.monte.length) return e;
  if (e.rodada === 2) { e.fase = 'fim'; const m = Math.max(...e.pontos.map(soma)); e.venceram = e.pontos.map((l, d) => (soma(l) === m ? d : -1)).filter((d) => d >= 0); return e; }
  e.rodada++; e.abre = true; e.monte = embaralhar(e.baralho);
  return e;
}
