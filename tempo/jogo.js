// Telas de Tudo Tem Seu Tempo. As regras ficam em regras.js, as cartas em eventos.js e as salas em ../comum/salas.js.
import { conectar, limparCodigo, limparNome } from '../comum/salas.js';
import { firebaseConfig } from '../comum/firebase-config.js';
import { qrcode } from '../comum/qrcode.js';
import { ligarConversa, desligarConversa } from '../comum/conversa.js';
import * as R from './regras.js';
import { EVENTOS, SECOES } from './eventos.js';
import { cena, simbolo } from './arte.js';
import { ilustracao } from './ilustracoes.js';

const $ = (s, raiz = document) => raiz.querySelector(s);
const tela = $('#tela'), janela = $('#janela'), revela = $('#revela');
const TITULO = 'Tudo Tem Seu Tempo';
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const guarda = {
  ler: (k) => { try { return localStorage.getItem(`tempo.${k}`) || ''; } catch { return ''; } },
  por: (k, v) => { try { v ? localStorage.setItem(`tempo.${k}`, v) : localStorage.removeItem(`tempo.${k}`); } catch { /* navegador sem armazenamento */ } },
};
const lerJson = (k) => { try { return JSON.parse(guarda.ler(k)); } catch { return null; } };

let conexao = null, sala = null, local = false;               // local: um celular só, passando de mão em mão
let jogadores = [], estado = null, ocupado = false, ultimaTela = '', chaveVista = '';
let remontando = false; // a partida acabou, e quem abriu a sala está escolhendo as opções da próxima
const preparo = { ordem: [], primeiro: null, modo: 'data', caixas: [1], mao: null };
Object.assign(preparo, lerJson('opcoes') || {}, { ordem: [], primeiro: null, mao: null });
let nomes = lerJson('nomes') || ['', ''];                     // quem joga com um celular só
let sel = { carta: null, vao: null };

const salas = () => (conexao ||= conectar({ config: firebaseConfig, jogo: 'tempo', lugares: R.MAX }).catch((e) => { conexao = null; throw e; }));
let tAviso;
function avisar(texto) {
  const a = $('#aviso'); a.textContent = texto; a.classList.add('vis');
  clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('vis'), 3600);
}
const mensagem = (e) => (e?.tipo || e instanceof R.JogadaInvalida ? e.message : 'Algo deu errado. Tente de novo.');
const eu = () => (local ? estado?.vez : sala?.lugar);
const nome = (q) => esc(jogadores[q]?.nome || 'Alguém');
const soueu = (q) => !local && q === eu();
const Q = (q) => (soueu(q) ? 'Você' : `<b>${nome(q)}</b>`);
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const anfitriao = () => { const o = jogadores.findIndex((j) => j?.online); return o >= 0 ? o : jogadores.findIndex(Boolean); };
const mando = () => local || anfitriao() === eu();
const cartas = (n) => (n === 1 ? '1 carta' : `${n} cartas`);
const estrelas = (n) => `<i role="img" aria-label="${n === 1 ? '1 estrela' : `${n} estrelas`}">${'★'.repeat(n)}</i>`;
const quando = (x, modo) => (modo === 'livro' ? [x.ref, x.data] : [x.data, x.ref]);
const bt = (texto, a, cls = '', extra = '') => `<button type="button" class="bt ${cls}" data-a="${a}" ${extra}>${texto}</button>`;
const chip = (texto, a, i, on, extra = '') => `<button type="button" class="chip" data-a="${a}" data-i="${i}" aria-pressed="${on}" ${extra}>${texto}</button>`;

// ---------- abertura ----------
/** etapa: '' escolhe como jogar; 'sala' pede o nome para abrir ou entrar em uma sala. */
/** O texto que apresenta a história, para alguém ler em voz alta. */
const CONTO = `<div class="conto"><p class="diz">Leia em voz alta para o grupo:</p><p>Para tudo existe uma hora certa debaixo do céu.</p><p>Tempo de plantar e tempo de colher, tempo de chorar e tempo de rir. Quem escreveu Eclesiastes sabia que nenhuma história acontece fora de hora.</p><p>O mar se abriu no dia certo. O gigante caiu no dia certo. E o galo cantou bem na hora.</p><p>Mas que hora foi essa? Hoje, as histórias da Bíblia se embaralharam, e quem vai colocar tudo no lugar são vocês.</p><p>Uma carta de cada vez, digam o que veio antes e o que veio depois. O tempo não perdoa palpite ruim.</p><p class="ref">Eclesiastes 3:1–8</p></div>`;
function mostrarInicio({ convite = null, falha = '', etapa = convite ? 'sala' : '' } = {}) {
  document.title = TITULO; ultimaTela = '';
  const antiga = guarda.ler('sala'), quem = convite?.nomes?.find(Boolean), parada = lerJson('partida');
  tela.innerHTML = `<div class="capa">${cena()}<form class="painel" novalidate>
    <h1>${TITULO}</h1>
    <p class="sub">${convite ? `${esc(quem || 'Alguém')} convidou você para a sala ${esc(convite.codigo)}` : 'O que veio antes: Davi ou Rute? Coloquem as histórias da Bíblia em ordem. De 2 a 8 jogadores.'}</p>
    ${convite || etapa === 'sala' ? '' : CONTO}
    ${etapa !== 'sala' ? `${parada ? bt('Continuar a partida', 'retomar') : ''}${bt('Cada um no seu celular', 'comSala', parada ? 'leve' : '')}${bt('Um celular para todos', 'umCelular', 'leve')}`
      : `<div class="campo"><label for="nome">Seu nome</label><input id="nome" maxlength="20" autocomplete="given-name" enterkeyhint="go" value="${esc(guarda.ler('nome'))}"></div>
      ${convite ? '<button class="bt" data-a="aceitar">Entrar na sala</button><button type="button" class="bt texto" data-a="outra">Jogar de outro jeito</button>'
        : `<div class="campo" id="cx-codigo" hidden><label for="codigo">Código da sala</label><input id="codigo" class="codigo" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>
        <button class="bt" data-a="abrir">Abrir sala</button>${bt('Entrar com um código', 'codigo', 'leve')}
        ${antiga ? bt(`Voltar para a sala ${esc(antiga)}`, 'voltar', 'texto') : ''}`}`}
    <p class="falha" role="alert">${esc(falha)}</p>
    <div class="par">${etapa === 'sala' && !convite ? bt('Voltar', 'inicio', 'texto') : bt('Como jogar', 'regras', 'texto')}<a class="bt texto" href="../">Outros jogos</a></div></form></div>`;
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
    ev.preventDefault(); if (!campo) return;
    if (!convite && !$('#cx-codigo').hidden) return porCodigo($('[data-a=codigo]', tela));
    const n = pronto(); if (n) tentar($(convite ? '[data-a=aceitar]' : '[data-a=abrir]', tela), (s) => (convite ? s.entrar(convite.codigo, n) : s.criar(n)));
  };
  form.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'), a = b?.dataset.a;
    if (a === 'comSala') { mostrarInicio({ etapa: 'sala' }); scrollTo(0, 0); }
    if (a === 'umCelular') { ev.stopPropagation(); mostrarNomes(); }
    if (a === 'retomar') { ev.stopPropagation(); local = true; jogadores = parada.nomes.map((n) => ({ nome: n, online: true })); receber(parada.estado); }
    if (a === 'codigo') porCodigo(b);
    if (a === 'regras') abrirRegras();
    if (a === 'inicio' || a === 'outra') { limparEndereco(); mostrarInicio(); }
    if (a === 'voltar') tentar(b, async (s) => {
      const c = await s.consultar(antiga);
      if (c.existe && c.meuLugar !== null) return s.entrar(antiga, 'x');
      guarda.por('sala', ''); throw Object.assign(new Error('Essa sala não existe mais.'), { tipo: 'inexistente' });
    });
  };
}
const limparEndereco = () => history.replaceState(null, '', location.pathname);
function entrarNaSala(nova) {
  sala = nova; local = false; estado = null; ultimaTela = ''; chaveVista = ''; Object.assign(preparo, { ordem: [], primeiro: null, mao: null });
  guarda.por('sala', sala.codigo); history.replaceState(null, '', `#${sala.codigo}`);
  sala.aoMudar(({ jogadores: js, estado: e, conectado }) => { if (!sala) return; jogadores = js; document.body.dataset.rede = conectado ? 'ok' : 'fora'; receber(e); });
  ligarConversa(sala);
  manterAcesa();
}
async function sairDaSala(liberar) {
  if (estado?.ordem && !estado.ordem.includes(eu())) liberar = true; // quem só assistia devolve o lugar
  const s = sala; sala = null; estado = null; desligarConversa(); remontando = false; limparEndereco(); if (liberar) guarda.por('sala', ''); fecharTudo(); mostrarInicio();
  try { await (liberar ? s.desistir() : s.sair()); } catch { /* sem rede */ }
}
const fecharTudo = () => { janela.close(); revela.close(); };
const sairDoLocal = () => { local = false; estado = null; remontando = false; chaveVista = ''; fecharTudo(); mostrarInicio(); };

// ---------- chegada de novidades ----------
function receber(e) {
  const chave = e?.p ? `${e.p}.${e.n}.${e.fase}` : '', antes = estado, nova = chave !== chaveVista;
  estado = e; chaveVista = chave; if (e?.fase !== 'fim') remontando = false;
  if (nova) sel = { carta: null, vao: null };
  desenhar();
  document.body.dataset.n = chave;
  if (!nova || !e || !['jogo', 'fim'].includes(e.fase)) return;
  if (!antes?.maos || antes.p !== e.p) { revela.close(); return scrollTo(0, 0); }
  if (e.ult.t === 'colocou' && e.n === antes.n + 1) { if (!janela.open) return revelar(e); }
  else revela.close();
  depoisDeVer(e);
}
/** Publica uma jogada. Se a mesa mudou no meio do caminho, refaz sobre a mesa nova. */
async function fazer(fn) {
  if (ocupado || (!sala && !local)) return false;
  ocupado = true;
  try {
    if (!local) return await sala.mudar((e) => fn(e));
    const r = fn(estado && JSON.parse(JSON.stringify(estado)));
    if (!r) return false;
    guarda.por('partida', r.estado.fase === 'jogo' ? JSON.stringify({ nomes: jogadores.map((j) => j.nome), estado: r.estado }) : '');
    receber(r.estado); return true;
  } catch (e) { avisar(mensagem(e)); if (!(e instanceof R.JogadaInvalida) && !e?.tipo) console.error(e); return false; }
  finally { ocupado = false; }
}

// ---------- desenho ----------
/** Troca a tela sem fazer a linha pular: o que estava no meio continua no meio. */
function por(html) {
  if (html === ultimaTela) return;
  const meio = innerHeight * .4, pos = (x) => x.getBoundingClientRect().top;
  const ancora = [...tela.querySelectorAll('.linha [data-id]')].sort((a, b) => Math.abs(pos(a) - meio) - Math.abs(pos(b) - meio))[0], antes = ancora && pos(ancora), id = ancora?.dataset.id, y = scrollY;
  const foco = document.activeElement?.dataset?.f;
  ultimaTela = html; tela.innerHTML = html;
  const mesma = id && tela.querySelector(`.linha [data-id="${id}"]`);
  scrollTo(0, mesma ? scrollY + pos(mesma) - antes : y);
  if (foco) tela.querySelector(`[data-f="${foco}"]`)?.focus({ preventScroll: true });
}
function desenhar() {
  if (!sala && !local) return;
  if (!estado || estado.fase === 'sala') return local ? mostrarNomes() : mostrarSala();
  if (estado.fase === 'fim') return remontando && mando() ? (local ? mostrarNomes() : mostrarSala()) : mostrarFim();
  mostrarMesa();
}

const total = () => R.baralho(preparo.caixas).length;
/** As escolhas da partida, iguais na sala e com um celular só. quem: quantos vão jogar. */
function opcoes(quem, lista) {
  const comum = R.maoComum(quem), mao = preparo.mao || comum;
  return `<div class="opcao"><b>Ordem da linha</b><div class="chips">${chip('Por data', 'modo', 'data', preparo.modo === 'data')}${chip('Por livro da Bíblia', 'modo', 'livro', preparo.modo === 'livro')}</div>
      <p class="nota">${preparo.modo === 'livro' ? 'Vale onde a história começa na Bíblia: livro, capítulo e versículo.' : 'Vale quando a história aconteceu, pela cronologia tradicional.'}</p></div>
    <div class="opcao"><b>Histórias</b><div class="chips">${[['★', 'conhecidas'], ['★★', 'intermediárias'], ['★★★', 'para quem sabe tudo']].map(([e, t], i) => chip(e, 'caixa', i + 1, preparo.caixas.includes(i + 1), `aria-label="${t}"`)).join('')}</div>
      <p class="nota">${cartas(total())} no jogo. Quanto mais estrelas, menos conhecida é a história.</p></div>
    <div class="opcao"><b>Cartas para cada um</b><div class="chips">${R.MAOS.map((n) => chip(n, 'mao', n, mao === n)).join('')}</div>
      <p class="nota">Para ${quem} jogadores, o comum são ${comum}.</p></div>
    <div class="opcao"><b>Quem começa?</b><div class="chips">${chip('Sortear', 'primeiro', '', preparo.primeiro === null)}${lista.map(([i, n]) => chip(n, 'primeiro', i, preparo.primeiro === i)).join('')}</div><p class="nota">Pela regra, começa quem é mais novo.</p></div>`;
}

function mostrarNomes() {
  document.title = TITULO; local = true; sala = null;
  const lista = nomes.map((n, i) => [i, esc(limparNome(n) || `Jogador ${i + 1}`)]);
  por(`<div class="sala"><h2>${remontando ? 'Jogar de novo' : 'Quem vai jogar?'}</h2><p class="nota">${remontando ? 'Os nomes e as opções são os da última partida. Mudem o que quiserem.' : 'Escrevam os nomes na ordem em que estão sentados, no sentido horário.'}</p>
    <ol class="nomes">${nomes.map((n, i) => `<li><i>${i + 1}</i><input data-n="${i}" data-f="n${i}" value="${esc(n)}" maxlength="20" autocomplete="off" enterkeyhint="next" aria-label="Nome do jogador ${i + 1}" placeholder="Jogador ${i + 1}">${nomes.length > R.MIN ? `<button type="button" data-a="tiraNome" data-i="${i}" aria-label="Tirar o jogador ${i + 1}">✕</button>` : ''}</li>`).join('')}</ol>
    ${nomes.length < R.MAX ? bt('Adicionar jogador', 'maisNome', 'leve') : ''}
    ${opcoes(nomes.length, lista)}
    ${bt('Começar', 'comecarLocal')}
    <div class="par">${bt('Como jogar', 'regras', 'texto')}${remontando ? bt('Voltar ao resultado', 'resultado', 'texto') : bt('Voltar', 'sairLocal', 'texto')}</div></div>`);
}
function mostrarSala() {
  const link = `${location.origin}${location.pathname}#${sala.codigo}`, dono = anfitriao(), gente = jogadores.map((j, i) => (j ? i : -1)).filter((i) => i >= 0);
  preparo.ordem = [...preparo.ordem.filter((i) => gente.includes(i)), ...gente.filter((i) => !preparo.ordem.includes(i))];
  const n = gente.length, lista = mando() ? preparo.ordem : gente, ligados = lista.filter((i) => jogadores[i].online);
  if (!ligados.includes(preparo.primeiro)) preparo.primeiro = null;
  const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
  document.title = `Sala ${sala.codigo} | ${TITULO}`;
  por(`<div class="sala"><botao-conversa class="canto"></botao-conversa><h2>${remontando ? 'Jogar de novo' : n < R.MAX ? 'Entrem na sala' : 'Sala completa'}</h2>
    ${remontando ? '<p class="nota">As opções são as da última partida. Mude o que quiser.</p>' : n < R.MAX ? `<p class="nota">Leiam o QR code com a câmera ou digitem o código no jogo.</p><div class="qr" role="img" aria-label="QR code para entrar na sala">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>` : ''}
    <p class="cod" aria-label="Código da sala: ${[...sala.codigo].join(' ')}">${sala.codigo}</p>
    ${mando() && n > 2 ? '<p class="nota">Deixe os nomes na ordem em que vocês estão sentados, no sentido horário.</p>' : ''}
    <ul class="gente">${lista.map((i, k) => `<li><b>${nome(i)}</b><span>${i === eu() ? 'você' : jogadores[i].online ? '' : 'desconectou, fica de fora'}</span>${mando() && n > 2 ? `<button type="button" data-a="sobe" data-i="${k}" aria-label="Mover ${nome(i)} para antes">↑</button>` : ''}</li>`).join('')}</ul>
    ${mando() ? `${opcoes(Math.max(ligados.length, R.MIN), ligados.map((i) => [i, nome(i)]))}
    ${bt(ligados.length < R.MIN ? 'Falta 1 jogador para começar' : 'Começar', 'comecar', '', ligados.length < R.MIN ? 'disabled' : '')}` : `<p>${dono >= 0 ? `${nome(dono)} vai começar a partida.` : 'Esperando os outros.'}</p>`}
    ${n < R.MAX ? bt('Enviar o convite', 'convite', 'leve') : ''}
    <div class="par">${bt('Como jogar', 'regras', 'texto')}${remontando ? bt('Voltar ao resultado', 'resultado', 'texto') : bt('Sair da sala', 'desistir', 'texto')}</div></div>`);
}

const evento = (c, e, nova) => {
  const x = EVENTOS[c], [a, b] = quando(x, e.modo);
  return `<li class="ev ${nova ? 'nova' : ''} ${ilustracao(c) ? 'com' : ''}" data-id="${c}"><span class="no" title="${SECOES[x.secao]}">${simbolo(x.secao)}</span><div class="txt">${foto(c, '', `data-a="amplia" data-i="${c}" aria-label="Ver a ilustração de ${esc(x.nome)}"`)}<div><span class="quando">${a}</span><small>${b}</small></div><b>${x.nome}</b></div></li>`;
};
const foto = (c, cls = '', botao = '') => { const f = ilustracao(c), t = botao ? 'button type="button"' : 'span'; return f ? `<${t} class="foto ${cls}" ${botao}>${f}</${t.split(' ')[0]}>` : ''; };
const carta = (c, extra = '', tag = 'span') => `<${tag} class="carta ${ilustracao(c) ? 'com' : ''}" ${extra}>${foto(c)}<b>${EVENTOS[c].nome}</b>${estrelas(EVENTOS[c].estrelas)}</${tag}>`;

function descrever(e) {
  const u = e.ult;
  if (u.t === 'comeco') return `${Q(e.vez)} começa.`;
  if (u.t === 'pulou') return `${Q(u.q)} perdeu a vez.`;
  const x = EVENTOS[u.c];
  return `${Q(u.q)} ${u.ok ? 'acertou' : 'errou'}: ${x.nome}, ${quando(x, e.modo)[0]}.`;
}
function alerta(e) {
  if (e.desempate) return `Desempate! Uma carta do monte para cada um. ${e.desempate > 1 ? `${e.desempate}ª rodada.` : 'Quem errar sai.'}`;
  const p = R.prontos(e); if (!p.length) return '';
  const faltam = e.ativos.slice(e.ativos.indexOf(e.vez));
  return `${juntar(p.map((q) => (soueu(q) ? 'Você' : nome(q))))} ${p.length === 1 ? 'ficou' : 'ficaram'} sem cartas! A rodada acaba depois de ${faltam.at(-1) === e.vez ? 'quem joga agora' : soueu(faltam.at(-1)) ? 'você' : nome(faltam.at(-1))}.`;
}
function mostrarMesa() {
  const e = estado, minha = local || e.vez === eu(), al = alerta(e), marcada = sel.carta !== null && minha;
  const vao = (i) => (marcada ? `<li><button type="button" class="vao" data-a="vao" data-i="${i}" data-f="v${i}" aria-pressed="${sel.vao === i}" aria-label="${onde(e, i)}">${sel.vao === i ? EVENTOS[sel.carta].nome : 'Aqui'}</button></li>` : '');
  document.title = soueu(e.vez) ? `Sua vez! | ${TITULO}` : TITULO;
  por(`<div class="mesa"><div class="cima">
    <header class="faixa"><h1>${soueu(e.vez) ? 'Sua vez' : `Vez de ${nome(e.vez)}`}</h1><span class="modo">${e.modo === 'livro' ? 'por livro' : 'por data'}</span>
      <botao-conversa></botao-conversa><button type="button" class="mais" data-a="menu" aria-label="Abrir menu"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="12" cy="19" r="2.200"/></svg></button></header>
    <ul class="pessoas" aria-label="Jogadores e quantas cartas faltam">${e.ordem.map((q) => `<li class="${q === e.vez ? 'vez' : ''} ${e.ativos.includes(q) ? '' : 'saiu'}"><button type="button" data-a="ver" data-i="${q}" aria-label="${nome(q)}, ${cartas(e.maos[q].length)}"><b>${soueu(q) ? 'Você' : nome(q)}</b>${jogadores[q]?.online ? '' : '<i class="mudo">caiu</i>'}<span class="q">${e.maos[q].length}</span></button></li>`).join('')}</ul>
    ${al ? `<p class="alerta">${al}</p>` : ''}
    <p class="fato" aria-live="polite">${descrever(e)}</p>
    <ol class="linha" aria-label="Linha ${e.modo === 'livro' ? 'por livro da Bíblia' : 'do tempo'}">${vao(0)}${e.linha.map((c, i) => evento(c, e, e.ult.ok && c === e.ult.c) + vao(i + 1)).join('')}</ol></div>
    ${baixo(e, minha)}</div>`);
}
/** Em que ponto da linha fica um espaço, em palavras. */
function onde(e, i, abre = '', fecha = '') {
  const n = (c) => `${abre}${EVENTOS[c].nome}${fecha}`;
  return i === 0 ? `Antes de ${n(e.linha[0])}` : i === e.linha.length ? `Depois de ${n(e.linha.at(-1))}` : `Entre ${n(e.linha[i - 1])} e ${n(e.linha[i])}`;
}
function baixo(e, minha) {
  if (!local && !e.ordem.includes(eu())) return '<section class="baixo"><p class="dica">Partida em andamento. Você entra na próxima.</p></section>';
  const mao = e.maos[eu()], n = mao.length, col = Math.min(n, 2) || 1, caiu = !local && !minha && !jogadores[e.vez]?.online;
  const dica = !minha ? (n ? `Vá pensando onde entram as suas cartas.` : e.ativos.includes(eu()) ? 'Você já colocou todas as suas cartas.' : 'Você saiu do desempate.')
    : sel.carta === null ? (n === 1 ? 'Toque na carta para escolher o lugar dela.' : 'Escolha uma carta.')
      : sel.vao === null ? 'Agora toque no lugar dela na linha.' : `${onde(e, sel.vao, '<b>', '</b>')}?`;
  return `<section class="baixo" aria-label="${local ? `Cartas de ${nome(eu())}` : 'Suas cartas'}"><p class="dica" role="status">${dica}</p>
    ${n ? `<div class="mao" style="--c:${col}">${mao.map((c) => (minha ? carta(c, `type="button" data-a="carta" data-i="${c}" data-f="c${c}" aria-pressed="${sel.carta === c}"`, 'button') : carta(c))).join('')}</div>` : ''}
    ${minha && sel.vao !== null ? bt('Colocar aqui', 'colocar') : ''}${caiu ? bt(`Pular a vez de ${nome(e.vez)}`, 'pular', 'leve') : ''}</section>`;
}

// ---------- a carta virando ----------
let tRevela;
function revelar(e) {
  const u = e.ult, x = EVENTOS[u.c], [a, b] = quando(x, e.modo), fim = e.fase === 'fim';
  revela.innerHTML = `<div class="vira"><div><div class="face" aria-hidden="true">${foto(u.c, 'gr')}<b>${x.nome}</b><span class="est">${'★'.repeat(x.estrelas)}</span></div>
      <div class="face costas">${foto(u.c, 'gr') || simbolo(x.secao)}<b>${x.nome}</b><span class="grande">${a}</span><span>${b}<br>Livro ${x.livro} de 66</span></div></div></div>
    <div class="veredito"><h2 id="tit-revela">${soueu(u.q) ? (u.ok ? 'Você acertou!' : 'Você errou') : `${nome(u.q)} ${u.ok ? 'acertou!' : 'errou'}`}</h2>
      ${u.ok ? '' : `<p>O lugar era ${onde(e, u.certo, '<b>', '</b>').replace(/^./, (l) => l.toLowerCase())}.</p>`}
      ${bt(fim ? 'Ver o resultado' : local ? (e.vez === u.q ? 'Continuar' : `Passar para ${nome(e.vez)}`) : e.vez === eu() ? 'Jogar' : 'Continuar', 'fecha')}</div>`;
  clearTimeout(tRevela);
  if (!local) tRevela = setTimeout(() => revela.close(), u.ok ? 5200 : 7500);
  if (!revela.open) revela.showModal();
  if (!local && e.vez === eu() && !fim) { try { navigator.vibrate?.(60); } catch { /* sem vibração */ } }
}
revela.addEventListener('click', () => revela.close());
revela.addEventListener('close', () => { clearTimeout(tRevela); if (estado) depoisDeVer(estado); });
/** Leva a linha até onde a última carta entrou, ou entraria. */
function depoisDeVer(e) {
  if (e.fase === 'fim') return scrollTo(0, 0);
  if (e.ult.t !== 'colocou') return;
  const alvo = tela.querySelector(`.linha [data-id="${e.ult.ok ? e.ult.c : e.linha[Math.min(e.ult.certo, e.linha.length - 1)]}"]`); if (!alvo) return;
  const r = alvo.getBoundingClientRect(), livre = ($('.baixo', tela)?.getBoundingClientRect().top ?? innerHeight) - 56;
  scrollTo({ top: scrollY + r.top - 56 - (livre - r.height) / 2, behavior: matchMedia('(prefers-reduced-motion: reduce)').matches ? 'auto' : 'smooth' });
}

/** No fim, a pergunta. Quem comanda vê as opções da última partida já marcadas, e os outros continuam vendo o resultado. */
const querem = (m) => `<p class="pergunta">Querem jogar de novo?</p>${m ? bt('Jogar de novo', 'deNovo') : `<p class="nota">${nome(anfitriao())} escolhe as opções e começa.</p>`}`;
function mostrarFim() {
  const e = estado, v = e.fim.q, m = mando();
  document.title = `Fim da partida | ${TITULO}`;
  const fila = [...e.ordem].sort((a, b) => v.includes(b) - v.includes(a) || e.maos[a].length - e.maos[b].length);
  por(`<div class="fim"><botao-conversa class="canto"></botao-conversa><h2>${v.length > 1 ? `${juntar(v.map((q) => (soueu(q) ? 'você' : nome(q)))).replace(/^./, (l) => l.toUpperCase())} venceram juntos!` : soueu(v[0]) ? 'Você venceu!' : `${nome(v[0])} venceu!`}</h2>
    <p>${v.length > 1 ? 'As cartas acabaram e ninguém errou o desempate.' : e.desempate ? 'Decidido no desempate.' : `Todas as ${e.mao} cartas no lugar, em ${e.rodada} rodadas.`}</p>
    <ol class="placar">${fila.map((q) => `<li><b>${soueu(q) ? 'Você' : nome(q)}</b><span>${v.includes(q) ? 'venceu' : e.maos[q].length ? `${e.maos[q].length === 1 ? 'faltou' : 'faltaram'} ${cartas(e.maos[q].length)}` : 'caiu no desempate'}</span></li>`).join('')}</ol>
    ${querem(m)}${bt('Sair para o início', local ? 'sairLocal' : 'sair', 'texto')}
    <h3>A linha que vocês montaram</h3><ol class="linha">${e.linha.map((c) => evento(c, e, false)).join('')}</ol></div>`);
}

// ---------- toques ----------
const comecar = (ordem, primeiro) => {
  guarda.por('opcoes', JSON.stringify({ modo: preparo.modo, caixas: preparo.caixas }));
  return fazer((e) => {
    if (e && !['sala', 'fim'].includes(e.fase)) return null;
    return R.preparar({ partida: (e?.p || 0) + 1, ordem, primeiro: primeiro ?? ordem[R.acaso(ordem.length)], modo: preparo.modo, caixas: preparo.caixas, mao: preparo.mao });
  });
};
const jogada = (fn) => { const { p, n } = estado; return fazer((e) => (!e || e.p !== p || e.n !== n || e.fase !== 'jogo' ? null : fn(e))); };
const lembrar = (e) => { preparo.modo = e.modo; preparo.caixas = e.caixas; preparo.mao = e.mao; preparo.ordem = [...e.ordem]; preparo.primeiro = null; };
const ACOES = {
  sobe: (b) => { const k = Number(b.dataset.i), o = preparo.ordem, j = (k + o.length - 1) % o.length, [x] = o.splice(k, 1); o.splice(j, 0, x); desenhar(); },
  primeiro: (b) => { preparo.primeiro = b.dataset.i === '' ? null : Number(b.dataset.i); desenhar(); },
  modo: (b) => { preparo.modo = b.dataset.i; desenhar(); },
  caixa: (b) => { const k = Number(b.dataset.i), l = preparo.caixas; if (l.includes(k) && l.length === 1) return avisar('Deixe pelo menos um grupo de histórias.'); preparo.caixas = l.includes(k) ? l.filter((x) => x !== k) : [...l, k].sort(); desenhar(); },
  mao: (b) => { preparo.mao = Number(b.dataset.i); desenhar(); },
  maisNome: () => { nomes.push(''); desenhar(); tela.querySelector(`[data-n="${nomes.length - 1}"]`).focus(); },
  tiraNome: (b) => { nomes.splice(Number(b.dataset.i), 1); preparo.primeiro = null; desenhar(); },
  comecar: () => comecar(preparo.ordem.filter((i) => jogadores[i]?.online), preparo.primeiro),
  comecarLocal: () => {
    guarda.por('nomes', JSON.stringify(nomes)); jogadores = nomes.map((n, i) => ({ nome: limparNome(n) || `Jogador ${i + 1}`, online: true }));
    return comecar(jogadores.map((_, i) => i), preparo.primeiro);
  },
  // Joga de novo: traz as opções da última partida já marcadas, com os mesmos lugares e quem estava esperando.
  deNovo: () => { lembrar(estado); if (local) nomes = jogadores.map((j) => j.nome); remontando = true; desenhar(); scrollTo(0, 0); },
  resultado: () => { remontando = false; desenhar(); scrollTo(0, 0); },
  paraSala: () => { lembrar(estado); return fazer((e) => ({ estado: { fase: 'sala', p: e.p } })); },
  convite: async () => {
    const url = `${location.origin}${location.pathname}#${sala.codigo}`;
    try { if (navigator.share) return void await navigator.share({ title: TITULO, text: `Entre na minha sala do ${TITULO}: ${sala.codigo}`, url }); await navigator.clipboard.writeText(url); avisar('Link copiado'); }
    catch (e) { if (e.name !== 'AbortError') avisar(`Envie este código: ${sala.codigo}`); }
  },
  regras: () => abrirRegras(), desistir: () => sairDaSala(true), sair: () => sairDaSala(false), sairLocal: () => sairDoLocal(), menu: () => abrirMenu(),
  ver: (b) => { const q = Number(b.dataset.i), m = estado.maos[q]; abrir(`<h2 id="tit-janela">${soueu(q) ? 'Suas cartas' : `Cartas de ${nome(q)}`}</h2>${m.length ? `<div class="mao">${m.map((c) => carta(c)).join('')}</div>` : '<p>Nenhuma carta na mão.</p>'}${bt('Voltar', 'fecha')}`); },
  amplia: (b) => { const x = EVENTOS[b.dataset.i], [a, r] = quando(x, estado.modo); abrir(`${foto(x.id, 'gr')}<h2 id="tit-janela">${x.nome}</h2><p>${a} · ${r}</p>${bt('Voltar', 'fecha')}`); },
  carta: (b) => { const c = Number(b.dataset.i); sel = sel.carta === c ? { carta: null, vao: null } : { carta: c, vao: sel.vao }; desenhar(); },
  vao: (b) => { sel.vao = Number(b.dataset.i); desenhar(); },
  colocar: () => { const { carta: c, vao } = sel, q = eu(); return jogada((e) => R.colocar(e, q, c, vao)); },
  pular: () => { const q = estado.vez; return jogada((e) => R.pular(e, q)); },
};
tela.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled || (!sala && !local) || ocupado) return;
  const r = ACOES[b.dataset.a]?.(b);
  if (r instanceof Promise && b.classList.contains('bt')) { b.disabled = true; await r; if (b.isConnected) b.disabled = false; }
});
tela.addEventListener('input', (ev) => { const i = ev.target.dataset.n; if (i === undefined) return; nomes[i] = ev.target.value; const c = tela.querySelector(`[data-a=primeiro][data-i="${i}"]`); if (c) c.textContent = limparNome(ev.target.value) || `Jogador ${Number(i) + 1}`; });
tela.addEventListener('change', (ev) => { if (ev.target.dataset.n !== undefined) ultimaTela = ''; });
tela.addEventListener('keydown', (ev) => { const i = ev.target.dataset?.n; if (i === undefined || ev.key !== 'Enter') return; ev.preventDefault(); const p = tela.querySelector(`[data-n="${Number(i) + 1}"]`); p ? p.focus() : ev.target.blur(); });

// ---------- janelas ----------
function abrir(html, acoes = {}) {
  janela.innerHTML = `<div class="jan">${html}</div>`;
  janela.onclick = (ev) => { const a = ev.target.closest('[data-a]')?.dataset.a; if (!a && ev.target !== janela) return; janela.close(); acoes[a]?.(); };
  if (!janela.open) janela.showModal(); janela.scrollTop = 0;
}
function abrirMenu() {
  abrir(`<h2 id="tit-janela">${local ? TITULO : `Sala ${sala.codigo}`}</h2><p>${local ? 'A partida fica guardada neste celular.' : 'Se alguém cair, é só abrir o link de novo pelo mesmo celular.'}</p>${bt('Continuar jogando', 'fecha')}${bt('Como jogar', 'regras', 'leve')}${mando() ? bt('Encerrar a partida', 'encerrar', 'texto') : ''}${bt('Sair para o início', 'sair', 'texto')}`,
    { regras: abrirRegras, sair: () => (local ? sairDoLocal() : sairDaSala(false)), encerrar: () => abrir(`<h2 id="tit-janela">Encerrar a partida?</h2><p>A linha se desfaz, e ${local ? 'vocês voltam' : 'todos voltam'} para as opções.</p>${bt('Encerrar', 'sim')}${bt('Continuar jogando', 'fecha', 'leve')}`, { sim: () => ACOES.paraSala() }) });
}
function abrirRegras() {
  abrir(`<h2 id="tit-janela">Como jogar</h2>
    <p>Cada carta traz uma história da Bíblia, sem dizer quando foi. <b>Vence quem colocar todas as suas cartas na linha primeiro.</b></p>
    <h3>Na sua vez</h3>
    <ul><li>Escolha uma carta sua e toque no lugar dela na linha: antes, depois ou entre as que já estão lá.</li><li>A carta vira. Se você acertou, ela fica na linha.</li><li>Se errou, ela sai do jogo, e você compra outra.</li></ul>
    <h3>As duas ordens</h3>
    <ul><li><b>Por data:</b> da Criação ao Apocalipse, na ordem em que tudo aconteceu.</li><li><b>Por livro da Bíblia:</b> de Gênesis a Apocalipse, pelo versículo em que a história começa. Jó, por exemplo, viveu antes de Moisés, mas o livro dele vem bem depois.</li></ul>
    <h3>O fim</h3>
    <p>Quando alguém fica sem cartas, a rodada vai até o fim. Se mais de uma pessoa terminar na mesma rodada, há desempate: cada uma coloca uma carta do monte, e quem errar sai, até sobrar uma.</p>
    <h3>As datas</h3>
    <ul><li>O sinal ~ quer dizer data aproximada.</li><li>Se o ano se repete, a letra diz o que veio antes: 1446 a.C. (b) vem antes de 1446 a.C. (c).</li><li>As datas seguem a cronologia tradicional, com o êxodo em 1446 a.C. Muitas são estimativas, e há estudiosos que propõem outras.</li></ul>
    <p class="nota">O nome vem de Eclesiastes 3:1.</p>${bt('Entendi', 'fecha')}`);
}

// Mantém a tela acesa durante a partida, quando o aparelho permite.
async function manterAcesa() { try { await navigator.wakeLock?.request('screen'); } catch { /* aparelho sem suporte */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && (sala || local)) manterAcesa(); });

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
