// Sábios da Babilônia: os 300 fragmentos e as 40 estruturas de sonho.
// A posição define o número do fragmento, que as partidas em andamento usam: troque uma linha, mas não mude a ordem nem apague.
// O artigo faz parte da frase do sonho e não precisa ser adivinhado.
const LISTAS = {
  animal: `
    uma capivara
    um camelo
    uma galinha
    um pinguim
    uma girafa
    um elefante
    um jacaré
    um macaco
    um leão
    uma zebra
    um burro
    uma cobra
    um pato
    uma vaca
    um porco
    uma tartaruga
    um sapo
    um avestruz
    um coelho
    um cachorro
    um polvo
    um caranguejo
    uma borboleta
    um hipopótamo
    um canguru
    um peixe
    uma baleia
    um golfinho
    um tubarão
    um morcego
    uma coruja
    uma águia
    uma aranha
    uma formiga
    uma abelha
    um escorpião
    uma lagartixa
    uma cabra
    uma ovelha
    um cavalo
    um urso
    um rinoceronte
    um esquilo
    um porco-espinho
    um flamingo
    um pavão
    uma minhoca
    uma lesma
    uma foca
    um hamster
  `,
  objeto: `
    uma fralda
    uma privada
    um violão
    uma vassoura
    um chinelo
    uma panela
    uma dentadura
    uma bicicleta
    uma coroa
    um guarda-chuva
    um travesseiro
    uma escova de dentes
    uma geladeira
    um telefone
    uma chave
    um espelho
    uma trombeta
    um capacete
    uma mala
    uma banana
    uma espada
    uma melancia
    uma lanterna
    um rolo de papel higiênico
    um balde
    um martelo
    uma tesoura
    uma escada
    um relógio
    uma xícara
    um garfo
    um colchão
    um ventilador
    um microfone
    um par de óculos
    uma bola
    uma mochila
    um sabonete
    um guarda-roupa
    um escorregador
    um secador de cabelo
    um apito
    uma rede de dormir
    um carrinho de bebê
    uma garrafa
    um pente
    um extintor de incêndio
    um funil
    um trampolim
    um serrote
  `,
  lugar: `
    um supermercado
    um banheiro
    um deserto
    uma escola
    um castelo
    uma arca
    uma praia
    uma piscina
    um hospital
    um zoológico
    um restaurante
    um ônibus
    uma igreja
    um cinema
    uma montanha
    uma fazenda
    um circo
    uma caverna
    uma prisão
    um avião
    uma ilha
    uma pirâmide
    um navio
    uma floresta
    um casamento
    uma biblioteca
    um aeroporto
    um trem
    um estádio
    um parque de diversões
    um posto de gasolina
    uma padaria
    um elevador
    um museu
    um salão de beleza
    uma academia
    uma feira
    uma oficina mecânica
    um telhado
    uma pista de patinação
    uma loja de brinquedos
    um cemitério
    uma casa na árvore
    um formigueiro
    uma sorveteria
    uma fábrica
    um hotel
    um acampamento
    uma sauna
    um vulcão
  `,
  acao: `
    dançar
    roncar
    voar
    espirrar
    fazer balé
    plantar bananeira
    cantar ópera
    cozinhar
    pescar
    nadar
    escalar
    chorar
    rir
    correr
    varrer
    assobiar
    tropeçar
    tocar bateria
    escovar os dentes
    fazer flexões
    comer pipoca
    tirar uma selfie
    andar de costas
    soltar pipa
    lavar roupa
    pular corda
    dirigir um carro
    costurar
    pintar um quadro
    cortar cabelo
    abrir um presente
    andar de skate
    tocar piano
    jogar futebol
    fazer malabarismo
    morder uma maçã
    mandar beijo
    bater palmas
    cavar um buraco
    passar roupa
    fazer uma careta
    amarrar os sapatos
    dar uma cambalhota
    dar tchau
    beber água
    andar a cavalo
    pintar as unhas
    encher um balão
    tirar o lixo
    engatinhar
  `,
  personagem: `
    um faraó
    uma vovó
    um pirata
    um astronauta
    um palhaço
    um soldado
    um cozinheiro
    um dentista
    um bombeiro
    um pescador
    um carteiro
    um mágico
    um padeiro
    um médico
    um professor
    um cantor
    um rei
    uma rainha
    um anjo
    um pastor de ovelhas
    um policial
    um mecânico
    um fazendeiro
    um bailarino
    um bebê
    um detetive
    um juiz
    um cabeleireiro
    um fotógrafo
    um cientista
    um motorista
    um piloto de avião
    um salva-vidas
    um garçom
    um jardineiro
    um eletricista
    um super-herói
    um mergulhador
    um lenhador
    um jogador de futebol
    um surfista
    um sorveteiro
    um maestro
    um encanador
    um noivo
    um açougueiro
    um repórter
    um domador de leões
    um escoteiro
    um levantador de peso
  `,
  traco: `
    três olhos
    cabelo pegando fogo
    pés gigantes
    nariz de palhaço
    orelhas enormes
    um bigode enrolado
    uma perna de pau
    dois narizes
    aparelho nos dentes
    língua comprida
    braços curtos
    uma cauda de sereia
    mãos gigantes
    cabelo arrepiado
    olhos esbugalhados
    um rabo de porco
    uma barba enorme
    um olho só
    uma antena na cabeça
    quatro braços
    unhas compridas
    asas pequenas
    uma barriga enorme
    um pescoço muito comprido
    uma cabeça quadrada
    uma tromba
    chifres
    uma corcova
    língua de cobra
    um nariz gigante
    cabelo até os pés
    três pernas
    pés de pato
    um bico
    uma cabeça minúscula
    um dente só
    orelhas de coelho
    uma boca enorme
    um galo na testa
    um casco de tartaruga
    um topete
    uma sobrancelha única
    um rabo de cavalo
    um queixo pontudo
    garras de caranguejo
    um umbigo enorme
    uma bochecha inchada
    uma boca sem dentes
    uma juba de leão
    uma barba trançada
  `,
};
export const CATEGORIAS = [
  { chave: 'animal', nome: 'animal', um: 'um animal', varios: 'animais' },
  { chave: 'objeto', nome: 'objeto', um: 'um objeto', varios: 'objetos' },
  { chave: 'lugar', nome: 'lugar', um: 'um lugar', varios: 'lugares' },
  { chave: 'acao', nome: 'ação', um: 'uma ação', varios: 'ações' },
  { chave: 'personagem', nome: 'personagem', um: 'um personagem', varios: 'personagens' },
  { chave: 'traco', nome: 'característica', um: 'uma característica', varios: 'características' },
];
export const FRAGMENTOS = CATEGORIAS.flatMap((c, k) => LISTAS[c.chave].trim().split('\n').map((t, i) => ({ id: k * 50 + i + 1, cat: c.chave, texto: t.trim() })));

/** Uma lacuna por pessoa da equipe. O primeiro número do código é o tamanho da equipe. */
export const ESTRUTURAS = [
  ['2A', 'O rei sonhou com [animal] usando [objeto].'],
  ['2B', 'O rei sonhou que estava em [lugar] tentando [acao].'],
  ['2C', 'O rei sonhou que recebeu [objeto] de [personagem].'],
  ['2D', 'O rei sonhou com [animal] que tinha [traco].'],
  ['2E', 'O rei sonhou que [animal] fugia de [animal].'],
  ['2F', 'O rei sonhou que [animal] ganhou um concurso de beleza usando [objeto].'],
  ['2G', 'O rei sonhou que [personagem] teve que sair do palácio por tentar [acao] no meio da coroação.'],
  ['2H', 'O rei sonhou que seu trono foi substituído por [objeto] e ele passou a governar em [lugar].'],
  ['3A', 'O rei sonhou que [animal] estava em [lugar] tentando [acao].'],
  ['3B', 'O rei sonhou que era [personagem] usando [objeto] em [lugar].'],
  ['3C', 'O rei sonhou que encontrou [animal] com [traco] carregando [objeto].'],
  ['3D', 'O rei sonhou que [personagem] tentava [acao] ao lado de [animal].'],
  ['3E', 'O rei sonhou que [animal] presenteava [animal] com [objeto].'],
  ['3F', 'O rei sonhou que [animal] virou conselheiro real e obrigou [personagem] a [acao] toda vez que alguém entrava no palácio.'],
  ['3G', 'O rei sonhou que acordou com [traco] e que só voltaria ao normal se entregasse [objeto] a [personagem].'],
  ['3H', 'O rei sonhou que sua coroação acontecia em [lugar], mas [personagem] tentou coroá-lo com [objeto].'],
  ['4A', 'O rei sonhou que era [animal] com [traco], usando [objeto] em [lugar].'],
  ['4B', 'O rei sonhou que [personagem] perseguia [animal] usando [objeto] em [lugar].'],
  ['4C', 'O rei sonhou que estava em [lugar] com [personagem], tentando [acao] enquanto segurava [objeto].'],
  ['4D', 'O rei sonhou que [animal] com [traco] fugia de [animal] carregando [objeto].'],
  ['4E', 'O rei sonhou que [personagem] ensinava [animal] com [traco] a [acao].'],
  ['4F', 'O rei sonhou que [animal] tomou seu trono e decretou que [personagem] deveria usar [objeto] toda vez que tentasse [acao].'],
  ['4G', 'O rei sonhou que ficou perdido em [lugar] com [traco], e que [personagem] só aceitaria ajudá-lo em troca de [objeto].'],
  ['4H', 'O rei sonhou que [animal] e [animal] disputavam um campeonato para ver quem conseguia [acao] melhor; o prêmio era [objeto].'],
  ['5A', 'O rei sonhou que era [animal] com [traco], usando [objeto] para fugir de [animal] em [lugar].'],
  ['5B', 'O rei sonhou que era [animal] e tentava [acao] ao lado de [personagem] que tinha [traco] e [traco].'],
  ['5C', 'O rei sonhou que estava em [lugar] com [animal], carregava [objeto] e precisava ensinar [personagem] a [acao].'],
  ['5D', 'O rei sonhou que [animal] com [traco] tentava [acao] em [lugar] enquanto carregava [objeto].'],
  ['5E', 'O rei sonhou que [personagem] entregou [objeto] para [personagem] enquanto [animal] fugia por [lugar].'],
  ['5F', 'O rei sonhou que [personagem] contratou [animal] com [traco] para vigiar [objeto], mas quem fazia a guarda só queria [acao].'],
  ['5G', 'O rei sonhou que [animal] assumiu o trono, transformou [lugar] em palácio e mandou [personagem] pagar impostos com [objeto] sempre que tentasse [acao].'],
  ['5H', 'O rei sonhou que [personagem] e [personagem] negociavam a troca de [objeto] por [objeto], mas só poderiam fechar o negócio se conseguissem [acao].'],
  ['6A', 'O rei sonhou que era [animal] com [traco], usando [objeto] em [lugar] e tentando [acao] ao lado de [personagem].'],
  ['6B', 'O rei sonhou que [personagem] estava em [lugar] com [animal], carregando [objeto] e fugindo de [animal] com [traco].'],
  ['6C', 'O rei sonhou que, em [lugar], [personagem] tentava [acao], enquanto [animal] tentava [acao] segurando [objeto].'],
  ['6D', 'O rei sonhou que [animal] tinha [traco] e [traco] e recebeu [objeto] de [personagem] em [lugar].'],
  ['6E', 'O rei sonhou que [personagem] encontrou [personagem] em [lugar], trocou [objeto] por [objeto] e começou a [acao].'],
  ['6F', 'O rei sonhou que [animal] com [traco] venceu um concurso em [lugar], recebeu [objeto] de [personagem] e começou a [acao] para comemorar.'],
  ['6G', 'O rei sonhou que [personagem] e [animal] abriram uma escola em [lugar] que ensinava a [acao] e a [acao], mas só aceitava [objeto] como pagamento.'],
  ['6H', 'O rei sonhou que acordou com [traco] e [traco]. Para voltar ao normal, [personagem] mandou que levasse [objeto] a [lugar] e tentasse [acao].'],
].map(([codigo, frase]) => ({ codigo, frase, tamanho: Number(codigo[0]), pede: [...frase.matchAll(/\[(\w+)\]/g)].map((m) => m[1]) }));
