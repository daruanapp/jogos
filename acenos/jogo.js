// Telas de Por Acenos: um celular só, passando de mão em mão. As regras ficam em regras.js e as palavras em palavras.js.
import * as R from './regras.js';
import { PALAVRAS, CATEGORIAS } from './palavras.js';
import { cena, sinal } from './arte.js';

const $ = (s, raiz = document) => raiz.querySelector(s);
const tela = $('#tela'), janela = $('#janela'), TITULO = 'Por Acenos';
const esc = (t) => String(t).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const limpar = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 16);
const guarda = {
  ler: (k) => { try { return JSON.parse(localStorage.getItem(`acenos.${k}`)); } catch { return null; } },
  por: (k, v) => { try { v === null ? localStorage.removeItem(`acenos.${k}`) : localStorage.setItem(`acenos.${k}`, JSON.stringify(v)); } catch { /* navegador sem armazenamento */ } },
};
const calmo = () => matchMedia('(prefers-reduced-motion: reduce)').matches;

let e = null, nomes = [], onde = 'inicio';                    // onde: 'inicio', 'duplas' ou 'partida'
let opcoes = { nomes: ['', '', '', ''], estrelas: [1], ...guarda.ler('opcoes') };
let som = guarda.ler('som') !== false, voltando = false, ultima = '';

const nome = (q) => esc(nomes[q] || `Jogador ${q + 1}`);
const par = (d) => `${nome(d * 2)} e ${nome(d * 2 + 1)}`;
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const plural = (n, um, varios) => `${n} ${n === 1 ? um : varios}`;
const estrelas = (n) => `<i class="est" role="img" aria-label="${plural(n, 'estrela', 'estrelas')}">${'★'.repeat(n)}</i>`;
const bt = (texto, a, cls = '', extra = '') => `<button type="button" class="bt ${cls}" data-a="${a}" ${extra}>${texto}</button>`;
const mais = '<button type="button" class="mais" data-a="menu" aria-label="Abrir menu"><svg viewBox="0 0 24 24"><circle cx="12" cy="5" r="2.200"/><circle cx="12" cy="12" r="2.200"/><circle cx="12" cy="19" r="2.200"/></svg></button>';
let tAviso;
function avisar(t) { const a = $('#aviso'); a.textContent = t; a.classList.add('vis'); clearTimeout(tAviso); tAviso = setTimeout(() => a.classList.remove('vis'), 3200); }

// ---------- sons ----------
let audio = null;
function acordarSom() { try { audio ||= new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { audio = null; } }
function tocar(notas) {
  if (!som || !audio) return;
  let t = audio.currentTime;
  for (const [f, d, forma = 'triangle', v = .22] of notas) {
    const o = audio.createOscillator(), g = audio.createGain();
    o.type = forma; o.frequency.value = f; g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.001, t + d);
    o.connect(g).connect(audio.destination); o.start(t); o.stop(t + d); t += d * .8;
  }
}
const SONS = { acerto: [[660, .09], [990, .16]], erro: [[220, .2]], pulo: [[440, .08]], tique: [[880, .06, 'square', .06]], fim: [[392, .22, 'square', .14], [294, .5, 'square', .14]] };
const vibrar = (p) => { try { navigator.vibrate?.(p); } catch { /* sem vibração */ } };

// ---------- relógio ----------
let relogio = null, ate = 0, segundo = 0;
const resta = () => (relogio ? Math.max(0, ate - performance.now()) : e?.turno?.resta ?? 0);
function ligar() {
  clearInterval(relogio); ate = performance.now() + e.turno.resta; segundo = Math.ceil(e.turno.resta / 1000);
  relogio = setInterval(bater, 100); acordada();
}
function desligar() { clearInterval(relogio); relogio = null; }
function bater() {
  const r = resta(), s = Math.ceil(r / 1000);
  pintarTempo(r);
  if (s !== segundo) { segundo = s; if (s > 0 && s <= 5) tocar(SONS.tique); }
  if (r > 0) return;
  desligar(); soltarCarta(); tocar(SONS.fim); vibrar([120, 80, 240]); mudar(R.acabarTempo(e));
}
function pintarTempo(r) {
  const n = $('.seg', tela); if (!n) return;
  n.textContent = Math.ceil(r / 1000); $('.incenso', tela).style.setProperty('--t', r / R.TEMPO);
  $('.vez', tela).classList.toggle('acaba', r <= 5000);
}
/** Para o relógio e esconde a carta. A vez continua de onde parou. */
function pausar() {
  if (!relogio) return;
  const r = resta(); desligar(); soltarCarta(); mudar(R.parar(e, r));
}

// ---------- estado ----------
function mudar(novo) {
  e = novo; onde = 'partida';
  guarda.por('partida', e.fase === 'fim' ? null : { nomes, estado: e });
  if (e.fase === 'fim') guarda.por('recentes', [...e.baralho, ...(guarda.ler('recentes') || [])].slice(0, 80));
  desenhar();
}
function tentar(fn) { try { mudar(fn()); return true; } catch (x) { if (!(x instanceof R.JogadaInvalida)) throw x; avisar(x.message); return false; } }

function por(html, chave) {
  const nova = chave !== ultima, y = scrollY, foco = document.activeElement?.dataset?.f;
  ultima = chave; tela.innerHTML = html;
  scrollTo(0, nova ? 0 : y);
  if (foco && !nova) $(`[data-f="${foco}"]`, tela)?.focus({ preventScroll: true });
  document.body.dataset.n = e ? `${e.p}.${e.n}.${e.fase}` : ''; document.body.dataset.t = chave;
}
function desenhar() {
  document.title = TITULO;
  if (onde === 'inicio') return mostrarInicio();
  if (onde === 'duplas') return mostrarDuplas();
  if (e.fase === 'curadoria') return e.viu ? mostrarCartas() : mostrarPasse();
  if (e.fase === 'fim') return mostrarFim();
  if (e.abre) return mostrarRodada();
  if (e.turno) return e.turno.fim ? mostrarResumo() : relogio ? mostrarVez() : mostrarPausa();
  return e.maoDe[e.vez] === null ? mostrarEscolha() : mostrarPreparo();
}

// ---------- abertura e duplas ----------
/** O texto que apresenta a história, para alguém ler em voz alta. */
const CONTO = `<div class="conto"><p class="diz">Leia em voz alta para o grupo:</p><p>Zacarias entrou no templo para queimar incenso, e demorou demais.</p><p>Lá fora, o povo esperava. Quando ele saiu, não conseguia dizer uma palavra. Um anjo tinha aparecido ao lado do altar, com a notícia de um filho que ele já não esperava ter. Zacarias duvidou, e ficou mudo.</p><p>Então contou do jeito que dava: por acenos.</p><p>Quando o menino nasceu e todos queriam saber o nome, ele pediu uma tabuinha e escreveu uma frase só. Na mesma hora, a voz voltou.</p><p>Hoje são vocês que vão perder a fala, aos poucos. Primeiro, todas as palavras. Depois, uma só. No fim, nenhuma.</p><p class="ref">Lucas 1:8–22, 57–64</p></div>`;
function mostrarInicio() {
  const parada = guarda.ler('partida');
  por(`<div class="capa">${cena(innerWidth >= 760 ? 'meet' : 'slice')}<div class="painel">
    <h1>${TITULO}</h1>
    <p class="sub">Adivinhem as mesmas palavras três vezes: falando, com uma palavra só e por gestos. De 2 a 6 duplas.</p>
    ${CONTO}
    ${parada ? bt('Continuar a partida', 'retomar') : ''}${bt(parada ? 'Começar outra partida' : 'Montar as duplas', 'duplas', parada ? 'leve' : '')}
    <div class="lado">${bt('Como jogar', 'regras', 'texto')}<a class="bt texto" href="../">Outros jogos</a></div></div></div>`, 'inicio');
}
function mostrarDuplas() {
  const l = opcoes.nomes, d = l.length / 2, n = R.palavras(opcoes.estrelas).length, cada = Math.floor(R.CARTAS / l.length);
  por(`<div class="folha"><h2>${voltando ? 'Jogar de novo' : 'Quem joga com quem?'}</h2>
    <p class="nota">${voltando ? 'As duplas e os níveis são os da última partida. Mudem o que quiserem.' : 'Escrevam os nomes já em duplas. O jogo sorteia qual dupla começa.'}</p>
    <ol class="duplas">${Array.from({ length: d }, (_, i) => `<li><div class="cab"><b>Dupla ${i + 1}</b>${d > R.MIN ? `<button type="button" class="tira" data-a="tira" data-i="${i}" aria-label="Tirar a dupla ${i + 1}">Tirar</button>` : ''}</div>
      <div class="lado">${[0, 1].map((k) => `<input data-q="${i * 2 + k}" data-f="q${i * 2 + k}" value="${esc(l[i * 2 + k])}" maxlength="16" autocomplete="off" autocapitalize="words" enterkeyhint="next" aria-label="Dupla ${i + 1}, ${k ? 'segundo' : 'primeiro'} nome" placeholder="Jogador ${i * 2 + k + 1}">`).join('')}</div></li>`).join('')}</ol>
    ${d < R.MAX ? bt('Adicionar dupla', 'maisDupla', 'leve') : ''}
    <div class="opcao"><b>Palavras</b><div class="chips">${[['★', 'conhecidas'], ['★★', 'intermediárias'], ['★★★', 'para quem sabe tudo']].map(([t, r], i) => `<button type="button" class="chip" data-a="nivel" data-i="${i + 1}" data-f="s${i}" aria-pressed="${opcoes.estrelas.includes(i + 1)}" aria-label="${r}">${t}</button>`).join('')}</div>
      <p class="nota">${n} palavras nesses níveis. A partida usa 40${l.length > 0 ? `, e cada pessoa cuida de ${40 % l.length ? `${cada} ou ${cada + 1}` : cada}` : ''}.</p></div>
    ${bt('Distribuir as cartas', 'preparar')}
    <div class="lado">${bt('Como jogar', 'regras', 'texto')}${voltando ? bt('Voltar ao resultado', 'resultado', 'texto') : bt('Voltar', 'inicio', 'texto')}</div></div>`, 'duplas');
}

// ---------- curadoria ----------
function mostrarPasse() {
  const n = e.maos.length;
  por(`<div class="folha meio">${topo(`Escolha das cartas, ${e.quem + 1} de ${n}`)}
    <div class="centro"><p class="passe">Passe o celular para</p><h2 class="nomao">${nome(e.quem)}</h2>
    <p>Só ${nome(e.quem)} deve ver as próximas ${e.maos[e.quem].length} cartas.</p></div>
    ${bt('Ver minhas cartas', 'ver')}</div>`, `passe${e.quem}`);
}
function mostrarCartas(nova = null) {
  const m = e.maos[e.quem], prox = e.quem + 1 < e.maos.length;
  por(`<div class="folha com-pe">${topo(`Escolha das cartas, ${e.quem + 1} de ${e.maos.length}`)}
    <h2>Cartas de ${nome(e.quem)}</h2><p class="nota">Elas vão entrar no baralho da partida. Troque quantas quiser, quantas vezes quiser.</p>
    <ul class="mao">${m.map((c, i) => { const x = PALAVRAS[c]; return `<li class="${c === nova ? 'nova' : ''}"><div><b>${x.palavra}</b>${x.alt ? `<p class="alt">também vale: ${x.alt}</p>` : ''}<p>${x.dica}.</p><p class="ref">${estrelas(x.estrelas)} ${x.ref}</p></div><button type="button" class="troca" data-a="trocar" data-i="${c}" data-f="c${i}" aria-label="Trocar ${x.palavra}">Trocar</button></li>`; }).join('')}</ul>
    <div class="pe">${bt(prox ? `Pronto, passar para ${nome(e.quem + 1)}` : 'Pronto, embaralhar tudo', 'pronto')}</div></div>`, `mao${e.quem}`);
}

// ---------- rodada e preparo da vez ----------
const topo = (t) => `<header class="faixa"><p>${t}</p>${mais}</header>`;
const FALAS = [
  ['Quem está com o baralho fala o que quiser, menos a palavra da carta.', ['Não vale dizer parte da palavra, o outro nome dela, traduzir, soletrar nem rimar.', 'Quem adivinha pode chutar quantas vezes quiser.', 'Não dá para pular: a carta fica até a dupla acertar.']],
  ['As mesmas 40 cartas voltam. Agora, só uma palavra por carta.', ['Quem adivinha tem um chute só.', 'Errou ou pulou, a carta sai desta vez e volta para a próxima dupla.']],
  ['As mesmas 40 cartas, sem falar nada. Só gestos e sons.', ['Efeitos sonoros valem. Cantarolar também, sem a letra.', 'Quem adivinha tem um chute só.', 'Errou ou pulou, a carta sai desta vez e volta para a próxima dupla.']],
];
function mostrarRodada() {
  const r = e.rodada, [abre, itens] = FALAS[r];
  por(`<div class="folha meio">${topo(`Rodada ${r + 1} de 3`)}
    <div class="centro rodada">${sinal(r, 'gr')}<h2>${R.RODADAS[r].nome}</h2><p class="lide">${abre}</p><ul>${itens.map((t) => `<li>${t}</li>`).join('')}</ul></div>
    ${r ? placar() : ''}
    <div class="fim-folha"><p class="quem-vai">${r ? 'A próxima dupla é' : 'O sorteio decidiu. Começam'} <b>${par(e.vez)}</b>.</p>${bt('Continuar', 'abrirRodada')}</div></div>`, `rodada${r}`);
}
const daVez = () => `Rodada ${e.rodada + 1}: ${R.RODADAS[e.rodada].nome.toLowerCase()}`;
function mostrarEscolha() {
  por(`<div class="folha meio">${topo(daVez())}
    <div class="centro"><p class="passe">Vez de ${par(e.vez)}</p><h2>Quem fica com o baralho primeiro?</h2><p>Quem está com o baralho dá as dicas. Na próxima vez de vocês, os papéis se invertem.</p></div>
    <div class="dois">${[0, 1].map((k) => bt(nome(e.vez * 2 + k), 'escolher', 'grande', `data-i="${k}"`)).join('')}</div></div>`, `escolha${e.vez}`);
}
function mostrarPreparo() {
  const r = R.RODADAS[e.rodada];
  por(`<div class="folha meio">${topo(daVez())}
    <div class="centro"><p class="passe">O baralho fica com</p><h2 class="nomao">${nome(R.comBaralho(e))}</h2><p class="lide">${nome(R.adivinha(e))} adivinha.</p>
    <p class="regra">${sinal(e.rodada)}<span><b>${r.curto}.</b> ${r.erra ? 'Acertou, deslize a carta para a direita. Errou, para a esquerda. Para pular, use o botão.' : 'Acertou, deslize a carta para a direita.'}</span></p></div>
    <div class="fim-folha"><p class="quem-vai">${plural(e.monte.length, 'carta', 'cartas')} no monte.</p>${bt('Começar os 30 segundos', 'comecar')}${e.primeira ? bt('Mudar quem começa', 'desescolher', 'texto') : ''}</div></div>`, `preparo${e.n}`);
}
function mostrarPausa() {
  por(`<div class="folha meio">${topo(daVez())}
    <div class="centro"><p class="passe">Tempo parado. O baralho está com</p><h2 class="nomao">${nome(R.comBaralho(e))}</h2><p class="lide">${nome(R.adivinha(e))} adivinha.</p><p>${plural(e.turno.acertos.length, 'acerto', 'acertos')} até agora.</p></div>
    ${bt(`Continuar com ${plural(Math.max(1, Math.ceil(e.turno.resta / 1000)), 'segundo', 'segundos')}`, 'continuar')}</div>`, 'pausa');
}

// ---------- a vez ----------
function mostrarVez(entra = '') {
  const u = e.turno, x = PALAVRAS[u.carta], r = R.RODADAS[e.rodada], t = resta();
  por(`<div class="vez ${t <= 5000 ? 'acaba' : ''}"><header><div class="regua">${sinal(e.rodada)}<p>${r.curto}</p></div><b class="seg" role="timer" aria-label="Segundos">${Math.ceil(t / 1000)}</b>${mais}</header>
    <div class="incenso" style="--t:${t / R.TEMPO}"><i></i></div>
    <div class="palco"><div class="tabua ${r.erra ? '' : 'so-acerto'} ${entra}"><span class="selo sim" aria-hidden="true">Acertou</span><span class="selo nao" aria-hidden="true">Errou</span><p class="palavra">${x.palavra}</p>${x.alt ? `<p class="alt">também vale: ${x.alt}</p>` : ''}<p class="cat">${estrelas(x.estrelas)} ${CATEGORIAS[x.categoria]}</p></div></div>
    <p class="conta"><span><b>${u.acertos.length}</b> ${u.acertos.length === 1 ? 'acerto' : 'acertos'}</span><span>${e.monte.length ? `${plural(e.monte.length, 'carta', 'cartas')} no monte` : 'última carta do monte'}</span></p>
    <div class="botoes ${r.erra ? '' : 'um'}">${r.erra ? `${bt('Errou', 'erro', 'nao')}${bt('Pular', 'pulo', 'pula')}` : ''}${bt('Acertou', 'acerto', 'sim')}</div>
    <button type="button" class="bt texto desfaz" data-a="desfazer" ${u.hist.length ? '' : 'disabled'}>Desfazer a última</button></div>`, 'vez');
  caber(); pegar($('.tabua', tela));
}
/** Escolhe a maior letra que cabe na tábua, sem partir palavra. */
function caber() {
  const t = $('.tabua', tela), p = $('.palavra', tela); if (!p) return;
  const larg = p.clientWidth, css = getComputedStyle(t), outro = $('.alt', t);
  const alt = t.clientHeight - parseFloat(css.paddingTop) - parseFloat(css.paddingBottom) - (outro ? outro.offsetHeight + 16 : 0);
  for (let s = 72; s >= 22; s -= 2) { p.style.fontSize = `${s}px`; if (p.scrollWidth <= larg && p.offsetHeight <= alt) return; }
}
addEventListener('resize', () => { if (relogio) caber(); });

let trava = 0;
function marcar(t) {
  if (!relogio || performance.now() < trava) return;
  const carta = $('.tabua', tela), r = resta(), rod = R.RODADAS[e.rodada];
  if (r <= 0 || (t === 'erro' && !rod.erra) || (t === 'pulo' && !rod.pula)) return;
  trava = performance.now() + 260;
  if (carta && !calmo()) {                                    // a carta marcada sai voando, e a próxima já está embaixo
    const c = carta.parentElement.getBoundingClientRect(), v = carta.cloneNode(true);
    v.setAttribute('aria-hidden', 'true'); v.className += ` voa ${t}`;
    v.style.cssText += `;position:fixed;left:${c.left + carta.offsetLeft}px;top:${c.top + carta.offsetTop}px;width:${carta.offsetWidth}px;height:${carta.offsetHeight}px`;
    document.body.append(v); setTimeout(() => v.remove(), 320);
  }
  tocar(SONS[t]); vibrar(t === 'acerto' ? 30 : 15);
  const novo = R.marcar(e, t, r);
  if (novo.turno.fim) desligar();
  mudar(novo);
  $('.tabua', tela)?.classList.add('entra');
}

// deslizar: para a direita acertou, para a esquerda errou
let dedo = null;
function soltarCarta() { dedo = null; }
function pegar(t) {
  const mover = (x) => { t.style.setProperty('--x', `${x}px`); t.style.setProperty('--r', `${(x * .04).toFixed(2)}deg`); t.style.setProperty('--sim', Math.min(1, Math.max(0, x / 90))); t.style.setProperty('--nao', Math.min(1, Math.max(0, -x / 90))); };
  t.addEventListener('pointerdown', (ev) => { if (!relogio || dedo || ev.button) return; dedo = { id: ev.pointerId, x: ev.clientX, t: performance.now(), dx: 0 }; try { t.setPointerCapture(ev.pointerId); } catch { /* ponteiro já solto */ } t.classList.add('segura'); t.classList.remove('entra'); });
  t.addEventListener('pointermove', (ev) => { if (dedo?.id !== ev.pointerId) return; let dx = ev.clientX - dedo.x; if (dx < 0 && !R.RODADAS[e.rodada].erra) dx *= .12; dedo.dx = dx; mover(dx); });
  const largar = (ev, vale) => {
    if (dedo?.id !== ev.pointerId) return;
    const { dx, t: t0 } = dedo, rapido = Math.abs(dx) > 45 && Math.abs(dx) / (performance.now() - t0) > .5; dedo = null; t.classList.remove('segura');
    if (vale && (Math.abs(dx) > 90 || rapido)) { const antes = e.n; marcar(dx > 0 ? 'acerto' : 'erro'); if (e.n !== antes) return; }
    mover(0);
  };
  t.addEventListener('pointerup', (ev) => largar(ev, true)); t.addEventListener('pointercancel', (ev) => largar(ev, false));
}
addEventListener('keydown', (ev) => { if (!relogio || janela.open || ev.repeat) return; const t = { ArrowRight: 'acerto', ArrowLeft: 'erro', ArrowDown: 'pulo' }[ev.key]; if (t) { ev.preventDefault(); marcar(t); } });

// ---------- fim da vez ----------
function placar(fim = false) {
  const l = Array.from({ length: e.duplas }, (_, d) => d); if (fim) l.sort((a, b) => R.soma(e.pontos[b]) - R.soma(e.pontos[a]));
  const v = (d, r) => { const x = e.pontos[d][r] + (e.turno && d === e.vez && r === e.rodada ? e.turno.acertos.length : 0); return !fim && (r > e.rodada || (e.abre && r === e.rodada)) ? '' : x; };
  return `<table class="placar"><thead><tr><th scope="col">Pontos</th><th scope="col">1ª</th><th scope="col">2ª</th><th scope="col">3ª</th><th scope="col">Total</th></tr></thead><tbody>${l.map((d) => `<tr class="${fim ? (e.venceram.includes(d) ? 'venceu' : '') : e.turno && d === e.vez ? 'venceu' : ''}"><th scope="row">${par(d)}</th><td>${v(d, 0)}</td><td>${v(d, 1)}</td><td>${v(d, 2)}</td><td>${R.pontos(e, d)}</td></tr>`).join('')}</tbody></table>`;
}
function mostrarResumo() {
  const u = e.turno, a = u.acertos.length, erradas = u.hist.filter((h) => h[1] === 'erro').length, puladas = u.hist.filter((h) => h[1] === 'pulo').length;
  const volta = juntar([erradas ? plural(erradas, 'errada', 'erradas') : '', puladas ? plural(puladas, 'pulada', 'puladas') : ''].filter(Boolean)), h = u.hist.at(-1);
  const ultimaRodada = !e.monte.length && !u.fora.length && e.rodada === 2, acabou = !e.monte.length && !u.fora.length;
  por(`<div class="folha">${topo(daVez())}
    <div class="centro resumo"><p class="passe">${u.fim === 'tempo' ? 'Acabou o tempo!' : u.fim === 'monte' ? 'O monte acabou!' : 'Todas as cartas do monte já passaram.'}</p>
    <h2><span class="mais-pontos">+${a}</span> ${par(e.vez)}</h2>
    ${a ? `<ul class="acertos">${u.acertos.map((c) => `<li>${PALAVRAS[c].palavra}</li>`).join('')}</ul>` : '<p>Nenhuma carta desta vez.</p>'}
    ${volta ? `<p class="nota">${volta} ${erradas + puladas === 1 ? 'volta' : 'voltam'} ao monte.</p>` : ''}</div>
    ${!h ? '' : u.fim === 'tempo' ? bt(h[1] === 'acerto' ? 'A última carta não valeu' : 'A última carta valeu', 'corrigir', 'texto') : bt('Voltar à última carta', 'desfazer', 'texto')}
    ${placar()}
    <div class="fim-folha"><p class="quem-vai">${acabou ? (ultimaRodada ? 'As três rodadas terminaram.' : `Fim da rodada ${e.rodada + 1}.`) : `${plural(e.monte.length + u.fora.length, 'carta ainda falta', 'cartas ainda faltam')} nesta rodada.`}</p>
    ${bt(ultimaRodada ? 'Ver o resultado' : acabou ? `Ir para a rodada ${e.rodada + 2}` : `Passar para ${par((e.vez + 1) % e.duplas)}`, 'seguir')}</div></div>`, `resumo${e.p}.${e.rodada}.${e.vez}`);
}
function mostrarFim() {
  const v = e.venceram;
  por(`<div class="folha">${topo('Fim da partida')}
    <div class="centro">${sinal(2, 'gr')}<h2>${v.length > 1 ? 'Vitória dividida!' : `${par(v[0])} venceram!`}</h2>${v.length > 1 ? `<p class="lide">${v.map(par).join(' / ')} empataram com ${R.soma(e.pontos[v[0]])} pontos.</p>` : `<p class="lide">${R.soma(e.pontos[v[0]])} pontos nas três rodadas.</p>`}</div>
    ${placar(true)}
    <p class="pergunta">Querem jogar de novo?</p>${bt('Jogar de novo', 'deNovo')}${bt('Sair para o início', 'sair', 'texto')}
    <details><summary>Ver as 40 palavras da partida</summary><ul class="lista">${[...e.baralho].sort((a, b) => a - b).map((c) => `<li><b>${PALAVRAS[c].palavra}</b><span>${PALAVRAS[c].dica}. <i>${PALAVRAS[c].ref}</i></span></li>`).join('')}</ul></details></div>`, `fim${e.p}`);
}

// ---------- toques ----------
const irPara = (o) => { onde = o; desenhar(); };
const ACOES = {
  duplas: () => { voltando = false; irPara('duplas'); },
  inicio: () => irPara('inicio'), sair: () => { desligar(); irPara('inicio'); },
  retomar: () => { const g = guarda.ler('partida'); if (!g) return irPara('inicio'); nomes = g.nomes; e = g.estado; irPara('partida'); },
  regras: () => abrirRegras(), menu: () => abrirMenu(),
  maisDupla: () => { opcoes.nomes.push('', ''); desenhar(); $(`[data-q="${opcoes.nomes.length - 2}"]`, tela).focus(); },
  tira: (b) => { opcoes.nomes.splice(Number(b.dataset.i) * 2, 2); desenhar(); },
  nivel: (b) => { const k = Number(b.dataset.i), l = opcoes.estrelas; if (l.includes(k) && l.length === 1) return avisar('Deixem pelo menos um nível marcado.'); opcoes.estrelas = l.includes(k) ? l.filter((x) => x !== k) : [...l, k].sort(); desenhar(); },
  preparar: () => {
    nomes = opcoes.nomes.map((n, i) => limpar(n) || `Jogador ${i + 1}`); guarda.por('opcoes', { nomes: opcoes.nomes.map(limpar), estrelas: opcoes.estrelas }); voltando = false;
    mudar(R.preparar({ partida: (e?.p || 0) + 1, duplas: nomes.length / 2, estrelas: opcoes.estrelas, recentes: guarda.ler('recentes') || [] }));
  },
  ver: () => tentar(() => R.ver(e)),
  trocar: (b) => { const c = Number(b.dataset.i), i = e.maos[e.quem].indexOf(c); if (tentar(() => R.trocar(e, c))) { mostrarCartas(e.maos[e.quem][i]); } },
  pronto: () => tentar(() => R.pronto(e)),
  abrirRodada: () => tentar(() => R.abrirRodada(e)),
  escolher: (b) => tentar(() => R.escolher(e, Number(b.dataset.i))), desescolher: () => tentar(() => R.desescolher(e)),
  comecar: () => { acordarSom(); e = R.comecar(e); ligar(); mudar(e); },
  continuar: () => { acordarSom(); ligar(); mudar(e); },
  acerto: () => marcar('acerto'), erro: () => marcar('erro'), pulo: () => marcar('pulo'),
  desfazer: () => { if (relogio) { if (performance.now() < trava) return; trava = performance.now() + 260; return tentar(() => R.desfazer(R.parar(e, resta()))); } return tentar(() => R.desfazer(e)); },
  corrigir: () => tentar(() => R.corrigir(e)), seguir: () => tentar(() => R.seguir(e)),
  deNovo: () => { opcoes = { nomes: [...nomes], estrelas: [...e.estrelas] }; voltando = true; irPara('duplas'); },
  resultado: () => { voltando = false; irPara('partida'); },
};
tela.addEventListener('click', (ev) => { const b = ev.target.closest('[data-a]'); if (b && !b.disabled) ACOES[b.dataset.a]?.(b); });
tela.addEventListener('input', (ev) => { const q = ev.target.dataset.q; if (q !== undefined) opcoes.nomes[q] = ev.target.value; });
tela.addEventListener('keydown', (ev) => { const q = ev.target.dataset?.q; if (q === undefined || ev.key !== 'Enter') return; ev.preventDefault(); const p = $(`[data-q="${Number(q) + 1}"]`, tela); p ? p.focus() : ev.target.blur(); });

// ---------- janelas ----------
function abrir(html, acoes = {}) {
  janela.innerHTML = `<div class="jan">${html}</div>`;
  janela.onclick = (ev) => { const a = ev.target.closest('[data-a]')?.dataset.a; if (!a && ev.target !== janela) return; janela.close(); acoes[a]?.(); };
  if (!janela.open) janela.showModal(); janela.scrollTop = 0;
}
function abrirMenu() {
  pausar();
  abrir(`<h2 id="tit-janela">${TITULO}</h2><p>A partida fica guardada neste celular.</p>${bt('Voltar ao jogo', 'fecha')}${bt('Como jogar', 'regras', 'leve')}${bt(som ? 'Desligar o som' : 'Ligar o som', 'som', 'leve')}${e.fase === 'fim' ? '' : bt('Encerrar a partida', 'encerrar', 'texto')}${bt('Sair para o início', 'sair', 'texto')}`, {
    regras: abrirRegras, sair: ACOES.sair, som: () => { som = !som; guarda.por('som', som); avisar(som ? 'Som ligado' : 'Som desligado'); },
    encerrar: () => abrir(`<h2 id="tit-janela">Encerrar a partida?</h2><p>Os pontos se perdem, e vocês voltam para as duplas.</p>${bt('Encerrar', 'sim')}${bt('Continuar jogando', 'fecha', 'leve')}`, { sim: () => { guarda.por('partida', null); opcoes = { nomes: [...nomes], estrelas: [...e.estrelas] }; voltando = false; irPara('duplas'); } }),
  });
}
function abrirRegras() {
  pausar();
  abrir(`<h2 id="tit-janela">Como jogar</h2>
    <p>Em duplas, uma pessoa dá as dicas e a outra adivinha a palavra da carta. São as mesmas 40 cartas nas três rodadas, então <b>prestem atenção nas cartas das outras duplas</b>.</p>
    <h3>Antes de começar</h3>
    <p>Cada pessoa recebe uma parte das 40 cartas, lê a explicação e troca as que quiser. Depois, tudo é embaralhado.</p>
    <h3>As três rodadas</h3>
    <ul class="tres">${FALAS.map(([a, l], i) => `<li>${sinal(i)}<div><b>${R.RODADAS[i].nome}</b><p>${a} ${l.join(' ')}</p></div></li>`).join('')}</ul>
    <h3>A vez de cada dupla</h3>
    <ul><li>São 30 segundos para acertar o máximo de cartas.</li><li>Acertou, deslize a carta para a direita. Errou, para a esquerda. Os botões fazem o mesmo.</li><li>Quando o tempo acaba, a carta da mão volta ao monte.</li><li>Na vez seguinte da dupla, o baralho passa para o outro.</li><li>A rodada termina quando o monte acaba. A próxima dupla abre a rodada seguinte.</li></ul>
    <h3>Quem vence</h3>
    <p>Cada carta acertada vale 1 ponto. Vence a dupla com mais pontos na soma das três rodadas. No empate, a vitória é dividida.</p>${bt('Entendi', 'fecha')}`);
}

// Mantém a tela acesa durante a partida, e para o tempo se o jogo sair da frente.
async function acordada() { try { await navigator.wakeLock?.request('screen'); } catch { /* aparelho sem suporte */ } }
document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'hidden') pausar(); else if (onde === 'partida') acordada(); });
addEventListener('pagehide', pausar);
document.addEventListener('contextmenu', (ev) => { if (relogio) ev.preventDefault(); });
desenhar();
