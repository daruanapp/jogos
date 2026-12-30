// Telas de Sábios da Babilônia. As regras ficam em regras.js, as palavras em fragmentos.js e as salas em ../comum/salas.js.
import { conectar, limparCodigo, limparNome } from '../comum/salas.js';
import { firebaseConfig } from '../comum/firebase-config.js';
import { qrcode } from '../comum/qrcode.js';
import { ligarConversa, desligarConversa, pausarConversa } from '../comum/conversa.js';
import * as R from './regras.js';
import { cena, glifo, marca } from './arte.js';

const $ = (s, raiz = document) => raiz.querySelector(s);
const tela = $('#tela'), janela = $('#janela');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const guarda = {
  ler: (k) => { try { return localStorage.getItem(`sabios.${k}`) || ''; } catch { return ''; } },
  por: (k, v) => { try { v ? localStorage.setItem(`sabios.${k}`, v) : localStorage.removeItem(`sabios.${k}`); } catch { /* navegador sem armazenamento */ } },
};

let conexao = null, sala = null, jogadores = [], estado = null, conectado = false, ocupado = false, ultimaTela = '', qualTela = '', fila = Promise.resolve();
const palavras = new Map();   // 'pilha/indice' -> valor: as palavras deste celular e, no fim, as que ninguém descobriu

const salas = () => (conexao ||= conectar({ config: firebaseConfig, jogo: 'sabios', lugares: R.LUGARES }).catch((e) => { conexao = null; throw e; }));
let tAviso;
function avisar(texto) { const a = $('#aviso'); a.textContent = texto; a.classList.add('vis'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('vis'), 3600); }
const mensagem = (e) => (e?.tipo || e instanceof R.JogadaInvalida ? e.message : 'Algo deu errado. Tente de novo.');
const eu = () => sala.lugar;
const online = (l) => !!jogadores[l]?.online;
const nome = (l) => esc(jogadores[l]?.nome || 'Alguém');
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const vibrar = (t = 60) => { try { navigator.vibrate?.(t); } catch { /* sem vibração */ } };
const anfitriao = () => { const o = jogadores.findIndex((j) => j?.online); return o >= 0 ? o : jogadores.findIndex(Boolean); };
const gente = () => jogadores.map((j, i) => (j?.online ? i : -1)).filter((i) => i >= 0);
const bt = (texto, a, cls = '', extra = '') => `<button type="button" class="bt ${cls}" data-a="${a}" ${extra}>${texto}</button>`;
const minhaEquipe = () => R.equipeDe(estado, eu());
const equipe = (t) => `equipe ${R.EQUIPES[t]}`;
const texto = (id) => esc(R.fragmento(id)?.texto || '…');
const palavraDa = (i) => palavras.get(R.lugarDaPalavra(estado, i).join('/'));

// ---------- som: um alarme quando o tempo acaba ----------
// O navegador só deixa tocar depois de um toque na tela, e o iPhone só conta o toque quando o dedo sai.
let audio = null;
function liberarSom() {
  try {
    if (!audio) { audio = new (window.AudioContext || window.webkitAudioContext)(); const n = audio.createBufferSource(); n.buffer = audio.createBuffer(1, 1, 22050); n.connect(audio.destination); n.start(); }
    if (audio.state !== 'running') audio.resume().catch(() => {});
  } catch { /* aparelho sem som */ }
}
for (const t of ['pointerup', 'touchend', 'click', 'keydown']) addEventListener(t, liberarSom, { passive: true, capture: true });
/** Três toques agudos, na faixa que o alto-falante do celular toca bem, com o último mais longo. */
function alarme() {
  vibrar([250, 100, 250, 100, 600]);
  if (!audio) return;
  const tocar = () => {
    const t0 = audio.currentTime + 0.02, saida = audio.createDynamicsCompressor(); saida.connect(audio.destination);
    for (const [ini, dura] of [[0, 0.2], [0.3, 0.2], [0.6, 0.75]]) for (const [f, v, forma] of [[1047, 0.5, 'square'], [1568, 0.35, 'triangle']]) {
      const o = audio.createOscillator(), g = audio.createGain(), a = t0 + ini; o.type = forma; o.frequency.value = f;
      g.gain.setValueAtTime(0.0001, a); g.gain.exponentialRampToValueAtTime(v, a + 0.012); g.gain.setValueAtTime(v, a + dura * 0.6); g.gain.exponentialRampToValueAtTime(0.0001, a + dura);
      o.connect(g).connect(saida); o.start(a); o.stop(a + dura + 0.02);
    }
  };
  if (audio.state === 'running') tocar(); else audio.resume().then(tocar).catch(() => {});
}

// ---------- abertura ----------
const CONTO = `<div class="conto"><p class="diz">Leia em voz alta para o grupo:</p><p>Na Babilônia, o rei Nabucodonosor acordou assustado com um sonho.</p><p>Mandou chamar todos os sábios e exigiu que contassem o que ele tinha sonhado, além do significado. Quem não conseguisse morreria.</p><p>Os sábios responderam que ninguém na terra podia fazer isso. Daniel, que também corria perigo, pediu tempo ao rei e orou com seus amigos. Naquela noite, Deus lhe revelou o mistério.</p><p>Nesta mesa, o rei anda sonhando coisas muito estranhas. Cada equipe de sábios recebeu um sonho em pedaços, e cada pessoa guarda um deles. Sem dizer qual é, façam a equipe descobrir. A primeira a completar o sonho vence.</p><p class="ref">Inspirado em Daniel 2:1–19</p></div>`;
function mostrarInicio({ convite = null, falha = '' } = {}) {
  document.title = 'Sábios da Babilônia'; ultimaTela = ''; qualTela = 'inicio';
  const antiga = guarda.ler('sala'), quem = convite?.nomes?.find(Boolean);
  tela.innerHTML = `<div class="capa">${cena()}<form class="painel" novalidate>
    <h1>Sábios da Babilônia</h1>
    <p class="sub">${convite ? `${esc(quem || 'Alguém')} convidou você para a sala ${esc(convite.codigo)}` : 'Duas equipes correm para descobrir um sonho maluco, com mímica, desenho e perguntas. De 4 a 12 jogadores, cada um no seu celular.'}</p>
    ${convite ? '' : CONTO}
    <div class="campo"><label for="nome">Seu nome</label><input id="nome" maxlength="20" autocomplete="given-name" enterkeyhint="go" value="${esc(guarda.ler('nome'))}"></div>
    ${convite ? '<button class="bt" data-a="aceitar">Entrar na sala</button><button type="button" class="bt texto" data-a="outra">Abrir outra sala</button>'
      : `<div class="campo" id="cx-codigo" hidden><label for="codigo">Código da sala</label><input id="codigo" class="codigo" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>
      <button class="bt" data-a="abrir">Abrir sala</button>${bt('Entrar com um código', 'codigo', 'leve')}
      ${antiga ? bt(`Voltar para a sala ${esc(antiga)}`, 'voltar', 'texto') : ''}`}
    <p class="falha" role="alert">${esc(falha)}</p>
    <div class="par">${bt('Como jogar', 'regras', 'texto')}<a class="bt texto" href="../">Outros jogos</a></div></form></div>`;
  const form = $('form', tela), erro = $('.falha', tela), campo = $('#nome');
  const pronto = () => {
    const n = limparNome(campo.value);
    if (!n) { erro.textContent = 'Escreva seu nome primeiro.'; campo.focus(); return null; }
    guarda.por('nome', n); return n;
  };
  const tentar = async (botao, fn) => {
    if (ocupado) return;
    ocupado = true; erro.textContent = '';
    const antes = botao.textContent; botao.disabled = true; botao.textContent = 'Conectando…';
    try { const s = await fn(await salas()); ocupado = false; entrarNaSala(s); }
    catch (e) { erro.textContent = mensagem(e); botao.disabled = false; botao.textContent = antes; }
    finally { ocupado = false; }
  };
  const porCodigo = (botao) => {
    const cx = $('#cx-codigo');
    if (cx.hidden) { cx.hidden = false; $('#codigo').focus(); $('[data-a=abrir]', tela).hidden = true; botao.classList.remove('leve'); botao.textContent = 'Entrar na sala'; return; }
    const n = pronto(); if (!n) return;
    const c = limparCodigo($('#codigo').value);
    if (c.length < 4) { erro.textContent = 'O código tem 4 letras.'; $('#codigo').focus(); return; }
    tentar(botao, (s) => s.entrar(c, n));
  };
  form.onsubmit = (ev) => {
    ev.preventDefault();
    if (!convite && !$('#cx-codigo').hidden) return porCodigo($('[data-a=codigo]', tela));
    const n = pronto(); if (n) tentar($(convite ? '[data-a=aceitar]' : '[data-a=abrir]', tela), (s) => (convite ? s.entrar(convite.codigo, n) : s.criar(n)));
  };
  form.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'), a = b?.dataset.a;
    if (a === 'codigo') porCodigo(b);
    if (a === 'outra') { limparEndereco(); mostrarInicio(); }
    if (a === 'voltar') tentar(b, async (s) => {
      const c = await s.consultar(antiga);
      if (c.existe && c.meuLugar !== null) return s.entrar(antiga, 'x');
      guarda.por('sala', ''); throw Object.assign(new Error('Essa sala não existe mais.'), { tipo: 'inexistente' });
    });
  };
}
const limparEndereco = () => history.replaceState(null, '', location.pathname);
function entrarNaSala(nova) {
  sala = nova; estado = null; ultimaTela = ''; qualTela = ''; palavras.clear();
  guarda.por('sala', sala.codigo); history.replaceState(null, '', `#${sala.codigo}`);
  sala.aoMudar((n) => { fila = fila.then(() => atualizar(n)).catch((e) => { console.error(e); avisar(mensagem(e)); }); });
  ligarConversa(sala); manterAcesa();
}
async function sairDaSala(liberar) {
  if (estado?.fase === 'jogo' && R.equipeDe(estado, eu()) < 0) liberar = true; // quem só assistia devolve o lugar
  const s = sala; sala = null; estado = null; clearTimeout(tConduzir); desligarConversa(); limparEndereco(); if (liberar) guarda.por('sala', ''); janela.close(); mostrarInicio();
  try { await (liberar ? s.desistir() : s.sair()); } catch { /* sem rede */ }
}

// ---------- chegada de novidades ----------
/**
 * Busca os segredos que este celular já pode ler: as próprias palavras durante a partida, e o que faltou dos sonhos no fim.
 * Corre ao lado da tela, sem segurar as novidades: se duas pessoas jogam juntas, este celular pode ter visto por um instante
 * uma jogada que o banco recusou, e aí a leitura também é recusada.
 */
const aLer = (e) => {
  const c = e?.cartas?.map((x, i) => [x, i]) || [];
  const l = e?.fase === 'jogo' ? c.filter(([x]) => x.l === eu() && R.valendo(x)).map(([, i]) => R.lugarDaPalavra(e, i))
    : e?.fase === 'fim' ? c.filter(([x]) => !x.x && !x.w).map(([, i]) => R.lugarDaPalavra(e, i)) : [];
  return l.filter(([p, i]) => !palavras.has(`${p}/${i}`));
};
let tBuscar = 0;
async function buscarPalavras() {
  clearTimeout(tBuscar);
  const minha = sala, l = aLer(estado); if (!l.length) return;
  await Promise.all(l.map(async ([p, i]) => { try { const v = await minha.ler(p, i); if (sala === minha) palavras.set(`${p}/${i}`, Number(v)); } catch { /* tenta de novo logo abaixo */ } }));
  if (sala !== minha) return;
  desenhar(); andarTempo(); if (aLer(estado).length) tBuscar = setTimeout(buscarPalavras, 500);
}
function atualizar({ jogadores: js, estado: e, conectado: c }) {
  if (!sala) return;
  const antes = estado; jogadores = js; conectado = c; document.body.dataset.rede = c ? 'ok' : 'fora';
  if (e?.fase !== antes?.fase || (e?.passo !== antes?.passo && $('[data-a=quebreiMesmo]', janela))) janela.close();
  if (antes?.passo === 'correndo' && e?.fase === 'fim') vibrar([120, 60, 240]);
  if (e?.passo === 'escolher' && e.t === R.equipeDe(e, eu()) && (antes?.passo !== 'escolher' || antes.t !== e.t)) vibrar(); // chegou a vez da minha equipe
  estado = e; pausarConversa(e?.fase === 'jogo' && ['correndo', 'pistas'].includes(e.passo));
  desenhar(); andarTempo(); conduzir(); buscarPalavras(); document.body.dataset.passo = e ? `${e.fase}.${e.passo || ''}.${e.rod ?? ''}` : 'sala';
}
/** Publica uma jogada. Se a mesa mudou no meio do caminho, refaz sobre a mesa nova. */
async function fazer(fn) {
  if (ocupado || !sala) return false;
  ocupado = true;
  try { return await sala.mudar((e) => fn(e)); }
  catch (e) { avisar(mensagem(e)); if (!(e instanceof R.JogadaInvalida) && !e?.tipo) console.error(e); return false; }
  finally { ocupado = false; }
}
/** Uma jogada que só vale na vez que está na tela. */
const naRodada = (fn) => { const k = R.chaveDaRodada(estado), { passo, t } = estado; return fazer((e) => (e?.fase === 'jogo' && R.chaveDaRodada(e) === k && e.passo === passo && e.t === t ? fn(e) : null)); };

// ---------- o tempo ----------
// Qualquer celular pode encerrar a rodada. O primeiro da lista age na hora; os outros só se ele não agir.
let tConduzir = 0, soou = '';
function conduzir() {
  clearTimeout(tConduzir);
  if (!sala || !conectado || estado?.passo !== 'correndo') return;
  const e = estado, vez = Math.max(0, gente().indexOf(eu())), espera = e.ate + R.FOLGA + 60 + vez * 1200 - sala.agora();
  tConduzir = setTimeout(async () => {
    if (!sala) return;
    try { await sala.mudar((x) => (x?.p === e.p && x.rod === e.rod && x.t === e.t ? R.encerrarTempo(x, sala.agora()) : null)); } catch (x) { if (!x?.tipo) console.error(x); }
    if (sala) tConduzir = setTimeout(conduzir, 900);
  }, Math.max(0, espera));
}
function andarTempo() {
  if (!sala || estado?.passo !== 'correndo') return;
  const e = estado, agora = sala.agora(), falta = e.ini - agora, resta = e.ate - agora, c = $('.tempo');
  if (c) {
    const s = Math.max(0, Math.ceil(resta / 1000)), t = falta > 0 ? String(Math.min(3, Math.ceil(falta / 1000))) : `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
    const b = $('b', c), p = $('span', c), q = falta > 0 ? 'Preparem-se' : resta > 0 ? 'Valendo!' : 'Tempo esgotado';
    if (b.textContent !== t) b.textContent = t; if (p.textContent !== q) p.textContent = q;
    c.classList.toggle('zero', resta <= 0); $('i', c).style.setProperty('--v', falta > 0 ? 1 : Math.max(0, resta / (e.ate - e.ini)));
    document.body.classList.toggle('contagem', falta > 0); for (const x of tela.querySelectorAll('[data-a=acertaram]')) x.disabled = falta > 0;
  }
  const k = `${R.chaveDaRodada(e)}.${e.t}`; if (resta <= 0 && resta > -4000 && soou !== k) { soou = k; alarme(); }
}
setInterval(andarTempo, 100);

// ---------- desenho ----------
const posto = new WeakMap(); // o que foi posto em cada pedaço, para não mexer no que a pessoa está segurando
/** Troca a tela. Se é a mesma tela, mexe só nos pedaços que mudaram, para nada piscar nem se perder sob o dedo. */
function por(qual, html) {
  if (html === ultimaTela && qual === qualTela) return;
  if (qual === qualTela) {
    const novo = document.createElement('template'); novo.innerHTML = html;
    const a = [...tela.querySelectorAll('[data-v]')], b = [...novo.content.querySelectorAll('[data-v]')];
    if (a.length && a.length === b.length && a.every((x, i) => x.dataset.v === b[i].dataset.v)) { a.forEach((x, i) => { const t = b[i].innerHTML; if (posto.get(x) !== t) { x.innerHTML = t; posto.set(x, t); } }); ultimaTela = html; return; }
  }
  const y = qual === qualTela ? scrollY : 0; ultimaTela = html; qualTela = qual; tela.innerHTML = html; scrollTo(0, y);
  for (const x of tela.querySelectorAll('[data-v]')) posto.set(x, x.innerHTML);
}
function desenhar() {
  if (!sala) return;
  const e = estado;
  if (!e || e.fase === 'sala') return mostrarSala();
  if (e.fase === 'fim') return mostrarFim();
  const k = `${R.chaveDaRodada(e)}.${e.t}`, t = minhaEquipe(), i = e.vez;
  if (e.passo === 'resumo') return mesa(`resumo.${k}`, resumo());
  if (t !== e.t) return mesa(`assiste.${k}.${e.passo}`, assiste(t));
  const minha = i !== null && e.cartas[i].l === eu();
  if (minha && !palavraDa(i)) return mesa(`busca.${k}`, '<div class="meio"><p class="diz1">Buscando sua palavra</p></div>');
  if (e.passo === 'escolher') return minha ? mesa(`vou.${k}`, vou(i)) : i === null ? mesa(`escolher.${k}`, escolher(t)) : mesa(`alguem.${k}.${i}`, alguemVai(t, i));
  if (e.passo === 'correndo') return minha ? mesa(`comunica.${k}.${i}`, comunica(i)) : i === null ? mesa(`quem.${k}.${e.fez[t].length}`, quemVai(t)) : mesa(`adivinha.${k}.${i}`, adivinha(t, i));
  return minha ? mesa(`pistas.${k}`, pistasSabio(i)) : mesa(`pistasEq.${k}`, pistasEquipe(t, i));
}
/** O placar: quantos pedaços do sonho cada equipe já descobriu. */
const placarTopo = () => [0, 1].map((t) => { const n = R.achadas(estado, t).length; return `<span class="e${t}" aria-label="Equipe ${R.EQUIPES[t]}: ${n} de ${estado.n} pedaços">${n}<small>/${estado.n}</small></span>`; }).join('');
/** Toda tela da partida tem, no alto, a frase do sonho da equipe que está jogando. No resumo, as duas frases vêm no corpo. */
function mesa(qual, corpo) {
  const e = estado, t = minhaEquipe();
  document.title = 'Sábios da Babilônia';
  por(qual, `<div class="mesa ${t >= 0 ? `e${t}` : ''} ${/^(vou|comunica|pistas)\./.test(qual) ? 'sabio' : ''}"><div class="topo"><button type="button" class="menu" data-a="menu" aria-label="Sala ${sala.codigo}, abrir o menu">Sala ${sala.codigo}</button><div class="pontos" data-v="placar">${placarTopo()}</div><botao-conversa></botao-conversa></div>${e.passo === 'resumo' ? '' : sonhoDe(e.t, `O sonho da ${e.t === t ? 'sua equipe' : equipe(e.t)}`)}<div class="corpo">${corpo}</div></div>`);
}
const cabeca = () => { const m = R.modalidade(estado.mod); return `<div class="modo">${glifo(m.id)}<h2>${m.nome}</h2><small>${m.nivel}, ${m.id === 'pistas' ? 'sem tempo' : `${R.segundosDe(m.id)} segundos`}</small></div>`; };
const relogio = () => `<div class="tempo e${estado.t}" role="timer"><span>Preparem-se</span><b>3</b><i></i></div>`;
const placa = (i, rotulo = 'Sua palavra') => { const f = R.fragmento(palavraDa(i)); return `<div class="placa"><small>${rotulo}: ${R.categoria(f.cat).um}</small><strong>${esc(f.texto)}</strong></div>`; };
/** A frase do sonho: as palavras descobertas entram no lugar, e as lacunas mostram a categoria que falta. */
const frase = (t, resto) => R.montarSonho(estado, t, resto).map((x) => (typeof x === 'string' ? esc(x) : x.w ? `<mark class="${x.achou ? '' : 'falta'}">${texto(x.w)}</mark>` : `<span class="vaga">${marca(x.cat)}${R.categoria(x.cat).nome}</span>`)).join('');
const sonhoDe = (t, titulo) => `<section class="res curto e${t}" data-v="sonho${t}"><h3>${titulo}</h3><p class="sonho">${frase(t)}</p></section>`;
/** Avisa quem está sem conexão e deixa a equipe ficar com o pedaço da pessoa, com outra palavra. */
function caidos(t) {
  const vistos = new Set();
  return R.orfas(estado, t, online).filter((c) => !vistos.has(c.l) && vistos.add(c.l)).map((c) => `<p class="espera">${nome(c.l)} está sem conexão. Se não voltar, alguém pode ficar com o pedaço, com outra palavra.</p>${bt(`Ficar com o pedaço de ${nome(c.l)}`, 'herdar', 'leve', `data-i="${c.i}"`)}`).join('');
}
/** O que está em jogo para a equipe que joga por último na rodada. */
const emJogo = () => `<div data-v="jogo">${placarDaVez()}</div>`;
function placarDaVez() {
  const e = estado, a = e.abre; if (e.t === a) return '';
  if (e.empate) return `<p class="placar">${e.marca ? `A ${equipe(a)} acertou em ${segundos(e.marca)}. A ${equipe(e.t)} vence se acertar em menos tempo.` : `A ${equipe(a)} não acertou. Se a ${equipe(e.t)} acertar, vence.`}</p>`;
  const f = e.n - R.achadas(e, e.t).length;
  return R.achadas(e, a).length === e.n ? `<p class="placar">A ${equipe(a)} completou o sonho! A ${equipe(e.t)} precisa de ${f === 1 ? 'mais uma palavra' : `mais ${f} palavras`} nesta vez para empatar.</p>` : '';
}
const segundos = (ms) => `${(ms / 1000).toFixed(1).replace('.', ',')} segundos`;
/** As minhas palavras, escondidas até segurar o dedo, com o botão de assumir a vez. */
function minhasCartas(t, soVer = false) {
  const e = estado, l = R.cartasDe(e, eu());
  if (soVer && (e.empate || !l.length)) return '';
  if (e.empate) return bt('Eu vou', 'vou', '', 'data-i="-1"');
  if (!l.length) { const quem = [...new Set(R.doSonho(e, t).filter(R.valendo).map((c) => c.l))].filter(online).map(nome); return `<p class="diz1">${R.doSonho(e, t).filter((c) => c.l === eu()).length > 1 ? 'Suas palavras já foram descobertas' : 'Sua palavra já foi descoberta'}. ${quem.length ? `Ainda ${quem.length > 1 ? 'podem' : 'pode'} ir: <b>${juntar(quem)}</b>.` : ''}</p>`; }
  return l.map((c, k) => `<div class="cofre"><p class="visor">${l.length > 1 ? `Sua palavra ${k + 1}` : 'Sua palavra'} aparece aqui</p><button type="button" class="ver" data-ver="${c.i}">Segure aqui para ver</button></div>${soVer ? '' : bt(l.length > 1 ? `Eu vou com a palavra ${k + 1}` : 'Eu vou', 'vou', '', `data-i="${c.i}"`)}`).join('');
}
const avisoDe = (m) => (m.aviso ? `<p class="cuidado">${m.aviso}</p>` : '');
const regras2 = () => { const m = R.modalidade(estado.mod); return `<div class="regra"><p><b>Quem comunica:</b> ${m.sabio}</p><p><b>A equipe:</b> ${m.equipe}</p>${avisoDe(m)}${m.papel ? '<p><b>Separem papel e caneta.</b></p>' : ''}</div>`; };

const vezDe = (t) => `<h2 class="vez e${t}">${estado.empate ? 'Desempate: é a vez' : 'É a vez'} da ${t === minhaEquipe() ? 'sua equipe' : equipe(t)}</h2>`;

function escolher(t) { return `${vezDe(t)}${emJogo()}${cabeca()}${regras2()}<div data-v="minhas">${minhasCartas(t)}</div><div class="pe" data-v="pe">${caidos(t)}</div>`; }
function vou(i) {
  const m = R.modalidade(estado.mod);
  return `${emJogo()}${cabeca()}${placa(i)}<p class="regra">${m.sabio}</p>${m.papel ? '<p><b>Separe papel e caneta antes de começar.</b></p>' : ''}
    ${estado.empate ? '' : bt('Deixar outra pessoa ir', 'deixar', 'texto')}<div class="pe fixo">${bt('Estou pronto', 'pronto', 'grande')}</div>`;
}
function alguemVai(t, i) { const m = R.modalidade(estado.mod); return `${vezDe(t)}${emJogo()}${cabeca()}<p class="diz1"><b>${nome(estado.cartas[i].l)}</b> vai comunicar.${m.id === 'pistas' ? '' : ' O tempo começa quando estiver tudo pronto.'}</p><p class="regra">${m.equipe}</p>${avisoDe(m)}<div class="pe" data-v="pe">${caidos(t)}</div>`; }
function comunica(i) { const m = R.modalidade(estado.mod); return `${relogio()}${placa(i)}<div class="regra"><p><b>${m.nome}.</b> ${m.sabio}</p></div>${bt('Quebrei uma regra', 'quebrei', 'texto')}<div class="pe fixo">${bt('Acertaram', 'acertaram', 'grande')}</div>`; }
function adivinha(t, i) { const m = R.modalidade(estado.mod); return `${relogio()}<p class="diz1"><b>${nome(estado.cartas[i].l)}</b> está comunicando</p><div class="regra"><p><b>${m.nome}.</b> ${m.equipe}</p>${avisoDe(m)}</div>${emJogo()}<div class="pe" data-v="pe">${caidos(t)}</div>`; }
function quemVai(t) {
  const u = estado.fez[t].at(-1), w = u === undefined ? 0 : estado.cartas[u].w;
  return `${relogio()}${w ? `<p class="diz1">Acertaram <b>${texto(w)}</b>!</p>` : ''}<h2 class="centro">Quem vai agora?</h2><div data-v="minhas">${minhasCartas(t)}</div><div class="pe" data-v="pe">${caidos(t)}</div>`;
}
function pistasSabio(i) { return `${cabeca()}${placa(i)}<p class="regra">${R.modalidade(estado.mod).sabio}</p><div class="pe fixo"><p class="espera">Sua equipe conversa e fala um palpite. Só vale o primeiro.</p><div class="dois">${bt('Erraram', 'erraram', 'leve')}${bt('Acertaram', 'acertaramPista')}</div></div>`; }
function pistasEquipe(t, i) { return `${cabeca()}<p class="diz1"><b>${nome(estado.cartas[i]?.l)}</b> dá as pistas</p><p class="regra">${R.modalidade(estado.mod).equipe} Quando decidirem, falem em voz alta: só vale um, e não dá para corrigir.</p>${emJogo()}<div class="pe" data-v="pe">${caidos(t)}</div>`; }
/** A tela de quem espera: a outra equipe, ou alguém que chegou no meio da partida. */
function assiste(t) {
  const e = estado, i = e.vez, visita = t < 0, quem = i === null ? '' : `<b>${nome(e.cartas[i].l)}</b>`, correndo = e.passo === 'correndo';
  const agora = e.passo === 'escolher' ? (quem ? `${quem} vai comunicar.` : 'A equipe está escolhendo quem vai.') : quem ? `${quem} está comunicando.` : 'A equipe está escolhendo quem continua.';
  const depois = visita ? 'A partida já começou. Você assiste daqui e entra na próxima.' : e.passo !== 'escolher' ? 'Só assistam, sem dar palpites.' : t === e.abre ? (e.parou[t] ? 'A vez da sua equipe acabou por uma regra quebrada.' : '') : 'Depois é a vez da sua equipe, com a mesma modalidade.';
  return `${correndo ? relogio() : vezDe(e.t)}${emJogo()}${correndo ? '' : cabeca()}<p class="diz1" data-v="agora">${agora}</p>${depois ? `<p class="nota centro">${depois}</p>` : ''}
    ${sonhoDe(1 - e.t, `O sonho da ${visita ? equipe(1 - e.t) : 'sua equipe'}`)}${!visita && e.passo === 'escolher' ? `<div data-v="minhas">${minhasCartas(t, true)}</div>` : ''}
    <div class="pe" data-v="pe">${visita ? '' : caidos(t)}</div>`;
}
function resumo() {
  const e = estado, participa = minhaEquipe() >= 0;
  return `<h2 class="centro">${e.empate && !e.cartas.some((c) => c.x) ? 'As duas completaram o sonho!' : e.empate ? 'O empate continua' : `Fim da rodada ${e.rod}`}</h2>
    ${[0, 1].map((t) => { const n = e.fez[t].length, f = e.n - R.achadas(e, t).length, fez = e.empate && e.cartas.some((c) => c.x) ? 'Ninguém acertou o desempate.' : n ? `${n} ${n === 1 ? 'palavra descoberta' : 'palavras descobertas'} nesta rodada.` : e.parou[t] ? 'Parou por quebrar uma regra.' : 'Nenhuma palavra nesta rodada.'; return `<section class="res e${t}"><h3>Equipe ${R.EQUIPES[t]}</h3><p>${fez} ${f ? `${f === 1 ? 'Falta&nbsp;1' : `Faltam&nbsp;${f}`}.` : 'O sonho está completo.'}</p><p class="sonho">${frase(t)}</p></section>`; }).join('')}
    ${e.empate ? '<p class="diz1">Para desempatar, cada equipe recebe mais uma palavra, da mesma categoria. Vence quem acertar em menos tempo.</p>' : ''}
    <div class="pe">${participa ? bt(e.empate ? 'Sortear o desempate' : 'Sortear a próxima modalidade', 'seguir') : ''}</div>`;
}
// ---------- sala de espera ----------
function mostrarSala() {
  const e = R.salaNova(estado), dono = anfitriao(), mando = dono === eu(), g = gente(), n = jogadores.filter(Boolean).length, link = `${location.origin}${location.pathname}#${sala.codigo}`, falta = R.problemaDaSala(e, g), cheia = n >= R.LUGARES;
  const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
  document.title = `Sala ${sala.codigo} | Sábios da Babilônia`;
  const d = R.dividir(e.escolha, g), meu = d.findIndex((x) => x.includes(eu())), fora = jogadores.map((j, i) => (j && !j.online ? nome(i) : '')).filter(Boolean);
  por('sala', `<div class="sala"><botao-conversa class="canto"></botao-conversa><h2>${e.p ? 'Jogar de novo' : cheia ? 'Sala completa' : 'Entrem na sala'}</h2>
    ${cheia ? '' : `<p class="nota">Leiam o QR code com a câmera ou digitem o código no jogo.</p><div class="qr" role="img" aria-label="QR code para entrar na sala">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>`}
    <p class="cod" aria-label="Código da sala: ${[...sala.codigo].join(' ')}">${sala.codigo}</p>
    ${cheia ? '' : bt('Enviar o convite', 'convite', 'leve')}
    <div class="grupos">${d.map((x, t) => `<section class="grupo e${t}"><h3>${R.EQUIPES[t]}</h3><ul>${x.map((l) => `<li>${mando ? `<button type="button" data-a="mover" data-i="${l}" data-t="${1 - t}" aria-label="Passar ${nome(l)} para a ${equipe(1 - t)}">${nome(l)}</button>` : nome(l)}</li>`).join('')}</ul>${meu === t ? '' : bt('Vir para cá', 'mover', 'leve', `data-i="${eu()}" data-t="${t}"`)}</section>`).join('')}</div>
    ${fora.length ? `<p class="nota">Sem conexão, fora da partida: ${juntar(fora)}.</p>` : ''}
    ${mando ? `<p class="nota">Toque em um nome para mudar a pessoa de equipe.</p>${bt('Sortear as equipes', 'sortear', 'leve')}` : ''}
    ${g.length % 2 && !falta ? `<p class="nota">Com uma pessoa a menos, alguém da ${equipe(d[0].length < d[1].length ? 0 : 1)} vai guardar duas palavras.</p>` : ''}
    ${mando ? `${falta ? `<p class="nota" role="status">${falta}</p>` : ''}${bt('Começar', 'comecar', '', falta ? 'disabled' : '')}` : `<p>${dono >= 0 ? `${nome(dono)} vai começar a partida.` : 'Esperando os outros.'}</p>`}
    <div class="par">${bt('Como jogar', 'regras', 'texto')}${bt('Sair da sala', 'desistir', 'texto')}</div></div>`);
}

// ---------- fim ----------
function mostrarFim() {
  const e = estado, v = e.venceu, resto = Object.fromEntries(e.cartas.map((c, i) => [i, c.w || palavraDa(i)])), dono = anfitriao();
  if (aLer(e).length) return por(`abrindo.${e.p}`, '<div class="fim"><h2>Abrindo os sonhos</h2></div>');
  document.title = 'Os sonhos | Sábios da Babilônia';
  const faltou = e.cartas.some((c) => !c.x && !c.w);
  const sonhos = [v, 1 - v].map((t) => `<section class="res e${t}"><h3>O sonho da ${equipe(t)}</h3><p class="sonho">${frase(t, resto)}</p></section>`).join('');
  por(`fim.${e.p}`, `<div class="fim e${v}"><botao-conversa class="canto"></botao-conversa><h2>A ${equipe(v)} venceu${e.empate ? ' no desempate' : ''}!</h2><p class="diz1">Leiam os dois sonhos em voz alta. Algum sábio consegue interpretar?</p>${sonhos}${faltou ? '<p class="legenda"><i></i>Pedaços que ninguém descobriu</p>' : ''}
    <div data-v="pe" style="display:grid;gap:12px"><p class="pergunta">Querem jogar de novo?</p>${dono === eu() ? bt('Jogar de novo', 'deNovo') : `<p class="nota">${nome(dono)} pode abrir a próxima partida, com as mesmas equipes.</p>`}</div>
    <div class="par">${bt('Sair da sala', 'sair', 'texto')}<a class="bt texto" href="../">Outros jogos</a></div></div>`);
}

// ---------- botões ----------
const ACOES = {
  convite: async () => {
    const link = `${location.origin}${location.pathname}#${sala.codigo}`, dados = { title: 'Sábios da Babilônia', text: `Venha jogar Sábios da Babilônia na sala ${sala.codigo}`, url: link };
    try { if (navigator.share) await navigator.share(dados); else { await navigator.clipboard.writeText(link); avisar('Convite copiado.'); } } catch (e) { if (e?.name !== 'AbortError') avisar(link); }
  },
  mover: (b) => { const l = Number(b.dataset.i), t = Number(b.dataset.t), g = gente(); return fazer((e) => { const s = R.salaNova(e); if (e && e.fase !== 'sala') return null; const d = R.dividir(s.escolha, g); s.escolha = Object.fromEntries(d.flatMap((x, i) => x.map((q) => [q, i]))); s.escolha[l] = t; return { estado: s }; }); },
  sortear: () => { const g = gente(); return fazer((e) => (e && e.fase !== 'sala' ? null : { estado: { ...R.salaNova(e), escolha: R.sortearEquipes(g) } })); },
  comecar: () => { const g = gente(); return fazer((e) => (e && e.fase !== 'sala' ? null : R.comecar(e, g))); },
  deNovo: () => fazer((e) => (e?.fase === 'fim' ? { estado: R.salaNova(e) } : null)),
  encerrar: () => { janela.close(); return fazer((e) => (e?.fase === 'jogo' ? { estado: R.salaNova(e) } : null)); },
  vou: (b) => { const i = Number(b.dataset.i); return naRodada((e) => R.assumirVez(e, eu(), i, sala.agora())); },
  deixar: () => naRodada((e) => R.deixarVez(e, eu())),
  pronto: () => naRodada((e) => R.ficarPronto(e, eu(), sala.agora())),
  acertaram: () => { const i = estado.vez, w = palavraDa(i), agora = sala.agora(); return naRodada((e) => (e.vez === i ? R.acertar(e, eu(), w, agora) : null)); },
  quebrei: () => abrirJanela(`<h2 id="tit-janela">Quebrou uma regra?</h2><p>A palavra não vale nesta rodada, e a vez da sua equipe acaba agora.</p>${bt('Sim, encerrar a vez', 'quebreiMesmo')}`, 'Continuar jogando'),
  quebreiMesmo: () => { janela.close(); return naRodada((e) => R.quebrarRegra(e, eu())); },
  acertaramPista: () => { const w = palavraDa(estado.vez); return naRodada((e) => R.julgar(e, eu(), true, w)); },
  erraram: () => naRodada((e) => R.julgar(e, eu(), false, 0)),
  herdar: (b) => { const i = Number(b.dataset.i); return naRodada((e) => R.herdar(e, eu(), i, online)); },
  seguir: () => naRodada((e) => R.novaRodada(e)),
  regras: () => abrirRegras(), menu: () => abrirMenu(), fechar: () => janela.close(), desistir: () => sairDaSala(true), sair: () => sairDaSala(false),
};
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (b && !b.disabled) ACOES[b.dataset.a]?.(b); if (ev.target === janela) janela.close(); });
// segurar para ver a própria palavra: ela aparece acima do botão, para o dedo não cobrir, e some assim que o dedo sai
const cobrir = () => { for (const c of tela.querySelectorAll('.cofre.aberta')) { c.classList.remove('aberta'); $('.visor', c).textContent = c.dataset.antes; } };
const mostrar = (b) => { const w = palavraDa(Number(b.dataset.ver)), c = b.closest('.cofre'), v = $('.visor', c); if (!c.classList.contains('aberta')) c.dataset.antes = v.textContent; c.classList.add('aberta'); v.textContent = w ? R.fragmento(w).texto : 'Buscando'; };
tela.addEventListener('pointerdown', (ev) => { const b = ev.target.closest('.ver'); if (b) mostrar(b); });
for (const t of ['pointerup', 'pointercancel', 'blur']) addEventListener(t, cobrir);
tela.addEventListener('contextmenu', (ev) => { if (ev.target.closest('.ver')) ev.preventDefault(); });
tela.addEventListener('keydown', (ev) => { const b = ev.target.closest?.('.ver'); if (b && (ev.key === ' ' || ev.key === 'Enter')) { ev.preventDefault(); mostrar(b); } });
addEventListener('keyup', cobrir);

function abrirJanela(html, fechar = 'Fechar') { janela.innerHTML = `<div class="dentro">${html}${bt(fechar, 'fechar', 'leve')}</div>`; if (!janela.open) janela.showModal(); janela.scrollTop = 0; }
function abrirMenu() {
  abrirJanela(`<h2 id="tit-janela">Sala ${sala.codigo}</h2>${bt('Enviar o convite', 'convite')}${bt('Como jogar', 'regras', 'leve')}${anfitriao() === eu() ? bt('Encerrar a partida e voltar para a sala', 'encerrar', 'leve') : ''}${bt('Sair da sala', 'sair', 'texto')}`);
}
function abrirRegras() {
  const modos = R.MODALIDADES.map((m) => `<div><dt>${m.nome} (${m.nivel.toLowerCase()})</dt><dd>${m.sabio}${m.aviso ? ` ${m.aviso}` : ''}</dd></div>`).join('');
  abrirJanela(`<h2 id="tit-janela">Como jogar</h2>
    <p>Cada equipe tem um sonho em pedaços. Cada pessoa guarda um pedaço em segredo: um animal, um objeto, um lugar, uma ação, um personagem ou uma característica. Vence a equipe que descobrir todos os seus antes da outra.</p>
    <h3>A rodada</h3><ul><li>O jogo sorteia uma modalidade. As duas equipes jogam com ela, uma de cada vez, e alternam quem começa.</li><li>A equipe da vez escolhe quem vai comunicar. Quando a pessoa está pronta, a equipe tem ${R.SEGUNDOS} segundos, ou ${R.segundosDe('desenho')} no Desenho. A outra só assiste.</li><li>A equipe acertou? Quem comunica toca em “Acertaram”, e outra pessoa assume com o tempo que sobrou.</li><li>Não dá para pular: a pessoa fica até a equipe acertar ou o tempo acabar.</li><li>A palavra que ninguém acertou volta em outra rodada.</li></ul>
    <h3>A frase do sonho</h3><p>Ela fica na tela desde o começo, a mesma para as duas equipes, com lacunas que mostram o que falta. Cada palavra descoberta entra no lugar.</p>
    <h3>As modalidades</h3><dl>${modos}</dl>
    <h3>Três pistas, um chute</h3><p>Não tem tempo, e cada equipe tenta uma palavra só, com um único palpite.</p><h3>Fim da partida</h3><p>A rodada sempre se completa: se a primeira equipe terminar o sonho, a outra ainda joga. Se as duas completarem, cada uma recebe uma palavra de desempate, e vence quem acertar em menos tempo.</p>
    <h3>O que vale</h3><ul><li>Artigo, plural e feminino não importam, e um sinônimo claro vale.</li><li>Em expressões, é preciso a ideia inteira: “bigode” não basta para “um bigode enrolado”.</li><li>Não valem partes da palavra, soletrar, traduzir, rimar com ela nem usar códigos combinados.</li><li>Quem quebra a regra toca em “Quebrei uma regra”, e a vez da equipe acaba.</li></ul>
    <h3>Equipes</h3><p>De 2 a 6 pessoas em cada uma. Se uma tiver uma pessoa a menos, alguém dela guarda duas palavras.</p>`);
}

async function manterAcesa() { try { await navigator.wakeLock?.request('screen'); } catch { /* aparelho sem suporte */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && sala) { manterAcesa(); conduzir(); if (audio) liberarSom(); } });

// ---------- começo ----------
async function iniciar() {
  const codigo = limparCodigo(location.hash.slice(1));
  if (codigo.length < 4) return mostrarInicio();
  tela.innerHTML = `<div class="sala"><h2>Procurando a sala</h2><p class="cod">${esc(codigo)}</p></div>`;
  try {
    const s = await salas(), c = await s.consultar(codigo);
    if (c.existe && c.meuLugar !== null) return entrarNaSala(await s.entrar(codigo, 'x'));
    if (c.existe && !c.cheia) return mostrarInicio({ convite: { codigo, nomes: c.nomes } });
    limparEndereco(); mostrarInicio({ falha: c.existe ? 'Essa sala já está completa.' : `Não existe uma sala com o código ${codigo}.` });
  } catch (e) { mostrarInicio({ convite: { codigo, nomes: [] }, falha: mensagem(e) }); }
}
addEventListener('hashchange', () => { const c = limparCodigo(location.hash.slice(1)); if (c && c !== sala?.codigo) location.reload(); });
iniciar();
