// Telas de O Sonho do Rei. As regras ficam em regras.js, a comparação de palavras em texto.js e as salas em ../comum/salas.js.
import { conectar, limparCodigo, limparNome } from '../comum/salas.js';
import { firebaseConfig } from '../comum/firebase-config.js';
import { qrcode } from '../comum/qrcode.js';
import { ligarConversa, desligarConversa } from '../comum/conversa.js';
import * as R from './regras.js';
import { problemaDaDica, reconhece } from './texto.js';
import { cena, estatua, SIMBOLOS } from './arte.js';

const $ = (s, raiz = document) => raiz.querySelector(s);
const tela = $('#tela'), janela = $('#janela');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const guarda = {
  ler: (k) => { try { return localStorage.getItem(`sonho.${k}`) || ''; } catch { return ''; } },
  por: (k, v) => { try { v ? localStorage.setItem(`sonho.${k}`, v) : localStorage.removeItem(`sonho.${k}`); } catch { /* navegador sem armazenamento */ } },
};

let conexao = null, sala = null, jogadores = [], avisos = [], estado = null, conectado = false, ocupado = false, ultimaTela = '', qualTela = '', fila = Promise.resolve();
const segredos = new Map(), vistas = new Map();   // o que este celular recebeu: a palavra (quem dá dicas) ou as dicas que sobraram (quem adivinha)
const rascunho = { k: '', d: ['', ''], editando: false, pal: '', erro: '', explica: false }; // o que estou escrevendo nesta rodada

const salas = () => (conexao ||= conectar({ config: firebaseConfig, jogo: 'sonho', lugares: R.LUGARES }).catch((e) => { conexao = null; throw e; }));
let tAviso;
function avisar(texto) { const a = $('#aviso'); a.textContent = texto; a.classList.add('vis'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('vis'), 3600); }
const mensagem = (e) => (e?.tipo || e instanceof R.JogadaInvalida ? e.message : 'Algo deu errado. Tente de novo.');
const eu = () => sala.lugar;
const online = (l) => !!jogadores[l]?.online;
const nome = (l) => esc(jogadores[l]?.nome || 'Alguém');
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const n1 = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const vibrar = () => { try { navigator.vibrate?.(60); } catch { /* sem vibração */ } };
const anfitriao = () => { const o = jogadores.findIndex((j) => j?.online); return o >= 0 ? o : jogadores.findIndex(Boolean); };
const gente = () => jogadores.map((j, i) => (j?.online ? i : -1)).filter((i) => i >= 0);
const bt = (texto, a, cls = '', extra = '') => `<button type="button" class="bt ${cls}" data-a="${a}" ${extra}>${texto}</button>`;
const chip = (texto, a, i, on, mando = true) => `<button type="button" class="chip" data-a="${a}" data-i="${i}" aria-pressed="${on}" ${mando ? '' : 'disabled'}>${texto}</button>`;
const duelo = () => estado.modo === 'duelo';
const doGrupo = (t) => `os ${R.GRUPOS[t]}`;

// ---------- abertura ----------
const CONTO = `<div class="conto"><p class="diz">Leia em voz alta para o grupo:</p><p>Uma noite, Nabucodonosor teve um sonho e perdeu o sono.</p><p>Chamou os sábios da Babilônia e fez um pedido que nenhum rei tinha feito. Não bastava explicar o sonho: eles tinham de contar o que o rei havia sonhado.</p><p>Os sábios disseram que isso era impossível. Daniel pediu tempo e orou com seus amigos. Naquela noite, Deus lhe revelou o mistério.</p><p>Nesta mesa, cada palavra é um sonho, e uma pessoa precisa descobrir qual é. As outras podem ajudar com uma palavra só. Mas, se duas pessoas derem a mesma dica, as duas dicas somem.</p><p class="ref">Daniel 2:1–19</p></div>`;
function mostrarInicio({ convite = null, falha = '' } = {}) {
  document.title = 'O Sonho do Rei'; ultimaTela = ''; qualTela = 'inicio';
  const antiga = guarda.ler('sala'), quem = convite?.nomes?.find(Boolean);
  tela.innerHTML = `<div class="capa">${cena()}<form class="painel" novalidate>
    <h1>O Sonho do Rei</h1>
    <p class="sub">${convite ? `${esc(quem || 'Alguém')} convidou você para a sala ${esc(convite.codigo)}` : 'Uma pessoa adivinha, e as outras ajudam com uma palavra só. De 3 a 14 jogadores, cada um no seu celular.'}</p>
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
  sala = nova; estado = null; ultimaTela = ''; qualTela = ''; segredos.clear(); vistas.clear(); rascunho.k = '';
  guarda.por('sala', sala.codigo); history.replaceState(null, '', `#${sala.codigo}`);
  sala.aoMudar((n) => { fila = fila.then(() => atualizar(n)).catch((e) => { console.error(e); avisar(mensagem(e)); }); });
  ligarConversa(sala); manterAcesa();
}
async function sairDaSala(liberar) {
  if (estado?.fase === 'jogo' && R.timeDe(estado, eu()) < 0) liberar = true; // quem só assistia devolve o lugar
  const s = sala; sala = null; estado = null; clearTimeout(tConduzir); desligarConversa(); limparEndereco(); if (liberar) guarda.por('sala', ''); janela.close(); mostrarInicio();
  try { await (liberar ? s.desistir() : s.sair()); } catch { /* sem rede */ }
}

// ---------- chegada de novidades ----------
const meuT = (e = estado) => (e?.passo === 'rodada' || e?.passo === 'resultado' ? e.r.g.findIndex((g) => g.adv === eu() || g.d.includes(eu())) : -1);
const segredo = () => segredos.get(estado?.r?.pilha);
async function atualizar({ jogadores: js, individuais, estado: e, conectado: c }) {
  if (!sala) return;
  const minha = sala; jogadores = js; avisos = individuais; conectado = c; document.body.dataset.rede = c ? 'ok' : 'fora';
  if (e?.passo === 'rodada') {
    const g = e.r.g[meuT(e)];
    if (g?.d.includes(eu()) && !segredos.has(e.r.pilha)) segredos.set(e.r.pilha, R.lerSegredo(await sala.ler(e.r.pilha, eu())));
    if (g?.adv === eu() && g.et === 'palpite' && !vistas.has(g.v)) vistas.set(g.v, await Promise.all(Array.from({ length: g.n }, (_, i) => sala.ler(g.v, i))));
    if (sala !== minha) return;
    const k = R.chaveDaRodada(e);
    if (rascunho.k !== k) { Object.assign(rascunho, { k, d: ['', ''], editando: false, pal: '', erro: '', explica: false }); if (g) { scrollTo(0, 0); vibrar(); } }
  }
  if (e?.fase !== estado?.fase) janela.close();
  estado = e; desenhar(); conduzir(); document.body.dataset.passo = e ? `${e.fase}.${e.passo || ''}.${e.rod ?? ''}` : 'sala';
}
/** Publica uma jogada. Se a mesa mudou no meio do caminho, refaz sobre a mesa nova. */
async function fazer(fn) {
  if (ocupado || !sala) return false;
  ocupado = true;
  try { return await sala.mudar((e) => fn(e)); }
  catch (e) { avisar(mensagem(e)); if (!(e instanceof R.JogadaInvalida) && !e?.tipo) console.error(e); return false; }
  finally { ocupado = false; }
}

// ---------- o que a partida faz sozinha ----------
// Qualquer celular de quem dá dicas pode levar a partida adiante. O primeiro da lista age na hora; os outros só se ele não agir.
let tConduzir = 0, conduzindo = false;
const visao = () => ({ avisos, agora: sala.agora(), seg: segredo() });
function proximoPasso(e) {
  if (e?.fase !== 'jogo') return null;
  if (e.passo === 'sortear') {
    const r = R.novaRodada(structuredClone(e), online), advs = r.estado.r.g.map((g) => g.adv), quem = e.times.flat().filter((l) => online(l) && !advs.includes(l)), i = quem.indexOf(eu());
    return { espera: i >= 0 ? i * 1500 : 9000 + eu() * 500, fn: (x) => (x?.p === e.p && x.passo === 'sortear' && x.rod === e.rod ? R.novaRodada(x, online) : null) };
  }
  if (e.passo !== 'rodada' || !segredo()) return null;
  const t = meuT(e), g = e.r.g[t]; if (t < 0 || !g.d.includes(eu())) return null;
  if (!R.adiantar(structuredClone(e), t, visao())) return null;
  const k = R.chaveDaRodada(e), quem = g.d.filter(online);
  return { espera: Math.max(0, quem.indexOf(eu())) * 1500, fn: (x) => (x?.passo === 'rodada' && R.chaveDaRodada(x) === k ? R.adiantar(x, t, visao()) : null) };
}
function conduzir() {
  clearTimeout(tConduzir);
  if (!sala || !conectado || conduzindo) return;
  const p = proximoPasso(estado); if (!p) return;
  tConduzir = setTimeout(async () => {
    if (!sala) return;
    conduzindo = true;
    try { await sala.mudar(p.fn); } catch (e) { if (!e?.tipo) console.error(e); }
    conduzindo = false; tConduzir = setTimeout(conduzir, 700);
  }, p.espera);
}
/** O relógio de 15 segundos do grupo que ainda escreve. No zero, o que já estiver escrito vale. */
setInterval(() => {
  if (!sala || estado?.passo !== 'rodada' || !estado.r.limite) return;
  const resta = estado.r.limite - sala.agora(), r = $('#relogio');
  if (r) { r.firstElementChild.textContent = resta > 0 ? `${Math.ceil(resta / 1000)} segundos` : 'Tempo esgotado'; r.lastElementChild.style.setProperty('--v', Math.max(0, Math.min(1, resta / (R.SEGUNDOS * 1000)))); }
  if (resta > 0) return;
  const g = estado.r.g[meuT()];
  if (g?.et === 'escrever' && g.d.includes(eu()) && segredo() && !R.lerAviso(estado, avisos[eu()]) && !enviando) enviarDicas(true);
  if (resta < -R.FOLGA && !conduzindo) conduzir();
}, 250);

// ---------- desenho ----------
/** Troca a tela. Se é a mesma tela, mexe só nos pedaços que mudaram, para o teclado não fechar enquanto alguém escreve. */
function por(qual, html) {
  if (html === ultimaTela && qual === qualTela) return;
  if (qual === qualTela) {
    const novo = document.createElement('template'); novo.innerHTML = html;
    const a = [...tela.querySelectorAll('[data-v]')], b = [...novo.content.querySelectorAll('[data-v]')];
    if (a.length && a.length === b.length && a.every((x, i) => x.dataset.v === b[i].dataset.v)) { a.forEach((x, i) => { if (x.innerHTML !== b[i].innerHTML) x.innerHTML = b[i].innerHTML; }); ultimaTela = html; return; }
  }
  const y = qual === qualTela ? scrollY : 0; ultimaTela = html; qualTela = qual; tela.innerHTML = html; scrollTo(0, y);
}
function desenhar() {
  if (!sala) return;
  const e = estado;
  if (!e || e.fase === 'sala') return mostrarSala();
  if (e.fase === 'fim') return mostrarFim();
  const k = `${R.chaveDaRodada(e)}`, t = meuT();
  if (e.passo === 'resultado') return mesa(`resultado.${k}`, resultado());
  if (R.timeDe(e, eu()) < 0) return mesa(`visita.${k}.${e.fila.includes(eu())}`, visita());
  if (e.passo === 'sortear') return mesa('sortear', `<div class="meio">${estatuaDe(R.timeDe(e, eu()))}<p class="diz1">Escolhendo a próxima palavra</p></div>`);
  if (t < 0) return mesa(`fora.${k}`, `<div class="meio">${estatuaDe(R.timeDe(e, eu()))}<h2>Você volta na próxima palavra</h2><p class="nota">Seu celular estava sem conexão quando esta palavra começou.</p></div>`);
  const g = e.r.g[t], adv = g.adv === eu();
  if (!adv && !segredo()) return mesa(`espera.${k}`, '<div class="meio"><p class="diz1">Buscando a palavra</p></div>');
  if (g.et === 'fim') return mesa(`acabou.${k}`, acabou(g, t));
  if (adv) return g.et === 'palpite' ? mesa(`palpite.${k}`, palpite(g)) : mesa(`aguarde.${k}.${g.et === 'julgar'}`, aguarde(g, t));
  if (g.et === 'escrever') { const foi = R.lerAviso(e, avisos[eu()]) && !rascunho.editando; return mesa(`${foi ? 'enviada' : 'escrever'}.${k}`, foi ? enviada(g, t) : escrever(g, t)); }
  if (g.et === 'conferir') return mesa(`conferir.${k}`, conferir(g, t));
  if (g.et === 'palpite') return mesa(`assistir.${k}`, assistir(g));
  return mesa(`julgar.${k}`, julgar(g));
}
function mesa(qual, corpo) {
  const e = estado, rod = Math.max(1, e.rod + (e.passo === 'sortear' ? 1 : 0));
  document.title = 'O Sonho do Rei';
  const conta = duelo() ? `<span class="pt g0" aria-label="Leões: ${e.pts[0]}">${SIMBOLOS[0]}${e.pts[0]}</span><span><span class="pal">Palavra<br></span>${rod} de ${R.TOTAL}</span><span class="pt g1" aria-label="Touros: ${e.pts[1]}">${e.pts[1]}${SIMBOLOS[1]}</span>`
    : `<span>${n1(e.pts[0], 'acerto', 'acertos')}</span><span>${e.restam ? `${e.restam} no monte` : 'última palavra'}</span>`;
  por(qual, `<div class="mesa"><div class="topo"><button type="button" class="menu" data-a="menu" aria-label="Sala ${sala.codigo}, abrir o menu"><span>Sala </span>${sala.codigo}</button><div class="conta" data-v="conta">${conta}</div><botao-conversa></botao-conversa></div><div class="corpo">${corpo}</div></div>`);
}
const estatuaDe = (t, cls = '', nova = 0) => estatua(Math.min(13, estado.pts[duelo() ? t : 0]), { nova, rotulo: `Estátua com ${Math.min(13, estado.pts[duelo() ? t : 0])} de 13 peças` }).replace('class="estatua"', `class="estatua ${cls}"`);
const placa = (w) => `<div class="placa">${esc(w.palavra)}</div>`;
const explicacao = (w) => `<div class="explica">${esc(w.dica)}${w.ref ? `<span>${esc(w.ref)}</span>` : ''}</div>`;
/** Quem ainda falta, com a saída para quem perdeu a conexão. */
function quemFalta(t) {
  const f = R.faltam(estado, t, avisos), g = estado.r.g[t], fez = g.et === 'conferir' ? 'conferindo' : 'escrevendo';
  if (!f.length) return '<p class="espera">Todos prontos.</p>';
  const caiu = f.filter((l) => !online(l));
  return `<p class="espera">Ainda ${fez}: ${juntar(f.map((l) => (l === eu() ? 'você' : nome(l))))}.</p>${caiu.map((l) => `<p class="espera">${nome(l)} está sem conexão.</p>${bt(`Seguir sem ${nome(l)}`, 'sem', 'leve', `data-i="${l}"`)}`).join('')}`;
}
function rival(t) {
  if (!duelo() || !estado.r.limite || estado.r.g[t].et !== 'escrever') return '';
  return `<div class="relogio" id="relogio"><span>${R.SEGUNDOS} segundos</span><i></i></div><p class="espera">Os ${R.GRUPOS[1 - t]} já terminaram as dicas. No fim do tempo, vale o que estiver escrito.</p>`;
}
const podeTrocar = () => !estado.r.limite && estado.r.g.every((g) => g.et === 'escrever' && g.d.every((l) => !R.lerAviso(estado, avisos[l])));

function escrever(g, t) {
  const w = R.palavra(segredo().id), q = R.cota(estado, t);
  const campo = (i) => `<div class="campo"><label for="d${i}">${q > 1 ? (i ? 'Sua segunda dica' : 'Sua primeira dica') : 'Sua dica, em uma palavra'}</label><input id="d${i}" data-d="${i}" maxlength="24" autocomplete="off" autocapitalize="off" spellcheck="true" enterkeyhint="${i + 1 < q ? 'next' : 'send'}" value="${esc(rascunho.d[i])}"></div>`;
  return `<p class="diz1">Ajude <b>${nome(g.adv)}</b> a descobrir</p>${placa(w)}<div data-v="explica">${rascunho.explica ? explicacao(w) : ''}</div>
    <div data-v="ajuda"><div class="dois">${bt(rascunho.explica ? 'Esconder explicação' : 'Explicação', 'explica', 'leve')}${bt('Trocar palavra', 'trocar', 'leve', podeTrocar() ? '' : 'disabled')}</div></div>
    <form class="dica" novalidate>${Array.from({ length: q }, (_, i) => campo(i)).join('')}<p class="falha" role="alert" data-v="erro">${esc(rascunho.erro)}</p><button class="bt">${q > 1 ? 'Confirmar as duas dicas' : 'Confirmar a dica'}</button></form>
    <div data-v="rival">${rival(t)}</div><div class="pe" data-v="falta">${quemFalta(t)}</div>`;
}
const minhasDicas = () => { const a = R.lerAviso(estado, avisos[eu()]), s = segredo(); return (a?.d || []).map((c, i) => R.abrirDica(c, eu(), i, s.chave)); };
function enviada(g, t) {
  const m = minhasDicas();
  return `<p class="diz1">Ajude <b>${nome(g.adv)}</b> a descobrir</p>${placa(R.palavra(segredo().id))}<div class="meio"><p class="diz1">${m.length ? (m.length > 1 ? 'Suas dicas' : 'Sua dica') : 'Você ficou sem dica nesta palavra'}</p><ul class="dicas">${m.map((d) => `<li class="lasca">${esc(d)}</li>`).join('')}</ul></div>
    <div data-v="rival">${rival(t)}</div><div class="pe" data-v="falta">${quemFalta(t)}${bt(m.length > 1 ? 'Mudar minhas dicas' : m.length ? 'Mudar minha dica' : 'Escrever uma dica', 'mudar', 'texto')}</div>`;
}
const MOTIVO = ['', 'igual a outra', 'parecida com outra', 'cortada pelo grupo'];
const abertas = (g) => { const s = segredo(); return (g.dicas || []).map(([q, i, c, x]) => ({ q, x, t: R.abrirDica(c, q, i, s.chave) })); };
function conferir(g, t) {
  const w = R.palavra(segredo().id), ok = !!R.lerAviso(estado, avisos[eu()])?.ok, sem = estado.r.sem.includes(eu());
  return `<h2>Confiram as dicas</h2><p class="nota">Toque para cortar uma dica inventada, parecida com outra ou da família de “${esc(w.palavra)}”. ${nome(g.adv)} só vê as que ficarem.</p>
    <ul class="dicas" data-v="lista">${abertas(g).map((d, k) => `<li><button type="button" class="linha ${d.x ? 'fora' : ''}" data-a="marcar" data-i="${k}" ${d.x === 1 ? 'disabled' : ''} aria-pressed="${!!d.x}"><span class="t">${d.x ? `<s>${esc(d.t)}</s>` : esc(d.t)}</span><small>${d.q === eu() ? 'sua' : nome(d.q)}${d.x ? `<br>${MOTIVO[d.x]}${d.x > 1 ? ', toque para devolver' : ''}` : ''}</small></button></li>`).join('')}</ul>
    <div class="pe" data-v="falta">${ok || sem ? quemFalta(t) : `${bt('Tudo certo', 'certo')}`}</div>`;
}
function aguarde(g, t) {
  if (g.et === 'julgar') return `<div class="meio"><p class="diz1">Seu palpite</p><p class="lasca">${esc(g.pal)}</p><p class="nota">Conferindo com quem deu as dicas.</p></div>`;
  const f = R.faltam(estado, t, avisos), total = g.d.length;
  return `<div class="meio"><div data-v="est">${estatuaDe(t)}</div><h2>Desta vez, você adivinha</h2><p class="nota">Não olhe os outros celulares.</p></div><div class="pe" data-v="falta">${g.et === 'escrever' ? `<p class="espera">${total - f.length} de ${total} já escreveram.</p>${rival(t)}` : '<p class="espera">O grupo está conferindo as dicas.</p>'}${f.filter((l) => !online(l)).map((l) => `<p class="espera">${nome(l)} está sem conexão.</p>${bt(`Seguir sem ${nome(l)}`, 'sem', 'leve', `data-i="${l}"`)}`).join('')}</div>`;
}
const cortadas = (g) => { const n = (g.dicas || []).length - g.n; return n ? `${n1(n, 'dica foi cortada', 'dicas foram cortadas')}.` : 'Nenhuma dica foi cortada.'; };
function palpite(g) {
  const l = vistas.get(g.v) || [];
  return `<h2 class="diz1">Qual é a palavra?</h2><ul class="dicas">${l.map((d) => `<li class="lasca">${esc(d)}</li>`).join('')}</ul><p class="espera">${cortadas(g)}</p>
    <form class="dica" novalidate><div class="campo"><label for="pal">Seu palpite</label><input id="pal" maxlength="40" autocomplete="off" autocapitalize="sentences" spellcheck="true" enterkeyhint="send" value="${esc(rascunho.pal)}"></div><p class="falha" role="alert" data-v="erro">${esc(rascunho.erro)}</p><button class="bt">Dar meu palpite</button></form>
    <div class="pe">${bt('Pular esta palavra', 'pular', 'leve')}<p class="espera">${duelo() ? 'Errar dá 1 ponto aos rivais. Pular não muda o placar.' : estado.restam ? 'Errar gasta também a próxima palavra. Pular gasta só esta.' : 'Última palavra: errar tira um acerto. Pular não muda nada.'}</p></div>`;
}
function assistir(g) {
  const w = R.palavra(segredo().id);
  return `${placa(w)}<div class="meio"><p class="diz1"><b>${nome(g.adv)}</b> está vendo estas dicas</p><ul class="dicas">${abertas(g).filter((d) => !d.x).map((d) => `<li class="lasca">${esc(d.t)}</li>`).join('')}</ul></div><div class="pe" data-v="falta"><p class="espera">${cortadas(g)} Não deem mais nenhuma pista.</p>${online(g.adv) ? '' : `<p class="espera">${nome(g.adv)} está sem conexão.</p>${bt(`Pular a vez de ${nome(g.adv)}`, 'sem', 'leve', `data-i="${g.adv}"`)}`}</div>`;
}
function julgar(g) {
  const w = R.palavra(segredo().id), sabe = reconhece(g.pal, w, R.TODAS);
  return `${placa(w)}<div class="meio"><p class="diz1"><b>${nome(g.adv)}</b> respondeu</p><p class="lasca">${esc(g.pal)}</p>${sabe ? '' : '<p class="nota">O app não reconheceu este palpite. Ele vale como resposta certa?</p>'}</div>${sabe ? '' : `<div class="pe"><div class="dois">${bt('Não valeu', 'naoValeu', 'leve')}${bt('Valeu', 'valeu')}</div></div>`}`;
}
const acabou = (g, t) => `<div class="meio">${estatuaDe(t)}<h2>${duelo() ? 'Guardem segredo' : 'Pronto'}</h2><p class="nota">${duelo() ? `Os ${R.GRUPOS[1 - t]} ainda estão jogando a mesma palavra. O resultado dos dois grupos aparece junto.` : 'O resultado já vai aparecer.'}</p></div>`;
function visita() {
  const e = estado, na = e.fila.includes(eu());
  return `<div class="meio">${estatuaDe(0)}<h2>A partida já começou</h2><p class="nota">${na ? 'Você entra quando a próxima palavra começar.' : 'Você pode entrar na próxima palavra ou só assistir.'}</p></div><div class="pe" data-v="fila">${na || e.acabou ? '' : bt('Entrar na próxima palavra', 'fila')}</div>`;
}
const falaDoResultado = (g) => (g.res === 'acerto' ? `<span class="acerto">${nome(g.adv)} acertou</span>` : g.res === 'erro' ? `<span class="erro">${nome(g.adv)} errou</span>` : g.res === 'pulou' ? `<span>${nome(g.adv)} pulou</span>` : `<span>${g.dicas?.length ? 'Nenhuma dica sobrou' : 'Ninguém deu dica a tempo'}</span>`);
const listaDeDicas = (g) => `<ul class="dicas">${(g.dicas || []).map(([q, d, x]) => `<li class="${x ? 'fora' : ''}"><b>${esc(d)}</b><span>${nome(q)}${x ? `, ${MOTIVO[x]}` : ''}</span></li>`).join('')}</ul>`;
function resultado() {
  const e = estado, w = R.palavra(e.r.id), ganhou = (t) => Math.max(0, e.pts[t] - e.antes[t]);
  const botao = `<div class="pe" data-v="pe">${R.timeDe(e, eu()) < 0 && !e.acabou ? (e.fila.includes(eu()) ? '<p class="espera">Você entra na próxima palavra.</p>' : bt('Entrar na próxima palavra', 'fila', 'leve')) : ''}${R.timeDe(e, eu()) >= 0 ? bt(e.acabou ? 'Ver o resultado final' : 'Próxima palavra', 'seguir') : ''}</div>`;
  if (duelo()) return `${placa(w)}${explicacao(w)}${e.r.g.map((g, t) => `<section class="res g${t}"><h3>${SIMBOLOS[t]}<span>${falaDoResultado(g)}</span></h3>${g.res === 'erro' ? `<p>Palpite: <b>${esc(g.pal)}</b>. Um ponto para ${doGrupo(1 - t)}.</p>` : g.res === 'acerto' ? `<p>Um ponto para ${doGrupo(t)}.</p>` : '<p>Sem ponto.</p>'}${listaDeDicas(g)}</section>`).join('')}${botao}`;
  const g = e.r.g[0], pedra = g.res === 'erro' ? (e.r.levou === 1 ? 'O erro levou também a próxima palavra do monte.' : e.r.levou === 2 ? 'O monte acabou, então o erro levou um acerto.' : 'O monte acabou, e não havia acerto para perder.') : g.res === 'acerto' ? 'A estátua ganhou mais uma peça.' : 'Só esta palavra saiu do monte.';
  return `${placa(w)}<div class="cena2">${estatuaDe(0, 'p', ganhou(0))}<div><h2>${falaDoResultado(g)}</h2>${g.res === 'erro' ? `<p>Palpite: <b>${esc(g.pal)}</b></p>` : ''}<p class="nota">${pedra}</p></div></div>${explicacao(w)}<section class="res">${listaDeDicas(g)}</section>${botao}`;
}

// ---------- sala de espera ----------
const NIVEIS = ['Fáceis', 'Médias', 'Difíceis'];
const quais = (e) => { const b = e.estrelas.map((n) => NIVEIS[n - 1].toLowerCase()), l = [...(b.length ? [`Bíblia (${juntar(b)})`] : []), ...R.CATEGORIAS.filter((c) => e.cats.includes(c.chave)).map((c) => c.nome)]; return l.length ? `Palavras: ${l.join(', ')}.` : ''; };
function mostrarSala() {
  const e = R.salaNova(estado), dono = anfitriao(), mando = dono === eu(), g = gente(), n = jogadores.filter(Boolean).length, link = `${location.origin}${location.pathname}#${sala.codigo}`, falta = R.problemaDaSala(e, g), cheia = n >= R.LUGARES;
  const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
  document.title = `Sala ${sala.codigo} | O Sonho do Rei`;
  const modo = (m, titulo, texto) => `<button type="button" class="modo" data-a="modo" data-i="${m}" aria-pressed="${e.modo === m}"><b>${titulo}</b><span>${texto}</span></button>`;
  const lista = `<ul class="gente">${jogadores.map((j, i) => (j ? `<li><b>${nome(i)}</b><span>${i === eu() ? 'você' : j.online ? '' : 'desconectou, fica de fora'}</span></li>` : '')).join('')}</ul>`;
  const grupos = () => { const d = R.dividir(e.escolha, g), meu = d.findIndex((x) => x.includes(eu())); return `<div class="grupos">${d.map((x, t) => `<section class="grupo g${t}"><h3>${SIMBOLOS[t]}${R.GRUPOS[t]}</h3><ul>${x.map((l) => `<li>${mando ? `<button type="button" data-a="mover" data-i="${l}" data-t="${1 - t}" aria-label="Passar ${nome(l)} para ${doGrupo(1 - t)}">${nome(l)}</button>` : nome(l)}</li>`).join('')}</ul>${meu === t ? '' : bt('Vir para cá', 'mover', 'leve', `data-i="${eu()}" data-t="${t}"`)}</section>`).join('')}</div>${mando ? `<p class="nota">Toque em um nome para mudar a pessoa de grupo.</p>${bt('Sortear os grupos', 'sortear', 'leve')}` : ''}`; };
  por('sala', `<div class="sala"><botao-conversa class="canto"></botao-conversa><h2>${e.p ? 'Jogar de novo' : cheia ? 'Sala completa' : 'Entrem na sala'}</h2>
    ${cheia ? '' : `<p class="nota">Leiam o QR code com a câmera ou digitem o código no jogo.</p><div class="qr" role="img" aria-label="QR code para entrar na sala">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>`}
    <p class="cod" aria-label="Código da sala: ${[...sala.codigo].join(' ')}">${sala.codigo}</p>
    ${cheia ? '' : bt('Enviar o convite', 'convite', 'leve')}
    ${mando ? `<div class="opcao"><b>Como vão jogar?</b><div class="modos">${modo('coop', 'Todos juntos', `De ${R.MODOS.coop.min} a ${R.MODOS.coop.max} pessoas. São 13 palavras para montar a estátua inteira.`)}${modo('duelo', 'Dois grupos', `De ${R.MODOS.duelo.min} a ${R.MODOS.duelo.max} pessoas. A mesma palavra para os dois, ao mesmo tempo.`)}</div></div>
      <div class="opcao"><b>Quais palavras?</b><p class="nota">Marquem quantas quiserem. O jogo mistura.</p><h3>Bíblia</h3><div class="chips">${NIVEIS.map((x, i) => chip(`${x} ${'★'.repeat(i + 1)}`, 'nivel', i + 1, e.estrelas.includes(i + 1))).join('')}</div><h3>Outros assuntos</h3><div class="chips pares">${R.CATEGORIAS.map((c) => chip(c.nome, 'cat', c.chave, e.cats.includes(c.chave))).join('')}</div></div>`
      : `<p>${e.modo === 'duelo' ? '<b>Dois grupos</b>: a mesma palavra para os dois, ao mesmo tempo.' : '<b>Todos juntos</b>: 13 palavras para montar a estátua inteira.'}</p><p class="nota">${quais(e)}</p>`}
    ${e.modo === 'duelo' ? grupos() : lista}
    ${mando ? `${falta ? `<p class="nota" role="status">${falta}</p>` : ''}${bt('Começar', 'comecar', '', falta ? 'disabled' : '')}` : `<p>${dono >= 0 ? `${nome(dono)} vai começar a partida.` : 'Esperando os outros.'}</p>`}
    <div class="par">${bt('Como jogar', 'regras', 'texto')}${bt('Sair da sala', 'desistir', 'texto')}</div></div>`);
}

// ---------- fim ----------
const querem = () => `<p class="pergunta">Querem jogar de novo?</p>${anfitriao() === eu() ? bt('Jogar de novo', 'deNovo') : `<p class="nota">${nome(anfitriao())} pode abrir a próxima partida, com as mesmas escolhas.</p>`}`;
const RES = { acerto: 'acertou', erro: 'errou', pulou: 'pulou', semdica: 'sem dica' };
function mostrarFim() {
  const e = estado, lista = `<h3>As palavras</h3><ul class="lista">${e.hist.map((h) => `<li><b>${esc(R.palavra(h.id).palavra)}</b><span>${h.g.map(([a, r], t) => `${duelo() ? `${R.GRUPOS[t]}: ` : ''}${nome(a)} ${RES[r]}`.replace(' sem dica', ', sem dica')).join('<br>')}</span></li>`).join('')}</ul>`;
  document.title = 'Fim da partida | O Sonho do Rei';
  if (duelo()) {
    const v = R.vencedor(e);
    return por(`fim.${e.p}`, `<div class="fim"><botao-conversa class="canto"></botao-conversa><h2>${v < 0 ? 'Empate' : `Os ${R.GRUPOS[v]} venceram`}</h2><div class="duelo">${[0, 1].map((t) => `<div class="g${t}">${estatuaDe(t)}<span class="n">${e.pts[t]}</span><b>${SIMBOLOS[t]}${R.GRUPOS[t]}</b></div>`).join('')}</div>${querem()}${lista}${bt('Sair para o início', 'sair', 'texto')}</div>`);
  }
  const n = e.pts[0], m = R.metal(n);
  por(`fim.${e.p}`, `<div class="fim"><botao-conversa class="canto"></botao-conversa><h2>${n === 13 ? 'A estátua inteira' : n ? m.parte : 'Nenhuma peça'}</h2>${estatuaDe(0, '', n)}<p class="nota1">${n}<small>de 13 palavras</small></p><p>${m.frase}</p>${querem()}${lista}${bt('Sair para o início', 'sair', 'texto')}</div>`);
}

// ---------- toques ----------
let enviando = false;
async function enviarDicas(noFim = false) {
  if (enviando || !sala) return;
  const e = estado, t = meuT(), s = segredo(), w = R.palavra(s.id), q = R.cota(e, t), l = rascunho.d.slice(0, q).map((x) => x.trim());
  const erros = l.map((d, i) => problemaDaDica(d, w, l.filter((_, j) => j < i)));
  if (!noFim) { const i = erros.findIndex(Boolean); rascunho.erro = i < 0 ? '' : erros[i]; if (i >= 0) { desenhar(); $(`#d${i}`)?.focus(); return; } }
  enviando = true;
  try { await sala.registrar({ individual: R.aviso(e, eu(), l.filter((_, i) => !erros[i]), s) }); rascunho.editando = false; $('input:focus')?.blur(); desenhar(); conduzir(); }
  catch (x) { avisar(mensagem(x)); }
  enviando = false;
}
async function darPalpite() {
  const v = rascunho.pal.trim(); if (!v) { rascunho.erro = 'Escreva seu palpite.'; desenhar(); $('#pal')?.focus(); return; }
  await fazer((e) => R.palpitar(e, eu(), v));
}
const naRodada = (fn) => { const k = R.chaveDaRodada(estado); return fazer((e) => (e?.passo === 'rodada' && R.chaveDaRodada(e) === k ? fn(e) : null)); };
const naSala = (fn) => fazer((e) => { if (e && e.fase !== 'sala') return null; const s = R.salaNova(e); return fn(s) === false ? null : { estado: s }; });
const ACOES = {
  modo: (b) => naSala((s) => { s.modo = b.dataset.i; }),
  nivel: (b) => naSala((s) => { const n = Number(b.dataset.i); s.estrelas = s.estrelas.includes(n) ? s.estrelas.filter((x) => x !== n) : [...s.estrelas, n].sort(); }),
  cat: (b) => naSala((s) => { const c = b.dataset.i; s.cats = s.cats.includes(c) ? s.cats.filter((x) => x !== c) : [...s.cats, c]; }),
  mover: (b) => naSala((s) => { R.dividir(s.escolha, gente()).forEach((x, t) => x.forEach((l) => { s.escolha[l] = t; })); s.escolha[b.dataset.i] = Number(b.dataset.t); }),
  sortear: () => naSala((s) => { s.escolha = R.sortearGrupos(gente()); }),
  comecar: () => fazer((e) => (e && e.fase !== 'sala' ? null : { estado: R.comecar(e, gente()) })),
  deNovo: () => fazer((e) => (e?.fase === 'fim' ? { estado: R.salaNova(e) } : null)),
  encerrar: () => { janela.close(); return fazer((e) => (e?.fase === 'jogo' ? { estado: R.salaNova(e) } : null)); },
  convite: async () => {
    const url = `${location.origin}${location.pathname}#${sala.codigo}`;
    try { if (navigator.share) return void await navigator.share({ title: 'O Sonho do Rei', text: `Entre na minha sala de O Sonho do Rei: ${sala.codigo}`, url }); await navigator.clipboard.writeText(url); avisar('Link copiado'); }
    catch (e) { if (e.name !== 'AbortError') avisar(`Envie este código: ${sala.codigo}`); }
  },
  explica: () => { rascunho.explica = !rascunho.explica; desenhar(); },
  trocar: () => { const s = segredo(); return naRodada((e) => { if (!podeTrocar()) throw new R.JogadaInvalida('Alguém já deu a dica desta palavra.'); return R.trocarPalavra(e, eu(), s); }); },
  mudar: () => { rascunho.d = [...minhasDicas(), '', ''].slice(0, 2); rascunho.editando = true; desenhar(); $('#d0')?.focus(); },
  marcar: (b) => naRodada((e) => R.marcar(e, eu(), Number(b.dataset.i))),
  certo: async (b) => { b.disabled = true; try { await sala.registrar({ individual: R.aviso(estado, eu(), minhasDicas(), segredo(), 1) }); desenhar(); conduzir(); } catch (x) { avisar(mensagem(x)); b.disabled = false; } },
  pular: () => naRodada((e) => R.pular(e, eu())),
  valeu: () => { const s = segredo(); return naRodada((e) => R.decidir(e, eu(), true, s, visao())); },
  naoValeu: () => { const s = segredo(); return naRodada((e) => R.decidir(e, eu(), false, s, visao())); },
  sem: (b) => naRodada((e) => R.seguirSem(e, Number(b.dataset.i))),
  seguir: () => { const k = R.chaveDaRodada(estado); return fazer((e) => (e?.passo === 'resultado' && R.chaveDaRodada(e) === k ? R.seguir(e) : null)); },
  fila: () => fazer((e) => R.entrarNaFila(e, eu())),
  regras: () => abrirRegras(), menu: () => abrirMenu(), fechar: () => janela.close(), desistir: () => sairDaSala(true), sair: () => sairDaSala(false),
};
document.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (b && !b.disabled) ACOES[b.dataset.a]?.(b); if (ev.target === janela) janela.close(); });
tela.addEventListener('input', (ev) => { const i = ev.target; if (i.dataset.d) rascunho.d[Number(i.dataset.d)] = i.value; else if (i.id === 'pal') rascunho.pal = i.value; else return; if (rascunho.erro) { rascunho.erro = ''; const f = $('.falha', tela); if (f) f.textContent = ''; } });
tela.addEventListener('keydown', (ev) => { if (ev.key === 'Enter' && ev.target.id === 'd0' && $('#d1') && !$('#d1').value) { ev.preventDefault(); $('#d1').focus(); } });
tela.addEventListener('submit', (ev) => { if (!ev.target.classList.contains('dica')) return; ev.preventDefault(); if ($('#pal')) darPalpite(); else enviarDicas(); });

function abrirJanela(html) { janela.innerHTML = `<div class="dentro">${html}${bt('Fechar', 'fechar', 'leve')}</div>`; if (!janela.open) janela.showModal(); janela.scrollTop = 0; }
function abrirMenu() {
  abrirJanela(`<h2 id="tit-janela">Sala ${sala.codigo}</h2>${bt('Enviar o convite', 'convite')}${bt('Como jogar', 'regras', 'leve')}${anfitriao() === eu() ? bt('Encerrar a partida e voltar para a sala', 'encerrar', 'leve') : ''}${bt('Sair da sala', 'sair', 'texto')}`);
}
function abrirRegras() {
  abrirJanela(`<h2 id="tit-janela">Como jogar</h2>
    <p>Em cada palavra, uma pessoa adivinha. As outras veem a palavra e escrevem, em segredo, uma dica de uma palavra só.</p>
    <p>Quando todas confirmam, o app corta as dicas iguais e as da mesma família. O grupo confere o resto. Quem adivinha vê só o que sobrou e tem um palpite.</p>
    <h3>Dicas</h3><ul><li>Valem nomes próprios, números, siglas, sons e símbolos.</li><li>Não valem a própria palavra, uma palavra da mesma família, a tradução para outra língua ou uma palavra inventada.</li><li>Plural, feminino e erro de escrita contam como iguais.</li><li>Com 3 ou 4 pessoas no grupo, cada uma dá duas dicas.</li></ul>
    <h3>Todos juntos</h3><ul><li>O monte tem 13 palavras. Cada acerto põe uma peça na estátua.</li><li>Pular gasta só aquela palavra. Errar gasta também a próxima.</li><li>Se o monte já acabou, errar tira um acerto.</li></ul>
    <h3>Dois grupos</h3><ul><li>São 13 palavras, as mesmas para os dois grupos, ao mesmo tempo.</li><li>Acertar vale 1 ponto. Errar dá 1 ponto ao outro grupo. Pular não muda o placar.</li><li>Quando um grupo termina as dicas, o outro tem ${R.SEGUNDOS} segundos para terminar as suas.</li></ul>
    <h3>Palavras</h3><p>Escolham níveis da Bíblia, outros assuntos ou uma mistura. Cada opção marcada tem a mesma chance de sair.</p>
    <h3>Palavra difícil</h3><p>Quem dá dicas pode abrir a explicação. Enquanto ninguém confirmou, também pode trocar a palavra.</p>`);
}

async function manterAcesa() { try { await navigator.wakeLock?.request('screen'); } catch { /* aparelho sem suporte */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && sala) { manterAcesa(); conduzir(); } });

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
