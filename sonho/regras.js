// O Sonho do Rei: regras da partida, sem tela e sem rede.
//
// O estado é visível para a sala inteira, então a palavra e as dicas nunca aparecem nele em claro enquanto alguém adivinha.
// Cada pessoa que dá dicas recebe um segredo com a palavra e as chaves. Qualquer uma delas pode levar a partida adiante.
import { PALAVRAS as BIBLIA } from '../acenos/palavras.js';
import { CATEGORIAS, OUTRAS } from './palavras.js';
import { abrir, compara, fechar, normal, novaChave, partes, reconhece } from './texto.js';

/** Só as palavras curtas da lista de Por Acenos: até duas palavras de peso, sem contar "de", "do", "da". */
const LEVES = new Set(['a', 'o', 'e', 'de', 'do', 'da', 'dos', 'das', 'no', 'na', 'em', 'ao']);
export const PALAVRAS = BIBLIA.filter((p) => normal(p.palavra.replace(/-/g, '')).split(' ').filter((w) => !LEVES.has(w)).length <= 2);
export { CATEGORIAS, OUTRAS };
/** Todas as palavras que o app conhece, para não confundir um nome com outro no palpite. */
export const TODAS = [...BIBLIA, ...OUTRAS];
const POR_ID = new Map([...PALAVRAS, ...OUTRAS].map((p) => [p.id, p]));
export const palavra = (id) => POR_ID.get(id);
export const TOTAL = 13, SEGUNDOS = 15, FOLGA = 2500, LUGARES = 14;
export const MODOS = { coop: { min: 3, max: 10 }, duelo: { min: 6, max: 14, grupo: 3 } };
export const GRUPOS = ['Leões', 'Touros'];
export class JogadaInvalida extends Error {}
export const acaso = (n) => { const a = new Uint32Array(1), lim = 2 ** 32 - (2 ** 32 % n); do crypto.getRandomValues(a); while (a[0] >= lim); return a[0] % n; };
export const embaralhar = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = acaso(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };

// ---------- sala ----------
export const salaNova = (e) => ({ fase: 'sala', p: e?.p || 0, modo: e?.modo || 'coop', estrelas: e?.estrelas || [1, 2, 3], cats: e?.cats || [], escolha: e?.escolha || {}, usadas: e?.usadas || [] });
/** Quem está em cada grupo: as escolhas valem, e o resto completa o grupo menor. */
export function dividir(escolha, gente) {
  const g = [[], []], livres = [];
  for (const l of gente) (escolha[l] === 0 || escolha[l] === 1 ? g[escolha[l]] : livres).push(l);
  for (const l of livres) (g[1].length < g[0].length ? g[1] : g[0]).push(l);
  return g.map((x) => x.sort((a, b) => a - b));
}
export function sortearGrupos(gente) { const l = embaralhar(gente); return Object.fromEntries(l.map((x, i) => [x, i % 2])); }
/** O que falta para começar, ou '' se está tudo pronto. */
export function problemaDaSala(e, gente) {
  const M = MODOS[e.modo], n = gente.length;
  if (n < M.min) return `${M.min - n === 1 ? 'Falta 1 pessoa' : `Faltam ${M.min - n} pessoas`} para começar.`;
  if (n > M.max) return `Este modo vai até ${M.max} pessoas.`;
  if (e.modo === 'duelo') { const i = dividir(e.escolha, gente).findIndex((g) => g.length < M.grupo); if (i >= 0) return `Os ${GRUPOS[i]} precisam de pelo menos ${M.grupo} pessoas.`; }
  return e.estrelas.length || e.cats?.length ? '' : 'Escolham pelo menos um tipo de palavra.';
}
export function comecar(e, gente) {
  const s = salaNova(e), falta = problemaDaSala(s, gente);
  if (falta) throw new JogadaInvalida(falta);
  const times = s.modo === 'duelo' ? dividir(s.escolha, gente) : [[...gente]];
  if (s.modo === 'duelo') s.escolha = Object.fromEntries(times.flatMap((t, i) => t.map((l) => [l, i]))); // para os grupos voltarem iguais na próxima
  return { ...s, fase: 'jogo', p: s.p + 1, times, vez: times.map((t) => acaso(t.length)), rod: 0, restam: TOTAL, pts: times.map(() => 0), hist: [], fila: [], passo: 'sortear', r: null };
}

// ---------- rodada ----------
export const cota = (e, t) => (e.times[t].length <= 4 ? 2 : 1); // com 3 ou 4 no grupo, cada um dá duas dicas
export const timeDe = (e, l) => e.times?.findIndex((t) => t.includes(l)) ?? -1;
export const chaveDaRodada = (e) => `${e.p}.${e.rod}.${e.r?.troca ?? 0}`;
/** Cada opção marcada tem a mesma chance, para as 264 da Bíblia não engolirem as 50 de Comida. */
function restantes(e) {
  const livre = (p) => !e.usadas.includes(p.id), montes = [...e.estrelas.map((n) => PALAVRAS.filter((p) => p.estrelas === n && livre(p))), ...(e.cats || []).map((c) => OUTRAS.filter((p) => p.cat === c && livre(p)))].filter((l) => l.length);
  return montes.length ? montes[acaso(montes.length)] : [];
}
function sortearPalavra(e) {
  let l = restantes(e);
  if (!l.length) { e.usadas = e.hist.map((h) => h.id); l = restantes(e); if (!l.length) { e.usadas = []; l = restantes(e); } } // já passaram todas: a lista recomeça
  return l[acaso(l.length)];
}
/** Entrega a palavra a quem dá dicas. Quem adivinha não recebe nada. */
function entregar(e) {
  const w = sortearPalavra(e), geral = novaChave(), pilha = `w${e.p}-${e.rod}-${e.r.troca}`, esconder = { [pilha]: {} }, revelar = {};
  e.r.pilha = pilha;
  for (const g of e.r.g) { const chave = novaChave(); for (const l of g.d) { esconder[pilha][l] = `${w.id}|${chave}|${geral}`; revelar[`${pilha}/${l}`] = l; } }
  return { estado: e, esconder, revelar };
}
export const lerSegredo = (t) => { const [id, chave, geral] = t.split('|'); return { id: Number(id), chave, geral }; };
/** Começa a próxima palavra. Quem está desconectado fica fora desta rodada. */
export function novaRodada(e, online) {
  if (e.passo !== 'sortear') return null;
  for (const l of e.fila) if (timeDe(e, l) < 0) { const t = e.times.length > 1 && e.times[1].length < e.times[0].length ? 1 : 0; e.times[t].push(l); }
  e.fila = []; e.rod++; e.restam--; e.passo = 'rodada'; e.r = { troca: 0, limite: 0, sem: [], g: [] };
  e.times.forEach((time, t) => {
    const on = time.filter(online), pode = on.length >= 2 ? on : time;
    let i = e.vez[t]; for (let k = 0; k < time.length && !pode.includes(time[i % time.length]); k++) i++;
    i %= time.length; e.vez[t] = (i + 1) % time.length;
    e.r.g.push({ adv: time[i], d: pode.filter((l) => l !== time[i]), et: 'escrever' });
  });
  return entregar(e);
}
export function trocarPalavra(e, l, seg) {
  if (e.passo !== 'rodada' || !e.r.g.some((g) => g.d.includes(l)) || e.r.g.some((g) => g.et !== 'escrever')) throw new JogadaInvalida('Agora não dá mais para trocar a palavra.');
  if (e.r.limite) throw new JogadaInvalida('Agora não dá mais para trocar a palavra.');
  e.usadas.push(seg.id); e.r.troca++; e.r.sem = [];
  return entregar(e);
}

/** O aviso individual de cada celular: a rodada, as dicas fechadas e se já conferiu. */
export const aviso = (e, l, dicas, seg, ok = 0) => JSON.stringify({ k: chaveDaRodada(e), d: dicas.map((x, i) => fechar(x, `${seg.chave}${l}.${i}`)), ...(ok ? { ok: 1 } : {}) });
export function lerAviso(e, texto) { try { const a = JSON.parse(texto); return a && a.k === chaveDaRodada(e) ? a : null; } catch { return null; } }
export const abrirDica = (cod, l, i, chave) => abrir(cod, `${chave}${l}.${i}`);

/** Corta as dicas iguais e as da mesma família. 1: igual, não volta. 2: da mesma família, o grupo pode devolver. */
export function cortar(textos) {
  const c = textos.map(() => 0);
  for (let i = 0; i < textos.length; i++) for (let j = i + 1; j < textos.length; j++) { const x = compara(textos[i], textos[j]); if (x) for (const k of [i, j]) c[k] = x === 'igual' ? 1 : c[k] || 2; }
  return c;
}
export const faltam = (e, t, avisos) => { const g = e.r.g[t]; return g.d.filter((l) => !e.r.sem.includes(l) && !(g.et === 'conferir' ? lerAviso(e, avisos[l])?.ok : lerAviso(e, avisos[l]))); };

/** Encerra a parte de um grupo. A chave dele vai fechada com a chave geral, para as dicas só abrirem no fim da rodada. */
function encerrar(e, g, res, seg) { g.res = res; g.et = 'fim'; if (seg) g.abre = fechar(seg.chave, seg.geral); }
/**
 * O próximo passo automático, feito pelo celular de alguém que dá dicas no grupo t.
 * v: { avisos: textos individuais, agora, seg: o segredo deste celular }. Devolve { estado, esconder, revelar } ou null.
 */
export function adiantar(e, t, v) {
  if (e.fase !== 'jogo' || e.passo !== 'rodada') return null;
  const g = e.r.g[t], falta = () => faltam(e, t, v.avisos);
  if (g.et === 'escrever') {
    const acabou = e.r.limite && v.agora >= e.r.limite + FOLGA;
    if (falta().length && !acabou) return null;
    const l = g.d.flatMap((q) => (lerAviso(e, v.avisos[q])?.d || []).map((c, i) => ({ q, i, c }))), textos = l.map((x) => abrirDica(x.c, x.q, x.i, v.seg.chave)), cortes = cortar(textos);
    g.dicas = l.map((x, k) => [x.q, x.i, x.c, cortes[k]]); g.et = 'conferir';
    if (e.r.g.length > 1 && !e.r.limite && e.r.g[1 - t].et === 'escrever') e.r.limite = v.agora + SEGUNDOS * 1000;
    if (!cortes.some((c) => c !== 1)) { encerrar(e, g, 'semdica', v.seg); return revelarRodada(e, v) || { estado: e }; }
    return { estado: e };
  }
  if (g.et === 'conferir') {
    if (falta().length) return null;
    const boas = g.dicas.filter((d) => !d[3]).map((d) => abrirDica(d[2], d[0], d[1], v.seg.chave));
    if (!boas.length) { encerrar(e, g, 'semdica', v.seg); return revelarRodada(e, v) || { estado: e }; }
    const pilha = `v${e.p}-${e.rod}-${e.r.troca}-${t}`, l = embaralhar(boas);
    g.et = 'palpite'; g.v = pilha; g.n = l.length;
    return { estado: e, esconder: { [pilha]: l }, revelar: Object.fromEntries(l.map((_, i) => [`${pilha}/${i}`, g.adv])) };
  }
  if (g.et === 'julgar' && reconhece(g.pal, palavra(v.seg.id), TODAS)) { encerrar(e, g, 'acerto', v.seg); return revelarRodada(e, v) || { estado: e }; }
  if (g.et === 'fim' && !g.abre) { g.abre = fechar(v.seg.chave, v.seg.geral); return revelarRodada(e, v) || { estado: e }; } // pulou: quem pula não tem a chave
  return revelarRodada(e, v);
}
/** Quando todos os grupos terminaram, mostra a palavra e as dicas de todos, e conta os pontos. */
function revelarRodada(e, v) {
  if (e.r.g.some((g) => g.et !== 'fim' || !g.abre)) return null;
  const w = v.seg.id;
  e.usadas.push(w); e.r.id = w; e.passo = 'resultado';
  for (const g of e.r.g) { const ch = abrir(g.abre, v.seg.geral); g.dicas = (g.dicas || []).map(([q, i, c, x]) => [q, abrirDica(c, q, i, ch), x]); delete g.abre; delete g.v; delete g.n; }
  e.antes = [...e.pts];
  if (e.modo === 'coop') {
    const r = e.r.g[0].res;
    if (r === 'acerto') e.pts[0]++;
    if (r === 'erro') { if (e.restam > 0) { e.restam--; e.r.levou = 1; } else if (e.pts[0] > 0) { e.pts[0]--; e.r.levou = 2; } } // 1: a próxima palavra. 2: um acerto, porque o monte acabou
  } else e.r.g.forEach((g, t) => { if (g.res === 'acerto') e.pts[t]++; if (g.res === 'erro') e.pts[1 - t]++; });
  e.hist.push({ id: w, g: e.r.g.map((g) => [g.adv, g.res]) });
  e.acabou = e.restam <= 0 ? 1 : 0;
  return { estado: e };
}

// ---------- o que cada um faz ----------
const doGrupo = (e, l, et) => { const g = e.passo === 'rodada' && e.r.g.find((x) => x.et === et && x.d.includes(l)); if (!g) throw new JogadaInvalida('Essa parte já passou.'); return g; };
/** Corta ou devolve uma dica. As iguais não voltam. */
export function marcar(e, l, k) { const d = doGrupo(e, l, 'conferir').dicas[k]; if (!d || d[3] === 1) return null; d[3] = d[3] ? 0 : 3; return { estado: e }; }
const daVez = (e, l) => { const g = e.passo === 'rodada' && e.r.g.find((x) => x.et === 'palpite' && x.adv === l); if (!g) throw new JogadaInvalida('Essa parte já passou.'); return g; };
export function palpitar(e, l, texto) { const g = daVez(e, l), t = String(texto).replace(/\s+/g, ' ').trim().slice(0, 40); if (!partes(t).join('')) throw new JogadaInvalida('Escreva seu palpite.'); g.pal = t; g.et = 'julgar'; return { estado: e }; }
export function pular(e, l) { const g = daVez(e, l); g.res = 'pulou'; g.et = 'fim'; return { estado: e }; }
/** O app não reconheceu o palpite: quem deu as dicas decide. */
export function decidir(e, l, valeu, seg, v) { const g = doGrupo(e, l, 'julgar'); encerrar(e, g, valeu ? 'acerto' : 'erro', seg); return revelarRodada(e, { ...v, seg }) || { estado: e }; }
/** Segue sem alguém que caiu. Quem ia adivinhar conta como pulo. */
export function seguirSem(e, l) {
  if (e.passo !== 'rodada') return null;
  const g = e.r.g.find((x) => x.adv === l && x.et === 'palpite');
  if (g) { g.res = 'pulou'; g.et = 'fim'; return { estado: e }; }
  if (e.r.g.some((x) => x.d.includes(l)) && !e.r.sem.includes(l)) { e.r.sem.push(l); return { estado: e }; }
  return null;
}
export function seguir(e) {
  if (e.passo !== 'resultado') return null;
  if (e.acabou) { e.fase = 'fim'; e.passo = 'fim'; } else e.passo = 'sortear';
  return { estado: e };
}
export function entrarNaFila(e, l) { if (e.fase !== 'jogo' || timeDe(e, l) >= 0 || e.fila.includes(l) || e.acabou) return null; if (e.times.flat().length + e.fila.length >= MODOS[e.modo].max) throw new JogadaInvalida('A partida já está com todos os lugares.'); e.fila.push(l); return { estado: e }; }

// ---------- a estátua ----------
/** Treze peças, dos pés à cabeça, como no sonho: barro, ferro, bronze, prata e ouro. */
export const METAIS = [
  { nome: 'barro', ate: 2, parte: 'Pés de barro', frase: 'A estátua mal ficou em pé. O rei quer ouvir de novo.' },
  { nome: 'ferro', ate: 5, parte: 'Pernas de ferro', frase: 'As pernas seguram, mas falta quase todo o sonho.' },
  { nome: 'bronze', ate: 8, parte: 'Ventre de bronze', frase: 'O rei já reconhece parte do que sonhou.' },
  { nome: 'prata', ate: 11, parte: 'Peito e braços de prata', frase: 'O rei se inclina no trono. Faltou pouco.' },
  { nome: 'ouro', ate: 13, parte: 'Cabeça de ouro', frase: 'O sonho inteiro foi revelado, e o rei reconhece o Deus do céu.' },
];
export const metal = (n) => METAIS.find((m) => n <= m.ate) || METAIS.at(-1);
export const vencedor = (e) => (e.pts[0] === e.pts[1] ? -1 : e.pts[0] > e.pts[1] ? 0 : 1);
