// Telas de Os Mercadores de Salomão. As regras ficam em regras.js e as salas em ../comum/salas.js.
import { conectar, limparCodigo, limparNome } from '../comum/salas.js';
import { firebaseConfig } from '../comum/firebase-config.js';
import { qrcode } from '../comum/qrcode.js';
import { ligarConversa, desligarConversa } from '../comum/conversa.js';
import * as R from './regras.js';
import { COR, cena, definicoes, figura } from './arte.js';

const { MERC, ORDEM, CAMELO } = R;
const $ = (s, raiz = document) => raiz.querySelector(s);
const tela = $('#tela');
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const guarda = {
  ler: (k) => { try { return localStorage.getItem(`salomao.${k}`) || ''; } catch { return ''; } },
  por: (k, v) => { try { v ? localStorage.setItem(`salomao.${k}`, v) : localStorage.removeItem(`salomao.${k}`); } catch { /* navegador sem armazenamento */ } },
};
$('#arte').innerHTML = definicoes();

let conexao = null;      // promessa da conexão com o serviço de salas
let sala = null;         // sala aberta
let jogadores = [null, null];
let estado = null;       // último estado mostrado
let chaveMostrada = '';  // evita animar de novo a mesma jogada
let ocupado = false;
let resultado = null;    // contagem da rodada que acabou
let novaRodadaPronta = false;
const cartas = new Map();
const sel = { mer: new Set(), mao: new Set(), cam: 0, camelos: false };

const salas = () => {
  conexao ||= conectar({ config: firebaseConfig, jogo: 'salomao', lugares: 2 }).catch((e) => { conexao = null; throw e; });
  return conexao;
};

let tAviso;
function avisar(texto) {
  const a = $('#aviso');
  a.textContent = texto; a.classList.add('vis');
  clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('vis'), 3600);
}
const mensagem = (e) => (e?.tipo ? e.message : 'Algo deu errado. Tente de novo.');
const eu = () => sala.lugar;
const nome = (q) => jogadores[q]?.nome || 'Rival';
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const agrupar = (ms) => ORDEM.filter((m) => ms.includes(m)).map((m) => R.quantos(ms.filter((x) => x === m).length, m));

// ---------- abertura ----------
/** O texto que apresenta a história, para alguém ler em voz alta. */
const CONTO = `<div class="conto"><p class="diz">Leia em voz alta para o seu rival:</p><p>Nos dias de Salomão, todos os caminhos levavam a Jerusalém.</p><p>De três em três anos, os navios voltavam cheios de ouro, prata e marfim. A rainha de Sabá chegou com uma caravana de camelos, e nunca mais se viram tantas especiarias juntas.</p><p>Uma corte assim precisa de alguém que compre e venda em nome do rei. A vaga é uma só, e dois mercadores acabam de abrir a tenda na mesma praça: vocês.</p><p>Quem vende cedo leva as melhores fichas. Quem espera junta mais cartas e ganha bônus, se o outro não chegar antes.</p><p>Olho no mercado, segredo sobre os camelos e boa sorte. O rei está vendo.</p><p class="ref">1 Reis 10:1–29</p></div>`;
function mostrarInicio({ convite = null } = {}) {
  document.title = 'Os Mercadores de Salomão';
  const antiga = guarda.ler('sala');
  const anfitriao = convite?.nomes?.find(Boolean);
  tela.innerHTML = `<div class="capa">${cena()}<form class="painel" novalidate>
    <h1>Os Mercadores de Salomão</h1>
    <p class="sub">${convite ? `${esc(anfitriao || 'Alguém')} convidou você para a sala ${esc(convite.codigo)}` : 'Trocas, vendas e caravanas para dois jogadores'}</p>
    ${convite ? '' : CONTO}
    <div class="campo"><label for="nome">Seu nome</label><input id="nome" maxlength="20" autocomplete="given-name" enterkeyhint="go" value="${esc(guarda.ler('nome'))}"></div>
    ${convite ? '<button class="bt" data-a="aceitar">Entrar na sala</button><button type="button" class="bt texto" data-a="outra">Abrir outra sala</button>'
      : `<div class="campo" id="cx-codigo" hidden><label for="codigo">Código da sala</label><input id="codigo" class="codigo" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>
      <button class="bt" data-a="abrir">Abrir sala</button>
      <button type="button" class="bt leve" data-a="codigo">Entrar com um código</button>
      ${antiga ? `<button type="button" class="bt texto" data-a="voltar">Voltar para a sala ${esc(antiga)}</button>` : ''}`}
    <p class="falha" role="alert"></p>
    <div class="par"><button type="button" class="bt texto" data-a="regras">Como jogar</button><a class="bt texto" href="../">Outros jogos</a></div></form></div>`;
  const form = $('form', tela), falha = $('.falha', tela), campo = $('#nome');
  const pronto = () => {
    const n = limparNome(campo.value);
    if (!n) { falha.textContent = 'Escreva seu nome primeiro.'; campo.focus(); return null; }
    guarda.por('nome', n); return n;
  };
  const tentar = async (botao, fazer) => {
    if (ocupado) return;
    ocupado = true; falha.textContent = '';
    const antes = botao.textContent; botao.disabled = true; botao.textContent = 'Conectando…';
    try { entrarNaSala(await fazer(await salas())); }
    catch (e) { falha.textContent = mensagem(e); botao.disabled = false; botao.textContent = antes; }
    finally { ocupado = false; }
  };
  const porCodigo = (botao) => {
    const cx = $('#cx-codigo');
    if (cx.hidden) { cx.hidden = false; $('#codigo').focus(); $('[data-a=abrir]', tela).hidden = true; botao.classList.remove('leve'); botao.textContent = 'Entrar na sala'; return; }
    const n = pronto(); if (!n) return;
    const c = limparCodigo($('#codigo').value);
    if (c.length < 4) { falha.textContent = 'O código tem 4 letras.'; $('#codigo').focus(); return; }
    tentar(botao, (s) => s.entrar(c, n));
  };
  form.onsubmit = (ev) => {
    ev.preventDefault();
    if (convite) { const n = pronto(); if (n) tentar($('[data-a=aceitar]', tela), (s) => s.entrar(convite.codigo, n)); return; }
    if (!$('#cx-codigo').hidden) return porCodigo($('[data-a=codigo]', tela));
    const n = pronto(); if (n) tentar($('[data-a=abrir]', tela), (s) => s.criar(n));
  };
  form.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'); if (!b) return;
    if (b.dataset.a === 'codigo') porCodigo(b);
    if (b.dataset.a === 'regras') abrirRegras();
    if (b.dataset.a === 'outra') { limparEndereco(); mostrarInicio(); }
    if (b.dataset.a === 'voltar') tentar(b, async (s) => {
      const c = await s.consultar(antiga);
      if (c.existe && c.meuLugar !== null) return s.entrar(antiga, 'x');
      guarda.por('sala', ''); throw Object.assign(new Error('Essa sala não existe mais.'), { tipo: 'inexistente' });
    });
  };
}
const limparEndereco = () => history.replaceState(null, '', location.pathname);

function entrarNaSala(nova) {
  sala = nova; estado = null; chaveMostrada = ''; resultado = null; novaRodadaPronta = false; cartas.clear(); limparSelecao();
  guarda.por('sala', sala.codigo);
  history.replaceState(null, '', `#${sala.codigo}`);
  sala.aoMudar(receber); ligarConversa(sala);
  manterAcesa();
}

// ---------- chegada de novidades ----------
let fila = Promise.resolve();
function receber(novo) { fila = fila.then(() => atualizar(novo)).catch((e) => { console.error(e); avisar(mensagem(e)); }); }

async function atualizar({ jogadores: js, estado: e, seq, conectado }) {
  if (!sala) return;
  const minha = sala;
  jogadores = js;
  document.body.dataset.rede = conectado ? 'ok' : 'fora';
  if (!e) { mostrarSala(); return; }
  await conhecer(e);
  if (sala !== minha) return;
  const chave = `${e.partida}.${e.rodada}.${seq}`;
  if (chave === chaveMostrada) { pintarPresenca(); return; }
  const nova = chaveMostrada !== '';
  chaveMostrada = chave; estado = e; ocupado = false; limparSelecao();
  if (e.fase === 'fim') {
    resultado = { e, r: R.contar(e, verBonus) }; novaRodadaPronta = false;
    mostrarMesa(nova); mostrarFim();
  } else {
    if ($('#fim').open && resultado) { novaRodadaPronta = true; pintarBotaoDoFim(); }
    mostrarMesa(nova);
    if (e.vez === eu() && nova && !$('#fim').open) { try { navigator.vibrate?.(60); } catch { /* sem vibração */ } }
  }
}
const chaveCarta = (e, id) => `${R.pilhaDoBaralho(e)}/${id}`;
const verEm = (e) => (id) => (id === 'c' ? CAMELO : cartas.get(chaveCarta(e, id)));
const ver = (id) => verEm(estado)(id);
let eBonus = null;
const verBonus = (t, i) => cartas.get(`${R.pilhaDeBonus(eBonus, t)}/${i}`);

// Busca no banco o que este jogador pode ver e ainda não conhece.
async function conhecer(e) {
  eBonus = e;
  const pb = R.pilhaDoBaralho(e);
  const pedir = [...e.mercado.filter((x) => typeof x === 'number'), ...e.maos[eu()]].map((id) => [pb, id]);
  for (const q of e.fase === 'fim' ? [0, 1] : [eu()]) for (const [t, i] of e.bonus[q]) pedir.push([R.pilhaDeBonus(e, t), i]);
  await Promise.all(pedir.filter(([p, i]) => !cartas.has(`${p}/${i}`)).map(async ([p, i]) => cartas.set(`${p}/${i}`, await sala.ler(p, i))));
}

// ---------- sala de espera ----------
function mostrarSala() {
  const completa = jogadores.every(Boolean);
  const link = `${location.origin}${location.pathname}#${sala.codigo}`;
  const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
  document.title = `Sala ${sala.codigo} | Os Mercadores de Salomão`;
  tela.innerHTML = `<div class="sala"><botao-conversa class="canto"></botao-conversa>
    <h2>${completa ? 'Caravanas prontas' : 'Sua sala está aberta'}</h2>
    ${completa ? '' : `<p>Peça para o outro jogador ler com a câmera do celular, ou digitar o código no jogo.</p>
    <div class="qr" role="img" aria-label="QR code para entrar na sala">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>`}
    <p class="cod" aria-label="Código da sala: ${[...sala.codigo].join(' ')}">${sala.codigo}</p>
    <div class="lugares">${jogadores.map((j, i) => (j ? `<div class="lugar">${figura('camelo')}<b>${esc(j.nome)}</b><span>${i === eu() ? 'você' : j.online ? 'na sala' : 'desconectou'}</span></div>` : `<div class="lugar vago">${figura('camelo')}<b>Esperando…</b><span>lugar vago</span></div>`)).join('')}</div>
    ${completa ? '<button class="bt" data-a="dar">Distribuir as cartas</button>' : '<button class="bt leve" data-a="convite">Enviar o convite</button>'}
    <div class="par"><button class="bt texto" data-a="regras">Como jogar</button><button class="bt texto" data-a="desistir">Sair da sala</button></div></div>`;
  $('.sala', tela).onclick = async (ev) => {
    const a = ev.target.closest('[data-a]')?.dataset.a;
    if (a === 'regras') abrirRegras();
    if (a === 'convite') convidar(link);
    if (a === 'desistir') { const s = sala; sala = null; desligarConversa(); guarda.por('sala', ''); limparEndereco(); mostrarInicio(); try { await s.desistir(); } catch { /* sem rede */ } }
    if (a === 'dar') darCartas(ev.target.closest('button'), () => R.distribuir({ partida: 1, rodada: 1, selos: [0, 0], primeiro: R.sortearQuemComeca() }));
  };
}
async function convidar(link) {
  try {
    if (navigator.share) return void await navigator.share({ title: 'Os Mercadores de Salomão', text: `Entre na minha sala: ${sala.codigo}`, url: link });
    await navigator.clipboard.writeText(link); avisar('Link copiado');
  } catch (e) { if (e.name !== 'AbortError') avisar(`Envie este código: ${sala.codigo}`); }
}
async function darCartas(botao, preparar) {
  if (ocupado) return;
  ocupado = true; botao.disabled = true;
  try { const d = preparar(); await sala.publicar(d.estado, d); }
  catch (e) { if (e.tipo !== 'desatualizado') { avisar(mensagem(e)); botao.disabled = false; } }
  finally { ocupado = false; }
}

// ---------- mesa ----------
const selosDe = (q, selos) => `<span class="selos" role="img" aria-label="${selos[q]} de 2 selos">${[0, 1].map((i) => `<svg class="${i < selos[q] ? '' : 'falta'}" viewBox="0 0 64 64"><use href="#d-selo"/></svg>`).join('')}</span>`;
const carta = (m, attrs, rotulo) => `<button class="carta" style="--c:${COR[m][0]}" aria-pressed="false" aria-label="${rotulo}" ${attrs}>${figura(m)}</button>`;
function resumirFichas(vs) {
  const g = [];
  for (const v of vs) { if (g.at(-1)?.v === v) g.at(-1).n++; else g.push({ v, n: 1 }); }
  return g.map(({ v, n }) => (n > 3 ? `<i>${v}×${n}</i>` : `<i>${v}</i>`.repeat(n))).join('');
}
function descrever(u) {
  if (!u) return estado.vez === eu() ? 'Você começa a rodada.' : `${esc(nome(estado.vez))} começa a rodada.`;
  const q = u.quem === eu() ? 'Você' : esc(nome(u.quem));
  if (u.t === 'pegar') return `${q} pegou ${R.quantos(1, u.pegou[0])}.`;
  if (u.t === 'camelos') return `${q} levou ${R.camelos(u.n)}.`;
  if (u.t === 'trocar') return `${q} deu ${juntar([...agrupar(u.deu), ...(u.camelos ? [R.camelos(u.camelos)] : [])])} por ${juntar(agrupar(u.pegou))}.`;
  return `${q} vendeu ${R.quantos(u.n, u.m)} por ${u.siclos} siclos${u.bonus ? ' e um bônus' : ''}.`;
}
const meusSiclos = () => estado.fichas[eu()].reduce((s, [, v]) => s + v, 0) + estado.bonus[eu()].reduce((s, [t, i]) => s + verBonus(t, i), 0);
const minhaMao = () => [...estado.maos[eu()]].sort((a, b) => ORDEM.indexOf(ver(a)) - ORDEM.indexOf(ver(b)) || a - b);

function mostrarMesa(animar) {
  const e = estado, r = R.rival(eu()), u = e.ultima, nf = e.fichas[r].length + e.bonus[r].length;
  const mexidas = animar && u ? (u.pos || []) : animar && !u ? [0, 1, 2, 3, 4] : [];
  tela.innerHTML = `<div class="mesa">
    <header class="faixa"><span class="nome">${esc(nome(r))}</span>${selosDe(r, e.selos)}
      <span class="dados num"><b>${e.maos[r].length}</b> ${e.maos[r].length === 1 ? 'carta' : 'cartas'}, <b>${nf}</b> ${nf === 1 ? 'ficha' : 'fichas'}</span>
      <botao-conversa></botao-conversa><button class="mais" data-a="menu" aria-label="Abrir menu"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="12" cy="19" r="2.200"/></svg></button></header>
    <p class="ultima ${animar ? 'nova' : ''}" aria-live="polite">${descrever(u)}</p>
    <section class="tesouro" aria-label="Fichas à venda">${ORDEM.map((m) => {
      const f = R.fichasRestantes(e, m);
      return `<div class="pilha ${f.length ? '' : 'vazia'}" style="--c:${COR[m][0]};--t:${COR[m][1]}" role="img" aria-label="${MERC[m].nome}: ${f.length ? `fichas ${f.join(', ')}` : 'acabou'}"><div class="fig">${figura(m)}</div><span class="moeda topo num">${f[0] ?? '0'}</span><span class="resto num">${resumirFichas(f.slice(1)) }</span></div>`;
    }).join('')}</section>
    <div class="linha num"><span class="bon"><b>Bônus</b>${[3, 4, 5].map((t) => `<span aria-label="Venda de ${t}${t === 5 ? ' ou mais' : ''} cartas: restam ${R.BONUS[t].length - e.bonusTopo[t]} fichas">${t}${t === 5 ? '+' : ''} cartas <b>×${R.BONUS[t].length - e.bonusTopo[t]}</b></span>`).join('')}</span></div>
    <section class="mercado" aria-label="Mercado"><div class="linha"><b>Mercado</b><span class="num">Baralho: <b>${R.BARALHO - e.topo}</b></span></div>
      <div class="cartas">${e.mercado.map((id, p) => {
        if (id === null) return '<span class="carta espera"></span>';
        const m = ver(id);
        return carta(m, `data-pos="${p}"`, m === CAMELO ? 'Camelo no mercado' : `${MERC[m].nome} no mercado`);
      }).join('')}</div></section>
    <section class="acao"></section>
    <section class="maos" aria-label="Sua mão"><div class="eu"><span class="quem"><span class="nome">Você</span>${selosDe(eu(), e.selos)}<span class="conta num" aria-label="${meusSiclos()} siclos"><svg viewBox="0 0 24 24" aria-hidden="true"><use href="#d-moeda"/></svg>${meusSiclos()}</span></span><span class="camelos num"></span></div>
      <div class="cartas">${minhaMao().map((id) => carta(ver(id), `data-id="${id}"`, `${MERC[ver(id)].nome} na sua mão`)).join('') || '<p class="vazio">Sua mão está vazia.</p>'}</div></section></div>`;
  for (const p of mexidas) { const c = $(`[data-pos="${p}"]`, tela); if (c) { c.classList.add('nova'); c.style.animationDelay = `${p * 50}ms`; } }
  $('.mesa', tela).onclick = tocar;
  pintarPresenca(); pintarSelecao();
  document.title = e.fase === 'jogando' && e.vez === eu() ? 'Sua vez! | Mercadores de Salomão' : 'Os Mercadores de Salomão';
}
function pintarPresenca() {
  const n = $('.mesa header .nome', tela);
  if (n) n.classList.toggle('fora', !!jogadores[R.rival(eu())] && !jogadores[R.rival(eu())].online);
}
function limparSelecao() { sel.mer.clear(); sel.mao.clear(); sel.cam = 0; sel.camelos = false; }

function tocar(ev) {
  const a = ev.target.closest('[data-a]');
  if (a) {
    const f = { menu: abrirMenu, jogar, limpar: () => { limparSelecao(); pintarSelecao(); }, menos: () => { sel.cam--; pintarSelecao(); }, mais: () => { sel.cam++; pintarSelecao(); } }[a.dataset.a];
    if (f) f();
    return;
  }
  const c = ev.target.closest('.carta');
  if (!c || ocupado || estado.fase !== 'jogando') return;
  if (estado.vez !== eu()) { avisar(`É a vez de ${nome(estado.vez)}.`); return; }
  const alterna = (s, v) => (s.has(v) ? s.delete(v) : s.add(v));
  if (c.dataset.pos !== undefined) {
    const p = Number(c.dataset.pos);
    if (ver(estado.mercado[p]) === CAMELO) { const ligar = !sel.camelos; limparSelecao(); sel.camelos = ligar; }
    else { sel.camelos = false; alterna(sel.mer, p); if (!sel.mer.size) sel.cam = 0; }
  } else if (c.dataset.id !== undefined) { sel.camelos = false; alterna(sel.mao, Number(c.dataset.id)); }
  pintarSelecao();
}

// Descobre qual jogada as cartas escolhidas formam.
function lerSelecao() {
  const pos = [...sel.mer].sort(), ids = [...sel.mao];
  if (sel.camelos) return { a: { t: 'camelos' }, texto: `Levar ${R.camelos(estado.mercado.filter((x) => ver(x) === CAMELO).length)}` };
  if (!pos.length && !ids.length) return { dica: 'Sua vez! Escolha cartas do mercado ou da sua mão.', vez: true };
  if (!pos.length) {
    if (new Set(ids.map(ver)).size > 1) return { dica: 'Para vender, escolha um tipo só. Para trocar, escolha também no mercado.' };
    const m = ver(ids[0]);
    if (ids.length < MERC[m].minimo) return { dica: `${MERC[m].nome}: a venda é de 2 ou mais. Escolha outra igual.` };
    const f = R.fichasRestantes(estado, m).slice(0, ids.length).reduce((s, v) => s + v, 0);
    const t = Math.min(ids.length, 5);
    const temBonus = t >= 3 && estado.bonusTopo[t] < R.BONUS[t].length;
    return { a: { t: 'vender', ids }, texto: `Vender ${R.quantos(ids.length, m)}`, extra: `${f} siclos${temBonus ? ` + bônus de ${t}${t === 5 ? '+' : ''} cartas` : ''}` };
  }
  const dou = ids.length + sel.cam;
  if (pos.length === 1 && !dou) {
    if (estado.maos[eu()].length >= R.LIMITE_DA_MAO) return { dica: 'Sua mão já tem 7 cartas. Venda, troque ou leve camelos.' };
    return { a: { t: 'pegar', pos: pos[0] }, texto: `Pegar ${R.quantos(1, ver(estado.mercado[pos[0]]))}` };
  }
  const repetida = ids.map(ver).find((m) => pos.some((p) => ver(estado.mercado[p]) === m));
  if (repetida) return { dica: `Não dá para pegar e devolver ${MERC[repetida].varios} na mesma troca.` };
  if (estado.maos[eu()].length - ids.length + pos.length > R.LIMITE_DA_MAO) return { dica: 'Você passaria de 7 cartas na mão. Dê mais cartas e menos camelos.' };
  const falta = pos.length - dou;
  if (falta > 0) return { dica: `Para trocar, dê mais ${falta} ${falta === 1 ? 'carta ou camelo' : 'cartas ou camelos'}.` };
  if (falta < 0 || pos.length < 2) return { dica: `Para trocar, escolha mais ${Math.max(-falta, 1)} no mercado.` };
  return { a: { t: 'trocar', pos, dar: ids, camelos: sel.cam }, texto: `Trocar ${pos.length} por ${pos.length}` };
}

function pintarSelecao() {
  const minhaVez = estado.fase === 'jogando' && estado.vez === eu();
  const meus = estado.camelos[eu()];
  sel.cam = Math.max(0, Math.min(sel.cam, meus));
  for (const c of tela.querySelectorAll('.carta[data-pos]')) {
    const p = Number(c.dataset.pos);
    c.setAttribute('aria-pressed', sel.mer.has(p) || (sel.camelos && ver(estado.mercado[p]) === CAMELO));
  }
  for (const c of tela.querySelectorAll('.carta[data-id]')) c.setAttribute('aria-pressed', sel.mao.has(Number(c.dataset.id)));
  const trocando = minhaVez && sel.mer.size > 0 && meus > 0;
  $('.camelos', tela).innerHTML = trocando
    ? `<button class="passo" data-a="menos" aria-label="Dar menos um camelo" ${sel.cam ? '' : 'disabled'}>−</button><span aria-live="polite">Dar ${sel.cam} de ${meus}</span><button class="passo" data-a="mais" aria-label="Dar mais um camelo" ${sel.cam < meus ? '' : 'disabled'}>+</button><span class="fig" aria-hidden="true">${figura('camelo')}</span>`
    : `<span>${R.camelos(meus)}</span><span class="fig" aria-hidden="true">${figura('camelo')}</span>`;
  const cx = $('.acao', tela);
  if (estado.fase === 'fim') { cx.innerHTML = '<button class="bt" data-a="fim">Ver o resultado da rodada</button>'; $('button', cx).onclick = mostrarFim; return; }
  if (!minhaVez) { cx.innerHTML = `<p class="dica">Vez de ${esc(nome(estado.vez))}</p>`; return; }
  const j = lerSelecao();
  const limpa = '<button class="limpa" data-a="limpar" aria-label="Desfazer a escolha"><svg viewBox="0 0 20 20"><path d="M3 3L17 17M17 3L3 17"/></svg></button>';
  cx.innerHTML = j.a ? `<div class="duo"><button class="bt" data-a="jogar"><span>${j.texto}${j.extra ? `<small>${j.extra}</small>` : ''}</span></button>${limpa}</div>`
    : j.vez ? `<p class="dica vez">${j.dica}</p>` : `<div class="duo"><p class="dica">${j.dica}</p>${limpa}</div>`;
}

async function jogar() {
  if (ocupado) return;
  const j = lerSelecao(); if (!j.a) return;
  let r;
  try { r = R.aplicar(estado, eu(), j.a, ver); } catch (e) { avisar(e.message); return; }
  ocupado = true; const b = $('[data-a=jogar]', tela); if (b) b.disabled = true;
  try { await sala.publicar(r.estado, { revelar: r.revelar }); }
  catch (e) { avisar(mensagem(e)); if (b?.isConnected) b.disabled = false; }
  finally { ocupado = false; }
}

// ---------- fim da rodada ----------
function mostrarFim() {
  const { e, r } = resultado, d = $('#fim');
  const q = (i) => (i === eu() ? 'Você' : esc(nome(i)));
  const ordem = [eu(), R.rival(eu())];
  const ganhei = r.vencedor === eu();
  const titulo = r.campeao !== null ? (r.campeao === eu() ? 'Você é o mercador oficial do rei!' : `${esc(nome(r.campeao))} venceu a partida`)
    : r.vencedor === null ? 'Empate total' : ganhei ? 'Você ganhou o Selo do Rei' : `${esc(nome(r.vencedor))} ganhou o Selo do Rei`;
  const porque = e.motivo === 'fichas' ? 'Três mercadorias esgotaram.' : 'O baralho acabou.';
  const desempate = r.desempate === 'bonus' ? ' Desempate por fichas de bônus.' : r.desempate === 'fichas' ? ' Desempate por fichas de mercadoria.' : r.vencedor === null ? ' Ninguém leva o selo e a rodada se repete.' : '';
  const linha = (fig, rotulo, f) => `<tr><td>${fig ? `<span class="fig">${figura(fig)}</span>` : ''}${rotulo}</td>${ordem.map((i) => `<td class="num">${f(r.lados[i], i)}</td>`).join('')}</tr>`;
  d.innerHTML = `<div class="jan"><botao-conversa class="canto"></botao-conversa><div class="trof"><svg viewBox="0 0 64 64" aria-hidden="true"><use href="#d-selo"/></svg><h2 id="tit-fim">${titulo}</h2><p>${porque}${desempate}</p></div>
    <table class="placar"><thead><tr><th>Rodada ${e.rodada}</th>${ordem.map((i) => `<th>${q(i)}</th>`).join('')}</tr></thead><tbody>
    ${ORDEM.map((m) => linha(m, MERC[m].curto, (l) => l.porMerc[m])).join('')}
    ${linha('', 'Bônus', (l) => `${l.totalBonus}${l.bonus.length ? ` <small>(${l.bonus.map((b) => b.valor).join('+')})</small>` : ''}`)}
    ${linha('camelo', 'Caravana <small>(camelos)</small>', (l) => `${l.saba} <small>(${l.camelos})</small>`)}
    <tr class="total"><td>Siclos</td>${ordem.map((i) => `<td class="num">${r.lados[i].total}</td>`).join('')}</tr>
    <tr class="total"><td>Selos</td>${ordem.map((i) => `<td><span style="display:inline-flex">${selosDe(i, r.selos)}</span></td>`).join('')}</tr></tbody></table>
    <div class="pe"><p class="nota" role="status"></p><button class="bt"></button></div></div>`;
  pintarBotaoDoFim();
  if (!d.open) d.showModal();
  d.scrollTop = 0;
}
function pintarBotaoDoFim() {
  const { e, r } = resultado, d = $('#fim'), b = $('.bt', d);
  b.disabled = false;
  if (novaRodadaPronta) {
    $('.nota', d).textContent = 'As cartas já foram distribuídas.';
    b.textContent = 'Ir para a mesa'; b.onclick = () => d.close();
  } else {
    $('.nota', d).textContent = r.campeao !== null ? 'Querem jogar de novo?' : r.vencedor === null ? '' : 'Quem perdeu começa a próxima.';
    b.textContent = r.campeao !== null ? 'Jogar de novo' : 'Próxima rodada';
    b.onclick = async () => { await darCartas(b, () => R.proximaRodada(e, r)); if (estado !== e || novaRodadaPronta) d.close(); };
  }
}

// ---------- janelas ----------
function abrirMenu() {
  const d = $('#menu');
  d.innerHTML = `<div class="jan"><h2>Sala ${sala.codigo}</h2><p>Se alguém cair da partida, é só abrir o link de novo e entrar pelo mesmo celular.</p>
    <button class="bt" data-a="ok">Continuar jogando</button><button class="bt leve" data-a="regras">Como jogar</button><button class="bt texto" data-a="sair">Sair para o início</button></div>`;
  d.onclick = async (ev) => {
    const a = ev.target.closest('[data-a]')?.dataset.a;
    if (a || ev.target === d) d.close();
    if (a === 'regras') abrirRegras();
    if (a === 'sair') { const s = sala; sala = null; desligarConversa(); estado = null; limparEndereco(); mostrarInicio(); await s.sair(); }
  };
  d.showModal();
}
function abrirRegras() {
  const d = $('#regras');
  d.innerHTML = `<div class="jan"><h2 id="tit-regras">Como jogar</h2>
    <p>Vocês são mercadores na corte de Salomão. Quem juntar mais siclos na rodada ganha um Selo do Rei. <b>Com 2 selos, vence a partida.</b></p>
    <h3>Na sua vez, faça uma coisa</h3>
    <ul><li><b>Pegar</b> uma mercadoria do mercado.</li><li><b>Trocar</b> duas ou mais: dê o mesmo número de cartas da mão, de camelos ou dos dois. Não vale pegar e devolver a mesma mercadoria.</li>
    <li><b>Levar os camelos:</b> todos os que estiverem no mercado.</li><li><b>Vender</b> cartas iguais. Você leva as fichas mais altas que restam daquela mercadoria.</li></ul>
    <h3>Vale lembrar</h3>
    <ul><li>A mão tem no máximo 7 cartas. Camelos não contam.</li><li>Pedras, ouro e prata só são vendidos de 2 em diante.</li>
    <li>Vender 3, 4 ou 5 cartas ou mais dá um bônus surpresa: de 1 a 3, de 4 a 6 ou de 8 a 10 siclos.</li><li>Seu rival não vê quantos camelos nem quantos siclos você tem.</li></ul>
    <h3>Fim da rodada</h3>
    <ul><li>Acaba quando 3 mercadorias ficam sem fichas ou quando o baralho não consegue repor o mercado.</li><li>Quem tiver mais camelos ganha a Caravana de Sabá, que vale 5 siclos. Em empate, ninguém ganha.</li>
    <li>Se os siclos empatarem, vence quem tem mais fichas de bônus e, depois, mais fichas de mercadoria.</li></ul>
    <p>O tema vem de 1 Reis 10, que fala das caravanas de camelos, dos mercadores e da fartura de prata e cedro no reino de Salomão.</p>
    <button class="bt">Entendi</button></div>`;
  $('.bt', d).onclick = () => d.close();
  d.onclick = (ev) => { if (ev.target === d) d.close(); };
  d.showModal(); d.scrollTop = 0;
}

// Mantém a tela acesa durante a partida, quando o aparelho permite.
let trava = null;
async function manterAcesa() { try { trava = await navigator.wakeLock?.request('screen'); } catch { trava = null; } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && sala) manterAcesa(); });

// ---------- começo ----------
async function comecar() {
  const codigo = limparCodigo(location.hash.slice(1));
  if (codigo.length < 4) { mostrarInicio(); return; }
  tela.innerHTML = `<div class="sala"><h2>Procurando a sala</h2><p class="cod">${esc(codigo)}</p></div>`;
  try {
    const s = await salas();
    const c = await s.consultar(codigo);
    if (c.existe && c.meuLugar !== null) { entrarNaSala(await s.entrar(codigo, 'x')); return; }
    if (c.existe && !c.cheia) { mostrarInicio({ convite: { codigo, nomes: c.nomes } }); return; }
    limparEndereco(); mostrarInicio();
    $('.falha', tela).textContent = c.existe ? 'Essa sala já está completa.' : `Não existe uma sala com o código ${codigo}.`;
  } catch (e) { mostrarInicio({ convite: { codigo, nomes: [] } }); $('.falha', tela).textContent = mensagem(e); }
}
addEventListener('hashchange', () => { const c = limparCodigo(location.hash.slice(1)); if (c && c !== sala?.codigo) location.reload(); });
comecar();
