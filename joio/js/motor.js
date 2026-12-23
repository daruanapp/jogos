/*
 * JOIO — motor de regras (v3 + decisões digitais de 18/12/2026)
 * Módulo sem interface, sem rede e sem sorteio. Toda ação recebe um estado e devolve um NOVO
 * estado; se a regra não permitir, lança ErroDeRegra com mensagem em português.
 */
(function (raiz) {
  'use strict';
  const dados = raiz.JOIO_DADOS || (typeof require === 'function' ? require('./dados.js') : null);
  const PERSONAGENS = dados.personagens;
  const REGRAS = dados.regras;
  const COMPOSICOES = dados.composicoes;
  const papel = Object.fromEntries(PERSONAGENS.map((p) => [p.id, p]));

  class ErroDeRegra extends Error {}
  const exigir = (cond, msg) => { if (!cond) throw new ErroDeRegra(msg); };
  const copiar = (o) => JSON.parse(JSON.stringify(o));

  /* ───────────── estado ───────────── */

  function novaPartida() {
    return {
      versao: 1, phase: 'setup', round: 0, players: [], nextId: 1, suggestionId: null,
      falsePositiveId: null,
      distractionTargetId: null, accusationTargetId: null, protectionTargetId: null,
      servoTargetId: null, enemyTargetId: null, pursuerTargetId: null,
      enemyBluffs: [], fakeAllies: [], pursuerBluffs: [],
      lastExecution: null, dayNominations: [], pendingNomination: null,
      nominatedBy: [], nominatedTo: [], dayClosed: false, dayResult: null,
      nightCompletedStepIds: [], attacksThisNight: 0, attackResult: null, nightDeaths: [],
      successionNoticeId: null,
      winner: null, winReason: null, winPlayerId: null, resumePhase: null, inconsistency: null,
    };
  }

  const MARCAS = {
    distraido: 'distractionTargetId', alinhamento_falso: 'accusationTargetId',
    protegido: 'protectionTargetId', seguido_servo: 'servoTargetId',
    alvo_inimigo: 'enemyTargetId', alvo_perseguidor: 'pursuerTargetId',
    falso_positivo: 'falsePositiveId',
  };

  const achar = (s, id) => {
    const p = s.players.find((x) => x.id === id);
    exigir(p, 'Jogador não encontrado.');
    return p;
  };
  const vivos = (s) => s.players.filter((p) => p.alive);
  const comPapel = (s, roleId) => s.players.find((p) => p.roleId === roleId);
  const inimigoAtual = (s) => s.players.find((p) => p.alive && p.roleId === 'inimigo') || null;
  const categoria = (roleId) => papel[roleId].categoria;
  const minimoDeVotos = (s) => Math.ceil(vivos(s).length / 2);

  /** Quem exerce este papel: o verdadeiro ou o Neófito que acredita tê-lo. */
  function atorDe(s, roleId) {
    const real = s.players.find((p) => p.roleId === roleId && p.alive);
    if (real) return { player: real, aparente: false };
    const neo = s.players.find((p) => p.roleId === 'neofito' && p.apparentRoleId === roleId && p.alive);
    return neo ? { player: neo, aparente: true } : null;
  }

  /* ───────────── alinhamento e investigação ───────────── */

  const realAlignment = (p) => (papel[p.roleId].alinhamentoReal === 'bem' ? 'good' : 'evil');
  const powerActive = (s, p) => p.alive && p.id !== s.distractionTargetId && p.roleId !== 'neofito';

  function perceivedAlignment(s, p) {
    if (s.accusationTargetId === p.id) return 'evil';
    if (p.roleId === 'falso' && powerActive(s, p)) return 'good';
    if (p.roleId === 'incredulo' && powerActive(s, p)) return 'evil';
    return realAlignment(p);
  }

  /** Vizinho vivo mais próximo de cada lado, na ordem da roda. Nunca repete a mesma pessoa. */
  function vizinhosVivos(s, id) {
    const n = s.players.length, i = s.players.findIndex((p) => p.id === id), out = [];
    for (const dir of [-1, 1]) {
      for (let k = 1; k < n; k++) {
        const p = s.players[(((i + dir * k) % n) + n) % n];
        if (p.alive) { if (!out.includes(p)) out.push(p); break; }
      }
    }
    return out;
  }
  const discernmentResult = (s, id) =>
    vizinhosVivos(s, id).filter((p) => perceivedAlignment(s, p) === 'evil').length;

  /**
   * Convenção digital isolada: "Inimigo" é o Inimigo ATUAL. O antigo, morto após uma sucessão,
   * não conta. Para mudar essa decisão, altere somente esta função.
   */
  function contaComoInimigoNaProfecia(s, p) { return p.roleId === 'inimigo' && p.alive; }
  function prophecyResult(s, a, b) {
    exigir(a !== b, 'A Profecia escolhe duas pessoas diferentes.');
    return [a, b].some((id) => id === s.falsePositiveId || contaComoInimigoNaProfecia(s, achar(s, id)));
  }
  const papelVerdadeiro = (p) => (p.alive ? p.roleId : p.death.roleAtDeath);

  const CATEGORIA_REVELADA = { conhecimento: 'membro', sabedoria: 'demonio', escriba: 'visitante' };
  /** Papéis que podem ser revelados com verdade por Conhecimento, Sabedoria e Escriba. */
  const opcoesVerdadeiras = (s, roleId) =>
    s.players.filter((p) => categoria(p.roleId) === CATEGORIA_REVELADA[roleId]);

  /* ───────────── preparação ───────────── */

  function contagens(s) {
    const c = { membro: 0, visitante: 0, demonio: 0, inimigo: 0 };
    s.players.forEach((p) => c[categoria(p.roleId)]++);
    return c;
  }
  const referencia = (n) => REGRAS.composicaoReferencia.find((r) => r.jogadores === n) || null;
  const distribuidos = (s) => new Set(s.players.flatMap((p) => [p.roleId, p.apparentRoleId]));

  /** Identidades do bem ausentes que servem de blefe (exclui papéis reais e aparentes). */
  function blefesDisponiveis(s) {
    const usados = distribuidos(s);
    return PERSONAGENS.filter((r) => r.alinhamentoReal === 'bem' && !usados.has(r.id)
      && (r.minJogadores < 7 || s.players.length >= 7)).map((r) => r.id);
  }
  /** Membros que podem ser a ficha aparente do Neófito. */
  function aparenciasDisponiveis(s, ignorarId) {
    const usados = new Set([...s.players.filter((p) => p.id !== ignorarId).flatMap((p) => [p.roleId, p.apparentRoleId]), ...(sugestao(s) ? sugestao(s).papeis : [])]);
    return PERSONAGENS.filter((r) => r.categoria === 'membro' && !usados.has(r.id)).map((r) => r.id);
  }
  /** Composição sugerida que o narrador está seguindo, se houver. */
  const sugestao = (s) => COMPOSICOES.find((c) => c.id === s.suggestionId) || null;
  const faltamDaSugestao = (s) => { const c = sugestao(s); return c ? c.papeis.filter((r) => !s.players.some((p) => p.roleId === r)) : []; };
  const foraDaSugestao = (s) => { const c = sugestao(s); return c ? s.players.filter((p) => !c.papeis.includes(p.roleId)) : []; };
  /** Tantos falsos aliados quantos Demônios a referência prevê para o tamanho da mesa. */
  const qtdFalsosAliados = (s) => {
    const c = sugestao(s);
    if (c && c.jogadores === s.players.length) return c.papeis.filter((r) => categoria(r) === 'demonio').length;
    return (referencia(s.players.length) || { demonios: 0 }).demonios;
  };
  const usaFalsosAliados = (s) => !!comPapel(s, 'perseguidor') && s.players.length > REGRAS.falsosAliadosPerseguidorSeJogadoresMaiorQue;

  function validarPreparo(s) {
    const n = s.players.length, erros = [], avisos = [], c = contagens(s), ref = referencia(n);
    if (n < 5) erros.push(`São necessários pelo menos 5 jogadores (há ${n}).`);
    if (n > 15) erros.push(`O máximo é de 15 jogadores (há ${n}).`);
    if (c.inimigo !== 1) erros.push(c.inimigo ? 'Só pode haver um Inimigo verdadeiro.' : 'Falta o Inimigo verdadeiro.');
    const vistos = new Set();
    for (const p of s.players) {
      if (vistos.has(p.roleId)) erros.push(`${papel[p.roleId].nome} está repetido.`);
      vistos.add(p.roleId);
      if (papel[p.roleId].minJogadores > n) erros.push(`${papel[p.roleId].nome} só entra com 7 ou mais jogadores.`);
      if (p.roleId === 'neofito') {
        const ap = p.apparentRoleId;
        if (!ap || ap === 'neofito' || categoria(ap) !== 'membro') erros.push('Escolha a ficha de Membro que o Neófito acredita ter.');
        else {
          if (s.players.some((o) => o.id !== p.id && (o.roleId === ap || o.apparentRoleId === ap))) erros.push(`A ficha aparente do Neófito (${papel[ap].nome}) já foi distribuída.`);
          if (papel[ap].minJogadores > n) erros.push(`A ficha aparente do Neófito (${papel[ap].nome}) só entra com 7 ou mais jogadores.`);
        }
      }
    }
    if (comPapel(s, 'profecia')) {
      const fp = s.players.find((p) => p.id === s.falsePositiveId);
      if (!fp) erros.push('Marque o falso positivo da Profecia.');
      else if (realAlignment(fp) !== 'good') erros.push('O falso positivo da Profecia precisa ser do bem.');
    }
    const ok = new Set(blefesDisponiveis(s));
    if (s.enemyBluffs.length !== 3 || new Set(s.enemyBluffs).size !== 3) erros.push(`Escolha três blefes para o Inimigo (${s.enemyBluffs.length} de 3).`);
    else if (s.enemyBluffs.some((b) => !ok.has(b))) erros.push('Um dos blefes do Inimigo já está em jogo ou não é permitido.');
    if (usaFalsosAliados(s)) {
      const q = qtdFalsosAliados(s);
      if (s.fakeAllies.length !== q) erros.push(`Escolha os falsos aliados do Perseguidor (${s.fakeAllies.length} de ${q}).`);
      if (s.fakeAllies.some((a) => !a.roleId)) erros.push('Escolha o personagem fictício de cada falso aliado.');
      if (s.fakeAllies.some((a) => realAlignment(achar(s, a.playerId)) === 'evil')) avisos.push('Um falso aliado do Perseguidor é realmente do mal.');
    }
    if (s.pursuerBluffs.length && s.pursuerBluffs.length !== 3) erros.push('Os blefes fictícios do Perseguidor são três ou nenhum.');
    let personalizada = false;
    if (ref && (c.membro !== ref.membros || c.visitante !== ref.visitantes || c.demonio !== ref.demonios)) {
      personalizada = true;
      avisos.push(`Composição diferente da referência para ${n} jogadores.`);
    }
    if (comPapel(s, 'sabedoria') && !c.demonio) avisos.push('Palavra de Sabedoria está em jogo sem nenhum Demônio auxiliar: a informação será manual.');
    return { erros: [...new Set(erros)], avisos, contagens: c, referencia: ref, personalizada, pronto: erros.length === 0 };
  }

  /** Remove escolhas do preparo que deixaram de ser possíveis após mudar a lista. */
  function podar(s) {
    const ok = new Set(blefesDisponiveis(s));
    s.enemyBluffs = s.enemyBluffs.filter((b) => ok.has(b));
    const fp = s.players.find((p) => p.id === s.falsePositiveId);
    if (!comPapel(s, 'profecia') || !fp || realAlignment(fp) !== 'good') s.falsePositiveId = null;
    if (!usaFalsosAliados(s)) s.fakeAllies = [];
    const pers = comPapel(s, 'perseguidor');
    s.fakeAllies = s.fakeAllies.filter((a) => s.players.some((p) => p.id === a.playerId) && a.playerId !== pers.id).slice(0, qtdFalsosAliados(s));
    if (!pers) s.pursuerBluffs = [];
  }
  const renumerar = (s) => s.players.forEach((p, i) => { p.seat = i + 1; });

  function aparenciaPadrao(roleId, apparentRoleId) {
    if (roleId === 'perseguidor') return 'inimigo';
    if (roleId === 'neofito') return apparentRoleId || null;
    return roleId;
  }
  function limparNome(nome) {
    const n = String(nome || '').replace(/\s+/g, ' ').trim().slice(0, 40);
    exigir(n, 'Informe o nome do jogador.');
    return n;
  }
  function conferirPapel(s, roleId, apparentRoleId, ignorarId) {
    exigir(papel[roleId], 'Escolha um personagem.');
    exigir(!s.players.some((p) => p.id !== ignorarId && p.roleId === roleId), `${papel[roleId].nome} já foi distribuído.`);
    exigir(!s.players.some((p) => p.id !== ignorarId && p.roleId === 'neofito' && p.apparentRoleId === roleId), `${papel[roleId].nome} é a ficha aparente do Neófito.`);
    if (roleId === 'neofito') exigir(aparenciasDisponiveis(s, ignorarId).includes(apparentRoleId), 'Escolha para o Neófito uma ficha de Membro que não esteja em jogo.');
  }

  /* ───────────── roteiro da noite ───────────── */

  const ORDEM_1 = ['mal', 'perseguidor_identidade', 'distraidor', 'acusador', 'cura', 'falso', 'conhecimento', 'sabedoria', 'escriba', 'discernimento', 'profecia', 'servo'];
  const ORDEM_2 = ['distraidor', 'acusador', 'cura', 'milagre', 'perseguidor', 'inimigo', 'falso', 'carpideira', 'discernimento', 'profecia', 'falar', 'servo'];
  const TIPO_DE_PASSO = {
    distraidor: 'alvo', acusador: 'alvo', cura: 'alvo', milagre: 'alvo', perseguidor: 'alvo', servo: 'alvo', inimigo: 'ataque',
    conhecimento: 'dupla', sabedoria: 'dupla', escriba: 'dupla', discernimento: 'numero', profecia: 'simnao',
    falar: 'papel', carpideira: 'executado', falso: 'livro',
  };

  /** Todos os passos desta noite, na ordem, para quem está vivo agora (feitos e por fazer). */
  function passosDaNoite(s) {
    if (s.phase !== 'night') return [];
    const feitos = new Set(s.nightCompletedStepIds), out = [];
    const por = (id, roleId, player, aparente, tipo) => out.push({
      id, roleId, playerId: player.id, aparente: !!aparente, tipo,
      ativo: !aparente && powerActive(s, player), feito: feitos.has(id),
    });
    if (s.successionNoticeId) {
      const p = achar(s, s.successionNoticeId);
      if (p.alive) por('aviso_sucessao', 'inimigo', p, false, 'sucessao');
    }
    for (const r of s.round === 1 ? ORDEM_1 : ORDEM_2) {
      if (r === 'mal') {
        const maus = vivos(s).filter((p) => realAlignment(p) === 'evil');
        maus.sort((a, b) => (b.roleId === 'inimigo') - (a.roleId === 'inimigo') || a.seat - b.seat);
        maus.forEach((p) => por('mal:' + p.id, p.roleId, p, false, 'equipe'));
      } else if (r === 'perseguidor_identidade') {
        const p = comPapel(s, 'perseguidor');
        if (p && p.alive) por(r, 'perseguidor', p, false, 'falsa_equipe');
      } else if (r === 'falar' && s.round !== 3) continue;
      else {
        const a = atorDe(s, r);
        if (a) por(r, r, a.player, a.aparente, TIPO_DE_PASSO[r]);
      }
    }
    return out;
  }
  const passoAtual = (s) => passosDaNoite(s).find((p) => !p.feito) || null;

  const permiteSi = (roleId) => roleId !== 'milagre' && roleId !== 'servo';
  /** O Distraidor só alcança Membros e Visitantes. */
  const podeSerDistraido = (p) => realAlignment(p) === 'good';
  const PASSAVEIS = ['alvo', 'ataque', 'simnao', 'papel'];
  /** Quem escolhe alguém à noite pode passar a vez. O Servo não: sem alguém a seguir, seu voto ficaria sem regra. */
  const podePassar = (passo) => PASSAVEIS.includes(passo.tipo) && passo.roleId !== 'servo';
  /** Esta pessoa pode ser escolhida neste passo? */
  const alvoPermitido = (passo, p) => (passo.roleId === 'falar' || passo.roleId === 'profecia' || passo.tipo === 'dupla' || p.alive)
    && (permiteSi(passo.roleId) || p.id !== passo.playerId) && (passo.roleId !== 'distraidor' || podeSerDistraido(p));
  function conferirAlvo(s, passo, id) {
    exigir(id, 'Escolha um jogador.');
    const t = achar(s, id);
    if (passo.roleId !== 'falar') exigir(t.alive, 'O alvo precisa estar vivo.');
    if (!permiteSi(passo.roleId)) exigir(t.id !== passo.playerId, `${papel[passo.roleId].nome} precisa escolher outra pessoa.`);
    if (passo.roleId === 'distraidor') exigir(podeSerDistraido(t), 'O Distraidor só escolhe Membros ou Visitantes.');
    return t;
  }

  /** Confere uma revelação de "dois nomes e um personagem". */
  function conferirDupla(s, passo, r) {
    const cat = CATEGORIA_REVELADA[passo.roleId], opcoes = opcoesVerdadeiras(s, passo.roleId);
    const manual = !passo.ativo || (passo.roleId === 'sabedoria' && !opcoes.length) || (passo.roleId === 'conhecimento' && !opcoes.length);
    if (r && r.ausente) {
      exigir(passo.roleId === 'escriba', 'Escolha dois jogadores e um personagem.');
      exigir(manual || !opcoes.length, 'Há Visitantes em jogo: o Escriba precisa receber dois nomes.');
      return;
    }
    exigir(r && r.a && r.b && r.role, 'Escolha dois jogadores e um personagem.');
    exigir(r.a !== r.b, 'Escolha duas pessoas diferentes.');
    exigir(papel[r.role].categoria === cat, 'Esse personagem não pode ser revelado por este poder.');
    const [a, b] = [achar(s, r.a), achar(s, r.b)];
    exigir(manual || a.roleId === r.role || b.roleId === r.role, `Pelo menos um dos dois precisa ser ${papel[r.role].nome}.`);
  }

  /** Conclui o passo atual da noite. `escolha` depende do tipo do passo. */
  function concluirPasso(s, escolha) {
    const passo = passoAtual(s), e = escolha || {};
    exigir(passo, 'Não há passo pendente nesta noite.');
    exigir(!e.passoId || e.passoId === passo.id, 'Este passo já foi concluído.');
    if (e.passar) {
      exigir(podePassar(passo), `${papel[passo.roleId].nome} precisa fazer uma escolha.`);
      if (passo.tipo === 'ataque') {
        s.attackResult = { targetId: null, resultado: 'passou', sucessao: false };
        s.protectionTargetId = null; s.enemyTargetId = null; s.pursuerTargetId = null;
      }
      s.nightCompletedStepIds.push(passo.id);
      acertarFimDoPasso(s);
      return;
    }
    if (passo.tipo === 'alvo') {
      const t = conferirAlvo(s, passo, e.alvo);
      if (passo.roleId === 'perseguidor') s.pursuerTargetId = t.id; // ficção: nunca causa efeito
      else if (passo.ativo) {
        if (passo.roleId === 'distraidor') s.distractionTargetId = t.id;
        if (passo.roleId === 'acusador') s.accusationTargetId = t.id;
        if (passo.roleId === 'milagre') s.protectionTargetId = t.id;
        if (passo.roleId === 'servo') s.servoTargetId = t.id;
        if (passo.roleId === 'cura') {
          if (s.distractionTargetId === t.id) s.distractionTargetId = null;
          if (s.accusationTargetId === t.id) s.accusationTargetId = null;
        }
      }
    } else if (passo.tipo === 'ataque') {
      exigir(s.enemyTargetId, 'Marque o alvo do Inimigo.');
      s.nightCompletedStepIds.push(passo.id);
      resolverAtaque(s, passo);
      acertarFimDoPasso(s);
      return;
    } else if (passo.tipo === 'dupla') conferirDupla(s, passo, e.resposta);
    else if (passo.tipo === 'numero') {
      exigir([0, 1, 2].includes(e.resposta), 'Escolha 0, 1 ou 2.');
      exigir(!passo.ativo || e.resposta === discernmentResult(s, passo.playerId), 'Com o poder ativo, a resposta precisa ser a verdadeira.');
    } else if (passo.tipo === 'simnao') {
      exigir((e.alvos || []).length === 2, 'A Profecia escolhe duas pessoas.');
      const certo = prophecyResult(s, e.alvos[0], e.alvos[1]);
      exigir(typeof e.resposta === 'boolean', 'Escolha SIM ou NÃO.');
      exigir(!passo.ativo || e.resposta === certo, 'Com o poder ativo, a resposta precisa ser a verdadeira.');
    } else if (passo.tipo === 'papel') {
      const t = conferirAlvo(s, passo, e.alvo);
      exigir(papel[e.resposta], 'Escolha o personagem revelado.');
      exigir(!passo.ativo || e.resposta === papelVerdadeiro(t), 'Com o poder ativo, a resposta precisa ser a verdadeira.');
    } else if (passo.tipo === 'executado') {
      const certo = s.lastExecution ? s.lastExecution.roleAtDeath : 'ninguem';
      exigir(e.resposta === 'ninguem' || papel[e.resposta], 'Escolha o personagem revelado.');
      exigir(!passo.ativo || e.resposta === certo, 'Com o poder ativo, a resposta precisa ser a verdadeira.');
    } else if (passo.tipo === 'sucessao') s.successionNoticeId = null;
    if (passo.id !== 'aviso_sucessao') s.nightCompletedStepIds.push(passo.id);
    acertarFimDoPasso(s);
  }

  /** O marcador Executado sai quando o roteiro passa do ponto da Carpideira. */
  function acertarFimDoPasso(s) {
    if (s.phase !== 'night' || s.round < 2 || !s.lastExecution) return;
    const a = passoAtual(s);
    if (!a || (a.id !== 'aviso_sucessao' && ORDEM_2.indexOf(a.id) > ORDEM_2.indexOf('carpideira'))) s.lastExecution = null;
  }

  /* ───────────── ataque, morte e vitória ───────────── */

  function resolverAtaque(s, passo) {
    exigir(s.round >= 2, 'Não há ataques na primeira noite.');
    exigir(s.attacksThisNight === 0, 'O ataque desta noite já foi resolvido.');
    const alvo = achar(s, s.enemyTargetId);
    exigir(alvo.alive, 'O alvo precisa estar vivo.');
    s.attacksThisNight = 1;
    let resultado = 'morte';
    if (!passo.ativo) resultado = 'distraido';
    else if (s.protectionTargetId === alvo.id) resultado = 'milagre';
    else if (alvo.roleId === 'fe' && powerActive(s, alvo)) resultado = 'fe';
    s.attackResult = { targetId: alvo.id, resultado, sucessao: false };
    s.protectionTargetId = null; s.enemyTargetId = null; s.pursuerTargetId = null;
    if (resultado === 'morte') {
      resolveDeath(s, alvo.id, 'attack');
      s.attackResult.sucessao = s.successionNoticeId !== null;
    }
  }

  /** ÚNICO ponto em que alguém morre: registro, sucessão e vitória na mesma transação. */
  function resolveDeath(s, id, cause) {
    const p = achar(s, id);
    exigir(p.alive, 'Este jogador já está morto.');
    const vivosAntes = vivos(s).length, papelNaMorte = p.roleId;
    const ungidoAtivo = papelNaMorte === 'ungido' && powerActive(s, p);
    p.alive = false;
    p.death = { phase: s.phase === 'night' ? 'night' : 'day', round: s.round, cause, roleAtDeath: papelNaMorte };
    if (cause === 'voteExecution' || cause === 'innocentExecution') s.lastExecution = { playerId: id, roleAtDeath: papelNaMorte, round: s.round };
    if (cause === 'attack') s.nightDeaths.push(id);
    s.dayNominations.forEach((v) => { if (v.targetId === id) v.discarded = true; });
    if (s.pendingNomination) {
      if (s.pendingNomination.targetId === id) s.pendingNomination = null;
      else s.pendingNomination.votes = s.pendingNomination.votes.filter((v) => v !== id);
    }
    if (papelNaMorte === 'inimigo') {
      const u = comPapel(s, 'usurpador');
      if (vivosAntes >= REGRAS.vitoria.usurpadorMinVivosAntesMorteInimigo && u && u.id !== id && powerActive(s, u)) {
        u.roleId = 'inimigo'; u.apparentRoleId = 'inimigo';
        s.successionNoticeId = u.id;
      } else return vencer(s, 'good', 'inimigo_morto', id);
    }
    if (cause === 'voteExecution' && ungidoAtivo) return vencer(s, 'evil', 'ungido', id);
    conferirFim(s);
  }
  function vencer(s, equipe, motivo, id) {
    if (s.phase !== 'finished') s.resumePhase = s.phase;
    s.phase = 'finished'; s.winner = equipe; s.winReason = motivo; s.winPlayerId = id || null; s.inconsistency = null;
  }
  function conferirFim(s) {
    const v = vivos(s), ini = v.filter((p) => p.roleId === 'inimigo');
    s.inconsistency = null;
    if (ini.length > 1) s.inconsistency = 'Há mais de um Inimigo verdadeiro vivo. Corrija antes de continuar.';
    else if (!ini.length) s.inconsistency = 'Não há Inimigo verdadeiro vivo e nenhuma vitória se aplica. Corrija antes de continuar.';
    else if (v.length === 2) vencer(s, 'evil', 'dois_vivos', ini[0].id);
    else if (v.length < 2) s.inconsistency = 'Restou só o Inimigo. Corrija antes de continuar.';
  }

  /* ───────────── dia e votação ───────────── */

  const exigirDiaAberto = (s) => {
    exigir(s.phase === 'day', 'Esta ação só acontece durante o dia.');
    exigir(!s.dayClosed, 'O dia já foi encerrado.');
  };

  function indicar(s, porId, alvoId) {
    exigirDiaAberto(s);
    exigir(!s.pendingNomination, 'Conclua a votação aberta antes de outra indicação.');
    exigir(porId, 'Escolha quem indica.'); exigir(alvoId, 'Escolha quem é indicado.');
    const por = achar(s, porId), alvo = achar(s, alvoId);
    exigir(por.alive, 'Mortos não podem indicar.');
    exigir(alvo.alive, 'Só é possível indicar quem está vivo.');
    exigir(!s.nominatedBy.includes(por.id), `${por.name} já indicou alguém hoje.`);
    exigir(!s.nominatedTo.includes(alvo.id), `${alvo.name} já foi indicado hoje.`);
    s.nominatedBy.push(por.id); s.nominatedTo.push(alvo.id);
    if (alvo.roleId === 'inocente' && !alvo.firstNominationConsumed) {
      const ativo = powerActive(s, alvo);
      alvo.firstNominationConsumed = true; alvo.usedPower = true;
      if (ativo && categoria(por.roleId) === 'membro') {
        s.dayClosed = true;
        s.dayResult = { tipo: 'inocente', playerId: por.id, inocenteId: alvo.id };
        resolveDeath(s, por.id, 'innocentExecution');
        return;
      }
    }
    s.pendingNomination = { byId: por.id, targetId: alvo.id, voting: false, votes: [] };
  }

  /** Voto do Servo quando está preso ao de outra pessoa. null = Servo ausente, morto ou livre. */
  function voteDoServo(s) {
    const servo = comPapel(s, 'servo');
    if (!servo || !powerActive(s, servo)) return null;
    const alvo = s.players.find((p) => p.id === s.servoTargetId);
    if (!alvo) return { servoId: servo.id, seguidoId: null, sim: false, semAlvo: true };
    const sim = alvo.alive && !!s.pendingNomination && s.pendingNomination.votes.includes(alvo.id);
    return { servoId: servo.id, seguidoId: alvo.id, sim, semAlvo: false, seguidoMorto: !alvo.alive };
  }
  /** Situação de cada pessoa na votação aberta, em ordem de assento. */
  function cedulas(s) {
    const pend = s.pendingNomination, preso = voteDoServo(s);
    return s.players.map((p) => {
      if (preso && preso.servoId === p.id) return { id: p.id, sim: preso.sim, pode: false, tipo: 'servo', seguidoId: preso.seguidoId };
      if (p.alive) return { id: p.id, sim: !!pend && pend.votes.includes(p.id), pode: true, tipo: 'vivo' };
      return { id: p.id, sim: !!pend && !p.lastTestimonyUsed && pend.votes.includes(p.id), pode: !p.lastTestimonyUsed, tipo: p.lastTestimonyUsed ? 'gasto' : 'testemunho' };
    });
  }
  function contarVotos(s) {
    const sim = cedulas(s).filter((c) => c.sim), minimo = minimoDeVotos(s);
    return { votantes: sim.map((c) => c.id), testemunhos: sim.filter((c) => c.tipo === 'testemunho').map((c) => c.id), total: sim.length, minimo, valida: sim.length >= minimo };
  }
  function alternarVoto(s, id) {
    exigirDiaAberto(s);
    exigir(s.pendingNomination, 'Não há votação aberta.');
    const c = cedulas(s).find((x) => x.id === id);
    exigir(c, 'Jogador não encontrado.');
    exigir(c.tipo !== 'servo', 'O Servo copia o voto de quem está seguindo.');
    exigir(c.pode, 'O Último Testemunho já foi usado.');
    const v = s.pendingNomination.votes, i = v.indexOf(id);
    s.pendingNomination.voting = true;
    if (i >= 0) v.splice(i, 1); else v.push(id);
  }
  function confirmarVotacao(s) {
    exigirDiaAberto(s);
    const pend = s.pendingNomination;
    exigir(pend, 'Não há votação aberta.');
    const preso = voteDoServo(s);
    exigir(!preso || !preso.semAlvo, 'O Servo está vivo e ativo, mas não há ninguém marcado como seguido. Corrija antes de confirmar.');
    const r = contarVotos(s);
    r.testemunhos.forEach((id) => { achar(s, id).lastTestimonyUsed = true; });
    s.dayNominations.push({ byId: pend.byId, targetId: pend.targetId, voters: r.votantes, testimonies: r.testemunhos, total: r.total, threshold: r.minimo, valid: r.valida, discarded: false });
    s.pendingNomination = null;
  }
  /** Quem seria executado se o dia terminasse agora. */
  function situacaoDoDia(s) {
    const val = s.dayNominations.filter((v) => v.valid && !v.discarded && achar(s, v.targetId).alive);
    if (!val.length) return { tipo: 'nenhum', playerId: null, total: 0, empatados: [] };
    const total = Math.max(...val.map((v) => v.total)), topo = val.filter((v) => v.total === total);
    return topo.length > 1 ? { tipo: 'empate', playerId: null, total, empatados: topo.map((v) => v.targetId) }
      : { tipo: 'execucao', playerId: topo[0].targetId, total, empatados: [] };
  }

  /** Verifica afirmações estruturadas para Interpretar Línguas. A palavra final é do narrador. */
  function verificarAfirmacao(s, f) {
    const p = achar(s, f.sobreId);
    if (f.tipo === 'alinhamento') return realAlignment(p) === f.valor;
    if (f.tipo === 'papel') return papelVerdadeiro(p) === f.valor;
    if (f.tipo === 'vivo') return p.alive === (f.valor === 'sim');
    throw new ErroDeRegra('Afirmação não reconhecida.');
  }

  /** Poder de dia e de uso único (Anjo, Interpretar Línguas), real ou acreditado pelo Neófito. */
  function poderDeDia(s, roleId) {
    const a = atorDe(s, roleId);
    return a && { ...a, disponivel: !a.player.usedPower, ativo: !a.aparente && powerActive(s, a.player) };
  }

  function comecarNoite(s) {
    s.phase = 'night'; s.round += 1;
    s.distractionTargetId = s.accusationTargetId = s.servoTargetId = null;
    s.protectionTargetId = s.enemyTargetId = s.pursuerTargetId = null;
    s.dayNominations = []; s.pendingNomination = null; s.nominatedBy = []; s.nominatedTo = [];
    s.dayClosed = false; s.dayResult = null;
    s.nightCompletedStepIds = []; s.attacksThisNight = 0; s.attackResult = null; s.nightDeaths = [];
    acertarFimDoPasso(s);
  }

  /* ───────────── correção do narrador ───────────── */

  function recalcularVitoria(s) {
    if (s.winReason === 'ungido') {
      const u = s.players.find((p) => p.id === s.winPlayerId);
      if (u && !u.alive && u.death.cause === 'voteExecution' && u.death.roleAtDeath === 'ungido') return;
    }
    if (s.phase === 'finished') s.phase = s.resumePhase;
    s.winner = s.winReason = s.winPlayerId = s.resumePhase = null;
    if (!inimigoAtual(s) && s.players.some((p) => !p.alive && p.death.roleAtDeath === 'inimigo')) {
      return vencer(s, 'good', 'inimigo_morto', s.players.find((p) => !p.alive && p.death.roleAtDeath === 'inimigo').id);
    }
    conferirFim(s);
  }

  const CORRECOES = {
    matar(s, c) { if (s.phase === 'finished') { s.phase = s.resumePhase; s.winner = s.winReason = s.winPlayerId = null; } resolveDeath(s, c.id, 'correction'); return true; },
    reviver(s, c) {
      const p = achar(s, c.id); exigir(!p.alive, 'Este jogador já está vivo.');
      if (s.lastExecution && s.lastExecution.playerId === p.id) s.lastExecution = null;
      s.nightDeaths = s.nightDeaths.filter((x) => x !== p.id);
      s.dayNominations.forEach((v) => { if (v.targetId === p.id) v.discarded = false; });
      p.alive = true; delete p.death; p.lastTestimonyUsed = false;
    },
    testemunho(s, c) { const p = achar(s, c.id); exigir(!p.alive, 'Só mortos têm Último Testemunho.'); p.lastTestimonyUsed = !p.lastTestimonyUsed; },
    poder(s, c) { const p = achar(s, c.id); p.usedPower = !p.usedPower; if (p.roleId === 'inocente') p.firstNominationConsumed = p.usedPower; },
    marca(s, c) {
      exigir(MARCAS[c.marca], 'Marcador desconhecido.');
      const campo = MARCAS[c.marca], p = achar(s, c.id);
      if (s[campo] === p.id) { s[campo] = null; return; }
      if (c.marca === 'falso_positivo') exigir(realAlignment(p) === 'good', 'O falso positivo precisa ser do bem.');
      if (c.marca === 'distraido') exigir(podeSerDistraido(p), 'Só Membros e Visitantes podem ser distraídos.');
      if (c.marca === 'seguido_servo') exigir(p.roleId !== 'servo', 'O Servo segue outra pessoa.');
      s[campo] = p.id;
    },
    papel(s, c) {
      const p = achar(s, c.id);
      conferirPapel(s, c.roleId, c.apparentRoleId, p.id);
      p.roleId = c.roleId; p.apparentRoleId = aparenciaPadrao(c.roleId, c.apparentRoleId);
      if (p.death) p.death.roleAtDeath = c.roleId;
      if (s.lastExecution && s.lastExecution.playerId === p.id) s.lastExecution.roleAtDeath = c.roleId;
    },
    nome(s, c) { achar(s, c.id).name = limparNome(c.nome); },
    assento(s, c) {
      const i = s.players.indexOf(achar(s, c.id)), n = s.players.length;
      const [p] = s.players.splice(i, 1); s.players.splice((i + c.direcao + n) % n, 0, p); renumerar(s);
    },
  };

  /* ───────────── ações públicas ───────────── */

  const soPreparo = (s) => exigir(s.phase === 'setup', 'A lista só pode ser editada durante a preparação.');
  const ACOES = {
    adicionar(s, a) {
      soPreparo(s);
      exigir(s.players.length < REGRAS.maxJogadores, 'O máximo é de 15 jogadores.');
      const nome = limparNome(a.nome);
      conferirPapel(s, a.roleId, a.apparentRoleId, null);
      s.players.push({ id: 'j' + s.nextId++, name: nome, seat: 0, initialRoleId: a.roleId, roleId: a.roleId, apparentRoleId: aparenciaPadrao(a.roleId, a.apparentRoleId), alive: true, usedPower: false, firstNominationConsumed: false, lastTestimonyUsed: false });
      renumerar(s); podar(s);
    },
    editar(s, a) {
      soPreparo(s);
      const p = achar(s, a.id);
      if (a.nome !== undefined) p.name = limparNome(a.nome);
      if (a.roleId) { conferirPapel(s, a.roleId, a.apparentRoleId, p.id); p.roleId = p.initialRoleId = a.roleId; p.apparentRoleId = aparenciaPadrao(a.roleId, a.apparentRoleId); }
      podar(s);
    },
    remover(s, a) { soPreparo(s); achar(s, a.id); s.players = s.players.filter((p) => p.id !== a.id); renumerar(s); podar(s); },
    mover(s, a) {
      soPreparo(s);
      const n = s.players.length, i = s.players.indexOf(achar(s, a.id));
      const j = a.para !== undefined ? a.para : (((i + a.direcao) % n) + n) % n;
      exigir(j >= 0 && j < n, 'Posição inválida.');
      const [p] = s.players.splice(i, 1); s.players.splice(j, 0, p); renumerar(s);
    },
    /** Só orienta a montagem: ninguém é adicionado nem sorteado. */
    sugerir(s, a) { soPreparo(s); exigir(!a.id || COMPOSICOES.some((c) => c.id === a.id), 'Composição desconhecida.'); s.suggestionId = a.id || null; podar(s); },
    falsoPositivo(s, a) {
      soPreparo(s); exigir(comPapel(s, 'profecia'), 'Só é necessário com a Profecia verdadeira em jogo.');
      exigir(realAlignment(achar(s, a.id)) === 'good', 'O falso positivo precisa ser do bem.');
      s.falsePositiveId = a.id;
    },
    blefes(s, a) {
      soPreparo(s);
      const ok = blefesDisponiveis(s);
      exigir(a.ids.length <= 3 && new Set(a.ids).size === a.ids.length, 'Escolha até três blefes diferentes.');
      exigir(a.ids.every((b) => ok.includes(b)), 'Os blefes precisam ser identidades do bem que não estão em jogo.');
      s.enemyBluffs = [...a.ids];
    },
    falsosAliados(s, a) {
      soPreparo(s); exigir(usaFalsosAliados(s), 'Falsos aliados só existem com o Perseguidor em mesas com mais de 7 jogadores.');
      const pers = comPapel(s, 'perseguidor');
      exigir(new Set(a.aliados.map((x) => x.playerId)).size === a.aliados.length, 'Cada falso aliado aparece uma vez.');
      exigir(a.aliados.length <= qtdFalsosAliados(s), `Esta mesa pede ${qtdFalsosAliados(s)} falsos aliados.`);
      const papeis = a.aliados.map((x) => x.roleId).filter(Boolean);
      exigir(new Set(papeis).size === papeis.length, 'Use um Demônio diferente para cada falso aliado.');
      a.aliados.forEach((x) => {
        achar(s, x.playerId); exigir(x.playerId !== pers.id, 'O Perseguidor não pode ser aliado de si mesmo.');
        exigir(!x.roleId || categoria(x.roleId) === 'demonio', 'O falso aliado precisa aparentar um Demônio.');
      });
      s.fakeAllies = a.aliados.map((x) => ({ playerId: x.playerId, roleId: x.roleId || null }));
    },
    blefesPerseguidor(s, a) {
      soPreparo(s); exigir(comPapel(s, 'perseguidor'), 'O Perseguidor não está em jogo.');
      exigir(a.ids.length <= 3 && new Set(a.ids).size === a.ids.length && a.ids.every((b) => papel[b] && papel[b].alinhamentoReal === 'bem'), 'Escolha até três identidades do bem.');
      s.pursuerBluffs = [...a.ids];
    },
    iniciar(s, a) {
      soPreparo(s);
      const v = validarPreparo(s);
      exigir(v.pronto, v.erros[0]);
      exigir(!v.personalizada || a.confirmarPersonalizada, 'Confirme a composição personalizada.');
      comecarNoite(s);
    },
    marcarAlvoInimigo(s, a) {
      const passo = passoAtual(s);
      exigir(passo && passo.tipo === 'ataque', 'Agora não é a vez do Inimigo.');
      s.enemyTargetId = conferirAlvo(s, passo, a.id).id;
    },
    concluirPasso(s, a) { concluirPasso(s, a); },
    amanhecer(s) {
      exigir(s.phase === 'night', 'Ainda não é noite.');
      exigir(!passoAtual(s), 'Ainda há passos pendentes nesta noite.');
      s.phase = 'day'; s.lastExecution = null;
    },
    indicar(s, a) { indicar(s, a.por, a.alvo); },
    iniciarVotacao(s) { exigirDiaAberto(s); exigir(s.pendingNomination, 'Não há indicação aberta.'); s.pendingNomination.voting = true; },
    votar(s, a) { alternarVoto(s, a.id); },
    limparVotos(s) { exigirDiaAberto(s); exigir(s.pendingNomination, 'Não há votação aberta.'); s.pendingNomination.votes = []; },
    confirmarVotacao(s) { confirmarVotacao(s); },
    anjo(s, a) {
      exigirDiaAberto(s);
      const d = poderDeDia(s, 'anjo');
      exigir(d, 'O Anjo não está vivo em jogo.'); exigir(d.disponivel, 'A tentativa do Anjo já foi usada.');
      exigir(a.id, 'Escolha um jogador.');
      const t = achar(s, a.id); exigir(t.alive, 'O alvo precisa estar vivo.');
      d.player.usedPower = true;
      if (d.ativo && t.roleId === 'inimigo') resolveDeath(s, t.id, 'angel');
    },
    interpretar(s, a) {
      exigirDiaAberto(s);
      const d = poderDeDia(s, 'interpretar');
      exigir(d, 'Interpretar Línguas não está vivo em jogo.'); exigir(d.disponivel, 'A tentativa já foi usada.');
      exigir(a.verificavel, 'Peça uma afirmação objetiva. A tentativa não foi gasta.');
      achar(s, a.sobreId); // uma única pessoa por frase
      exigir(typeof a.resposta === 'boolean', 'Escolha VERDADEIRO ou FALSO.');
      d.player.usedPower = true;
    },
    encerrarDia(s) {
      exigirDiaAberto(s); exigir(!s.pendingNomination, 'Conclua a votação aberta antes de encerrar o dia.');
      const r = situacaoDoDia(s);
      s.dayClosed = true; s.dayResult = { tipo: r.tipo, playerId: r.playerId, total: r.total, empatados: r.empatados };
      if (r.playerId) resolveDeath(s, r.playerId, 'voteExecution');
    },
    anoitecer(s) {
      exigir(s.phase === 'day' && s.dayClosed, 'Encerre o dia antes de anoitecer.');
      comecarNoite(s);
    },
    corrigir(s, a) {
      exigir(s.phase !== 'setup', 'Durante a preparação, edite a lista diretamente.');
      exigir(String(a.motivo || '').trim(), 'Informe o motivo da correção.');
      exigir(CORRECOES[a.tipo], 'Correção desconhecida.');
      if (!CORRECOES[a.tipo](s, a)) recalcularVitoria(s);
    },
  };
  const LIVRES_COM_INCONSISTENCIA = ['corrigir'];

  function aplicar(estado, acao) {
    exigir(ACOES[acao.tipoAcao], 'Ação desconhecida.');
    exigir(estado.phase !== 'finished' || acao.tipoAcao === 'corrigir', 'A partida terminou. Desfaça, corrija ou comece outra.');
    exigir(!estado.inconsistency || LIVRES_COM_INCONSISTENCIA.includes(acao.tipoAcao), estado.inconsistency);
    const s = copiar(estado);
    ACOES[acao.tipoAcao](s, acao);
    return s;
  }

  /* ───────────── sessão: partida atual + desfazer ───────────── */

  const LIMITE_DESFAZER = 40;
  /** Rascunho de votos muda o estado, mas não ocupa a pilha de desfazer. */
  const SEM_PILHA = ['votar', 'limparVotos', 'iniciarVotacao'];

  class Sessao {
    constructor(armazem, chave) { this.armazem = armazem || null; this.chave = chave || 'joio.partida'; this.estado = null; this.pilha = []; this.carregar(); }
    carregar() {
      try {
        const d = this.armazem && JSON.parse(this.armazem.getItem(this.chave));
        if (d && d.estado && d.estado.versao === 1) { this.estado = d.estado; this.pilha = d.pilha || []; }
      } catch (e) { /* sem armazenamento: segue em memória */ }
    }
    salvar() {
      try { if (this.armazem) this.armazem.setItem(this.chave, JSON.stringify({ estado: this.estado, pilha: this.pilha })); } catch (e) { /* idem */ }
    }
    iniciar() { this.apagar(); this.estado = novaPartida(); this.salvar(); }
    apagar() { this.estado = null; this.pilha = []; try { if (this.armazem) this.armazem.removeItem(this.chave); } catch (e) { /* idem */ } }
    fazer(tipoAcao, parametros, rotulo) {
      const novo = aplicar(this.estado, { ...(parametros || {}), tipoAcao });
      if (!SEM_PILHA.includes(tipoAcao)) {
        this.pilha.push({ rotulo: rotulo || tipoAcao, estado: this.estado });
        if (this.pilha.length > LIMITE_DESFAZER) this.pilha.shift();
      }
      this.estado = novo; this.salvar();
      return novo;
    }
    desfazer() {
      const u = this.pilha.pop();
      if (!u) return null;
      this.estado = u.estado; this.salvar();
      return u.rotulo;
    }
  }

  /** Marcadores visíveis de um jogador, na ordem do guia. */
  function marcadoresDe(s, p) {
    const m = [];
    if (!p.alive) m.push('morto');
    if (p.lastTestimonyUsed) m.push('ultimo_testemunho');
    for (const [id, campo] of Object.entries(MARCAS)) if (s[campo] === p.id) m.push(id);
    if (p.usedPower && p.roleId !== 'neofito') m.push('poder_utilizado');
    if (s.lastExecution && s.lastExecution.playerId === p.id) m.push('executado');
    return m;
  }

  const api = {
    ErroDeRegra, PERSONAGENS, COMPOSICOES, sugestao, faltamDaSugestao, foraDaSugestao, REGRAS, papel, MARCAS, CATEGORIA_REVELADA, ORDEM_1, ORDEM_2,
    novaPartida, aplicar, Sessao, achar, vivos, comPapel, inimigoAtual, atorDe, categoria, minimoDeVotos,
    realAlignment, perceivedAlignment, powerActive, vizinhosVivos, discernmentResult, prophecyResult, papelVerdadeiro, opcoesVerdadeiras,
    contagens, referencia, blefesDisponiveis, aparenciasDisponiveis, usaFalsosAliados, qtdFalsosAliados, validarPreparo,
    passosDaNoite, passoAtual, permiteSi, alvoPermitido, podePassar, voteDoServo, cedulas, contarVotos, situacaoDoDia, verificarAfirmacao, poderDeDia, marcadoresDe,
  };
  raiz.JOIO = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof globalThis !== 'undefined' ? globalThis : this);
