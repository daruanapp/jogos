// Telas de Babelês. As regras ficam em regras.js e as salas em ../comum/salas.js.
import { conectar, limparCodigo, limparNome } from '../comum/salas.js';
import { firebaseConfig } from '../comum/firebase-config.js';
import { qrcode } from '../comum/qrcode.js';
import { ligarConversa, desligarConversa } from '../comum/conversa.js';
import * as R from './regras.js';
import { cena, definicoes, icone, torre } from './arte.js';

const { ORDENS, PALAVRAS, MATERIAIS, CONSTRUCOES, CONFUSOES, ARTES } = R;
const $ = (s, raiz = document) => raiz.querySelector(s);
const tela = $('#tela'), janela = $('#janela');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const guarda = {
  ler: (k) => { try { return localStorage.getItem(`babeles.${k}`) || ''; } catch { return ''; } },
  por: (k, v) => { try { v ? localStorage.setItem(`babeles.${k}`, v) : localStorage.removeItem(`babeles.${k}`); } catch { /* navegador sem armazenamento */ } },
};
$('#arte').innerHTML = definicoes();

let conexao = null, sala = null, jogadores = [], estado = null, ocupado = false, ultimaTela = '', chaveVista = '';
const cartas = new Map();                                     // o que este celular já pode ver
let remontando = false; // a partida acabou, e quem abriu a sala está escolhendo as opções da próxima
const preparo = { ordem: [], primeiro: null, conf: false };   // escolhas de quem vai começar a partida
let sel = {};
const limparSelecao = () => { sel = { modo: null, cartas: [], dar: {}, para: null }; };
limparSelecao();

const salas = () => (conexao ||= conectar({ config: firebaseConfig, jogo: 'babeles', lugares: R.MAX }).catch((e) => { conexao = null; throw e; }));
let tAviso;
function avisar(texto) {
  const a = $('#aviso'); a.textContent = texto; a.classList.add('vis');
  clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('vis'), 3600);
}
const mensagem = (e) => (e?.tipo || e instanceof R.JogadaInvalida ? e.message : 'Algo deu errado. Tente de novo.');
const eu = () => sala.lugar;
const nome = (q) => esc(jogadores[q]?.nome || 'Alguém');
const Q = (q) => (q === eu() ? 'Você' : `<b>${nome(q)}</b>`);
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const ver = (r) => cartas.get(r);
const jogando = () => estado.ordem.includes(eu());
const anfitriao = () => { const o = jogadores.findIndex((j) => j?.online); return o >= 0 ? o : jogadores.findIndex(Boolean); };
const quantos = (n, m) => `${n} ${n === 1 ? MATERIAIS[m].nome : MATERIAIS[m].varios}`;
const umaArte = (c) => (CONSTRUCOES[c].arte === 'relevo' ? 'um relevo' : `uma ${ARTES[CONSTRUCOES[c].arte]}`);
const bt = (texto, a, cls = '', extra = '') => `<button type="button" class="bt ${cls}" data-a="${a}" ${extra}>${texto}</button>`;

// ---------- abertura ----------
/** O texto que apresenta a história, para alguém ler em voz alta. */
const CONTO = `<div class="conto"><p class="diz">Leia em voz alta para o grupo:</p><p>No começo, a terra inteira falava uma só língua.</p><p>Na planície de Sinar, alguém teve a ideia: vamos fazer tijolos e erguer uma torre que chegue até o céu. A obra corria, porque todo mundo se entendia.</p><p>Até a manhã em que um pediu tijolo, e o outro trouxe água.</p><p>Hoje, os construtores são vocês. A torre ainda está de pé, mas cada um já acordou com as próprias palavras. O que para um é erguer, para o outro pode ser repartir.</p><p>Falem, escutem e prestem atenção em quem entendeu. Ou a torre fica pronta com todos juntos, ou a obra para.</p><p class="ref">Gênesis 11:1–9</p></div>`;
function mostrarInicio({ convite = null, falha = '' } = {}) {
  document.title = 'Babelês'; ultimaTela = '';
  const antiga = guarda.ler('sala'), quem = convite?.nomes?.find(Boolean);
  tela.innerHTML = `<div class="capa">${cena()}<form class="painel" novalidate>
    <h1>Babelês</h1>
    <p class="sub">${convite ? `${esc(quem || 'Alguém')} convidou você para a sala ${esc(convite.codigo)}` : 'Ergam a torre juntos antes que ninguém mais se entenda. De 2 a 5 jogadores.'}</p>
    ${convite ? '' : CONTO}
    <div class="campo"><label for="nome">Seu nome</label><input id="nome" maxlength="20" autocomplete="given-name" enterkeyhint="go" value="${esc(guarda.ler('nome'))}"></div>
    ${convite ? '<button class="bt" data-a="aceitar">Entrar na sala</button><button type="button" class="bt texto" data-a="outra">Abrir outra sala</button>'
      : `<div class="campo" id="cx-codigo" hidden><label for="codigo">Código da sala</label><input id="codigo" class="codigo" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>
      <button class="bt" data-a="abrir">Abrir sala</button><button type="button" class="bt leve" data-a="codigo">Entrar com um código</button>
      ${antiga ? `<button type="button" class="bt texto" data-a="voltar">Voltar para a sala ${esc(antiga)}</button>` : ''}`}
    <p class="falha" role="alert">${esc(falha)}</p>
    <div class="par"><button type="button" class="bt texto" data-a="regras">Como jogar</button><a class="bt texto" href="../">Outros jogos</a></div></form></div>`;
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
    if (a === 'regras') abrirRegras();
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
  sala = nova; estado = null; ultimaTela = ''; chaveVista = ''; cartas.clear(); limparSelecao(); Object.assign(preparo, { ordem: [], primeiro: null, conf: false });
  guarda.por('sala', sala.codigo); history.replaceState(null, '', `#${sala.codigo}`);
  sala.aoMudar((n) => { fila = fila.then(() => atualizar(n)).catch((e) => { console.error(e); avisar(mensagem(e)); }); });
  ligarConversa(sala);
  manterAcesa();
}
async function sairDaSala(liberar) {
  if (estado?.ordem && !estado.ordem.includes(eu())) liberar = true; // quem só assistia devolve o lugar
  const s = sala; sala = null; estado = null; desligarConversa(); remontando = false; limparEndereco(); if (liberar) guarda.por('sala', ''); mostrarInicio();
  try { await (liberar ? s.desistir() : s.sair()); } catch { /* sem rede */ }
}

// ---------- chegada de novidades ----------
let fila = Promise.resolve();
async function atualizar({ jogadores: js, estado: e, conectado }) {
  if (!sala) return;
  const minha = sala; jogadores = js; document.body.dataset.rede = conectado ? 'ok' : 'fora';
  if (!e || e.fase === 'sala') { estado = e; remontando = false; desenhar(); return; }
  await conhecer(e);
  if (sala !== minha) return;
  const chave = `${e.p}.${e.n}`, nova = chave !== chaveVista, vezAntes = estado?.vez;
  estado = e; chaveVista = chave; if (e.fase !== 'fim') remontando = false;
  if (nova) limparSelecao();
  desenhar(nova); document.body.dataset.n = chave;
  // Uma palavra mostrada só fica à vista até a próxima jogada: quem rolou a tela volta para o alto.
  if (nova && e.fase === 'jogo' && (e.ult.ps?.length || e.ult.cs?.length || e.ult.conf)) scrollTo({ top: 0 });
  if (nova && e.fase === 'jogo' && ((e.vez === eu() && vezAntes !== undefined && vezAntes !== eu()) || (e.pend?.q === eu() && e.pend.t === 'confusao'))) { try { navigator.vibrate?.(60); } catch { /* sem vibração */ } }
  if (e.pend?.q === eu() && ['ideia', 'trocada'].includes(e.pend.t) && guardando !== e.pend.r) { guardando = e.pend.r; guardar(e).catch(() => { guardando = ''; }); }
}
// Busca no banco o que este jogador pode ver e ainda não conhece.
async function conhecer(e) {
  const refs = Object.values(e.mat).flat();
  if (e.ordem.includes(eu())) refs.push(...e.maos[eu()], ...e.cons[eu()].map((c) => c.r));
  if (e.pend?.r && (e.pend.t === 'confusao' || e.pend.q === eu())) refs.push(e.pend.r);
  await Promise.all(refs.filter((r) => !cartas.has(r)).map(async (r) => { const [p, i] = r.split('/'); cartas.set(r, await sala.ler(p, i)); }));
}
/** A ideia que peguei: guarda a carta e mostra só para mim o que mudou. */
let guardando = '';
async function guardar(e) {
  const v = ver(e.pend.r), troca = e.pend.t === 'trocada', ordem = v[0] === 'P' ? R.palavraDe(v).ordem : -1;
  const velha = ordem >= 0 && e.maos[eu()].map((r) => R.palavraDe(ver(r))).find((p) => p.ordem === ordem);
  // O aviso chega antes de a jogada anterior terminar de ser gravada: espera a vez e insiste se a rede falhar.
  for (let ok = false; !ok;) {
    while (ocupado) await new Promise((r) => setTimeout(r, 40));
    if (!sala || estado?.pend?.r !== e.pend.r) { guardando = ''; return; }
    ok = await fazer((s) => (s?.pend?.r === e.pend.r ? (troca ? R.guardarTrocada : R.guardarIdeia)(s, eu(), ver) : null));
    if (!ok) await new Promise((r) => setTimeout(r, 900));
  }
  if (ordem < 0) return abrir(`<h2 id="tit-janela">Construção nova</h2><div class="casas">${casa(R.construcaoDe(v))}</div><p>${maiuscula(umaArte(R.construcaoDe(v)))}. Só você está vendo. Para erguer, junte estes três materiais.</p>${bt('Guardar', 'fecha')}`);
  const p = R.palavraDe(v);
  abrir(`<h2 id="tit-janela">${velha ? 'Sua palavra mudou' : 'Palavra nova'}</h2>${palavra(p.ordem, p.palavra, 'grandona')}<p>${velha ? velha.palavra === p.palavra ? 'Você pegou de volta a mesma palavra.' : `Agora, para você, <b>${ORDENS[p.ordem].nome}</b> é <b>${PALAVRAS[p.palavra]}</b>. Você não entende mais ${PALAVRAS[velha.palavra]} como ${ORDENS[p.ordem].nome}.` : `Você voltou a ter uma palavra para <b>${ORDENS[p.ordem].nome}</b>.`} Só você está vendo.</p>${bt('Guardar', 'fecha')}`);
}
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
/** Publica uma jogada. Se a mesa mudou no meio do caminho, refaz sobre a mesa nova. */
async function fazer(fn) {
  if (ocupado || !sala) return false;
  ocupado = true;
  try { return await sala.mudar((e) => fn(e)); }
  catch (e) { avisar(mensagem(e)); if (!(e instanceof R.JogadaInvalida) && !e?.tipo) console.error(e); return false; }
  finally { ocupado = false; }
}

// ---------- desenho ----------
function por(html) { if (html === ultimaTela) return; const y = scrollY; ultimaTela = html; tela.innerHTML = html; scrollTo(0, y); }
function desenhar(nova = false) {
  if (!sala) return;
  if (!estado || estado.fase === 'sala') return mostrarSala();
  if (estado.fase === 'fim') return remontando && anfitriao() === eu() ? mostrarSala() : mostrarFim(nova);
  mostrarMesa(nova);
}
const palavra = (o, p, cls = '') => `<span class="pal ${cls}"><b>${PALAVRAS[p]}</b><span>${icone(`ord-${o}`)}${ORDENS[o].nome}</span></span>`;
const descCusto = (c) => juntar(R.contar(CONSTRUCOES[c].custo).map((n, m) => n && quantos(n, m)).filter(Boolean));
const recheio = (c) => icone(CONSTRUCOES[c].arte) + CONSTRUCOES[c].custo.map((m) => icone(`mat-${m}`)).join('');
const casa = (c) => `<span class="cons" role="img" aria-label="${ARTES[CONSTRUCOES[c].arte]}, custa ${descCusto(c)}">${recheio(c)}</span>`;
const desenhoDaTorre = (e, nova) => {
  const atual = R.camadaAtual(e), monte = R.monteAtual(e);
  return torre({ camadas: e.torre, montes: e.ideias.map((l) => l.length), atual, monte, nova: nova && e.ult.ergueu !== undefined ? [e.ult.camada, e.torre[e.ult.camada].length - 1] : null,
    rotulo: e.torre.map((l, i) => `${i + 1}ª camada: ${l.length} de ${R.CAMADAS[i]} construções, ${e.ideias[i].length} ideias ao lado`).join('. ') });
};

function mostrarSala() {
  const link = `${location.origin}${location.pathname}#${sala.codigo}`, dono = anfitriao(), mando = dono === eu(), gente = jogadores.map((j, i) => (j ? i : -1)).filter((i) => i >= 0);
  preparo.ordem = [...preparo.ordem.filter((i) => gente.includes(i)), ...gente.filter((i) => !preparo.ordem.includes(i))];
  const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
  const n = gente.length, lista = mando ? preparo.ordem : gente, ligados = gente.filter((i) => jogadores[i].online);
  if (!ligados.includes(preparo.primeiro)) preparo.primeiro = null;
  document.title = `Sala ${sala.codigo} | Babelês`;
  por(`<div class="sala"><botao-conversa class="canto"></botao-conversa><h2>${remontando ? 'Jogar de novo' : n < R.MAX ? 'Entrem na sala' : 'Sala completa'}</h2>
    ${remontando ? '<p class="nota">As opções são as da última partida. Mude o que quiser.</p>' : n < R.MAX ? `<p class="nota">Leiam o QR code com a câmera ou digitem o código no jogo.</p><div class="qr" role="img" aria-label="QR code para entrar na sala">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>` : ''}
    <p class="cod" aria-label="Código da sala: ${[...sala.codigo].join(' ')}">${sala.codigo}</p>
    ${mando && n > 2 ? '<p class="nota">Deixe os nomes na ordem em que vocês estão sentados, no sentido horário.</p>' : ''}
    <ul class="gente">${lista.map((i, k) => `<li><b>${nome(i)}</b><span>${i === eu() ? 'você' : jogadores[i].online ? '' : 'desconectou, fica de fora'}</span>${mando && n > 2 ? `<button type="button" data-a="sobe" data-i="${k}" aria-label="Mover ${nome(i)} para antes">↑</button>` : ''}</li>`).join('')}</ul>
    ${mando ? `<div class="opcao"><b>Quem começa?</b><div class="chips"><button type="button" class="chip" data-a="primeiro" data-i="" aria-pressed="${preparo.primeiro === null}">Sortear</button>${lista.filter((i) => ligados.includes(i)).map((i) => `<button type="button" class="chip" data-a="primeiro" data-i="${i}" aria-pressed="${preparo.primeiro === i}">${nome(i)}</button>`).join('')}</div><p class="nota">Pela regra, começa quem falou outra língua por último.</p></div>
    <div class="opcao"><b>Cartas de Confusão</b><div class="chips"><button type="button" class="chip" data-a="conf" data-i="" aria-pressed="${!preparo.conf}">Sem</button><button type="button" class="chip" data-a="conf" data-i="1" aria-pressed="${preparo.conf}">Com</button></div><p class="nota">${preparo.conf ? 'Cada ordem que alguém não entender traz um castigo.' : 'É o jogo básico. Liguem a Confusão depois de vencer algumas vezes.'}</p></div>
    ${bt(ligados.length < R.MIN ? 'Falta 1 jogador para começar' : 'Começar a obra', 'comecar', '', ligados.length < R.MIN ? 'disabled' : '')}` : `<p>${dono >= 0 ? `${nome(dono)} vai começar a partida.` : 'Esperando os outros.'}</p>`}
    ${n < R.MAX ? bt('Enviar o convite', 'convite', 'leve') : ''}
    <div class="par">${bt('Como jogar', 'regras', 'texto')}${remontando ? bt('Voltar ao resultado', 'resultado', 'texto') : bt('Sair da sala', 'desistir', 'texto')}</div></div>`);
}

function descrever(u, e) {
  const q = u.q === undefined ? '' : Q(u.q), obra = (c) => umaArte(c);
  if (u.t === 'comeco') return `${Q(e.vez)} começa a obra.`;
  if (u.t === 'mostrou') return `${q} mostrou ${u.cs.length ? obra(u.cs[0]) : 'uma palavra'}.`;
  if (u.t === 'nao') return `${q} não entendeu.`;
  if (u.t === 'ideia') return `${q} pegou uma ideia: ${u.palavra ? 'uma palavra nova' : 'uma construção'}. Agora é a vez de ${e.vez === eu() ? 'você jogar' : `<b>${nome(e.vez)}</b>`}.`;
  if (u.t === 'confusao') {
    const c = CONFUSOES[u.c];
    const fim = u.nada ? 'Não mudou nada.' : { estatua: 'Uma estátua saiu da torre.', relevo: 'Um relevo saiu da torre.', porta: `Descartou ${u.qtd} de seus materiais.`, escada: `Descartou ${u.qtd} de seus materiais.`, trocada: 'Uma palavra mudou.', plantas: `${u.qtd === 1 ? 'A construção foi' : 'As construções foram'} para ${Q(u.para).replace('Você', 'você')}.`, carga: `Os materiais foram para ${Q(u.para).replace('Você', 'você')}.`, esqueceu: 'Ficou com uma palavra a menos.', calado: 'Não pode receber ordens até a sua vez.' }[c.id];
    return `${q}: ${c.nome.toLowerCase()}. ${fim}`;
  }
  const o = u.ps[0][0];
  if (u.nada) return `${q} entendeu, mas ${o === 0 ? 'não tinha como erguer' : 'não tinha o que repartir'}.`;
  if (u.espera) return `${q} entendeu e vai ${['erguer', '', 'repartir', 'mostrar'][o]}.`;
  if (o === 0) return `${q} ergueu ${obra(u.ergueu)} na ${u.camada + 1}ª camada.`;
  if (o === 1) return u.n ? `${q} entendeu e ajuntou ${u.n === 1 ? '1 material' : `${u.n} materiais`}.` : `${q} entendeu, mas os materiais acabaram.`;
  if (o === 2) return u.deu.length ? `${q} deu ${juntar(u.deu.map((d) => `${juntar([...R.contar(d.m).map((n, m) => n && quantos(n, m)).filter(Boolean), ...(d.c ? [d.c === 1 ? '1 construção' : `${d.c} construções`] : [])])} para ${d.para === eu() ? 'você' : `<b>${nome(d.para)}</b>`}`))}.` : `${q} entendeu e preferiu não dar nada.`;
  return u.mostrou ? `${q} entendeu e mostrou ${u.mostrou === 1 ? 'uma carta' : 'duas cartas'}.` : `${q} entendeu e preferiu não mostrar nada.`;
}
function fato(e, nova) {
  const u = e.ult, conf = e.pend?.t === 'confusao' ? CONFUSOES[ver(e.pend.r)] : null;
  const cs = [...(u.ps || []), ...(u.mais || [])].map(([o, p]) => palavra(o, p)).join('') + (u.cs || []).map(casa).join('');
  return `<section class="fato ${nova ? 'nova' : ''}" aria-live="polite">${cs}<p>${conf ? `${Q(e.pend.q)} não entendeu. <b>${conf.nome}:</b> ${conf.faz}` : descrever(u, e)}</p></section>`;
}
const estoque = (e, q) => R.contar(e.mat[q].map(ver)).map((n, m) => (n ? `<span aria-label="${quantos(n, m)}">${icone(`mat-${m}`)}${n}</span>` : '')).join('')
  + e.cons[q].map((c) => (c.v === undefined ? `<span class="cons fechada" role="img" aria-label="construção fechada">${icone('fechada')}</span>` : casa(c.v))).join('');

function mostrarMesa(nova) {
  const e = estado, minha = e.vez === eu(), i = e.ordem.indexOf(eu()), outros = i < 0 ? e.ordem : [...e.ordem.slice(i + 1), ...e.ordem.slice(0, i)];
  document.title = minha ? 'Sua vez! | Babelês' : 'Babelês';
  por(`<div class="mesa"><div class="cima">
    <header class="faixa"><div class="tit"><h1>${minha ? 'Sua vez' : `Vez de ${nome(e.vez)}`}</h1><span class="pips" role="img" aria-label="${e.acoes} de 2 ações restantes">${[0, 1].map((k) => `<i class="${k < e.acoes ? '' : 'foi'}"></i>`).join('')}</span></div>
      <button type="button" class="lista" data-a="palavras">Palavras</button><botao-conversa></botao-conversa><button type="button" class="mais" data-a="menu" aria-label="Abrir menu"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="12" cy="19" r="2.200"/></svg></button></header>
    ${fato(e, nova)}${desenhoDaTorre(e, nova)}
    <ul class="outros" aria-label="Os outros jogadores">${outros.map((q) => `<li class="outro ${q === e.vez ? 'vez' : ''}"><b>${nome(q)}</b>${jogadores[q]?.online ? '' : '<span class="mudo">desconectou</span>'}${e.mesa[q] ? '<span class="mudo">sem palavras até a sua vez</span>' : e.maos[q].length < 4 ? `<span class="mudo">${e.maos[q].length} palavras</span>` : ''}<div class="tem">${estoque(e, q) || '<span class="nota">Sem materiais</span>'}</div></li>`).join('')}</ul></div>
    ${jogando() ? baixo(e) : '<section class="baixo"><p class="dica">Partida em andamento. Você entra na próxima.</p></section>'}</div>`);
}

/** O que cabe a mim agora: a dica, o que pode ser tocado e os botões. */
function situacao(e) {
  const p = e.pend, meu = p?.q === eu(), sobra = e.mat[eu()].length - R.LIMITE, vez = nome(e.vez);
  if (sobra > 0) return { dica: `Você pode guardar 7 materiais. Escolha ${sobra} para descartar.`, mat: true, max: sobra, botoes: bt('Descartar', 'descartar', '', sel.cartas.length === sobra ? '' : 'disabled') };
  if (meu && p.t === 'ordem') {
    if (p.o === 0) {
      const pode = R.possiveis(e, eu(), ver).map((c) => c.r); if (!sel.cartas.length && pode.length === 1) sel.cartas = [pode[0]];
      return { dica: 'O que você vai erguer?', casas: pode, max: 1, botoes: bt(sel.cartas[0] ? `Erguer ${umaArte(R.construcaoDe(ver(sel.cartas[0])))}` : 'Escolha uma construção', 'erguer', '', sel.cartas[0] ? '' : 'disabled') };
    }
    if (p.o === 2) {
      const outros = e.ordem.filter((q) => q !== eu()), n = Object.keys(sel.dar).length; if (sel.para === null) sel.para = outros[0];
      return { dica: outros.length > 1 ? 'Escolha para quem dar e toque nas cartas. No máximo 3.' : `Toque no que você quer dar para ${nome(outros[0])}. No máximo 3.`, dar: true,
        antes: outros.length > 1 ? `<div class="chips">${outros.map((q) => `<button type="button" class="chip" data-a="para" data-i="${q}" aria-pressed="${sel.para === q}">${nome(q)}</button>`).join('')}</div>` : '',
        botoes: bt(n ? `Dar ${n === 1 ? '1 carta' : `${n} cartas`}` : 'Não dar nada', 'repartir', n ? '' : 'leve') };
    }
    return { dica: 'Mostre até 2 cartas a todos: palavras ou construções fechadas.', palavras: true, fechadas: true, max: 2, botoes: bt(sel.cartas.length ? 'Mostrar a todos' : 'Não mostrar nada', 'mostrarVarias', sel.cartas.length ? '' : 'leve') };
  }
  if (meu && p.t === 'confusao') {
    const c = ver(p.r), a = R.castigo(e, eu(), c), falta = (ok) => (ok ? '' : 'disabled');
    if (a.tirar?.length > 1) return { dica: 'Qual delas sai da torre?', antes: `<div class="chips">${a.tirar.map((x) => `<button type="button" class="peca casa" data-a="tirar" data-i="${x}" aria-pressed="${sel.cartas[0] === x}" aria-label="${ARTES[CONSTRUCOES[x].arte]}, custa ${descCusto(x)}">${recheio(x)}</button>`).join('')}</div>`, botoes: bt('Tirar da torre', 'confundir', '', falta(sel.cartas.length)) };
    if (a.tirar && !a.tirar.length) return { dica: `Não há ${CONFUSOES[c].id === 'relevo' ? 'nenhum relevo' : 'nenhuma estátua'} na camada em obra. Desta vez, passou.`, botoes: bt('Certo', 'confundir') };
    if (a.descartar === 0) return { dica: e.mat[eu()].length ? `A torre não tem ${ARTES[CONFUSOES[c].id]}s. Desta vez, passou.` : 'Você não tem materiais para descartar.', botoes: bt('Certo', 'confundir') };
    if (a.descartar === e.mat[eu()].length) return { dica: 'Você vai descartar todos os seus materiais.', botoes: bt('Descartar', 'confundir') };
    if (a.descartar) return { dica: `Escolha ${quantosMat(a.descartar)} para descartar.`, mat: true, max: a.descartar, botoes: bt('Descartar', 'confundir', '', falta(sel.cartas.length === a.descartar)) };
    if (CONFUSOES[c].id === 'esqueceu' && e.maos[eu()].length) return { dica: 'Escolha a palavra que você vai esquecer.', palavras: true, max: 1, botoes: bt('Esquecer esta palavra', 'confundir', '', falta(sel.cartas.length)) };
    return { dica: `${CONFUSOES[c].nome}!`, botoes: bt('Certo', 'confundir') };
  }
  if (p) return { dica: p.q === eu() ? 'Guardando sua carta…' : p.t === 'ideia' ? `${nome(p.q)} está vendo a ideia.` : `Esperando ${nome(p.q)} resolver.` };
  const ex = R.excedidos(e); if (ex.length) return { dica: `Esperando ${juntar(ex.map(nome))} descartar os materiais a mais.` };
  if (e.vez === eu()) {
    if (!e.acoes) {
      const m = R.monteAtual(e), ultima = e.ideias[m].length === 1, perde = ultima && e.torre[m].length < R.CAMADAS[m];
      return { dica: perde ? `É a última ideia, e a ${m + 1}ª camada não está pronta. A obra vai parar.` : ultima ? 'É a última ideia deste monte. A camada já está pronta.' : 'Suas duas ações já foram. Pegue uma ideia para passar a vez.', botoes: bt('Pegar uma ideia', 'ideia') };
    }
    if (sel.modo === 'mostrar') return { dica: 'Toque em uma palavra ou construção fechada para mostrar a todos.', palavras: true, fechadas: true, max: 1, botoes: `<div class="par">${bt('Voltar', 'voltar', 'leve')}${bt('Mostrar', 'mostrarUma', '', sel.cartas.length ? '' : 'disabled')}</div>` };
    const mudos = e.ordem.every((q) => q === eu() || e.mesa[q]);
    return { dica: mudos ? 'Ninguém pode receber ordens agora. Mostre uma carta.' : `<b>Fale uma palavra em voz alta</b> para alguém. ${e.acoes === 2 ? 'Você tem 2 ações.' : 'Falta 1 ação.'}`, botoes: bt('Mostrar uma carta', 'modoMostrar', 'leve') };
  }
  if (e.mesa[eu()]) return { dica: 'Suas palavras estão na mesa. Ninguém pode lhe dar ordens até a sua vez.' };
  if (!e.acoes) return { dica: `${vez} vai pegar uma ideia.` };
  if (sel.modo === 'nao') return { dica: `${vez} falou para você uma palavra que você não tem?${e.conf ? ' Você vai pegar uma carta de Confusão.' : ''}`, botoes: `<div class="par">${bt('Voltar', 'voltar', 'leve')}${bt('Não entendi', 'naoEntendi')}</div>` };
  if (sel.cartas.length) { const v = R.palavraDe(ver(sel.cartas[0])); return { dica: `${vez} falou <b>${PALAVRAS[v.palavra]}</b> para você? ${ORDENS[v.ordem].faz}`, palavras: true, max: 1, ouvindo: true, botoes: `<div class="par">${bt('Voltar', 'voltar', 'leve')}${bt(ORDENS[v.ordem].nome, 'entender')}</div>` }; }
  return { dica: `Se ${vez} falou com você, toque na palavra que ouviu.`, palavras: true, max: 1, ouvindo: true, botoes: bt('Não entendi', 'modoNao', 'leve') };
}
const quantosMat = (n) => (n === 1 ? '1 material' : `${n} materiais`);

function baixo(e) {
  const s = situacao(e), minhas = [...e.maos[eu()]].map((r) => [r, R.palavraDe(ver(r))]).sort((a, b) => a[1].ordem - b[1].ordem), escolhendo = !s.ouvindo && (s.mat || s.casas || s.dar || s.palavras || s.fechadas);
  const marca = (r) => (s.dar ? r in sel.dar : sel.cartas.includes(r));
  const mats = [...e.mat[eu()]].sort((a, b) => ver(a) - ver(b) || (a < b ? -1 : 1)).map((r) => {
    const m = ver(r), on = s.mat || s.dar;
    return on ? `<button type="button" class="peca" data-a="carta" data-r="${r}" aria-pressed="${marca(r)}" aria-label="${MATERIAIS[m].nome}">${icone(`mat-${m}`)}${s.dar && r in sel.dar ? `<span class="para">${nome(sel.dar[r])}</span>` : ''}</button>` : `<span class="peca ${escolhendo && !s.casas ? 'apagada' : ''}" role="img" aria-label="${MATERIAIS[m].nome}">${icone(`mat-${m}`)}</span>`;
  }).join('');
  const casas = e.cons[eu()].map((c) => {
    const x = R.construcaoDe(ver(c.r)), so = c.v === undefined, on = s.dar || s.casas?.includes(c.r) || (s.fechadas && so), rot = `${ARTES[CONSTRUCOES[x].arte]}, custa ${descCusto(x)}${so ? ', só você vê' : ', aberta a todos'}`;
    return on ? `<button type="button" class="peca casa ${so ? 'so' : ''}" data-a="carta" data-r="${c.r}" aria-pressed="${marca(c.r)}" aria-label="${rot}">${recheio(x)}${s.dar && c.r in sel.dar ? `<span class="para">${nome(sel.dar[c.r])}</span>` : ''}</button>` : `<span class="peca casa ${so ? 'so' : ''} ${escolhendo ? 'apagada' : ''}" role="img" aria-label="${rot}">${recheio(x)}</span>`;
  }).join('');
  const mao = minhas.map(([r, p]) => { const dentro = `<b>${PALAVRAS[p.palavra]}</b><span>${icone(`ord-${p.ordem}`)}${ORDENS[p.ordem].nome}</span>`;
    return s.palavras ? `<button type="button" class="carta" data-a="carta" data-r="${r}" aria-pressed="${marca(r)}">${dentro}</button>` : `<span class="carta ${escolhendo || e.mesa[eu()] ? 'apagada' : ''}">${dentro}</span>`; }).join('');
  return `<section class="baixo" aria-label="Suas cartas"><p class="dica" role="status">${s.dica}</p>${s.antes || ''}<div class="meus">${mats}${casas}</div><div class="mao">${mao}</div>${s.botoes || ''}</section>`;
}

/** No fim, a pergunta. Quem abriu a sala vê as opções da última partida já marcadas, e os outros continuam vendo o resultado. */
const querem = (mando) => `<p class="pergunta">Querem jogar de novo?</p>${mando ? bt('Jogar de novo', 'deNovo') : `<p class="nota">${nome(anfitriao())} escolhe as opções e começa.</p>`}`;
function mostrarFim(nova) {
  const e = estado, ok = e.fim.ganhou, mando = anfitriao() === eu();
  document.title = ok ? 'Vocês venceram! | Babelês' : 'A obra parou | Babelês';
  if (nova && !ok) janela.close();
  por(`<div class="fim"><botao-conversa class="canto"></botao-conversa><h2>${ok ? 'Vocês se entenderam!' : 'A obra parou'}</h2>${desenhoDaTorre(e, nova)}
    <p>${ok ? `A torre está completa, com as 10 construções. Vocês precisaram de ${e.turno} ${e.turno === 1 ? 'turno' : 'turnos'}.` : `Saiu a última ideia da ${e.fim.camada + 1}ª camada, e ela ainda não estava pronta. Vocês ergueram ${e.torre.flat().length} de 10 construções.`}</p>
    ${querem(mando)}${bt('Sair para o início', 'sair', 'texto')}</div>`);
}

// ---------- toques ----------
const comecar = (ordem, primeiro, conf) => fazer((e) => {
  if (e && !['sala', 'fim'].includes(e.fase)) return null;
  return R.preparar({ partida: (e?.p || 0) + 1, ordem, primeiro: primeiro ?? ordem[R.acaso(ordem.length)], confusao: conf });
});
const jogada = (nomeDaJogada, ...args) => { const p = estado.p, n = estado.n; return fazer((e) => { if (!e || e.p !== p || e.fase !== 'jogo') return null; if (e.n !== n && !['entender', 'naoEntendi'].includes(nomeDaJogada)) return null; return R[nomeDaJogada](e, eu(), ...args); }); };
const lembrar = (e) => { preparo.conf = !!e.conf; preparo.ordem = [...e.ordem]; preparo.primeiro = null; };
const ACOES = {
  sobe: (b) => { const k = Number(b.dataset.i), o = preparo.ordem, j = (k + o.length - 1) % o.length, [x] = o.splice(k, 1); o.splice(j, 0, x); desenhar(); },
  primeiro: (b) => { preparo.primeiro = b.dataset.i === '' ? null : Number(b.dataset.i); desenhar(); },
  conf: (b) => { preparo.conf = b.dataset.i === '1'; desenhar(); },
  comecar: () => comecar(preparo.ordem.filter((i) => jogadores[i]?.online), preparo.primeiro, preparo.conf),
  // Joga de novo: traz as opções da última partida já marcadas, com os mesmos lugares e quem estava esperando.
  deNovo: () => { lembrar(estado); remontando = true; desenhar(); scrollTo(0, 0); },
  resultado: () => { remontando = false; desenhar(); scrollTo(0, 0); },
  paraSala: () => { lembrar(estado); return fazer((e) => ({ estado: { fase: 'sala', p: e.p } })); },
  convite: async () => {
    const url = `${location.origin}${location.pathname}#${sala.codigo}`;
    try { if (navigator.share) return void await navigator.share({ title: 'Babelês', text: `Entre na minha sala do Babelês: ${sala.codigo}`, url }); await navigator.clipboard.writeText(url); avisar('Link copiado'); }
    catch (e) { if (e.name !== 'AbortError') avisar(`Envie este código: ${sala.codigo}`); }
  },
  regras: () => abrirRegras(), desistir: () => sairDaSala(true), sair: () => sairDaSala(false), menu: () => abrirMenu(), palavras: () => abrirPalavras(),
  carta: (b) => {
    const r = b.dataset.r, s = situacao(estado);
    if (s.dar) { if (sel.dar[r] === sel.para) delete sel.dar[r]; else if (r in sel.dar || Object.keys(sel.dar).length < 3) sel.dar[r] = sel.para; else return avisar('Você pode dar no máximo 3 cartas.'); }
    else if (sel.cartas.includes(r)) sel.cartas = sel.cartas.filter((x) => x !== r);
    else sel.cartas = [...sel.cartas, r].slice(-s.max);
    desenhar();
  },
  para: (b) => { sel.para = Number(b.dataset.i); desenhar(); }, tirar: (b) => { sel.cartas = [Number(b.dataset.i)]; desenhar(); },
  voltar: () => { limparSelecao(); desenhar(); }, modoMostrar: () => { sel.modo = 'mostrar'; desenhar(); }, modoNao: () => { sel.modo = 'nao'; sel.cartas = []; desenhar(); },
  mostrarUma: () => jogada('mostrarUma', sel.cartas[0], ver), ideia: () => jogada('pegarIdeia'),
  entender: () => jogada('entender', sel.cartas[0], ver), naoEntendi: () => jogada('naoEntendi'),
  erguer: () => jogada('erguer', sel.cartas[0], ver), repartir: () => jogada('repartir', Object.entries(sel.dar).map(([r, para]) => ({ r, para })), ver),
  mostrarVarias: () => jogada('mostrarVarias', [...sel.cartas], ver), descartar: () => jogada('descartar', [...sel.cartas], ver),
  confundir: () => { const c = ver(estado.pend.r), a = R.castigo(estado, eu(), c); return jogada('confundir', a.descartar !== undefined ? [...sel.cartas] : sel.cartas[0] ?? a.tirar?.[0], ver); },
};
tela.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled || !sala || ocupado) return;
  const r = ACOES[b.dataset.a]?.(b);
  if (r instanceof Promise && b.classList.contains('bt')) { b.disabled = true; await r; if (b.isConnected) b.disabled = false; }
});

// ---------- janelas ----------
function abrir(html, acoes = {}) {
  janela.innerHTML = `<div class="jan">${html}</div>`;
  janela.onclick = (ev) => { const a = ev.target.closest('[data-a]')?.dataset.a; if (!a && ev.target !== janela) return; janela.close(); acoes[a]?.(); };
  if (!janela.open) janela.showModal(); janela.scrollTop = 0;
}
function abrirMenu() {
  const mando = anfitriao() === eu();
  abrir(`<h2 id="tit-janela">Sala ${sala.codigo}</h2><p>Se alguém cair, é só abrir o link de novo pelo mesmo celular.</p>${bt('Continuar jogando', 'fecha')}${bt('Como jogar', 'regras', 'leve')}${mando ? bt('Encerrar a partida', 'encerrar', 'texto') : ''}${bt('Sair para o início', 'sair', 'texto')}`,
    { regras: abrirRegras, sair: () => sairDaSala(false), encerrar: () => abrir(`<h2 id="tit-janela">Encerrar a partida?</h2><p>A torre se perde, e todos voltam para a sala.</p>${bt('Encerrar', 'sim')}${bt('Continuar jogando', 'fecha', 'leve')}`, { sim: () => ACOES.paraSala() }) });
}
const tabelaDePalavras = () => `<div class="tab">${ORDENS.map((o, i) => `<b>${PALAVRAS[i]}</b>${icone(`ord-${i}`)}<span><b style="font-family:inherit;font-size:inherit">${o.nome}</b>. ${o.faz}</span>`).join('')}</div>`;
function abrirPalavras() {
  abrir(`<h2 id="tit-janela">Palavras do jogo</h2><h3>No começo, para todos</h3>${tabelaDePalavras()}<h3>Palavras novas</h3><p class="palavras">${PALAVRAS.slice(4).map((x) => `<span class="ini">${x}</span>`).join('')}</p><p>Cada palavra nova pode ser qualquer uma das quatro ordens, conforme quem a tem. Uma pessoa pode até ter a mesma palavra em duas ordens.</p>${bt('Voltar', 'fecha')}`);
}
function abrirRegras() {
  abrir(`<h2 id="tit-janela">Como jogar</h2>
    <p>Vocês constroem a torre juntos: ou todos vencem, ou todos perdem. São 4 camadas, com 4, 3, 2 e 1 construções. Cada camada tem um monte de ideias ao lado e <b>precisa ficar pronta antes que ele acabe.</b></p>
    <h3>Na sua vez</h3>
    <ul><li>Use duas ações. Em cada uma, <b>fale uma palavra em voz alta</b> para alguém ou mostre a todos uma carta sua.</li><li>Depois, pegue uma ideia: uma construção ou uma palavra nova, que troca uma das suas.</li></ul>
    <h3>Quando falam com você</h3>
    <ul><li>Se você tem a palavra, toque nela. Todos a veem, e você cumpre a ordem.</li><li>Se não tem, toque em Não entendi. A ação se perde.</li></ul>
    <h3>As palavras do começo</h3>${tabelaDePalavras()}
    <p>No preparo, cada pessoa já troca uma delas em segredo. Com o tempo, a mesma palavra pode ser uma ordem para você e outra para o vizinho.</p>
    <h3>O que pode ser dito</h3>
    <p>Só as palavras do jogo, que estão sempre no botão Palavras. As suas palavras e construções fechadas são segredo: só mostre com uma ação ou com a ordem Mostrar. O jogo não anota o que já apareceu. <b>Prestem atenção e guardem de cabeça.</b></p>
    <h3>Vale lembrar</h3>
    <ul><li>Cada construção custa 3 materiais. Você guarda até 7.</li><li>As construções entram sempre na camada mais baixa que não está pronta.</li><li>Se você tiver a mesma palavra em duas cartas, escolha qual cumprir.</li></ul>
    <h3>Com cartas de Confusão</h3><p>Quem não entende uma ordem pega uma carta de Confusão, com um castigo para cumprir na hora.</p>
    <p class="nota">O tema vem de Gênesis 11:1–9, em que Deus confunde a língua dos construtores de Babel e a obra para.</p>${bt('Entendi', 'fecha')}`);
}

// Mantém a tela acesa durante a partida, quando o aparelho permite.
async function manterAcesa() { try { await navigator.wakeLock?.request('screen'); } catch { /* aparelho sem suporte */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && sala) manterAcesa(); });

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
