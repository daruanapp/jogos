// Regras de Babelês. Só funções puras: recebem o estado e devolvem { estado, esconder, revelar }.
// Toda carta é uma referência "pilha/indice". O valor fica escondido no banco até ser revelado a alguém.
//   palavra     "P" + ordem (0 a 3) + palavra (0 a 9)
//   construção  "C" + número (0 a 15)
//   material    0 a 3          confusão  0 a 8

export const ORDENS = [
  { id: 'erguer', nome: 'Erguer', faz: 'Pague o custo e ponha uma construção na torre.' },
  { id: 'ajuntar', nome: 'Ajuntar', faz: 'Pegue 2 materiais.' },
  { id: 'repartir', nome: 'Repartir', faz: 'Dê até 3 materiais ou construções.' },
  { id: 'mostrar', nome: 'Mostrar', faz: 'Mostre a todos até 2 cartas suas.' },
];
// As quatro primeiras são as palavras do começo, uma para cada ordem.
export const PALAVRAS = ['TUBÁ', 'LEMI', 'NOZÊ', 'FARÚ', 'GIDÔ', 'ZAPÉ', 'VULI', 'DUNÊ', 'KESSÁ', 'JOMÃ'];
export const MATERIAIS = [
  { nome: 'tijolo', varios: 'tijolos' }, { nome: 'betume', varios: 'betumes' },
  { nome: 'ferramenta', varios: 'ferramentas' }, { nome: 'madeira', varios: 'madeiras' },
];
export const ARTES = { estatua: 'estátua', relevo: 'relevo', porta: 'porta', escada: 'escada' };
const [T, B, F, M] = [0, 1, 2, 3];
export const CONSTRUCOES = [
  ...[[F, F, B], [F, F, T], [F, F, M], [T, T, F]].map((custo) => ({ custo, arte: 'estatua' })),
  ...[[T, B, F], [T, B, M], [T, F, M], [B, F, M]].map((custo) => ({ custo, arte: 'relevo' })),
  ...[[M, M, F], [M, M, B], [M, M, T], [T, T, M]].map((custo) => ({ custo, arte: 'porta' })),
  ...[[B, B, T], [B, B, M], [B, B, F], [T, T, B]].map((custo) => ({ custo, arte: 'escada' })),
];
export const CONFUSOES = [
  { id: 'estatua', nome: 'A estátua cai', faz: 'Tire uma estátua da camada em obra. Ela volta para o monte de ideias.' },
  { id: 'relevo', nome: 'O relevo racha', faz: 'Tire um relevo da camada em obra. Ele volta para o monte de ideias.' },
  { id: 'porta', nome: 'Portas emperradas', faz: 'Descarte 1 material para cada porta da torre.' },
  { id: 'escada', nome: 'Escadas quebradas', faz: 'Descarte 1 material para cada escada da torre.' },
  { id: 'trocada', nome: 'Língua trocada', faz: 'Pegue uma palavra dos descartes. Ela troca de lugar com a sua da mesma ordem.' },
  { id: 'plantas', nome: 'Plantas trocadas', faz: 'Dê todas as suas construções a quem está à sua esquerda.' },
  { id: 'carga', nome: 'Carga errada', faz: 'Dê todos os seus materiais a quem está à sua direita.' },
  { id: 'esqueceu', nome: 'Fugiu a palavra', faz: 'Descarte uma palavra sua. Você só volta a ter essa ordem quando pegar outra.' },
  { id: 'calado', nome: 'Sem palavras', faz: 'Suas palavras ficam na mesa. Até a sua próxima vez, ninguém pode lhe dar ordens.' },
];
export const CAMADAS = [4, 3, 2, 1];
export const LIMITE = 7, MIN = 2, MAX = 5, ACOES = 2;
const IDEIAS = [null, null, [6, 7], [7, 6], [8, 5], [9, 5]]; // primeiro monte: [palavras, construções]

export class JogadaInvalida extends Error {}
const exigir = (ok, msg) => { if (!ok) throw new JogadaInvalida(msg); };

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
const copia = (e) => JSON.parse(JSON.stringify(e));
export const palavraDe = (v) => ({ ordem: Number(v[1]), palavra: Number(v[2]) });
export const construcaoDe = (v) => Number(v.slice(1));

// ---------- preparo ----------
export function preparar({ partida, ordem, primeiro, confusao = false }) {
  const n = ordem.length;
  exigir(n >= MIN && n <= MAX, 'Babelês é para 2 a 5 jogadores.');
  const novas = embaralhar([0, 1, 2, 3].flatMap((o) => [4, 5, 6, 7, 8, 9].map((p) => `P${o}${p}`)));
  const cons = embaralhar(CONSTRUCOES.map((_, i) => `C${i}`));
  const valores = [], ref = (v) => { valores.push(v); return valores.length - 1; };
  const maos = {}, minhas = {}, donos = {}, pdesc = [];
  for (const q of ordem) {
    const nova = novas.pop(), troca = Number(nova[1]);
    maos[q] = [0, 1, 2, 3].map((o) => (o === troca ? nova : `P${o}${o}`)).map(ref);
    pdesc.push(ref(`P${troca}${troca}`));
    minhas[q] = [ref(cons.pop())];
    for (const i of [...maos[q], ...minhas[q]]) donos[i] = q;
  }
  const ideias = [IDEIAS[n], [5, 2], [3, 1], [2, 0]].map(([p, c]) => embaralhar([...novas.splice(0, p), ...cons.splice(0, c)]).map(ref));
  // Os números das cartas são sorteados: por eles não dá para saber que carta é qual.
  const id = embaralhar(valores.map((_, i) => i)), pc = `c${partida}`, nome = (i) => `${pc}/${id[i]}`;
  const pm = `m${partida}-0`, monte = embaralhar(Array.from({ length: 36 }, (_, i) => i % 4));
  const esconder = { [pc]: {}, [pm]: monte }, revelar = {};
  valores.forEach((v, i) => { esconder[pc][id[i]] = v; });
  for (const [i, q] of Object.entries(donos)) revelar[nome(i)] = q;
  const mat = {};
  let topo = 0;
  for (const q of ordem) mat[q] = [0, 1, 2].map(() => { const r = `${pm}/${topo++}`; revelar[r] = 'todos'; return r; });
  if (confusao) esconder[`f${partida}-0`] = embaralhar(CONFUSOES.map((_, i) => i));
  const estado = {
    v: 1, p: partida, fase: 'jogo', conf: confusao ? 1 : 0, ordem, vez: primeiro, acoes: ACOES, turno: 1, n: 1, cont: 0,
    ideias: ideias.map((l) => l.map(nome)), torre: [[], [], [], []],
    maos: Object.fromEntries(ordem.map((q) => [q, embaralhar(maos[q]).map(nome)])),
    cons: Object.fromEntries(ordem.map((q) => [q, minhas[q].map((i) => ({ r: nome(i) }))])),
    mat, mm: { k: 0, topo, n: 36 }, md: [0, 0, 0, 0], pdesc: pdesc.map(nome), fm: { k: 0, topo: 0 }, mesa: {}, pend: null, ult: { t: 'comeco' },
  };
  return { estado, esconder, revelar };
}

// ---------- consultas ----------
export const camadaAtual = (e) => e.torre.findIndex((l, i) => l.length < CAMADAS[i]);
export const monteAtual = (e) => e.ideias.findIndex((l) => l.length);
export const excedidos = (e) => e.ordem.filter((q) => e.mat[q].length > LIMITE);
export const livre = (e) => e.fase === 'jogo' && !e.pend && !excedidos(e).length;
export const seguinte = (e, q) => e.ordem[(e.ordem.indexOf(q) + 1) % e.ordem.length];
export const anterior = (e, q) => e.ordem[(e.ordem.indexOf(q) + e.ordem.length - 1) % e.ordem.length];
export const contar = (vs) => vs.reduce((c, v) => { c[v]++; return c; }, [0, 0, 0, 0]);
export const podePagar = (vs, custo) => { const t = contar(vs), c = contar(custo); return c.every((x, i) => t[i] >= x); };
export const naTorre = (e, arte) => e.torre.flat().filter((c) => CONSTRUCOES[c].arte === arte).length;
export const possiveis = (e, q, ver) => e.cons[q].filter((c) => podePagar(e.mat[q].map(ver), CONSTRUCOES[construcaoDe(ver(c.r))].custo));
/** Quantos materiais a confusão manda descartar, ou quais construções podem sair da camada em obra. */
export const castigo = (e, q, c) => {
  const { id } = CONFUSOES[c];
  if (id === 'porta' || id === 'escada') return { descartar: Math.min(naTorre(e, id), e.mat[q].length) };
  if (id === 'estatua' || id === 'relevo') return { tirar: (e.torre[camadaAtual(e)] || []).filter((x) => CONSTRUCOES[x].arte === id) };
  return {};
};

// ---------- peças comuns das jogadas ----------
const abrir = (e) => { const s = copia(e); s.n++; return { s, x: { esconder: {}, revelar: {} } }; };
const fechar = (s, x) => ({ estado: s, ...x });
/** Guarda uma cópia nova de uma carta. Ninguém a lê, a não ser "para". */
function copiar(s, x, valor, para) {
  const pilha = `x${s.p}`, i = s.cont++;
  (x.esconder[pilha] ||= {})[i] = valor;
  if (para !== undefined) x.revelar[`${pilha}/${i}`] = para;
  return `${pilha}/${i}`;
}
function ajuntar(s, x, q, quantos) {
  let n = 0;
  for (; n < quantos; n++) {
    if (s.mm.topo >= s.mm.n) {
      const volta = s.md.flatMap((c, m) => Array(c).fill(m)); if (!volta.length) break;
      s.mm = { k: s.mm.k + 1, topo: 0, n: volta.length }; s.md = [0, 0, 0, 0];
      x.esconder[`m${s.p}-${s.mm.k}`] = embaralhar(volta);
    }
    const r = `m${s.p}-${s.mm.k}/${s.mm.topo++}`; x.revelar[r] = 'todos'; s.mat[q].push(r);
  }
  return n;
}
function largar(s, q, refs, ver) {
  exigir(new Set(refs).size === refs.length && refs.every((r) => s.mat[q].includes(r)), 'Esses materiais não estão com você.');
  for (const r of refs) s.md[ver(r)]++;
  s.mat[q] = s.mat[q].filter((r) => !refs.includes(r));
}
/** Entrega construções: as abertas mudam de mão; das fechadas, quem recebe ganha uma cópia só dele. */
function passar(s, x, de, para, lista, ver) {
  for (const c of lista) s.cons[para].push(c.v === undefined ? { r: copiar(s, x, ver(c.r), para) } : c);
  s.cons[de] = s.cons[de].filter((c) => !lista.some((d) => d.r === c.r));
}
function trocarPalavra(s, x, q, ref, ver) {
  const nova = palavraDe(ver(ref)), velha = s.maos[q].find((r) => palavraDe(ver(r)).ordem === nova.ordem);
  if (velha) s.pdesc.push(copiar(s, x, ver(velha)));
  s.maos[q] = embaralhar([...s.maos[q].filter((r) => r !== velha), ref]);
}
const minhaVez = (e, q) => { exigir(e.fase === 'jogo', 'A partida já acabou.'); exigir(e.vez === q, 'Não é a sua vez.'); exigir(livre(e), 'Espere a jogada terminar.'); };
const pendencia = (e, q, t) => { exigir(e.fase === 'jogo' && e.pend?.t === t && e.pend.q === q, 'Essa escolha já foi resolvida.'); };

// ---------- vez de quem dá as ordens ----------
export function mostrarUma(e, q, ref, ver) {
  minhaVez(e, q); exigir(e.acoes > 0, 'Suas duas ações já foram.');
  const { s, x } = abrir(e); s.acoes--;
  s.ult = { t: 'mostrou', q, ...revelarCartas(s, x, q, [ref], ver) };
  return fechar(s, x);
}
function revelarCartas(s, x, q, refs, ver) {
  exigir(new Set(refs).size === refs.length, 'Escolha cartas diferentes.');
  const ps = [], cs = [];
  for (const r of refs) {
    const c = s.cons[q].find((y) => y.r === r);
    exigir(c || s.maos[q].includes(r), 'Essa carta não está com você.');
    if (!c) { const p = palavraDe(ver(r)); ps.push([p.ordem, p.palavra]); continue; }
    exigir(c.v === undefined, 'Essa construção já está aberta.');
    c.v = construcaoDe(ver(r)); x.revelar[r] = 'todos'; cs.push(c.v);
  }
  return { ps, cs };
}
export function pegarIdeia(e, q) {
  minhaVez(e, q); exigir(e.acoes === 0, 'Antes, use suas duas ações.');
  const { s, x } = abrir(e), i = monteAtual(s), ref = s.ideias[i].pop();
  if (!s.ideias[i].length && s.torre[i].length < CAMADAS[i]) { s.fase = 'fim'; s.fim = { ganhou: 0, camada: i }; s.ult = { t: 'fim', q }; return fechar(s, x); }
  x.revelar[ref] = q; s.pend = { t: 'ideia', q, r: ref };
  return fechar(s, x);
}
export function guardarIdeia(e, q, ver) {
  pendencia(e, q, 'ideia');
  const { s, x } = abrir(e), ref = s.pend.r, palavra = ver(ref)[0] === 'P';
  if (palavra) trocarPalavra(s, x, q, ref, ver); else s.cons[q].push({ r: ref });
  s.pend = null; s.vez = seguinte(s, q); s.acoes = ACOES; s.turno++; delete s.mesa[s.vez];
  s.ult = { t: 'ideia', q, palavra: palavra ? 1 : 0 };
  return fechar(s, x);
}

// ---------- quem ouviu a ordem ----------
function ouvir(e, q) {
  exigir(e.fase === 'jogo', 'A partida já acabou.'); exigir(e.vez !== q, 'Na sua vez, é você quem dá as ordens.');
  exigir(livre(e), 'Espere a jogada terminar.'); exigir(e.acoes > 0, 'As duas ações desta vez já foram.');
  exigir(!e.mesa[q], 'Suas palavras estão na mesa. Ninguém pode lhe dar ordens agora.');
}
export function entender(e, q, ref, ver) {
  ouvir(e, q); exigir(e.maos[q].includes(ref), 'Essa palavra não está com você.');
  const { s, x } = abrir(e), { ordem, palavra } = palavraDe(ver(ref)), o = { t: 'ordem', q, ps: [[ordem, palavra]] };
  s.acoes--;
  if (ordem === 1) { s.ult = { ...o, n: ajuntar(s, x, q, 2) }; return fechar(s, x); }
  const vazio = ordem === 0 ? !possiveis(s, q, ver).length : ordem === 2 ? !s.mat[q].length && !s.cons[q].length : false;
  if (vazio) s.ult = { ...o, nada: 1 }; else { s.pend = { t: 'ordem', q, o: ordem }; s.ult = { ...o, espera: 1 }; }
  return fechar(s, x);
}
export function naoEntendi(e, q) {
  ouvir(e, q);
  const { s, x } = abrir(e); s.acoes--;
  if (!s.conf) { s.ult = { t: 'nao', q }; return fechar(s, x); }
  if (s.fm.topo >= CONFUSOES.length) { s.fm = { k: s.fm.k + 1, topo: 0 }; x.esconder[`f${s.p}-${s.fm.k}`] = embaralhar(CONFUSOES.map((_, i) => i)); }
  const r = `f${s.p}-${s.fm.k}/${s.fm.topo++}`; x.revelar[r] = 'todos';
  s.pend = { t: 'confusao', q, r }; s.ult = { t: 'nao', q, conf: r };
  return fechar(s, x);
}
export function erguer(e, q, ref, ver) {
  pendencia(e, q, 'ordem'); exigir(e.pend.o === 0, 'A ordem não foi Erguer.');
  exigir(possiveis(e, q, ver).some((c) => c.r === ref), 'Faltam materiais para essa construção.');
  const { s, x } = abrir(e), c = construcaoDe(ver(ref)), camada = camadaAtual(s), pagar = [];
  for (const m of CONSTRUCOES[c].custo) pagar.push(s.mat[q].find((r) => ver(r) === m && !pagar.includes(r)));
  largar(s, q, pagar, ver);
  s.cons[q] = s.cons[q].filter((y) => y.r !== ref); s.torre[camada].push(c); s.pend = null;
  s.ult = { t: 'ordem', q, ps: e.ult.ps, ergueu: c, camada };
  if (camadaAtual(s) < 0) { s.fase = 'fim'; s.fim = { ganhou: 1 }; }
  return fechar(s, x);
}
/** dar: [{ r, para }], até 3 cartas. */
export function repartir(e, q, dar, ver) {
  pendencia(e, q, 'ordem'); exigir(e.pend.o === 2, 'A ordem não foi Repartir.');
  exigir(dar.length <= 3 && new Set(dar.map((d) => d.r)).size === dar.length, 'Dê no máximo 3 cartas.');
  const { s, x } = abrir(e), deu = {};
  for (const { r, para } of dar) {
    exigir(s.ordem.includes(para) && para !== q, 'Escolha para quem dar.');
    const d = (deu[para] ||= { para, m: [], c: 0 }), c = s.cons[q].find((y) => y.r === r);
    if (c) { passar(s, x, q, para, [c], ver); d.c++; } else { exigir(s.mat[q].includes(r), 'Essa carta não está com você.'); s.mat[q] = s.mat[q].filter((y) => y !== r); s.mat[para].push(r); d.m.push(ver(r)); }
  }
  s.pend = null; s.ult = { t: 'ordem', q, ps: e.ult.ps, deu: Object.values(deu) };
  return fechar(s, x);
}
export function mostrarVarias(e, q, refs, ver) {
  pendencia(e, q, 'ordem'); exigir(e.pend.o === 3, 'A ordem não foi Mostrar.'); exigir(refs.length <= 2, 'Mostre no máximo 2 cartas.');
  const { s, x } = abrir(e), v = revelarCartas(s, x, q, refs, ver);
  s.pend = null; s.ult = { t: 'ordem', q, ps: e.ult.ps, mais: v.ps, cs: v.cs, mostrou: refs.length };
  return fechar(s, x);
}
export function descartar(e, q, refs, ver) {
  exigir(e.fase === 'jogo' && e.mat[q].length > LIMITE, 'Você não tem materiais a mais.');
  exigir(refs.length === e.mat[q].length - LIMITE, `Fique com ${LIMITE} materiais.`);
  const { s, x } = abrir(e); largar(s, q, refs, ver);
  return fechar(s, x);
}

// ---------- confusão ----------
/** escolha: materiais a descartar, construção que sai ou palavra esquecida, conforme a carta. */
export function confundir(e, q, escolha, ver) {
  pendencia(e, q, 'confusao');
  const { s, x } = abrir(e), c = ver(s.pend.r), { id } = CONFUSOES[c], alvo = castigo(s, q, c);
  s.pend = null; s.ult = { t: 'confusao', q, c };
  if (alvo.tirar) {
    if (!alvo.tirar.length) s.ult.nada = 1;
    else {
      exigir(alvo.tirar.includes(escolha), 'Escolha uma construção da camada em obra.');
      const l = s.torre[camadaAtual(s)], m = s.ideias[monteAtual(s)]; l.splice(l.indexOf(escolha), 1);
      m.splice(acaso(m.length + 1), 0, copiar(s, x, `C${escolha}`));
    }
  } else if (alvo.descartar !== undefined) {
    const refs = alvo.descartar === s.mat[q].length ? s.mat[q] : escolha;
    exigir(refs?.length === alvo.descartar, `Escolha ${alvo.descartar} para descartar.`);
    largar(s, q, refs, ver); if (!refs.length) s.ult.nada = 1; else s.ult.qtd = refs.length;
  } else if (id === 'trocada') {
    if (!s.pdesc.length) s.ult.nada = 1;
    else { const [r] = s.pdesc.splice(acaso(s.pdesc.length), 1); x.revelar[r] = q; s.pend = { t: 'trocada', q, r }; }
  } else if (id === 'plantas') {
    if (!s.cons[q].length) s.ult.nada = 1; s.ult.para = seguinte(s, q); s.ult.qtd = s.cons[q].length; passar(s, x, q, s.ult.para, [...s.cons[q]], ver);
  } else if (id === 'carga') {
    if (!s.mat[q].length) s.ult.nada = 1; s.ult.para = anterior(s, q); s.ult.qtd = s.mat[q].length; s.mat[s.ult.para].push(...s.mat[q]); s.mat[q] = [];
  } else if (id === 'esqueceu') {
    if (!s.maos[q].length) s.ult.nada = 1;
    else { exigir(s.maos[q].includes(escolha), 'Escolha uma palavra sua.'); s.pdesc.push(copiar(s, x, ver(escolha))); s.maos[q] = s.maos[q].filter((r) => r !== escolha); }
  } else if (id === 'calado') s.mesa[q] = 1;
  return fechar(s, x);
}
export function guardarTrocada(e, q, ver) {
  pendencia(e, q, 'trocada');
  const { s, x } = abrir(e); trocarPalavra(s, x, q, s.pend.r, ver); s.pend = null;
  return fechar(s, x);
}
