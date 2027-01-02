// Chibolete com sala: cada jogador no seu celular.
// Usa as peças da página (window.Chibolete) e as salas em ../comum/salas.js.
//
// Só o cartão de cada um fica no segredo do banco, liberado para o dono. Os votos também ficam
// escondidos até todos votarem. O estado público nunca diz o local nem quem é espia.
import { conectar, limparCodigo, limparNome } from '../comum/salas.js';
import { firebaseConfig } from '../comum/firebase-config.js';
import { qrcode } from '../comum/qrcode.js';
import { ligarConversa, desligarConversa } from '../comum/conversa.js';

const { app, janela, dlg, esc, nomeLocal, espiga, ico, embaralha, acaso, MIN_POR_N, plural, toca, acorda, LOCAIS, DICAS, listaDe, sorteiaLocal, dicasDe, acertaCats, trocaCat, ajusteCats, fichasLocais, CATEGORIAS, voltar } = window.Chibolete;
const LUGARES = 12, MINIMO = 3;
const $ = (s, r = document) => r.querySelector(s);
const guarda = {
  ler: (k) => { try { return localStorage.getItem(`chibolete.${k}`) || ''; } catch { return ''; } },
  por: (k, v) => { try { v ? localStorage.setItem(`chibolete.${k}`, v) : localStorage.removeItem(`chibolete.${k}`); } catch { /* sem armazenamento */ } },
};

let conexao = null, sala = null, E = null, jogadores = [], individuais = [], conectado = false;
let segredos = new Map(), chaveTela = '', ultimaTela = '', segurando = false, pendente = false, ocupado = false, tique = 0, erro = '', suspeito = null, local = null;
let config = { espias: 0, minutos: 0, rodadas: 5, fora: new Set(), cats: ['biblia'] }, ajustando = false;

const salas = () => (conexao ||= conectar({ config: firebaseConfig, jogo: 'chibolete', lugares: LUGARES }).catch((e) => { conexao = null; throw e; }));
const mensagem = (e) => (e?.tipo ? e.message : 'Algo deu errado. Tente de novo.');
const eu = () => sala.lugar;
const chefe = () => eu() === 0;
const nomeDe = (l) => esc(jogadores[l]?.nome || E?.nomes?.[l] || `Jogador ${l + 1}`);
const pilhaCartoes = (e = E) => `p${e.partida}r${e.rodada}-cartao`;
const pilhaVotos = (e = E) => `p${e.partida}r${e.rodada}-voto${e.nv}`;
const naPartida = () => E.ordem.includes(eu());
const nEspias = () => E.espias;
const catsDa = (e = E) => acertaCats(e?.cats);
const precisos = () => E.ordem.length - E.espias;
const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);
const lerCartao = (t) => { const [a, b, c] = String(t).split('|'); return a === 'e' ? { espia: true, dica: DICAS[+b] } : { espia: false, p: LOCAIS[+c].p[+b], local: +c }; };
const cartaoDe = (l) => { const t = segredos.get(`${pilhaCartoes()}/${l}`); return t === undefined ? null : lerCartao(t); };
const topo = (t) => `<header class="topo"><b>Chibolete</b><span>${conectado ? t : 'Sem conexão…'}</span><botao-conversa></botao-conversa><button data-s="sala">Sala</button></header>`;
const h1 = (t, c = '') => `<h1 tabindex="-1" class="${c}">${t}</h1>`;
const esperando = (t) => `<p class="espera">${t}</p>`;

/* ---------- entrada ---------- */
export async function entrada() {
  const c = limparCodigo(location.hash.slice(1));
  if (c.length < 4) return telaEntrada();
  app.innerHTML = `<main class="tela cen">${h1('Procurando a sala', 'gr')}<p class="codigo">${esc(c)}</p></main>`;
  try {
    const s = await salas(), q = await s.consultar(c);
    if (q.existe && q.meuLugar !== null) return abrir(await s.entrar(c, 'x'));
    if (q.existe && !q.cheia) return telaEntrada({ codigo: c, quem: q.nomes.find(Boolean) });
    history.replaceState(null, '', location.pathname);
    telaEntrada(null, q.existe ? 'Essa sala já está completa.' : `Não existe uma sala com o código ${c}.`);
  } catch (e) { telaEntrada({ codigo: c }, mensagem(e)); }
}

function telaEntrada(convite = null, aviso = '') {
  const antiga = guarda.ler('sala');
  app.innerHTML = `<header class="topo"><b>Chibolete</b><span></span><button type="button" data-s="inicio">Voltar</button></header><main class="tela"><form class="entra" novalidate>
    ${h1(convite ? `Sala ${esc(convite.codigo)}` : 'Cada um no seu celular', 'gr')}
    <p class="leve">${convite ? `${esc(convite.quem || 'Alguém')} convidou você para jogar.` : 'Uma pessoa abre a sala. As outras leem o QR code ou digitam o código.'}</p>
    <label for="s-nome">Seu nome</label><input id="s-nome" maxlength="18" autocomplete="given-name" autocapitalize="words" value="${esc(guarda.ler('nome'))}">
    ${convite ? '' : '<div id="cx" hidden><label for="s-cod">Código da sala</label><input id="s-cod" class="cod" maxlength="8" autocomplete="off" autocapitalize="characters" spellcheck="false"></div>'}
    <p class="erro" role="alert">${esc(aviso)}</p>
    <button class="pri" id="s-ok">${convite ? 'Entrar na sala' : 'Abrir uma sala'}</button>
    ${convite ? '' : '<button type="button" class="sec" data-s="codigo">Entrar com um código</button>'}
    ${!convite && antiga ? `<button type="button" class="lisa" data-s="antiga">Voltar para a sala ${esc(antiga)}</button>` : ''}</form></main>`;
  chaveTela = 'entrada'; scrollTo(0, 0);
  const falha = $('.erro', app), ok = $('#s-ok');
  const tentar = async (fazer) => {
    if (ocupado) return;
    ocupado = true; falha.textContent = ''; const antes = ok.textContent; ok.disabled = true; ok.textContent = 'Conectando…';
    try { abrir(await fazer(await salas())); } catch (e) { falha.textContent = mensagem(e); ok.disabled = false; ok.textContent = antes; } finally { ocupado = false; }
  };
  $('form', app).onsubmit = (ev) => {
    ev.preventDefault(); acorda();
    const n = limparNome($('#s-nome').value);
    if (!n) { falha.textContent = 'Escreva seu nome primeiro.'; $('#s-nome').focus(); return; }
    guarda.por('nome', n);
    if (convite) return tentar((s) => s.entrar(convite.codigo, n));
    if ($('#cx').hidden) return tentar((s) => s.criar(n));
    const c = limparCodigo($('#s-cod').value);
    if (c.length < 4) { falha.textContent = 'O código tem 4 letras.'; $('#s-cod').focus(); return; }
    tentar((s) => s.entrar(c, n));
  };
  app.querySelector('[data-s=codigo]')?.addEventListener('click', (ev) => {
    $('#cx').hidden = false; ev.target.remove(); ok.textContent = 'Entrar na sala'; $('#s-cod').focus();
  });
  app.querySelector('[data-s=antiga]')?.addEventListener('click', () => tentar(async (s) => {
    const q = await s.consultar(antiga);
    if (q.existe && q.meuLugar !== null) return s.entrar(antiga, 'x');
    guarda.por('sala', ''); throw Object.assign(new Error('Essa sala não existe mais.'), { tipo: 'inexistente' });
  }));
}

function abrir(nova) {
  sala = nova; E = null; segredos = new Map(); chaveTela = ''; ajustando = false; suspeito = local = null;
  guarda.por('sala', sala.codigo); history.replaceState(null, '', `#${sala.codigo}`);
  acorda();
  let fila = Promise.resolve();
  sala.aoMudar((n) => { fila = fila.then(() => receber(n)).catch((e) => { console.error(e); erro = mensagem(e); desenhar(); }); });
  ligarConversa(sala);
}

/* ---------- novidades da sala ---------- */
async function receber(n) {
  if (!sala) return;
  const s = sala, e = n.estado;
  if (e) await conhecer(e);
  if (sala !== s) return;
  if (E && e && (e.fase !== E.fase || e.rodada !== E.rodada || e.partida !== E.partida)) { suspeito = local = null; erro = ''; if (e.fase !== 'fim') ajustando = false; }
  if (e?.voto?.final && E?.fase === 'rodada') toca();
  jogadores = n.jogadores; individuais = n.individuais; conectado = n.conectado; E = e;
  desenhar(); talvezApurar();
}
async function conhecer(e) {
  const pedir = [];
  if (e.fase === 'fim') for (const l of e.ordem) pedir.push([pilhaCartoes(e), l]);
  else if (e.ordem.includes(eu())) pedir.push([pilhaCartoes(e), eu()]);
  if (e.fase === 'apura') for (const l of e.voto.votou) pedir.push([pilhaVotos(e), l]);
  await Promise.all(pedir.filter(([p, i]) => !segredos.has(`${p}/${i}`)).map(async ([p, i]) => segredos.set(`${p}/${i}`, await sala.ler(p, i))));
}
const votaram = () => E.ordem.filter((l) => individuais[l] === pilhaVotos());
const eleitores = () => E.ordem.filter((l) => l !== E.voto.para);

// Quando o último voto chega, um dos celulares abre a apuração. Os outros só ajudam se ele demorar.
let apurando = '';
function talvezApurar() {
  if (E?.fase !== 'voto' || !naPartida()) return;
  const pv = pilhaVotos(), v = votaram();
  if (v.length < eleitores().length || apurando === pv) return;
  apurando = pv;
  const vez = E.ordem.filter((l) => l === eu() || jogadores[l]?.online).indexOf(eu());
  setTimeout(() => { if (E?.fase === 'voto' && pilhaVotos() === pv) apurar(); }, vez * 900);
}
const apurar = () => mexer((e) => {
  if (e.fase !== 'voto') return null;
  const p = pilhaVotos(e), v = e.ordem.filter((l) => individuais[l] === p);
  e.fase = 'apura'; e.voto.votou = v;
  return { estado: e, revelar: Object.fromEntries(v.map((l) => [`${p}/${l}`, 'todos'])) };
});

async function mexer(fn) {
  try { await sala.mudar(fn); } catch (e) { erro = mensagem(e); desenhar(); }
}

/* ---------- sorteio e relógio ---------- */
const prontos = () => jogadores.map((j, i) => (j && !config.fora.has(i) ? i : -1)).filter((i) => i >= 0);
const espiasPara = (n) => (n === 12 ? 2 : n === 3 ? 1 : (config.espias || (n >= 9 ? 2 : 1)));
const minutosPara = (n) => config.minutos || MIN_POR_N(n);

function sortear({ partida, rodada, pontos, usados, primeiro }) {
  const ordem = prontos(), n = ordem.length, k = espiasPara(n);
  if (n < MINIMO) { erro = 'O Chibolete precisa de pelo menos 3 jogadores.'; desenhar(); return; }
  const cats = [...config.cats], q = sorteiaLocal(usados, cats), onde = q.local, espioes = embaralha(ordem).slice(0, k);
  const papeis = embaralha([0, 1, 2, 3, 4, 5, 6, 7, 8, 9]), dicas = embaralha(dicasDe(cats));
  const total = minutosPara(n) * 60000;
  const e = {
    partida, rodada, rodadas: config.rodadas, espias: k, cats, ordem, usados: q.usados, pontos: Object.fromEntries(ordem.map((l) => [l, pontos[l] || 0])),
    nomes: Object.fromEntries(ordem.map((l) => [l, jogadores[l].nome])),
    primeiro: ordem.includes(primeiro) ? primeiro : ordem[acaso(n)],
    fase: 'cartoes', total, restante: total, fimEm: 0, acusou: [], acusacoes: [], nv: 0, voto: null, palpites: [], quem: null, fim: null,
  };
  const p = pilhaCartoes(e), antes = E ? `${E.partida}.${E.rodada}` : '';
  mexer((x) => ((x ? `${x.partida}.${x.rodada}` : '') !== antes ? null : {
    estado: e,
    esconder: { [p]: Object.fromEntries(ordem.map((l) => [l, espioes.includes(l) ? `e|${dicas.pop()}` : `l|${papeis.pop()}|${onde}`])) },
    revelar: Object.fromEntries(ordem.map((l) => [`${p}/${l}`, l])),
  }));
}
const parar = (e) => { if (e.fimEm) { e.restante = Math.max(0, e.fimEm - sala.agora()); e.fimEm = 0; } };
const andar = (e) => { e.fimEm = sala.agora() + e.restante; };
const abrirVoto = (e, v) => { e.nv++; e.voto = { ...v, votou: [] }; e.fase = 'voto'; };

let avisouFim = '';
function marcar() {
  const h = $('#hora'); if (!h || E?.fase !== 'rodada') return;
  const ms = E.fimEm ? Math.max(0, E.fimEm - sala.agora()) : E.restante, s = Math.ceil(ms / 1000);
  h.textContent = `${Math.floor(s / 60)}:${String(s % 60).padStart(2, '0')}`;
  $('#arco').setAttribute('stroke-dasharray', `${ms / E.total * 100} 100`);
  $('#relo').classList.toggle('acaba', s <= 30);
  const k = pilhaCartoes();
  if (E.fimEm && ms <= 0 && naPartida() && avisouFim !== k) {
    avisouFim = k;
    // Quem abriu a sala chama a votação final. Se ele sumiu, outro celular chama.
    setTimeout(() => mexer((e) => {
      if (e.fase !== 'rodada' || !e.fimEm || e.fimEm > sala.agora() + 500) return null;
      parar(e); abrirVoto(e, { final: 1, k: 0, para: e.primeiro }); return { estado: e };
    }), chefe() ? 0 : 2500 + 700 * E.ordem.indexOf(eu()));
  }
}

/* ---------- pontos ---------- */
function resultado() {
  const f = E.fim, c = Object.fromEntries(E.ordem.map((l) => [l, cartaoDe(l)])), es = E.ordem.filter((l) => c[l].espia), v = es.length > 1;
  const g = Object.fromEntries(E.ordem.map((l) => [l, 0])), onde = c[E.ordem.find((l) => !c[l].espia)].local;
  let titulo, texto, grupo = false;
  if (f.tipo === 'condenado' && c[f.q].espia) {
    grupo = true; for (const l of E.ordem) if (l !== f.q) g[l] = 1;
    const a = E.acusacoes.find((x) => x.para === f.q); if (a) g[a.de]++;
    titulo = 'O grupo venceu'; texto = `${nomeDe(f.q)} era espia e foi descoberto.${a ? ` ${nomeDe(a.de)} ganha 1 ponto a mais por ter acusado primeiro.` : ''}${v ? ' O outro espia escapou e pontua com o grupo.' : ''}`;
  } else if (f.tipo === 'palpite') {
    const ok = E.palpites.filter((p) => p.local === onde);
    if (ok.length) {
      es.forEach((l) => { g[l] = 2; }); ok.forEach((p) => { g[p.de] += 2; });
      titulo = v ? 'Os espias venceram' : 'O espia venceu'; texto = `${ok.map((p) => nomeDe(p.de)).join(' e ')} ${plural(ok.length, 'descobriu', 'descobriram')} o local.`;
    } else {
      grupo = true; for (const l of E.ordem) if (!es.includes(l)) g[l] = 1;
      titulo = 'O grupo venceu'; texto = E.palpites.map((p) => `${nomeDe(p.de)} apostou em ${LOCAIS[p.local].nome}`).join(', e ') + (v ? '. Os dois erraram.' : ' e errou.');
    }
  } else {
    es.forEach((l) => { g[l] = f.tipo === 'condenado' ? 4 : 2; });
    titulo = v ? 'Os espias venceram' : 'O espia venceu'; texto = f.tipo === 'condenado' ? `${nomeDe(f.q)} era inocente e foi condenado.` : 'O tempo acabou e ninguém foi condenado.';
  }
  return { titulo, texto, grupo, ganho: g, es, onde, c, pontos: Object.fromEntries(E.ordem.map((l) => [l, E.pontos[l] + g[l]])) };
}
const encerrar = (e, fim) => {
  parar(e); e.fase = 'fim'; e.fim = fim;
  return { estado: e, revelar: Object.fromEntries(e.ordem.map((l) => [`${pilhaCartoes(e)}/${l}`, 'todos'])) };
};

/* ---------- telas ---------- */
const link = () => `${location.origin}${location.pathname}#${sala.codigo}`;
const desenhoQR = () => { const q = qrcode(0, 'M'); q.addData(link()); q.make(); return `<div class="qr" role="img" aria-label="QR code para entrar na sala">${q.createSvgTag({ cellSize: 4, margin: 0, scalable: true })}</div>`; };
const rolo = () => `<div class="rolo" id="s-rolo" data-segurar><div class="papel" id="s-papel" aria-live="polite"></div><div class="vara"></div><div class="vara"></div><div class="lacre">${espiga}</div></div>`;
const ajustes = () => {
  const n = prontos().length, k = espiasPara(n);
  return `<section>${ajusteCats(config.cats, 'data-s')}<div class="ajuste"><strong>Espias</strong><div class="passo"><button data-s="esp" data-v="1" aria-pressed="${k === 1}" ${n === 12 ? 'disabled' : ''}>1</button><button data-s="esp" data-v="2" aria-pressed="${k === 2}" ${n <= 3 ? 'disabled' : ''}>2</button></div><small>${n === 12 ? 'Com 12 jogadores, são sempre 2 espias.' : n <= 3 ? 'Com 3 jogadores, só dá para ter 1 espia.' : n <= 6 ? 'Sugestão para até 6 jogadores: 1 espia.' : n <= 8 ? 'Com 7 ou 8 jogadores, o grupo escolhe. Na primeira vez, usem 1.' : 'Sugestão a partir de 9 jogadores: 2 espias.'}</small></div>
    <div class="ajuste"><strong>Tempo da rodada</strong><div class="passo"><button data-s="min" data-v="-1" aria-label="Menos tempo">−</button><output>${minutosPara(Math.max(n, 3))} min</output><button data-s="min" data-v="1" aria-label="Mais tempo">+</button></div><small>Sugestão para ${Math.max(n, 3)} jogadores: ${MIN_POR_N(Math.max(n, 3))} minutos.</small></div>
    <div class="ajuste"><strong>Rodadas</strong><div class="passo"><button data-s="rod" data-v="-1" aria-label="Menos rodadas">−</button><output>${config.rodadas}</output><button data-s="rod" data-v="1" aria-label="Mais rodadas">+</button></div></div></section>`;
};
const T = {
  lobby: () => {
    const gente = jogadores.map((j, i) => ({ j, i })).filter((x) => x.j), n = prontos().length;
    return `${topo(`${gente.length} ${plural(gente.length, 'jogador', 'jogadores')}`)}<main class="tela">
      <div class="cen">${h1(E?.fase === 'podio' ? 'Jogar de novo' : E ? 'Quem joga a próxima?' : 'Entrem na sala', 'gr')}<p class="leve">${E?.fase === 'podio' ? 'As opções são as da última partida. Mude o que quiser.' : 'Leiam o QR code com a câmera ou digitem o código no jogo.'}</p></div>
      ${E?.fase === 'podio' ? '' : desenhoQR()}<p class="codigo" aria-label="Código ${[...sala.codigo].join(' ')}">${sala.codigo}</p>
      <ul class="gente">${gente.map(({ j, i }) => `<li class="${config.fora.has(i) ? 'fora' : ''}"><b>${esc(j.nome)}</b><small>${i === eu() ? 'você' : !j.online ? 'desconectou' : i === 0 ? 'abriu a sala' : ''}</small>${chefe() && i ? `<button data-s="fora" data-i="${i}">${config.fora.has(i) ? 'Incluir' : 'Tirar'}</button>` : ''}</li>`).join('')}</ul>
      ${chefe() ? ajustes() : ''}
      <div class="fim"><p class="erro" aria-live="polite">${erro}</p>${chefe() ? `<button class="pri" data-s="comecar" ${n < MINIMO ? 'disabled' : ''}>${n < MINIMO ? `Faltam ${MINIMO - n} para começar` : 'Sortear os personagens'}</button>` : esperando(gente.length < MINIMO ? 'Esperando mais jogadores entrarem.' : `Quando todos entrarem, ${nomeDe(0)} sorteia os personagens.`)}<button data-s="convite">Enviar o convite</button>${E?.fase === 'podio' && chefe() ? '<button class="lisa" data-s="resultado">Voltar ao resultado</button>' : ''}</div></main>`;
  },
  espera: () => `${topo(`Rodada ${E.rodada} de ${E.rodadas}`)}<main class="tela cen">${h1('Partida em andamento', 'gr')}<p>Você entra na próxima rodada. Enquanto isso, escute as perguntas e tente descobrir o espia.</p><div class="fim"><button data-s="locais">Ver a lista de locais</button></div></main>`,
  cartoes: () => {
    const p = `${pilhaCartoes()}:visto`, faltam = E.ordem.filter((l) => individuais[l] !== p), vi = individuais[eu()] === p;
    return `${topo(`Rodada ${E.rodada} de ${E.rodadas}`)}<main class="tela vez"><div><p class="leve">Cartão de</p>${h1(nomeDe(eu()))}</div>
      <p>Clique e segure para ver o local e o seu personagem.</p>${rolo()}
      <div class="fim"><button class="pri segura" data-segurar>Clique e segure</button>
      <p class="leve">${faltam.length ? `Falta ver: ${juntar(faltam.map(nomeDe))}.` : 'Todos já viram o cartão.'}</p>
      ${chefe() ? `<button class="sec" data-s="iniciar">${faltam.length ? 'Iniciar mesmo assim' : 'Iniciar o relógio'}</button>` : esperando(vi ? `${nomeDe(0)} vai iniciar o relógio.` : 'Veja o seu cartão primeiro.')}</div></main>`;
  },
  rodada: () => {
    const usei = E.acusou.includes(eu());
    return `${topo(`Rodada ${E.rodada} de ${E.rodadas}`)}<main class="tela"><div class="cen"><p class="leve">${E.espias === 1 ? 'Há 1 espia no grupo.' : 'Há 2 espias no grupo, e um não sabe do outro.'}</p>${h1(`${E.primeiro === eu() ? 'Você faz' : `${nomeDe(E.primeiro)} faz`} a primeira pergunta`, 'gr')}</div>
      <div class="relo" id="relo"><svg viewBox="0 0 200 200" aria-hidden="true"><circle cx="100" cy="100" r="88" fill="var(--claro)" stroke="var(--pap2)" stroke-width="14"/><circle id="arco" cx="100" cy="100" r="88" fill="none" stroke="var(--oliva)" stroke-width="14" pathLength="100" stroke-dasharray="100 100" transform="rotate(-90 100 100)"/></svg><div><output id="hora"></output>${chefe() ? `<button data-s="pausa">${E.fimEm ? 'Pausar' : 'Continuar'}</button>` : `<span class="leve">${E.fimEm ? '' : 'pausado'}</span>`}</div></div>
      <p class="cen">Quem responde faz a próxima pergunta, mas não para quem acabou de perguntar a ele.</p>
      <div class="fim"><button class="pri" data-s="acusar" ${usei ? 'disabled' : ''}>${usei ? 'Você já acusou nesta rodada' : 'Acusar alguém'}</button><button data-s="palpite">Sou espia: vou adivinhar o local</button>
      <div class="dupla"><button class="segura menor" data-segurar>Segure e reveja o cartão</button><button data-s="locais">Ver a lista de locais</button></div><p class="erro" aria-live="polite">${erro}</p></div></main>`;
  },
  acusar: () => (E.quem === eu() ? `${topo('Relógio parado')}<main class="tela">${h1('Quem é o suspeito?', 'gr')}<p class="leve">Cada um só pode acusar uma vez por rodada.</p>
      <div class="fichas">${E.ordem.filter((l) => l !== eu()).map((l) => `<button data-s="suspeito" data-i="${l}" aria-pressed="${suspeito === l}">${nomeDe(l)}</button>`).join('')}</div>
      <div class="fim"><p class="erro" aria-live="polite">${erro}</p><button class="pri" data-s="votar">Abrir a votação</button><button class="lisa" data-s="cancelar">Cancelar e voltar ao relógio</button></div></main>`
    : `${topo('Relógio parado')}<main class="tela cen">${h1(`${nomeDe(E.quem)} vai acusar alguém`, 'gr')}<p>Escutem a acusação. A votação abre em seguida.</p><div class="fim">${chefe() ? '<button class="lisa" data-s="cancelar">Cancelar e voltar ao relógio</button>' : ''}</div></main>`),
  voto: () => {
    const v = E.voto, q = precisos(), m = E.ordem.length - 1, ja = votaram(), faltam = eleitores().filter((l) => !ja.includes(l)), votei = ja.includes(eu()), souEu = v.para === eu();
    return `${topo(v.final ? 'O tempo acabou' : 'Relógio parado')}<main class="tela">${v.final ? '<p class="cen">Contem suas suspeitas ao grupo. Depois, votem em um suspeito por vez.</p>' : ''}
      <div class="cen"><p class="leve">${v.final ? `Suspeito ${v.k + 1} de ${E.ordem.length}` : `${nomeDe(v.de)} acusa`}</p>${h1(souEu ? 'Você' : nomeDe(v.para), 'gr')}</div>
      <p class="votos"><b>${q}</b>${q === m ? `${plural(q, 'voto necessário', 'votos necessários')}: todos, menos ${nomeDe(v.para)}` : `votos necessários, de ${m} possíveis`}</p>
      ${souEu ? '<p class="cen">Você não vota. Não comente o local durante a votação.</p>' : votei ? '<p class="cen"><b>Voto registrado.</b> O resultado aparece quando todos votarem.</p>' : `<p class="cen">Você acha que ${nomeDe(v.para)} é espia? Seu voto é secreto até o fim.</p>`}
      <div class="fim">${souEu || votei ? '' : '<button class="pri" data-s="voto" data-v="1">Sim, é espia</button><button class="sec" data-s="voto" data-v="0">Não é espia</button>'}
      <p class="leve cen">${faltam.length ? `Falta votar: ${juntar(faltam.map((l) => nomeDe(l) + (l !== eu() && !jogadores[l]?.online ? ' (desconectou)' : '')))}.` : 'Contando os votos…'}</p>
      ${chefe() && faltam.length && (souEu || votei) ? '<button class="lisa" data-s="apurar">Encerrar sem esperar</button>' : ''}<p class="erro" aria-live="polite">${erro}</p></div></main>`;
  },
  apura: () => {
    const v = E.voto, sim = v.votou.filter((l) => segredos.get(`${pilhaVotos()}/${l}`) === 1).length, cond = sim >= precisos(), ultimo = v.final && v.k >= E.ordem.length - 1;
    return `${topo('Votação')}<main class="tela"><div class="cen"><p class="leve">Votos contra ${nomeDe(v.para)}</p>${h1(cond ? 'Condenado' : precisos() === E.ordem.length - 1 ? 'Não foi unânime' : 'Faltaram votos', 'gr')}</div>
      <p class="votos"><b>${sim}</b>de ${precisos()} necessários</p>
      <ul class="gente">${eleitores().map((l) => { const x = v.votou.includes(l) ? segredos.get(`${pilhaVotos()}/${l}`) : null; return `<li><b>${nomeDe(l)}</b><span class="${x === 1 ? 'e' : ''}">${x === 1 ? 'É espia' : x === 0 ? 'Não é espia' : 'Não votou'}</span></li>`; }).join('')}</ul>
      <div class="fim">${chefe() ? `<button class="pri" data-s="seguir">${cond ? `Revelar quem é ${nomeDe(v.para)}` : v.final ? (ultimo ? 'Ver o resultado' : 'Próximo suspeito') : 'Voltar ao relógio'}</button>` : esperando(`Esperando ${nomeDe(0)} continuar.`)}<p class="erro" aria-live="polite">${erro}</p></div></main>`;
  },
  palpite: () => {
    const p = E.palpites, c = cartaoDe(eu()), minha = p.length ? c?.espia && p[0].de !== eu() : E.quem === eu();
    const antes = p.length ? `<p>${nomeDe(p[0].de)} apostou em ${nomeLocal(LOCAIS[p[0].local])}. O outro espia também se revela. Vale repetir o palpite.</p>` : '';
    return minha ? `${topo('Palpite')}<main class="tela">${antes}${h1(`${nomeDe(eu())}, onde vocês estão?`, 'gr')}${fichasLocais(catsDa(), 'data-s', local)}
      <div class="fim"><p class="erro" aria-live="polite">${erro}</p><button class="pri" data-s="apostar">Confirmar palpite</button></div></main>`
      : `${topo('Relógio parado')}<main class="tela cen">${p.length ? `${antes}${h1('Falta o outro espia', 'gr')}` : `${h1(`${nomeDe(E.quem)} é espia!`, 'gr')}<p>Está escolhendo o local. Ninguém comenta nada.</p>`}</main>`;
  },
  fim: () => {
    const r = resultado(), l = LOCAIS[r.onde], ult = E.rodada >= E.rodadas;
    return `<div class="vence ${r.grupo ? 'g' : ''}"><botao-conversa class="canto"></botao-conversa>${h1(r.titulo)}<p>${r.texto}</p></div><main class="tela"><div><p class="leve">${plural(r.es.length, 'O espia era', 'Os espias eram')} ${r.es.map(nomeDe).join(' e ')}. Vocês estavam em:</p><h2 class="gr">${nomeLocal(l)}</h2>${l.ref ? `<p class="leve">${l.ref}</p>` : ''}</div>
      <ul class="quem">${E.ordem.map((i) => { const c = r.c[i], p = c.p; return `<li><h3>${nomeDe(i)}</h3><div class="pt">+${r.ganho[i]}<small>total ${r.pontos[i]}</small></div>${c.espia ? '<p class="e"><b>Espia</b></p>' : `<p><b>${p[0]}.</b> ${p[1]} <span class="leve">${p[2]}${p[3] ? `. ${p[3]}.` : ''}</span></p>`}</li>`; }).join('')}</ul>
      <div class="fim">${chefe() ? `<button class="pri" data-s="${ult ? 'podio' : 'outra'}">${ult ? 'Ver o placar final' : `Ir para a rodada ${E.rodada + 1}`}</button>${ult ? '' : '<button data-s="ajustar">Mudar jogadores ou tempo</button>'}` : esperando(`Esperando ${nomeDe(0)} continuar.`)}<p class="erro" aria-live="polite">${erro}</p></div></main>`;
  },
  podio: () => {
    const o = [...E.ordem].sort((a, b) => E.pontos[b] - E.pontos[a]), mx = E.pontos[o[0]], g = o.filter((i) => E.pontos[i] === mx), max = Math.max(mx, 1);
    return `<div class="vence g"><botao-conversa class="canto"></botao-conversa>${h1(g.length === 1 ? `${nomeDe(g[0])} venceu` : 'Empate no topo')}<p>${g.length === 1 ? 'Terminou' : `${juntar(g.map(nomeDe))}, todos`} com ${mx} ${plural(mx, 'ponto', 'pontos')} em ${E.rodada} ${plural(E.rodada, 'rodada', 'rodadas')}.</p></div><main class="tela"><ul class="quem">${o.map((i) => `<li><h3>${nomeDe(i)}</h3><div class="pt">${E.pontos[i]}</div><div class="barra"><i style="width:${E.pontos[i] / max * 100}%"></i></div></li>`).join('')}</ul>
      <div class="fim"><h2 class="cen">Querem jogar de novo?</h2>${chefe() ? '<button class="pri" data-s="ajustar">Jogar de novo</button>' : esperando(`${nomeDe(0)} escolhe as opções e começa.`)}<p class="erro" aria-live="polite">${erro}</p></div></main>`;
  },
};

function desenhar() {
  if (!sala) return;
  if (segurando) { pendente = true; return; }
  pendente = false;
  const nome = !E || ajustando ? 'lobby' : !naPartida() && !['fim', 'podio'].includes(E.fase) ? 'espera' : E.fase;
  const chave = `${nome}.${E ? `${E.partida}.${E.rodada}.${E.nv}.${E.palpites.length}` : ''}`, y = scrollY;
  const html = T[nome]();
  if (html === ultimaTela && chave === chaveTela) return; // nada mudou: um toque em andamento não se perde
  ultimaTela = html; app.innerHTML = html;
  if (chave !== chaveTela) { scrollTo(0, 0); $('h1', app)?.focus({ preventScroll: true }); } else scrollTo(0, y);
  chaveTela = chave;
  clearInterval(tique);
  if (nome === 'rodada') { marcar(); tique = setInterval(marcar, 250); }
}

/* ---------- ações ---------- */
const A = {
  inicio: () => { history.replaceState(null, '', location.pathname); voltar(); },
  sala: () => janela(`Sala ${sala.codigo}`, `${desenhoQR()}<p class="cen">Se alguém cair, é só ler o QR code de novo com o mesmo celular.</p><button data-s="convite">Enviar o convite</button><button data-s="regras">Como se joga</button><button data-s="sair">Sair da sala</button>`),
  regras: () => { dlg.close(); window.Chibolete.verRegras(); },
  locais: () => window.Chibolete.verLocais(catsDa()),
  convite: async (_, __, b) => {
    try {
      if (navigator.share) return void await navigator.share({ title: 'Chibolete', text: `Entre na minha sala: ${sala.codigo}`, url: link() });
      await navigator.clipboard.writeText(link()); b.textContent = 'Link copiado';
    } catch (e) { if (e.name !== 'AbortError') b.textContent = `Envie este código: ${sala.codigo}`; }
  },
  sair: async () => {
    dlg.open && dlg.close(); const s = sala, comecou = !!E; sala = null; desligarConversa(); clearInterval(tique);
    history.replaceState(null, '', location.pathname); if (!comecou) guarda.por('sala', '');
    voltar(); try { await (comecou ? s.sair() : s.desistir()); } catch { /* sem rede */ }
  },
  fora: (i) => { config.fora.has(i) ? config.fora.delete(i) : config.fora.add(i); desenhar(); },
  esp: (_, v) => { config.espias = v; desenhar(); },
  min: (_, v) => { config.minutos = Math.min(20, Math.max(1, minutosPara(Math.max(prontos().length, 3)) + v)); desenhar(); },
  rod: (_, v) => { config.rodadas = Math.min(listaDe(config.cats).length, Math.max(E && E.fase === 'fim' ? E.rodada + 1 : 1, config.rodadas + v)); desenhar(); },
  cat: (i) => { const n = trocaCat(config.cats, CATEGORIAS[i].id); erro = n ? '' : 'Deixem pelo menos uma categoria marcada.'; if (n) { config.cats = n; config.rodadas = Math.min(config.rodadas, listaDe(n).length); } desenhar(); },
  comecar: () => (E?.fase === 'fim' ? A.outra() : A.denovo()),
  denovo: () => sortear({ partida: (E?.partida || 0) + 1, rodada: 1, pontos: {}, usados: E?.usados || [], primeiro: null }),
  outra: () => { const r = resultado(), i = E.ordem.indexOf(E.primeiro); sortear({ partida: E.partida, rodada: E.rodada + 1, pontos: { ...r.pontos }, usados: [...E.usados, r.onde], primeiro: E.ordem[(i + 1) % E.ordem.length] }); },
  // As opções voltam como estavam na última partida, mesmo que a página tenha sido recarregada.
  ajustar: () => { config = { ...config, espias: E.espias, minutos: Math.round(E.total / 60000), rodadas: E.rodadas, cats: catsDa() }; ajustando = true; desenhar(); },
  resultado: () => { ajustando = false; desenhar(); },
  podio: () => { const r = resultado(); mexer((e) => (e.fase !== 'fim' ? null : { estado: { ...e, fase: 'podio', pontos: r.pontos, usados: [...e.usados, r.onde] } })); },
  iniciar: () => mexer((e) => { if (e.fase !== 'cartoes') return null; e.fase = 'rodada'; andar(e); return { estado: e }; }),
  pausa: () => mexer((e) => { if (e.fase !== 'rodada') return null; e.fimEm ? parar(e) : andar(e); return { estado: e }; }),
  acusar: () => mexer((e) => { if (e.fase !== 'rodada' || e.acusou.includes(eu())) return null; parar(e); e.fase = 'acusar'; e.quem = eu(); return { estado: e }; }),
  cancelar: () => mexer((e) => { if (e.fase !== 'acusar') return null; e.fase = 'rodada'; e.quem = null; andar(e); return { estado: e }; }),
  suspeito: (i) => { suspeito = i; erro = ''; desenhar(); },
  votar: () => {
    if (suspeito === null) { erro = 'Escolha o suspeito.'; desenhar(); return; }
    const q = suspeito;
    mexer((e) => { if (e.fase !== 'acusar' || e.quem !== eu()) return null; e.acusou.push(eu()); e.acusacoes.push({ de: eu(), para: q }); e.quem = null; abrirVoto(e, { de: eu(), para: q }); return { estado: e }; });
  },
  voto: async (_, v) => {
    if (ocupado) return; ocupado = true; app.querySelectorAll('[data-s=voto]').forEach((b) => { b.disabled = true; });
    const p = pilhaVotos();
    try { await sala.registrar({ esconder: { [p]: { [eu()]: v } }, individual: p }); } catch (e) { erro = mensagem(e); desenhar(); } finally { ocupado = false; }
  },
  apurar,
  seguir: () => {
    const p = pilhaVotos(), sim = E.voto.votou.filter((l) => segredos.get(`${p}/${l}`) === 1).length, cond = sim >= precisos();
    mexer((e) => {
      if (e.fase !== 'apura' || pilhaVotos(e) !== p) return null;
      const v = e.voto;
      if (cond) return encerrar(e, { tipo: 'condenado', q: v.para });
      if (!v.final) { e.fase = 'rodada'; e.voto = null; andar(e); return { estado: e }; }
      if (v.k >= e.ordem.length - 1) return encerrar(e, { tipo: 'tempo' });
      const i = e.ordem.indexOf(e.primeiro); abrirVoto(e, { final: 1, k: v.k + 1, para: e.ordem[(i + v.k + 1) % e.ordem.length] }); return { estado: e };
    });
  },
  palpite: () => {
    if (!cartaoDe(eu())?.espia) { erro = 'Só o espia pode dar o palpite.'; desenhar(); return; }
    janela('Você vai se revelar?', '<p>O relógio para, todos ficam sabendo que você é espia e a rodada termina com o palpite, certo ou errado.</p><button class="pri" data-s="revelar">Sim, vou adivinhar</button><button data-a="fecha">Ainda não</button>');
  },
  revelar: () => { dlg.close(); mexer((e) => { if (e.fase !== 'rodada') return null; parar(e); e.fase = 'palpite'; e.quem = eu(); return { estado: e }; }); },
  local: (i) => { local = i; erro = ''; desenhar(); },
  apostar: () => {
    if (local === null) { erro = 'Escolha um local da lista.'; desenhar(); return; }
    const l = local;
    mexer((e) => {
      if (e.fase !== 'palpite' || e.palpites.some((p) => p.de === eu())) return null;
      e.palpites.push({ de: eu(), local: l });
      return e.palpites.length < e.espias ? { estado: e } : encerrar(e, { tipo: 'palpite' });
    });
  },
};
document.addEventListener('click', (ev) => {
  const b = ev.target.closest('[data-s]');
  if (!b || b.disabled || ['codigo', 'antiga'].includes(b.dataset.s)) return;
  A[b.dataset.s]?.(Number(b.dataset.i), Number(b.dataset.v), b);
});

/* ---------- segurar para ver ---------- */
// O texto secreto só existe na página enquanto o dedo está na tela.
const conteudo = () => {
  const c = cartaoDe(eu()); if (!c) return '<p>Buscando o seu cartão…</p>';
  const [q, d, f, av] = c.espia ? ['Espia', ...c.dica] : c.p, l = LOCAIS[c.local];
  return `<small>Local</small><h2>${c.espia ? 'Você não sabe' : l.nome}${!c.espia && l.det ? `<em>${l.det}</em>` : ''}</h2><hr><small>Você é</small><h3 class="${q.length > 26 ? 'g' : ''}">${q}</h3><p>${d}</p>${f ? `<p class="r">${f}</p>` : ''}${av ? `<p class="n">${av}</p>` : ''}`;
};
function abrirRolo() {
  if (segurando || !sala || !E || !naPartida()) return;
  segurando = true; acorda();
  let r = $('#s-rolo');
  if (!r) { const o = document.createElement('div'); o.id = 's-espiada'; o.className = 'vez'; o.innerHTML = rolo(); document.body.append(o); r = $('#s-rolo'); void r.offsetHeight; }
  $('#s-papel').innerHTML = conteudo(); r.classList.add('aberto');
}
function fecharRolo() {
  if (!segurando) return;
  segurando = false;
  $('#s-rolo')?.classList.remove('aberto'); const p = $('#s-papel'); if (p) p.textContent = '';
  $('#s-espiada')?.remove();
  const marca = E && `${pilhaCartoes()}:visto`;
  if (E?.fase === 'cartoes' && individuais[eu()] !== marca) sala.registrar({ individual: marca }).catch(() => {});
  if (pendente) setTimeout(desenhar, 210);
}
document.addEventListener('pointerdown', (ev) => {
  const b = ev.target.closest('[data-segurar]'); if (!b || ev.button) return;
  ev.preventDefault(); try { b.setPointerCapture(ev.pointerId); } catch { /* segue sem captura */ } abrirRolo();
});
for (const t of ['pointerup', 'pointercancel', 'lostpointercapture']) document.addEventListener(t, fecharRolo);
document.addEventListener('touchstart', (ev) => { if (ev.target.closest('[data-segurar]')) ev.preventDefault(); }, { passive: false });
document.addEventListener('contextmenu', (ev) => { if (ev.target.closest('[data-segurar],.vez')) ev.preventDefault(); });
document.addEventListener('keydown', (ev) => { if ((ev.key === ' ' || ev.key === 'Enter') && ev.target.matches?.('button[data-segurar]')) { ev.preventDefault(); abrirRolo(); } });
document.addEventListener('keyup', (ev) => { if (ev.key === ' ' || ev.key === 'Enter') fecharRolo(); });
addEventListener('blur', fecharRolo);
document.addEventListener('visibilitychange', () => { if (document.hidden) fecharRolo(); else if (sala) acorda(); });
addEventListener('hashchange', () => { const c = limparCodigo(location.hash.slice(1)); if (c && c !== sala?.codigo) location.reload(); });

const estilo = document.createElement('style');
estilo.textContent = `
.entra{display:grid;gap:12px}.entra label{font-weight:700}.entra #cx{display:grid;gap:12px}.entra #cx[hidden]{display:none}
.entra input{height:52px;width:100%;padding:0 14px;font-size:19px;background:var(--claro);border:0;border-bottom:3px solid var(--tinta);border-radius:4px 4px 0 0}
.entra .cod{text-align:center;font:400 28px var(--tit);letter-spacing:.18em;text-transform:uppercase}
.erro:empty{display:none}
.qr{background:#fff;border:3px solid var(--tinta);padding:12px;width:min(62vw,230px);margin:0 auto;border-radius:6px}.qr svg{display:block;width:100%;height:auto}
.codigo{font:400 46px/1 var(--tit);letter-spacing:.14em;margin-inline-start:.14em;text-align:center;color:var(--vinho)}
.gente{list-style:none;margin:0;padding:0}.gente li{display:flex;align-items:center;gap:10px;min-height:48px;border-top:2px solid var(--tinta);padding:4px 0}.gente li:last-child{border-bottom:2px solid var(--tinta)}
.gente b{flex:1;font:400 19px/1.15 var(--tit);overflow-wrap:anywhere}.gente small{color:var(--tinta2);font-size:15px}.gente button{min-height:40px;padding:4px 12px}.gente .fora b{text-decoration:line-through;opacity:.6}.gente .e{color:var(--vinho);font-weight:700}
.espera{background:var(--pap2);border-radius:6px;padding:14px;text-align:center;font-weight:700}
.segura.menor{font-size:17px;min-height:48px}
[data-segurar]{-webkit-user-select:none;user-select:none;-webkit-touch-callout:none;touch-action:none}
#s-espiada{position:fixed;inset:0;z-index:8;background:#2b2118e6;display:grid;align-content:center;padding:18px;pointer-events:none}#s-espiada .rolo{width:100%;max-width:524px;margin:0 auto}`;
document.head.append(estilo);
