// Regras de Tudo Tem Seu Tempo. Só funções puras: recebem o estado e devolvem { estado }.
// Uma carta é o número dela em eventos.js. As mãos ficam abertas, como no jogo de mesa: o que ninguém vê é a data.
import { EVENTOS } from './eventos.js';

export const MIN = 2, MAX = 8, MAOS = [4, 5, 6];
export const maoComum = (n) => (n <= 3 ? 6 : n <= 5 ? 5 : 4);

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

export const chave = (modo, c) => (modo === 'livro' ? EVENTOS[c].porLivro : EVENTOS[c].porData);
export const baralho = (caixas) => EVENTOS.filter((x) => caixas.includes(x.estrelas)).map((x) => x.id);
/** Em que espaço da linha a carta entra. O espaço 0 fica antes de todas. */
export const lugarCerto = (e, c) => { const i = e.linha.findIndex((x) => chave(e.modo, x) > chave(e.modo, c)); return i < 0 ? e.linha.length : i; };
/** Quem já ficou sem cartas e espera o fim da rodada. */
export const prontos = (e) => (e.desempate ? [] : e.ativos.filter((q) => !e.maos[q].length));

// ---------- preparo ----------
export function preparar({ partida, ordem, primeiro, modo = 'data', caixas = [1], mao }) {
  const n = ordem.length, i = Math.max(0, ordem.indexOf(primeiro));
  exigir(n >= MIN && n <= MAX, 'O jogo é para 2 a 8 jogadores.');
  exigir(caixas.length, 'Escolha pelo menos um grupo de cartas.');
  const roda = [...ordem.slice(i), ...ordem.slice(0, i)], monte = embaralhar(baralho(caixas)), k = mao || maoComum(n);
  const maos = Object.fromEntries(roda.map((q) => [q, monte.splice(-k)]));
  return { estado: { fase: 'jogo', p: partida, n: 0, modo, caixas, mao: k, ordem: roda, ativos: [...roda], vez: roda[0], rodada: 1, maos, linha: [monte.pop()], monte, fora: [], desempate: 0, acertos: [], ult: { t: 'comeco' } } };
}

function comprar(e) {
  if (!e.monte.length) { e.monte = embaralhar(e.fora); e.fora = []; }
  return e.monte.pop();
}
const acabar = (e, quem) => { e.fase = 'fim'; e.fim = { q: quem }; };

/** Passa a vez. No fim da rodada, vê se alguém venceu ou se há desempate. */
function passar(e) {
  const i = e.ativos.indexOf(e.vez);
  if (i < e.ativos.length - 1) e.vez = e.ativos[i + 1];
  else {
    const bons = e.desempate ? e.acertos : prontos(e);
    if (bons.length === 1) return acabar(e, bons);
    e.rodada++;
    if (bons.length) e.ativos = bons;                       // os outros saem; se ninguém acertou no desempate, todos tentam de novo
    if (e.desempate || bons.length) e.desempate++;
    e.acertos = [];
    e.vez = e.ativos[0];
    if (e.desempate && e.monte.length + e.fora.length < e.ativos.length) return acabar(e, e.ativos); // não há cartas para outra rodada: a vitória é dividida
  }
  if (e.desempate) e.maos[e.vez] = [comprar(e)];            // no desempate, cada um joga uma carta tirada do monte
}

// ---------- jogadas ----------
export function colocar(e0, q, c, pos) {
  const e = copia(e0);
  exigir(e.fase === 'jogo' && e.vez === q, 'Ainda não é a sua vez.');
  exigir(e.maos[q].includes(c), 'Essa carta não está com você.');
  exigir(Number.isInteger(pos) && pos >= 0 && pos <= e.linha.length, 'Escolha um lugar na linha.');
  const certo = lugarCerto(e, c), ok = certo === pos;
  e.maos[q] = e.maos[q].filter((x) => x !== c);
  e.ult = { t: 'colocou', q, c, ok, certo };
  if (ok) { e.linha.splice(pos, 0, c); if (e.desempate) e.acertos.push(q); }
  else if (e.desempate) e.fora.push(c);
  else { const nova = comprar(e); if (nova !== undefined) e.maos[q].push(nova); e.fora.push(c); }
  e.n++;
  passar(e);
  return { estado: e };
}

/** Passa a vez de quem perdeu a conexão. No desempate, conta como erro. */
export function pular(e0, q) {
  const e = copia(e0);
  exigir(e.fase === 'jogo' && e.vez === q, 'A vez já passou.');
  if (e.desempate) e.fora.push(...e.maos[q].splice(0));
  e.ult = { t: 'pulou', q };
  e.n++;
  passar(e);
  return { estado: e };
}
