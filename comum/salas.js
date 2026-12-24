// Salas para jogos entre celulares, sobre o Firebase Realtime Database.
// Serve para qualquer jogo: ele só diz o nome, quantos lugares tem e o que publicar.
//
// Uma sala guarda:
//   publico   o estado do jogo, visível para todos os jogadores da sala
//   oculto    pilhas de segredos (baralhos, papéis, fichas), que ninguém lê por padrão
//   revelado  quem pode ler cada segredo: 'todos' ou o número do lugar de um jogador
//
// Uso:
//   const salas = await conectar({ config: firebaseConfig, jogo: 'salomao', lugares: 2 });
//   const sala = await salas.criar('Ana');            // ou salas.entrar('BCDF', 'Rui')
//   sala.aoMudar(({ jogadores, estado }) => { ... });
//   await sala.publicar(estado, { esconder: { baralho: [...] }, revelar: { 'baralho/0': 'todos' } });
//   const carta = await sala.ler('baralho', 0);
//
// Quando várias pessoas podem mexer no estado ao mesmo tempo, use sala.mudar(fn): ela refaz a mudança
// sobre o estado mais novo se outra pessoa publicar antes. Para avisos individuais (votei, estou pronto),
// use sala.registrar({ individual: 'texto' }), que não disputa com ninguém.
//
// Conversa: sala.dizer('texto') e sala.aoConversar(fn). As mensagens não ficam guardadas: cada pessoa mantém as suas
// no próprio aviso individual enquanto está conectada, e o servidor apaga tudo quando ela sai, fecha a página ou cai.
// O que já chegou fica só na memória da página aberta. Quem recarrega a página volta a ver as mensagens dos outros.

const VERSAO = '13.5.1';
const CDN = `https://www.gstatic.com/firebasejs/${VERSAO}`;
const LETRAS = 'BCDFGHJKLMNPQRSTVWXZ';

export class ErroDeSala extends Error {
  constructor(tipo, msg) { super(msg); this.tipo = tipo; }
}
export const limparCodigo = (t) => String(t || '').toUpperCase().replace(/[^A-Z0-9]/g, '').slice(0, 8);
export const limparNome = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 20);
export const limparFala = (t) => String(t || '').replace(/\s+/g, ' ').trim().slice(0, 200);
const MARCA = '\n#conversa ', FALAS = 40, TAMANHO = 3900; // o banco aceita até 4000 letras em cada aviso individual
/** Separa o aviso do jogo e as mensagens da conversa, que viajam juntos no aviso individual. */
function separar(t) {
  const s = t === null || t === undefined ? '' : String(t), i = s.indexOf(MARCA);
  if (i < 0) return [s || null, []];
  let falas = []; try { falas = JSON.parse(s.slice(i + MARCA.length)); } catch { /* aviso estragado: ignora */ }
  return [s.slice(0, i) || null, (Array.isArray(falas) ? falas : []).slice(-FALAS).filter((f) => Array.isArray(f) && Number.isFinite(f[0]) && typeof f[1] === 'string')];
}
const negado = (e) => /permission/i.test(`${e?.code} ${e?.message}`);

function sortearCodigo() {
  const b = crypto.getRandomValues(new Uint8Array(4));
  return [...b].map((x) => LETRAS[x % LETRAS.length]).join('');
}

function comPrazo(promessa, ms, msg) {
  let t;
  return Promise.race([
    promessa,
    new Promise((_, no) => { t = setTimeout(() => no(new ErroDeSala('conexao', msg)), ms); }),
  ]).finally(() => clearTimeout(t));
}
const SEM_REDE = 'Não consegui falar com o servidor. Confira sua internet e tente de novo.';

export async function conectar({ config, jogo, lugares = 2 }) {
  if (!config?.databaseURL || !config.apiKey || config.apiKey === 'XXX') throw new ErroDeSala('config', 'As salas ainda não foram configuradas: falta a apiKey do Firebase.');
  let mods;
  try {
    mods = await comPrazo(Promise.all(['app', 'auth', 'database'].map((m) => import(`${CDN}/firebase-${m}.js`))), 20000, SEM_REDE);
  } catch (e) { throw e instanceof ErroDeSala ? e : new ErroDeSala('conexao', SEM_REDE); }
  const [{ initializeApp }, A, D] = mods;
  const app = initializeApp(config);
  const auth = A.getAuth(app);
  const db = D.getDatabase(app);
  let uid;
  try {
    await comPrazo(auth.authStateReady(), 15000, SEM_REDE);
    if (!auth.currentUser) await comPrazo(A.signInAnonymously(auth), 15000, SEM_REDE);
    uid = auth.currentUser.uid;
  } catch (e) {
    if (e instanceof ErroDeSala) throw e;
    if (/api-key/.test(e.code)) throw new ErroDeSala('config', 'A apiKey do Firebase não é válida. Confira o arquivo de configuração.');
    if (/operation-not-allowed|configuration-not-found|admin-restricted/.test(e.code)) throw new ErroDeSala('config', 'Falta ativar o login Anônimo no Firebase.');
    throw new ErroDeSala('conexao', SEM_REDE);
  }

  const raiz = (codigo) => `salas/${jogo}/${codigo}`;
  const ler = async (caminho) => (await comPrazo(D.get(D.ref(db, caminho)), 15000, SEM_REDE)).val();
  let abertas = 0; // gravações sem resposta: enquanto houver uma, o que este celular mostra pode ser só a própria intenção dele
  const gravar = (codigo, mudancas) => {
    const p = D.update(D.ref(db, raiz(codigo)), mudancas), fim = () => { abertas--; };
    abertas++; p.then(fim, fim);
    return comPrazo(p, 15000, SEM_REDE);
  };

  async function criar(nome) {
    nome = limparNome(nome);
    for (let tentativa = 0; tentativa < 6; tentativa++) {
      const codigo = sortearCodigo();
      const info = await ler(`${raiz(codigo)}/info`);
      if (info) {
        if (info.criada > Date.now() - 864e5) continue;
        try { await comPrazo(D.remove(D.ref(db, raiz(codigo))), 15000, SEM_REDE); } catch { continue; }
      }
      try {
        await gravar(codigo, {
          info: { criada: D.serverTimestamp(), lugares: Object.fromEntries(Array.from({ length: lugares }, (_, i) => [i, true])) },
          'jogadores/0': { uid, nome },
          [`membros/${uid}`]: '0',
        });
      } catch (e) {
        if (negado(e) && tentativa < 5) continue;
        if (negado(e)) throw new ErroDeSala('config', 'O banco recusou a sala. Confira se as regras foram publicadas no Firebase.');
        throw e;
      }
      return abrir(codigo, 0);
    }
    throw new ErroDeSala('conexao', 'Não consegui abrir a sala. Tente de novo.');
  }

  // Diz como está uma sala antes de entrar.
  async function consultar(codigo) {
    const [info, jogadores, meu] = await Promise.all([
      ler(`${raiz(codigo)}/info`), ler(`${raiz(codigo)}/jogadores`), ler(`${raiz(codigo)}/membros/${uid}`),
    ]);
    if (!info) return { existe: false };
    const lista = Object.keys(info.lugares).map((i) => jogadores?.[i] || null);
    return { existe: true, meuLugar: meu === null ? null : Number(meu), cheia: lista.every(Boolean), nomes: lista.map((j) => j?.nome || null) };
  }

  async function entrar(codigo, nome) {
    codigo = limparCodigo(codigo);
    nome = limparNome(nome);
    for (let tentativa = 0; tentativa < 3; tentativa++) {
      const s = await consultar(codigo);
      if (!s.existe) throw new ErroDeSala('inexistente', `Não existe uma sala com o código ${codigo}.`);
      if (s.meuLugar !== null) return abrir(codigo, s.meuLugar);
      const livre = s.nomes.findIndex((n) => n === null);
      if (livre < 0) throw new ErroDeSala('cheia', 'Essa sala já está completa.');
      try {
        await gravar(codigo, { [`jogadores/${livre}`]: { uid, nome }, [`membros/${uid}`]: String(livre) });
        return abrir(codigo, livre);
      } catch (e) { if (!negado(e)) throw e; }
    }
    throw new ErroDeSala('cheia', 'Essa sala já está completa.');
  }

  function abrir(codigo, lugar) {
    const base = raiz(codigo);
    const cache = new Map();
    const soltar = [];
    let ouvinte = null, seq = 0, estado = null, jogadores = null, presenca = {}, individuais = null, conectado = false, ativa = true, diferenca = 0, lido = false;
    let minhas = [], ouvinteDaConversa = null; const falas = new Map(); // só na memória desta página

    const avisar = () => {
      if (!ativa || !ouvinte || !jogadores || !individuais || !lido) return; // só avisa quando já sabe como a mesa está
      ouvinte({
        jogadores: Array.from({ length: lugares }, (_, i) => (jogadores[i] ? { nome: jogadores[i].nome, online: i === lugar ? conectado : !!presenca?.[i] } : null)),
        individuais: Array.from({ length: lugares }, (_, i) => individuais?.[i] ?? null),
        estado, seq, conectado,
      });
    };
    const ouvir = (caminho, fn, seFalhar) => soltar.push(D.onValue(D.ref(db, caminho), (s) => { fn(s.val()); avisar(); }, seFalhar));

    function aoMudar(fn) {
      ouvinte = fn;
      ouvir(`${base}/jogadores`, (v) => { jogadores = v; });
      ouvir(`${base}/presenca`, (v) => { presenca = v || {}; });
      soltar.push(D.onValue(D.ref(db, `${base}/individual`), (s) => {
        const v = s.val() || {}, antes = JSON.stringify(individuais), textos = {}, novas = [];
        for (const [l, t] of Object.entries(v)) {
          const [texto, lista] = separar(t); if (texto !== null) textos[l] = texto;
          for (const [quando, dito] of lista) {
            const id = `${l}.${quando}`; if (falas.has(id)) continue;
            const f = { id, lugar: Number(l), nome: jogadores?.[l]?.nome || '', texto: limparFala(dito), quando, minha: Number(l) === lugar };
            falas.set(id, f); novas.push(f);
          }
        }
        individuais = textos;
        if (JSON.stringify(textos) !== antes) avisar(); // uma mensagem não redesenha o jogo
        if (novas.length) ouvinteDaConversa?.(conversa(), novas);
      }));
      ouvir(`${base}/publico`, (v) => { lido = true; seq = v?.seq || 0; estado = v ? JSON.parse(v.j) : null; });
      soltar.push(D.onValue(D.ref(db, '.info/serverTimeOffset'), (s) => { diferenca = s.val() || 0; }));
      ouvir('.info/connected', (v) => {
        conectado = !!v;
        if (!v) return;
        const eu = D.ref(db, `${base}/presenca/${lugar}`);
        D.onDisconnect(eu).set(false).then(() => ativa && D.set(eu, true)).catch(() => {});
        if (minhas.length) guardarFalas().catch(() => {}); // caiu e voltou: quem entrar agora também as vê
      });
    }

    // ---------- conversa ----------
    const conversa = () => [...falas.values()].map((f) => { f.nome ||= jogadores?.[f.lugar]?.nome || ''; return f; }).sort((a, b) => a.quando - b.quando);
    const junto = (texto) => (minhas.length ? `${texto ?? ''}${MARCA}${JSON.stringify(minhas)}` : texto);
    const meuAviso = () => D.ref(db, `${base}/individual/${lugar}`);
    // Antes de escrever, combina com o servidor o que fazer se este celular sumir: apagar as mensagens e deixar só o aviso do jogo.
    async function guardarFalas() {
      const texto = individuais?.[lugar] ?? null;
      while (minhas.length > FALAS || junto(texto)?.length > TAMANHO) minhas.shift();
      const some = D.onDisconnect(meuAviso()).set(texto), escreve = D.set(meuAviso(), junto(texto));
      await comPrazo(Promise.all([some, escreve]), 15000, SEM_REDE);
    }
    async function dizer(dito) {
      dito = limparFala(dito); if (!dito) return;
      if (!individuais || !conectado) throw new ErroDeSala('conexao', 'Sem conexão. Tente de novo.');
      const fala = [Math.max(agora(), (minhas.at(-1)?.[0] || 0) + 1), dito]; minhas.push(fala);
      try { await guardarFalas(); } catch (e) { minhas = minhas.filter((f) => f !== fala); falas.delete(`${lugar}.${fala[0]}`); ouvinteDaConversa?.(conversa(), []); throw e; }
    }
    const aoConversar = (fn) => { ouvinteDaConversa = fn; fn(conversa(), []); };
    const calar = async () => { const texto = individuais?.[lugar] ?? null; if (!minhas.length) return; minhas = []; await D.set(meuAviso(), texto); };

    // Um celular bloqueado, ou que trocou de rede, pode ficar com uma conexão morta que ainda parece viva. Uma pergunta curta
    // ao servidor tira a dúvida: sem resposta, a conexão é refeita e a mesa chega atualizada.
    let conferindo = false;
    async function conferirConexao(prazo) {
      if (!ativa || conferindo || document.visibilityState === 'hidden') return;
      conferindo = true;
      try { await comPrazo(D.get(D.ref(db, `${base}/info/criada`)), prazo, SEM_REDE); }
      catch (e) { if (ativa && !negado(e)) { D.goOffline(db); D.goOnline(db); } }
      conferindo = false;
    }
    const acordou = () => { conferirConexao(2500); }, vigia = setInterval(() => conferirConexao(6000), 15000);
    document.addEventListener('visibilitychange', acordou); addEventListener('pageshow', acordou);
    soltar.push(() => { clearInterval(vigia); document.removeEventListener('visibilitychange', acordou); removeEventListener('pageshow', acordou); });

    // Se a rede cai entre a gravação e a resposta, o segredo já está lá, e o banco recusa gravar de novo.
    // Aqui se descobre o que já chegou, para a próxima tentativa levar só o que falta.
    const gravados = new Set();
    async function descobrirGravados(m) {
      const ks = Object.keys(m).filter((k) => k.startsWith('oculto/') && m[k.replace('oculto/', 'revelado/')] !== undefined).map((k) => k.slice(7));
      const vs = await Promise.all(ks.map((k) => ler(`${base}/revelado/${k}`)));
      vs.forEach((v, i) => { if (v !== null) gravados.add(ks[i]); });
      return vs.some((v) => v !== null);
    }

    // esconder: { pilha: [valores] } ou { pilha: { indice: valor } }. revelar: { 'pilha/indice': 'todos' ou lugar }.
    const segredos = ({ esconder = {}, revelar = {}, individual } = {}) => {
      const m = {};
      for (const [pilha, itens] of Object.entries(esconder)) for (const [i, v] of Object.entries(itens)) if (!gravados.has(`${pilha}/${i}`)) m[`oculto/${pilha}/${i}`] = v;
      for (const [k, quem] of Object.entries(revelar)) m[`revelado/${k}`] = String(quem);
      if (individual !== undefined) {
        m[`individual/${lugar}`] = junto(String(individual));
        if (minhas.length) D.onDisconnect(meuAviso()).set(String(individual)).catch(() => {});
      }
      return m;
    };
    async function publicar(novo, extras) {
      const j = JSON.stringify(novo);
      for (let t = 0; ; t++) {
        const m = { publico: { seq: seq + 1, por: String(lugar), j }, ...segredos(extras) };
        try { return void await gravar(codigo, m); }
        catch (e) {
          if (!negado(e)) throw e;
          const [p, achou] = await Promise.all([ler(`${base}/publico`), descobrirGravados(m)]);
          if (!abertas && p?.por === String(lugar) && p.j === j) return; // já tinha chegado: só a resposta se perdeu
          if (!achou || t) throw new ErroDeSala('desatualizado', 'A mesa mudou antes da sua jogada. Tente de novo.');
        }
      }
    }

    // fn recebe uma cópia do estado e devolve { estado, esconder, revelar }, ou nada para desistir.
    async function mudar(fn) {
      for (let t = 0; ; t++) {
        const r = fn(estado && JSON.parse(JSON.stringify(estado)));
        if (!r) return false;
        try { await publicar(r.estado, r); return true; }
        catch (e) { if (e.tipo !== 'desatualizado' || t >= 12) throw e; }
        await new Promise((ok) => setTimeout(ok, 80 + Math.random() * 160 * (t + 1)));
      }
    }
    async function registrar(extras) {
      const m = segredos(extras);
      try { await gravar(codigo, m); }
      catch (e) { if (!negado(e) || !(await descobrirGravados(m))) throw e; await gravar(codigo, segredos(extras)); }
    }
    const agora = () => Date.now() + diferenca;

    // Lê um segredo já revelado para este jogador. Guarda o que já leu.
    function lerSegredo(pilha, i) {
      const k = `${pilha}/${i}`;
      if (!cache.has(k)) {
        const p = (async () => {
          for (let t = 0; ; t++) {
            try {
              const v = await ler(`${base}/oculto/${k}`);
              if (v !== null) return v;
            } catch (e) { if (t >= 4) throw e; }
            if (t >= 4) throw new ErroDeSala('conexao', SEM_REDE);
            await new Promise((ok) => setTimeout(ok, 250 * (t + 1)));
          }
        })();
        p.catch(() => cache.delete(k));
        cache.set(k, p);
      }
      return cache.get(k);
    }

    async function sair() {
      ativa = false;
      soltar.forEach((f) => f());
      try { await calar(); } catch { /* sem rede: o servidor apaga sozinho */ }
      try { await D.set(D.ref(db, `${base}/presenca/${lugar}`), false); } catch { /* sem rede: o servidor percebe sozinho */ }
    }
    // Libera o lugar para outra pessoa. Só faz sentido antes de a partida começar.
    async function desistir() {
      ativa = false;
      soltar.forEach((f) => f());
      try { await calar(); } catch { /* sem rede: o servidor apaga sozinho */ }
      await gravar(codigo, { [`jogadores/${lugar}`]: null, [`membros/${uid}`]: null, [`presenca/${lugar}`]: null });
    }
    return { codigo, lugar, aoMudar, publicar, mudar, registrar, agora, ler: lerSegredo, dizer, aoConversar, sair, desistir };
  }

  return { uid, criar, consultar, entrar };
}
