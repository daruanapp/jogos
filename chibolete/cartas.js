// Chibolete: os 21 locais da Bíblia, com 10 personagens cada. Os do mundo de hoje ficam em hoje.js.
// Cada personagem: [nome, participação na história, referência, aviso opcional].
// INF marca presença que o texto não afirma de forma direta.
const INF = 'Presença inferida pelo contexto';

const LOCAIS = [
  { nome: 'Arca de Noé', ref: 'Gênesis 6–8', p: [
    ['Noé', 'Construiu a arca como Deus mandou e entrou nela com a família e os animais.', 'Gênesis 6:13–22'],
    ['Esposa de Noé', 'Entrou na arca com o marido, os três filhos e as noras.', 'Gênesis 7:7, 13'],
    ['Sem', 'Filho de Noé. Entrou na arca com a esposa e saiu dela para recomeçar a vida.', 'Gênesis 7:13; 8:18'],
    ['Cam', 'Filho de Noé e pai de Canaã. Passou o dilúvio na arca com os irmãos.', 'Gênesis 7:13; 9:18'],
    ['Jafé', 'Filho de Noé. Viveu na arca com a família enquanto as águas cobriam a terra.', 'Gênesis 7:13'],
    ['Esposa de Sem', 'Nora de Noé. A Bíblia não diz seu nome, mas conta que ela estava na arca.', 'Gênesis 7:13'],
    ['Esposa de Cam', 'Nora de Noé. Saiu da arca com a família quando a terra secou.', 'Gênesis 7:13; 8:18'],
    ['Esposa de Jafé', 'Nora de Noé. Foi uma das oito pessoas salvas na arca.', 'Gênesis 7:13; 1 Pedro 3:20'],
    ['Pomba', 'Solta por Noé, voltou com uma folha nova de oliveira no bico.', 'Gênesis 8:8–12'],
    ['Corvo', 'Primeira ave solta por Noé. Ficou indo e voltando até as águas secarem.', 'Gênesis 8:6–7']
  ]},
  { nome: 'Propriedade de Labão', det: 'Harã', ref: 'Gênesis 29–31', p: [
    ['Labão', 'Dono dos rebanhos. Trocou as filhas no casamento e enganou o genro.', 'Gênesis 29:21–27; 31:7'],
    ['Jacó', 'Trabalhou vinte anos para o tio, catorze deles para se casar com as duas filhas.', 'Gênesis 29:18–30; 31:41'],
    ['Raquel', 'Pastora de ovelhas. Na fuga, escondeu os ídolos do pai.', 'Gênesis 29:9–12; 31:19, 34'],
    ['Lia', 'Filha mais velha de Labão. Foi dada a Jacó no lugar da irmã.', 'Gênesis 29:16, 23–25'],
    ['Bila', 'Serva que Labão deu a Raquel. Teve dois filhos com Jacó: Dã e Naftali.', 'Gênesis 29:29; 30:3–8'],
    ['Zilpa', 'Serva que Labão deu a Lia. Teve dois filhos com Jacó: Gade e Aser.', 'Gênesis 29:24; 30:9–13'],
    ['José', 'Filho que Raquel esperou por anos. Era criança quando a família partiu.', 'Gênesis 30:22–25'],
    ['Rúben', 'Filho mais velho de Jacó. Achou mandrágoras no campo e as levou à mãe.', 'Gênesis 29:32; 30:14'],
    ['Judá', 'Quarto filho de Lia. Quando ele nasceu, a mãe disse que louvaria ao Senhor.', 'Gênesis 29:35'],
    ['Diná', 'Filha de Lia e Jacó, nascida depois de seis irmãos por parte de mãe.', 'Gênesis 30:19–21']
  ]},
  { nome: 'Palácio do Faraó', ref: 'Gênesis 40–41; Êxodo 2–10', p: [
    ['Faraó da época de José', 'Sonhou com vacas e espigas e pôs um ex-prisioneiro para governar o Egito.', 'Gênesis 41:1–7, 39–43'],
    ['Faraó da época de Moisés', 'Recusou várias vezes deixar os hebreus partirem, apesar das pragas.', 'Êxodo 5:1–2; 7:13–14'],
    ['José do Egito', 'Saiu da prisão para explicar os sonhos do rei e tornou-se governador.', 'Gênesis 41:14–41'],
    ['Moisés', 'Enfrentou o rei e exigiu, em nome de Deus, a saída do seu povo.', 'Êxodo 5:1; 7:10'],
    ['Arão', 'Falava pelo irmão diante do rei. Sua vara virou serpente.', 'Êxodo 7:1–2, 10'],
    ['Filha do Faraó', 'Encontrou um bebê hebreu em um cesto no rio e o criou como filho.', 'Êxodo 2:5–10'],
    ['Copeiro-chefe', 'Servia o vinho do rei. Demorou dois anos para se lembrar de José.', 'Gênesis 40:21–23; 41:1, 9–13'],
    ['Padeiro-chefe', 'Sonhou com três cestos de pão na cabeça e foi condenado pelo rei.', 'Gênesis 40:16–22'],
    ['Mago do Egito', 'Imitou os primeiros sinais com seus encantamentos, até não conseguir mais.', 'Êxodo 7:11, 22; 8:18'],
    ['Oficial que pediu a libertação dos hebreus', 'Avisou o rei que o Egito estava arruinado e pediu que deixasse o povo ir.', 'Êxodo 10:7']
  ]},
  { nome: 'Travessia do Mar Vermelho', ref: 'Êxodo 14–15', p: [
    ['Moisés', 'Estendeu a mão sobre o mar, e as águas se abriram para o povo passar.', 'Êxodo 14:21–22'],
    ['Arão', 'Liderou com o irmão a saída do Egito. O texto não conta o que ele fez no mar.', 'Êxodo 12:50–51', INF],
    ['Miriã', 'Profetisa. Pegou um tamborim e liderou o canto depois da travessia.', 'Êxodo 15:20–21'],
    ['Faraó', 'Arrependeu-se de libertar os hebreus e foi atrás deles com o exército.', 'Êxodo 14:5–9'],
    ['Josué', 'Jovem auxiliar de Moisés, que mais tarde lideraria o povo.', 'Êxodo 33:11', INF],
    ['Capitão dos carros egípcios', 'Comandava os carros de guerra na perseguição aos israelitas.', 'Êxodo 14:7; 15:4'],
    ['Condutor de carro egípcio', 'Entrou no mar atrás do povo, e as rodas do seu carro travaram.', 'Êxodo 14:23–25'],
    ['Soldado egípcio', 'Quis fugir ao perceber que o Senhor lutava por Israel.', 'Êxodo 14:25'],
    ['Mulher com tamborim', 'Saiu dançando com Miriã para celebrar a chegada ao outro lado.', 'Êxodo 15:20'],
    ['Israelita que temeu os egípcios', 'Ao ver o exército, reclamou que era melhor ter ficado no Egito.', 'Êxodo 14:10–12']
  ]},
  { nome: 'Monte Sinai', det: 'e acampamento', ref: 'Êxodo 19–35', p: [
    ['Moisés', 'Subiu ao monte e recebeu de Deus as tábuas da lei.', 'Êxodo 24:12–18; 31:18'],
    ['Arão', 'Enquanto o irmão demorava, fez um bezerro de ouro a pedido do povo.', 'Êxodo 32:1–4'],
    ['Josué', 'Auxiliar de Moisés. Na descida, achou que a gritaria do povo era de guerra.', 'Êxodo 24:13; 32:17'],
    ['Hur', 'Ficou no acampamento com Arão para resolver as questões do povo.', 'Êxodo 24:14'],
    ['Nadabe', 'Filho de Arão. Subiu parte do monte e teve uma visão de Deus.', 'Êxodo 24:1, 9–11'],
    ['Abiú', 'Filho de Arão. Comeu e bebeu no monte com os líderes de Israel.', 'Êxodo 24:9–11'],
    ['Bezalel', 'Artesão escolhido por Deus para trabalhar na construção do Tabernáculo.', 'Êxodo 31:1–5'],
    ['Aoliabe', 'Ajudante de Bezalel. Sabia gravar, desenhar e bordar.', 'Êxodo 31:6; 38:23'],
    ['Ancião de Israel', 'Um dos setenta líderes que subiram parte do monte com Moisés.', 'Êxodo 24:1, 9'],
    ['Israelita que entregou ouro para o bezerro', 'Tirou os brincos de ouro e os entregou para fazer o ídolo.', 'Êxodo 32:2–3']
  ]},
  { nome: 'Muralhas de Jericó', ref: 'Josué 2; 6–7', p: [
    ['Josué', 'Comandou as voltas ao redor da cidade até as muralhas caírem.', 'Josué 6:2–20'],
    ['Raabe', 'Escondeu dois homens de Israel e marcou a casa com um cordão vermelho.', 'Josué 2:4–6, 17–21'],
    ['Pai de Raabe', 'Ficou na casa da filha durante a queda da cidade e foi salvo com ela.', 'Josué 2:13, 18; 6:23'],
    ['Mãe de Raabe', 'A filha pediu que sua vida fosse poupada, e ela saiu em segurança.', 'Josué 2:12–13; 6:23'],
    ['Rei de Jericó', 'Soube que havia israelitas na cidade e mandou entregá-los.', 'Josué 2:2–3'],
    ['Enviado de Josué', 'Entrou na cidade em segredo e desceu o muro por uma corda.', 'Josué 2:1, 15; 6:25'],
    ['Mensageiro do rei', 'Exigiu que Raabe entregasse os homens que estavam na casa dela.', 'Josué 2:3–5'],
    ['Sacerdote com trombeta', 'Tocou a trombeta de chifre à frente da Arca, dia após dia.', 'Josué 6:4–13'],
    ['Sacerdote carregador da Arca', 'Levou a Arca da aliança ao redor da cidade por sete dias.', 'Josué 6:6–15'],
    ['Acã', 'Pegou às escondidas uma capa, prata e ouro da cidade conquistada.', 'Josué 7:1, 20–21']
  ]},
  { nome: 'Vale de Elá', ref: '1 Samuel 17', p: [
    ['Davi', 'Jovem pastor que enfrentou o gigante com uma funda e cinco pedras.', '1 Samuel 17:40–50'],
    ['Golias', 'Guerreiro gigante que desafiou Israel por quarenta dias.', '1 Samuel 17:4–16'],
    ['Saul', 'Rei de Israel. Ofereceu a própria armadura a Davi, que não se acostumou.', '1 Samuel 17:38–39'],
    ['Abner', 'Comandante do exército. Levou Davi ao rei depois da vitória.', '1 Samuel 17:55–57'],
    ['Eliabe', 'Irmão mais velho de Davi. Ficou irritado ao vê-lo no acampamento.', '1 Samuel 17:28'],
    ['Abinadabe', 'Segundo filho de Jessé. Estava no exército quando Davi trouxe comida.', '1 Samuel 17:13, 17–18'],
    ['Samá', 'Terceiro filho de Jessé. Seguiu o rei para a guerra com dois irmãos.', '1 Samuel 17:13–14'],
    ['Escudeiro de Golias', 'Ia à frente do gigante carregando o escudo dele.', '1 Samuel 17:7, 41'],
    ['Soldado israelita', 'Fugia do gigante e comentava a recompensa prometida pelo rei.', '1 Samuel 17:24–25'],
    ['Soldado filisteu', 'Confiava no seu campeão, mas fugiu quando o viu cair.', '1 Samuel 17:51']
  ]},
  { nome: 'Palácio de Salomão', ref: '1 Reis 2–4; 10', p: [
    ['Salomão', 'Rei conhecido pela sabedoria. Julgou o caso de duas mulheres e um bebê.', '1 Reis 3:16–28'],
    ['Rainha de Sabá', 'Veio de longe com ouro e perguntas difíceis para testar o rei.', '1 Reis 10:1–10'],
    ['Mãe verdadeira', 'Preferiu entregar o bebê à outra mulher a vê-lo morrer.', '1 Reis 3:26'],
    ['Falsa mãe', 'Disse que o bebê vivo era dela e aceitou que ele fosse dividido.', '1 Reis 3:22–26'],
    ['Bate-Seba', 'Mãe do rei. Foi recebida com um trono à direita do filho.', '1 Reis 2:19'],
    ['Benaia', 'Homem de confiança do rei, que o pôs no comando do exército.', '1 Reis 2:35; 4:4'],
    ['Zadoque', 'Foi posto pelo rei como sacerdote no lugar de Abiatar.', '1 Reis 2:35'],
    ['Servo que trouxe a espada', 'Levou a espada ao rei durante o julgamento das duas mulheres.', '1 Reis 3:24', 'O texto não diz quem trouxe a espada'],
    ['Aisar', 'Era o responsável pela administração do palácio do rei.', '1 Reis 4:6'],
    ['Copeiro do rei', 'Fazia parte do serviço à mesa que impressionou a rainha visitante.', '1 Reis 10:4–5']
  ]},
  { nome: 'Fornalha Ardente', ref: 'Daniel 3', p: [
    ['Sadraque', 'Recusou-se a adorar a estátua de ouro e foi lançado no fogo.', 'Daniel 3:12–21'],
    ['Mesaque', 'Disse ao rei, com os amigos, que Deus podia livrá-los do fogo.', 'Daniel 3:16–18'],
    ['Abede-Nego', 'Saiu do fogo com os amigos sem nem cheiro de queimado.', 'Daniel 3:26–27'],
    ['Nabucodonosor', 'Rei da Babilônia. Mandou aquecer o forno sete vezes mais.', 'Daniel 3:1, 19'],
    ['Conselheiro do rei', 'Confirmou ao rei que só três homens tinham sido lançados no fogo.', 'Daniel 3:24'],
    ['Arauto do rei', 'Anunciou em voz alta que todos deviam se curvar ao som da música.', 'Daniel 3:4–6'],
    ['Acusador caldeu', 'Denunciou os três jovens por não adorarem a estátua.', 'Daniel 3:8–12'],
    ['Sátrapa', 'Autoridade convocada para a festa da estátua. Viu os jovens ilesos.', 'Daniel 3:2–3, 27'],
    ['Músico', 'Tocava o instrumento que dava o sinal para todos se curvarem.', 'Daniel 3:5–7', 'O texto cita os instrumentos, não os músicos'],
    ['Soldado que amarrou os três jovens', 'Lançou os jovens no forno e foi atingido pelas chamas.', 'Daniel 3:20–22']
  ]},
  { nome: 'Palácio de Susã', ref: 'Ester 1–8', p: [
    ['Ester', 'Rainha que arriscou a vida ao procurar o rei sem ser chamada.', 'Ester 4:11, 16; 5:1–2'],
    ['Assuero', 'Rei que estendeu o cetro de ouro para receber a rainha.', 'Ester 1:1–2; 5:2'],
    ['Mardoqueu', 'Criou Ester como filha e se recusou a se curvar diante de Hamã.', 'Ester 2:7; 3:2'],
    ['Hamã', 'Alto oficial do rei que planejou destruir todos os judeus.', 'Ester 3:1–6'],
    ['Vasti', 'Rainha que se recusou a aparecer no banquete e perdeu a posição.', 'Ester 1:10–19'],
    ['Hegai', 'Cuidava das moças do palácio e deu a Ester o melhor lugar.', 'Ester 2:8–9'],
    ['Hatá', 'Servo que levava as mensagens entre Ester e Mardoqueu.', 'Ester 4:5–10'],
    ['Harbona', 'Oficial do rei que revelou a existência da forca preparada por Hamã.', 'Ester 7:9'],
    ['Bigtã', 'Guarda da porta que conspirou contra o rei e foi descoberto.', 'Ester 2:21–23'],
    ['Servo que leu as crônicas ao rei', 'Numa noite de insônia, leu o registro que lembrava Mardoqueu.', 'Ester 6:1–3', 'O texto não diz quem fez a leitura']
  ]},
  { nome: 'Cidade de Belém', ref: 'Rute 1–4; 1 Samuel 16; Mateus 2; Lucas 2', p: [
    ['Rute', 'Moabita que colheu espigas nos campos e se casou com Boaz.', 'Rute 2:2–3; 4:13'],
    ['Noemi', 'Voltou viúva para sua terra e orientou a nora Rute.', 'Rute 1:19–22; 3:1–4'],
    ['Boaz', 'Dono do campo. Protegeu Rute e se casou com ela.', 'Rute 2:8–12; 4:9–13'],
    ['Jessé', 'Apresentou sete filhos ao profeta antes de chamar o mais novo.', '1 Samuel 16:10–11'],
    ['Samuel', 'Profeta enviado para ungir um novo rei entre os filhos de Jessé.', '1 Samuel 16:1–13'],
    ['Davi', 'Filho mais novo. Foi chamado do meio das ovelhas e ungido.', '1 Samuel 16:11–13'],
    ['Maria', 'Deu à luz Jesus e o deitou em uma manjedoura.', 'Lucas 2:6–7'],
    ['José', 'Viajou com Maria até a cidade de sua família por causa do censo.', 'Lucas 2:4–5'],
    ['Pastor de ovelhas', 'Ouviu o anúncio do anjo no campo e correu para ver o bebê.', 'Lucas 2:8–16'],
    ['Mago do Oriente', 'Seguiu a estrela e trouxe ouro, incenso e mirra.', 'Mateus 2:1–11']
  ]},
  { nome: 'Rio Jordão', ref: 'Josué 3; 2 Reis 2 e 5; Mateus 3; Lucas 3; João 1', p: [
    ['Josué', 'Guiou o povo na travessia do rio, que parou de correr.', 'Josué 3:5–17'],
    ['Sacerdote carregador da Arca', 'Quando seus pés tocaram a água, o rio parou para o povo passar.', 'Josué 3:13–17'],
    ['Elias', 'Bateu com a capa nas águas e atravessou em terra seca.', '2 Reis 2:8'],
    ['Eliseu', 'Pegou a capa do mestre, bateu nas águas e atravessou de volta.', '2 Reis 2:13–14'],
    ['Naamã', 'Comandante da Síria. Mergulhou sete vezes e foi curado da lepra.', '2 Reis 5:1, 14'],
    ['João Batista', 'Pregava no deserto e batizava o povo no rio.', 'Mateus 3:1–6'],
    ['André', 'Era discípulo de João Batista quando começou a seguir Jesus.', 'João 1:35–40'],
    ['Fariseu', 'Foi até João Batista e ouviu uma dura repreensão.', 'Mateus 3:7'],
    ['Cobrador de impostos', 'Veio se batizar e ouviu que não devia cobrar além do certo.', 'Lucas 3:12–13'],
    ['Soldado', 'Perguntou o que fazer e ouviu que não devia extorquir ninguém.', 'Lucas 3:14']
  ]},
  { nome: 'Casamento em Caná', ref: 'João 1–2', p: [
    ['Maria', 'Mãe de Jesus. Percebeu que o vinho tinha acabado e avisou o filho.', 'João 2:1–5'],
    ['Noivo', 'Foi elogiado por ter guardado o melhor vinho para o fim.', 'João 2:9–10'],
    ['Noiva', 'Celebrava seu casamento quando o vinho da festa acabou.', 'João 2:1–3', INF],
    ['Mestre-sala', 'Responsável pela festa. Provou o vinho sem saber de onde vinha.', 'João 2:8–10'],
    ['Servo que encheu as talhas', 'Encheu seis potes de pedra com água até a borda.', 'João 2:6–7'],
    ['Servo que levou a bebida', 'Levou a bebida ao mestre-sala e sabia de onde ela vinha.', 'João 2:8–9'],
    ['Pedro', 'Um dos primeiros discípulos. Eles foram convidados para a festa.', 'João 1:40–42; 2:2', INF],
    ['André', 'Tinha levado o irmão Pedro a Jesus. Os discípulos foram à festa.', 'João 1:40–42; 2:2', INF],
    ['Filipe', 'Tinha acabado de ser chamado por Jesus, que levou os discípulos à festa.', 'João 1:43; 2:2', INF],
    ['Natanael', 'Era dali mesmo e conheceu Jesus por meio de Filipe.', 'João 1:45–49; 21:2', INF]
  ]},
  { nome: 'Mar da Galileia', ref: 'Marcos 1; João 6 e 21', p: [
    ['Pedro', 'Pescador. Pulou na água quando soube que Jesus estava na praia.', 'Marcos 1:16–18; João 21:7'],
    ['André', 'Pescador, irmão de Pedro. Deixou as redes para seguir Jesus.', 'Marcos 1:16–18'],
    ['Tiago', 'Consertava redes no barco do pai quando foi chamado por Jesus.', 'Marcos 1:19–20'],
    ['João', 'Filho de Zebedeu. Largou o barco com o irmão para seguir Jesus.', 'Marcos 1:19–20'],
    ['Zebedeu', 'Pai de Tiago e João. Ficou no barco quando os filhos partiram.', 'Marcos 1:20'],
    ['Empregado de Zebedeu', 'Trabalhava na pesca e ficou no barco com o patrão.', 'Marcos 1:20'],
    ['Menino dos pães e peixes', 'Tinha cinco pães e dois peixinhos, que alimentaram uma multidão.', 'João 6:9–13'],
    ['Filipe', 'Calculou que duzentos denários não comprariam pão para todos.', 'João 6:5–7'],
    ['Tomé', 'Estava na pesca em que a rede veio cheia de peixes grandes.', 'João 21:2–11'],
    ['Natanael', 'Passou a noite pescando com os outros sem pegar nada.', 'João 21:2–6']
  ]},
  { nome: 'Betânia', det: 'aldeia de Lázaro', ref: 'João 11–12; Mateus 26', p: [
    ['Lázaro', 'Morto havia quatro dias, saiu do túmulo quando Jesus o chamou.', 'João 11:17, 43–44'],
    ['Marta', 'Correu ao encontro de Jesus e, depois, servia no jantar.', 'João 11:20; 12:2'],
    ['Maria, irmã de Lázaro', 'Derramou perfume caro nos pés de Jesus e os enxugou com os cabelos.', 'João 12:3'],
    ['Judas Iscariotes', 'Reclamou do perfume, que valia trezentos denários.', 'João 12:4–6'],
    ['Simão, o leproso', 'Dono da casa onde uma mulher derramou perfume sobre Jesus.', 'Mateus 26:6–7'],
    ['Tomé', 'Chamou os outros discípulos para irem com Jesus, mesmo com risco de morte.', 'João 11:16', INF],
    ['Discípulo de Jesus', 'Achou que o perfume deveria ter sido vendido para ajudar os pobres.', 'Mateus 26:8–9'],
    ['Visitante que consolava as irmãs', 'Estava com a família de luto e seguiu Maria quando ela saiu.', 'João 11:19, 31'],
    ['Visitante que foi ver Lázaro', 'Foi até lá para ver o homem que tinha voltado a viver.', 'João 12:9'],
    ['Testemunha que contou o milagre aos fariseus', 'Viu o que aconteceu no túmulo e levou a notícia aos fariseus.', 'João 11:45–46']
  ]},
  { nome: 'Templo de Jerusalém', ref: 'Lucas 1–2 e 21; João 2; Atos 3', p: [
    ['Zacarias', 'Sacerdote que ficou mudo depois de ver um anjo ao lado do altar.', 'Lucas 1:8–22'],
    ['Simeão', 'Esperava o consolo de Israel e segurou o menino Jesus nos braços.', 'Lucas 2:25–32'],
    ['Ana, a profetisa', 'Viúva idosa que servia a Deus ali com jejuns e orações.', 'Lucas 2:36–38'],
    ['Viúva pobre', 'Ofertou duas moedinhas, tudo o que tinha para viver.', 'Lucas 21:1–4'],
    ['Cambista', 'Trocava dinheiro no pátio até Jesus virar sua mesa.', 'João 2:14–15'],
    ['Vendedor de pombas', 'Vendia aves no pátio e recebeu ordem de tirá-las dali.', 'João 2:14–16'],
    ['Mestre da lei', 'Conversou com Jesus, então com doze anos, e se admirou das respostas.', 'Lucas 2:42–47'],
    ['Pedro', 'Sem prata nem ouro para dar, ajudou um homem que não andava a se levantar.', 'Atos 3:6–7'],
    ['João', 'Chegava com Pedro para a oração da tarde quando viram um homem na porta.', 'Atos 3:1–4'],
    ['Homem curado junto à Porta Formosa', 'Pedia esmola na entrada e acabou andando, saltando e louvando a Deus.', 'Atos 3:2–8']
  ]},
  { nome: 'Cenáculo', det: 'Última Ceia', ref: 'Mateus 10 e 26; Lucas 22; João 13–14', p: [
    ['Pedro', 'Não queria deixar Jesus lavar seus pés e disse que daria a vida por ele.', 'João 13:6–9, 37'],
    ['João', 'Foi enviado com Pedro para preparar a refeição da Páscoa.', 'Lucas 22:8–13'],
    ['Tiago', 'Filho de Zebedeu. Estava à mesa com os doze naquela noite.', 'Mateus 10:2; 26:20'],
    ['André', 'Irmão de Pedro. Como os outros, perguntou se ele seria o traidor.', 'Mateus 10:2; 26:21–22'],
    ['Filipe', 'Pediu a Jesus que mostrasse o Pai aos discípulos.', 'João 14:8'],
    ['Tomé', 'Disse que não sabia para onde Jesus ia nem conhecia o caminho.', 'João 14:5'],
    ['Mateus', 'Ex-cobrador de impostos. Comeu o pão e bebeu do cálice com os doze.', 'Mateus 10:3; 26:26–27'],
    ['Judas Iscariotes', 'Recebeu um pedaço de pão de Jesus e saiu no meio da noite.', 'João 13:26–30'],
    ['Judas (não o Iscariotes)', 'Perguntou por que Jesus se mostraria a eles e não ao mundo.', 'João 14:22', 'Pela tradição, identificado com Tadeu'],
    ['Dono da casa', 'Mostrou a grande sala do andar de cima, já arrumada.', 'Lucas 22:11–12']
  ]},
  { nome: 'Jardim do Sepulcro', ref: 'Mateus 27–28; Marcos 16; Lucas 24; João 19–20', p: [
    ['Maria Madalena', 'Chorava junto ao túmulo e confundiu Jesus com o jardineiro.', 'João 20:11–16'],
    ['Maria, mãe de Tiago', 'Levou perfumes bem cedo e encontrou a pedra removida.', 'Marcos 16:1–4'],
    ['Salomé', 'No caminho, perguntava com as amigas quem tiraria a pedra da entrada.', 'Marcos 16:1–3'],
    ['Joana', 'Contou aos apóstolos o que tinha visto, mas eles não acreditaram.', 'Lucas 24:10–11'],
    ['Pedro', 'Entrou primeiro no túmulo e viu os panos de linho.', 'João 20:6–7'],
    ['João', 'Correu mais rápido que Pedro, mas esperou do lado de fora.', 'João 20:3–5', 'Pela tradição, o discípulo amado'],
    ['Anjo', 'Removeu a pedra e disse às mulheres que não tivessem medo.', 'Mateus 28:2–5'],
    ['Guarda do sepulcro', 'Vigiava a entrada e tremeu de medo quando o anjo apareceu.', 'Mateus 27:65–66; 28:4'],
    ['José de Arimateia', 'Pediu o corpo de Jesus a Pilatos e o pôs em seu túmulo novo.', 'Mateus 27:57–60'],
    ['Nicodemos', 'Levou uma grande mistura de mirra e aloés para o sepultamento.', 'João 19:39–40']
  ]},
  { nome: 'Cidade de Filipos', ref: 'Atos 16', p: [
    ['Paulo', 'Cantava hinos na prisão quando um terremoto abriu as portas.', 'Atos 16:25–28'],
    ['Silas', 'Foi açoitado e preso com Paulo, e orava com ele à meia-noite.', 'Atos 16:22–25'],
    ['Lídia', 'Vendedora de tecido púrpura. Abriu sua casa para os missionários.', 'Atos 16:14–15'],
    ['Carcereiro', 'Prendeu os missionários no tronco e, na mesma noite, creu em Jesus.', 'Atos 16:23–24, 30–34'],
    ['Jovem escravizada que fazia adivinhações', 'Seguia os missionários gritando quem eles eram.', 'Atos 16:16–18'],
    ['Dono da jovem escravizada', 'Perdeu o lucro das adivinhações e arrastou os missionários até a praça.', 'Atos 16:19'],
    ['Magistrado romano', 'Mandou açoitar os missionários e teve medo ao saber que eram romanos.', 'Atos 16:22, 38–39'],
    ['Oficial de justiça', 'Levou ao carcereiro a ordem de soltar os missionários.', 'Atos 16:35–36'],
    ['Prisioneiro', 'Ouvia os hinos à noite quando suas correntes se soltaram.', 'Atos 16:25–26'],
    ['Familiar do carcereiro', 'Ouviu a mensagem em casa e foi batizado naquela mesma noite.', 'Atos 16:32–34']
  ]},
  { nome: 'Navio de Paulo', ref: 'Atos 27', p: [
    ['Paulo', 'Prisioneiro que animou todos na tempestade e os convenceu a comer.', 'Atos 27:21–25, 33–36'],
    ['Júlio, o centurião', 'Oficial romano que cuidava dos presos e quis salvar Paulo.', 'Atos 27:1–3, 43'],
    ['Aristarco', 'Macedônio de Tessalônica que acompanhou Paulo na viagem.', 'Atos 27:2'],
    ['Lucas', 'Companheiro de Paulo que narra a viagem como quem estava a bordo.', 'Atos 27:1–2', 'Pela tradição, o narrador de Atos'],
    ['Piloto do navio', 'Quis seguir viagem, apesar do aviso de Paulo sobre o perigo.', 'Atos 27:10–12'],
    ['Dono do navio', 'O centurião confiou mais nele e no piloto do que em Paulo.', 'Atos 27:11'],
    ['Marinheiro que tentou fugir', 'Baixou o bote fingindo que ia lançar âncoras.', 'Atos 27:30'],
    ['Marinheiro que mediu a profundidade', 'Lançou a sonda e percebeu que a terra estava perto.', 'Atos 27:27–28'],
    ['Soldado romano', 'Cortou as cordas do bote para ninguém abandonar o navio.', 'Atos 27:31–32'],
    ['Outro prisioneiro', 'Viajava preso para a Itália e chegou vivo à praia no naufrágio.', 'Atos 27:1, 42–44']
  ]},
  { nome: 'Cova dos Leões', ref: 'Daniel 6', p: [
    ['Daniel', 'Continuou orando três vezes ao dia, mesmo com a proibição do rei.', 'Daniel 6:10'],
    ['Rei Dario', 'Passou a noite sem dormir e correu até a cova ao amanhecer.', 'Daniel 6:18–20'],
    ['Anjo', 'Foi enviado por Deus para fechar a boca dos leões.', 'Daniel 6:22'],
    ['Leão', 'Passou a noite na cova com Daniel e não fez nenhum mal a ele.', 'Daniel 6:22'],
    ['Supervisor invejoso', 'Procurou um motivo para acusar Daniel e não achou nenhum.', 'Daniel 6:3–4'],
    ['Sátrapa que pediu o decreto', 'Convenceu o rei a proibir orações a qualquer outro por trinta dias.', 'Daniel 6:6–9'],
    ['Homem que flagrou Daniel orando', 'Foi com o grupo até a casa dele e o encontrou em oração.', 'Daniel 6:11'],
    ['Servo que fechou a cova com a pedra', 'Pôs a pedra na entrada, que o rei selou com seu anel.', 'Daniel 6:17', INF],
    ['Servo que tirou Daniel da cova', 'Puxou Daniel para fora e viu que ele não estava ferido.', 'Daniel 6:23', INF],
    ['Mensageiro que levou o novo decreto', 'Espalhou a ordem de respeitar o Deus de Daniel.', 'Daniel 6:25–27', INF]
  ]}
];

// Dicas do espia: mesmo tamanho aproximado das descrições, sorteadas a cada rodada.
// Nenhuma cita uma história que seja um dos 21 locais.
const DICAS = [
  ['Os gibeonitas enganaram com pão velho. Dê detalhes que sirvam em qualquer lugar.', 'Josué 9:4–6'],
  ['A fala denunciou os fugitivos de Efraim. Responda curto e sem hesitar.', 'Juízes 12:5–6'],
  ['Husai ganhou a confiança de Absalão falando com calma. Concorde e soe seguro.', '2 Samuel 16:16–19'],
  ['Davi se fingiu de louco para escapar em Gate. Se apertarem, faça todos rirem.', '1 Samuel 21:13–15'],
  ['Jacó se passou por Esaú, mas a voz quase o entregou. Imite o jeito dos outros.', 'Gênesis 27:15–23'],
  ['Mical pôs um boneco na cama para ganhar tempo. Enrole antes de responder.', '1 Samuel 19:13–16'],
  ['Moisés mandou doze homens observarem a terra. Escute muito e fale pouco.', 'Números 13:17–20'],
  ['Neemias examinou os muros sem contar a ninguém. Guarde seus palpites.', 'Neemias 2:12–16'],
  ['Um rei se disfarçou para entrar na batalha. Fique no meio, sem chamar atenção.', '1 Reis 22:30'],
  ['Um profeta cobriu os olhos e esperou o rei passar. Só se revele na hora certa.', '1 Reis 20:38–41']
];
