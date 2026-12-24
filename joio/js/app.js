/* JOIO — interface do grimório. Toda regra vem de JOIO (motor.js); aqui só há telas e toques. */
(function () {
  'use strict';
  const J = window.JOIO, T = window.JOIO_TEXTOS;
  let armazem = null;
  try { armazem = window.sessionStorage; } catch (e) { /* bloqueado: segue só em memória */ }
  let sessao = new J.Sessao(armazem);
  /* Modo com sala (js/sala.js). Sem sala aberta, tudo aqui funciona como sempre. */
  const SALA = () => (window.JOIO_SALA && window.JOIO_SALA.narrando() ? window.JOIO_SALA : null);
  const noCelular = (id) => { const x = SALA(); return !!x && x.tem(id); };

  /* Estado só da tela: nunca é gravado. */
  const limpo = () => ({ sel: [], resp: null, modo: null });
  const ui = {
    tela: sessao.estado ? 'mesa' : 'inicio', folha: null, cartao: null, oculto: !!sessao.estado, lista: false, zoom: false,
    guia: 'personagens', filtro: '', busca: '', campos: {}, ...limpo(),
  };

  /* ───────────── utilidades ───────────── */
  const e = (t) => String(t ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
  const S = () => sessao.estado;
  const P = (id) => J.achar(S(), id);
  const nomeP = (r) => J.papel[r].nome;
  const img = (r, alt) => `<img src="${J.papel[r].imagem}" alt="${alt ? e(nomeP(r)) : ''}" decoding="sync">`;
  const marcador = Object.fromEntries(J.REGRAS.marcadores.map((m) => [m.id, m]));
  const nomeMarca = (m) => marcador[m].nome;
  /** Nome com número do assento quando há nomes iguais. */
  function N(id) {
    const p = P(id), rep = S().players.some((o) => o.id !== p.id && o.name.toLowerCase() === p.name.toLowerCase());
    return e(p.name) + (rep ? ` (${p.seat})` : '');
  }
  const rotulo = { membro: 'Membro', visitante: 'Visitante', demonio: 'Demônio', inimigo: 'Inimigo' };
  const corCat = { membro: '#155638', visitante: '#8F6D0D', demonio: '#A52222', inimigo: '#A52222' };
  const alin = { good: 'bem', evil: 'mal' };
  const at = (a, d) => `data-a="${a}"` + Object.entries(d || {}).map(([k, v]) => ` data-${k}="${e(v)}"`).join('');
  const bt = (txt, a, d, cls, extra) => `<button type="button" class="b ${cls || ''}" ${at(a, d)} ${extra || ''}>${txt}</button>`;
  const faseTxt = (s) => (s.phase === 'setup' ? 'Preparação' : s.phase === 'finished' ? 'Fim' : `${s.phase === 'night' ? 'Noite' : 'Dia'} ${s.round}`);

  let tAviso;
  function aviso(msg) {
    const el = document.getElementById('aviso');
    el.textContent = msg; el.classList.add('on');
    clearTimeout(tAviso); tAviso = setTimeout(() => el.classList.remove('on'), 3600);
  }
  /** Executa uma ação do motor. Erros de regra viram aviso e nada muda. */
  function fazer(tipo, params, rot, manter) {
    try {
      const antes = S().phase;
      sessao.fazer(tipo, params, rot);
      if (!manter) Object.assign(ui, limpo());
      if (S().phase === 'finished' && antes !== 'finished') ui.folha = { tipo: 'vitoria' };
      return true;
    } catch (err) {
      if (!(err instanceof J.ErroDeRegra)) throw err;
      aviso(err.message); return false;
    }
  }

  /* ───────────── fichas e roda ───────────── */
  const grande = (p) => p.apparentRoleId || p.roleId;
  const temDuas = (p) => p.apparentRoleId && p.apparentRoleId !== p.roleId;

  function escolha() {
    const s = S();
    if (ui.modo) {
      if (ui.modo === 'anjo') return { qtd: 1, pode: (p) => p.alive, dica: 'Toque em quem o Anjo escolheu' };
      if (ui.modo === 'indicar') {
        return ui.sel.length ? { qtd: 2, repete: true, pode: (p) => p.alive && !s.nominatedTo.includes(p.id), dica: 'Toque em quem foi indicado' }
          : { qtd: 2, pode: (p) => p.alive && !s.nominatedBy.includes(p.id), dica: 'Toque em quem indica' };
      }
    }
    if (s.phase !== 'night') return null;
    const a = J.passoAtual(s);
    if (!a) return null;
    if (a.tipo === 'alvo' || a.tipo === 'ataque') return { qtd: 1, pode: (p) => J.alvoPermitido(a, p), dica: 'Toque na ficha escolhida' };
    if (a.tipo === 'papel') return { qtd: 1, pode: () => true, dica: 'Toque na ficha escolhida' };
    if (a.tipo === 'simnao') return { qtd: 2, pode: () => true, dica: 'Toque nas duas fichas escolhidas' };
    if (a.tipo === 'dupla' && !(ui.resp && ui.resp.ausente)) return { qtd: 2, pode: () => true, dica: 'Toque nos dois nomes que vai mostrar' };
    return null;
  }
  const votando = () => { const s = S(); return s && s.phase === 'day' && s.pendingNomination && s.pendingNomination.voting; };

  // Com sala, os votos marcados nos celulares entram na conta antes de o ponteiro passar.
  const cedulas = (s) => (SALA() ? SALA().cedulas() : J.cedulas(s)), contagem = (s) => (SALA() ? SALA().contagem() : J.contarVotos(s));
  const placarHTML = (r) => `<b>${r.total}</b><span>de ${r.minimo} necessários${r.valida ? ' • válida' : ''}</span>`;
  const cedulaHTML = (c) => `<span>${N(c.id)}${c.tipo === 'servo' ? `<small>${c.mostra === undefined ? 'Copia' : `${c.mostra ? 'Marcou SIM' : 'Não marcou'}, conta como`} ${c.seguidoId ? N(c.seguidoId) : 'ninguém'}</small>` : c.tipo === 'testemunho' ? '<small>Gasta o Último Testemunho</small>' : c.tipo === 'gasto' ? '<small>Carta já usada</small>' : ''}</span><b>${c.sim ? 'SIM' : ''}</b>`;
  /** Acerta os votos na tela sem redesenhar o painel, para não perder um toque em andamento. */
  function pintarVotos() {
    const s = S(), troca = (el, h) => { if (el && el.dataset.h !== h) { el.dataset.h = h; el.innerHTML = h; } };
    if (!votando()) return;
    troca(app.querySelector('.placar'), placarHTML(contagem(s)));
    for (const c of cedulas(s)) {
      const b = app.querySelector(`.votos [data-id="${c.id}"]`), f = ui.modo ? null : app.querySelector(`.ficha[data-id="${c.id}"]`);
      if (b) { b.setAttribute('aria-pressed', c.sim); troca(b, cedulaHTML(c)); }
      if (f) { f.setAttribute('aria-pressed', c.sim); f.classList.toggle('sel', c.sim); }
    }
  }

  function estadoFicha(p) {
    const s = S(), esc = escolha(), a = J.passoAtual(s), v = votando() && cedulas(s).find((c) => c.id === p.id);
    const sel = v ? v.sim : ui.sel.includes(p.id) || (!ui.sel.length && a && a.tipo === 'ataque' && s.enemyTargetId === p.id);
    const vez = (a && a.playerId === p.id) || (s.pendingNomination && s.pendingNomination.targetId === p.id);
    return { sel, vez, fora: esc && !ui.sel.includes(p.id) && !esc.pode(p), escolhendo: !!(esc || v) };
  }
  function disco(p, marcas) {
    const m = marcas ? J.marcadoresDe(S(), p) : [], max = m.length > 3 ? 2 : 3, ordem = ui.sel.length && escolha()?.qtd === 2 ? ui.sel.indexOf(p.id) + 1 : 0;
    return `<span class="disco">${img(grande(p))}${temDuas(p) ? `<span class="real">${img(p.roleId).replace('<img', '<img style="display:block;width:100%;height:100%;border-radius:50%"')}</span>` : ''}${ordem ? `<span class="ordem">${ordem}</span>` : ''}${m.length ? `<span class="marcas">${m.slice(0, max).map((x) => `<img src="${marcador[x].imagem}" alt="" title="${e(nomeMarca(x))}">`).join('')}${m.length > max ? `<i>+${m.length - max}</i>` : ''}</span>` : ''}</span>`;
  }
  function descricao(p) {
    const m = J.marcadoresDe(S(), p).map(nomeMarca);
    return `${p.name}, assento ${p.seat}, ${nomeP(p.roleId)}${temDuas(p) ? `, acredita ser ${nomeP(p.apparentRoleId)}` : ''}${m.length ? ', ' + m.join(', ') : ''}`;
  }

  function rodaHTML(s) {
    const c = s.phase === 'setup' ? '' : centroDados(s);
    const fichas = s.players.map((p) => {
      const t = estadoFicha(p);
      return `<button type="button" class="ficha ${p.alive ? '' : 'morto'} ${t.sel ? 'sel' : ''} ${t.vez ? 'vez' : ''} ${t.fora ? 'fora' : ''}" ${at('ficha', { id: p.id })} ${t.escolhendo ? `aria-pressed="${t.sel}"` : ''} aria-label="${e(descricao(p))}">${disco(p, true)}<span class="nome">${e(p.name)}</span></button>`;
    }).join('');
    const n = s.players.length;
    return `<div class="campo ${ui.zoom ? 'zoom' : ''}"><div class="roda" id="roda">${n ? '' : '<div class="vazio"></div>'}<div class="centro"><h1>${faseTxt(s)}</h1>${s.phase === 'setup' ? `<p><b>${n}</b> ${n === 1 ? 'jogador' : 'jogadores'}</p>${n ? '' : '<p>A roda começa no topo e segue no sentido horário.</p>'}` : c}</div>${fichas}</div></div>`;
  }
  function centroDados(s) {
    let h = `<p><b>${J.vivos(s).length}</b> vivos de ${s.players.length}</p>`;
    if (s.phase === 'day') {
      const d = J.situacaoDoDia(s);
      h += `<p>Mínimo: <b>${J.minimoDeVotos(s)}</b> votos</p>`;
      if (!s.dayClosed && d.tipo === 'execucao') h += `<p>${N(d.playerId)}: <b>${d.total}</b></p>`;
      if (!s.dayClosed && d.tipo === 'empate') h += `<p>Empate em <b>${d.total}</b></p>`;
    }
    return h;
  }
  /** n pontos à mesma distância uns dos outros sobre um oval, do topo em sentido horário. */
  function oval(n, rx, ry, k) {
    const M = 720, pt = (t) => { const c = Math.cos(t), z = Math.sin(t); return [rx * Math.sign(c) * Math.abs(c) ** (2 / k), ry * Math.sign(z) * Math.abs(z) ** (2 / k)]; };
    const ps = [], ac = [0];
    for (let i = 0; i <= M; i++) { ps.push(pt(-Math.PI / 2 + (2 * Math.PI * i) / M)); if (i) ac.push(ac[i - 1] + Math.hypot(ps[i][0] - ps[i - 1][0], ps[i][1] - ps[i - 1][1])); }
    const out = [];
    for (let i = 0, j = 0; i < n; i++) { const alvo = (ac[M] * i) / n; while (ac[j] < alvo) j++; out.push(ps[j]); }
    return out;
  }
  /** Maior disco possível sem encostar nos vizinhos nem no centro. */
  function posicionar() {
    const r = document.getElementById('roda');
    if (!r) return;
    const f = [...r.querySelectorAll('.ficha')], n = f.length;
    r.classList.toggle('cheia-mesa', n > 9);
    const W = r.clientWidth, H = r.clientHeight, desk = W > 560;
    if (!n || !W) return;
    const leg = desk ? 25 : 20, sobra = desk ? 26 : 12, cw = desk ? 105 : 70, ch = desk ? 80 : 58;
    let d = desk ? 124 : 84, pos;
    for (; d > 30; d -= 1) {
      const larg = d + sobra, alt = d + leg;
      pos = oval(n, (W - larg) / 2 - 1, (H - alt) / 2 - 5, desk || n < 10 ? 2 : 2.5).map(([x, y]) => [W / 2 + x, H / 2 + y + 2]);
      const livre = pos.every((p, i) => !(Math.abs(p[0] - W / 2) < cw + d / 2 && Math.abs(p[1] - H / 2) < ch + alt / 2)
        && pos.every((q, j) => {
          if (j === i) return true;
          const dx = Math.abs(p[0] - q[0]), dy = q[1] - p[1]; // disco com disco, nome com nome e nome de p com disco de q
          if (Math.hypot(dx, dy) < d + 7 || (dx < larg + 2 && Math.abs(dy) < leg)) return false;
          const fx = Math.max(0, dx - larg / 2), fy = Math.max(0, Math.abs(dy - (d + leg) / 2) - leg / 2);
          return Math.hypot(fx, fy) >= d / 2 + 3;
        }));
      if (livre) break;
    }
    f.forEach((el, i) => { el.style.left = pos[i][0] + 'px'; el.style.top = pos[i][1] + 'px'; el.style.setProperty('--d', d + 'px'); el.style.setProperty('--w', d + sobra + 'px'); });
  }
  function listaHTML(s) {
    return `<div class="campo"><ul class="lista">${s.players.map((p) => {
      const t = estadoFicha(p), m = J.marcadoresDe(s, p);
      return `<li><button type="button" class="item ${p.alive ? '' : 'morto'} ${t.sel ? 'sel' : ''} ${t.fora ? 'fora' : ''}" ${at('ficha', { id: p.id })} ${t.escolhendo ? `aria-pressed="${t.sel}"` : ''}>${disco(p)}<span><b class="nome" style="white-space:normal">${p.seat}. ${e(p.name)}</b><small>${e(nomeP(p.roleId))}${temDuas(p) ? ` (acredita ser ${e(nomeP(p.apparentRoleId))})` : ''}</small>${m.length ? `<small>${m.map((x) => e(nomeMarca(x))).join(' • ')}</small>` : ''}${!p.alive && !p.lastTestimonyUsed ? '<small>Último Testemunho disponível</small>' : ''}</span></button>${s.phase === 'setup' ? `<button type="button" class="det" ${at('mover', { id: p.id, dir: -1 })} aria-label="Mover ${e(p.name)} para o assento anterior">Subir</button><button type="button" class="det" ${at('mover', { id: p.id, dir: 1 })} aria-label="Mover ${e(p.name)} para o próximo assento">Descer</button>` : `<button type="button" class="det" ${at('detalhe', { id: p.id })} aria-label="Detalhes de ${e(p.name)}">Detalhes</button>`}</li>`;
    }).join('') || '<li style="padding:20px">Nenhum jogador ainda.</li>'}</ul></div>`;
  }

  /* ───────────── painéis ───────────── */
  const acoes = (h) => `<div class="acoes">${h}</div>`;
  const cab = (id, titulo, sub) => `<h2 id="${id}" tabindex="-1">${titulo}</h2>${sub ? `<p class="nota">${sub}</p>` : ''}`;

  const nivel = { iniciante: 'Iniciante', intermediaria: 'Intermediária', avancada: 'Avançada', especialista: 'Especialista' };
  function cartaoSugestao(s) {
    const c = J.sugestao(s);
    if (!c) return `<div class="linha"><div><b>Composições sugeridas</b><p class="nota">Combinações prontas para 5 a 15 jogadores</p></div>${bt('Ver', 'abrirSugestoes')}</div>`;
    const f = J.faltamDaSugestao(s), x = J.foraDaSugestao(s);
    return `<div class="faixa pilha"><div class="linha" style="border:0;padding:0"><div><b>${c.nome}</b><p class="nota">${c.jogadores} jogadores • ${nivel[c.dificuldade]}</p></div>${bt('Trocar', 'abrirSugestoes')}</div>${f.length ? `<p>Faltam ${f.length}. Toque na ficha que a próxima pessoa recebeu:</p><div class="chips">${f.map((r) => `<button type="button" class="chip" ${at('adicionarPapel', { papel: r })}>${img(r)}${e(nomeP(r))}</button>`).join('')}</div>` : '<p>Todos os personagens desta composição estão na roda.</p>'}${x.length ? `<p>Fora da composição: <b>${x.map((p) => `${N(p.id)} (${nomeP(p.roleId)})`).join(', ')}</b></p>` : ''}</div>`;
  }
  function painelPreparo(s) {
    const v = J.validarPreparo(s), c = v.contagens, r = v.referencia, de = (k) => (r ? ` de ${r[k]}` : '');
    const cont = `<div class="cont">${[['Membros', c.membro, 'membros', 'membro'], ['Visitantes', c.visitante, 'visitantes', 'visitante'], ['Demônios', c.demonio, 'demonios', 'demonio'], ['Inimigo', c.inimigo, 'inimigo', 'inimigo']].map(([t, n, k, cat]) => `<div style="--c:${corCat[cat]}"><b>${n}</b>${t}${de(k) ? `<br>${de(k).slice(1)}` : ''}</div>`).join('')}</div>`;
    const item = (t, val, a, ok) => `<div class="linha"><div><b>${t}</b><p class="nota">${val}</p></div>${bt(ok ? 'Alterar' : 'Escolher', a, {}, ok ? '' : 'cheio')}</div>`;
    let cfg = '';
    if (s.players.length >= 5) {
      if (J.comPapel(s, 'profecia')) cfg += item('Falso positivo da Profecia', s.falsePositiveId ? N(s.falsePositiveId) : 'Uma pessoa do bem que sempre dará SIM', 'abrirFalsoPositivo', !!s.falsePositiveId);
      cfg += item('Blefes do Inimigo', s.enemyBluffs.length ? s.enemyBluffs.map(nomeP).join(', ') : 'Três identidades do bem ausentes', 'abrirBlefes', s.enemyBluffs.length === 3);
      if (J.usaFalsosAliados(s)) cfg += item('Falsos aliados do Perseguidor', s.fakeAllies.length ? s.fakeAllies.map((x) => N(x.playerId) + (x.roleId ? ` (${nomeP(x.roleId)})` : '')).join(', ') : 'Quem ele vai acreditar ser aliado', 'abrirAliados', s.fakeAllies.length === J.qtdFalsosAliados(s) && s.fakeAllies.every((x) => x.roleId));
      if (J.comPapel(s, 'perseguidor')) cfg += item('Blefes fictícios do Perseguidor', s.pursuerBluffs.length ? s.pursuerBluffs.map(nomeP).join(', ') : 'Opcional', 'abrirBlefesPers', true);
    }
    const msg = s.players.length >= 5 && v.erros.length ? `<ul class="faixa mal">${v.erros.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : '';
    const avs = v.avisos.length && s.players.length >= 5 ? `<ul class="faixa">${v.avisos.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : '';
    return `<div class="corpo pilha">${cab('foco', 'Monte a roda', proximoNome() ? 'Recolham e distribuam as fichas de novo. Ao adicionar, os nomes da última partida já vêm escritos, na mesma ordem.' : s.players.length < 5 ? 'Adicione as pessoas na ordem em que estão sentadas, com a ficha que cada uma recebeu.' : 'Toque em uma ficha para editar, mover ou remover.')}${J.sugestao(s) ? cartaoSugestao(s) + cont : cont + cartaoSugestao(s)}${cfg ? `<div>${cfg}</div>` : ''}${msg}${avs}${SALA() ? SALA().noPreparo() : ''}</div>
      ${acoes(`${bt('Adicionar jogador', 'abrirAdicionar', {}, v.pronto ? '' : 'cheio', s.players.length >= 15 ? 'disabled' : '')}${bt('Iniciar', 'abrirInicio', {}, v.pronto ? 'cheio' : '', v.pronto ? '' : 'disabled')}`)}`;
  }

  function resumoAtaque(s) {
    const r = s.attackResult; if (!r) return '';
    if (r.resultado === 'passou') return '<p class="faixa ok">O Inimigo não atacou nesta noite.</p>';
    const t = { morte: `${N(r.targetId)} morreu no ataque.`, milagre: `O ataque a ${N(r.targetId)} falhou: protegido pelo Milagre.`, fe: `O ataque a ${N(r.targetId)} falhou: Fé é imune.`, distraido: `O ataque a ${N(r.targetId)} falhou: o Inimigo está distraído.` }[r.resultado];
    return `<p class="faixa ${r.resultado === 'morte' ? 'mal' : 'ok'}">${t}${r.sucessao ? ' O Usurpador assumiu como novo Inimigo.' : ''}</p>`;
  }
  const chipsPapel = (lista, atual) => `<div class="chips">${lista.map((r) => `<button type="button" class="chip" aria-pressed="${atual === r}" ${at('respPapel', { papel: r })}>${img(r)}${e(nomeP(r))}</button>`).join('')}</div>`;
  const escolhidos = (dica) => (ui.sel.length ? `<p><b>${ui.sel.map(N).join(' e ')}</b></p>` : `<p class="nota">${dica}</p>`);

  function painelNoite(s) {
    const a = J.passoAtual(s), todos = J.passosDaNoite(s);
    if (!a) {
      const m = s.nightDeaths;
      return `<div class="corpo pilha">${cab('foco', 'A noite terminou')}${resumoAtaque(s)}<p>${m.length ? `Vítima desta noite: <b>${m.map(N).join(', ')}</b>.` : 'Ninguém morreu nesta noite.'}</p></div>${acoes(bt('Amanhecer', 'amanhecer', {}, 'cheio'))}`;
    }
    const p = P(a.playerId), r = a.roleId, esc = escolha();
    let corpo = '', pe = '', alerta = '';
    if (a.aparente) alerta = `É o Neófito e só acredita ter este poder. ${['alvo'].includes(a.tipo) ? 'Encene: a escolha não terá efeito.' : 'A resposta é sua: pode ser verdadeira ou falsa.'}`;
    else if (!a.ativo && a.tipo !== 'equipe' && a.tipo !== 'falsa_equipe' && a.tipo !== 'sucessao') alerta = a.tipo === 'livro' ? 'Está distraído: o acesso ao livro falha. Não mostre o livro.' : a.roleId === 'perseguidor' ? 'Está distraído. Mantenha a encenação.' : ['alvo', 'ataque'].includes(a.tipo) ? 'Está distraído: a ação falha. Deixe escolher e não avise.' : 'Está distraído: a resposta é sua e pode ser verdadeira ou falsa.';
    const concluir = (ok, txt) => bt(txt || 'Próxima ação', 'concluir', {}, 'cheio', ok ? '' : 'disabled');
    const passar = () => (J.podePassar(a) && !ui.sel.length ? bt('Passar a vez', 'passar') : '');
    const cel = noCelular(a.playerId);
    const mostrar = (ok) => bt(cel ? 'Enviar' : 'Mostrar', 'mostrarPasso', {}, '', ok ? '' : 'disabled');

    if (a.tipo === 'equipe' || a.tipo === 'sucessao') {
      const al = aliados(s, p);
      corpo = `<p>${al.length ? `Aliados: <b>${al.map((x) => `${N(x.id)} (${nomeP(x.roleId)})`).join(', ')}</b>` : 'Não há outros aliados do mal.'}</p>`;
      if (r === 'inimigo') corpo += `<p>Blefes: <b>${s.enemyBluffs.map(nomeP).join(', ')}</b></p>`;
      const pers = J.comPapel(s, 'perseguidor');
      if (r === 'inimigo' && pers && pers.alive) corpo += `<p>Perseguidor: <b>${N(pers.id)}</b></p>`;
      pe = (cel ? '' : mostrar(true)) + concluir(true);
    } else if (a.tipo === 'falsa_equipe') {
      corpo = `<p>${s.fakeAllies.length ? `Falsos aliados: <b>${s.fakeAllies.map((x) => N(x.playerId) + (x.roleId ? ` (${nomeP(x.roleId)})` : '')).join(', ')}</b>` : 'Sem falsos aliados nesta mesa.'}</p>${s.pursuerBluffs.length ? `<p>Blefes fictícios: <b>${s.pursuerBluffs.map(nomeP).join(', ')}</b></p>` : ''}`;
      pe = (cel ? '' : mostrar(true)) + concluir(true);
    } else if (a.tipo === 'alvo') {
      corpo = escolhidos(esc.dica); pe = passar() + concluir(ui.sel.length === 1, 'Confirmar');
    } else if (a.tipo === 'ataque') {
      const pg = J.comPapel(s, 'perseguidor');
      if (pg && pg.alive && !s.pursuerTargetId) corpo += '<p class="faixa">O Perseguidor não escolheu ninguém. Informe o Inimigo.</p>';
      if (s.pursuerTargetId) corpo += `<p class="faixa">O Perseguidor escolheu <b>${N(s.pursuerTargetId)}</b>. Informe o Inimigo antes do ataque. ${cel ? '' : `<button type="button" class="chip" style="margin-top:8px" ${at('mostrarAlvoPers')}>Mostrar ao Inimigo</button>`}</p>`;
      const marcado = s.enemyTargetId;
      if (marcado && (!ui.sel.length || ui.sel[0] === marcado)) {
        corpo += `<p>Alvo marcado: <b>${N(marcado)}</b></p><p class="nota">Para trocar, toque em outra ficha. A morte só acontece ao resolver.</p>`; pe = bt('Resolver ataque', 'concluir', {}, 'mal');
      } else { corpo += escolhidos(esc.dica); pe = passar() + bt('Marcar alvo', 'marcarAlvo', {}, 'cheio', ui.sel.length ? '' : 'disabled'); }
    } else if (a.tipo === 'livro') {
      corpo = a.ativo ? '<p>O jogador verá o livro completo, sem poder mexer em nada.</p>' : '';
      pe = (cel ? '' : bt('Abrir livro', 'abrirLivro', {}, '', a.ativo ? '' : 'disabled')) + concluir(true);
    } else if (a.tipo === 'dupla') {
      const op = J.opcoesVerdadeiras(s, r), livre = !a.ativo || (r !== 'escriba' && !op.length), aus = ui.resp && ui.resp.ausente;
      const papeis = livre ? J.PERSONAGENS.filter((x) => x.categoria === J.CATEGORIA_REVELADA[r]).map((x) => x.id) : op.map((x) => x.roleId);
      if (livre && a.ativo) alerta = `Não há ${r === 'sabedoria' ? 'Demônio auxiliar' : 'Membro'} verdadeiro em jogo. A informação é manual.`;
      if (r === 'escriba' && (livre || !op.length)) corpo += `<button type="button" class="chip" aria-pressed="${!!aus}" ${at('respAusente')}>Não há Visitantes</button>`;
      if (papeis.length) corpo += `<p><b>1. Personagem revelado</b></p>${chipsPapel(papeis, ui.resp && ui.resp.role)}`;
      if (papeis.length && !aus) corpo += `<p><b>2. Dois nomes</b></p>${escolhidos(esc ? esc.dica : '')}${!livre && ui.resp && ui.resp.role ? `<p class="nota">Um deles precisa ser ${N(op.find((x) => x.roleId === ui.resp.role).id)}.</p>` : ''}`;
      const ok = aus || (ui.resp && ui.resp.role && ui.sel.length === 2); pe = mostrar(ok) + concluir(ok);
    } else if (a.tipo === 'numero') {
      const certo = J.discernmentResult(s, p.id), viz = J.vizinhosVivos(s, p.id);
      corpo = `<p>${viz.map((x) => `<b>${N(x.id)}</b> parece ${alin[J.perceivedAlignment(s, x)]}`).join(' e ')}.</p>`;
      if (a.ativo) { ui.resp = certo; corpo += `<p>Resposta: <b>${certo}</b></p>`; } else corpo += `<div class="chips">${[0, 1, 2].map((n) => `<button type="button" class="chip" aria-pressed="${ui.resp === n}" ${at('respNum', { n })}>${n}${n === certo ? ' (verdadeiro)' : ''}</button>`).join('')}</div>`;
      const ok = ui.resp !== null; pe = mostrar(ok) + concluir(ok);
    } else if (a.tipo === 'simnao') {
      corpo = escolhidos(esc.dica);
      if (ui.sel.length === 2) {
        const certo = J.prophecyResult(s, ui.sel[0], ui.sel[1]);
        if (a.ativo) { ui.resp = certo; corpo += `<p>Resposta: <b>${certo ? 'SIM' : 'NÃO'}</b></p>`; } else corpo += simNao(['SIM', 'NÃO'], certo);
      } else ui.resp = null;
      const ok = ui.sel.length === 2 && ui.resp !== null; pe = (passar() || mostrar(ok)) + concluir(ok);
    } else if (a.tipo === 'papel') {
      corpo = escolhidos(esc.dica);
      if (ui.sel.length) {
        const certo = J.papelVerdadeiro(P(ui.sel[0]));
        if (a.ativo) { ui.resp = certo; corpo += `<p>Personagem verdadeiro: <b>${nomeP(certo)}</b></p>`; } else corpo += `<p class="nota">Verdadeiro: ${nomeP(certo)}</p>${chipsPapel(J.PERSONAGENS.map((x) => x.id), ui.resp)}`;
      } else ui.resp = null;
      const ok = !!ui.sel.length && !!ui.resp; pe = (passar() || mostrar(ok)) + concluir(ok);
    } else if (a.tipo === 'executado') {
      const x = s.lastExecution, certo = x ? x.roleAtDeath : 'ninguem';
      corpo = `<p>${x ? `Executado ontem: <b>${N(x.playerId)}</b>, ${nomeP(x.roleAtDeath)}` : 'Ninguém foi executado ontem.'}</p>`;
      if (a.ativo) ui.resp = certo; else corpo += `<button type="button" class="chip" aria-pressed="${ui.resp === 'ninguem'}" ${at('respPapel', { papel: 'ninguem' })}>Não houve execução</button>${chipsPapel(J.PERSONAGENS.map((q) => q.id), ui.resp)}`;
      pe = mostrar(!!ui.resp) + concluir(!!ui.resp);
    }
    const instr = T.instrucao[a.tipo] || T.instrucao[r], k = todos.findIndex((x) => x.id === a.id) + 1;
    const tit = a.tipo === 'sucessao' ? 'Novo Inimigo' : a.tipo === 'falsa_equipe' ? 'Perseguidor' : nomeP(r);
    return `<div class="corpo pilha"><div class="quem">${img(a.tipo === 'falsa_equipe' ? 'perseguidor' : r)}<div><span class="passo">Passo ${k} de ${todos.length}${a.tipo === 'equipe' ? ' • equipe do mal' : ''}</span><h2 id="foco" tabindex="-1">${tit}</h2><b>${N(p.id)}</b></div></div>
      ${alerta ? `<p class="faixa mal">${alerta}</p>` : ''}${ui.sel.length || s.enemyTargetId ? '' : `<p>${instr}</p>`}${corpo}${cel ? SALA().noPasso(a) : ''}${resumoAtaque(s)}</div>${acoes(pe)}`;
  }
  const simNao = (t, certo) => `<div class="chips">${[true, false].map((v) => `<button type="button" class="chip" aria-pressed="${ui.resp === v}" ${at('respBool', { v })}>${v ? t[0] : t[1]}${v === certo ? ' (verdadeiro)' : ''}</button>`).join('')}</div>`;
  const aliados = (s, p) => J.vivos(s).filter((x) => x.id !== p.id && J.realAlignment(x) === 'evil');

  function resultadoDia(s) {
    const r = s.dayResult; if (!r) return '';
    if (r.tipo === 'inocente') return `O Inocente ativou seu poder: <b>${N(r.playerId)}</b> foi executado na hora, e o dia terminou.`;
    if (r.tipo === 'execucao') return `<b>${N(r.playerId)}</b> foi executado com ${r.total} votos.`;
    return r.tipo === 'empate' ? `Empate em ${r.total} votos entre ${r.empatados.map(N).join(' e ')}. Ninguém foi executado.` : 'Nenhuma votação alcançou o mínimo. Ninguém foi executado.';
  }
  const avisoSucessao = (s) => (s.successionNoticeId ? `<p class="faixa mal">Em segredo: <b>${N(s.successionNoticeId)}</b>, o Usurpador, agora é o Inimigo. O aviso abre a próxima noite.</p>` : '');
  function painelDia(s) {
    const pend = s.pendingNomination;
    if (s.dayClosed) return `<div class="corpo pilha">${cab('foco', 'O dia terminou')}<p>${resultadoDia(s)}</p>${avisoSucessao(s)}<p class="nota">Anuncie sem revelar o personagem.</p>${bt('Mostrar anúncio', 'anuncioDia')}</div>${acoes(bt('Anoitecer', 'anoitecer', {}, 'cheio'))}`;
    if (ui.modo === 'indicar') {
      const [a, b] = ui.sel;
      return `<div class="corpo pilha">${cab('foco', a ? 'Quem foi indicado?' : 'Quem indica?', escolha().dica + ' na roda.')}<p>${a ? `<b>${N(a)}</b> indica ${b ? `<b>${N(b)}</b>` : '…'}` : ''}</p>${a && !b ? '<p class="nota">Para autoindicação, toque na mesma pessoa.</p>' : ''}</div>${acoes(bt('Cancelar', 'cancelarModo') + bt('Confirmar indicação', 'indicar', {}, 'cheio', b ? '' : 'disabled'))}`;
    }
    if (ui.modo === 'anjo') return `<div class="corpo pilha">${cab('foco', 'Tentativa do Anjo', 'Escolha pública. A tentativa se gasta de qualquer forma.')}${escolhidos('Toque em quem o Anjo escolheu.')}</div>${acoes(bt('Cancelar', 'cancelarModo') + bt('Confirmar tentativa', 'anjo', {}, 'mal', ui.sel.length ? '' : 'disabled'))}`;
    const poderes = ['interpretar', 'anjo'].map((r) => [r, J.poderDeDia(s, r)]).filter(([, d]) => d && d.disponivel)
      .map(([r, d]) => `<div class="linha"><div class="quem" style="gap:8px"><img src="${J.papel[r].imagem}" alt="" style="width:44px;height:44px"><div><b>${nomeP(r)}</b><p class="nota">${N(d.player.id)}${d.aparente ? ' • Neófito, sem efeito' : d.ativo ? '' : ' • distraído'}</p></div></div>${bt('Usar', r === 'anjo' ? 'modoAnjo' : 'abrirInterpretar')}</div>`).join('');
    if (pend) {
      const quem = `<b>${N(pend.byId)}</b> indicou <b>${N(pend.targetId)}</b>`;
      if (!pend.voting) return `<div class="corpo pilha">${cab('foco', 'Indicação e defesa')}<p>${quem}.</p><p class="nota">Quem indicou explica a suspeita. Quem foi indicado pode se defender.</p>${SALA() ? SALA().antesDoRelogio() : ''}${poderes}</div>${acoes(bt(SALA() ? 'Iniciar o relógio' : 'Abrir votação', 'abrirVotacao', {}, 'cheio'))}`;
      const r = contagem(s), ced = cedulas(s), preso = J.voteDoServo(s), correndo = SALA() && SALA().relogioCorrendo();
      return `<div class="corpo pilha">${cab('foco', 'Votação', quem)}<div class="placar" aria-live="polite">${placarHTML(r)}</div>${SALA() ? SALA().noRelogio() : ''}
        ${preso && preso.semAlvo ? '<p class="faixa mal">O Servo está ativo, mas ninguém está marcado como seguido. Use Mais, Corrigir, antes de confirmar.</p>' : ''}
        <div class="votos">${ced.map((c) => `<button type="button" class="voto" aria-pressed="${c.sim}" ${c.pode ? '' : 'disabled'} ${at('votar', { id: c.id })}>${cedulaHTML(c)}</button>`).join('')}</div>${poderes}</div>
        ${acoes(bt('Limpar', 'limparVotos', {}, '', r.total && !correndo ? '' : 'disabled') + bt('Confirmar votação', 'confirmarVotacao', {}, 'cheio', correndo ? 'disabled' : ''))}`;
    }
    const d = J.situacaoDoDia(s), podeInd = J.vivos(s).some((p) => !s.nominatedBy.includes(p.id)) && J.vivos(s).some((p) => !s.nominatedTo.includes(p.id));
    const votos = s.dayNominations.map((v) => `<div class="linha"><div><b>${N(v.targetId)}: ${v.total} ${v.total === 1 ? 'voto' : 'votos'}</b><p class="nota">Indicado por ${N(v.byId)} • mínimo ${v.threshold}${v.voters.length ? `<br>SIM: ${v.voters.map((x) => N(x) + (v.testimonies.includes(x) ? ' (carta)' : '')).join(', ')}` : ''}</p></div><span class="nota">${v.discarded ? 'Descartada' : v.valid ? 'Válida' : 'Inválida'}</span></div>`).join('');
    return `<div class="corpo pilha">${cab('foco', 'Discussão e indicações')}<div class="linha"><p>${s.nightDeaths.length ? `Morreu esta noite: <b>${s.nightDeaths.map(N).join(', ')}</b>` : 'Ninguém morreu nesta noite.'}</p>${bt('Anunciar', 'anuncioNoite')}</div>${avisoSucessao(s)}${poderes}${votos}${votos ? `<p class="faixa ${d.tipo === 'execucao' ? 'mal' : ''}">${d.tipo === 'execucao' ? `Se o dia acabar agora, <b>${N(d.playerId)}</b> será executado.` : d.tipo === 'empate' ? `Empate em ${d.total}. Por enquanto, ninguém será executado.` : 'Por enquanto, ninguém será executado.'}</p>` : ''}</div>
      ${acoes(bt('Encerrar dia', 'abrirFimDia') + bt('Indicar', 'modoIndicar', {}, 'cheio', podeInd ? '' : 'disabled'))}`;
  }
  function quadroFinal(s) { const v = T.vitoria[s.winner]; return `<div class="final ${s.winner}"><h2 id="foco" tabindex="-1">${v.equipe}</h2><p>${v.frase}</p></div><p>${T.vitoria.motivo[s.winReason]}${s.winPlayerId ? ` <b>${N(s.winPlayerId)}</b>.` : ''}</p>`; }
  const painelFim = (s) => `<div class="corpo pilha">${quadroFinal(s)}<div class="fila">${bt('Mostrar resultado', 'mostrarResultado')}${bt('Revelar personagens', 'abrirRevelacao')}</div><h3>Querem jogar de novo?</h3></div>${acoes(bt('Desfazer', 'desfazer') + bt('Jogar de novo', 'deNovo', {}, 'cheio'))}`;

  function painel(s) {
    if (s.inconsistency) return `<div class="corpo pilha">${cab('foco', 'Estado incoerente')}<p class="faixa mal">${e(s.inconsistency)}</p></div>${acoes(bt('Desfazer', 'desfazer') + bt('Corrigir', 'abrirCorrecao', {}, 'cheio'))}`;
    return { setup: painelPreparo, night: painelNoite, day: painelDia, finished: painelFim }[s.phase](s);
  }

  /* ───────────── folhas (bottom sheet no celular, lateral no desktop) ───────────── */
  const grade = (ids, sel, a, des) => `<div class="grade">${ids.map((r) => `<button type="button" aria-pressed="${sel.includes(r)}" ${des && des(r) ? 'disabled' : ''} ${at(a, { papel: r })}>${img(r)}${e(nomeP(r))}${J.papel[r].minJogadores > 5 ? ' (7+)' : ''}</button>`).join('')}</div>`;
  const porCat = [['Membros', 'membro', ['membro']], ['Visitantes', 'visitante', ['visitante']], ['Mal', 'demonio', ['demonio', 'inimigo']]];
  const gradeCats = (sel, a, des) => porCat.map(([t, c, cs]) => `<section class="pilha"><h3 class="cat" style="--c:${corCat[c]}">${t}</h3>${grade(J.PERSONAGENS.filter((r) => cs.includes(r.categoria)).map((r) => r.id), sel, a, des)}</section>`).join('');

  function seletorPapel(f) {
    const s = S(), outros = s.players.filter((p) => p.id !== f.id), usado = (r) => outros.some((p) => p.roleId === r || (p.roleId === 'neofito' && p.apparentRoleId === r));
    const jaNeo = outros.some((p) => p.roleId === 'neofito'), jaPers = outros.some((p) => p.roleId === 'perseguidor');
    if (!f.roleId) {
      const falta = s.phase === 'setup' ? J.faltamDaSugestao(s) : [];
      return (falta.length ? `<section class="pilha"><h3 class="cat" style="--c:#222">Faltam em ${J.sugestao(s).nome}</h3>${grade(falta, [], 'escolherPapel', usado)}</section>` : '') + gradeCats([], 'escolherPapel', usado);
    }
    let h = temDuas(f) ? `<div class="duas"><figure>${img(f.apparentRoleId)}Acredita ser<br><b>${nomeP(f.apparentRoleId)}</b></figure><figure>${img(f.roleId)}Na verdade é<br><b>${nomeP(f.roleId)}</b></figure></div>` : `<div class="quem">${img(f.roleId)}<div><h3>${nomeP(f.roleId)}</h3><p class="nota">${e(J.papel[f.roleId].resumo)}</p></div></div>`;
    h += `<p><button type="button" class="chip" ${at('trocarPapel')}>Trocar personagem</button></p>`;
    const ap = f.apparentRoleId || f.roleId;
    if (J.papel[ap].categoria === 'membro' && (!jaNeo)) h += `<label class="caixa"><input type="checkbox" ${at('ehNeofito')} ${f.roleId === 'neofito' ? 'checked' : ''}> Na verdade é o Neófito</label>`;
    if (ap === 'inimigo' && !jaPers) h += `<label class="caixa"><input type="checkbox" ${at('ehPerseguidor')} ${f.roleId === 'perseguidor' ? 'checked' : ''}> Na verdade é o Perseguidor</label>`;
    if (f.roleId === 'neofito' && !f.apparentRoleId) h += `<h3>Qual Membro ele acredita ser?</h3>${grade(J.aparenciasDisponiveis(s, f.id), [], 'escolherAparencia')}`;
    return h;
  }
  const completo = (f) => f.roleId && (f.roleId !== 'neofito' || f.apparentRoleId);

  const FOLHAS = {
    adicionar(f, s) { return { t: `Assento ${s.players.length + 1}`, h: seletorPapel(f) + (completo(f) ? `<label class="campo-t">Nome do jogador<input type="text" id="nome" maxlength="40" autocomplete="off" enterkeyhint="done" value="${e(ui.campos.nome)}"></label>` : ''), pe: completo(f) ? bt('Adicionar', 'adicionar', {}, 'cheio') : '' }; },
    editar(f) {
      return { t: e(P(f.id).name), h: `<label class="campo-t">Nome do jogador<input type="text" id="nome" maxlength="40" autocomplete="off" value="${e(ui.campos.nome)}"></label>${seletorPapel(f)}<div class="fila">${bt('Mover para trás', 'mover', { id: f.id, dir: -1 })}${bt('Mover para a frente', 'mover', { id: f.id, dir: 1 })}</div><p class="nota">Assento ${P(f.id).seat}. A roda segue no sentido horário.</p>${bt('Remover da roda', 'remover', { id: f.id })}`, pe: bt('Salvar', 'salvarEdicao', {}, 'cheio', completo(f) ? '' : 'disabled') };
    },
    sugestoes(f, s) {
      const ns = [...new Set(J.COMPOSICOES.map((c) => c.jogadores))];
      return { t: 'Composições sugeridas', h: `<p>Quantas pessoas vão jogar, sem contar o narrador?</p><div class="chips">${ns.map((n) => `<button type="button" class="chip" aria-pressed="${f.n === n}" ${at('sugestoesN', { n })}>${n}</button>`).join('')}</div>${J.COMPOSICOES.filter((c) => c.jogadores === f.n).map((c) => `<article class="pilha" style="border-top:2px solid var(--ouro);padding-top:12px"><div><h3>${c.nome}</h3><p class="nota">${nivel[c.dificuldade]} • cerca de ${c.noites} noites</p></div><p>${c.descricao}</p><div class="cartela">${c.papeis.map((r) => `<figure>${img(r)}${e(nomeP(r))}</figure>`).join('')}</div>${s.suggestionId === c.id ? bt('Deixar de usar', 'usarSugestao', { id: '' }) : bt('Usar esta composição', 'usarSugestao', { id: c.id }, 'cheio')}</article>`).join('')}<p class="nota">A duração vem de partidas simuladas e serve só de guia. Você continua registrando cada pessoa à mão.</p>` };
    },
    falsoPositivo(f, s) { return { t: 'Falso positivo da Profecia', h: `<p>Escolha uma pessoa realmente do bem. A Profecia receberá SIM sempre que a investigar, até o fim da partida. Pode ser a própria Profecia.</p><div class="chips">${s.players.filter((p) => J.realAlignment(p) === 'good').map((p) => `<button type="button" class="chip" aria-pressed="${s.falsePositiveId === p.id}" ${at('falsoPositivo', { id: p.id })}>${img(p.roleId)}${N(p.id)}</button>`).join('')}</div>` }; },
    blefes(f, s) { return { t: 'Blefes do Inimigo', h: `<p>Escolha três identidades do bem que não estão em jogo. Escolhidas: <b>${s.enemyBluffs.length} de 3</b>.</p>${grade(J.blefesDisponiveis(s), s.enemyBluffs, 'blefe', (r) => s.enemyBluffs.length === 3 && !s.enemyBluffs.includes(r))}`, pe: bt('Pronto', 'fechar', {}, 'cheio') }; },
    blefesPers(f, s) { return { t: 'Blefes do Perseguidor', h: `<p>Opcional: três blefes fictícios. Evite personagens em jogo para não entregar informação. Escolhidos: <b>${s.pursuerBluffs.length}</b>.</p>${grade(J.PERSONAGENS.filter((r) => r.alinhamentoReal === 'bem').map((r) => r.id), s.pursuerBluffs, 'blefePers', (r) => s.pursuerBluffs.length === 3 && !s.pursuerBluffs.includes(r))}`, pe: bt('Pronto', 'fechar', {}, 'cheio') }; },
    aliados(f, s) {
      const pers = J.comPapel(s, 'perseguidor'), q = J.qtdFalsosAliados(s), dem = J.PERSONAGENS.filter((r) => r.categoria === 'demonio');
      return { t: 'Falsos aliados', h: `<p>Quem o Perseguidor vai acreditar ser aliado, e com qual personagem. Esta mesa pede <b>${q}</b>. Escolhidos: <b>${s.fakeAllies.length}</b>.</p>${s.players.filter((p) => p.id !== pers.id).map((p) => {
        const x = s.fakeAllies.find((y) => y.playerId === p.id);
        return `<div class="linha"><label class="caixa" style="flex:1"><input type="checkbox" ${at('aliado', { id: p.id })} ${x ? 'checked' : s.fakeAllies.length >= q ? 'disabled' : ''}><span>${N(p.id)}${J.realAlignment(p) === 'evil' ? '<br><span class="nota">realmente do mal</span>' : ''}</span></label>${x ? `<select style="width:170px;margin:0" aria-label="Personagem fictício de ${e(p.name)}" ${at('aliadoPapel', { id: p.id })}><option value="">Personagem</option>${dem.map((r) => `<option value="${r.id}" ${x.roleId === r.id ? 'selected' : ''}>${r.nome}</option>`).join('')}</select>` : ''}</div>`;
      }).join('')}`, pe: bt('Pronto', 'fechar', {}, 'cheio') };
    },
    inicio(f, s) {
      const v = J.validarPreparo(s);
      return { t: 'Começar a partida', h: `<p>Depois de começar, a ordem da roda fica travada. Confira os assentos:</p><p><b>${s.players.map((p) => `${p.seat}. ${e(p.name)}`).join(' • ')}</b></p>${v.avisos.length ? `<ul class="faixa">${v.avisos.map((x) => `<li>${e(x)}</li>`).join('')}</ul>` : ''}<p class="nota">Leia o prólogo para a mesa antes da primeira noite.</p>`, pe: bt('Ler prólogo', 'prologo') + bt(v.personalizada ? 'Aceitar e começar' : 'Começar a noite 1', 'iniciar', {}, 'cheio') };
    },
    jogador(f, s) {
      const p = P(f.id), m = J.marcadoresDe(s, p), q = J.papel[p.roleId], esc = escolha(), preso = J.voteDoServo(s);
      let h = temDuas(p) ? `<div class="duas"><figure>${img(p.apparentRoleId)}Acredita ser<br><b>${nomeP(p.apparentRoleId)}</b></figure><figure>${img(p.roleId)}Na verdade é<br><b>${nomeP(p.roleId)}</b></figure></div>` : `<div class="quem">${img(p.roleId)}<div><h3>${q.nome}</h3><p class="nota">${rotulo[q.categoria]} • ${T.momento[q.momento]}</p></div></div>`;
      h += `<p>${e(q.poder)}</p>`;
      if (p.initialRoleId !== p.roleId) h += `<p class="nota">Começou a partida como ${nomeP(p.initialRoleId)}.</p>`;
      if (p.alive) h += `<p>Equipe real: <b>${alin[J.realAlignment(p)]}</b>. Nas investigações parece <b>${alin[J.perceivedAlignment(s, p)]}</b>. Poder <b>${p.roleId === 'neofito' ? 'inexistente' : J.powerActive(s, p) ? 'ativo' : 'desativado'}</b>.</p>`;
      else h += `<p class="faixa">${T.causa[p.death.cause]}, ${p.death.phase === 'night' ? 'noite' : 'dia'} ${p.death.round}. Personagem na morte: <b>${nomeP(p.death.roleAtDeath)}</b>.<br>Último Testemunho: <b>${p.lastTestimonyUsed ? 'já usado' : 'disponível'}</b>.</p>`;
      if (preso && preso.servoId === p.id && preso.seguidoId) h += `<p>Segue os votos de <b>${N(preso.seguidoId)}</b>.</p>`;
      if (m.length) h += `<div>${m.map((x) => `<div class="mk"><img src="${marcador[x].imagem}" alt=""><div><b>${nomeMarca(x)}</b><span class="nota">${T.marcador[x]}</span></div></div>`).join('')}</div>`;
      const ac = [];
      if (s.phase !== 'finished' && !s.inconsistency) {
        if (esc && esc.pode(p) && s.phase === 'night') ac.push(bt('Escolher neste passo', 'escolherDaqui', { id: p.id }, 'cheio'));
        if (s.phase === 'day' && !s.dayClosed && !s.pendingNomination && p.alive) { ac.push(bt('Faz uma indicação', 'indicaDaqui', { id: p.id }, '', s.nominatedBy.includes(p.id) ? 'disabled' : '')); }
        if (votando()) { const c = cedulas(s).find((x) => x.id === p.id); if (c.pode) ac.push(bt(c.tipo === 'testemunho' ? (c.sim ? 'Retirar a carta' : 'Usar Último Testemunho') : (c.sim ? 'Retirar voto' : 'Votar SIM'), 'votarDaqui', { id: p.id }, 'cheio')); }
        else if (!p.alive && !p.lastTestimonyUsed && s.phase === 'day') h += '<p class="nota">Para usar a carta, abra uma votação e marque o nome desta pessoa.</p>';
      }
      ac.push(bt('Corrigir', 'abrirCorrecao', { id: p.id }));
      return { t: `${p.seat}. ${e(p.name)}`, h: h + `<div class="fila">${ac.join('')}</div>` };
    },
    fimDia(f, s) {
      const d = J.situacaoDoDia(s);
      return { t: 'Encerrar o dia', h: `<p>${d.tipo === 'execucao' ? `<b>${N(d.playerId)}</b> será executado, com ${d.total} votos.` : d.tipo === 'empate' ? `Empate em ${d.total} votos entre ${d.empatados.map(N).join(' e ')}. Ninguém será executado.` : 'Nenhuma votação válida. Ninguém será executado.'}</p>`, pe: bt('Voltar', 'fechar') + bt(d.tipo === 'execucao' ? 'Executar' : 'Encerrar dia', 'encerrarDia', {}, d.tipo === 'execucao' ? 'mal' : 'cheio') };
    },
    cartas(f, s) { const r = J.contarVotos(s); return { t: 'Último Testemunho', h: `${r.testemunhos.map((id) => `<p>“Foi encontrada uma carta de <b>${N(id)}</b> acusando <b>${N(s.pendingNomination.targetId)}</b>.”</p>`).join('')}<p class="nota">Ao confirmar, ${r.testemunhos.length > 1 ? 'estes votos especiais se gastam' : 'este voto especial se gasta'} até o fim da partida.</p>`, pe: bt('Voltar', 'fechar') + bt('Confirmar votação', 'confirmarVotacao', { ok: 1 }, 'cheio') }; },
    interpretar(f, s) {
      const d = J.poderDeDia(s, 'interpretar'), q = f.q || {}, jog = (v, id, lb, lista) => `<label class="campo-t">${lb}<select id="${id}" ${at('consulta', { campo: v })}><option value="">Escolha</option>${lista.map(([a, b]) => `<option value="${e(a)}" ${q[v] === a ? 'selected' : ''}>${e(b)}</option>`).join('')}</select></label>`;
      const todos = s.players.map((p) => [p.id, `${p.seat}. ${p.name}`]);
      const val = { alinhamento: [['good', 'do bem'], ['evil', 'do mal']], papel: J.PERSONAGENS.map((r) => [r.id, r.nome]), vivo: [['sim', 'vivo'], ['nao', 'morto']]}[q.tipo];
      let certo = null; if (q.sobreId && q.tipo && q.valor) certo = J.verificarAfirmacao(s, q);
      const livre = !d.ativo;
      return { t: 'Interpretar Línguas', h: `<p><b>${N(d.player.id)}</b> traz, em particular, uma afirmação objetiva de outro jogador. A frase fala de <b>uma pessoa só</b>.</p>${d.aparente ? '<p class="faixa mal">É o Neófito. A resposta é sua: pode ser verdadeira ou falsa.</p>' : livre ? '<p class="faixa mal">Está distraído. A resposta pode ser verdadeira ou falsa, e a tentativa se gasta.</p>' : ''}
        <label class="campo-t">Frase (opcional, não fica guardada)<input type="text" id="frase" maxlength="140" autocomplete="off" value="${e(ui.campos.frase)}"></label>
        ${jog('sobreId', 'q1', 'De quem a frase fala', todos)}
        <details ${q.tipo ? 'open' : ''}><summary style="min-height:44px;font-weight:700;padding-top:10px">Conferir com o grimório</summary><div class="pilha">${jog('tipo', 'q2', 'A frase diz que', [['alinhamento', 'é do bem ou do mal'], ['papel', 'é um personagem'], ['vivo', 'está vivo ou morto']])}${val ? jog('valor', 'q3', 'Valor', val) : ''}${certo === null ? '' : `<p class="faixa ok">Pela verdade real, isso é <b>${certo ? 'VERDADEIRO' : 'FALSO'}</b>.</p>`}</div></details>
        <p><b>Resposta ao jogador</b></p>${simNao(['VERDADEIRO', 'FALSO'], certo)}<p class="nota">Se a frase citar mais de uma pessoa ou não puder ser verificada, volte e peça outra. A tentativa não se gasta.</p>`, pe: bt('Voltar', 'fechar') + bt('Gastar e mostrar', 'interpretar', {}, 'cheio', typeof ui.resp === 'boolean' && q.sobreId ? '' : 'disabled') };
    },
    corrigir(f, s) {
      const p = f.id && s.players.find((x) => x.id === f.id);
      let h = `<p>Use só para consertar um engano. A vitória é conferida de novo, e dá para desfazer.</p><label class="campo-t">Motivo da correção<input type="text" id="motivo" maxlength="80" autocomplete="off" value="${e(ui.campos.motivo)}"></label><label class="campo-t">Jogador<select id="cj" ${at('corrigirQuem')}><option value="">Escolha</option>${s.players.map((x) => `<option value="${x.id}" ${f.id === x.id ? 'selected' : ''}>${x.seat}. ${e(x.name)}</option>`).join('')}</select></label>`;
      if (p && f.trocar) h += `<h3>Novo personagem real</h3>${seletorPapel(f)}${completo(f) ? bt('Aplicar personagem', 'corrigirPapel', {}, 'cheio') : ''}`;
      else if (p) {
        const tem = J.marcadoresDe(s, p);
        h += `<div class="fila">${p.alive ? bt('Marcar como morto', 'corrigir', { tipo: 'matar' }, 'mal') : bt('Reviver', 'corrigir', { tipo: 'reviver' }, 'cheio')}${p.alive ? '' : bt(p.lastTestimonyUsed ? 'Devolver a carta' : 'Marcar carta como usada', 'corrigir', { tipo: 'testemunho' })}${bt(p.usedPower ? 'Devolver o uso do poder' : 'Marcar poder como usado', 'corrigir', { tipo: 'poder' })}${bt('Trocar personagem', 'corrigirTrocar')}${bt('Assento anterior', 'corrigir', { tipo: 'assento', direcao: -1 })}${bt('Próximo assento', 'corrigir', { tipo: 'assento', direcao: 1 })}</div><h3>Marcadores</h3><div class="chips">${Object.keys(J.MARCAS).map((m) => `<button type="button" class="chip" aria-pressed="${tem.includes(m)}" ${at('corrigir', { tipo: 'marca', marca: m })}><img src="${marcador[m].imagem}" alt="">${e(nomeMarca(m))}</button>`).join('')}</div>
        <label class="campo-t">Nome<input type="text" id="cnome" maxlength="40" autocomplete="off" value="${e(ui.campos.cnome ?? p.name)}"></label>${bt('Salvar nome', 'corrigirNome')}`;
      }
      return { t: 'Corrigir a partida', h };
    },
    mais(f, s) {
      return { t: 'Mais opções', h: `<div class="pilha">${SALA() ? bt(`Ver a sala ${SALA().codigo()}`, 'salaInfo') : ''}${s.phase === 'night' ? bt('Ver roteiro desta noite', 'abrirRoteiro') : ''}${bt(ui.zoom ? 'Reduzir a roda' : 'Ampliar a roda', 'zoom')}${bt('Ler prólogo', 'prologo')}${s.phase === 'setup' ? '' : bt('Corrigir a partida', 'abrirCorrecao')}${bt(SALA() ? 'Encerrar e voltar para a sala' : 'Encerrar e apagar partida', 'abrirNova', {}, 'mal')}</div><p class="nota">A partida fica só nesta aba. Quem tiver acesso ao aparelho pode vê-la: oculte o grimório ao largá-lo.</p>` };
    },
    roteiro(f, s) { return { t: `Roteiro da ${faseTxt(s).toLowerCase()}`, h: `<ol class="num">${J.passosDaNoite(s).map((a) => `<li class="${a.feito ? 'feito' : ''}"><b>${a.tipo === 'sucessao' ? 'Novo Inimigo' : nomeP(a.roleId)}${a.tipo === 'equipe' ? ' (equipe do mal)' : ''}</b>${N(a.playerId)}${a.aparente ? ' • Neófito' : ''}${a.feito ? ' • feito' : ''}</li>`).join('')}</ol>` }; },
    nova() { return { t: 'Encerrar partida', h: '<p>Todos os dados desta partida serão apagados, inclusive o que permite desfazer. Nada fica guardado.</p>', pe: bt('Voltar', 'fechar') + bt('Apagar tudo', 'apagar', {}, 'mal') }; },
    vitoria(f, s) { return { t: 'Fim da partida', h: s.winner ? quadroFinal(s).replace('id="foco"', '') : '', pe: bt('Desfazer', 'desfazer') + bt('Mostrar resultado', 'mostrarResultado', {}, 'cheio') }; },
    guia() {
      const abas = [['personagens', 'Personagens'], ['noite', 'Noite'], ['marcadores', 'Marcadores'], ['regras', 'Regras']];
      let h = `<div class="chips" role="tablist">${abas.map(([k, t]) => `<button type="button" role="tab" class="chip" aria-selected="${ui.guia === k}" ${at('aba', { k })}>${t}</button>`).join('')}</div>`;
      if (ui.guia === 'personagens') {
        h += `<label class="campo-t">Buscar<input type="search" id="busca" autocomplete="off" value="${e(ui.busca)}" placeholder="Nome ou poder"></label><div class="chips">${[['', 'Todos'], ['membro', 'Membros'], ['visitante', 'Visitantes'], ['mal', 'Mal'], ['noite', 'Agem à noite']].map(([k, t]) => `<button type="button" class="chip" aria-pressed="${ui.filtro === k}" ${at('filtro', { k })}>${t}</button>`).join('')}</div><div id="catalogo">${J.PERSONAGENS.map((r) => `<article class="pers" data-busca="${e(semAcento(r.nome + ' ' + r.poder))}" data-cat="${r.alinhamentoReal === 'mal' ? 'mal' : r.categoria}" data-noite="${/noite/.test(r.momento) ? 1 : ''}">${img(r.id)}<div><h3>${r.nome}${r.minJogadores > 5 ? ' (7+)' : ''}</h3><p class="nota">${rotulo[r.categoria]} • ${T.momento[r.momento]}</p><p>${e(r.poder)}</p><p class="nota">Exemplo: ${e(r.exemplo)}</p></div></article>`).join('')}<p id="semres" hidden>Nenhum personagem encontrado.</p></div>`;
      } else if (ui.guia === 'noite') h += [['Primeira noite, sem mortes', T.ordem1], ['Demais noites', T.ordem2]].map(([t, l]) => `<h3>${t}</h3><ol class="num">${l.map(([a, b]) => `<li><b>${a}</b>${b}</li>`).join('')}</ol>`).join('');
      else if (ui.guia === 'marcadores') h += J.REGRAS.marcadores.map((m) => `<div class="mk"><img src="${m.imagem}" alt=""><div><b>${m.nome}</b><span class="nota">${T.marcador[m.id]}</span></div></div>`).join('');
      else h += T.regras.map(([a, b]) => `<div><h3>${a}</h3><p>${b}</p></div>`).join('') + `<h3>Composição de referência</h3><table style="width:100%;border-collapse:collapse;text-align:center;font-size:14px"><thead><tr><th>Mesa</th><th>Membros</th><th>Visit.</th><th>Demôn.</th><th>Inimigo</th></tr></thead><tbody>${J.REGRAS.composicaoReferencia.map((r) => `<tr style="border-top:1px solid var(--linha);line-height:32px"><th>${r.jogadores}</th><td>${r.membros}</td><td>${r.visitantes}</td><td>${r.demonios}</td><td>${r.inimigo}</td></tr>`).join('')}</tbody></table>`;
      return { t: 'Guia', h };
    },
    prologo() { const p = J.REGRAS.prologo; return { t: p.titulo, h: `<div class="prologo"><p class="nota">${p.referencia}</p>${p.paragrafos.map((x) => `<p>${x}</p>`).join('')}</div>` }; },
  };
  const semAcento = (t) => t.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  function folhaHTML() {
    if (!ui.folha) return '';
    const f = FOLHAS[ui.folha.tipo](ui.folha, S());
    return `<div class="veu" data-veu><section class="folha" role="dialog" aria-modal="true" aria-labelledby="ft"><header><h2 id="ft" tabindex="-1">${f.t}</h2><button type="button" ${at('fechar')}>Fechar</button></header><div class="miolo pilha">${f.h}</div>${f.pe ? acoes(f.pe) : ''}</section></div>`;
  }

  /* ───────────── telas cheias: cartão privado, livro, anúncio, oculto ───────────── */
  const figs = (l) => `<div class="figs">${l.map(([r, t]) => `<figure>${r ? img(r) : ''}${t}</figure>`).join('')}</div>`;
  function cartaoEquipe(titulo, lista, blefes, extra) {
    return `<h2>${titulo}</h2><section><h3>Seus aliados</h3>${lista.length ? figs(lista.map(([id, r]) => [r, `${N(id)}${r ? `<br><span style="font-weight:400">${nomeP(r)}</span>` : ''}`])) : '<p>Você não tem aliados nesta partida.</p>'}</section>${blefes.length ? `<section><h3>Estes personagens não estão em jogo</h3>${figs(blefes.map((r) => [r, nomeP(r)]))}</section>` : ''}${extra || ''}`;
  }
  function cartaoPasso() {
    const s = S(), a = J.passoAtual(s), p = P(a.playerId), nome = `<h2>${a.tipo === 'falsa_equipe' ? 'Você é o Inimigo' : nomeP(a.roleId)}</h2>`;
    if (a.tipo === 'equipe' || a.tipo === 'sucessao') {
      const l = aliados(s, p).map((x) => [x.id, x.roleId]), pers = J.comPapel(s, 'perseguidor');
      const ini = a.roleId === 'inimigo';
      return cartaoEquipe(a.tipo === 'sucessao' ? 'Agora você é o Inimigo' : ini ? 'Você é o Inimigo' : nomeP(a.roleId), l, ini ? s.enemyBluffs : [], ini && pers && pers.alive ? `<section><h3>O Perseguidor acredita ser você</h3><p class="nomes">${N(pers.id)}</p></section>` : '');
    }
    if (a.tipo === 'falsa_equipe') return cartaoEquipe('Você é o Inimigo', s.fakeAllies.map((x) => [x.playerId, x.roleId]), s.pursuerBluffs);
    if (a.tipo === 'dupla') return nome + (ui.resp.ausente ? '<p class="nomes">Não há Visitantes</p>' : `<p class="nomes">${[...ui.sel].sort((x, y) => P(x).seat - P(y).seat).map(N).join(' ou ')}</p><div class="uma">${figs([[ui.resp.role, nomeP(ui.resp.role)]])}</div>`);
    if (a.tipo === 'numero') return `${nome}<p class="grande">${ui.resp}</p>`;
    if (a.tipo === 'simnao') return `${nome}<p class="nomes">${ui.sel.map(N).join(' e ')}</p><p class="grande">${ui.resp ? 'SIM' : 'NÃO'}</p>`;
    if (a.tipo === 'papel') return `${nome}<p class="nomes">${N(ui.sel[0])}</p><div class="uma">${figs([[ui.resp, nomeP(ui.resp)]])}</div>`;
    if (a.tipo === 'executado') return nome + (ui.resp === 'ninguem' ? '<p class="nomes">Ninguém foi executado</p>' : `<div class="uma">${figs([[ui.resp, nomeP(ui.resp)]])}</div>`);
    return nome;
  }
  function livroHTML(completoLivro) {
    const s = S();
    return `<div class="cheia livro"><div class="larg"><h2 tabindex="-1" id="fc">${completoLivro ? `Livro do narrador • ${faseTxt(s)}` : 'Os personagens desta partida'}</h2>${s.players.map((p) => {
      const m = completoLivro ? J.marcadoresDe(s, p) : [];
      return `<div class="pers">${img(p.roleId)}<div><h3>${p.seat}. ${e(p.name)}</h3><p>${nomeP(p.roleId)}${temDuas(p) ? `, acredita${completoLivro ? '' : 'va'} ser ${nomeP(p.apparentRoleId)}` : ''}${p.initialRoleId !== p.roleId ? `, antes ${nomeP(p.initialRoleId)}` : ''}</p>${completoLivro ? `<p class="nota">${p.alive ? 'Vivo' : 'Morto'}${m.filter((x) => x !== 'morto').map((x) => ' • ' + nomeMarca(x)).join('')}</p>` : ''}</div></div>`;
    }).join('')}${completoLivro && s.enemyBluffs.length ? `<p style="padding:14px 0">Blefes do Inimigo: <b>${s.enemyBluffs.map(nomeP).join(', ')}</b></p>` : ''}</div>${bt('Voltar ao narrador', completoLivro ? 'voltarNarrador' : 'fecharCartao', {}, 'cheio')}</div>`;
  }
  function telaCheia() {
    const s = S();
    if (ui.oculto && s) return `<div class="cheia oculta"><h1>JOIO</h1><p>${faseTxt(s)}</p>${bt('Mostrar grimório', 'mostrar', {}, 'claro')}</div>`;
    if (!ui.cartao) return '';
    if (ui.cartao.livro) return livroHTML(ui.cartao.livro === 'real');
    return `<div class="cheia cartao"><div class="meio" id="fc" tabindex="-1">${ui.cartao.html}</div>${bt('Voltar ao narrador', ui.cartao.publico ? 'fecharCartao' : 'voltarNarrador', {}, 'cheio')}</div>`;
  }

  /* ───────────── desenho ───────────── */
  const app = document.getElementById('app');
  /* O prólogo do manual, sem a última fala, que é da primeira noite. */
  const conto = () => { const p = J.REGRAS.prologo; return `<div class="conto"><p class="diz">Leia em voz alta para o grupo:</p>${p.paragrafos.filter((x) => !/Fechem os olhos/.test(x)).flatMap((x, i) => (i ? [x] : [x.slice(0, x.indexOf('.') + 1), x.slice(x.indexOf('.') + 2)])).map((x) => `<p>${x}</p>`).join('')}<p class="ref">Mateus 13:24–30</p></div>`; };
  const inicioHTML = () => `<main class="inicio"><img src="assets/identidade/capa.webp" alt="Capa de JOIO: O mal cresce entre nós. Um jogo de dedução social, 5 a 15 jogadores mais narrador, 23 personagens."><div class="lado"><h1>Grimório do Narrador</h1><p>Conduza a partida neste aparelho. Os jogadores podem usar o celular ou não.</p>${conto()}${sessao.estado ? bt('Continuar partida', 'continuar', {}, 'ouro') : bt('Só com o celular do narrador', 'novaPartida', {}, 'ouro')}${bt('Cada um no seu celular', 'sala', {}, 'claro cheia-larga')}${bt('Personagens', 'guia', {}, 'claro cheia-larga')}<a class="outros" href="../">Outros jogos</a></div></main>`;
  const mesaHTML = (s) => `<nav class="barra" aria-label="Ferramentas"><button type="button" ${at('desfazer')} ${sessao.pilha.length ? '' : 'disabled'}>Desfazer</button><button type="button" ${at('lista')}>${ui.lista ? 'Roda' : 'Lista'}</button><button type="button" ${at('guia')}>Guia</button><button type="button" ${at('mais')}>Mais</button><botao-conversa></botao-conversa><button type="button" class="oc" ${at('ocultar')}>Ocultar</button></nav><main class="mesa">${ui.lista ? listaHTML(s) : rodaHTML(s)}<section class="papel" aria-label="Ação atual">${painel(s)}</section></main>`;

  let chaveFoco = '';
  function desenhar() {
    const s = S(), ativo = document.activeElement, k = ativo && ativo.dataset && ativo.dataset.a ? seletor(ativo) : ativo && ativo.id ? '#' + ativo.id : null;
    const miolo = app.querySelector('.miolo'), topo = miolo ? miolo.scrollTop : 0, folhaAntes = app.dataset.folha, papelEl = app.querySelector('.papel'), tp = papelEl ? papelEl.scrollTop : 0;
    const cheia = telaCheia();
    // Com a tela oculta ou um cartão aberto, a roda nem é desenhada: nada vaza por trás.
    if (window.JOIO_SALA && window.JOIO_SALA.ocupaTela()) { app.innerHTML = ''; window.JOIO_SALA.aoDesenhar(); return; }
    app.innerHTML = cheia || ((ui.tela === 'inicio' || !s ? inicioHTML() : mesaHTML(s)) + folhaHTML());
    const fnome = ui.folha && !cheia ? ui.folha.tipo + (ui.folha.id || '') : '';
    app.dataset.folha = fnome;
    const fundo = app.querySelectorAll(':scope > main, :scope > nav');
    if (fnome) fundo.forEach((x) => { x.inert = true; });
    posicionar();
    if (ui.folha && ui.folha.tipo === 'guia') filtrar();
    const novo = app.querySelector('.miolo'); if (novo && folhaAntes === fnome) novo.scrollTop = topo;
    const passo = s && s.phase === 'night' ? (J.passoAtual(s) || {}).id : '';
    const chave = [ui.tela, cheia ? (ui.oculto ? 'o' : 'c') : '', fnome, s && s.phase, s && s.round, passo, ui.modo, s && s.dayClosed, votando() ? 'v' : '', ui.guia].join('|');
    if (chave !== chaveFoco) {
      chaveFoco = chave;
      const el = app.querySelector(cheia ? (ui.oculto ? '[data-a=mostrar]' : '#fc') : fnome ? '#ft' : '#foco');
      if (el) el.focus({ preventScroll: true });
      if (!fnome) window.scrollTo(0, 0);
    } else {
      if (k) { const el = app.querySelector(k); if (el) el.focus({ preventScroll: true }); }
      const pn = app.querySelector('.papel'); if (pn) pn.scrollTop = tp;
    }
    if (SALA()) SALA().aoDesenhar();
  }
  const seletor = (el) => '[data-a="' + el.dataset.a + '"]' + ['id', 'papel', 'dir', 'k', 'n', 'v', 'campo', 'marca', 'tipo', 'direcao'].filter((x) => el.dataset[x] !== undefined).map((x) => `[data-${x}="${CSS.escape(el.dataset[x])}"]`).join('');
  function filtrar() {
    const q = semAcento(ui.busca.trim()); let n = 0;
    app.querySelectorAll('.pers[data-busca]').forEach((el) => { const ok = el.dataset.busca.includes(q) && (!ui.filtro || (ui.filtro === 'noite' ? !!el.dataset.noite : el.dataset.cat === ui.filtro)); el.hidden = !ok; el.style.display = ok ? '' : 'none'; n += ok; });
    const z = document.getElementById('semres'); if (z) z.hidden = n > 0;
  }

  /* ───────────── toques ───────────── */
  const folha = (tipo, x) => { ui.folha = { tipo, ...(x || {}) }; };
  /* Os nomes da partida anterior, na ordem da roda: ao adicionar alguém, o próximo já vem escrito. */
  let ultimaRoda = [];
  const proximoNome = () => ultimaRoda.find((n) => !S().players.some((p) => p.name === n)) || '';
  const campo = (id) => { const el = document.getElementById(id); return el ? el.value : ui.campos[id] || ''; };
  function selecionar(id) {
    const c = escolha(), p = P(id);
    if (!c) return;
    if (ui.modo === 'indicar') {
      if (ui.sel.length === 2) ui.sel = [ui.sel[0]];
      if (!escolha().pode(p)) return aviso(!p.alive ? 'Mortos não indicam nem são indicados.' : ui.sel.length ? `${p.name} já foi indicado hoje.` : `${p.name} já indicou alguém hoje.`);
      ui.sel = [...ui.sel, id]; return;
    }
    if (!c.pode(p)) return aviso(p.alive ? (J.passoAtual(S()).roleId === 'distraidor' ? 'O Distraidor só escolhe Membros ou Visitantes.' : 'Este personagem precisa escolher outra pessoa.') : 'O alvo precisa estar vivo.');
    const a = J.passoAtual(S());
    if (ui.sel.includes(id)) ui.sel = ui.sel.filter((x) => x !== id);
    else ui.sel = c.qtd === 1 ? [id] : [...ui.sel, id].slice(-2);
    if (a && (a.tipo === 'simnao' || a.tipo === 'papel')) ui.resp = null;
  }
  function confirmarAliados(mut) { const l = S().fakeAllies.map((x) => ({ ...x })); fazer('falsosAliados', { aliados: mut(l) }, 'falsos aliados', true); }
  function corrigir(params) {
    const f = ui.folha, motivo = campo('motivo'); ui.campos.motivo = motivo;
    if (fazer('corrigir', { ...params, id: f.id, motivo }, `correção: ${motivo}`)) { aviso('Correção aplicada.'); if (ui.folha && ui.folha.tipo === 'corrigir') ui.folha.trocar = false; }
  }

  const A = {
    sala() { if (window.JOIO_SALA) window.JOIO_SALA.entrada(); else aviso('Não consegui carregar o modo com sala. Confira sua internet.'); },
    salaInfo() { ui.folha = null; SALA().mostrarInfo(); },
    novaPartida() { sessao.iniciar(); Object.assign(ui, limpo(), { tela: 'mesa', oculto: false, campos: {}, lista: false, zoom: false, folha: null }); },
    continuar() { ui.tela = 'mesa'; },
    fechar() { ui.folha = null; if (!ui.modo && S() && S().phase === 'day') ui.resp = null; },
    guia() { folha('guia'); }, prologo() { folha('prologo'); }, mais() { folha('mais'); },
    aba(d) { ui.guia = d.k; }, filtro(d) { ui.filtro = d.k; },
    lista() { ui.lista = !ui.lista; }, zoom() { ui.zoom = !ui.zoom; ui.lista = false; ui.folha = null; },
    ocultar() { ui.oculto = true; }, mostrar() { ui.oculto = false; },
    desfazer() { const r = sessao.desfazer(); Object.assign(ui, limpo()); if (!ui.folha || ui.folha.tipo !== 'corrigir') ui.folha = null; aviso(r ? `Desfeito: ${r}.` : 'Não há o que desfazer.'); },
    abrirRoteiro() { folha('roteiro'); }, abrirNova() { folha('nova'); },
    apagar() { if (SALA()) { ui.folha = null; return SALA().voltarAoLobby(); } sessao.apagar(); Object.assign(ui, limpo(), { tela: 'inicio', folha: null, cartao: null, campos: {} }); },

    /** Outra partida com a mesma configuração. Na sala, volta à roda já montada. Sem sala, traz a composição e os nomes, na ordem. */
    deNovo() {
      if (SALA()) { ui.folha = null; return SALA().voltarAoLobby(); }
      const s = S(), comp = s.suggestionId; ultimaRoda = s.players.map((p) => p.name);
      A.novaPartida(); if (comp) sessao.fazer('sugerir', { id: comp }, 'composição da última partida'); sessao.pilha = []; sessao.salvar();
    },

    /* preparação */
    abrirAdicionar() { ui.campos.nome = proximoNome(); folha('adicionar'); },
    adicionarPapel(d) { ui.campos.nome = proximoNome(); folha('adicionar'); A.escolherPapel(d); },
    abrirSugestoes() { const s = S(), c = J.sugestao(s); folha('sugestoes', { n: c ? c.jogadores : Math.min(15, Math.max(5, s.players.length || 7)) }); },
    sugestoesN(d) { ui.folha.n = +d.n; },
    usarSugestao(d) { if (fazer('sugerir', { id: d.id }, 'composição sugerida')) ui.folha = null; },
    escolherPapel(d) { const f = ui.folha; f.roleId = d.papel; f.apparentRoleId = d.papel === 'perseguidor' ? 'inimigo' : d.papel === 'neofito' ? null : d.papel; if (completo(f)) depois('#nome'); },
    escolherAparencia(d) { ui.folha.apparentRoleId = d.papel; depois('#nome'); },
    trocarPapel() { ui.folha.roleId = ui.folha.apparentRoleId = null; },
    ehNeofito() { const f = ui.folha; f.roleId = f.roleId === 'neofito' ? f.apparentRoleId : 'neofito'; },
    ehPerseguidor() { const f = ui.folha; f.roleId = f.roleId === 'perseguidor' ? 'inimigo' : 'perseguidor'; },
    adicionar() { const f = ui.folha, nome = campo('nome'); if (fazer('adicionar', { nome, roleId: f.roleId, apparentRoleId: f.apparentRoleId }, `${nome} entrou na roda`)) { ui.campos.nome = ''; ui.folha = null; } },
    salvarEdicao() { const f = ui.folha; if (fazer('editar', { id: f.id, nome: campo('nome'), roleId: f.roleId, apparentRoleId: f.apparentRoleId }, 'edição de jogador')) ui.folha = null; },
    mover(d) { fazer('mover', { id: d.id, direcao: +d.dir }, 'mudança de assento', true); },
    remover(d) { if (fazer('remover', { id: d.id }, `${P(d.id).name} saiu da roda`)) ui.folha = null; },
    abrirFalsoPositivo() { folha('falsoPositivo'); }, abrirBlefes() { folha('blefes'); }, abrirBlefesPers() { folha('blefesPers'); }, abrirAliados() { folha('aliados'); },
    falsoPositivo(d) { if (fazer('falsoPositivo', { id: d.id }, 'falso positivo')) ui.folha = null; },
    blefe(d) { const l = S().enemyBluffs; fazer('blefes', { ids: l.includes(d.papel) ? l.filter((x) => x !== d.papel) : [...l, d.papel] }, 'blefes do Inimigo'); },
    blefePers(d) { const l = S().pursuerBluffs; fazer('blefesPerseguidor', { ids: l.includes(d.papel) ? l.filter((x) => x !== d.papel) : [...l, d.papel] }, 'blefes do Perseguidor'); },
    aliado(d) { confirmarAliados((l) => (l.some((x) => x.playerId === d.id) ? l.filter((x) => x.playerId !== d.id) : [...l, { playerId: d.id, roleId: null }])); },
    aliadoPapel(d, el) { confirmarAliados((l) => { l.find((x) => x.playerId === d.id).roleId = el.value || null; return l; }); },
    abrirInicio() { folha('inicio'); },
    iniciar() { if (SALA() && !SALA().podeIniciar()) return; if (fazer('iniciar', { confirmarPersonalizada: true }, 'início da partida')) ui.folha = null; },

    /* roda */
    ficha(d) {
      const s = S();
      if (s.phase === 'setup') { const p = P(d.id); ui.campos.nome = p.name; folha('editar', { id: p.id, roleId: p.roleId, apparentRoleId: p.apparentRoleId }); return; }
      if (votando() && !ui.modo) return A.votar(d);
      if (escolha()) return selecionar(d.id);
      folha('jogador', { id: d.id });
    },
    detalhe(d) { folha('jogador', { id: d.id }); },
    escolherDaqui(d) { if (!ui.sel.includes(d.id)) selecionar(d.id); ui.folha = null; },
    indicaDaqui(d) { Object.assign(ui, limpo(), { modo: 'indicar', sel: [d.id], folha: null }); },
    votarDaqui(d) { A.votar(d); ui.folha = null; },

    /* noite */
    passar() { const a = J.passoAtual(S()); fazer('concluirPasso', { passoId: a.id, passar: true }, `${nomeP(a.roleId)} passou a vez`); },
    respPapel(d) {
      const a = J.passoAtual(S());
      if (a.tipo !== 'dupla') { ui.resp = d.papel; return; }
      ui.resp = { role: d.papel };
      if (a.ativo) { const dono = J.opcoesVerdadeiras(S(), a.roleId).find((p) => p.roleId === d.papel); if (dono) ui.sel = [dono.id, ...ui.sel.filter((x) => x !== dono.id && !J.opcoesVerdadeiras(S(), a.roleId).some((p) => p.id === x))].slice(0, 2); }
    },
    respAusente() { ui.resp = ui.resp && ui.resp.ausente ? null : { ausente: true }; ui.sel = []; },
    respNum(d) { ui.resp = +d.n; }, respBool(d) { ui.resp = d.v === 'true'; },
    mostrarPasso() { if (noCelular(J.passoAtual(S()).playerId)) return SALA().enviarResposta(); ui.cartao = { html: cartaoPasso() }; },
    mostrarAlvoPers() { ui.cartao = { html: `<h2>O Perseguidor escolheu</h2><p class="nomes">${N(S().pursuerTargetId)}</p>` }; },
    abrirLivro() { ui.cartao = { livro: 'real' }; },
    marcarAlvo() { fazer('marcarAlvoInimigo', { id: ui.sel[0] }, 'alvo do Inimigo'); },
    concluir() {
      const a = J.passoAtual(S()), t = a.tipo, r = { passoId: a.id };
      if (t === 'alvo') r.alvo = ui.sel[0];
      if (t === 'papel') { r.alvo = ui.sel[0]; r.resposta = ui.resp; }
      if (t === 'simnao') { r.alvos = ui.sel; r.resposta = ui.resp; }
      if (t === 'numero' || t === 'executado') r.resposta = ui.resp;
      if (t === 'dupla') r.resposta = ui.resp.ausente ? { ausente: true } : { a: ui.sel[0], b: ui.sel[1], role: ui.resp.role };
      fazer('concluirPasso', r, `passo de ${nomeP(a.roleId)}`);
    },
    amanhecer() { fazer('amanhecer', {}, 'amanhecer'); },
    voltarNarrador() { ui.cartao = null; ui.oculto = true; },
    fecharCartao() { ui.cartao = null; },

    /* dia */
    anuncioNoite() { const m = S().nightDeaths; ui.cartao = { publico: true, html: `<h2>Amanheceu</h2><p class="nomes">${m.length ? m.map(N).join(', ') : 'Ninguém morreu nesta noite'}</p>${m.length ? '<p>morreu durante a noite.</p>' : ''}` }; },
    anuncioDia() { const r = S().dayResult; ui.cartao = { publico: true, html: `<h2>Fim do dia ${S().round}</h2><p class="nomes">${r.playerId ? N(r.playerId) : 'Ninguém foi executado'}</p>${r.playerId ? '<p>foi executado.</p>' : ''}` }; },
    modoIndicar() { Object.assign(ui, limpo(), { modo: 'indicar' }); }, modoAnjo() { Object.assign(ui, limpo(), { modo: 'anjo' }); }, cancelarModo() { Object.assign(ui, limpo()); },
    indicar() { const [por, alvo] = ui.sel; fazer('indicar', { por, alvo }, `indicação de ${P(alvo).name}`); },
    abrirVotacao() { if (fazer('iniciarVotacao') && SALA()) SALA().iniciarRelogio(); },
    votar(d) { if (SALA() && SALA().votar(d.id)) return; fazer('votar', { id: d.id }); }, limparVotos() { fazer('limparVotos'); },
    confirmarVotacao(d) { if (!d.ok && J.contarVotos(S()).testemunhos.length) return folha('cartas'); const n = P(S().pendingNomination.targetId).name; if (fazer('confirmarVotacao', {}, `votação contra ${n}`)) ui.folha = null; else ui.folha = null; },
    anjo() { const id = ui.sel[0], n = P(id).name; if (fazer('anjo', { id }, 'tentativa do Anjo') && S().phase !== 'finished') aviso(P(id).alive ? 'Nada aconteceu. A tentativa foi gasta.' : `${n} morreu. A partida continua.`); },
    abrirInterpretar() { Object.assign(ui, limpo()); ui.campos.frase = ''; folha('interpretar', { q: {} }); },
    consulta(d, el) { const q = ui.folha.q; q[d.campo] = el.value; if (d.campo === 'tipo') q.valor = ''; if (q.sobreId && q.tipo && q.valor && J.poderDeDia(S(), 'interpretar').ativo) ui.resp = J.verificarAfirmacao(S(), q); },
    interpretar() { const r = ui.resp, f = campo('frase').trim(); if (fazer('interpretar', { verificavel: true, resposta: r, sobreId: ui.folha.q.sobreId }, 'Interpretar Línguas')) { ui.folha = null; ui.campos.frase = ''; ui.cartao = { html: `<h2>Interpretar Línguas</h2>${f ? `<p class="nomes" style="font-size:24px">“${e(f)}”</p>` : ''}<p class="grande" style="font-size:clamp(38px,12vw,76px)">${r ? 'VERDADEIRO' : 'FALSO'}</p>` }; if (SALA() && SALA().interpretou(r)) ui.cartao = null; } },
    abrirFimDia() { folha('fimDia'); },
    encerrarDia() { ui.folha = null; fazer('encerrarDia', {}, 'fim do dia'); },
    anoitecer() { fazer('anoitecer', {}, 'anoitecer'); },

    /* fim e correção */
    mostrarResultado() { if (SALA()) SALA().revelarFim(); const s = S(), v = T.vitoria[s.winner]; ui.folha = null; ui.cartao = { publico: true, html: `<div class="final ${s.winner}" style="width:100%;padding:44px 20px"><h2 style="font-size:clamp(36px,11vw,64px)">${v.equipe}</h2><p style="font-size:20px">${v.frase}</p></div>` }; },
    abrirRevelacao() { ui.folha = null; ui.cartao = { livro: 'fim' }; },
    abrirCorrecao(d) { ui.campos.motivo = ''; delete ui.campos.cnome; folha('corrigir', { id: d.id || '' }); },
    corrigirQuem(d, el) { ui.folha.id = el.value; ui.folha.trocar = false; delete ui.campos.cnome; },
    corrigirTrocar() { const f = ui.folha; f.trocar = true; f.roleId = f.apparentRoleId = null; },
    corrigirPapel() { corrigir({ tipo: 'papel', roleId: ui.folha.roleId, apparentRoleId: ui.folha.apparentRoleId }); },
    corrigirNome() { corrigir({ tipo: 'nome', nome: campo('cnome') }); },
    corrigir(d) { corrigir({ tipo: d.tipo, marca: d.marca, direcao: d.direcao ? +d.direcao : undefined }); },
  };
  const depois = (sel) => setTimeout(() => { const el = app.querySelector(sel); if (el) { el.focus(); el.scrollIntoView({ block: 'center' }); } }, 0);

  app.addEventListener('click', (ev) => {
    if (ev.target.matches('[data-veu]')) { A.fechar({}); return desenhar(); }
    const el = ev.target.closest('[data-a]');
    if (!el || el.disabled || el.tagName === 'SELECT') return;
    A[el.dataset.a](el.dataset, el); desenhar();
  });
  app.addEventListener('change', (ev) => { const el = ev.target; if (el.tagName === 'SELECT' && el.dataset.a) { A[el.dataset.a](el.dataset, el); desenhar(); } });
  app.addEventListener('input', (ev) => { if (!ev.target.id) return; if (ev.target.id === 'busca') { ui.busca = ev.target.value; filtrar(); } else ui.campos[ev.target.id] = ev.target.value; });
  document.addEventListener('keydown', (ev) => {
    if (ev.key === 'Escape' && ui.folha && !ui.cartao && !ui.oculto) { A.fechar({}); desenhar(); }
    if (ev.key === 'Enter' && ev.target.id === 'nome') { ev.preventDefault(); A[ui.folha.tipo === 'editar' ? 'salvarEdicao' : 'adicionar']({}); desenhar(); }
    const f = app.querySelector('.folha');
    if (ev.key === 'Tab' && f) { // mantém o foco dentro da folha aberta
      const l = [...f.querySelectorAll('button:not(:disabled),input,select,summary')].filter((x) => x.offsetParent), a = document.activeElement;
      if (ev.shiftKey && (a === l[0] || !f.contains(a) || a.id === 'ft')) { ev.preventDefault(); l[l.length - 1].focus(); } else if (!ev.shiftKey && a === l[l.length - 1]) { ev.preventDefault(); l[0].focus(); }
    }
  });
  // Ao sair do aplicativo, volta oculto. Durante a votação não, para não atrapalhar o registro.
  document.addEventListener('visibilitychange', () => { if (document.hidden && S() && ui.tela === 'mesa' && S().phase !== 'setup' && !votando() && !ui.cartao) { ui.oculto = true; desenhar(); } });
  let larg = 0; window.addEventListener('resize', () => { if (larg !== innerWidth + innerHeight) { larg = innerWidth + innerHeight; posicionar(); } });

  // Pré-carrega as artes: depois do primeiro acesso a partida não depende mais da internet.
  [...J.PERSONAGENS, ...J.REGRAS.marcadores].forEach((x) => { const i = new Image(); i.src = x.imagem; (window.JOIO_ARTES = window.JOIO_ARTES || []).push(i); });

  desenhar();

  window.JOIO_APP = {
    ui, S, P, N, e, bt, at, img, nomeP, fazer, aviso, A, limpo, aliados, desenhar, pintarVotos, cartaoEquipe, figs,
    get sessao() { return sessao; },
    trocarSessao(onde, chave) { sessao = new J.Sessao(onde, chave); Object.assign(ui, limpo(), { tela: sessao.estado ? 'mesa' : 'inicio', folha: null, cartao: null, oculto: false, lista: false, campos: {} }); },
    sessaoComum() { sessao = new J.Sessao(armazem); Object.assign(ui, limpo(), { tela: 'inicio', folha: null, cartao: null, oculto: false }); },
  };

  /* Uso sem internet (só na hospedagem própria). Atualização apenas fora de partida. */
  if ('serviceWorker' in navigator && document.querySelector('link[rel=manifest]') && location.protocol.startsWith('http')) {
    navigator.serviceWorker.register('sw.js').then((r) => { const ativar = () => { if (r.waiting && !sessao.estado) r.waiting.postMessage('ativar'); }; ativar(); r.addEventListener('updatefound', () => { const n = r.installing; if (n) n.addEventListener('statechange', ativar); }); }).catch(() => {});
  }
})();
