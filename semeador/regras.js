// Regras de O Semeador, conforme o manual de 24/12/2026, com o que mudou depois das simulações do mesmo dia:
// o clima vem no fim da rodada, com vários pares de dados; a seca é com quatro sóis; e o primeiro a completar um caminho ganha um ponto.
// Só funções puras: recebem o estado e devolvem { estado, esconder, revelar }.
// As cartas do baralho principal são referências "pilha/indice", escondidas no banco: cada um só lê as suas e as abertas.
// Os baralhos de frutos e de oração guardam só quantas cartas restam de cada tipo, e o sorteio acontece na hora da compra.
export const REGIOES = ['Jerusalém', 'Jericó', 'Belém', 'Betânia'];
export const [PLACA, PEDRAS, ESPINHOS, MOEDA, PROVIDENCIA] = [0, 1, 2, 3, 4];
export const CARTAS = [
  { nome: 'Placa', varios: 'Placas', qtd: 26, faz: 'Necessária para adquirir qualquer terreno.' },
  { nome: 'Remover pedras', varios: 'Remover pedras', qtd: 8, faz: 'Completa o custo de um terreno Pedras.' },
  { nome: 'Remover espinhos', varios: 'Remover espinhos', qtd: 8, faz: 'Completa o custo de um terreno Espinhos.' },
  { nome: 'Moeda', varios: 'Moedas', qtd: 20, faz: 'Três delas completam o custo de uma Boa Terra.' },
  { nome: 'Providência Divina', varios: 'Providências Divinas', qtd: 3, faz: 'Substitui qualquer carta em um pagamento.' },
];
export const [CAMINHO, T_ESPINHOS, T_PEDRAS, BOA] = [0, 1, 2, 3];
export const TERRENOS = [
  { nome: 'Caminho', espacos: [2, 2, 2], custo: [1, 0, 0, 0] },
  { nome: 'Espinhos', espacos: [2, 3, 3], custo: [1, 0, 1, 0] },
  { nome: 'Pedras', espacos: [2, 3, 3], custo: [1, 1, 0, 0] },
  { nome: 'Boa Terra', espacos: [3, 4, 5], custo: [1, 0, 0, 3] },
];
export const FRUTOS = [5, 20, 10];                             // quantas cartas de 0, 1 e 2 pontos
export const ORACOES = [
  { nome: 'Milagre', qtd: 1, faz: 'Todas as sementes do terreno produzem na hora, e o clima dele é zerado.' },
  { nome: 'Proteção', qtd: 2, faz: 'Até o seu próximo turno, seca e excesso de água não destroem este terreno.' },
  { nome: 'Espere', qtd: 1, faz: 'Você recebe uma ficha de fé. Três fichas valem uma ação ou uma carta.' },
];
export const MIN = 2, MAX = 5, OFERTA = 4, CHEIA = 4, FE = 3;
// Os valores do jogo, escolhidos pelas simulações. As listas só servem para comparar outros valores nos testes.
export const MAO = 3, META = 20, DADOS = 5, SECA = 4, BONUS = 1;
export const MAOS = [3, 4, 5, 6, 7], SECAS = [3, 4, 5], BONUS_OP = [0, 1, 2, 3];
export const [VAZIO, PLANTADA, PRODUZIDA] = [0, 1, 2];

export class JogadaInvalida extends Error {}
const exigir = (ok, msg) => { if (!ok) throw new JogadaInvalida(msg); };
const copia = (e) => JSON.parse(JSON.stringify(e));
const soma = (l) => l.reduce((a, b) => a + b, 0);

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
/** Tira uma carta ao acaso de um baralho guardado por quantidades. Se acabou, o descarte volta embaralhado. */
function sortear(baralho, descarte) {
  if (!soma(baralho)) { if (!soma(descarte)) return -1; descarte.forEach((n, i) => { baralho[i] += n; descarte[i] = 0; }); }
  let k = acaso(soma(baralho)), v = 0;
  while (k >= baralho[v]) k -= baralho[v++];
  baralho[v]--;
  return v;
}

// ---------- consultas ----------
export const terrasDe = (e, q) => e.terras.map((t, i) => (t.dono === q ? i : -1)).filter((i) => i >= 0);
export const sementes = (t) => t.sem.filter(Boolean).length;
export const produzidas = (t) => soma(t.sem.map((s, i) => (s === PRODUZIDA ? TERRENOS[t.tipo].espacos[i] : 0)));
export const temFechada = (e) => e.monte.length + e.desc.length > 0;
/** Quanto falta para cada caminho da vitória. */
export function progresso(e, q) {
  const col = terrasDe(e, q).map((i) => e.terras[i]).filter((t) => t.colhido), por = (n, fn) => Array.from({ length: n }, (_, k) => col.filter((t) => fn(t) === k).length);
  const tipos = por(4, (t) => t.tipo), regioes = por(4, (t) => t.reg);
  return { tipos, regioes, pontos: e.pontos[q], feitos: [tipos.every(Boolean), tipos.some((n, k) => k !== CAMINHO && n >= 3), regioes.some((n) => n >= 4), e.pontos[q] >= e.meta] };
}
export const CAMINHOS = ['Os quatro tipos de terreno', 'Três terrenos do mesmo tipo', 'Quatro terrenos na mesma região', 'Pontos de frutos'];
export const caminhos = (e, q) => progresso(e, q).feitos.map((f, i) => (f ? i : -1)).filter((i) => i >= 0);
/** Como pagar um terreno com a mão: as cartas certas primeiro, e Providência Divina no que faltar. */
export function pagamento(mao, tipo, ver) {
  const usa = [], falta = [], livres = [...mao], curingas = livres.filter((r) => ver(r) === PROVIDENCIA);
  TERRENOS[tipo].custo.forEach((n, v) => {
    for (let k = 0; k < n; k++) {
      let i = livres.findIndex((r) => ver(r) === v);
      if (i < 0 && curingas.length) i = livres.indexOf(curingas.pop());
      if (i < 0) falta.push(v); else usa.push(livres.splice(i, 1)[0]);
    }
  });
  return { usa, falta };
}

// ---------- preparo ----------
export function preparar({ partida, ordem, primeiro, mao = MAO, meta = META, dados = DADOS, seca = SECA, bonus = BONUS, agora = 0 }) {
  const n = ordem.length, i = Math.max(0, ordem.indexOf(primeiro)), por = (v) => Object.fromEntries(ordem.map((q) => [q, v()]));
  exigir(n >= MIN && n <= MAX, 'O Semeador é para 2 a 5 jogadores.');
  const resto = embaralhar([0, 0, 1, 1, 2, 2, 3, 3]);
  const terras = REGIOES.flatMap((_, reg) => [0, 1, 2, 3, ...resto.splice(0, 2)].sort().map((tipo) => ({ tipo, reg, dono: null, sem: [0, 0, 0], sol: 0, agua: 0 })));
  const pilha = `m${partida}-0`, valores = embaralhar(CARTAS.flatMap((c, v) => Array(c.qtd).fill(v)));
  const roda = [...ordem.slice(i), ...ordem.slice(0, i)];
  const e = {
    fase: 'jogo', p: partida, n: 0, meta, mao, dados, seca, bonus, ordem: roda, vez: roda[0], rodada: 1, inicio: agora, terras, k: 0,
    monte: valores.map((_, j) => `${pilha}/${j}`), desc: [], vistas: [], oferta: [], maos: por(() => []),
    pontos: por(() => 0), fe: por(() => 0), frutos: [...FRUTOS], fdesc: [0, 0, 0], orac: ORACOES.map((o) => o.qtd), odesc: [0, 0, 0],
    conta: por(() => ({ colheitas: 0, frutos: 0, secas: 0, cheias: 0, perdidas: 0, oracoes: 0 })), ult: { t: 'comeco' },
  };
  const x = { esconder: { [pilha]: valores }, revelar: {} };
  for (const q of roda) for (let k = 0; k < mao; k++) { const r = e.monte.pop(); e.maos[q].push(r); x.revelar[r] = q; }
  repor(e, x);
  comecarTurno(e);
  return { estado: e, ...x };
}

/** Tira a carta de cima do baralho principal. */
function tirar(e, x) {
  if (!e.monte.length) {
    if (!e.desc.length) return null;
    const pilha = `m${e.p}-${++e.k}`;
    x.esconder[pilha] = embaralhar(e.desc); e.monte = e.desc.map((_, j) => `${pilha}/${j}`); e.desc = [];
  }
  return e.monte.pop();
}
const mostrar = (e, x, r, quem) => { if (!e.vistas.includes(r)) x.revelar[r] = quem; };
function repor(e, x) {
  while (e.oferta.length < OFERTA) { const r = tirar(e, x); if (!r) break; e.oferta.push(r); mostrar(e, x, r, 'todos'); }
}
function comecarTurno(e) {
  e.terras.forEach((t) => { if (t.prot === e.vez) { delete t.prot; } });
  if (e.prots?.[e.vez]) { e.odesc[1] += e.prots[e.vez]; delete e.prots[e.vez]; }
  e.acoes = 1 + terrasDe(e, e.vez).length;
  e.plantou = []; e.caminho = false;
  e.passo = e.oferta.length ? 'comprar' : 'agir';
}

// ---------- clima ----------
/** Resolve um terreno depois de mudar sementes ou clima: primeiro o desastre, depois a produção. */
function resolver(e, i) {
  const t = e.terras[i], seca = t.sol >= e.seca, cheia = t.agua >= CHEIA, maduras = t.sol && t.agua ? t.sem.filter((s) => s === PLANTADA).length : 0;
  const produzir = () => { t.sem = t.sem.map((s) => (s ? PRODUZIDA : 0)); };
  if (seca || cheia) {
    // Protegido: as sementes maduras produzem, e só depois o clima é zerado.
    if (t.prot !== undefined) { if (maduras) produzir(); t.sol = t.agua = 0; return { ev: 'protegido', de: seca ? 'seca' : 'cheia', n: maduras }; }
    const n = sementes(t), c = e.conta[t.dono];
    t.sem = [0, 0, 0]; t.sol = t.agua = 0; c[seca ? 'secas' : 'cheias']++; c.perdidas += n;
    return { ev: seca ? 'seca' : 'cheia', n };
  }
  if (!maduras) return null;
  produzir(); t.sol--; t.agua--;
  return { ev: 'produziu', n: maduras };
}

// ---------- o turno ----------
const abrirJogada = (e0, q, passo) => {
  const e = copia(e0);
  exigir(e.fase === 'jogo' && e.vez === q, 'Ainda não é a sua vez.');
  exigir(e.passo === passo, passo === 'agir' ? 'Compre suas cartas primeiro.' : 'Você já comprou neste turno.');
  return e;
};
const fechar = (e, ult, x = {}) => { e.ult = ult; e.n++; return { estado: e, ...x }; };
const gastar = (e) => { exigir(e.acoes > 0, 'Suas ações acabaram.'); e.acoes--; };
const minha = (e, q, i) => { const t = e.terras[i]; exigir(t && t.dono === q, 'Esse terreno não é seu.'); return t; };

/** A compra do começo do turno: duas abertas de tipos diferentes, ou uma aberta e uma fechada. */
export function comprar(e0, q, abertas, fechada, ver) {
  const e = abrirJogada(e0, q, 'comprar'), x = { esconder: {}, revelar: {} };
  exigir(abertas.every((r) => e.oferta.includes(r)) && new Set(abertas).size === abertas.length, 'Essa carta não está mais aberta.');
  exigir(abertas.length >= 1, 'Pelo menos uma das cartas precisa ser aberta.');
  if (abertas.length === 2) { exigir(!fechada, 'São só duas cartas.'); exigir(ver(abertas[0]) !== ver(abertas[1]), 'As duas cartas abertas precisam ser diferentes.'); }
  else exigir(abertas.length === 1 && (fechada || !temFechada(e)), 'Escolha duas cartas.');
  e.oferta = e.oferta.filter((r) => !abertas.includes(r));
  e.maos[q].push(...abertas);
  if (fechada) { const r = tirar(e, x); if (r) { e.maos[q].push(r); mostrar(e, x, r, q); } }
  e.passo = 'agir';
  return fechar(e, { t: 'comprou', q, vs: abertas.map(ver), fechada: !!fechada }, x);
}

export function adquirir(e0, q, i, ver) {
  const e = abrirJogada(e0, q, 'agir'), t = e.terras[i];
  exigir(t && t.dono === null, 'Esse terreno já tem dono.');
  exigir(t.tipo !== CAMINHO || !e.caminho, 'Você só pode adquirir um Caminho por turno.');
  const { usa, falta } = pagamento(e.maos[q], t.tipo, ver);
  exigir(!falta.length, 'Faltam cartas para esse terreno.');
  gastar(e);
  e.maos[q] = e.maos[q].filter((r) => !usa.includes(r));
  e.desc.push(...usa.map(ver));
  t.dono = q; if (t.tipo === CAMINHO) e.caminho = true;
  return fechar(e, { t: 'adquiriu', q, i, vs: usa.map(ver) });
}

export function plantar(e0, q, i) {
  const e = abrirJogada(e0, q, 'agir'), t = minha(e, q, i), k = t.sem.indexOf(VAZIO);
  exigir(k >= 0, 'Não há espaço livre nesse terreno.');
  exigir(!e.plantou.includes(i), 'Você já plantou nesse terreno neste turno.');
  gastar(e);
  t.sem[k] = PLANTADA; e.plantou.push(i);
  return fechar(e, { t: 'plantou', q, i, r: resolver(e, i) });
}

export function regar(e0, q, i) {
  const e = abrirJogada(e0, q, 'agir'), t = minha(e, q, i);
  exigir(sementes(t), 'Só dá para regar um terreno com sementes.');
  gastar(e);
  t.agua++;
  return fechar(e, { t: 'regou', q, i, r: resolver(e, i) });
}

export function colher(e0, q, i) {
  const e = abrirJogada(e0, q, 'agir'), t = minha(e, q, i), n = produzidas(t);
  exigir(n, 'Nenhuma semente desse terreno produziu ainda.');
  gastar(e);
  const perdidas = t.sem.filter((s) => s === PLANTADA).length, vs = [];
  for (let k = 0; k < n; k++) { const v = sortear(e.frutos, e.fdesc); if (v < 0) break; vs.push(v); }
  vs.forEach((v) => e.fdesc[v]++);                             // os pontos são anotados, e as cartas vão para o descarte
  e.pontos[q] += soma(vs); e.conta[q].colheitas++; e.conta[q].frutos += vs.length;
  const primeira = !t.colhido;
  Object.assign(t, { sem: [0, 0, 0], sol: 0, agua: 0, colhido: true });
  return fechar(e, { t: 'colheu', q, i, vs, perdidas, primeira });
}

export function orar(e0, q, i) {
  const e = abrirJogada(e0, q, 'agir'), t = minha(e, q, i);
  exigir(soma(e.orac) + soma(e.odesc), 'As cartas de oração estão todas em uso.');
  gastar(e);
  const c = sortear(e.orac, e.odesc); let n = 0;
  if (c === 1) { t.prot = q; (e.prots ||= {})[q] = (e.prots[q] || 0) + 1; } else e.odesc[c]++;
  if (c === 0) { n = t.sem.filter((s) => s === PLANTADA).length; t.sem = t.sem.map((s) => (s ? PRODUZIDA : 0)); t.sol = t.agua = 0; }
  if (c === 2) e.fe[q]++;
  e.conta[q].oracoes++;
  return fechar(e, { t: 'orou', q, i, c, n });
}

/** Troca três fichas de fé por uma ação, uma carta aberta (a referência dela) ou a carta de cima do baralho ('monte'). */
export function trocarFe(e0, q, por) {
  const e = abrirJogada(e0, q, 'agir'), x = { esconder: {}, revelar: {} };
  exigir(e.fe[q] >= FE, 'São necessárias três fichas de fé.');
  if (por === 'acao') e.acoes++;
  else if (por === 'monte') { const r = tirar(e, x); exigir(r, 'O baralho acabou.'); e.maos[q].push(r); mostrar(e, x, r, q); }
  else { exigir(e.oferta.includes(por), 'Essa carta não está mais aberta.'); e.oferta = e.oferta.filter((r) => r !== por); e.maos[q].push(por); }
  e.fe[q] -= FE;
  return fechar(e, { t: 'fe', q, por: por === 'acao' ? 'acao' : 'carta' }, x);
}

/** Um par de dados: põe os marcadores e resolve na hora, antes de o próximo par rolar. */
function rolar(e, [sol, chuva]) {
  const atinge = (d, t) => d === 6 || d - 1 === t.reg, fx = [];
  e.terras.forEach((t, i) => {
    if (t.dono === null || !sementes(t)) return;
    const s = atinge(sol, t), a = atinge(chuva, t);
    if (!s && !a) return;
    if (s) t.sol++; if (a) t.agua++;
    fx.push({ i, s: +s, a: +a });
  });
  for (const f of fx) { const r = resolver(e, f.i); if (r) f.r = r; }
  return { sol, chuva, fx };
}
/** Fim do turno: uma carta aberta vai para o fundo, a oferta é reposta e a vez passa. Depois do último da rodada, rolam os dados do tempo. */
export function encerrar(e0, q, fundo, { agora = 0, dados, pulou } = {}) {
  const e = copia(e0), x = { esconder: {}, revelar: {} };
  exigir(e.fase === 'jogo' && e.vez === q, 'Ainda não é a sua vez.');
  exigir(pulou || e.passo === 'agir', 'Compre suas cartas primeiro.');
  if (pulou && e.oferta.length) fundo = e.oferta[acaso(e.oferta.length)];
  if (e.oferta.length) {
    exigir(e.oferta.includes(fundo), 'Escolha uma carta aberta para o fundo do baralho.');
    e.oferta = e.oferta.filter((r) => r !== fundo); e.monte.unshift(fundo);
    if (!e.vistas.includes(fundo)) e.vistas.push(fundo);
  }
  repor(e, x);
  const ult = { t: 'passou', q }; if (pulou) ult.pulou = true;
  if (!e.ultima && caminhos(e, q).length) { e.ultima = true; e.pontos[q] += e.bonus; if (e.bonus) ult.bonus = e.bonus; e.abriu = q; }
  const j = e.ordem.indexOf(q), acabou = j === e.ordem.length - 1;
  if (acabou && e.ultima) {
    const cand = e.ordem.filter((o) => caminhos(e, o).length), max = Math.max(...cand.map((o) => e.pontos[o]));
    e.fase = 'fim'; e.fim = { q: cand.filter((o) => e.pontos[o] === max), cand, dur: Math.max(0, agora - e.inicio) };
    return fechar(e, ult, x);
  }
  if (acabou) {
    ult.t = 'clima'; ult.rodada = e.rodada;
    ult.rolos = Array.from({ length: e.dados }, (_, k) => rolar(e, dados?.[k] || [acaso(6) + 1, acaso(6) + 1]));
    e.rodada++;
  }
  e.vez = e.ordem[(j + 1) % e.ordem.length]; comecarTurno(e);
  return fechar(e, ult, x);
}
