/*
 * JOIO com sala: o narrador conduz pelo Grimório e cada jogador usa o próprio celular.
 *
 * Quem manda é sempre o aparelho do narrador: ele tem a partida inteira e publica só o que a mesa
 * pode saber. O que é secreto (personagem, pergunta da noite, resposta) vai em mensagens que o banco
 * só entrega ao dono. As regras continuam em motor.js; aqui não há nenhuma.
 *
 * Sem narrador (L.dig), quem abre a sala também joga: este arquivo faz os dois papéis ao mesmo tempo no celular dessa
 * pessoa, e quem conduz é o piloto.js. A tela dela é a mesma dos outros, então os segredos ficam na memória, sem aparecer.
 */
import { conectar, limparCodigo, limparNome } from '../../comum/salas.js';
import { firebaseConfig } from '../../comum/firebase-config.js';
import { qrcode } from '../../comum/qrcode.js';
import { ligarConversa, desligarConversa, pausarConversa } from '../../comum/conversa.js';
import { criarPiloto } from './piloto.js';
import { falar, calarVoz, vozEmPortugues } from './voz.js';

const J = window.JOIO, T = window.JOIO_TEXTOS, APP = window.JOIO_APP;
const LUGARES = 16, MIN = 5, MAX = 15, INICIO_DO_RELOGIO = 3000;
const raiz = document.getElementById('sala');
const $ = (q, r = raiz) => r.querySelector(q);
const e = APP.e, nomeP = APP.nomeP, img = APP.img;
const guarda = {
  ler: (k) => { try { return localStorage.getItem('joio.' + k) || ''; } catch { return ''; } },
  por: (k, v) => { try { v ? localStorage.setItem('joio.' + k, v) : localStorage.removeItem('joio.' + k); } catch { /* sem armazenamento */ } },
};
let armazem = null; try { armazem = window.localStorage; } catch { /* segue em memória */ }
const acaso = (n) => { const b = new Uint32Array(1), lim = 4294967296 - (4294967296 % n); do crypto.getRandomValues(b); while (b[0] >= lim); return b[0] % n; };
const embaralhar = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = acaso(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
const piloto = criarPiloto(J, acaso);
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const mensagem = (x) => (x?.tipo ? x.message : 'Algo deu errado. Tente de novo.');
const bt = (t, a, cls = '', d = {}, extra = '') => `<button type="button" class="b ${cls}" data-j="${a}"${Object.entries(d).map(([k, v]) => ` data-${k}="${e(v)}"`).join('')} ${extra}>${t}</button>`;
const verso = `<svg viewBox="0 0 80 80" aria-hidden="true"><circle cx="40" cy="40" r="39" fill="#C49A24"/><circle cx="40" cy="40" r="35.500" fill="#013D1A"/><g fill="#C49A24"><path d="M39 66V34h2v32z"/><path d="M39 58c-11 0-15-6-15-13 9 0 15 4 15 13zM41 58c11 0 15-6 15-13-9 0-15 4-15 13zM39 47c-10 0-14-6-14-12 9 0 14 3 14 12zM41 47c10 0 14-6 14-12-9 0-14 3-14 12z"/></g><path d="M40 36c-7-6-6-14 0-21 6 7 7 15 0 21z" fill="#D33A35"/></svg>`;

let conexao = null, sala = null, modo = null; // modo: null, 'entrada', 'narrador' ou 'jogador'
let jogadores = [], individuais = [], conectado = false, ocupado = false, falha = '';
const salas = () => (conexao ||= conectar({ config: firebaseConfig, jogo: 'joio', lugares: LUGARES }).catch((x) => { conexao = null; throw x; }));
const link = () => `${location.origin}${location.pathname}#${sala.codigo}`;
const desenhoQR = () => { const q = qrcode(0, 'M'); q.addData(link()); q.make(); return `<div class="qr" role="img" aria-label="QR code para entrar na sala">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>`; };
let trava = null;
const manterAcesa = async () => { try { trava = await navigator.wakeLock?.request('screen'); } catch { trava = null; } };
document.addEventListener('visibilitychange', () => { if (!document.hidden && sala) manterAcesa(); });

/* ═════════════ entrada ═════════════ */

function telaEntrada({ convite = null, aviso = '' } = {}) {
  modo = 'entrada'; const antiga = guarda.ler('sala');
  raiz.innerHTML = `<main class="s-tela"><form class="s-painel" novalidate><h1>${convite ? `Sala ${e(convite.codigo)}` : 'Cada um no seu celular'}</h1>
    <p>${convite ? 'Você foi convidado para jogar JOIO.' : 'Uma pessoa abre a sala. Os outros leem o QR code ou digitam o código.'}</p>
    <label class="campo-t">Seu nome<input type="text" id="s-nome" maxlength="20" autocomplete="given-name" autocapitalize="words" value="${e(guarda.ler('nome'))}"></label>
    ${convite ? '' : '<label class="campo-t" id="s-cx" hidden>Código da sala<input type="text" id="s-cod" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></label>'}
    <p class="s-falha" role="alert">${e(aviso)}</p>
    ${convite ? bt('Entrar na sala', 'entrar', 'ouro') : bt('Abrir a sala sem narrador', 'abrirDig', 'ouro') + '<p class="nota">O app conduz tudo com voz, e você também joga.</p>' + bt('Abrir a sala como narrador', 'abrir', 'claro') + bt('Entrar com um código', 'codigo', 'claro')}
    ${!convite && antiga ? bt(`Voltar para a sala ${e(antiga)}`, 'antiga', 'claro') : ''}${bt('Voltar ao início', 'inicio', 'claro')}</form></main>`;
  APP.desenhar(); scrollTo(0, 0);
  const campoFalha = $('.s-falha');
  const tentar = async (b, fazer, dig) => {
    if (ocupado) return; ocupado = true; campoFalha.textContent = ''; const antes = b.textContent; b.disabled = true; b.textContent = 'Conectando…';
    try { abrirSala(await fazer(await salas()), dig); } catch (x) { campoFalha.textContent = mensagem(x); b.disabled = false; b.textContent = antes; } finally { ocupado = false; }
  };
  const nome = () => { const n = limparNome($('#s-nome').value); if (!n) { campoFalha.textContent = 'Escreva seu nome primeiro.'; $('#s-nome').focus(); return null; } guarda.por('nome', n); return n; };
  const porCodigo = (b) => {
    if ($('#s-cx').hidden) { $('#s-cx').hidden = false; raiz.querySelectorAll('[data-j=abrir],[data-j=abrirDig],form .nota').forEach((x) => x.remove()); b.className = 'b ouro'; b.textContent = 'Entrar na sala'; $('#s-cod').focus(); return; }
    const n = nome(); if (!n) return; const c = limparCodigo($('#s-cod').value);
    if (c.length < 4) { campoFalha.textContent = 'O código tem 4 letras.'; return; }
    tentar(b, (s) => s.entrar(c, n));
  };
  const agir = (a, b) => {
    if (a === 'abrir' || a === 'abrirDig') { const n = nome(); if (n) tentar(b, (s) => s.criar(n), a === 'abrirDig'); }
    if (a === 'entrar') { const n = nome(); if (n) tentar(b, (s) => s.entrar(convite.codigo, n)); }
    if (a === 'codigo') porCodigo(b);
    if (a === 'antiga') tentar(b, async (s) => { const q = await s.consultar(antiga); if (q.existe && q.meuLugar !== null) return s.entrar(antiga, 'x'); guarda.por('sala', ''); throw Object.assign(new Error('Essa sala não existe mais.'), { tipo: 'inexistente' }); });
    if (a === 'inicio') sairParaInicio();
  };
  $('form').onclick = (ev) => { const b = ev.target.closest('[data-j]'); if (b) agir(b.dataset.j, b); };
  $('form').onsubmit = (ev) => { ev.preventDefault(); const b = $('.b.ouro'); agir(b.dataset.j, b); };
}
async function entrada() {
  const c = limparCodigo(location.hash.slice(1));
  if (c.length < 4) return telaEntrada();
  modo = 'entrada'; raiz.innerHTML = `<main class="s-tela"><div class="s-painel"><h1>Procurando a sala</h1><p class="s-codigo">${e(c)}</p></div></main>`; APP.desenhar();
  try {
    const s = await salas(), q = await s.consultar(c);
    if (q.existe && q.meuLugar !== null) return abrirSala(await s.entrar(c, 'x'));
    if (q.existe && !q.cheia) return telaEntrada({ convite: { codigo: c } });
    history.replaceState(null, '', location.pathname);
    telaEntrada({ aviso: q.existe ? 'Essa sala já está completa.' : `Não existe uma sala com o código ${c}.` });
  } catch (x) { telaEntrada({ convite: { codigo: c }, aviso: mensagem(x) }); }
}
function sairParaInicio() {
  delete document.body.dataset.atraso;
  modo = null; raiz.innerHTML = ''; history.replaceState(null, '', location.pathname); APP.sessaoComum(); APP.desenhar();
}
function abrirSala(nova, dig) {
  sala = nova; falha = ''; ultimaTela = ''; guarda.por('sala', sala.codigo); history.replaceState(null, '', `#${sala.codigo}`); manterAcesa();
  modo = sala.lugar === 0 ? 'narrador' : 'jogador';
  if (modo === 'narrador') prepararNarrador(dig);
  let fila = Promise.resolve();
  sala.aoMudar((n) => { fila = fila.then(async () => { if (L) await novidadeNarrador(n); if (modo === 'jogador') await novidadeJogador(n); }).catch((x) => { console.error(x); APP.aviso(mensagem(x)); }); });
  ligarConversa(sala);
}
async function convidar(b) {
  try {
    if (navigator.share) return void await navigator.share({ title: 'JOIO', text: `Entre na sala do JOIO: ${sala.codigo}`, url: link() });
    await navigator.clipboard.writeText(link()); b.textContent = 'Link copiado';
  } catch (x) { if (x.name !== 'AbortError') b.textContent = `Envie este código: ${sala.codigo}`; }
}

/* ═════════════ narrador ═════════════ */

let L = null, pend = { esconder: {}, revelar: {} }, ultimo = '', vista = '', publicando = false, relogio = 0, janelaFicha = 0, voltou = 0;
const novaMesa = (x = {}) => ({ partida: 1, ordem: [], semCel: [], comp: null, minha: [], modo: 'sorteio', seg: 3, chegada: [], cont: 0, fichas: null, mapa: {}, cartas: {}, msg: null, passo: null, resp: null, lida: '', vot: null, vproc: 0, revelado: false, avisou: false, dig: 0, pers: 'app', grupo: [], D: null, ...x, etapa: 'lobby' });
const S = () => APP.sessao.estado;
const salvar = () => guarda.por(`mesa.${sala.codigo}`, JSON.stringify(L));
const nomeDaChave = (c) => (typeof c === 'number' ? jogadores[c]?.nome : L.semCel.find((x) => x.id === c)?.nome) || '?';
const online = (slot) => !!jogadores[slot]?.online;
const slotDe = (id) => L?.mapa[id];
const jogadorDoSlot = (slot) => S()?.players.find((p) => L.mapa[p.id] === slot);

function prepararNarrador(dig) {
  try { L = JSON.parse(guarda.ler(`mesa.${sala.codigo}`)); } catch { L = null; }
  L = L || novaMesa(); ultimo = ''; pend = { esconder: {}, revelar: {} };
  APP.trocarSessao(armazem, `joio.partida.${sala.codigo}`);
  if (dig) L.dig = 1;
  if (L.etapa === 'jogo' && !(L.dig ? L.D : S())) L = novaMesa({ partida: L.partida + 1, cont: L.cont, dig: L.dig });
  if (L.dig) { if (L.etapa !== 'lobby') modo = 'jogador'; } else if (L.etapa === 'jogo') APP.ui.tela = 'mesa';
  clearInterval(relogio); relogio = setInterval(() => (L?.dig ? bater() : tictac()), 200);
}
/** Mensagem secreta para um jogador. O banco só a entrega a ele. */
function enviar(slot, obj) {
  const pilha = `m${L.partida}-${++L.cont}-${acaso(1e6)}`, t = JSON.stringify(obj), partes = t.match(/[\s\S]{1,190}/g);
  pend.esconder[pilha] = partes; partes.forEach((_, i) => { pend.revelar[`${pilha}/${i}`] = slot; });
  return [pilha, partes.length];
}
function enviarCarta(slot, papel) { L.cartas[slot] = [...enviar(slot, { r: papel }), papel]; }

function publica() {
  const o = { v: 1, p: L.partida, et: L.etapa, narrador: jogadores[0]?.nome || 'Narrador', ...(L.dig ? { dig: 1 } : {}) }, s = L.dig ? null : S();
  if (L.dig && L.etapa === 'jogo') return { ...o, ...piloto.publico(L.D, deFora()) };
  o.car = Object.fromEntries(Object.entries(L.cartas).map(([k, v]) => [k, v.slice(0, 2)]));
  if (L.etapa !== 'jogo' || !s) {
    if (L.dig && L.etapa === 'lobby') o.esc = L.pers === 'grupo' ? { t: L.pers, l: L.grupo } : L.pers === 'compGrupo' ? { t: L.pers, c: L.comp || 0 } : { t: L.pers };
    o.ordem = L.ordem.map((c) => [c, nomeDaChave(c)]);
    if (L.etapa === 'fichas') o.fi = { n: L.fichas.lista.length, d: L.fichas.donos, x: L.fichas.perdeu };
    return o;
  }
  const noite = s.phase === 'night';
  o.js = s.players.map((p) => [p.id, p.name, L.mapa[p.id] ?? -1, p.alive || (noite && s.nightDeaths.includes(p.id)) ? 1 : 0, p.lastTestimonyUsed ? 1 : 0]);
  o.fase = s.phase; o.rod = s.round; if (L.msg) o.msg = { [L.msg.slot]: L.msg.end };
  if (s.phase === 'day') {
    o.mn = s.nightDeaths; if (s.pendingNomination) o.ind = [s.pendingNomination.byId, s.pendingNomination.targetId];
    o.hist = s.dayNominations.map((v) => [v.targetId, v.byId, v.total, v.valid ? 1 : 0, L.vistos?.[chaveVoto(s, v.targetId)] || []]);
    if (s.dayClosed && s.dayResult) o.res = [s.dayResult.tipo, s.dayResult.playerId || 0, s.dayResult.total || 0];
    if (L.vot) o.vot = { n: L.vot.n, ini: L.vot.ini, lead: INICIO_DO_RELOGIO, passo: L.vot.passo, ordem: L.vot.ordem, por: L.vot.por, min: L.vot.min, fim: L.vot.fim, ...(L.vot.fim ? { sim: L.vot.sim, tot: L.vot.tot, ok: L.vot.ok ? 1 : 0 } : { maos: maosDadas() }) };
  }
  if (s.phase === 'finished' && L.revelado) o.fim = { w: s.winner, m: s.winReason, id: s.winPlayerId || 0, ps: s.players.map((p) => [p.id, p.roleId, p.apparentRoleId && p.apparentRoleId !== p.roleId ? p.apparentRoleId : 0, p.initialRoleId !== p.roleId ? p.initialRoleId : 0]) };
  return o;
}
async function sincronizar() {
  if (publicando || !sala || !L || !jogadores.length) return;
  const o = publica(), t = JSON.stringify(o), temPend = Object.keys(pend.esconder).length;
  if (t === ultimo && !temPend) return;
  publicando = true; const levar = pend; pend = { esconder: {}, revelar: {} };
  // se demorar, uma faixa no Grimório mostra que os celulares ainda não receberam a mudança
  const demora = setTimeout(() => { document.body.dataset.atraso = 1; }, 3000);
  try { await sala.publicar(o, levar); ultimo = t; falha = ''; delete document.body.dataset.atraso; }
  catch (x) { document.body.dataset.atraso = 1; pend = { esconder: { ...levar.esconder, ...pend.esconder }, revelar: { ...levar.revelar, ...pend.revelar } }; if (!falha) { falha = mensagem(x); APP.aviso('A sala está sem conexão. Vou continuar tentando.'); } await new Promise((r) => setTimeout(r, 900)); }
  clearTimeout(demora); publicando = false; sincronizar();
}

async function novidadeNarrador(n) {
  if (!sala) return;
  if (n.conectado && !conectado) voltou = Date.now();
  jogadores = n.jogadores; individuais = n.individuais; conectado = n.conectado;
  jogadores.forEach((j, i) => { if ((i || L.dig) && j && !L.chegada.includes(i)) L.chegada.push(i); });
  L.chegada = L.chegada.filter((i) => jogadores[i]);
  if (L.etapa === 'lobby') { L.ordem = L.ordem.filter((c) => typeof c !== 'number' || jogadores[c]); for (const i of L.chegada) if (!L.ordem.includes(i)) L.ordem.push(i); if (L.comp && J.COMPOSICOES.find((c) => c.id === L.comp)?.jogadores !== L.ordem.length) L.comp = null; }
  if (L.etapa === 'fichas') lerFichas();
  if (L.dig && L.etapa === 'jogo') { await lerDigital(); sincronizar(); }
  else if (L.etapa === 'jogo') { await lerResposta(); const k = JSON.stringify(jogadores) + (S()?.phase === 'setup' ? noPreparo() : ''); if (k !== vista) { vista = k; APP.desenhar(); } else { if (relogioCorrendo()) APP.pintarVotos(); sincronizar(); } } else desenharNarrador();
}

/* ───────────── sala do narrador: roda, composição e distribuição ───────────── */
const papeisEscolhidos = () => (L.comp === 'minha' ? L.minha : J.COMPOSICOES.find((c) => c.id === L.comp)?.papeis || []);
function problemaDaLista(n) {
  if (n < MIN) return `Faltam ${MIN - n} ${MIN - n === 1 ? 'pessoa' : 'pessoas'} para começar.`;
  if (n > MAX) return 'O máximo é de 15 jogadores.';
  if (!L.comp) return 'Escolha uma composição.';
  const l = papeisEscolhidos();
  if (!l.includes('inimigo')) return 'Falta o Inimigo.';
  if (l.length !== n) return `Sua lista tem ${l.length} de ${n} personagens.`;
  if (n < 7 && l.some((r) => J.papel[r].minJogadores > n)) return 'Há personagens que só entram com 7 ou mais jogadores.';
  return '';
}
const nivel = { iniciante: 'Iniciante', intermediaria: 'Intermediária', avancada: 'Avançada', especialista: 'Especialista' };
function desenharNarrador() {
  if (modo !== 'narrador' || L.etapa === 'jogo') return;
  if (L.dig) return desenharSalaDigital();
  const y = scrollY, n = L.ordem.length, foco = document.activeElement?.id === 's-sem' ? $('#s-sem').value : null;
  raiz.innerHTML = L.etapa === 'fichas' ? narradorFichas() : `<main class="s-tela"><div class="s-painel largo"><botao-conversa class="canto"></botao-conversa><h1>${L.outra ? 'Jogar de novo' : 'Sala do narrador'}</h1><p>${L.outra ? 'A roda e a composição são as da última partida. Mude o que quiser.' : 'Os jogadores leem o QR code com a câmera ou digitam o código no jogo.'}</p>${desenhoQR()}<p class="s-codigo" aria-label="Código ${[...sala.codigo].join(' ')}">${sala.codigo}</p>${bt('Enviar o convite', 'convite', 'claro')}
    <section class="s-cartao"><h2>A roda <small>${n} ${n === 1 ? 'jogador' : 'jogadores'}</small></h2><p class="nota">Deixe na ordem em que estão sentados, no sentido horário.</p><ol class="s-roda">${L.ordem.map((c, i) => `<li><b>${i + 1}. ${e(nomeDaChave(c))}</b><small>${typeof c === 'number' ? (online(c) ? '' : 'desconectou') : 'sem celular'}</small>${typeof c === 'number' ? '' : `<button type="button" data-j="tirarSem" data-i="${c}" aria-label="Tirar ${e(nomeDaChave(c))}">Tirar</button>`}<button type="button" data-j="sobe" data-i="${i}" aria-label="Mover ${e(nomeDaChave(c))} para antes" ${n < 2 ? 'disabled' : ''}>↑</button><button type="button" data-j="desce" data-i="${i}" aria-label="Mover ${e(nomeDaChave(c))} para depois" ${n < 2 ? 'disabled' : ''}>↓</button></li>`).join('') || '<li>Ninguém entrou ainda.</li>'}</ol>
      <form class="s-sem"><input type="text" id="s-sem" maxlength="20" autocomplete="off" placeholder="Alguém sem celular" aria-label="Nome de quem vai jogar sem celular"><button class="b">Incluir</button></form></section>
    ${n >= MIN && n <= MAX ? `<section class="s-cartao"><h2>Composição</h2><div class="s-ops">${J.COMPOSICOES.filter((c) => c.jogadores === n).map((c) => `<button type="button" data-j="comp" data-i="${c.id}" aria-pressed="${L.comp === c.id}"><b>${c.nome}</b><small>${nivel[c.dificuldade]}, cerca de ${c.noites} noites</small><span>${e(c.descricao)}</span></button>`).join('')}<button type="button" data-j="comp" data-i="minha" aria-pressed="${L.comp === 'minha'}"><b>Montar a minha</b><small>Escolher os personagens um a um</small></button></div>${L.comp ? (L.comp === 'minha' ? montar(n) : `<div class="cartela">${papeisEscolhidos().map((r) => `<figure>${img(r)}${nomeP(r)}</figure>`).join('')}</div>`) : ''}</section>
    <section class="s-cartao"><h2>Como distribuir</h2><div class="s-ops par2"><button type="button" data-j="modo" data-i="sorteio" aria-pressed="${L.modo === 'sorteio'}"><b>Sortear</b><span>O app sorteia e envia para cada celular.</span></button><button type="button" data-j="modo" data-i="escolha" aria-pressed="${L.modo === 'escolha'}"><b>Cada um escolhe</b><span>As fichas aparecem viradas para baixo, e cada pessoa toca em uma.</span></button></div></section>` : ''}
    <p class="s-falha" role="status">${problemaDaLista(n)}</p>${bt(L.modo === 'escolha' ? 'Mostrar as fichas viradas' : 'Sortear e enviar', 'distribuir', 'ouro', {}, problemaDaLista(n) ? 'disabled' : '')}${bt('Sair da sala', 'sair', 'claro')}</div></main>`;
  scrollTo(0, y); if (foco !== null) { const i = $('#s-sem'); i.value = foco; i.focus(); }
  salvar(); sincronizar();
}
function montar(n) {
  const r = J.referencia(n), c = { membro: 0, visitante: 0, demonio: 0, inimigo: 0 }; L.minha.forEach((x) => { c[J.categoria(x)]++; });
  return `<p class="nota">Referência para ${n}: ${r.membros} Membros, ${r.visitantes} Visitantes, ${r.demonios} Demônios e o Inimigo. Sua lista: ${c.membro}, ${c.visitante}, ${c.demonio} e ${c.inimigo}.</p><div class="grade">${J.PERSONAGENS.map((p) => `<button type="button" data-j="papel" data-i="${p.id}" aria-pressed="${L.minha.includes(p.id)}" ${p.minJogadores > n || (L.minha.length >= n && !L.minha.includes(p.id)) ? 'disabled' : ''}>${img(p.id)}${p.nome}</button>`).join('')}</div>`;
}
function narradorFichas() {
  const f = L.fichas, falta = L.ordem.filter((c) => typeof c === 'number' && !Object.values(f.donos).includes(c));
  return `<main class="s-tela"><div class="s-painel largo"><botao-conversa class="canto"></botao-conversa><h1>Cada um escolhe uma ficha</h1><p>Se duas pessoas tocarem na mesma ficha ao mesmo tempo, fica com quem entrou primeiro na sala.</p><div class="s-viradas">${f.lista.map((_, i) => `<figure class="${f.donos[i] !== undefined ? 'pega' : ''}">${verso}<figcaption>${f.donos[i] !== undefined ? e(nomeDaChave(f.donos[i])) : ''}</figcaption></figure>`).join('')}</div>
    <p class="s-falha" role="status">Falta escolher: ${juntar(falta.map((c) => e(nomeDaChave(c)) + (online(c) ? '' : ' (desconectou)')))}.</p>${bt('Sortear para quem falta', 'completar', 'claro')}${bt('Voltar para a sala', 'lobby', 'claro')}</div></main>`;
}
/** O Neófito recebe uma ficha de Membro fora de jogo; o Perseguidor acredita ser o Inimigo. */
function fichasDaLista(l, n) {
  const livres = J.PERSONAGENS.filter((p) => p.categoria === 'membro' && !l.includes(p.id) && p.minJogadores <= n).map((p) => p.id);
  return embaralhar(l.map((r) => ({ r, ap: r === 'neofito' ? livres[acaso(livres.length)] : r === 'perseguidor' ? 'inimigo' : r })));
}
function distribuir() {
  if (L.dig) return distribuirDigital();
  const n = L.ordem.length; if (problemaDaLista(n)) return;
  const fichas = fichasDaLista(papeisEscolhidos(), n);
  if (L.modo === 'sorteio' || !L.ordem.some((c) => typeof c === 'number')) return montarPartida(Object.fromEntries(L.ordem.map((c, i) => [c, fichas[i]])));
  L.fichas = { lista: fichas, donos: {}, perdeu: {}, lidas: {} }; L.etapa = 'fichas'; scrollTo(0, 0); desenharNarrador();
}
/** Junta os toques que chegam quase juntos e, na mesma ficha, dá preferência a quem entrou antes. */
function lerFichas() {
  if (janelaFicha || !toques().length) return;
  janelaFicha = setTimeout(() => {
    janelaFicha = 0; if (L?.etapa !== 'fichas') return;
    const f = L.fichas;
    for (const { slot, i, bruto } of toques()) {
      f.lidas[slot] = bruto;
      if (f.donos[i] !== undefined || !f.lista[i]) { f.perdeu[slot] = i; continue; }
      f.donos[i] = slot; delete f.perdeu[slot]; enviarCarta(slot, f.lista[i].ap);
    }
    if (L.ordem.every((c) => typeof c !== 'number' || Object.values(f.donos).includes(c))) completarFichas(); else if (L.dig) { salvar(); sincronizar(); } else desenharNarrador();
  }, 1000);
}
function toques() {
  const f = L.fichas, r = new RegExp(`^f${L.partida}:(\\d+):\\d+$`);
  return L.chegada.filter((s) => L.ordem.includes(s) && !Object.values(f.donos).includes(s) && individuais[s] !== f.lidas[s] && r.test(individuais[s] || '')).map((slot) => ({ slot, bruto: individuais[slot], i: Number(r.exec(individuais[slot])[1]) }));
}
function completarFichas() {
  const f = L.fichas, livres = embaralhar(f.lista.map((_, i) => i).filter((i) => f.donos[i] === undefined));
  for (const c of L.ordem) if (!Object.values(f.donos).includes(c)) f.donos[livres.pop()] = c;
  montarPartida(Object.fromEntries(Object.entries(f.donos).map(([i, c]) => [c, f.lista[i]])));
}
function montarPartida(por) {
  if (L.dig) return montarDigital(por);
  const ses = APP.sessao; ses.iniciar(); L.mapa = {};
  if (L.comp !== 'minha') ses.fazer('sugerir', { id: L.comp });
  for (const c of L.ordem) {
    ses.fazer('adicionar', { nome: nomeDaChave(c), roleId: por[c].r, apparentRoleId: por[c].ap });
    if (typeof c === 'number') L.mapa[S().players.at(-1).id] = c;
  }
  ses.pilha = []; ses.salvar(); Object.assign(L, { etapa: 'jogo', fichas: null, msg: null, passo: null, vot: null, revelado: false, avisou: false });
  raiz.innerHTML = ''; Object.assign(APP.ui, APP.limpo(), { tela: 'mesa', oculto: false, folha: null, cartao: null, campos: {} }); APP.desenhar(); scrollTo(0, 0);
}
function voltarAoLobby() {
  APP.sessao.apagar(); L = novaMesa({ partida: L.partida + 1, ordem: L.ordem, semCel: L.semCel, comp: L.comp, minha: L.minha, modo: L.modo, seg: L.seg, chegada: L.chegada, cont: L.cont, outra: L.etapa === 'jogo', dig: L.dig, pers: L.pers, grupo: L.grupo });
  if (L.dig) { calarVoz(); modo = 'narrador'; ultimaTela = ''; delete document.body.dataset.fase; }
  Object.assign(APP.ui, APP.limpo(), { folha: null, cartao: null }); APP.desenhar(); desenharNarrador(); scrollTo(0, 0);
}
const ACOES_N = {
  convite: (_, b) => convidar(b), voz: () => falar('A voz está funcionando. Número 1, abra os olhos.'),
  pers: (i) => { L.pers = i; }, seg: (i) => { L.seg = +i; }, marca: (i) => { L.grupo = L.grupo.includes(i) ? L.grupo.filter((x) => x !== i) : [...L.grupo, i]; },
  todos: () => { const l = piloto.permitidos(L.ordem.length); L.grupo = l.every((x) => L.grupo.includes(x)) ? ['inimigo'] : l; },
  sobe: (i) => trocar(+i, -1), desce: (i) => trocar(+i, 1),
  comp: (i) => { L.comp = i; }, modo: (i) => { L.modo = i; },
  papel: (i) => { L.minha = L.minha.includes(i) ? L.minha.filter((x) => x !== i) : [...L.minha, i]; },
  tirarSem: (i) => { L.semCel = L.semCel.filter((x) => x.id !== i); L.ordem = L.ordem.filter((x) => x !== i); L.comp = null; },
  distribuir, completar: completarFichas, lobby: voltarAoLobby, fechaInfo: () => { raiz.innerHTML = ''; return true; },
  sair: () => { const s = sala; sala = null; desligarConversa(); clearInterval(relogio); L = null; jogadores = []; sairParaInicio(); s.sair(); return true; },
};
function trocar(i, d) { const n = L.ordem.length, j = (i + d + n) % n, [c] = L.ordem.splice(i, 1); L.ordem.splice(j, 0, c); }

/* ───────────── partida: o que o Grimório mostra a mais ───────────── */
const tem = (id) => { const x = slotDe(id); return x !== undefined && online(x); };
const pessoa = (id) => APP.N(id);
function noPreparo() {
  const com = S().players.filter((p) => slotDe(p.id) !== undefined), falta = com.filter((p) => individuais[slotDe(p.id)] !== `visto:${L.cartas[slotDe(p.id)]?.[0]}`), sem = S().players.filter((p) => slotDe(p.id) === undefined);
  return `<p class="faixa ${falta.length ? '' : 'ok'}">${falta.length ? `Personagens enviados. Falta ver no celular: <b>${juntar(falta.map((p) => pessoa(p.id)))}</b>.` : 'Todos já viram o personagem no celular.'}${sem.length ? ` Mostre você mesmo a ficha de <b>${juntar(sem.map((p) => pessoa(p.id)))}</b>.` : ''}</p>`;
}
function podeIniciar() {
  const falta = S().players.some((p) => tem(p.id) && individuais[slotDe(p.id)] !== `visto:${L.cartas[slotDe(p.id)]?.[0]}`);
  if (!falta || L.avisou) return true;
  L.avisou = true; APP.aviso('Alguém ainda não viu o personagem. Toque de novo para começar assim mesmo.'); return false;
}
const PERGUNTAS = ['alvo', 'ataque', 'simnao', 'papel'];
function noPasso(a) {
  const quem = pessoa(a.playerId);
  if (PERGUNTAS.includes(a.tipo)) {
    if (L.resp?.ps) return `<p class="faixa">${quem} preferiu não agir. Toque em <b>Passar a vez</b>.</p>`;
    if (L.resp?.enviada) return `<p class="faixa ok">Resposta aberta no celular de ${quem}.</p>`;
    if (L.resp) return `<p class="faixa ok">${quem} escolheu pelo celular.${['simnao', 'papel'].includes(a.tipo) ? ' Confira a resposta e toque em <b>Enviar</b>.' : ''}</p>`;
    return `<p class="faixa">Esperando a escolha no celular de ${quem}. Se precisar, escolha por aqui.</p>`;
  }
  if (['dupla', 'numero', 'executado'].includes(a.tipo)) return `<p class="faixa ${L.resp?.enviada ? 'ok' : ''}">${L.resp?.enviada ? `Aberto no celular de ${quem}.` : `Toque em <b>Enviar</b> para mostrar no celular de ${quem}.`}</p>`;
  return `<p class="faixa ok">Aberto no celular de ${quem}.</p>`;
}
function pergunta(a) {
  const s = S(), p = s.players.find((x) => x.id === a.playerId);
  if (a.tipo === 'equipe' || a.tipo === 'sucessao') {
    const ini = a.roleId === 'inimigo', pers = J.comPapel(s, 'perseguidor');
    return { t: 'equipe', r: a.roleId, novo: a.tipo === 'sucessao' ? 1 : 0, al: APP.aliados(s, p).map((x) => [x.id, x.roleId]), bl: ini ? s.enemyBluffs : [], pe: ini && pers && pers.alive ? pers.id : 0 };
  }
  if (a.tipo === 'falsa_equipe') return { t: 'equipe', r: 'inimigo', novo: 0, al: s.fakeAllies.map((x) => [x.playerId, x.roleId]), bl: s.pursuerBluffs, pe: 0 };
  if (PERGUNTAS.includes(a.tipo)) {
    const pg = a.tipo === 'ataque' ? J.comPapel(s, 'perseguidor') : null;
    return { t: 'esc', r: a.roleId === 'perseguidor' ? 'inimigo' : a.roleId, q: a.tipo === 'simnao' ? 2 : 1, ok: s.players.filter((x) => J.alvoPermitido(a, x)).map((x) => x.id), ps: J.podePassar(a) ? 1 : 0, ex: pg && pg.alive ? s.pursuerTargetId || 0 : -1 };
  }
  if (a.tipo === 'livro') return a.ativo ? { t: 'livro', js: s.players.map((x) => [x.id, x.roleId, x.apparentRoleId && x.apparentRoleId !== x.roleId ? x.apparentRoleId : 0, J.marcadoresDe(s, x)]), bl: s.enemyBluffs } : { t: 'livro', js: 0 };
  return { t: 'espera', r: a.roleId };
}
function enviarResposta() {
  const a = J.passoAtual(S()), ui = APP.ui, slot = slotDe(a.playerId), lugar = (id) => S().players.find((p) => p.id === id).seat;
  const m = { t: 'info', r: a.roleId, k: a.tipo };
  if (a.tipo === 'dupla') Object.assign(m, ui.resp.ausente ? { aus: 1 } : { a: [...ui.sel].sort((x, y) => lugar(x) - lugar(y)), p: ui.resp.role });
  if (a.tipo === 'numero') m.n = ui.resp;
  if (a.tipo === 'simnao') Object.assign(m, { a: ui.sel, v: ui.resp ? 1 : 0 });
  if (a.tipo === 'papel') Object.assign(m, { a: ui.sel, p: ui.resp });
  if (a.tipo === 'executado') m.p = ui.resp === 'ninguem' ? 0 : ui.resp;
  L.msg = { slot, end: enviar(slot, m) }; L.resp = { enviada: true };
}
function interpretou(r) {
  const d = J.poderDeDia(S(), 'interpretar'), p = d?.player; if (!p || !tem(p.id)) return false;
  L.msg = { slot: slotDe(p.id), end: enviar(slotDe(p.id), { t: 'info', r: 'interpretar', k: 'interpretar', v: r ? 1 : 0 }) };
  APP.aviso(`Resposta enviada ao celular de ${p.name}.`); return true;
}
/** Lê a escolha que o jogador mandou para a pergunta aberta. */
async function lerResposta() {
  const m = L.msg, a = S() && S().phase === 'night' && J.passoAtual(S());
  if (!m || !a || slotDe(a.playerId) !== m.slot) return;
  const bruto = individuais[m.slot] || '';
  if (!bruto.startsWith(`${m.end[0]}|`) || bruto === L.lida) return;
  const r = JSON.parse(await sala.ler(`r${m.end[0]}`, bruto.split('|')[1]));
  const b = S() && S().phase === 'night' && J.passoAtual(S()); if (L.msg !== m || !b || b.id !== a.id) return;
  L.lida = bruto; const ui = APP.ui;
  if (r.ps) { L.resp = { ps: 1 }; ui.sel = []; ui.resp = null; }
  else {
    const ids = (r.a || []).filter((id) => S().players.some((p) => p.id === id && J.alvoPermitido(a, p)));
    if (ids.length !== (a.tipo === 'simnao' ? 2 : 1) || new Set(ids).size !== ids.length) return;
    L.resp = { a: ids };
    if (a.tipo === 'ataque') APP.fazer('marcarAlvoInimigo', { id: ids[0] }, 'alvo do Inimigo'); else { ui.sel = ids; ui.resp = null; }
  }
  APP.desenhar();
}
/** Depois de cada desenho do Grimório, acerta o que cada celular deve receber. */
function aoDesenhar() {
  if (modo === 'narrador') pausarConversa(L?.etapa === 'jogo' && S()?.phase === 'night'); // à noite, ninguém conversa
  if (modo !== 'narrador' || !L || L.etapa !== 'jogo' || !S()) return;
  const s = S(), a = s.phase === 'night' ? J.passoAtual(s) : null;
  for (const p of s.players) {
    const slot = slotDe(p.id); if (slot === undefined) continue;
    if (s.successionNoticeId === p.id && a?.tipo !== 'sucessao') continue; // o aviso só vale quando chegar o passo
    const ap = p.apparentRoleId || p.roleId; if (L.cartas[slot]?.[2] !== ap) enviarCarta(slot, ap);
  }
  const chave = a ? `${s.round}.${a.id}.${a.playerId}` : s.phase;
  if (chave !== L.passo) {
    L.passo = chave; L.msg = null; L.resp = null;
    if (a && slotDe(a.playerId) !== undefined) L.msg = { slot: slotDe(a.playerId), end: enviar(slotDe(a.playerId), pergunta(a)) };
  }
  if (s.phase !== 'finished') L.revelado = false;
  if (L.vot) {
    if (s.phase !== 'day' || s.dayClosed || (s.pendingNomination && !s.pendingNomination.voting)) L.vot = null;
    else if (s.pendingNomination) { L.vot.ok = false; if (L.vot.fim) { L.vot.sim = mostrados(); L.vot.tot = contagem().total; } }
    else { const v = s.dayNominations.at(-1); if (v && v.targetId === L.vot.ordem.at(-1)) { L.vot.fim = 1; L.vot.tot = v.total; L.vot.ok = true; (L.vistos ||= {})[chaveVoto(s, v.targetId)] = L.vot.sim; } else L.vot = null; }
  }
  salvar(); sincronizar();
}

/* ───────────── relógio da votação ───────────── */
const antesDoRelogio = () => `<div class="linha"><div><b>Tempo por pessoa</b><p class="nota">Depois de 3 segundos de contagem, o relógio sai de quem foi indicado e gira no sentido horário.</p></div><div class="chips">${[2, 3, 4, 5].map((n) => `<button type="button" class="chip" aria-pressed="${L.seg === n}" data-a="salaSeg" data-n="${n}">${n} s</button>`).join('')}</div></div>`;
const relogioCorrendo = () => !!L.vot && !L.vot.fim;
const chaveVoto = (s, id) => `${L.partida}.${s.round}.${id}`;
/* O Servo vota como quiser, e a mesa vê o voto que ele marcou. Na contagem vale o voto de quem ele segue.
   A diferença só aparece para o narrador: o que é publicado leva os votos marcados e o total, nunca quem mudou. */
const marcou = (id) => { const x = slotDe(id); return x !== undefined && individuais[x] === `v${L.vot.n}:1`; };
const travado = (id) => !!L.vot.fim || L.vot.ordem.indexOf(id) < L.vproc;
function cedulas() {
  const l = J.cedulas(S()); if (!L.vot || L.vot.ok) return l;
  const m = l.map((c) => (c.tipo === 'servo' || travado(c.id) ? c : { ...c, sim: c.pode && (c.sim || marcou(c.id)) }));
  return m.map((c) => { if (c.tipo !== 'servo') return c; const x = m.find((y) => y.id === c.seguidoId); return { ...c, sim: !!x && x.tipo === 'vivo' && x.sim, mostra: !!L.vot.mao || (!travado(c.id) && marcou(c.id)), pode: !tem(c.id) }; });
}
function contagem() { const sim = cedulas().filter((c) => c.sim), minimo = J.minimoDeVotos(S()); return { votantes: sim.map((c) => c.id), total: sim.length, minimo, valida: sim.length >= minimo }; }
const mostrados = () => cedulas().filter((c) => (c.tipo === 'servo' ? c.mostra : c.sim)).map((c) => c.id);
const maosDadas = () => mostrados().filter((id) => !marcou(id));
/** Toque do narrador em um voto. Devolve true quando a sala já resolveu o toque. */
function votarPeloNarrador(id) {
  if (!L.vot || L.vot.ok) return false;
  const c = cedulas().find((x) => x.id === id); if (!c) return false;
  if (c.tipo === 'servo') { if (!c.pode) return false; L.vot.mao = !L.vot.mao; return true; }
  if (!c.pode || travado(id) || !tem(id)) return false;
  APP.aviso(`${S().players.find((p) => p.id === id).name} vota pelo celular. Depois que o ponteiro passar, você pode corrigir aqui.`); return true;
}
function avisoDoServo() {
  const c = cedulas().find((x) => x.tipo === 'servo'); if (!c || !c.seguidoId || c.mostra === undefined || c.mostra === c.sim) return '';
  return `<p class="faixa mal">Só você vê isto: <b>${pessoa(c.id)}</b> é o Servo e ${c.mostra ? 'votou SIM' : 'não votou'}, mas o voto conta como o de <b>${pessoa(c.seguidoId)}</b>: ${c.sim ? 'SIM' : 'sem voto'}.</p>`;
}
function iniciarRelogio() {
  const s = S(), pn = s.pendingNomination, i = s.players.findIndex((p) => p.id === pn.targetId), n = s.players.length;
  L.vot = { n: `${L.partida}-${s.round}-${acaso(1e6)}`, ini: sala.agora() + 700, passo: L.seg * 1000, por: pn.byId, min: J.minimoDeVotos(s), fim: 0, sim: [], ordem: Array.from({ length: n }, (_, k) => s.players[(i + 1 + k) % n].id) };
  L.vproc = 0;
}
const vezDoRelogio = () => { const p = (sala.agora() - L.vot.ini - INICIO_DO_RELOGIO) / L.vot.passo; return p < 0 ? `Começa em <b>${contagemInicial(L.vot.ini, INICIO_DO_RELOGIO)}</b>, por <b>${pessoa(L.vot.ordem[0])}</b>` : `Relógio em <b>${pessoa(L.vot.ordem[Math.min(L.vot.ordem.length - 1, Math.floor(p))])}</b>`; };
const noRelogio = () => (L.vot ? `<p class="faixa ${L.vot.fim ? 'ok' : ''}" id="s-rel">${L.vot.fim ? 'O relógio completou a volta. Confira e confirme.' : vezDoRelogio()}</p>${L.vot.fim ? avisoDoServo() : S().players.some((p) => !tem(p.id)) ? '<p class="nota">Quem está sem celular levanta a mão, e você marca aqui embaixo.</p>' : ''}` : '');
function tictac() {
  if (modo !== 'narrador' || !L?.vot || L.vot.fim || !S()?.pendingNomination) return;
  const el = document.getElementById('s-rel'), h = vezDoRelogio(); if (el && el.innerHTML !== h) el.innerHTML = h;
  if (!conectado || Date.now() - voltou < 1200) return; // sem rede, espera os votos chegarem antes de fechar a vez de alguém
  const v = L.vot, t = sala.agora(); let mudou = false;
  while (L.vproc < v.ordem.length && t >= v.ini + INICIO_DO_RELOGIO + (L.vproc + 1) * v.passo + 450) {
    const id = v.ordem[L.vproc++], c = J.cedulas(S()).find((x) => x.id === id); mudou = true;
    if (!marcou(id)) continue;
    if (c.tipo === 'servo') v.mao = true; else if (c.pode && !c.sim) APP.fazer('votar', { id }, undefined, true);
  }
  if (L.vproc >= v.ordem.length) { v.fim = 1; return APP.desenhar(); }
  if (mudou) { salvar(); APP.pintarVotos(); }
}
APP.A.salaSeg = (d) => { L.seg = +d.n; };

function mostrarInfo() {
  raiz.innerHTML = `<div class="veu"><section class="folha" role="dialog" aria-modal="true" aria-label="Sala"><header><h2>Sala ${sala.codigo}</h2><button type="button" data-j="fechaInfo">Fechar</button></header><div class="miolo pilha">${desenhoQR()}<p>Quem cair da partida lê o QR code de novo com o mesmo celular e volta para o lugar dele.</p><ul class="s-roda">${S().players.map((p) => `<li><b>${p.seat}. ${e(p.name)}</b><small>${slotDe(p.id) === undefined ? 'sem celular' : online(slotDe(p.id)) ? 'conectado' : 'desconectado'}</small></li>`).join('')}</ul></div></section></div>`;
}

/* ═════════════ jogador ═════════════ */

let ultimaTela = '';
let E = null, carta = null, msg = null, segredos = new Map(), chaveTela = '', segurando = false, pendente = false, quadro = 0;
let P = { sel: [], tent: 0, enviada: null, voto: '', aviso: false, visto: '', guia: false, toque: null, modo: '', alvo: '', frase: {} };
const lerMsg = async ([pilha, n]) => { if (!segredos.has(pilha)) segredos.set(pilha, JSON.parse((await Promise.all(Array.from({ length: n }, (_, i) => sala.ler(pilha, i)))).join(''))); return segredos.get(pilha); };
const jog = (id) => { const x = E.js.find((j) => j[0] === id); return x ? { id: x[0], nome: x[1], slot: x[2], vivo: !!x[3], gasto: !!x[4] } : { id, nome: '?', vivo: false }; };
const meu = () => { const x = E?.js?.find((j) => j[2] === sala.lugar); return x ? jog(x[0]) : null; };
const nj = (id) => { const x = jog(id); return e(x.nome); };
const seguindo = { ler: () => { try { return JSON.parse(guarda.ler(`segue.${sala.codigo}`)); } catch { return null; } }, por: (v) => guarda.por(`segue.${sala.codigo}`, JSON.stringify(v)) };

let vezDaNovidade = 0;
async function novidadeJogador(n) {
  if (!sala) return;
  const s = sala, novo = n.estado, end = novo?.msg?.[s.lugar], car = novo?.car?.[s.lugar], vez = ++vezDaNovidade;
  let c, m;
  try { [c, m] = await Promise.all([car ? lerMsg(car) : null, end ? lerMsg(end) : null]); }
  catch { if (sala === s && vez === vezDaNovidade) setTimeout(() => { if (sala === s && vez === vezDaNovidade && modo === 'jogador') novidadeJogador(n); }, 1000); return; }
  if (sala !== s || vez !== vezDaNovidade) return; // enquanto lia, chegou algo mais novo: a noite não volta depois do dia
  if (!E || !novo || novo.p !== E.p) P = { sel: [], tent: 0, enviada: null, voto: '', aviso: false, visto: '', guia: false, toque: null, modo: '', alvo: '', frase: {} };
  if ((end?.[0] || '') !== (msg?.id || '')) { P.sel = []; P.tent = 0; P.enviada = null; P.visto = ''; }
  if (novo?.vot?.n !== E?.vot?.n) { P.voto = ''; P.aviso = false; }
  if (P.modo && (novo?.ind?.join() !== E?.ind?.join() || novo?.fase !== E?.fase || novo?.res)) P.modo = '';
  jogadores = n.jogadores; individuais = n.individuais; conectado = n.conectado; E = novo; carta = c && { ...c, id: car[0] }; msg = m && { ...m, id: end[0] };
  if (E?.vot && individuais[s.lugar] === `v${E.vot.n}:1`) P.voto = E.vot.n;
  if (E?.fi?.x?.[s.lugar] !== undefined && P.toque !== null) P.toque = null;
  desenharJogador();
}
const cab = (t, sub) => `<header class="p-topo"><span>${conectado ? sub || '' : 'Sem conexão…'}</span><botao-conversa></botao-conversa><button type="button" data-j="menu">Sala ${sala.codigo}</button></header>${t ? `<h1 tabindex="-1">${t}</h1>` : ''}`;
const botaoCarta = () => (carta ? '<button type="button" class="b claro p-ver" data-segurar>Segure para ver seu personagem</button>' : '');
const discos = (l) => `<div class="figs">${l.map(([r, t]) => `<figure>${r ? img(r) : ''}<figcaption>${t}</figcaption></figure>`).join('')}</div>`;

const TELAS = {
  espera: () => `${cab('Você está na sala', '')}<p>Quando todos entrarem, ${e(E?.narrador || 'o narrador')} distribui os personagens.</p>${escolhaDoGrupo()}<ol class="p-lista">${jogadores.map((j, i) => ((i || E?.dig) && j ? `<li><b>${e(j.nome)}</b><small>${i === sala.lugar ? 'você' : ''}</small></li>` : '')).join('')}</ol>${bt('Conhecer os personagens', 'guia', 'claro')}`,
  voltei: () => `${cab('A partida está esperando', '')}<p>Este celular conduz o jogo. Toque para a voz voltar a falar e tudo continuar de onde parou.</p>${bt('Continuar a partida', 'voltei', 'ouro')}`,
  fora: () => `${cab('Partida em andamento', '')}<p>Você entra na próxima. Enquanto isso, conheça os personagens.</p>${bt('Conhecer os personagens', 'guia', 'claro')}`,
  fichas: () => {
    const f = E.fi, minha = Object.values(f.d).includes(sala.lugar), perdi = f.x[sala.lugar], dono = perdi !== undefined && f.d[perdi];
    if (minha) return `${cab('Esta é a sua ficha', '')}<p>Segure para ver quem você é. Não mostre a ninguém.</p>${rolo()}${botaoCarta()}<p class="p-nota">Faltam ${f.n - Object.keys(f.d).length} fichas para começar.</p>${pesDoAnfitriao()}`;
    return `${cab('Escolha uma ficha', '')}<p role="status">${perdi !== undefined && P.toque === null ? `<b>${e(jogadores[dono]?.nome || 'Outra pessoa')} entrou antes na sala e ficou com essa ficha.</b> Escolha outra.` : P.toque !== null ? 'Conferindo sua escolha…' : 'Toque em uma ficha virada. Só você verá o personagem.'}</p><div class="s-viradas">${Array.from({ length: f.n }, (_, i) => `<button type="button" data-j="ficha" data-i="${i}" class="${f.d[i] !== undefined ? 'pega' : ''} ${P.toque === i ? 'minha' : ''}" ${f.d[i] !== undefined || P.toque !== null ? 'disabled' : ''} aria-label="Ficha ${i + 1}${f.d[i] !== undefined ? ', já escolhida' : ''}">${verso}<span>${f.d[i] !== undefined ? e(jogadores[f.d[i]]?.nome || '') : ''}</span></button>`).join('')}</div>${pesDoAnfitriao()}`;
  },
  setup: () => E.dig ? `${cab('Conheça seu personagem', '')}<p>Segure para ver quem você é. Não mostre a ninguém.</p>${rolo()}${botaoCarta()}<p class="p-nota" role="status">${E.falta?.length ? `Falta ver: ${juntar(E.falta.map(nj))}.` : 'Todos já viram. A primeira noite vai começar.'}</p>${bt('Conhecer os personagens', 'guia', 'claro')}` : `${cab('Conheça seu personagem', '')}<p>Segure para ver quem você é. Não mostre a ninguém.</p>${rolo()}${botaoCarta()}<p class="p-nota">O narrador está preparando a partida.</p>${bt('Conhecer os personagens', 'guia', 'claro')}`,
  night: () => {
    if (E.dig) return noiteDigital();
    if (!msg || P.visto === msg.id) return `<div class="p-noite"><h1 tabindex="-1">Noite ${E.rod}</h1><p>Feche os olhos e espere o narrador chamar.</p>${conectado ? '' : '<p>Sem conexão. Tentando voltar…</p>'}</div>${meu().vivo ? '' : '<p class="p-nota">Você morreu, mas continua na conversa durante o dia.</p>'}`;
    return `<div class="p-vez">${(MSG[msg.t] || MSG.espera)(msg)}</div>`;
  },
  day: () => {
    if (msg && P.visto !== msg.id) return `<div class="p-vez">${MSG.info(msg)}</div>`;
    if (E.vot && !E.vot.ok) return telaRelogio();
    if (E.dig) return diaDigital();
    const eu = meu(), m = E.mn || [], r = E.res;
    const cabeca = r ? (r[0] === 'inocente' ? `${nj(r[1])} foi executado na hora` : r[0] === 'execucao' ? `${nj(r[1])} foi executado` : 'Ninguém foi executado') : E.ind ? `${nj(E.ind[0])} indicou ${E.ind[0] === E.ind[1] ? 'a si mesmo' : nj(E.ind[1])}` : m.length ? `${juntar(m.map(nj))} morreu nesta noite` : 'Ninguém morreu nesta noite';
    const texto = r ? (r[0] === 'empate' ? 'A votação empatou.' : r[0] === 'nenhum' ? 'Nenhuma votação alcançou o mínimo.' : 'O dia terminou.') : E.ind ? 'Ouçam a acusação e a defesa. O relógio da votação começa em seguida.' : 'Conversem, desconfiem e digam ao narrador quem querem indicar.';
    return `${cab(cabeca, `Dia ${E.rod}`)}<p>${texto}</p>${eu.vivo ? '' : `<p class="p-aviso">${eu.gasto ? 'Você já usou seu Último Testemunho.' : 'Você morreu, mas ainda tem um voto: o Último Testemunho.'}</p>`}${mesa()}${historico()}<div class="p-pe">${botaoCarta()}${bt('Conhecer os personagens', 'guia', 'claro')}</div>`;
  },
  finished: () => {
    if (!E.fim) return `${cab('A partida chegou ao fim', '')}<p>${E.dig ? 'O resultado já vai aparecer.' : 'O narrador vai anunciar o resultado.'}</p>`;
    const v = T.vitoria[E.fim.w];
    return `${cab('', '')}<div class="final ${E.fim.w}"><h2 tabindex="-1">${v.equipe}</h2><p>${v.frase}</p></div><p>${T.vitoria.motivo[E.fim.m]}${E.fim.id ? ` <b>${nj(E.fim.id)}</b>.` : ''}</p><ul class="p-fim">${E.fim.ps.map(([id, r, ap, ini]) => `<li>${img(r)}<div><b>${nj(id)}</b><span>${nomeP(r)}${ap ? `, acreditava ser ${nomeP(ap)}` : ''}${ini ? `, antes ${nomeP(ini)}` : ''}</span></div></li>`).join('')}</ul>${E.dig ? (L ? `<div class="p-pe"><p>Querem jogar de novo?</p>${bt('Jogar de novo', 'outra', 'ouro')}</div>` : `<p class="p-nota">Para jogar de novo, espere ${e(E.narrador)} abrir outra partida.</p>`) : ''}`;
  },
};
const mesa = () => `<ol class="p-lista">${E.js.map((j) => `<li class="${j[3] ? '' : 'morto'}"><b>${e(j[1])}</b><small>${j[2] === sala.lugar ? 'você' : ''}${j[3] ? '' : j[4] ? ' sem voto' : ' tem o último voto'}</small></li>`).join('')}</ol>`;
const EFEITO = 'O total considera o efeito de um personagem.';
const historico = () => (E.hist?.length ? `<section class="p-hist"><h2>Votações de hoje</h2>${E.hist.map((h) => `<p><b>${nj(h[0])}</b>: ${h[2]} ${h[2] === 1 ? 'voto' : 'votos'}${h[3] ? '' : ', não alcançou o mínimo'}${h[4].length ? `. Votaram SIM: ${juntar(h[4].map(nj))}${h[4].length === h[2] ? '' : `. ${EFEITO}`}` : ''}</p>`).join('')}</section>` : '');
const MSG = {
  espera: (m) => `<h1 tabindex="-1">${nomeP(m.r)}</h1><p>Você foi chamado. O narrador vai enviar sua informação.</p>`,
  equipe: (m) => `<h1 tabindex="-1">${m.novo ? 'Agora você é o Inimigo' : m.r === 'inimigo' ? 'Você é o Inimigo' : nomeP(m.r)}</h1><section><h2>Seus aliados</h2>${m.al.length ? discos(m.al.map(([id, r]) => [r, `${nj(id)}${r ? `<br><i>${nomeP(r)}</i>` : ''}`])) : '<p>Você não tem aliados nesta partida.</p>'}</section>${m.bl.length ? `<section><h2>Estes personagens não estão em jogo</h2>${discos(m.bl.map((r) => [r, nomeP(r)]))}</section>` : ''}${m.pe ? `<section><h2>O Perseguidor acredita ser você</h2><p class="p-nomes">${nj(m.pe)}</p></section>` : ''}${bt(E.dig ? 'Já vi' : 'Já vi, fechar os olhos', 'visto', 'ouro')}`,
  esc: (m) => {
    if (P.enviada) return `<h1 tabindex="-1">Escolha enviada</h1><p class="p-nomes">${P.enviada.ps ? 'Você não vai agir' : juntar(P.enviada.a.map(nj))}</p><p>${['profecia', 'falar'].includes(m.r) ? 'Espere a resposta do narrador.' : 'Feche os olhos quando o narrador pedir.'}</p>${E.dig ? '' : bt('Trocar a escolha', 'trocar', 'claro')}`;
    const falta = m.q - P.sel.length;
    return `<h1 tabindex="-1">${nomeP(m.r)}</h1><p>${e(J.papel[m.r].poder)}</p>${m.ex === 0 ? '<p class="p-aviso">O Perseguidor não escolheu ninguém nesta noite.</p>' : m.ex && m.ex !== -1 ? `<p class="p-aviso">O Perseguidor escolheu <b>${nj(m.ex)}</b>.</p>` : ''}<div class="p-ops">${E.js.map((j) => `<button type="button" data-j="alvo" data-i="${j[0]}" aria-pressed="${P.sel.includes(j[0])}" ${m.ok.includes(j[0]) ? '' : 'disabled'}>${e(j[1])}<small>${j[2] === sala.lugar ? 'você' : j[3] ? '' : 'morto'}</small></button>`).join('')}</div>${bt(falta > 0 ? (m.q === 2 ? `Escolha ${falta} ${falta === 1 ? 'pessoa' : 'pessoas'}` : 'Escolha uma pessoa') : 'Confirmar', 'confirmar', 'ouro', {}, falta > 0 ? 'disabled' : '')}${m.ps ? bt('Não agir nesta noite', 'passar', 'claro') : ''}`;
  },
  livro: (m) => (m.js ? `<h1 tabindex="-1">Livro do narrador</h1><ul class="p-fim">${m.js.map(([id, r, ap, mk]) => `<li>${img(r)}<div><b>${nj(id)}</b><span>${nomeP(r)}${ap ? `, acredita ser ${nomeP(ap)}` : ''}</span>${mk.length ? `<small>${mk.map((x) => J.REGRAS.marcadores.find((y) => y.id === x).nome).join(', ')}</small>` : ''}</div></li>`).join('')}</ul>${m.bl.length ? `<p>Blefes do Inimigo: <b>${m.bl.map(nomeP).join(', ')}</b></p>` : ''}` : '<h1 tabindex="-1">Falso Senhor</h1><p>O livro não se abriu para você nesta noite.</p>') + bt('Já vi, fechar os olhos', 'visto', 'ouro'),
  dis: (m) => `<h1 tabindex="-1">Toque de disfarce</h1><p>Agora você não tem o que fazer. Toque em qualquer pessoa, para ninguém perceber. Esta escolha não vale nada.</p>${opcoes(m.ok, P.sel)}${bt(P.sel.length ? 'Confirmar' : 'Escolha uma pessoa', 'confirmar', 'ouro', {}, P.sel.length ? '' : 'disabled')}`,
  sorteado: (m) => `<h1 tabindex="-1">${nomeP(m.r)}</h1><p>O tempo acabou, e o app sorteou quem você vai seguir.</p><p class="p-nomes">${nj(m.a[0])}</p>${bt('Já vi, fechar os olhos', 'visto', 'ouro')}`,
  info: (m) => `<h1 tabindex="-1">${nomeP(m.r)}</h1>${m.k === 'dupla' ? (m.aus ? '<p class="p-nomes">Não há Visitantes</p>' : `<p class="p-nomes">${m.a.map(nj).join(' ou ')}</p>${discos([[m.p, nomeP(m.p)]])}`) : ''}${m.k === 'numero' ? `<p class="p-grande">${m.n}</p><p>${m.n === 1 ? 'dos seus dois vizinhos vivos parece do mal.' : 'dos seus dois vizinhos vivos parecem do mal.'}</p>` : ''}${m.k === 'simnao' ? `<p class="p-nomes">${m.a.map(nj).join(' e ')}</p><p class="p-grande">${m.v ? 'SIM' : 'NÃO'}</p>` : ''}${m.k === 'papel' ? `<p class="p-nomes">${nj(m.a[0])}</p>${discos([[m.p, nomeP(m.p)]])}` : ''}${m.k === 'executado' ? (m.p ? discos([[m.p, nomeP(m.p)]]) : '<p class="p-nomes">Ninguém foi executado</p>') : ''}${m.k === 'interpretar' ? `${m.f ? `<p class="p-nomes">“${lerFrase(m.f)}”</p>` : ''}<p class="p-grande p-palavra">${m.v ? 'VERDADEIRO' : 'FALSO'}</p>` : ''}${bt(m.k === 'interpretar' ? 'Entendi' : 'Já vi, fechar os olhos', 'visto', 'ouro')}`,
};

/* ───────────── relógio no celular do jogador ───────────── */
const RAIO = 154;
const contagemInicial = (ini, lead) => Math.max(1, Math.min(3, Math.ceil((ini + lead - sala.agora()) / 1000)));
let fixos = { n: '', votos: {} };
const angulo = (i, n) => -Math.PI / 2 + (2 * Math.PI * i) / n;
function telaRelogio() {
  const v = E.vot, n = E.js.length, eu = meu(), alvo = v.ordem.at(-1), sim = v.sim || [];
  const discosR = E.js.map((j, i) => { const a = angulo(i, n), x = Math.cos(a) * RAIO, y = Math.sin(a) * RAIO, nome = j[1].length > 9 ? `${j[1].slice(0, 8)}…` : j[1]; return `<g transform="translate(${x.toFixed(1)} ${y.toFixed(1)})" class="disco-r ${j[3] ? '' : 'morto'} ${sim.includes(j[0]) ? 'sim' : ''} ${j[0] === alvo ? 'alvo' : ''} ${j[2] === sala.lugar ? 'eu' : ''}"><circle r="${n > 11 ? 18 : 21}"/><text y="6" class="ini">${sim.includes(j[0]) ? 'SIM' : e(j[1].slice(0, 1).toUpperCase())}</text><text y="${n > 11 ? 33 : 37}" class="nm">${e(nome)}</text></g>`; }).join('');
  let pe;
  if (v.fim) pe = `<p class="p-grande">${v.tot} <small>de ${v.min} necessários</small></p><p>${v.tot >= v.min ? 'A votação vale.' : 'Não alcançou o mínimo.'}${v.ok || E.dig ? '' : ' O narrador vai confirmar.'}</p>${sim.length === v.tot ? '' : `<p class="p-nota">${EFEITO}</p>`}`;
  else if (!eu.vivo && eu.gasto) pe = '<p class="p-aviso">Você já usou seu Último Testemunho e não vota mais.</p>';
  else {
    const segue = seguindo.ler(), servo = eu.vivo && carta?.r === 'servo' && segue && segue.p === E.p && segue.rod === E.rod ? `<p class="p-nota">Você segue ${nj(segue.id)}. Vote como quiser: na contagem, seu voto será igual ao dessa pessoa.</p>` : '';
    pe = `<p id="p-falta" class="p-nota" role="status"></p>${servo}<div id="p-voto">${botaoVoto(eu)}</div>`;
  }
  return `${cab(v.fim ? `Votação contra ${nj(alvo)}` : `${eu.id === alvo ? 'Votam contra você' : `Votar contra ${nj(alvo)}?`}`, `Dia ${E.rod}`)}<div class="p-relogio"><svg viewBox="-200 -200 400 400" role="img" aria-label="Relógio da votação"><circle r="98" class="mostrador"/>${v.fim ? '' : '<g id="p-mao"><path d="M-5 12L0 -98L5 12Z"/><circle r="9"/></g>'}${discosR}<text id="p-centro" y="38" class="contagem"></text></svg></div><div class="p-pe">${pe}</div>`;
}
function botaoVoto(eu) {
  const v = E.vot, sim = P.voto === v.n;
  if (P.aviso) return `<div class="p-aviso"><b>Este é o seu Último Testemunho.</b><p>Se votar agora, será seu último voto até o fim da partida.</p>${bt('Usar meu último voto', 'ultimo', 'mal')}${bt('Guardar para depois', 'guardar', 'claro')}</div>`;
  if (sim) return bt('Meu voto: SIM. Tocar para retirar', 'retirar', 'ouro');
  return eu.vivo ? bt('Votar SIM', 'votar', 'mal') : bt('Usar meu Último Testemunho', 'abrirUltimo', 'mal');
}
/** Um voto aparece para todos assim que é marcado e fica fixo quando o ponteiro passa pela pessoa. */
function pintarDiscos(t) {
  const v = E.vot; if (fixos.n !== v.n) fixos = { n: v.n, votos: {} };
  raiz.querySelectorAll('.disco-r').forEach((g, i) => {
    const j = E.js[i], id = j[0], fim = v.ini + v.lead + (v.ordem.indexOf(id) + 1) * v.passo;
    const agora = j[2] === sala.lugar ? P.voto === v.n : j[2] >= 0 && individuais[j[2]] === `v${v.n}:1`;
    if (t >= fim + 450 && !(id in fixos.votos)) fixos.votos[id] = agora;
    const sim = !!v.maos?.includes(id) || ((!!j[3] || !j[4]) && (fixos.votos[id] ?? agora)), txt = sim ? 'SIM' : j[1].slice(0, 1).toUpperCase(), ini = g.querySelector('.ini');
    g.classList.toggle('sim', sim); g.classList.toggle('passou', t >= fim); if (ini.textContent !== txt) ini.textContent = txt;
  });
}
function animarRelogio() {
  cancelAnimationFrame(quadro);
  const v = E?.vot; if (!v || v.fim || modo !== 'jogador') return;
  const n = E.js.length, base = E.js.findIndex((j) => j[0] === v.ordem.at(-1)), eu = meu(), k = v.ordem.indexOf(eu.id), limite = v.ini + v.lead + (k + 1) * v.passo;
  const passo = () => {
    const mao = $('#p-mao'); if (!mao || E?.vot?.n !== v.n || E.vot.fim) return;
    const t = sala.agora(), p = Math.max(0, Math.min(n, (t - v.ini - v.lead) / v.passo)), resta = Math.max(0, limite - t);
    mao.setAttribute('transform', `rotate(${((base + p) * 360) / n})`);
    const antes = t < v.ini + v.lead, c = antes ? String(contagemInicial(v.ini, v.lead)) : ''; if ($('#p-centro').textContent !== c) $('#p-centro').textContent = c;
    mao.style.visibility = antes ? 'hidden' : ''; pintarDiscos(t);
    const f = $('#p-falta'), cx = $('#p-voto');
    if (f) {
      const txt = antes ? (k === 0 ? 'Prepare-se: o relógio começa por você.' : `Preparem-se: o relógio começa por ${E.js.find((j) => j[0] === v.ordem[0])[1]}.`) : resta > 0 ? `O relógio passa por você em ${Math.ceil(resta / 1000)} s.` : 'O relógio já passou por você.'; if (f.textContent !== txt) f.textContent = txt;
      if (!resta && cx && !cx.dataset.fim) { cx.dataset.fim = 1; cx.innerHTML = `<p class="p-nomes">${P.voto === v.n ? 'Seu voto: SIM' : 'Você não votou'}</p>`; }
    }
    quadro = requestAnimationFrame(passo);
  };
  passo();
}
const passou = () => { const v = E.vot, k = v.ordem.indexOf(meu().id); return sala.agora() >= v.ini + v.lead + (k + 1) * v.passo; };
async function votar(sim) {
  if (!E?.vot || E.vot.fim || passou()) return; const n = E.vot.n;
  P.voto = sim ? n : ''; P.aviso = false; $('#p-voto').innerHTML = botaoVoto(meu());
  try { await sala.registrar({ individual: `v${n}:${sim ? 1 : 0}` }); } catch (x) { P.voto = sim ? '' : n; APP.aviso(mensagem(x)); if ($('#p-voto')) $('#p-voto').innerHTML = botaoVoto(meu()); }
}

/* ═════════════ sem narrador: o piloto conduz, e quem abriu a sala joga ═════════════ */

const deFora = () => ({ agora: sala.agora(), enviar, falar, online, votou: (slot, n) => individuais[slot] === `v${n}:1` });
const FORMAS = { app: ['O app sorteia os personagens', 'Ninguém sabe quem está em jogo.'], comp: ['O app sorteia uma composição', 'Uma das prontas para esse número de jogadores. Ninguém sabe qual.'], compGrupo: ['O grupo escolhe a composição', 'Aparecem o nome e a dificuldade, sem os personagens.'], grupo: ['O grupo escolhe os personagens', 'Marquem os que podem aparecer. O app sorteia entre eles.'] };
const prontas = (n) => J.COMPOSICOES.filter((c) => c.jogadores === n);
function problemaDigital(n) {
  if (n < MIN) return `Faltam ${MIN - n} ${MIN - n === 1 ? 'pessoa' : 'pessoas'} para começar.`;
  if (n > MAX) return `O máximo é de ${MAX} jogadores.`;
  if (L.pers === 'compGrupo' && !L.comp) return 'Escolham uma composição.';
  return L.pers === 'grupo' ? piloto.problemaDaEscolha(L.grupo.filter((r) => J.papel[r].minJogadores <= n), n) : '';
}
function desenharSalaDigital() {
  if (modo !== 'narrador') return;
  const y = scrollY, n = L.ordem.length, cabe = n >= MIN && n <= MAX, op = (k, i, on, b, s, x = '') => `<button type="button" data-j="${k}" data-i="${i}" aria-pressed="${on}"><b>${b}</b><span>${s}</span>${x}</button>`, pt = vozEmPortugues();
  if (!L.grupo.length) L.grupo = piloto.permitidos(MAX);
  const lista = piloto.permitidos(Math.max(n, MIN)), marcados = L.grupo.filter((r) => lista.includes(r));
  raiz.innerHTML = `<main class="s-tela"><div class="s-painel largo"><botao-conversa class="canto"></botao-conversa><h1>${L.outra ? 'Jogar de novo' : 'Sala sem narrador'}</h1><p>${L.outra ? 'A roda e as escolhas são as da última partida. Mude o que quiser.' : 'Você joga como todo mundo. Este celular guarda a partida e fala durante a noite, então não feche esta página.'}</p>${desenhoQR()}<p class="s-codigo" aria-label="Código ${[...sala.codigo].join(' ')}">${sala.codigo}</p>${bt('Enviar o convite', 'convite', 'claro')}
    <section class="s-cartao"><h2>A roda <small>${n} ${n === 1 ? 'jogador' : 'jogadores'}</small></h2><p class="nota">Deixe na ordem em que estão sentados, no sentido horário. Cada pessoa precisa de um celular.</p><ol class="s-roda">${L.ordem.map((c, i) => `<li><b>${i + 1}. ${e(nomeDaChave(c))}</b><small>${c === 0 ? 'você' : online(c) ? '' : 'desconectou'}</small><button type="button" data-j="sobe" data-i="${i}" aria-label="Mover ${e(nomeDaChave(c))} para antes" ${n < 2 ? 'disabled' : ''}>↑</button><button type="button" data-j="desce" data-i="${i}" aria-label="Mover ${e(nomeDaChave(c))} para depois" ${n < 2 ? 'disabled' : ''}>↓</button></li>`).join('')}</ol></section>
    <section class="s-cartao"><h2>Voz da noite</h2><p class="nota">Aumente o volume e deixe este celular onde todos ouvem.${pt === false ? ' <b>Não achei uma voz em português neste aparelho. Melhor abrir a sala em outro.</b>' : ''}</p>${bt('Testar a voz', 'voz')}</section>
    ${cabe ? `<section class="s-cartao"><h2>Personagens</h2><div class="s-ops">${Object.entries(FORMAS).map(([k, [b, s]]) => op('pers', k, L.pers === k, b, s)).join('')}</div>
      ${L.pers === 'compGrupo' ? `<div class="s-ops">${prontas(n).map((c) => op('comp', c.id, L.comp === c.id, c.nome, `${nivel[c.dificuldade]}, cerca de ${c.noites} noites`)).join('')}</div>` : ''}
      ${L.pers === 'grupo' ? `<p class="nota">Em jogo entram ${juntar(tabela(n))}. Marquem alguns a mais: a ficha falsa do Neófito e os blefes do Inimigo saem dos que sobram.</p>${bt(marcados.length === lista.length ? 'Desmarcar todos' : 'Marcar todos', 'todos')}<div class="grade">${lista.map((r) => `<button type="button" data-j="marca" data-i="${r}" aria-pressed="${L.grupo.includes(r)}">${img(r)}${nomeP(r)}</button>`).join('')}</div>` : ''}</section>
    <section class="s-cartao"><h2>Como distribuir</h2><div class="s-ops par2">${op('modo', 'sorteio', L.modo === 'sorteio', 'Sortear', 'O app sorteia e envia para cada celular.')}${op('modo', 'escolha', L.modo === 'escolha', 'Cada um escolhe', 'As fichas aparecem viradas para baixo, e cada pessoa toca em uma.')}</div></section>
    <section class="s-cartao"><h2>Relógio da votação</h2><div class="chips">${[2, 3, 4, 5].map((k) => `<button type="button" class="chip" aria-pressed="${L.seg === k}" data-j="seg" data-i="${k}">${k} s por pessoa</button>`).join('')}</div></section>` : ''}
    <p class="s-falha" role="status">${problemaDigital(n)}</p>${bt(L.modo === 'escolha' ? 'Mostrar as fichas viradas' : 'Sortear e enviar', 'distribuir', 'ouro', {}, problemaDigital(n) ? 'disabled' : '')}${bt('Sair da sala', 'sair', 'claro')}</div></main>`;
  scrollTo(0, y); salvar(); sincronizar();
}
const tabela = (n) => { const r = J.referencia(n), q = (k, a, b) => (k ? [`${k} ${k === 1 ? a : b}`] : []); return [...q(r.membros, 'Membro', 'Membros'), ...q(r.visitantes, 'Visitante', 'Visitantes'), ...q(r.demonios, 'Demônio', 'Demônios'), 'o Inimigo']; };
function distribuirDigital() {
  const n = L.ordem.length; if (problemaDigital(n)) return;
  falar('Vamos começar.'); // no iPhone, a voz só funciona sozinha depois de um toque como este
  const lista = L.pers === 'grupo' ? L.grupo.filter((r) => J.papel[r].minJogadores <= n) : null;
  const comp = L.pers === 'comp' ? prontas(n)[acaso(prontas(n).length)] : L.pers === 'compGrupo' ? J.COMPOSICOES.find((c) => c.id === L.comp) : null;
  L.usada = comp?.id || null;
  const fichas = piloto.fichas(comp ? comp.papeis : piloto.sortearPapeis(lista || piloto.permitidos(n), n), lista, n);
  L.cartas = {}; modo = 'jogador'; ultimaTela = ''; raiz.innerHTML = '';
  if (L.modo === 'sorteio') return montarDigital(Object.fromEntries(L.ordem.map((c, i) => [c, fichas[i]])));
  L.fichas = { lista: fichas, donos: {}, perdeu: {}, lidas: {} }; L.etapa = 'fichas'; salvar(); sincronizar();
}
function montarDigital(por) {
  const cartas = Object.fromEntries(Object.entries(L.cartas).map(([slot, [pilha, k, r]]) => [slot, { r, u: 0, end: [pilha, k] }])); // quem já virou a ficha não precisa virar de novo
  L.D = piloto.montar({ partida: L.partida, seg: L.seg, lista: L.pers === 'grupo' ? L.grupo.filter((r) => J.papel[r].minJogadores <= L.ordem.length) : null, composicao: L.usada, cartas, lugares: L.ordem.map((c) => ({ slot: c, nome: nomeDaChave(c), ficha: por[c] })) }, deFora());
  L.D.visto = sala.agora(); Object.assign(L, { etapa: 'jogo', fichas: null, msg: null });
  salvar(); sincronizar(); lerDigital().then(sincronizar);
}
/** O que cada celular mandou. Um aviso que não deu para ler fica para a próxima passada. */
let lendo = false, reler = false;
async function lerDigital() {
  if (lendo) { reler = true; return; } lendo = true;
  try {
    do {
      reler = false;
      for (const slot of Object.values(L?.D?.mapa || {})) {
        const D = L?.D, bruto = individuais[slot]; if (!D || !bruto || D.lidas[slot] === bruto) continue;
        let x; try { x = await decifrar(D, slot, bruto); } catch { setTimeout(() => { if (L?.D) lerDigital().then(sincronizar); }, 1500); continue; }
        if (L?.D !== D) return;
        D.lidas[slot] = bruto; if (x && piloto.receber(D, slot, x, deFora())) salvar();
      }
    } while (reler);
  } finally { lendo = false; }
}
async function decifrar(D, slot, b) {
  const [k, a, c] = b.split(':'), agora = `${D.partida}.${D.estado.round}`;
  if (k === 'visto') return a === D.cartas[slot]?.end[0] ? { k: 'visto' } : null;
  if (k === 'n') return a === agora ? { k: 'pronto' } : null;
  if (k === 'i') return a === agora ? { k: 'indicar', alvo: c } : null;
  if (k === 'd') return a === String(D.partida) ? { k: 'defesa', n: c } : null;
  if (k === 'e') return a === agora ? { k: 'encerrar', on: c === '1' } : null;
  if (k === 'a') return a === agora ? { k: 'anjo', alvo: c } : null;
  if (k === 'q') { const f = JSON.parse(await sala.ler(a, 0)); return f.p === D.partida ? { k: 'frase', sobre: f.s, tipo: f.t, valor: f.v } : null; }
  const r = b.split('|'); if (r.length === 2 && r[0] === D.noite?.msg) return { k: 'resp', id: r[0], r: JSON.parse(await sala.ler(`r${r[0]}`, r[1])) };
  return null;
}
// O navegador só deixa a página falar depois de um toque. Se quem conduz recarregar a página, a partida espera esse toque.
let tocou = false; document.addEventListener('click', () => { tocou = true; }, true);
const esperaToque = () => !!L?.dig && L.etapa === 'jogo' && L.D?.etapa !== 'fim' && !tocou;
/** O tempo da partida só anda com este celular aberto e conectado. Depois de uma pausa, tudo continua de onde estava. */
function bater() {
  if (!sala || !L?.D || L.etapa !== 'jogo' || document.hidden || !conectado || !tocou) return;
  const D = L.D, a = sala.agora(), parou = D.visto ? a - D.visto : 0;
  if (parou > 3000) { piloto.adiar(D, parou); piloto.retomar(D, deFora()); }
  D.visto = a; if (piloto.tique(D, deFora()) || parou > 3000) { salvar(); sincronizar(); }
}
for (const t of ['visibilitychange', 'pagehide']) (t === 'pagehide' ? window : document).addEventListener(t, () => { if (L?.dig && sala) salvar(); });

/* ───────────── telas do jogador sem narrador ───────────── */
const pesDoAnfitriao = () => (L?.dig ? `<div class="p-pe">${bt('Sortear para quem falta', 'completar', 'claro')}${bt('Voltar para a sala', 'encerrarTudo', 'claro')}</div>` : '');
const foraDoAr = () => (E?.dig && !L && jogadores[0] && !jogadores[0].online && E.et !== 'lobby' ? `<p class="p-aviso" role="status">O celular de <b>${e(jogadores[0].nome)}</b> guarda a partida e está fora do ar. Tudo continua quando ele voltar.</p>` : '');
function escolhaDoGrupo() {
  const x = E?.esc; if (!E?.dig || !x) return '';
  const c = x.c && J.COMPOSICOES.find((q) => q.id === x.c);
  return `<section class="p-escolha"><h2>${FORMAS[x.t][0]}</h2>${x.t === 'compGrupo' ? `<p>${c ? `<b>${c.nome}</b>, ${nivel[c.dificuldade].toLowerCase()}` : 'Escolham juntos uma composição.'}</p>` : ''}${x.t === 'grupo' ? `<p>${x.l.length} ${x.l.length === 1 ? 'marcado' : 'marcados'}: ${x.l.map(nomeP).join(', ')}.</p>` : ''}</section>`;
}
const opcoes = (ok, sel, acao = 'alvo') => `<div class="p-ops">${E.js.filter((j) => ok.includes(j[0])).map((j) => `<button type="button" data-j="${acao}" data-i="${j[0]}" aria-pressed="${sel.includes(j[0])}">${e(j[1])}<small>${j[2] === sala.lugar ? 'você' : j[3] ? '' : 'morto'}</small></button>`).join('')}</div>`;
const acordado = () => !!msg && msg.t !== 'num' && !P.enviada;
function noiteDigital() {
  const eu = meu(), n = msg?.n, falta = E.nt?.falta || [];
  if (acordado()) return `<div class="p-vez"><p class="p-num">Número ${msg.num}</p>${(MSG[msg.t] || MSG.dis)(msg)}</div>`;
  if (P.enviada && msg?.t === 'esc' && ['profecia', 'falar'].includes(msg.r)) return `<div class="p-vez">${MSG.esc(msg)}</div>`;
  if (E.nt?.f === 'numeros') {
    if (!eu.vivo) return `${cab(`Noite ${E.rod}`, '')}<div class="p-vez"><p>Você não será chamado. Feche os olhos com os outros.</p></div>`;
    const espera = falta.includes(eu.id);
    return `${cab(`Noite ${E.rod}`, '')}<div class="p-vez"><p>Seu número nesta noite</p><p class="p-grande p-gigante">${n ?? '…'}</p><p>${espera ? (msg?.fora ? 'Este número não será chamado nesta noite. Fique de olhos fechados até amanhecer.' : `Abra os olhos só quando a voz chamar o número ${n ?? ''}. Não conte a ninguém: ele muda toda noite.`) : `Feche os olhos. Falta decorar: ${juntar(falta.map(nj))}.`}</p>${espera ? bt('Decorei', 'decorei', 'ouro') : ''}</div>${botaoCarta()}`;
  }
  return `<div class="p-noite"><h1 tabindex="-1">${n ? `Número ${n}` : `Noite ${E.rod}`}</h1><p>${n && !msg.fora ? 'Feche os olhos e espere a voz chamar o seu número.' : 'Feche os olhos e espere o dia amanhecer.'}</p>${conectado ? '' : '<p>Sem conexão. Tentando voltar…</p>'}</div>`;
}
const lerFrase = ([id, tipo, v]) => `${nj(id)} ${tipo === 'alinhamento' ? (v === 'good' ? 'é do bem' : 'é do mal') : `é ${nomeP(v)}`}`;
function lembrarDefesa() { clearTimeout(lembrete); const eu = meu(); if (E?.def && eu && E.ind?.[0] === eu.id && sala.agora() < E.def.ate) lembrete = setTimeout(desenharJogador, E.def.ate - sala.agora() + 80); }
let lembrete = 0;
function diaDigital() {
  const eu = meu(), m = E.mn || [], r = E.res, ev = E.ev, topo = `Dia ${E.rod}`, mortos = eu.vivo ? '' : `<p class="p-aviso">${eu.gasto ? 'Você já usou seu Último Testemunho.' : 'Você morreu, mas ainda tem um voto: o Último Testemunho.'}</p>`;
  if (r) return `${cab(r[0] === 'inocente' ? `${nj(r[1])} foi executado na hora` : r[0] === 'execucao' ? `${nj(r[1])} foi executado` : 'Ninguém foi executado', topo)}<p>${r[0] === 'inocente' ? 'A indicação despertou o poder do Inocente.' : r[0] === 'empate' ? 'A votação empatou.' : r[0] === 'nenhum' ? 'Nenhuma votação alcançou o mínimo.' : 'O dia terminou.'} A noite chega em instantes.</p>${mesa()}${historico()}`;
  if (E.ind) {
    const alvo = E.ind[1], sou = alvo === eu.id, tarde = E.def && E.ind[0] === eu.id && sala.agora() >= E.def.ate;
    return `${cab(sou ? 'Você foi indicado' : `${nj(E.ind[0])} indicou ${E.ind[0] === alvo ? 'a si mesmo' : nj(alvo)}`, topo)}<p>${sou ? `Ouça ${E.ind[0] === alvo ? 'o grupo' : nj(E.ind[0])} e faça sua defesa. O relógio da votação começa quando você terminar.` : `Ouçam a acusação e a defesa. A votação começa quando ${nj(alvo)} terminar.`}</p>${mortos}${mesa()}<div class="p-pe">${sou ? bt('Terminei minha defesa', 'defesa', 'ouro') : tarde ? bt('Abrir a votação', 'defesa', 'ouro') : ''}${botaoCarta()}</div>`;
  }
  if (P.modo) return painelDoDia(eu, topo);
  const anjo = ev ? `<p class="p-aviso">${nj(ev[1])} usou o poder do Anjo contra ${nj(ev[2])}. ${ev[3] ? `<b>${nj(ev[2])} era o Inimigo e morreu.</b>` : 'Nada aconteceu.'}</p>` : '';
  const pedi = E.enc.includes(eu.id), conta = `${E.enc.length} de ${E.min}`, poder = eu.vivo && carta && !carta.u && ['anjo', 'interpretar'].includes(carta.r) ? bt(`Usar ${nomeP(carta.r)}`, carta.r === 'anjo' ? 'abrirAnjo' : 'abrirFrase', 'claro') : '';
  return `${cab(m.length ? `${juntar(m.map(nj))} ${m.length > 1 ? 'morreram' : 'morreu'} nesta noite` : 'Ninguém morreu nesta noite', topo)}${anjo}<p>Conversem e desconfiem. O dia acaba quando ${E.min} dos vivos pedirem.</p>${mortos}${mesa()}${historico()}<div class="p-pe">${eu.vivo ? `${E.jb.includes(eu.id) ? '<p class="p-nota">Você já indicou alguém hoje.</p>' : bt('Indicar alguém', 'abrirIndicar', 'mal')}${poder}${bt(pedi ? `Você pediu para encerrar (${conta}). Desistir` : `Encerrar o dia (${conta})`, 'encerrarDia', pedi ? 'ouro' : 'claro', {}, `aria-pressed="${pedi}"`)}` : `<p class="p-nota">Pediram para encerrar o dia: ${conta}.</p>`}${botaoCarta()}${bt('Conhecer os personagens', 'guia', 'claro')}</div>`;
}
function painelDoDia(eu, topo) {
  const vivosJs = E.js.filter((j) => j[3]).map((j) => j[0]), volta = bt('Voltar', 'fecharPainel', 'claro');
  if (P.modo === 'indicar') return `${cab('Quem você quer indicar?', topo)}<p>Você só pode indicar uma vez por dia. Cada pessoa é indicada no máximo uma vez.</p>${opcoes(vivosJs.filter((id) => !E.jt.includes(id)), [P.alvo], 'escolhe')}<div class="p-pe">${bt(P.alvo ? `Indicar ${nj(P.alvo)}` : 'Escolha uma pessoa', 'indicar', 'mal', {}, P.alvo ? '' : 'disabled')}${volta}</div>`;
  if (P.modo === 'anjo') return `${cab('Usar o poder do Anjo', topo)}<p>Todos vão ver. Se a pessoa for o Inimigo, morre na hora. A tentativa é uma só.</p>${opcoes(vivosJs.filter((id) => id !== eu.id), [P.alvo], 'escolhe')}<div class="p-pe">${bt(P.alvo ? `Usar contra ${nj(P.alvo)}` : 'Escolha uma pessoa', 'anjo', 'mal', {}, P.alvo ? '' : 'disabled')}${volta}</div>`;
  const f = P.frase, pronta = f.s && f.t && f.v;
  return `${cab('Interpretar Línguas', topo)}<p>Monte a frase que alguém disse. O app responde só para você, uma única vez.</p><h2>Sobre quem?</h2>${opcoes(E.js.map((j) => j[0]).filter((id) => id !== eu.id), [f.s], 'fraseQuem')}<h2>O que disseram?</h2><div class="p-ops">${[['alinhamento', 'good', 'É do bem'], ['alinhamento', 'evil', 'É do mal'], ['papel', '', 'É um personagem']].map(([a, b, c]) => `<button type="button" data-j="fraseTipo" data-i="${a}:${b}" aria-pressed="${f.t === a && (a === 'papel' || f.v === b)}">${c}</button>`).join('')}</div>${f.t === 'papel' ? `<label class="campo-t">Qual personagem?<select id="p-papel">${['', ...J.PERSONAGENS.map((p) => p.id)].map((r) => `<option value="${r}" ${f.v === r ? 'selected' : ''}>${r ? nomeP(r) : 'Escolha'}</option>`).join('')}</select></label>` : ''}<div class="p-pe">${pronta ? `<p class="p-nomes">“${lerFrase([f.s, f.t, f.v])}”</p>` : ''}${bt(pronta ? 'Perguntar se é verdade' : 'Complete a frase', 'perguntar', 'ouro', {}, pronta ? '' : 'disabled')}${volta}</div>`;
}
const dizerAoPiloto = async (individual, extras = {}) => { try { await sala.registrar({ individual, ...extras }); return true; } catch (x) { APP.aviso(mensagem(x)); return false; } };
const agoraDig = () => `${E.p}.${E.rod}`, solto = () => acaso(1e6);
raiz.addEventListener('change', (ev) => { if (ev.target.id === 'p-papel') { P.frase.v = ev.target.value; desenharJogador(); } });
const abrirPainel = (m) => { P.modo = m; P.alvo = ''; P.frase = {}; desenharJogador(); };
const ACOES_DIG = {
  voltei: () => { const D = L.D, a = sala.agora(); if (!conectado) { tocou = false; APP.aviso('Sem conexão. Tente de novo em instantes.'); return; } piloto.adiar(D, Math.max(0, a - D.visto)); D.visto = a; if (!piloto.retomar(D, deFora())) falar('Voltamos.'); salvar(); sincronizar(); desenharJogador(); },
  decorei: () => dizerAoPiloto(`n:${agoraDig()}:${solto()}`),
  abrirIndicar: () => abrirPainel('indicar'), abrirAnjo: () => abrirPainel('anjo'), abrirFrase: () => abrirPainel('frase'), fecharPainel: () => abrirPainel(''),
  escolhe: (i) => { P.alvo = P.alvo === i ? '' : i; desenharJogador(); },
  indicar: () => { const a = P.alvo; if (!a) return; abrirPainel(''); dizerAoPiloto(`i:${agoraDig()}:${a}:${solto()}`); },
  anjo: () => { const a = P.alvo; if (!a) return; abrirPainel(''); dizerAoPiloto(`a:${agoraDig()}:${a}:${solto()}`); },
  defesa: () => { if (E.def) dizerAoPiloto(`d:${E.p}:${E.def.n}:${solto()}`); },
  encerrarDia: () => dizerAoPiloto(`e:${agoraDig()}:${E.enc.includes(meu().id) ? 0 : 1}:${solto()}`),
  fraseQuem: (i) => { P.frase.s = P.frase.s === i ? '' : i; desenharJogador(); },
  fraseTipo: (i) => { const [t, v] = i.split(':'); Object.assign(P.frase, { t, v }); desenharJogador(); },
  perguntar: () => { const f = P.frase; if (!f.s || !f.t || !f.v) return; const pilha = `q${sala.lugar}-${solto()}-${solto()}`; abrirPainel(''); dizerAoPiloto(`q:${pilha}`, { esconder: { [pilha]: { 0: JSON.stringify({ p: E.p, ...f }) } }, revelar: { [`${pilha}/0`]: 0 } }); },
  completar: () => { if (L?.etapa === 'fichas') completarFichas(); }, outra: () => { if (L) voltarAoLobby(); },
  encerrarTudo: () => { if (L) { $('.veu')?.remove(); voltarAoLobby(); } },
};

/* ───────────── desenho e toques do jogador ───────────── */
const rolo = () => `<div class="p-carta" data-segurar id="p-carta">${verso}</div>`;
const frente = () => { const p = J.papel[carta.r]; return `${img(carta.r)}<h2>${p.nome}</h2><p class="p-cat">${{ membro: 'Membro', visitante: 'Visitante', demonio: 'Demônio', inimigo: 'Inimigo' }[p.categoria]}, joga pelo ${p.alinhamentoReal}</p><p>${e(p.poder)}</p>`; };
function desenharJogador() {
  if (modo !== 'jogador' || !sala) return;
  if (segurando) { pendente = true; return; } pendente = false;
  const nome = esperaToque() ? 'voltei' : !E || E.et === 'lobby' ? 'espera' : E.et === 'fichas' ? (E.ordem.some((x) => x[0] === sala.lugar) ? 'fichas' : 'fora') : !meu() ? 'fora' : E.fase;
  const chave = [nome, E?.nt?.f, P.modo, E?.def?.n, E?.p, E?.rod, msg?.id, P.enviada ? 1 : 0, P.visto, E?.vot?.n, E?.vot?.fim, E?.ind?.join(), E?.res?.join()].join('|'), y = scrollY;
  pausarConversa(nome === 'night'); // à noite, ninguém conversa: a tela não acende nem entrega quem está acordado
  document.body.dataset.fase = nome === 'night' ? ((E.dig ? acordado() || E.nt?.f === 'numeros' : msg && P.visto !== msg.id) ? 'vez' : 'noite') : 'dia';
  // Sem novidade na tela, nada é trocado: um toque em andamento não se perde.
  const html = `<main class="p-tela">${foraDoAr()}${TELAS[nome]()}</main>`;
  if (html === ultimaTela && raiz.firstElementChild) return;
  ultimaTela = html; raiz.innerHTML = html;
  if (chave !== chaveTela) { scrollTo(0, 0); $('h1')?.focus({ preventScroll: true }); } else scrollTo(0, y);
  chaveTela = chave; animarRelogio(); lembrarDefesa(); if (!app.innerHTML) return; APP.desenhar();
}
const app = document.getElementById('app');
async function responder(r) {
  const id = msg.id, t = P.tent++, m = msg; P.enviada = r; desenharJogador();
  if (m.r === 'servo' && r.a) seguindo.por({ p: E.p, rod: E.rod, id: r.a[0] });
  try { await sala.registrar({ esconder: { [`r${id}`]: { [t]: JSON.stringify(r) } }, revelar: { [`r${id}/${t}`]: 0 }, individual: `${id}|${t}` }); }
  catch (x) { P.enviada = null; APP.aviso(mensagem(x)); desenharJogador(); }
}
const ACOES_J = {
  ficha: async (i) => { if (P.toque !== null) return; P.toque = +i; desenharJogador(); try { await sala.registrar({ individual: `f${E.p}:${i}:${Date.now() % 1e6}` }); } catch (x) { P.toque = null; APP.aviso(mensagem(x)); desenharJogador(); } },
  alvo: (i) => { P.sel = P.sel.includes(i) ? P.sel.filter((x) => x !== i) : (msg.q || 1) === 1 ? [i] : [...P.sel, i].slice(-2); desenharJogador(); },
  confirmar: () => { if (P.sel.length === (msg.q || 1)) responder({ a: P.sel }); }, passar: () => responder({ ps: 1 }), trocar: () => { P.enviada = null; P.sel = []; desenharJogador(); },
  visto: () => { if (E.dig && E.fase === 'night') { if (msg.t === 'sorteado') seguindo.por({ p: E.p, rod: E.rod, id: msg.a[0] }); return responder({ ok: 1 }); } P.visto = msg.id; desenharJogador(); },
  votar: () => votar(true), ultimo: () => votar(true), retirar: () => votar(false),
  abrirUltimo: () => { P.aviso = true; $('#p-voto').innerHTML = botaoVoto(meu()); }, guardar: () => { P.aviso = false; $('#p-voto').innerHTML = botaoVoto(meu()); },
  guia: () => folhaJ('Personagens', J.PERSONAGENS.map((r) => `<article class="pers">${img(r.id)}<div><h3>${r.nome}${r.minJogadores > 5 ? ' (7+)' : ''}</h3><p>${e(r.poder)}</p></div></article>`).join('')),
  ...ACOES_DIG,
  menu: () => folhaJ(`Sala ${sala.codigo}`, `${desenhoQR()}<p>Se você cair, leia o QR code de novo com este mesmo celular.</p>${bt('Conhecer os personagens', 'guia')}${L ? bt('Encerrar a partida e voltar para a sala', 'encerrarTudo') : ''}${bt('Sair da sala', 'sair')}${L ? '<p>Este celular guarda a partida. Se você sair, ela para até você voltar.</p>' : ''}`),
  fecha: () => { $('.veu')?.remove(); },
  sair: async () => { if (L) { salvar(); clearInterval(relogio); calarVoz(); L = null; } const s = sala, comecou = E && E.et !== 'lobby'; sala = null; desligarConversa(); cancelAnimationFrame(quadro); delete document.body.dataset.fase; E = carta = msg = null; jogadores = []; if (!comecou) guarda.por('sala', ''); sairParaInicio(); try { await (comecou ? s.sair() : s.desistir()); } catch { /* sem rede */ } },
};
function folhaJ(t, h) { $('.veu')?.remove(); raiz.insertAdjacentHTML('beforeend', `<div class="veu"><section class="folha" role="dialog" aria-modal="true" aria-label="${e(t)}"><header><h2>${t}</h2><button type="button" data-j="fecha">Fechar</button></header><div class="miolo pilha">${h}</div></section></div>`); }

raiz.addEventListener('click', (ev) => {
  if (ev.target.matches('.veu')) { if (modo === 'narrador') ACOES_N.fechaInfo(); else ACOES_J.fecha(); return; }
  const b = ev.target.closest('[data-j]'); if (!b || b.disabled || modo === 'entrada') return;
  const f = (modo === 'narrador' ? ACOES_N : ACOES_J)[b.dataset.j]; if (!f) return;
  const fim = f(b.dataset.i, b); if (modo === 'narrador' && !fim && L?.etapa !== 'jogo' && !['convite', 'voz'].includes(b.dataset.j)) desenharNarrador();
});
raiz.addEventListener('submit', (ev) => {
  if (!ev.target.matches('.s-sem')) return; ev.preventDefault();
  const n = limparNome($('#s-sem').value); if (!n || L.ordem.length >= MAX) return;
  const id = `x${Date.now().toString(36)}`; L.semCel.push({ id, nome: n }); L.ordem.push(id); L.comp = null; $('#s-sem').value = ''; desenharNarrador();
});

/* O personagem só existe na página enquanto o dedo está na tela. */
function abrirCarta() {
  if (segurando || !carta || modo !== 'jogador') return;
  segurando = true; raiz.insertAdjacentHTML('beforeend', `<div class="p-aberta">${frente()}</div>`);
}
function fecharCarta() {
  if (!segurando) return; segurando = false; $('.p-aberta')?.remove();
  if (E && ['fichas', 'jogo'].includes(E.et) && (E.et === 'fichas' || E.fase === 'setup') && individuais[sala.lugar] !== `visto:${carta.id}`) sala.registrar({ individual: `visto:${carta.id}` }).catch(() => {});
  if (pendente) desenharJogador();
}
raiz.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('[data-segurar]'); if (!b || ev.button) return; ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch { /* segue */ } abrirCarta(); });
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(t, fecharCarta);
document.addEventListener('touchstart', (ev) => { if (ev.target.closest('[data-segurar]')) ev.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('[data-segurar],.p-aberta')) ev.preventDefault(); });
document.addEventListener('keydown', (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && ev.target.matches?.('button[data-segurar]')) { ev.preventDefault(); abrirCarta(); } });
document.addEventListener('keyup', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') fecharCarta(); });
addEventListener('blur', fecharCarta); document.addEventListener('visibilitychange', () => { if (document.hidden) fecharCarta(); });
addEventListener('hashchange', () => { const c = limparCodigo(location.hash.slice(1)); if (c && c !== sala?.codigo) location.reload(); });

window.JOIO_SALA = {
  entrada, aoDesenhar, tem, noPasso, noPreparo, podeIniciar, enviarResposta, interpretou, antesDoRelogio, noRelogio, iniciarRelogio, relogioCorrendo, cedulas, contagem, votar: votarPeloNarrador, mostrarInfo, voltarAoLobby,
  narrando: () => modo === 'narrador' && L?.etapa === 'jogo',
  ocupaTela: () => modo === 'entrada' || modo === 'jogador' || (modo === 'narrador' && L?.etapa !== 'jogo'),
  codigo: () => sala.codigo, revelarFim: () => { L.revelado = true; },
};
if (/^#[A-Za-z]{4}$/.test(location.hash)) entrada();
