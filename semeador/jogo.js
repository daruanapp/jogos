// Telas de O Semeador. As regras ficam em regras.js e as salas em ../comum/salas.js.
import { conectar, limparCodigo, limparNome } from '../comum/salas.js';
import { firebaseConfig } from '../comum/firebase-config.js';
import { qrcode } from '../comum/qrcode.js';
import { ligarConversa, desligarConversa } from '../comum/conversa.js';
import * as R from './regras.js';
import { cena, dado, definicoes, fruto, icone, terreno } from './arte.js';

const { CARTAS, TERRENOS, REGIOES, ORACOES, CAMINHOS } = R;
const $ = (s, raiz = document) => raiz.querySelector(s);
const tela = $('#tela'), janela = $('#janela'), evento = $('#evento');
const CORES = ['#9B2D4A', '#2D5BA6', '#6D4593', '#12706A', '#B8490F', '#3A3A3A'];

const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const guarda = {
  ler: (k) => { try { return localStorage.getItem(`semeador.${k}`) || ''; } catch { return ''; } },
  por: (k, v) => { try { v ? localStorage.setItem(`semeador.${k}`, v) : localStorage.removeItem(`semeador.${k}`); } catch { /* navegador sem armazenamento */ } },
};
$('#arte').innerHTML = definicoes();

let conexao = null, sala = null, jogadores = [], estado = null, ocupado = false, ultimaTela = '', chaveVista = '';
let compra = [], aberta = null, fila = Promise.resolve();     // compra: o que marquei para comprar. aberta: o terreno na janela
const cartas = new Map();                                     // o que este celular já pode ver
let remontando = false; // a partida acabou, e quem abriu a sala está escolhendo as opções da próxima
// As opções da partida: o valor sugerido vem das simulações, e quem abre a sala pode mudar.
const SUGESTAO = { mao: R.MAO, meta: R.META, dados: R.DADOS, seca: R.SECA, bonus: R.BONUS };
const preparo = { ordem: [], primeiro: null, ...SUGESTAO };
const passavel = { mao: (v) => R.MAOS.includes(v), meta: (v) => v >= R.METAS[0] && v <= R.METAS[1], dados: (v) => v >= R.DADOS_LIM[0] && v <= R.DADOS_LIM[1], seca: (v) => R.SECAS.includes(v), bonus: (v) => R.BONUS_OP.includes(v) };
const opcoesDe = (o) => Object.fromEntries(Object.keys(SUGESTAO).map((k) => [k, o[k]]));
try { const o = JSON.parse(guarda.ler('opcoes2')); for (const k in SUGESTAO) if (passavel[k](o[k])) preparo[k] = o[k]; } catch { /* primeira vez */ }

const salas = () => (conexao ||= conectar({ config: firebaseConfig, jogo: 'semeador', lugares: R.MAX }).catch((e) => { conexao = null; throw e; }));
let tAviso;
function avisar(texto) {
  const a = $('#aviso'); a.textContent = texto; a.classList.add('vis');
  clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('vis'), 3600);
}
const mensagem = (e) => (e?.tipo || e instanceof R.JogadaInvalida ? e.message : 'Algo deu errado. Tente de novo.');
const eu = () => sala.lugar;
const nome = (q) => esc(jogadores[q]?.nome || 'Alguém');
const cor = (q) => `--d:${CORES[q]}`;
const Q = (q) => (q === eu() ? 'Você' : `<b>${nome(q)}</b>`);
const de = (q) => (q === eu() ? 'seu' : `de ${nome(q)}`);
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const n1 = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const maiuscula = (t) => t[0].toUpperCase() + t.slice(1);
const ver = (r) => cartas.get(r);
const jogando = () => estado.ordem.includes(eu());
const minhaVez = () => estado.fase === 'jogo' && estado.vez === eu();
const anfitriao = () => { const o = jogadores.findIndex((j) => j?.online); return o >= 0 ? o : jogadores.findIndex(Boolean); };
const bt = (texto, a, cls = '', extra = '') => `<button type="button" class="bt ${cls}" data-a="${a}" ${extra}>${texto}</button>`;
const chip = (texto, a, i, on) => `<button type="button" class="chip" data-a="${a}" data-i="${i}" aria-pressed="${on}">${texto}</button>`;
const lugar = (t) => `${TERRENOS[t.tipo].nome} em ${REGIOES[t.reg]}`;
const tempo = (ms) => { const m = Math.round(ms / 60000); return m < 1 ? 'menos de 1 min' : m < 60 ? `${m} min` : `${Math.floor(m / 60)} h ${String(m % 60).padStart(2, '0')} min`; };

// ---------- abertura ----------
/** O texto que apresenta a história, para alguém ler em voz alta. */
const CONTO = `<div class="conto"><p class="diz">Leia em voz alta para o grupo:</p><p>Um semeador saiu para semear.</p><p>Parte da semente caiu à beira do caminho, e os pássaros comeram. Parte caiu entre as pedras, brotou depressa e secou. Parte caiu entre os espinhos e foi sufocada. E parte caiu em boa terra, e deu muito fruto.</p><p>Hoje, quem segura a semente são vocês. Os quatro solos estão espalhados por Jerusalém, Jericó, Belém e Betânia, e cada um escolhe onde vai plantar.</p><p>Só que ninguém manda no céu. O sol que faz crescer também seca, e a chuva que rega também afoga.</p><p>Plantem, esperem e orem. E, quando o trigo amadurecer, não demorem para colher.</p><p class="ref">Mateus 13:1–23</p></div>`;
function mostrarInicio({ convite = null, falha = '' } = {}) {
  document.title = 'O Semeador'; ultimaTela = '';
  const antiga = guarda.ler('sala'), quem = convite?.nomes?.find(Boolean);
  tela.innerHTML = `<div class="capa">${cena()}<form class="painel" novalidate>
    <h1>O Semeador</h1>
    <p class="sub">${convite ? `${esc(quem || 'Alguém')} convidou você para a sala ${esc(convite.codigo)}` : 'Quatro solos, sol, chuva e fé. Plantem, esperem e colham antes que o clima leve tudo. De 2 a 5 jogadores.'}</p>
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
  sala = nova; estado = null; ultimaTela = ''; chaveVista = ''; cartas.clear(); compra = []; aberta = null; Object.assign(preparo, { ordem: [], primeiro: null });
  guarda.por('sala', sala.codigo); history.replaceState(null, '', `#${sala.codigo}`);
  sala.aoMudar((n) => { fila = fila.then(() => atualizar(n)).catch((e) => { console.error(e); avisar(mensagem(e)); }); });
  ligarConversa(sala);
  manterAcesa();
}
async function sairDaSala(liberar) {
  if (estado?.ordem && !estado.ordem.includes(eu())) liberar = true; // quem só assistia devolve o lugar
  const s = sala; sala = null; estado = null; desligarConversa(); remontando = false; limparEndereco(); if (liberar) guarda.por('sala', ''); janela.close(); evento.close(); mostrarInicio();
  try { await (liberar ? s.desistir() : s.sair()); } catch { /* sem rede */ }
}

// ---------- chegada de novidades ----------
async function atualizar({ jogadores: js, estado: e, conectado }) {
  if (!sala) return;
  const minha = sala; jogadores = js; document.body.dataset.rede = conectado ? 'ok' : 'fora';
  if (!e || e.fase === 'sala') { if (estado?.ordem) { janela.close(); evento.close(); } estado = e; chaveVista = ''; remontando = false; desenhar(); return; }
  // busca no banco as cartas abertas e as minhas, se ainda não as conheço
  await Promise.all([...e.oferta, ...(e.maos[eu()] || [])].filter((r) => !cartas.has(r)).map(async (r) => { const [p, i] = r.split('/'); cartas.set(r, await sala.ler(p, i)); }));
  if (sala !== minha) return;
  const chave = `${e.p}.${e.n}`, nova = chave !== chaveVista, antes = estado;
  estado = e; chaveVista = chave; if (e.fase !== 'fim') remontando = false;
  if (nova) compra = [];
  const seguiu = antes?.terras && antes.p === e.p && e.n === antes.n + 1;
  desenhar(nova && seguiu ? tocados(e.ult) : []); document.body.dataset.n = chave;
  if (!nova) return;
  if (!antes?.terras || antes.p !== e.p) { janela.close(); evento.close(); aberta = null; scrollTo(0, 0); if (minhaVez()) vibrar(); return; }
  if (seguiu && ['clima', 'colheu', 'orou'].includes(e.ult.t)) {
    if (e.ult.q === eu() || aberta !== null) { janela.close(); aberta = null; }
    if (!janela.open) mostrarEvento(e);
  } else if (e.ult.q === eu()) evento.close();
  if (aberta !== null && janela.open) abrirTerra(aberta);
  if (minhaVez() && antes.vez !== eu()) vibrar();
}
const tocados = (u) => (u.t === 'clima' ? [...new Set((u.rolos || []).flatMap((r) => r.fx.map((f) => f.i)))] : u.i !== undefined ? [u.i] : []);
const vibrar = () => { try { navigator.vibrate?.(60); } catch { /* sem vibração */ } };
/** Publica uma jogada. Se a mesa mudou no meio do caminho, refaz sobre a mesa nova. */
async function fazer(fn) {
  if (ocupado || !sala) return false;
  ocupado = true;
  try { return await sala.mudar((e) => fn(e)); }
  catch (e) { avisar(mensagem(e)); if (!(e instanceof R.JogadaInvalida) && !e?.tipo) console.error(e); return false; }
  finally { ocupado = false; }
}
const jogada = (fn) => { const { p, n } = estado; return fazer((e) => (!e || e.p !== p || e.n !== n || e.fase !== 'jogo' ? null : fn(e))); };

// ---------- desenho ----------
function por(html) { if (html === ultimaTela) return; const y = scrollY; ultimaTela = html; tela.innerHTML = html; scrollTo(0, y); }
function desenhar(mudou = []) {
  if (!sala) return;
  if (!estado || estado.fase === 'sala') return mostrarSala();
  if (estado.fase === 'fim') return remontando && anfitriao() === eu() ? mostrarSala() : mostrarFim();
  mostrarMesa(mudou);
}

const escolha = (titulo, k, lista) => `<div class="opcao"><b>${titulo}</b><div class="chips">${lista.map((v) => chip(v, 'opcao', `${k}:${v}`, preparo[k] === v)).join('')}</div><p class="nota">Sugestão: ${SUGESTAO[k]}.</p></div>`;
const ajuste = (titulo, k, menos, mais, nota = `Sugestão: ${SUGESTAO[k]}.`) => `<div class="opcao"><b>${titulo}</b><div class="passo"><button type="button" data-a="ajusta" data-i="${k}:-1" aria-label="${menos}">−</button><output>${preparo[k]}</output><button type="button" data-a="ajusta" data-i="${k}:1" aria-label="${mais}">+</button></div><p class="nota">${nota}</p></div>`;
function mostrarSala() {
  const link = `${location.origin}${location.pathname}#${sala.codigo}`, dono = anfitriao(), mando = dono === eu(), gente = jogadores.map((j, i) => (j ? i : -1)).filter((i) => i >= 0);
  preparo.ordem = [...preparo.ordem.filter((i) => gente.includes(i)), ...gente.filter((i) => !preparo.ordem.includes(i))];
  const n = gente.length, lista = mando ? preparo.ordem : gente, ligados = lista.filter((i) => jogadores[i].online);
  if (!ligados.includes(preparo.primeiro)) preparo.primeiro = null;
  const qr = qrcode(0, 'M'); qr.addData(link); qr.make();
  document.title = `Sala ${sala.codigo} | O Semeador`;
  por(`<div class="sala"><botao-conversa class="canto"></botao-conversa><h2>${remontando ? 'Jogar de novo' : n < R.MAX ? 'Entrem na sala' : 'Sala completa'}</h2>
    ${remontando ? '<p class="nota">As opções são as da última partida. Mude o que quiser.</p>' : n < R.MAX ? `<p class="nota">Leiam o QR code com a câmera ou digitem o código no jogo.</p><div class="qr" role="img" aria-label="QR code para entrar na sala">${qr.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>` : ''}
    <p class="cod" aria-label="Código da sala: ${[...sala.codigo].join(' ')}">${sala.codigo}</p>
    ${mando && n > 2 ? '<p class="nota">Deixe os nomes na ordem em que vocês estão sentados, no sentido horário.</p>' : ''}
    <ul class="gente">${lista.map((i, k) => `<li><i class="bola" style="${cor(i)}"></i><b>${nome(i)}</b><span>${i === eu() ? 'você' : jogadores[i].online ? '' : 'desconectou, fica de fora'}</span>${mando && n > 2 ? `<button type="button" data-a="sobe" data-i="${k}" aria-label="Mover ${nome(i)} para antes">↑</button>` : ''}</li>`).join('')}</ul>
    ${mando ? `<div class="opcao"><b>Quem começa?</b><div class="chips">${chip('Sortear', 'primeiro', '', preparo.primeiro === null)}${ligados.map((i) => chip(nome(i), 'primeiro', i, preparo.primeiro === i)).join('')}</div></div>
    ${escolha('Cartas iniciais', 'mao', R.MAOS)}
    ${ajuste('Pares de dados no fim da rodada', 'dados', 'Menos dados', 'Mais dados', `Sugestão: ${R.DADOS}. Cada par é um dado de sol e um de chuva.`)}
    ${escolha('Sóis que trazem a seca', 'seca', R.SECAS)}
    ${escolha('Pontos de quem completa um caminho primeiro', 'bonus', R.BONUS_OP)}
    ${ajuste('Pontos de frutos para vencer', 'meta', 'Menos pontos', 'Mais pontos')}
    ${bt(ligados.length < R.MIN ? 'Falta 1 jogador para começar' : 'Começar a semear', 'comecar', '', ligados.length < R.MIN ? 'disabled' : '')}` : `<p>${dono >= 0 ? `${nome(dono)} vai começar a partida.` : 'Esperando os outros.'}</p>`}
    ${n < R.MAX ? bt('Enviar o convite', 'convite', 'leve') : ''}
    <div class="par">${bt('Como jogar', 'regras', 'texto')}${remontando ? bt('Voltar ao resultado', 'resultado', 'texto') : bt('Sair da sala', 'desistir', 'texto')}</div></div>`);
}

const marcas = (t) => (t.sol || t.agua ? `<span class="clima">${t.sol ? `<span class="csol">${icone('sol')}${t.sol}</span>` : ''}${t.agua ? `<span class="cagua">${icone('agua')}${t.agua}</span>` : ''}</span>` : '');
const custo = (tipo) => `<span class="custo">${TERRENOS[tipo].custo.flatMap((n, v) => Array(n).fill(icone(`carta-${v}`))).join('')}</span>`;
const falarCusto = (tipo) => juntar(TERRENOS[tipo].custo.map((n, v) => n && n1(n, CARTAS[v].nome, CARTAS[v].varios)).filter(Boolean));
/** O que um terreno tem, em palavras. */
function descrever(t) {
  const pl = t.sem.filter((s) => s === R.PLANTADA).length, pr = t.sem.filter((s) => s === R.PRODUZIDA).length;
  return juntar([pl && n1(pl, 'semente plantada', 'sementes plantadas'), pr && `${n1(pr, 'semente pronta', 'sementes prontas')} para colher`, t.sol && n1(t.sol, 'sol', 'sóis'), t.agua && n1(t.agua, 'água', 'águas'), t.prot !== undefined && 'proteção', t.colhido && 'já foi colhido'].filter(Boolean));
}
const possoComprar = (e, t) => minhaVez() && e.passo === 'agir' && e.acoes > 0 && t.dono === null && !(t.tipo === R.CAMINHO && e.caminho) && !R.pagamento(e.maos[eu()], t.tipo, ver).falta.length;
function peca(e, i, mudou) {
  const t = e.terras[i], T = TERRENOS[t.tipo], tem = t.dono !== null, pode = possoComprar(e, t);
  return `<button type="button" class="terra t${t.tipo} ${tem ? 'dono' : ''} ${pode ? 'pode' : ''} ${mudou.includes(i) ? 'mudou' : ''}" ${tem ? `style="${cor(t.dono)}"` : ''} data-a="terra" data-i="${i}" aria-label="${T.nome}, ${tem ? `${de(t.dono)}. ${descrever(t)}` : `sem dono. Custa ${falarCusto(t.tipo)}`}">
    ${terreno(t.tipo, t.sem)}<span class="nome">${T.nome}</span>${marcas(t)}
    <span class="pe">${tem ? `<span>${t.dono === eu() ? 'Você' : nome(t.dono)}</span>${t.prot !== undefined ? icone('escudo') : ''}${t.colhido ? icone('cesto') : ''}` : `${custo(t.tipo)}${pode ? '<b>pode</b>' : ''}`}</span></button>`;
}
function falarClima(d, sol) {
  const o = sol ? 'Sol' : 'Chuva';
  return d === 5 ? `${o}: nada` : d === 6 ? `${o} em todas as regiões` : `${o} em ${REGIOES[d - 1]}`;
}
function falarResultado(r) {
  if (!r) return '';
  if (r.ev === 'produziu') return n1(r.n, 'semente produziu', 'sementes produziram');
  if (r.ev === 'protegido') return `a Proteção segurou ${r.de === 'seca' ? 'a seca' : 'o excesso de água'}${r.n ? `, e ${n1(r.n, 'semente produziu', 'sementes produziram')}` : ''}`;
  return `${r.ev === 'seca' ? 'seca' : 'excesso de água'}: ${n1(r.n, 'semente perdida', 'sementes perdidas')}`;
}
function fato(e) {
  const u = e.ult, q = u.q === undefined ? '' : Q(u.q), t = u.i !== undefined ? e.terras[u.i] : null, onde = t ? `${TERRENOS[t.tipo].nome === 'Boa Terra' ? 'a' : 'o terreno'} ${lugar(t)}` : '', em = t ? `em ${lugar(t).replace(' em ', ', ')}` : '', r = u.r ? `: ${falarResultado(u.r)}` : '';
  if (u.t === 'comeco') return `${Q(e.vez)} começa.`;
  if (u.t === 'comprou') return `${q} comprou ${juntar([...u.vs.map((v) => CARTAS[v].nome), ...(u.fechada ? ['uma carta fechada'] : [])])}.`;
  if (u.t === 'adquiriu') return `${q} adquiriu ${onde}.`;
  if (u.t === 'plantou') return `${q} plantou ${em}${r}.`;
  if (u.t === 'regou') return `${q} regou ${lugar(t).replace(' em ', ', ')}${r}.`;
  if (u.t === 'colheu') return `${q} colheu ${n1(u.vs.length, 'carta', 'cartas')} ${em}: ${n1(u.vs.reduce((a, b) => a + b, 0), 'ponto', 'pontos')}.`;
  if (u.t === 'orou') return `${q} orou e recebeu ${ORACOES[u.c].nome}.`;
  if (u.t === 'fe') return `${q} trocou três fichas de fé por ${u.por === 'acao' ? 'uma ação' : 'uma carta'}.`;
  if (u.t === 'passou') return `${q} ${u.pulou ? 'perdeu a vez' : 'encerrou o turno'}.`;
  const evs = (u.rolos || []).flatMap((r) => r.fx).filter((f) => f.r).map((f) => f.r.ev), quantos = (...l) => evs.filter((x) => l.includes(x)).length, a = quantos('produziu'), b = quantos('seca', 'cheia');
  return `${u.pulou ? `${q} perdeu a vez. ` : ''}O tempo virou: ${juntar([a ? n1(a, 'terreno produziu', 'terrenos produziram') : 'nada produziu', b ? n1(b, 'desastre', 'desastres') : 'nenhum desastre'])}. <button type="button" class="link" data-a="verTempo">Ver os dados</button>`;
}
function alerta(e) {
  const l = e.ordem.filter((q) => R.caminhos(e, q).length); if (!l.length) return '';
  const ultimo = e.ordem.at(-1);
  return `${juntar(l.map((q) => (q === eu() ? 'Você' : nome(q))))} ${l.length === 1 ? 'completou' : 'completaram'} um caminho! ${e.bonus && e.abriu !== undefined ? `${e.abriu === eu() ? 'Você ganhou' : `${nome(e.abriu)} ganhou`} ${n1(e.bonus, 'ponto', 'pontos')} por ser o primeiro. ` : ''}Última rodada: ${e.vez === ultimo ? 'este é o último turno' : `termina com ${ultimo === eu() ? 'você' : nome(ultimo)}`}.`;
}
/** Quantos turnos faltam para os dados do tempo, que rolam depois do último da rodada. */
function quandoVira(e) {
  if (e.ultima) return 'Última rodada';
  const n = e.ordem.length - 1 - e.ordem.indexOf(e.vez);
  return `Rodada ${e.rodada}, dados ${n ? `em ${n1(n + 1, 'turno', 'turnos')}` : 'neste turno'}`;
}
function mostrarMesa(mudou) {
  const e = estado, minha = minhaVez(), al = alerta(e);
  document.title = minha ? 'Sua vez! | O Semeador' : 'O Semeador';
  por(`<div class="mesa"><div class="cima">
    <header class="faixa"><div class="tit"><h1>${minha ? 'Sua vez' : `Vez de ${nome(e.vez)}`}</h1><span class="rod">${quandoVira(e)}</span></div>
      <botao-conversa></botao-conversa><button type="button" class="mais ajuda" data-a="ajuda" aria-label="Ajuda: o que fazer no turno"><span aria-hidden="true">?</span></button>
      <button type="button" class="mais" data-a="menu" aria-label="Abrir menu"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="12" cy="19" r="2.200"/></svg></button></header>
    <ul class="pessoas" aria-label="Jogadores">${e.ordem.map((q) => `<li class="${q === e.vez ? 'vez' : ''}" style="${cor(q)}"><button type="button" data-a="pessoa" data-i="${q}"><i class="bola"></i><b>${q === eu() ? 'Você' : nome(q)}</b><span class="pt">${e.pontos[q]}<small> de ${e.meta}</small></span>
      <span class="tem"><span aria-label="${n1(e.maos[q].length, 'carta', 'cartas')} na mão">${icone('mao')}${e.maos[q].length}</span><span aria-label="${n1(col(e, q), 'terreno colhido', 'terrenos colhidos')}">${icone('cesto')}${col(e, q)}</span><span aria-label="${n1(e.fe[q], 'ficha', 'fichas')} de fé">${icone('fe')}${e.fe[q]}</span>${jogadores[q]?.online ? '' : '<span class="mudo">caiu</span>'}</span></button></li>`).join('')}</ul>
    ${al ? `<p class="alerta">${al}</p>` : ''}
    <p class="fato" aria-live="polite">${fato(e)}</p>
    <div class="regioes">${REGIOES.map((n, g) => `<section class="regiao" aria-label="${n}"><h2>${dado(g + 1)}${n}</h2><div class="terras">${e.terras.map((t, i) => (t.reg === g ? peca(e, i, mudou) : '')).join('')}</div></section>`).join('')}</div></div>
    ${jogando() ? baixo(e, minha) : '<section class="baixo"><p class="dica">Partida em andamento. Você entra na próxima.</p></section>'}</div>`);
}
const col = (e, q) => R.terrasDe(e, q).filter((i) => e.terras[i].colhido).length;

const cartinha = (v, extra = '', tag = 'span') => `<${tag} class="carta" ${extra}>${icone(`carta-${v}`)}<span>${CARTAS[v].nome}</span></${tag}>`;
/** Cartas soltas como na mão de verdade: uma por uma, as iguais lado a lado, nunca somadas em um número. */
const solta = (v) => `<li class="mini" title="${CARTAS[v].nome}"><span role="img" aria-label="${CARTAS[v].nome}">${icone(`carta-${v}`)}</span></li>`;
const soltas = (vs) => { const n = vs.length > 9 ? Math.ceil(vs.length / 2) : 9, filas = [vs.slice(0, n), vs.slice(n)].filter((l) => l.length); return `<div class="mao">${filas.map((l) => `<ul>${l.map(solta).join('')}</ul>`).join('') || '<span class="nota">Nenhuma carta</span>'}</div>`; };
const minis = (l) => soltas(l.map(ver).sort((a, b) => a - b));
function baixo(e, minha) {
  const mao = `<div class="linha"><b>Sua mão</b>${minis(e.maos[eu()])}</div>`;
  if (!minha) return `<section class="baixo" aria-label="Suas cartas"><div class="linha"><b>Abertas</b>${minis(e.oferta)}</div>${mao}${jogadores[e.vez]?.online ? '' : bt(`Pular a vez de ${nome(e.vez)}`, 'pular', 'leve')}</section>`;
  if (e.passo === 'comprar') {
    const ok = podeComprar(e), abertas = compra.filter((r) => r !== 'monte');
    return `<section class="baixo" aria-label="Comprar cartas"><p class="dica" role="status"><b>Compre duas cartas:</b> ${R.temFechada(e) ? 'duas abertas diferentes, ou uma aberta e a do baralho.' : 'o baralho acabou, então só as abertas.'}</p>
      <div class="oferta">${e.oferta.map((r) => cartinha(ver(r), `type="button" data-a="marcar" data-i="${r}" aria-pressed="${compra.includes(r)}" ${!compra.includes(r) && abertas.length === 1 && ver(abertas[0]) === ver(r) ? 'disabled' : ''}`, 'button')).join('')}
      ${R.temFechada(e) ? `<button type="button" class="carta fechada" data-a="marcar" data-i="monte" aria-pressed="${compra.includes('monte')}">${icone('mao')}<span>Baralho</span></button>` : ''}</div>
      ${mao}${bt('Comprar', 'comprar', '', ok ? '' : 'disabled')}</section>`;
  }
  const n = e.acoes;
  return `<section class="baixo" aria-label="Suas ações"><p class="dica" role="status">${n ? 'Toque em um terreno para agir.' : 'Suas ações acabaram.'}</p><p class="acoes">${'<i></i>'.repeat(Math.min(n, 12))}${n1(n, 'ação', 'ações')}</p>
    ${mao}<div class="${e.fe[eu()] >= R.FE ? 'par' : ''}">${e.fe[eu()] >= R.FE ? bt('Usar 3 de fé', 'fe', 'leve') : ''}${bt('Encerrar o turno', 'fim', n ? 'leve' : '')}</div></section>`;
}
function podeComprar(e) {
  const abertas = compra.filter((r) => r !== 'monte'), fechada = compra.includes('monte');
  return abertas.length === 2 ? !fechada && ver(abertas[0]) !== ver(abertas[1]) : abertas.length === 1 && (fechada || (!R.temFechada(e) && !e.oferta.some((r) => ver(r) !== ver(abertas[0]))));
}

// ---------- janela de um terreno ----------
function abrirTerra(i) {
  const e = estado, t = e.terras[i], T = TERRENOS[t.tipo], minha = t.dono === eu(), vez = minhaVez() && e.passo === 'agir', sem = R.sementes(t);
  aberta = i;
  const ato = (a, ic, titulo, texto, trava, cls = '') => `<button type="button" class="ato ${cls}" data-a="${a}" ${trava ? 'disabled' : ''}>${icone(ic)}<b>${titulo}</b><small>${trava || texto}</small></button>`;
  const semAcao = e.acoes ? '' : 'Suas ações acabaram.', atos = [];
  if (vez && t.dono === null) {
    const { usa, falta } = R.pagamento(e.maos[eu()], t.tipo, ver), nomes = (l) => juntar(l.map((v) => CARTAS[v].nome));
    atos.push(ato('adquirir', 'cesto', 'Adquirir', `Você paga ${nomes(usa.map(ver))}.`,
      semAcao || (t.tipo === R.CAMINHO && e.caminho ? 'Só um Caminho por turno.' : falta.length ? `${falta.length === 1 ? 'Falta' : 'Faltam'} ${nomes(falta)}.` : '')));
  }
  if (vez && minha) {
    const pr = R.produzidas(t), verdes = t.sem.filter((s) => s === R.PLANTADA).length, k = t.sem.indexOf(R.VAZIO), estoura = t.agua + 1 >= R.CHEIA;
    if (pr) atos.push(ato('colher', 'cesto', 'Colher', `${n1(pr, 'carta', 'cartas')} de frutos.${verdes ? ` Você perde ${n1(verdes, 'semente que ainda não produziu', 'sementes que ainda não produziram')}.` : ''}`, semAcao));
    atos.push(ato('plantar', 'orar-0', 'Plantar', `Uma semente no espaço ${k >= 0 ? T.espacos[k] : ''}.${t.sol && t.agua ? ' Ela produz na hora.' : ''}`, semAcao || (k < 0 ? 'Os três espaços estão ocupados.' : e.plantou.includes(i) ? 'Você já plantou aqui neste turno.' : '')));
    atos.push(ato('regar', 'agua', 'Regar', estoura ? (t.prot !== undefined ? 'A Proteção evita o desastre, e o clima é zerado.' : 'A quarta água destrói esta plantação.') : `Mais uma água.${t.sol && verdes ? ' As sementes produzem na hora.' : ''}`, semAcao || (sem ? '' : 'Plante primeiro.'), estoura && t.prot === undefined && sem ? 'perigo' : ''));
    atos.push(ato('orar', 'fe', 'Orar', 'Revele uma carta: Milagre, Proteção ou Espere.', semAcao || (e.orac.concat(e.odesc).some(Boolean) ? '' : 'As cartas de oração estão todas em uso.')));
  }
  const avisos = sem && t.prot === undefined ? [t.sol === e.seca - 1 && 'Mais um sol traz a seca.', t.agua === R.CHEIA - 1 && 'Mais uma água traz o desastre.'].filter(Boolean) : [];
  janela.dataset.t = i;
  abrir(`<h2 id="tit-janela">${T.nome} em ${REGIOES[t.reg]}</h2><div class="cartaz">${terreno(t.tipo, t.sem)}${marcas(t)}</div>
    <p>${t.dono === null ? `Sem dono. Custa:` : `${minha ? 'É seu.' : `É de <b>${nome(t.dono)}</b>.`} ${descrever(t) ? `${maiuscula(descrever(t))}.` : 'Nada plantado.'}`}${avisos.length ? ` <b class="ruim">${avisos.join(' ')}</b>` : ''}</p>${t.dono === null ? `<div class="custo">${soltas(T.custo.flatMap((n, v) => Array(n).fill(v)))}</div>` : ''}
    ${atos.length ? `<div class="feitos">${atos.join('')}</div>` : minhaVez() && e.passo === 'comprar' && (minha || t.dono === null) ? '<p class="nota">Compre suas cartas antes de agir.</p>' : ''}${bt('Voltar', 'fecha', 'leve')}`, {
    adquirir: () => agir((x) => R.adquirir(x, eu(), i, ver)), plantar: () => agir((x) => R.plantar(x, eu(), i)), regar: () => agir((x) => R.regar(x, eu(), i)), colher: () => agir((x) => R.colher(x, eu(), i)), orar: () => agir((x) => R.orar(x, eu(), i)),
  }, true);
}
/** Uma ação feita na janela do terreno, que continua aberta com a situação nova. */
async function agir(fn) { if (ocupado) return; janela.querySelectorAll('.ato').forEach((b) => { b.disabled = true; }); if (!(await jogada(fn)) && janela.open && aberta !== null) abrirTerra(aberta); }

// ---------- dados, colheita e oração ----------
let tEvento;
/** Um par de dados e o que ele fez, na ordem em que rolou. */
function parDeDados(e, r, k) {
  const so = (d, sol) => maiuscula(falarClima(d, sol)), com = r.fx.filter((f) => f.r);
  return `<li style="--k:${k}"><div class="par2">${dado(r.sol, '#B85A0C')}${dado(r.chuva, '#1C668A')}</div><p><span class="csol">${so(r.sol, true)}.</span> <span class="cagua">${so(r.chuva, false)}.</span></p>
    ${com.map((f) => { const t = e.terras[f.i], mau = ['seca', 'cheia'].includes(f.r.ev); return `<p class="fez ${mau ? 'ruim' : ''}" style="${cor(t.dono)}"><i class="bola"></i><span>${t.dono === eu() ? 'Você' : nome(t.dono)}: ${TERRENOS[t.tipo].nome}, ${REGIOES[t.reg]}</span><b>${{ produziu: `${f.r.n} ${f.r.n === 1 ? 'produziu' : 'produziram'}`, protegido: 'protegido', seca: `seca, −${f.r.n}`, cheia: `água demais, −${f.r.n}` }[f.r.ev]}</b></p>`; }).join('')}</li>`;
}
function mostrarEvento(e, reler = false) {
  const u = e.ult, vou = minhaVez() && u.t === 'clima' && !reler; let html, ms = 5200;
  if (u.t === 'clima') {
    ms = 3500 + u.rolos.length * 1500 + u.rolos.flatMap((r) => r.fx).filter((f) => f.r).length * 700;
    html = `<h2 id="tit-evento">O tempo no fim da rodada ${u.rodada}</h2>${u.pulou ? `<p>${nome(u.q)} perdeu a vez.</p>` : ''}<ol class="rolos ${reler ? 'parado' : ''}">${u.rolos.map((r, k) => parDeDados(e, r, k)).join('')}</ol>`;
  } else if (u.t === 'colheu') {
    const n = u.vs.length, soma = u.vs.reduce((a, b) => a + b, 0); ms = 4000 + n * 150;
    html = `<h2 id="tit-evento">${u.q === eu() ? 'Sua colheita' : `Colheita de ${nome(u.q)}`}</h2><p>${lugar(e.terras[u.i])}</p><div class="colheita" style="--c:${n > 8 ? 6 : n > 4 ? 4 : Math.max(n, 2)}">${u.vs.map((v, k) => `<div class="fruta" style="animation-delay:${k * 90}ms">${fruto(v)}<b>${v}</b></div>`).join('')}</div>
      <p class="total" style="animation-delay:${n * 90 + 150}ms">${n1(soma, 'ponto', 'pontos')}</p>${u.primeira ? '<p class="nota">Primeira colheita deste terreno: ele já conta para a vitória.</p>' : ''}${u.perdidas ? `<p class="nota">${n1(u.perdidas, 'semente que não tinha produzido foi perdida', 'sementes que não tinham produzido foram perdidas')}.</p>` : ''}`;
  } else {
    const o = ORACOES[u.c], t = e.terras[u.i];
    html = `<h2 id="tit-evento">${u.q === eu() ? 'Você orou' : `${nome(u.q)} orou`}</h2><p>${lugar(t)}</p><div class="oracao">${icone(`orar-${u.c}`)}<b>${o.nome}</b></div><p>${u.c === 0 ? (u.n ? `${maiuscula(n1(u.n, 'semente produziu', 'sementes produziram'))} na hora, e o clima foi zerado.` : 'Não havia sementes por produzir. O clima foi zerado.') : u.c === 1 ? `Até o ${u.q === eu() ? 'seu próximo turno' : `próximo turno de ${nome(u.q)}`}, nenhum desastre destrói este terreno.` : `${u.q === eu() ? 'Você recebeu' : `${nome(u.q)} recebeu`} uma ficha de fé. São ${e.fe[u.q]}.`}</p>`;
  }
  evento.innerHTML = `<div class="ev">${html}${bt(vou ? 'Começar meu turno' : 'Continuar', 'fecha')}</div>`;
  clearTimeout(tEvento); if (!reler) tEvento = setTimeout(() => evento.close(), ms);
  if (!evento.open) evento.showModal(); evento.scrollTop = 0;
  // acompanha os dados: cada par que rola fica à vista
  tRolos.forEach(clearTimeout); tRolos = reler ? [] : [...evento.querySelectorAll('.rolos li')].map((li, k) => setTimeout(() => { const pe = evento.querySelector('.ev>.bt').offsetHeight + 24; evento.scrollTo({ top: li.offsetTop + li.offsetHeight + pe - evento.clientHeight, behavior: 'smooth' }); }, k * 1300 + 60));
}
evento.addEventListener('click', (ev) => { if (ev.target === evento || ev.target.closest('[data-a]')) evento.close(); });
let tRolos = [];
evento.addEventListener('close', () => { clearTimeout(tEvento); tRolos.forEach(clearTimeout); });

// ---------- fim ----------
const tempoCurto = (ms) => { const s = Math.round(ms / 1000); return s < 60 ? `${s} s` : `${Math.floor(s / 60)} min ${s % 60} s`; };
function resumo(e) {
  const c = Object.values(e.conta), s = (k) => c.reduce((a, x) => a + x[k], 0);
  return [['Duração', tempo(e.fim.dur)], ['Rodadas', e.rodada], ['Jogadores', e.ordem.length], ['Tempo médio por turno', tempoCurto(e.fim.dur / (e.rodada * e.ordem.length))], ['Cartas iniciais', e.mao], ['Pontos para vencer', e.meta], ['Pares de dados por rodada', e.dados], ['Sóis que trazem a seca', e.seca], ['Pontos de quem completou primeiro', `${e.bonus}${e.abriu !== undefined ? `, para ${jogadores[e.abriu] ? nome(e.abriu) : 'alguém'}` : ''}`], ['Terrenos com dono', `${e.terras.filter((t) => t.dono !== null).length} de 24`], ['Colheitas', s('colheitas')], ['Secas', s('secas')], ['Excessos de água', s('cheias')], ['Sementes perdidas em desastres', s('perdidas')], ['Orações', s('oracoes')]];
}
const vias = (e, q) => R.caminhos(e, q).map((k) => (k === 3 ? `os ${e.meta} pontos de frutos` : CAMINHOS[k].toLowerCase()));
const classificar = (e) => [...e.ordem].sort((a, b) => e.fim.q.includes(b) - e.fim.q.includes(a) || e.fim.cand.includes(b) - e.fim.cand.includes(a) || e.pontos[b] - e.pontos[a]);
function textoDoResumo(e) {
  const puro = (q) => jogadores[q]?.nome || 'Alguém';
  return [`O Semeador, ${new Date().toLocaleDateString('pt-BR')}`, ...classificar(e).map((q, i) => `${i + 1}. ${puro(q)}${e.fim.q.includes(q) ? ' (venceu)' : ''}: ${n1(e.pontos[q], 'ponto', 'pontos')}, ${n1(col(e, q), 'terreno colhido', 'terrenos colhidos')}, ${e.ordem.indexOf(q) + 1}º a jogar${vias(e, q).length ? `. Completou: ${juntar(vias(e, q))}` : ''}`), ...resumo(e).map(([a, b]) => `${a}: ${b}`)].join('\n');
}
/** No fim, a pergunta. Quem abriu a sala vê as opções da última partida já marcadas, e os outros continuam vendo o resultado. */
const querem = (mando) => `<p class="pergunta">Querem jogar de novo?</p>${mando ? bt('Jogar de novo', 'deNovo') : `<p class="nota">${nome(anfitriao())} escolhe as opções e começa.</p>`}`;
function mostrarFim() {
  const e = estado, v = e.fim.q, mando = anfitriao() === eu();
  document.title = 'Fim da partida | O Semeador';
  por(`<div class="fim"><botao-conversa class="canto"></botao-conversa><h2>${v.length > 1 ? `${maiuscula(juntar(v.map((q) => (q === eu() ? 'você' : nome(q)))))} venceram juntos!` : v[0] === eu() ? 'Você venceu!' : `${nome(v[0])} venceu!`}</h2>
    <p>${e.fim.cand.length > 1 ? `${e.fim.cand.length} pessoas completaram um caminho. ${v.length > 1 ? 'Empate também nos frutos.' : 'Os pontos de frutos decidiram.'}` : `Completou ${juntar(vias(e, v[0]))}.`}</p>
    <ol class="placar">${classificar(e).map((q) => `<li style="${cor(q)}"><i class="bola"></i><b>${q === eu() ? 'Você' : nome(q)}</b><span class="pt">${e.pontos[q]}</span><small>${n1(col(e, q), 'terreno colhido', 'terrenos colhidos')}${vias(e, q).length ? `. Completou: ${juntar(vias(e, q))}` : ''}</small></li>`).join('')}</ol>
    ${querem(mando)}
    <h3>Resumo da partida</h3><table class="tab resumo"><tbody>${resumo(e).map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('')}</tbody></table>
    ${bt('Copiar o resumo', 'copiar', 'leve')}${bt('Sair para o início', 'sair', 'texto')}</div>`);
}

// ---------- toques ----------
const comecar = (ordem, primeiro) => {
  guarda.por('opcoes2', JSON.stringify(opcoesDe(preparo)));
  return fazer((e) => (e && !['sala', 'fim'].includes(e.fase) ? null : R.preparar({ partida: (e?.p || 0) + 1, ordem, primeiro: primeiro ?? ordem[R.acaso(ordem.length)], ...opcoesDe(preparo), agora: sala.agora() })));
};
const lembrar = (e) => { for (const k in SUGESTAO) if (passavel[k](e[k])) preparo[k] = e[k]; preparo.ordem = [...e.ordem]; preparo.primeiro = null; };
const ACOES = {
  sobe: (b) => { const k = Number(b.dataset.i), o = preparo.ordem, j = (k + o.length - 1) % o.length, [x] = o.splice(k, 1); o.splice(j, 0, x); desenhar(); },
  primeiro: (b) => { preparo.primeiro = b.dataset.i === '' ? null : Number(b.dataset.i); desenhar(); },
  opcao: (b) => { const [k, v] = b.dataset.i.split(':'); preparo[k] = Number(v); desenhar(); },
  ajusta: (b) => { const [k, d] = b.dataset.i.split(':'), v = preparo[k] + Number(d); if (passavel[k](v)) preparo[k] = v; desenhar(); },
  comecar: () => comecar(preparo.ordem.filter((i) => jogadores[i]?.online), preparo.primeiro),
  // Joga de novo: traz as opções da última partida já marcadas, com os mesmos lugares e quem estava esperando.
  deNovo: () => { lembrar(estado); remontando = true; desenhar(); scrollTo(0, 0); },
  resultado: () => { remontando = false; desenhar(); scrollTo(0, 0); },
  paraSala: () => { lembrar(estado); return fazer((e) => ({ estado: { fase: 'sala', p: e.p } })); },
  convite: async () => {
    const url = `${location.origin}${location.pathname}#${sala.codigo}`;
    try { if (navigator.share) return void await navigator.share({ title: 'O Semeador', text: `Entre na minha sala de O Semeador: ${sala.codigo}`, url }); await navigator.clipboard.writeText(url); avisar('Link copiado'); }
    catch (e) { if (e.name !== 'AbortError') avisar(`Envie este código: ${sala.codigo}`); }
  },
  copiar: async () => { try { await navigator.clipboard.writeText(textoDoResumo(estado)); avisar('Resumo copiado'); } catch { avisar('Este navegador não deixou copiar.'); } },
  verTempo: () => mostrarEvento(estado, true),
  regras: () => abrirRegras(), desistir: () => sairDaSala(true), sair: () => sairDaSala(false), menu: () => abrirMenu(), ajuda: () => abrirAjuda(),
  terra: (b) => abrirTerra(Number(b.dataset.i)), pessoa: (b) => abrirPessoa(Number(b.dataset.i)),
  marcar: (b) => {
    const r = b.dataset.i;
    if (compra.includes(r)) compra = compra.filter((x) => x !== r);
    else if (r === 'monte') compra = [...compra.filter((x) => x !== 'monte').slice(-1), r];
    else compra = [...(compra.length === 2 ? compra.slice(1) : compra), r];
    desenhar();
  },
  comprar: () => { const l = compra.filter((r) => r !== 'monte'), f = compra.includes('monte'); return jogada((e) => R.comprar(e, eu(), l, f, ver)); },
  fim: () => abrirFimDoTurno(), fe: () => abrirFe(),
  pular: () => { const q = estado.vez; return jogada((e) => R.encerrar(e, q, null, { agora: sala.agora(), pulou: true })); },
};
tela.addEventListener('click', async (ev) => {
  const b = ev.target.closest('[data-a]'); if (!b || b.disabled || !sala || ocupado) return;
  const r = ACOES[b.dataset.a]?.(b);
  if (r instanceof Promise && b.classList.contains('bt')) { b.disabled = true; await r; if (b.isConnected) b.disabled = false; }
});

// ---------- janelas ----------
/** acoes: o que fazer em cada botão. fica: a janela continua aberta depois do toque. */
function abrir(html, acoes = {}, fica = false) {
  const mesma = janela.open && fica, y = janela.scrollTop;
  if (!fica) aberta = null;
  janela.innerHTML = `<div class="jan">${html}</div>`;
  janela.onclick = (ev) => {
    const b = ev.target.closest('[data-a]'), a = b?.dataset.a; if (b?.disabled || (!a && ev.target !== janela)) return;
    if (!acoes[a] || !fica) { aberta = null; janela.close(); } acoes[a]?.(b);
  };
  if (!janela.open) janela.showModal(); janela.scrollTop = mesma ? y : 0;
}
janela.addEventListener('close', () => { aberta = null; });
const falarDados = (n) => `${n1(n, 'par', 'pares')} de dados do tempo`;
function abrirFimDoTurno() {
  const e = estado, passa = (r) => jogada((x) => R.encerrar(x, eu(), r, { agora: sala.agora() }));
  if (!e.oferta.length) return passa(null);
  abrir(`<h2 id="tit-janela">Encerrar o turno</h2>${e.acoes ? `<p><b class="ruim">Você ainda tem ${n1(e.acoes, 'ação', 'ações')}.</b> O que sobrar se perde.</p>` : ''}<p>Escolha uma carta aberta para o fundo do baralho.${e.ultima ? '' : e.ordem.at(-1) === eu() ? ` Você é o último da rodada: em seguida rolam ${falarDados(e.dados)}.` : ''}</p>
    <div class="oferta">${e.oferta.map((r) => cartinha(ver(r), `type="button" data-a="fundo" data-i="${r}"`, 'button')).join('')}</div>${bt('Voltar', 'fecha', 'leve')}`, { fundo: (b) => passa(b.dataset.i) });
}
function abrirFe() {
  const e = estado, troca = (por) => jogada((x) => R.trocarFe(x, eu(), por));
  abrir(`<h2 id="tit-janela">Três fichas de fé</h2><p>Troque por uma ação extra neste turno ou por uma carta.</p>${bt('Uma ação extra', 'acao')}
    <h3>Ou uma destas cartas</h3><div class="oferta" style="grid-template-columns:repeat(5,minmax(0,1fr))">${e.oferta.map((r) => cartinha(ver(r), `type="button" data-a="aberta" data-i="${r}"`, 'button')).join('')}${R.temFechada(e) ? `<button type="button" class="carta fechada" data-a="monte">${icone('mao')}<span>Baralho</span></button>` : ''}</div>${bt('Voltar', 'fecha', 'leve')}`,
  { acao: () => troca('acao'), aberta: (b) => troca(b.dataset.i), monte: () => troca('monte') });
}
/** Os quatro caminhos da vitória, com o quanto falta para este jogador. */
function tabelaVias(q) {
  const e = estado, p = R.progresso(e, q), via = (k, agora, corpo) => `<div class="via"><b><span>${CAMINHOS[k]}</span><span class="${p.feitos[k] ? 'ok' : ''}">${p.feitos[k] ? 'completo' : agora}</span></b>${corpo}</div>`;
  const pistas = (l) => `<div class="pistas">${l.map(([t, n, on]) => `<span class="${on ? 'tem1' : ''}">${t}${n === null ? '' : ` ${n}`}</span>`).join('')}</div>`;
  return `${via(0, `${p.tipos.filter(Boolean).length} de 4`, pistas(TERRENOS.map((t, k) => [t.nome, null, p.tipos[k]])))}
    ${via(1, `${Math.max(...p.tipos.slice(1))} de 3`, pistas(TERRENOS.slice(1).map((t, k) => [t.nome, p.tipos[k + 1], p.tipos[k + 1] >= 3])))}
    ${via(2, `${Math.max(...p.regioes)} de 4`, pistas(REGIOES.map((r, k) => [r, p.regioes[k], p.regioes[k] >= 4])))}
    ${via(3, `${p.pontos} de ${e.meta}`, '')}`;
}
function abrirPessoa(q) {
  const e = estado, terras = R.terrasDe(e, q);
  abrir(`<h2 id="tit-janela">${q === eu() ? 'Seu caminho' : `O caminho de ${nome(q)}`}</h2><p>${n1(terras.length, 'terreno', 'terrenos')}, ${n1(e.maos[q].length, 'carta', 'cartas')} na mão, ${n1(e.fe[q], 'ficha', 'fichas')} de fé. Vence quem completar um destes, com terrenos já colhidos:</p>${tabelaVias(q)}${bt('Voltar', 'fecha', 'leve')}`);
}
/** A ajuda do turno: em que passo a pessoa está, o que cada ação faz, o que dá para fazer agora e como vencer. */
function abrirAjuda() {
  if (!jogando()) return abrirRegras();
  const e = estado, q = eu(), vez = minhaVez(), agir = vez && e.passo === 'agir', meus = R.terrasDe(e, q).map((i) => e.terras[i]), livres = e.terras.filter((t) => t.dono === null);
  const passo = (n, titulo, texto, on) => `<li class="${on ? 'on' : ''}"><i>${n}</i><div><b>${titulo}</b>${on ? '<em>agora</em>' : ''}<p>${texto}</p></div></li>`;
  const pagaveis = livres.filter((t) => !(t.tipo === R.CAMINHO && e.caminho) && !R.pagamento(e.maos[q], t.tipo, ver).falta.length).length;
  const plantaveis = R.terrasDe(e, q).filter((i) => e.terras[i].sem.includes(R.VAZIO) && !e.plantou.includes(i)).length, plantados = meus.filter(R.sementes).length, prontos = meus.filter(R.produzidas).length;
  const onde = (n) => `Dá para fazer em ${n1(n, 'terreno', 'terrenos')}.`;
  const acao = (ic, titulo, texto, n, porque) => `<li>${icone(ic)}<div><b>${titulo}</b><p>${texto}</p>${agir ? (n && e.acoes ? `<p class="da">${onde(n)}</p>` : `<p class="nota">${e.acoes ? porque : 'Suas ações acabaram.'}</p>`) : ''}</div></li>`;
  const semTerra = 'Você ainda não tem terreno.';
  abrir(`<h2 id="tit-janela">${vez ? 'Sua vez: o que fazer' : 'O que fazer no seu turno'}</h2>
    ${vez ? '' : `<p>Agora é a vez de ${nome(e.vez)}. Quando chegar a sua:</p>`}
    <ol class="passos">${passo(1, 'Compre duas cartas', 'Duas abertas diferentes, ou uma aberta e a de cima do baralho.', vez && e.passo === 'comprar')}
      ${passo(2, 'Faça suas ações', agir ? (e.acoes ? `Você ainda tem ${n1(e.acoes, 'ação', 'ações')}. Toque em um terreno para usar.` : 'Você já usou todas.') : `Você ${vez ? 'tem' : 'terá'} ${n1(1 + meus.length, 'ação', 'ações')}. É uma por turno, mais uma por terreno que já era seu no começo dele.`, agir && e.acoes > 0)}
      ${passo(3, 'Encerre o turno', `Mande uma carta aberta para o fundo do baralho. Depois do último da rodada, rolam ${falarDados(e.dados)}, um de cada vez.`, agir && !e.acoes)}</ol>
    <h3>As ações</h3><p>Cada uma gasta uma ação, em qualquer ordem.</p>
    <ul class="opcoes">${acao('carta-0', 'Adquirir', 'Pague o custo de um terreno sem dono. Só um Caminho por turno.', pagaveis, livres.length ? 'Faltam cartas para os terrenos livres.' : 'Todos os terrenos já têm dono.')}
      ${acao('orar-0', 'Plantar', 'Uma semente em um terreno seu com espaço. Só uma por terreno em cada turno.', plantaveis, meus.length ? 'Seus terrenos estão cheios ou já receberam semente neste turno.' : semTerra)}
      ${acao('agua', 'Regar', 'Uma água em um terreno seu com sementes. A quarta água destrói tudo.', plantados, meus.length ? 'Você não tem nada plantado.' : semTerra)}
      ${acao('cesto', 'Colher', 'Recolha as sementes que já produziram. Para produzir, o terreno precisa de um sol e uma água.', prontos, meus.length ? 'Nada produziu ainda.' : semTerra)}
      ${acao('fe', 'Orar', 'Revele uma carta por um terreno seu: Milagre, Proteção ou Espere.', e.orac.concat(e.odesc).some(Boolean) ? meus.length : 0, meus.length ? 'As cartas de oração estão todas em uso.' : semTerra)}</ul>
    <h3>Como vencer</h3><p>Complete um destes caminhos. Só contam terrenos que você já colheu:</p>${tabelaVias(q)}
    <p class="nota">${falarFim(e)}</p>${bt('Voltar ao jogo', 'fecha')}${bt('Ver todas as regras', 'regras', 'leve')}`, { regras: abrirRegras });
}
const falarFim = ({ bonus }) => `Quando alguém completa um caminho, a rodada vai até o último jogador. Se mais de um completar, vence quem tiver mais pontos${bonus ? `, e o primeiro a completar ganha ${bonus} a mais` : ''}.`;
function abrirMenu() {
  const mando = anfitriao() === eu();
  abrir(`<h2 id="tit-janela">Sala ${sala.codigo}</h2><p>Se alguém cair, é só abrir o link de novo pelo mesmo celular.</p>${bt('Continuar jogando', 'fecha')}${bt('Como jogar', 'regras', 'leve')}${mando ? bt('Encerrar a partida', 'encerrar', 'texto') : ''}${bt('Sair para o início', 'sair', 'texto')}`,
    { regras: abrirRegras, sair: () => sairDaSala(false), encerrar: () => abrir(`<h2 id="tit-janela">Encerrar a partida?</h2><p>As plantações se perdem, e todos voltam para a sala.</p>${bt('Encerrar', 'sim')}${bt('Continuar jogando', 'fecha', 'leve')}`, { sim: () => ACOES.paraSala() }) });
}
function abrirRegras() {
  const o = estado?.terras ? estado : preparo, NUM = { 3: 'Três', 4: 'Quatro', 5: 'Cinco' };
  abrir(`<h2 id="tit-janela">Como jogar</h2>
    <p>Adquira terrenos nas quatro regiões, plante e espere o sol e a chuva. Colha antes que o excesso de um deles leve tudo.</p>
    <h3>Quatro caminhos para vencer</h3>
    <ul><li>Colher um terreno de cada tipo.</li><li>Colher três terrenos do mesmo tipo. Caminho não vale.</li><li>Colher quatro terrenos na mesma região.</li><li>Somar ${o.meta} pontos em frutos.</li></ul>
    <p>${falarFim(o)}</p>
    <h3>No seu turno</h3>
    <ul><li>Compre duas cartas: duas abertas diferentes, ou uma aberta e a do baralho.</li><li>Use suas ações: uma, mais uma para cada terreno que já era seu no começo do turno.</li><li>Mande uma carta aberta para o fundo do baralho e passe a vez.</li></ul>
    <h3>Os terrenos</h3>
    <table class="tab"><thead><tr><th>Terreno</th><th>Custo</th><th>Frutos</th></tr></thead><tbody>${TERRENOS.map((t, i) => `<tr><td>${t.nome}</td><td aria-label="${falarCusto(i)}">${custo(i)}</td><td>${t.espacos.join(', ')}</td></tr>`).join('')}</tbody></table>
    <p class="nota">Os números são quantas cartas de frutos cada semente rende. Cada carta vale 0, 1 ou 2 pontos.</p>
    <h3>As ações</h3>
    <ul><li><b>Adquirir</b> um terreno sem dono, pagando o custo. Só um Caminho por turno.</li><li><b>Plantar</b> uma semente. Só uma por terreno em cada turno.</li><li><b>Regar</b>: uma água em um terreno com sementes, quantas vezes quiser.</li><li><b>Colher</b> o terreno inteiro. O que ainda não produziu se perde.</li><li><b>Orar</b> por um terreno seu e revelar uma carta.</li></ul>
    <h3>O tempo</h3>
    <ul><li>Só no fim da rodada, depois do último jogador, rolam <b>${falarDados(o.dados)}</b>: um de sol e um de chuva em cada par. Um par de cada vez, com efeito na hora.</li><li>Dados de 1 a 4: a região com aquele número. 5: nada. 6: todas as regiões.</li><li>Com um sol e uma água, todas as sementes do terreno produzem e gastam os dois.</li><li><b>${NUM[o.seca]} sóis</b> são seca, e <b>quatro águas</b> são excesso: o terreno perde todas as sementes, até as que já produziram.</li></ul>
    <h3>As cartas</h3>
    <table class="tab"><tbody>${CARTAS.map((c, v) => `<tr><td>${icone(`carta-${v}`)}</td><td><b>${c.nome}</b> (${c.qtd}). ${c.faz}</td></tr>`).join('')}${ORACOES.map((o, v) => `<tr><td>${icone(`orar-${v}`)}</td><td><b>${o.nome}</b> (${o.qtd}, oração). ${o.faz}</td></tr>`).join('')}</tbody></table>
    <p class="nota">Um terreno com Proteção que chega ao limite ainda produz, se tiver sol e água, e só depois o clima é zerado.</p>
    <p class="nota">Inspirado na parábola do semeador: Mateus 13:1–23, Marcos 4:1–20 e Lucas 8:4–15.</p>${bt('Entendi', 'fecha')}`);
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
