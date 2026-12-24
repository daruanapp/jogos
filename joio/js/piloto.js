/*
 * JOIO sem narrador humano: o piloto conduz a partida no lugar dele.
 *
 * Aqui não há tela, rede nem relógio próprio. As regras continuam em motor.js; o piloto só decide o que
 * antes era decidido por uma pessoa: quem chamar, em que ordem, quando mentir e quando seguir.
 *
 * D é o estado inteiro (JSON simples). ctx traz o que vem de fora:
 *   agora              hora da sala, em milésimos
 *   enviar(slot, obj)  manda uma mensagem secreta e devolve o endereço dela
 *   falar(texto)       a voz do celular de quem abriu a sala
 *   online(slot)       se aquele celular está conectado
 *   votou(slot, n)     se aquele celular está com SIM marcado na votação n
 */
export const TEMPO = {
  minimo: 8000, limite: 40000, falsaMin: 8000, falsaMax: 15000, entre: 3500, fechar: 7000,
  numeros: 60000, ausente: 15000, defesa: 60000, voto: 4500, resultado: 10000, cartas: 2500, contagem: 3000, folga: 450,
};
export const CHANCE_DE_MENTIR = 75;
export const BLEFES = 3;

export function criarPiloto(J, acaso = (n) => Math.floor(Math.random() * n)) {
  const embaralhar = (l) => { const a = [...l]; for (let i = a.length - 1; i > 0; i--) { const j = acaso(i + 1); [a[i], a[j]] = [a[j], a[i]]; } return a; };
  const um = (l) => l[acaso(l.length)];
  const cat = (r) => J.papel[r].categoria, doBem = (r) => J.papel[r].alinhamentoReal === 'bem';
  const permitidos = (n) => J.PERSONAGENS.filter((p) => p.minJogadores <= n).map((p) => p.id);
  const conta = (l, c) => l.filter((r) => cat(r) === c).length;

  /* ───────────── personagens da partida ───────────── */

  /** Quantos de cada tipo a lista do grupo precisa ter. Sobra gente do bem para os blefes e para a ficha falsa do Neófito. */
  function precisa(lista, n) {
    const r = J.referencia(n), neo = lista.includes('neofito') ? 1 : 0;
    return { membros: r.membros + neo, visitantes: r.visitantes, demonios: r.demonios, bem: r.membros + r.visitantes + BLEFES + neo };
  }
  function problemaDaEscolha(lista, n) {
    if (!lista.includes('inimigo')) return 'Falta marcar o Inimigo.';
    const p = precisa(lista, n), m = conta(lista, 'membro'), v = conta(lista, 'visitante'), d = conta(lista, 'demonio'), falta = [];
    if (lista.some((r) => J.papel[r].minJogadores > n)) return 'Há personagens que só entram com 7 ou mais jogadores.';
    if (m < p.membros) falta.push(`${p.membros - m} ${p.membros - m === 1 ? 'Membro' : 'Membros'}`);
    if (v < p.visitantes) falta.push(`${p.visitantes - v} ${p.visitantes - v === 1 ? 'Visitante' : 'Visitantes'}`);
    if (d < p.demonios) falta.push(`${p.demonios - d} ${p.demonios - d === 1 ? 'Demônio' : 'Demônios'}`);
    if (falta.length) return `Marquem mais ${falta.length < 2 ? falta[0] : `${falta.slice(0, -1).join(', ')} e ${falta.at(-1)}`}.`;
    if (m + v < p.bem) return `Marquem mais ${p.bem - m - v} do bem. Os que sobram viram blefes do Inimigo.`;
    return '';
  }
  /** Sorteia os papéis seguindo a tabela de Membros, Visitantes e Demônios. */
  function sortearPapeis(lista, n) {
    const r = J.referencia(n), de = (c, q) => embaralhar(lista.filter((x) => cat(x) === c)).slice(0, q);
    return ['inimigo', ...de('membro', r.membros), ...de('visitante', r.visitantes), ...de('demonio', r.demonios)];
  }
  /** Cada papel com a ficha que a pessoa vê. A falsa do Neófito é um Membro que ninguém tem. */
  function fichas(papeis, lista, n) {
    const livres = (lista || permitidos(n)).filter((x) => cat(x) === 'membro' && !papeis.includes(x) && J.papel[x].minJogadores <= n);
    return embaralhar(papeis.map((r) => ({ r, ap: r === 'neofito' ? um(livres) : r === 'perseguidor' ? 'inimigo' : r })));
  }

  /* ───────────── começo ───────────── */

  const faz = (D, tipoAcao, x) => { D.estado = J.aplicar(D.estado, { ...(x || {}), tipoAcao }); return D.estado; };
  const P = (D, id) => D.estado.players.find((p) => p.id === id);
  const vivos = (D) => D.estado.players.filter((p) => p.alive);
  const nome = (D, id) => P(D, id).name;
  const juntar = (l) => (l.length < 2 ? l.join('') : `${l.slice(0, -1).join(', ')} e ${l.at(-1)}`);

  /** lugares: [{ slot, nome, ficha }] na ordem da roda. lista: personagens que podiam entrar. */
  function montar({ partida = 1, lugares, lista, composicao = null, seg = 3, cartas = {} }, ctx) {
    const n = lugares.length, D = { v: 1, partida, seg, lista: lista || permitidos(n), aberta: !!lista, estado: J.novaPartida(), mapa: {}, cartas: { ...cartas }, msgs: {}, vistos: {}, lidas: {}, ouvidas: {}, etapa: 'cartas', ini: ctx.agora, noite: null, dia: null };
    if (composicao) faz(D, 'sugerir', { id: composicao });
    for (const l of lugares) { faz(D, 'adicionar', { nome: l.nome, roleId: l.ficha.r, apparentRoleId: l.ficha.ap }); D.mapa[D.estado.players.at(-1).id] = l.slot; }
    const s = () => D.estado, pers = J.comPapel(s(), 'perseguidor');
    const ausentes = J.blefesDisponiveis(s()), daLista = ausentes.filter((r) => D.lista.includes(r));
    faz(D, 'blefes', { ids: embaralhar(daLista.length >= BLEFES ? daLista : ausentes).slice(0, BLEFES) });
    if (J.comPapel(s(), 'profecia')) faz(D, 'falsoPositivo', { id: um(s().players.filter((p) => J.realAlignment(p) === 'good' && p.roleId !== 'profecia')).id });
    if (pers) {
      if (J.usaFalsosAliados(s())) {
        const q = J.qtdFalsosAliados(s()), dem = embaralhar(permitidos(n).filter((r) => cat(r) === 'demonio'));
        faz(D, 'falsosAliados', { aliados: embaralhar(s().players.filter((p) => p.id !== pers.id)).slice(0, q).map((p, i) => ({ playerId: p.id, roleId: dem[i] })) });
      }
      faz(D, 'blefesPerseguidor', { ids: embaralhar(D.lista.filter((r) => doBem(r) && r !== 'perseguidor')).slice(0, BLEFES) }); // igual ao cartão do Inimigo
    }
    for (const p of s().players) carta(D, p, ctx);
    return D;
  }
  function carta(D, p, ctx, usado = 0) {
    const slot = D.mapa[p.id], r = p.apparentRoleId || p.roleId, tem = D.cartas[slot];
    if (tem && tem.r === r && tem.u === usado) return;
    D.cartas[slot] = { r, u: usado, end: ctx.enviar(slot, { r, ...(usado ? { u: 1 } : {}) }) };
  }
  function mandar(D, id, obj, ctx) { const end = ctx.enviar(D.mapa[id], obj); D.msgs[D.mapa[id]] = { end, t: obj.t }; return end[0]; }
  const calar = (D, id) => { delete D.msgs[D.mapa[id]]; };

  /* ───────────── mentiras que não se contradizem ───────────── */

  /** Existe um mundo possível em que todas essas respostas são verdadeiras ao mesmo tempo? */
  function possivel(D, r, itens) {
    if (r === 'profecia') { // um Inimigo e um falso positivo: até duas pessoas dão SIM
      const ids = D.estado.players.map((p) => p.id), serve = (sim) => itens.every((x) => x.q.some((id) => sim.includes(id)) === x.a);
      return ids.some((a, i) => serve([a]) || ids.slice(i + 1).some((b) => serve([a, b])));
    }
    if (r === 'discernimento') {
      const ids = [...new Set(itens.flatMap((x) => x.q))]; if (ids.length > 14) return true;
      for (let m = 0; m < 1 << ids.length; m++) if (itens.every((x) => x.q.filter((id) => m & (1 << ids.indexOf(id))).length === x.a)) return true;
      return false;
    }
    if (r === 'carpideira') return new Set(itens.map((x) => x.a)).size === itens.length; // cada personagem é de uma pessoa só
    return true;
  }
  /**
   * Resposta para quem pergunta. Com o poder valendo, é a verdade. Enganado (Neófito ou distraído), a mesma pergunta
   * recebe o que a pessoa já ouviu; pergunta nova é sorteada, sem contradizer o que ela ouviu antes.
   */
  function responder(D, id, { r, q, verdade, mentiras, ativo }) {
    const ouviu = (D.ouvidas[id] ||= []), chave = [...q].sort().join('+'), antes = ouviu.filter((x) => x.r === r && [...x.q].sort().join('+') === chave).at(-1);
    let a = verdade, sorteou = false;
    if (!ativo) {
      if (antes) a = antes.a;
      else if (mentiras.length || verdade === undefined) {
        sorteou = true;
        let hist = ouviu.filter((x) => x.r === r);
        while (hist.length && !possivel(D, r, hist)) hist = hist.slice(1); // o que já se contradisse por ter sido enganado um dia sim, outro não, fica para trás
        const falsas = embaralhar(mentiras), fila = acaso(100) < CHANCE_DE_MENTIR ? [...falsas, verdade] : [verdade, ...falsas];
        a = fila.filter((x) => x !== undefined).find((x) => possivel(D, r, [...hist, { q, a: x }])) ?? fila.find((x) => x !== undefined);
      }
    }
    ouviu.push({ r, q: [...q], a, rod: D.estado.round, m: ativo ? 0 : antes ? 2 : sorteou ? (igual(a, verdade) ? 1 : 3) : 0 }); // m: 0 verdade, 1 sorteou a verdade, 2 repetiu, 3 mentiu
    return a;
  }
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /** Informações que ninguém escolhe: já saem prontas quando a pessoa é chamada. */
  function informacao(D, a) {
    const s = D.estado, p = P(D, a.playerId), outros = s.players.filter((x) => x.id !== p.id), por = (l) => l.sort((x, y) => P(D, x).seat - P(D, y).seat);
    const proprio = p.apparentRoleId || p.roleId;
    if (a.tipo === 'livro') return { envio: a.ativo ? { t: 'livro', js: s.players.map((x) => [x.id, x.roleId, x.apparentRoleId && x.apparentRoleId !== x.roleId ? x.apparentRoleId : 0, J.marcadoresDe(s, x)]), bl: s.enemyBluffs } : { t: 'livro', js: 0 }, resposta: undefined };
    if (a.tipo === 'numero') {
      const viz = J.vizinhosVivos(s, p.id).map((x) => x.id), v = J.discernmentResult(s, p.id);
      const n = responder(D, p.id, { r: a.roleId, q: viz, verdade: v, mentiras: [0, 1, 2].filter((x) => x !== v && x <= viz.length), ativo: a.ativo });
      return { envio: { t: 'info', r: a.roleId, k: 'numero', n }, resposta: n };
    }
    if (a.tipo === 'executado') {
      const ex = s.lastExecution, v = ex ? ex.roleAtDeath : 'ninguem', ouviu = (D.ouvidas[p.id] || []).map((x) => x.a), inocente = ex && P(D, ex.playerId).death?.cause === 'innocentExecution';
      // que ninguém foi executado, ou que foi um Membro (pelo Inocente), a mesa toda já sabe: mentir sobre isso entregaria a distração
      const falsas = ex ? permitidos(s.players.length).filter((r) => r !== v && r !== proprio && r !== 'inimigo' && !ouviu.includes(r) && (!inocente || cat(r) === 'membro')) : [];
      const x = responder(D, p.id, { r: a.roleId, q: [ex ? ex.playerId : `ninguem${s.round}`], verdade: v, mentiras: falsas, ativo: a.ativo });
      return { envio: { t: 'info', r: a.roleId, k: 'executado', p: x === 'ninguem' ? 0 : x }, resposta: x };
    }
    // dois nomes e um personagem
    const alvo = J.CATEGORIA_REVELADA[a.roleId], donos = J.opcoesVerdadeiras(s, a.roleId).filter((x) => x.id !== p.id);
    const dupla = (dono, papel) => { const outro = um(outros.filter((x) => x.id !== dono.id && (papel === dono.roleId || x.roleId !== papel))); return { ids: por([dono.id, outro.id]), p: papel }; };
    const verdade = donos.length ? ((d) => dupla(d, d.roleId))(um(donos)) : a.roleId === 'escriba' && !J.opcoesVerdadeiras(s, a.roleId).length ? { aus: 1 } : undefined;
    const falsos = permitidos(s.players.length).filter((r) => cat(r) === alvo && r !== proprio && D.lista.includes(r));
    const mentiras = embaralhar(falsos).slice(0, 4).map((r) => { const quem = outros.filter((x) => x.roleId !== r); return dupla(um(quem), r); });
    const x = responder(D, p.id, { r: a.roleId, q: [], verdade, mentiras, ativo: a.ativo && !!verdade });
    if (x.aus) return { envio: { t: 'info', r: a.roleId, k: 'dupla', aus: 1 }, resposta: { ausente: true } };
    return { envio: { t: 'info', r: a.roleId, k: 'dupla', a: x.ids, p: x.p }, resposta: { a: x.ids[0], b: x.ids[1], role: x.p } };
  }

  /* ───────────── noite ───────────── */

  function cartaoDaEquipe(D, a) {
    const s = D.estado, p = P(D, a.playerId);
    if (a.tipo === 'falsa_equipe') return { t: 'equipe', r: 'inimigo', novo: 0, al: s.fakeAllies.map((x) => [x.playerId, x.roleId]), bl: s.pursuerBluffs, pe: 0 };
    const ini = a.roleId === 'inimigo', pers = J.comPapel(s, 'perseguidor');
    return { t: 'equipe', r: a.roleId, novo: a.tipo === 'sucessao' ? 1 : 0, al: J.vivos(s).filter((x) => x.id !== p.id && J.realAlignment(x) === 'evil').map((x) => [x.id, x.roleId]), bl: ini ? s.enemyBluffs : [], pe: ini && pers && pers.alive ? pers.id : 0 };
  }
  /** Os cartões de equipe não mudam nada na noite: o motor passa por eles, e cada pessoa vê o seu quando for chamada. */
  function recolherAvisos(D) {
    for (let a = J.passoAtual(D.estado); a && ['equipe', 'falsa_equipe', 'sucessao'].includes(a.tipo); a = J.passoAtual(D.estado)) {
      (D.noite.avisos[a.playerId] ||= []).push(cartaoDaEquipe(D, a)); faz(D, 'concluirPasso', { passoId: a.id });
    }
  }
  function iniciarNoite(D, ctx) {
    faz(D, D.estado.phase === 'setup' ? 'iniciar' : 'anoitecer', { confirmarPersonalizada: true });
    D.dia = null; D.msgs = {}; D.etapa = 'numeros'; D.ini = ctx.agora;
    D.noite = { avisos: {}, ordem: [], num: {}, prontos: {}, k: -1, sub: '', fila: [], total: 0 };
    recolherAvisos(D);
    // Só é chamado quem tem o que ver ou fazer nesta noite, na ordem das regras.
    const N = D.noite, passos = J.passosDaNoite(D.estado).filter((x) => !x.feito), ataque = passos.find((x) => x.tipo === 'ataque')?.playerId;
    N.ordem = [...new Set(passos.map((x) => x.playerId))];
    const poe = (id, de = 0) => N.ordem.splice(de + acaso(N.ordem.length - de + 1), 0, id);
    for (const id of embaralhar(precisaChamar(D.estado).concat(Object.keys(N.avisos)))) {
      if (!N.ordem.includes(id)) poe(id, ataque && J.comPapel(D.estado, 'usurpador')?.id === id ? N.ordem.indexOf(ataque) + 1 : 0); // o Usurpador vem depois do ataque: pode herdar o lugar do Inimigo nesta noite
    }
    // As chamadas que faltam são fingidas (0): um número que ninguém tem. Assim a conta não cai quando morre alguém que agia à noite.
    D.teto ??= noiteMaisCheia(D.estado);
    N.total = Math.max(N.ordem.length, Math.min(D.estado.players.length, D.teto + acaso(2)));
    while (N.ordem.length < N.total) poe(0);
    N.ordem.forEach((id, i) => { if (id) N.num[id] = i + 1; });
    N.vivos = vivos(D).map((p) => p.id);
    // Quem não será chamado também vê um número, maior que os da noite: de longe, todas as telas são iguais.
    const fora = embaralhar(N.vivos.filter((id) => !N.num[id])); fora.forEach((id, i) => { N.num[id] = N.total + i + 1; });
    for (const id of N.vivos) mandar(D, id, { t: 'num', n: N.num[id], ...(fora.includes(id) ? { fora: 1 } : {}) }, ctx);
    ctx.falar(`${D.estado.round === 1 ? 'A primeira noite chegou.' : 'Anoiteceu.'} Vejam o número no celular, decorem e fechem os olhos.`);
  }
  /** Quem precisa abrir os olhos nesta noite. Com ataque, o Usurpador sempre abre: se ele só abrisse ao virar Inimigo, daria para perceber. */
  function precisaChamar(s) {
    const passos = J.passosDaNoite(s), ids = passos.filter((x) => !x.feito).map((x) => x.playerId), u = J.comPapel(s, 'usurpador');
    if (u?.alive && passos.some((x) => x.tipo === 'ataque')) ids.push(u.id);
    return [...new Set(ids)];
  }
  /** Quantas chamadas a noite mais cheia pediria com todos vivos. A terceira conta à parte: é a de Falar em Línguas. */
  function noiteMaisCheia(s) {
    return Math.max(...[1, 2, 3].map((round) => precisaChamar({ ...s, round, phase: 'night', successionNoticeId: null, nightCompletedStepIds: [], players: s.players.map((p) => ({ ...p, alive: true })) }).length));
  }
  function chamar(D, ctx) {
    const N = D.noite; N.k++;
    if (N.k >= N.total) return amanhecer(D, ctx);
    const id = N.ordem[N.k]; ctx.falar(`Número ${N.k + 1}. Abra os olhos.`);
    N.desde = ctx.agora; N.passoFeito = false; N.mostrou = false; N.fila = [...(N.avisos[id] || [])]; delete N.avisos[id];
    if (!id || !N.vivos.includes(id)) { N.sub = 'falsa'; N.ate = ctx.agora + TEMPO.falsaMin + acaso(TEMPO.falsaMax - TEMPO.falsaMin); return; }
    seguir(D, ctx);
  }
  /** Próxima tela de quem está acordado: cartão, pergunta, resposta ou toque de disfarce. */
  function seguir(D, ctx) {
    const N = D.noite, id = N.ordem[N.k], s = D.estado;
    if (!N.fila.length && !N.passoFeito && s.phase === 'night') {
      const a = J.passoAtual(s);
      if (a && a.playerId === id) {
        N.passoFeito = true;
        if (['alvo', 'ataque', 'simnao', 'papel'].includes(a.tipo)) {
          const pg = a.tipo === 'ataque' ? J.comPapel(s, 'perseguidor') : null;
          N.fila.push({ t: 'esc', r: a.roleId === 'perseguidor' ? 'inimigo' : a.roleId, q: a.tipo === 'simnao' ? 2 : 1, ok: s.players.filter((x) => J.alvoPermitido(a, x)).map((x) => x.id), ps: J.podePassar(a) ? 1 : 0, ex: pg && pg.alive ? s.pursuerTargetId || 0 : -1 });
        } else { const { envio, resposta } = informacao(D, a); N.fila.push(envio); faz(D, 'concluirPasso', { passoId: a.id, resposta }); }
      }
    }
    if (!N.fila.length && !N.mostrou) N.fila.push({ t: 'dis', ok: D.noite.vivos.filter((x) => x !== id) }); // toque de disfarce
    if (!N.fila.length) { calar(D, id); N.sub = 'esperar'; return; }
    const m = N.fila.shift(); N.mostrou = true; N.sub = 'tela'; N.t = m.t; N.ate = ctx.agora + TEMPO.limite;
    if (m.t === 'equipe' && m.novo) carta(D, P(D, id), ctx);
    N.msg = mandar(D, id, { ...m, num: N.k + 1 }, ctx);
  }
  function escolher(D, r, ctx) {
    const N = D.noite, s = D.estado, a = J.passoAtual(s), id = N.ordem[N.k];
    if (!a || a.playerId !== id) return seguir(D, ctx);
    const alvos = Array.isArray(r?.a) ? r.a : [], serve = alvos.length === (a.tipo === 'simnao' ? 2 : 1) && new Set(alvos).size === alvos.length && alvos.every((x) => s.players.some((p) => p.id === x && J.alvoPermitido(a, p)));
    if (!serve && J.podePassar(a)) { if (r && !r.ps) return; faz(D, 'concluirPasso', { passoId: a.id, passar: true }); }
    else {
      if (!serve && r) return; // resposta que não vale: espera outra
      const alvo = serve ? alvos[0] : um(s.players.filter((p) => J.alvoPermitido(a, p))).id; // o Servo não pode passar: sem resposta, o app sorteia
      if (!serve) N.fila.push({ t: 'sorteado', r: a.roleId, a: [alvo] });
      if (a.tipo === 'alvo') faz(D, 'concluirPasso', { passoId: a.id, alvo });
      else if (a.tipo === 'ataque') { faz(D, 'marcarAlvoInimigo', { id: alvo }); faz(D, 'concluirPasso', { passoId: a.id }); }
      else if (a.tipo === 'simnao') {
        const verdade = J.prophecyResult(s, ...alvos), v = responder(D, id, { r: a.roleId, q: alvos, verdade, mentiras: [!verdade], ativo: a.ativo });
        faz(D, 'concluirPasso', { passoId: a.id, alvos, resposta: v }); N.fila.push({ t: 'info', r: a.roleId, k: 'simnao', a: alvos, v: v ? 1 : 0 });
      } else {
        const t = P(D, alvo), eu = P(D, id), proprio = eu.apparentRoleId || eu.roleId, verdade = alvo === id ? proprio : J.papelVerdadeiro(t);
        const v = responder(D, id, { r: a.roleId, q: [alvo], verdade, mentiras: alvo === id ? [] : permitidos(s.players.length).filter((x) => x !== verdade && x !== proprio), ativo: a.ativo });
        faz(D, 'concluirPasso', { passoId: a.id, alvo, resposta: v }); N.fila.push({ t: 'info', r: a.roleId, k: 'papel', a: [alvo], p: v });
      }
    }
    if (D.estado.phase === 'finished') return amanhecer(D, ctx);
    recolherAvisos(D); // o ataque pode ter feito um novo Inimigo
    seguir(D, ctx);
  }
  function amanhecer(D, ctx) {
    const fim = () => D.estado.phase === 'finished';
    for (let g = 0; !fim() && J.passoAtual(D.estado) && g < 40; g++) { // nada deveria sobrar; se sobrar, a partida não trava
      const a = J.passoAtual(D.estado); if (J.podePassar(a)) faz(D, 'concluirPasso', { passoId: a.id, passar: true }); else break;
    }
    D.msgs = {}; D.noite = null;
    const m = D.estado.nightDeaths.map((id) => nome(D, id));
    ctx.falar(`Amanheceu. Abram os olhos. ${m.length ? `Nesta noite, ${juntar(m)} ${m.length > 1 ? 'morreram' : 'morreu'}.` : 'Ninguém morreu nesta noite.'}`);
    if (fim()) return terminar(D, ctx);
    faz(D, 'amanhecer'); D.etapa = 'dia'; D.ini = ctx.agora; D.dia = { encerrar: {}, def: null, vot: null, ev: null, vistos: {} };
  }
  function terminar(D, ctx) {
    D.etapa = 'fim'; D.ini = ctx.agora; D.msgs = {};
    ctx.falar(D.estado.winner === 'good' ? 'A partida terminou. O bem venceu.' : 'A partida terminou. O mal venceu.');
  }

  /* ───────────── dia ───────────── */

  const metade = (D) => Math.floor(vivos(D).length / 2) + 1;
  function tentar(fn) { try { fn(); return true; } catch (x) { if (x instanceof J.ErroDeRegra) return false; throw x; } }
  function depoisDaMorte(D, ctx) {
    if (D.estado.phase === 'finished') { terminar(D, ctx); return true; }
    if (D.estado.dayClosed) { D.etapa = 'resultado'; D.ini = ctx.agora; D.dia.def = null; return true; }
    return false;
  }
  function abrirVotacao(D, ctx) {
    const s = faz(D, 'iniciarVotacao'), pn = s.pendingNomination, n = s.players.length, i = s.players.findIndex((p) => p.id === pn.targetId);
    D.dia.def = null;
    D.dia.vot = { n: `${D.partida}-${s.round}-${acaso(1e6)}`, ini: ctx.agora + 700, passo: D.seg * 1000, por: pn.byId, min: J.minimoDeVotos(s), fim: 0, sim: [], ordem: Array.from({ length: n }, (_, k) => s.players[(i + 1 + k) % n].id), feitos: 0 };
  }
  function correrRelogio(D, ctx) {
    const v = D.dia.vot;
    if (v.fim) { if (!v.ok && ctx.agora >= v.acabou + TEMPO.voto) { faz(D, 'confirmarVotacao'); v.ok = 1; D.dia.vistos[v.ordem.at(-1)] = v.sim; return true; } return false; }
    let mudou = false;
    while (v.feitos < v.ordem.length && ctx.agora >= v.ini + TEMPO.contagem + (v.feitos + 1) * v.passo + TEMPO.folga) {
      const id = v.ordem[v.feitos++], c = J.cedulas(D.estado).find((x) => x.id === id); mudou = true;
      if (!ctx.votou(D.mapa[id], v.n)) continue;
      if (c.tipo === 'servo') v.sim.push(id); // a mesa vê o que ele marcou; na conta vale o voto de quem ele segue
      else if (c.pode) { v.sim.push(id); faz(D, 'votar', { id }); }
    }
    if (v.feitos >= v.ordem.length) { v.fim = 1; v.acabou = ctx.agora; v.tot = J.contarVotos(D.estado).total; }
    return mudou;
  }

  /* ───────────── o que chega dos celulares ───────────── */

  /** x.k: visto, pronto, resp, indicar, defesa, encerrar, anjo ou frase. Devolve true se algo mudou. */
  function receber(D, slot, x, ctx) {
    const p = D.estado.players.find((q) => D.mapa[q.id] === slot); if (!p) return false;
    const s = D.estado;
    if (x.k === 'visto') { if (D.vistos[slot]) return false; D.vistos[slot] = 1; return true; }
    if (x.k === 'pronto') { if (D.etapa !== 'numeros' || !D.noite.vivos.includes(p.id) || D.noite.prontos[p.id]) return false; D.noite.prontos[p.id] = 1; return true; }
    if (x.k === 'resp') {
      if (D.etapa !== 'chamada' || D.noite.sub !== 'tela' || D.noite.ordem[D.noite.k] !== p.id || x.id !== D.noite.msg) return false;
      if (D.noite.t === 'esc') escolher(D, x.r || {}, ctx); else seguir(D, ctx);
      return true;
    }
    if (s.phase !== 'day' || D.etapa !== 'dia') return false;
    const livre = !s.pendingNomination && !(D.dia.vot && !D.dia.vot.ok);
    if (x.k === 'indicar') {
      if (!livre || !tentar(() => faz(D, 'indicar', { por: p.id, alvo: x.alvo }))) return false;
      D.dia.encerrar = {}; D.dia.vot = null; D.dia.ev = null;
      if (!depoisDaMorte(D, ctx)) D.dia.def = { n: `${s.round}.${D.estado.nominatedBy.length}`, ini: ctx.agora };
      return true;
    }
    if (x.k === 'defesa') {
      const d = D.dia.def, pn = s.pendingNomination; if (!d || !pn || pn.voting || x.n !== d.n) return false;
      if (p.id !== pn.targetId && !(p.id === pn.byId && ctx.agora >= d.ini + TEMPO.defesa)) return false;
      abrirVotacao(D, ctx); return true;
    }
    if (x.k === 'encerrar') {
      if (!livre || !p.alive || !!D.dia.encerrar[p.id] === !!x.on) return false;
      if (x.on) D.dia.encerrar[p.id] = 1; else delete D.dia.encerrar[p.id];
      if (Object.keys(D.dia.encerrar).length >= metade(D)) { faz(D, 'encerrarDia'); D.dia.encerrar = {}; D.dia.vot = null; D.dia.ev = null; depoisDaMorte(D, ctx); }
      return true;
    }
    const poder = (r) => { const d = J.poderDeDia(s, r); return d && d.player.id === p.id && d.disponivel ? d : null; };
    if (x.k === 'anjo') {
      const d = livre && poder('anjo'); if (!d || x.alvo === p.id || !tentar(() => faz(D, 'anjo', { id: x.alvo }))) return false;
      const morreu = !P(D, x.alvo).alive; D.dia.ev = ['anjo', p.id, x.alvo, morreu ? 1 : 0]; carta(D, P(D, p.id), ctx, 1);
      if (morreu) D.dia.encerrar = {};
      depoisDaMorte(D, ctx); return true;
    }
    if (x.k === 'frase') {
      const d = poder('interpretar'), sobre = s.players.find((q) => q.id === x.sobre);
      const vale = d && sobre && sobre.id !== p.id && ((x.tipo === 'alinhamento' && ['good', 'evil'].includes(x.valor)) || (x.tipo === 'papel' && J.papel[x.valor]));
      if (!vale) return false;
      const verdade = J.verificarAfirmacao(s, { sobreId: sobre.id, tipo: x.tipo, valor: x.valor }), v = responder(D, p.id, { r: 'interpretar', q: [sobre.id, x.tipo, x.valor], verdade, mentiras: [!verdade], ativo: d.ativo });
      faz(D, 'interpretar', { verificavel: true, sobreId: sobre.id, resposta: v }); carta(D, P(D, p.id), ctx, 1);
      mandar(D, p.id, { t: 'info', r: 'interpretar', k: 'interpretar', v: v ? 1 : 0, f: [sobre.id, x.tipo, x.valor] }, ctx); return true;
    }
    return false;
  }

  /* ───────────── o tempo passando ───────────── */

  /** Chame várias vezes por segundo. Devolve true se algo mudou. */
  function tique(D, ctx) {
    const t = ctx.agora, on = (id) => ctx.online(D.mapa[id]);
    if (D.etapa === 'cartas') {
      const falta = D.estado.players.filter((p) => !D.vistos[D.mapa[p.id]]); if (falta.length) { D.todos = 0; return false; }
      if (!D.todos) { D.todos = t; return false; }
      if (t < D.todos + TEMPO.cartas) return false;
      iniciarNoite(D, ctx); return true;
    }
    if (D.etapa === 'numeros') {
      const falta = D.noite.vivos.filter((id) => !D.noite.prontos[id]);
      if (falta.some(on) && t < D.ini + TEMPO.numeros) return false; // quem está fora do ar não segura a noite para sempre
      if (falta.length && t < D.ini + TEMPO.ausente) return false;
      D.etapa = 'fechar'; D.ini = t; ctx.falar('Todos de olhos fechados.'); return true;
    }
    if (D.etapa === 'fechar') { if (t < D.ini + TEMPO.fechar) return false; D.etapa = 'chamada'; chamar(D, ctx); return true; }
    if (D.etapa === 'chamada') {
      const N = D.noite;
      if (N.sub === 'tela' && t >= N.ate) { if (N.t === 'esc') escolher(D, null, ctx); else seguir(D, ctx); return true; }
      if ((N.sub === 'falsa' && t >= N.ate) || (N.sub === 'esperar' && t >= N.desde + TEMPO.minimo)) { ctx.falar(`Número ${N.k + 1}. Feche os olhos.`); N.sub = 'pausa'; N.ate = t + TEMPO.entre; return true; }
      if (N.sub === 'pausa' && t >= N.ate) { chamar(D, ctx); return true; }
      return false;
    }
    if (D.etapa === 'dia') return D.dia.vot && !D.dia.vot.ok ? correrRelogio(D, ctx) : false;
    if (D.etapa === 'resultado' && t >= D.ini + TEMPO.resultado) { iniciarNoite(D, ctx); return true; }
    return false;
  }
  /** Depois de uma pausa (celular bloqueado, página recarregada), empurra todos os horários para frente. */
  function adiar(D, ms) {
    D.ini += ms; if (D.todos) D.todos += ms;
    if (D.noite) { for (const k of ['ate', 'desde']) if (D.noite[k]) D.noite[k] += ms; }
    if (D.dia?.def) D.dia.def.ini += ms;
    if (D.dia?.vot && !D.dia.vot.ok) { D.dia.vot.ini += ms; if (D.dia.vot.acabou) D.dia.vot.acabou += ms; }
  }

  /** Depois de uma pausa, a voz retoma. A frase é a mesma para quem está vivo e para a chamada fingida de quem já saiu. */
  function retomar(D, ctx) {
    const N = D.noite; if (!['numeros', 'fechar', 'chamada'].includes(D.etapa)) return false; if (D.etapa !== 'chamada' || N.sub === 'pausa') { ctx.falar('Voltamos.'); return true; }
    if (N.sub === 'tela') N.ate = ctx.agora + TEMPO.limite; else if (N.sub === 'falsa') N.ate = ctx.agora + TEMPO.falsaMin + acaso(TEMPO.falsaMax - TEMPO.falsaMin); else N.desde = ctx.agora;
    ctx.falar(`Voltamos. Número ${N.k + 1}. Abra os olhos.`); return true;
  }

  /* ───────────── o que todos podem ver ───────────── */

  function publico(D, ctx) {
    const s = D.estado, noite = s.phase === 'night', o = { dig: 1, lista: D.aberta ? D.lista : 0 };
    o.car = Object.fromEntries(Object.entries(D.cartas).map(([k, v]) => [k, v.end]));
    o.js = s.players.map((p) => [p.id, p.name, D.mapa[p.id], p.alive || (noite && s.nightDeaths.includes(p.id)) ? 1 : 0, p.lastTestimonyUsed ? 1 : 0]);
    o.fase = s.phase; o.rod = s.round; o.msg = Object.fromEntries(Object.entries(D.msgs).map(([k, v]) => [k, v.end]));
    if (D.etapa === 'cartas') o.falta = s.players.filter((p) => !D.vistos[D.mapa[p.id]]).map((p) => p.id);
    if (D.noite) o.nt = { f: D.etapa, falta: D.etapa === 'numeros' ? D.noite.vivos.filter((id) => !D.noite.prontos[id]) : [] };
    if (s.phase === 'day' && D.dia) {
      const d = D.dia, v = d.vot;
      o.mn = s.nightDeaths; if (s.pendingNomination) o.ind = [s.pendingNomination.byId, s.pendingNomination.targetId];
      o.hist = s.dayNominations.map((x) => [x.targetId, x.byId, x.total, x.valid ? 1 : 0, d.vistos[x.targetId] || []]);
      if (s.dayClosed && s.dayResult) o.res = [s.dayResult.tipo, s.dayResult.playerId || 0, s.dayResult.total || 0];
      o.jb = s.nominatedBy; o.jt = s.nominatedTo; o.enc = Object.keys(d.encerrar); o.min = metade(D);
      if (d.def) o.def = { n: d.def.n, ate: d.def.ini + TEMPO.defesa };
      if (d.ev) o.ev = d.ev;
      if (v) o.vot = { n: v.n, ini: v.ini, lead: TEMPO.contagem, passo: v.passo, ordem: v.ordem, por: v.por, min: v.min, fim: v.fim, ...(v.fim ? { sim: v.sim, tot: v.tot, ok: v.ok ? 1 : 0 } : { maos: v.sim.filter((id) => !ctx.votou(D.mapa[id], v.n)) }) };
    }
    if (D.etapa === 'fim') o.fim = { w: s.winner, m: s.winReason, id: s.winPlayerId || 0, ps: s.players.map((p) => [p.id, p.roleId, p.apparentRoleId && p.apparentRoleId !== p.roleId ? p.apparentRoleId : 0, p.initialRoleId !== p.roleId ? p.initialRoleId : 0]) };
    return o;
  }

  return { permitidos, precisa, problemaDaEscolha, sortearPapeis, fichas, montar, receber, tique, adiar, retomar, publico, possivel, responder };
}
