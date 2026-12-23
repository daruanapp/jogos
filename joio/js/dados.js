/* Gerado por scripts/gerar-dados.mjs a partir de dados/*.json. Não edite aqui. */
(function (raiz) {
  raiz.JOIO_DADOS = {
 "personagens": [
  {
   "id": "conhecimento",
   "nome": "Palavra de Conhecimento",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "primeira_noite",
   "tipo": "informacao",
   "poder": "Recebe dois nomes e o nome de um Membro verdadeiro; pelo menos um dos dois possui aquele personagem.",
   "resumo": "Dois nomes, um Membro verdadeiro.",
   "exemplo": "Ana ou Pedro possui Fé.",
   "imagem": "assets/personagens/conhecimento.webp",
   "maxUsos": 1,
   "alvos": {
    "tipo": "dois_nomes_e_personagem",
    "categoriaRevelada": "membro"
   }
  },
  {
   "id": "sabedoria",
   "nome": "Palavra de Sabedoria",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 7,
   "momento": "primeira_noite",
   "tipo": "informacao",
   "poder": "Recebe dois nomes e o nome de um Demônio auxiliar; pelo menos um dos dois possui aquele personagem. Nunca revela o Inimigo.",
   "resumo": "Dois nomes, um Demônio auxiliar.",
   "exemplo": "João ou Maria é Acusador.",
   "imagem": "assets/personagens/sabedoria.webp",
   "maxUsos": 1,
   "alvos": {
    "tipo": "dois_nomes_e_personagem",
    "categoriaRevelada": "demonio"
   }
  },
  {
   "id": "discernimento",
   "nome": "Discernimento de Espíritos",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "toda_noite",
   "tipo": "informacao",
   "poder": "Descobre quantos de seus dois vizinhos vivos mais próximos (um de cada lado) são percebidos como do mal: 0, 1 ou 2. Pule mortos.",
   "resumo": "0, 1 ou 2 vizinhos percebidos como mal.",
   "exemplo": "Incrédulo à esquerda e Inimigo à direita: 2.",
   "imagem": "assets/personagens/discernimento.webp"
  },
  {
   "id": "milagre",
   "nome": "Milagre",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "noites_exceto_primeira",
   "tipo": "acao",
   "poder": "Escolhe outro vivo. Se ativo, protege-o contra o ataque do Inimigo naquela noite.",
   "resumo": "Protege um outro vivo.",
   "exemplo": "Protege Ana; ataque real a Ana falha.",
   "imagem": "assets/personagens/milagre.webp",
   "alvos": {
    "quantidade": 1,
    "vivos": true,
    "permiteSi": false
   }
  },
  {
   "id": "fe",
   "nome": "Fé",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "passivo",
   "tipo": "passivo",
   "poder": "Não pode ser morto pelo ataque do Inimigo enquanto ativo. Pode ser executado de dia.",
   "resumo": "Imune ao ataque real enquanto ativo.",
   "exemplo": "Fé distraída pode morrer no ataque.",
   "imagem": "assets/personagens/fe.webp"
  },
  {
   "id": "interpretar",
   "nome": "Interpretar Línguas",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "dia",
   "tipo": "informacao",
   "poder": "Uma vez por partida, em particular com o narrador, verifica se afirmação objetiva de outro jogador, sobre uma única pessoa, é verdadeira ou falsa conforme verdade real e contexto. Se distraído, pode receber informação incorreta.",
   "resumo": "Verifica uma afirmação, 1x.",
   "exemplo": "“Sou do bem”, disse o Falso Senhor: FALSO.",
   "imagem": "assets/personagens/interpretar.webp",
   "maxUsos": 1
  },
  {
   "id": "cura",
   "nome": "Dom de Cura",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 7,
   "momento": "toda_noite",
   "tipo": "acao",
   "poder": "Escolhe um vivo, inclusive si. Se ativo, remove efeitos impostos pelo Distraidor e Acusador, sem confirmação ao personagem. Não protege contra novos efeitos.",
   "resumo": "Remove distração e acusação atuais.",
   "exemplo": "Cura Milagre antes da proteção; não funciona se Cura estiver distraída.",
   "imagem": "assets/personagens/cura.webp",
   "alvos": {
    "quantidade": 1,
    "vivos": true,
    "permiteSi": true
   }
  },
  {
   "id": "falar",
   "nome": "Falar em Línguas",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "terceira_noite",
   "tipo": "informacao",
   "poder": "Se vivo em seu passo da terceira noite, escolhe uma pessoa e descobre o papel verdadeiro.",
   "resumo": "Revela personagem verdadeiro na noite 3.",
   "exemplo": "Escolhe Maria e descobre Falso Senhor.",
   "imagem": "assets/personagens/falar.webp",
   "maxUsos": 1,
   "alvos": {
    "quantidade": 1,
    "vivosOuMortos": true,
    "permiteSi": true
   }
  },
  {
   "id": "profecia",
   "nome": "Profecia",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "toda_noite",
   "tipo": "informacao",
   "poder": "Escolhe dois jogadores distintos, vivos ou mortos. Recebe SIM se investigar o Inimigo ou o falso positivo do bem escolhido no preparo; caso contrário, NÃO.",
   "resumo": "Dois nomes; SIM/NÃO para Inimigo/falso positivo.",
   "exemplo": "Mesmo sem o Inimigo, investigar o falso positivo dá SIM.",
   "imagem": "assets/personagens/profecia.webp",
   "alvos": {
    "quantidade": 2,
    "vivosOuMortos": true,
    "distintos": true,
    "permiteSi": true
   }
  },
  {
   "id": "anjo",
   "nome": "Anjo",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "dia",
   "tipo": "acao",
   "poder": "Uma vez por partida, escolhe publicamente um vivo. Se o poder estiver ativo e o alvo for o Inimigo verdadeiro, mata imediatamente. Consome a tentativa mesmo sem sucesso.",
   "resumo": "Tentativa pública de matar o Inimigo, 1x.",
   "exemplo": "Aponta João, Inimigo: João morre; checar sucessão.",
   "imagem": "assets/personagens/anjo.webp",
   "maxUsos": 1,
   "alvos": {
    "quantidade": 1,
    "vivos": true
   }
  },
  {
   "id": "inocente",
   "nome": "Inocente",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "primeira_indicacao",
   "tipo": "gatilho",
   "poder": "A primeira indicação recebida consome o gatilho. Se ativo e quem indicou for Membro verdadeiro, o acusador é executado imediatamente e o dia termina.",
   "resumo": "Primeira indicação pode executar Membro acusador.",
   "exemplo": "Milagre indica Inocente: Milagre é executado.",
   "imagem": "assets/personagens/inocente.webp",
   "maxUsos": 1
  },
  {
   "id": "escriba",
   "nome": "Escriba",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "primeira_noite",
   "tipo": "informacao",
   "poder": "Recebe dois nomes e o nome de um Visitante verdadeiro. Pelo menos um deles possui esse personagem. Se nenhum Visitante estiver presente, recebe essa informação.",
   "resumo": "Dois nomes, um Visitante ou ausência.",
   "exemplo": "Lucas ou Bia é Servo.",
   "imagem": "assets/personagens/escriba.webp",
   "maxUsos": 1,
   "alvos": {
    "tipo": "dois_nomes_e_personagem",
    "categoriaRevelada": "visitante"
   }
  },
  {
   "id": "carpideira",
   "nome": "Carpideira",
   "categoria": "membro",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "noites_exceto_primeira",
   "tipo": "informacao",
   "poder": "Descobre o personagem verdadeiro de quem foi executado durante o dia anterior, se houve. Não revela vítimas do Inimigo ou Anjo.",
   "resumo": "Revela personagem executado ontem.",
   "exemplo": "Pedro executado: era Distraidor.",
   "imagem": "assets/personagens/carpideira.webp"
  },
  {
   "id": "neofito",
   "nome": "Neófito",
   "categoria": "visitante",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "passivo",
   "tipo": "passivo",
   "poder": "Recebe ficha de Membro não distribuído, acredita ter aquele poder, mas não tem. Narrador simula ações, pode informar verdade ou falsidade.",
   "resumo": "Acredita ter um poder de Membro.",
   "exemplo": "Acredita ser Profecia, mas respostas são simuladas.",
   "imagem": "assets/personagens/neofito.webp"
  },
  {
   "id": "incredulo",
   "nome": "Incrédulo",
   "categoria": "visitante",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "passivo",
   "tipo": "passivo",
   "poder": "É do bem, porém aparece como mal nas investigações de alinhamento enquanto seu poder está ativo.",
   "resumo": "Bem que aparenta mal.",
   "exemplo": "Discernimento o conta como mal.",
   "imagem": "assets/personagens/incredulo.webp"
  },
  {
   "id": "servo",
   "nome": "Servo",
   "categoria": "visitante",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "toda_noite",
   "tipo": "acao",
   "poder": "Escolhe outro vivo; no dia seguinte, replica os votos e abstenções dele. Se o seguido já morreu, não vota. Distraído, vota livremente; morto usa seu Último Testemunho livremente.",
   "resumo": "Segue votos de outro vivo.",
   "exemplo": "Se o seguido apoiar execução, Servo apoia também.",
   "imagem": "assets/personagens/servo.webp",
   "alvos": {
    "quantidade": 1,
    "vivos": true,
    "permiteSi": false
   }
  },
  {
   "id": "perseguidor",
   "nome": "Perseguidor",
   "categoria": "visitante",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "identidade_inicial_e_noites_exceto_primeira",
   "tipo": "acao",
   "poder": "Acredita ser o Inimigo, mas não mata. Em mesas com mais de sete jogadores, recebe aliados falsos. O Inimigo real conhece sua identidade e alvos fictícios.",
   "resumo": "Falso Inimigo; ataque fictício.",
   "exemplo": "Aponta Ana; Inimigo real pode escolher Ana ou outra pessoa.",
   "imagem": "assets/personagens/perseguidor.webp",
   "alvos": {
    "quantidade": 1,
    "vivos": true,
    "permiteSi": true
   }
  },
  {
   "id": "ungido",
   "nome": "Ungido do Senhor",
   "categoria": "visitante",
   "alinhamentoReal": "bem",
   "minJogadores": 5,
   "momento": "passivo",
   "tipo": "gatilho",
   "poder": "Se executado por votação enquanto ativo, o mal vence imediatamente. Morte por ataque noturno não causa derrota do bem.",
   "resumo": "Executado por votação ativo: vitória do mal.",
   "exemplo": "Se distraído, execução não dá vitória automática.",
   "imagem": "assets/personagens/ungido.webp"
  },
  {
   "id": "distraidor",
   "nome": "Distraidor",
   "categoria": "demonio",
   "alinhamentoReal": "mal",
   "minJogadores": 7,
   "momento": "toda_noite",
   "tipo": "acao",
   "poder": "Escolhe um Membro ou Visitante vivo; alvo perde poderes ativos e passivos até início da próxima noite ou Cura. Não sabe que está distraído; informações podem ser verdadeiras ou falsas.",
   "resumo": "Desativa poder de um Membro ou Visitante.",
   "exemplo": "Distrai Fé para permitir ataque.",
   "imagem": "assets/personagens/distraidor.webp",
   "alvos": {
    "quantidade": 1,
    "vivos": true,
    "permiteSi": false,
    "categorias": [
     "membro",
     "visitante"
    ]
   }
  },
  {
   "id": "usurpador",
   "nome": "Usurpador",
   "categoria": "demonio",
   "alinhamentoReal": "mal",
   "minJogadores": 7,
   "momento": "passivo",
   "tipo": "gatilho",
   "poder": "Se Inimigo morrer quando havia pelo menos cinco vivos imediatamente antes da morte e Usurpador estiver vivo e ativo, assume secretamente como novo Inimigo.",
   "resumo": "Sucede Inimigo com 5+ vivos antes da morte.",
   "exemplo": "Com cinco vivos assume; com quatro não.",
   "imagem": "assets/personagens/usurpador.webp"
  },
  {
   "id": "falso",
   "nome": "Falso Senhor",
   "categoria": "demonio",
   "alinhamentoReal": "mal",
   "minJogadores": 7,
   "momento": "toda_noite_e_passivo",
   "tipo": "informacao",
   "poder": "Consulta o livro do narrador quando ativo. Aparece como do bem nas investigações de alinhamento; personagem real não é ocultado.",
   "resumo": "Lê o livro; aparenta bem.",
   "exemplo": "Discernimento o conta como bem, Falar em Línguas revela Falso Senhor.",
   "imagem": "assets/personagens/falso.webp"
  },
  {
   "id": "acusador",
   "nome": "Acusador",
   "categoria": "demonio",
   "alinhamentoReal": "mal",
   "minJogadores": 7,
   "momento": "toda_noite",
   "tipo": "acao",
   "poder": "Escolhe vivo; ele aparenta ser mal até a próxima noite ou Cura, sem mudar papel ou equipe real.",
   "resumo": "Marca um vivo como percebido do mal.",
   "exemplo": "Marca Milagre como mal no Discernimento.",
   "imagem": "assets/personagens/acusador.webp",
   "alvos": {
    "quantidade": 1,
    "vivos": true,
    "permiteSi": true
   }
  },
  {
   "id": "inimigo",
   "nome": "Inimigo",
   "categoria": "inimigo",
   "alinhamentoReal": "mal",
   "minJogadores": 5,
   "momento": "identidade_inicial_e_noites_exceto_primeira",
   "tipo": "acao",
   "poder": "A partir da segunda noite escolhe vivo para atacar, inclusive aliado ou si mesmo. Conhece seus Demônios e recebe três personagens do bem ausentes para blefar.",
   "resumo": "Ataque real; três blefes na noite 1.",
   "exemplo": "Ataca a si mesmo; sem sucessão válida, bem vence.",
   "imagem": "assets/personagens/inimigo.webp",
   "alvos": {
    "quantidade": 1,
    "vivos": true,
    "permiteSi": true
   }
  }
 ],
 "regras": {
  "versao": "3",
  "decisoesDigitais": "2026-12-18",
  "minJogadores": 5,
  "maxJogadores": 15,
  "narradorForaDaContagem": true,
  "selecaoManual": true,
  "sorteioAutomatico": false,
  "composicaoReferencia": [
   {
    "jogadores": 5,
    "membros": 3,
    "visitantes": 1,
    "demonios": 0,
    "inimigo": 1
   },
   {
    "jogadores": 6,
    "membros": 4,
    "visitantes": 1,
    "demonios": 0,
    "inimigo": 1
   },
   {
    "jogadores": 7,
    "membros": 4,
    "visitantes": 1,
    "demonios": 1,
    "inimigo": 1
   },
   {
    "jogadores": 8,
    "membros": 5,
    "visitantes": 1,
    "demonios": 1,
    "inimigo": 1
   },
   {
    "jogadores": 9,
    "membros": 5,
    "visitantes": 2,
    "demonios": 1,
    "inimigo": 1
   },
   {
    "jogadores": 10,
    "membros": 6,
    "visitantes": 2,
    "demonios": 1,
    "inimigo": 1
   },
   {
    "jogadores": 11,
    "membros": 6,
    "visitantes": 2,
    "demonios": 2,
    "inimigo": 1
   },
   {
    "jogadores": 12,
    "membros": 7,
    "visitantes": 2,
    "demonios": 2,
    "inimigo": 1
   },
   {
    "jogadores": 13,
    "membros": 7,
    "visitantes": 3,
    "demonios": 2,
    "inimigo": 1
   },
   {
    "jogadores": 14,
    "membros": 7,
    "visitantes": 3,
    "demonios": 3,
    "inimigo": 1
   },
   {
    "jogadores": 15,
    "membros": 8,
    "visitantes": 3,
    "demonios": 3,
    "inimigo": 1
   }
  ],
  "ordemPrimeiraNoite": [
   "equipe_mal_e_blefes",
   "identidade_perseguidor",
   "distraidor",
   "acusador",
   "cura",
   "falso",
   "conhecimento",
   "sabedoria",
   "escriba",
   "discernimento",
   "profecia",
   "servo"
  ],
  "ordemDemaisNoites": [
   "limpeza_inicio_noite",
   "distraidor",
   "acusador",
   "cura",
   "milagre",
   "perseguidor",
   "inimigo",
   "sucessao_e_vitoria",
   "falso",
   "carpideira",
   "discernimento",
   "profecia",
   "falar_somente_noite_3",
   "servo"
  ],
  "primeiraNoiteSemAtaques": true,
  "ataquesReaisPorNoite": 1,
  "permiteAtaqueAliados": true,
  "permiteAutoAtaque": true,
  "falsosAliadosPerseguidorSeJogadoresMaiorQue": 7,
  "blefesInimigo": 3,
  "votacao": {
   "indicacoesPorVivoDia": 1,
   "vezesIndicadoDia": 1,
   "permiteAutoIndicacao": true,
   "permiteAutoVoto": true,
   "votacaoPorIndicado": true,
   "limiar": "ceil(vivosNoInstanteDaVotacao / 2)",
   "testemunhosPorMortoPartida": 1,
   "empateMaiorValido": "sem_execucao",
   "execucao": "maior_valido_unico_ao_fim_dia",
   "registroIndividual": true
  },
  "vitoria": {
   "bem": "inimigo_morre_sem_sucessao_valida",
   "mal": [
    "dois_vivos_com_inimigo_real",
    "ungido_ativo_executado_por_votacao"
   ],
   "paridadeNaoVence": true,
   "usurpadorMinVivosAntesMorteInimigo": 5
  },
  "estado": {
   "persistencia": "sessionStorage_apenas_partida_atual",
   "historicoPartidas": false,
   "servidor": false,
   "usaIA": false
  },
  "marcadores": [
   {
    "id": "distraido",
    "nome": "Distraído",
    "imagem": "assets/marcadores/distraido.webp",
    "expira": "inicio_proxima_noite_ou_cura",
    "maxAlvosSimultaneos": 1
   },
   {
    "id": "alinhamento_falso",
    "nome": "Alinhamento falso",
    "imagem": "assets/marcadores/alinhamento_falso.webp",
    "expira": "inicio_proxima_noite_ou_cura",
    "maxAlvosSimultaneos": 1
   },
   {
    "id": "protegido",
    "nome": "Protegido pelo Milagre",
    "imagem": "assets/marcadores/protegido.webp",
    "expira": "apos_resolver_ataque",
    "maxAlvosSimultaneos": 1
   },
   {
    "id": "seguido_servo",
    "nome": "Seguido pelo Servo",
    "imagem": "assets/marcadores/seguido_servo.webp",
    "expira": "inicio_proxima_noite",
    "maxAlvosSimultaneos": 1
   },
   {
    "id": "alvo_inimigo",
    "nome": "Alvo do Inimigo",
    "imagem": "assets/marcadores/alvo_inimigo.webp",
    "expira": "apos_resolver_ataque",
    "maxAlvosSimultaneos": 1
   },
   {
    "id": "alvo_perseguidor",
    "nome": "Alvo do Perseguidor",
    "imagem": "assets/marcadores/alvo_perseguidor.webp",
    "expira": "apos_resolver_ataque",
    "maxAlvosSimultaneos": 1
   },
   {
    "id": "falso_positivo",
    "nome": "Falso positivo da Profecia",
    "imagem": "assets/marcadores/falso_positivo.webp",
    "expira": "fim_partida",
    "maxAlvosSimultaneos": 1
   },
   {
    "id": "morto",
    "nome": "Morto",
    "imagem": "assets/marcadores/morto.webp",
    "expira": "fim_partida",
    "maxAlvosSimultaneos": null
   },
   {
    "id": "ultimo_testemunho",
    "nome": "Último Testemunho utilizado",
    "imagem": "assets/marcadores/ultimo_testemunho.webp",
    "expira": "fim_partida",
    "maxAlvosSimultaneos": null
   },
   {
    "id": "poder_utilizado",
    "nome": "Poder utilizado",
    "imagem": "assets/marcadores/poder_utilizado.webp",
    "expira": "fim_partida",
    "maxAlvosSimultaneos": null
   },
   {
    "id": "executado",
    "nome": "Executado",
    "imagem": "assets/marcadores/executado.webp",
    "expira": "apos_passo_da_carpideira",
    "maxAlvosSimultaneos": 1
   }
  ],
  "cores": {
   "fundo": "#013D1A",
   "membro": "#155638",
   "visitante": "#C49A24",
   "mal": "#A52222",
   "creme": "#F5E7C9",
   "carvao": "#222222"
  },
  "prologo": {
   "titulo": "O joio entre o trigo",
   "referencia": "Inspirada em Mateus 13:24–30",
   "paragrafos": [
    "Durante muitos anos, uma pequena comunidade viveu em paz. Seus habitantes cultivavam a terra, compartilhavam o pão e colocavam seus dons a serviço uns dos outros.",
    "Mas, enquanto todos dormiam, o Inimigo semeou joio entre o trigo.",
    "Aos olhos humanos, tudo parecia igual. Aqueles que antes eram considerados irmãos agora poderiam esconder intenções sombrias.",
    "O mal aprendeu a falar como o bem, a vestir-se como o bem e até a imitar seus dons.",
    "Vocês precisarão discernir quem realmente está ao seu lado. Pois arrancar o trigo pensando ser joio pode ser tão perigoso quanto permitir que o joio continue crescendo.",
    "A noite chegou. Fechem os olhos."
   ]
  },
  "convencoesDigitais": [
   "Profecia verifica Inimigo atual; antigo Inimigo morto após sucessão não é atual. Rever se o autor definir diferente.",
   "Blefes excluem papéis reais e aparentes distribuídos.",
   "Informação falsa e afirmações abertas são decididas pelo narrador.",
   "Distribuição de referência pode ser personalizada com alerta; limite 7+ obrigatório.",
   "Distraidor só escolhe Membros ou Visitantes.",
   "Quem escolhe alguém à noite pode passar a vez, exceto o Servo.",
   "Aliados do mal veem nomes e personagens uns dos outros.",
   "Novo Inimigo recebe aliados, três blefes e o Perseguidor.",
   "Falsos aliados do Perseguidor: mesma quantidade de Demônios da referência da mesa, cada um com personagem.",
   "Aparência do Neófito respeita o limite 7+.",
   "Interpretar Línguas: a afirmação fala de uma única pessoa.",
   "Com composição sugerida, os falsos aliados seguem o número de Demônios dela."
  ]
 },
 "composicoes": [
  {
   "id": "o-falso-testemunho",
   "nome": "O falso testemunho",
   "jogadores": 5,
   "dificuldade": "iniciante",
   "noites": 2,
   "descricao": "O Incrédulo parece mal sem ser. Boa para ensinar o jogo, com vantagem para o bem.",
   "papeis": [
    "discernimento",
    "milagre",
    "conhecimento",
    "incredulo",
    "inimigo"
   ]
  },
  {
   "id": "o-pequeno-rebanho",
   "nome": "O pequeno rebanho",
   "jogadores": 5,
   "dificuldade": "iniciante",
   "noites": 2,
   "descricao": "Pouca informação, e uma delas pode vir de quem não tem poder nenhum.",
   "papeis": [
    "milagre",
    "profecia",
    "inocente",
    "neofito",
    "inimigo"
   ]
  },
  {
   "id": "o-escudo-e-a-pena",
   "nome": "O escudo e a pena",
   "jogadores": 6,
   "dificuldade": "iniciante",
   "noites": 3,
   "descricao": "A Fé resiste à noite enquanto o Escriba aponta quem é Visitante.",
   "papeis": [
    "fe",
    "profecia",
    "inocente",
    "escriba",
    "neofito",
    "inimigo"
   ]
  },
  {
   "id": "o-herdeiro-oculto",
   "nome": "O herdeiro oculto",
   "jogadores": 7,
   "dificuldade": "intermediaria",
   "noites": 3,
   "descricao": "Matar o Inimigo pode não bastar: o Usurpador espera a vez.",
   "papeis": [
    "milagre",
    "interpretar",
    "profecia",
    "anjo",
    "servo",
    "usurpador",
    "inimigo"
   ]
  },
  {
   "id": "mentes-turvas",
   "nome": "Mentes turvas",
   "jogadores": 7,
   "dificuldade": "intermediaria",
   "noites": 3,
   "descricao": "Distração contra Cura: nenhuma informação é segura.",
   "papeis": [
    "discernimento",
    "milagre",
    "interpretar",
    "cura",
    "servo",
    "distraidor",
    "inimigo"
   ]
  },
  {
   "id": "o-mal-disfarcado",
   "nome": "O mal disfarçado",
   "jogadores": 7,
   "dificuldade": "intermediaria",
   "noites": 3,
   "descricao": "O Falso Senhor engana o Discernimento, mas a Sabedoria pode revelá-lo.",
   "papeis": [
    "discernimento",
    "sabedoria",
    "milagre",
    "inocente",
    "servo",
    "falso",
    "inimigo"
   ]
  },
  {
   "id": "o-dedo-acusador",
   "nome": "O dedo acusador",
   "jogadores": 8,
   "dificuldade": "intermediaria",
   "noites": 4,
   "descricao": "Quem parece mal pode ser acusado, incrédulo ou culpado.",
   "papeis": [
    "discernimento",
    "milagre",
    "cura",
    "inocente",
    "escriba",
    "incredulo",
    "acusador",
    "inimigo"
   ]
  },
  {
   "id": "lagrimas-e-linguas",
   "nome": "Lágrimas e línguas",
   "jogadores": 9,
   "dificuldade": "intermediaria",
   "noites": 5,
   "descricao": "Os mortos contam a história, e o Inimigo pode trocar de rosto.",
   "papeis": [
    "milagre",
    "falar",
    "profecia",
    "anjo",
    "carpideira",
    "servo",
    "perseguidor",
    "usurpador",
    "inimigo"
   ]
  },
  {
   "id": "suspeitos-demais",
   "nome": "Suspeitos demais",
   "jogadores": 9,
   "dificuldade": "intermediaria",
   "noites": 4,
   "descricao": "Três jeitos de um inocente parecer culpado. O Anjo só tem uma chance.",
   "papeis": [
    "discernimento",
    "milagre",
    "cura",
    "anjo",
    "escriba",
    "incredulo",
    "perseguidor",
    "acusador",
    "inimigo"
   ]
  },
  {
   "id": "revelacoes-contraditorias",
   "nome": "Revelações contraditórias",
   "jogadores": 9,
   "dificuldade": "intermediaria",
   "noites": 4,
   "descricao": "Muitas fontes de informação, nem todas confiáveis.",
   "papeis": [
    "conhecimento",
    "discernimento",
    "fe",
    "milagre",
    "carpideira",
    "neofito",
    "perseguidor",
    "falso",
    "inimigo"
   ]
  },
  {
   "id": "o-trono-vazio",
   "nome": "O trono vazio",
   "jogadores": 10,
   "dificuldade": "intermediaria",
   "noites": 5,
   "descricao": "Investigação longa, com a sucessão sempre à espreita.",
   "papeis": [
    "conhecimento",
    "milagre",
    "profecia",
    "anjo",
    "escriba",
    "carpideira",
    "neofito",
    "perseguidor",
    "usurpador",
    "inimigo"
   ]
  },
  {
   "id": "nao-toquem-no-ungido",
   "nome": "Não toquem no ungido",
   "jogadores": 10,
   "dificuldade": "intermediaria",
   "noites": 4,
   "descricao": "Votar sem pensar pode entregar a vitória ao mal.",
   "papeis": [
    "sabedoria",
    "discernimento",
    "fe",
    "cura",
    "inocente",
    "interpretar",
    "perseguidor",
    "ungido",
    "distraidor",
    "inimigo"
   ]
  },
  {
   "id": "noite-de-sussurros",
   "nome": "Noite de sussurros",
   "jogadores": 11,
   "dificuldade": "avancada",
   "noites": 5,
   "descricao": "Distraidor e Acusador embaralham tudo, e a Cura tenta consertar.",
   "papeis": [
    "sabedoria",
    "discernimento",
    "milagre",
    "cura",
    "profecia",
    "anjo",
    "servo",
    "perseguidor",
    "distraidor",
    "acusador",
    "inimigo"
   ]
  },
  {
   "id": "rumores-e-lamentos",
   "nome": "Rumores e lamentos",
   "jogadores": 11,
   "dificuldade": "avancada",
   "noites": 6,
   "descricao": "Falsas aparências durante a vida, verdades depois da morte.",
   "papeis": [
    "discernimento",
    "milagre",
    "interpretar",
    "profecia",
    "falar",
    "carpideira",
    "incredulo",
    "servo",
    "usurpador",
    "acusador",
    "inimigo"
   ]
  },
  {
   "id": "a-sucessao-das-trevas",
   "nome": "A sucessão das trevas",
   "jogadores": 11,
   "dificuldade": "especialista",
   "noites": 6,
   "descricao": "Poderes desativados, informação falsa e um novo Inimigo possível. Favorece o mal.",
   "papeis": [
    "sabedoria",
    "discernimento",
    "profecia",
    "milagre",
    "cura",
    "carpideira",
    "neofito",
    "incredulo",
    "distraidor",
    "usurpador",
    "inimigo"
   ]
  },
  {
   "id": "a-vila-em-vigilia",
   "nome": "A vila em vigília",
   "jogadores": 12,
   "dificuldade": "avancada",
   "noites": 5,
   "descricao": "Equilíbrio entre informação, proteção e interferência.",
   "papeis": [
    "discernimento",
    "milagre",
    "cura",
    "profecia",
    "inocente",
    "escriba",
    "carpideira",
    "servo",
    "perseguidor",
    "distraidor",
    "acusador",
    "inimigo"
   ]
  },
  {
   "id": "o-rei-sem-rosto",
   "nome": "O rei sem rosto",
   "jogadores": 13,
   "dificuldade": "avancada",
   "noites": 6,
   "descricao": "O mal lê o livro e ainda pode trocar de líder.",
   "papeis": [
    "conhecimento",
    "discernimento",
    "milagre",
    "falar",
    "profecia",
    "anjo",
    "escriba",
    "neofito",
    "servo",
    "perseguidor",
    "usurpador",
    "falso",
    "inimigo"
   ]
  },
  {
   "id": "a-coroa-e-a-uncao",
   "nome": "A coroa e a unção",
   "jogadores": 13,
   "dificuldade": "especialista",
   "noites": 6,
   "descricao": "O Usurpador quer a coroa, e o Ungido não pode cair pelo voto.",
   "papeis": [
    "conhecimento",
    "discernimento",
    "milagre",
    "interpretar",
    "profecia",
    "anjo",
    "carpideira",
    "servo",
    "perseguidor",
    "ungido",
    "usurpador",
    "acusador",
    "inimigo"
   ]
  },
  {
   "id": "a-comunidade-dividida",
   "nome": "A comunidade dividida",
   "jogadores": 14,
   "dificuldade": "avancada",
   "noites": 7,
   "descricao": "Partida longa, com 8 Membros e 2 Demônios: fora da tabela do manual, de propósito.",
   "papeis": [
    "discernimento",
    "milagre",
    "interpretar",
    "cura",
    "profecia",
    "anjo",
    "escriba",
    "carpideira",
    "neofito",
    "servo",
    "perseguidor",
    "distraidor",
    "usurpador",
    "inimigo"
   ]
  },
  {
   "id": "tres-vozes-do-mal",
   "nome": "Três vozes do mal",
   "jogadores": 14,
   "dificuldade": "especialista",
   "noites": 6,
   "descricao": "Três Demônios agindo toda noite. Mesa difícil para o bem.",
   "papeis": [
    "discernimento",
    "milagre",
    "interpretar",
    "cura",
    "profecia",
    "anjo",
    "escriba",
    "neofito",
    "servo",
    "perseguidor",
    "distraidor",
    "falso",
    "acusador",
    "inimigo"
   ]
  },
  {
   "id": "a-grande-colheita",
   "nome": "A grande colheita",
   "jogadores": 15,
   "dificuldade": "especialista",
   "noites": 6,
   "descricao": "Quase tudo em jogo ao mesmo tempo.",
   "papeis": [
    "discernimento",
    "milagre",
    "interpretar",
    "cura",
    "profecia",
    "anjo",
    "escriba",
    "carpideira",
    "neofito",
    "servo",
    "perseguidor",
    "distraidor",
    "falso",
    "acusador",
    "inimigo"
   ]
  },
  {
   "id": "antes-da-ceifa",
   "nome": "Antes da ceifa",
   "jogadores": 15,
   "dificuldade": "especialista",
   "noites": 6,
   "descricao": "Inocente e Ungido fazem cada indicação ser um risco.",
   "papeis": [
    "discernimento",
    "milagre",
    "interpretar",
    "cura",
    "profecia",
    "inocente",
    "escriba",
    "carpideira",
    "servo",
    "perseguidor",
    "ungido",
    "distraidor",
    "falso",
    "acusador",
    "inimigo"
   ]
  }
 ]
};
  if (typeof module !== 'undefined' && module.exports) module.exports = raiz.JOIO_DADOS;
})(typeof globalThis !== 'undefined' ? globalThis : this);
