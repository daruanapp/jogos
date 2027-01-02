// Chibolete: lugares do mundo de hoje, para jogar com quem não conhece muito a Bíblia.
// Cada bloco é um lugar: "nome | categoria" na primeira linha e dez personagens, "nome | o que faz ali".
// A posição define o número do lugar e do personagem, que as partidas em andamento usam: troque linhas, mas não mude a ordem.
const LUGARES_HOJE = `
Hospital | dia
Médica de plantão | Atende quem chega na emergência e decide o que fazer primeiro.
Enfermeiro | Aplica os remédios, mede a pressão e passa nos quartos a noite toda.
Cirurgiã | Lava as mãos com cuidado e opera por horas sem perder a calma.
Paciente com gesso | Quebrou a perna jogando bola e pede que todos assinem o gesso.
Recepcionista | Confere os documentos e chama cada pessoa pelo nome.
Motorista de ambulância | Chega com a sirene ligada e conhece todos os atalhos da cidade.
Pai de primeira viagem | Anda pelo corredor sem parar, esperando o bebê nascer.
Visitante | Trouxe flores e frutas, mas não acha o quarto certo.
Faxineira | Limpa o chão várias vezes ao dia e coloca a placa de piso molhado.
Nutricionista | Monta a dieta de cada quarto e ouve reclamação da comida sem sal.

Escola | dia
Professora de matemática | Enche o quadro de contas e avisa que aquilo vai cair na prova.
Diretor | Recebe os pais na sala dele e anda pelos corredores no intervalo.
Aluno novo | Não conhece ninguém e procura a sala certa no primeiro dia.
Aluna nota dez | Senta na frente, levanta a mão e empresta o caderno para a turma.
Merendeira | Prepara o lanche de todos e sabe quem sempre repete o prato.
Inspetor | Toca o sinal e manda quem está no corredor voltar para a sala.
Professor de educação física | Apita o jogo na quadra e manda todo mundo correr.
Bibliotecária | Empresta os livros, cobra os atrasados e pede silêncio.
Aluno bagunceiro | Senta no fundo, faz piada e vive sendo chamado na diretoria.
Mãe de aluno | Veio à reunião para saber das notas e saiu preocupada.

Supermercado | dia
Operadora de caixa | Passa os produtos, pergunta do CPF na nota e chama o próximo.
Repositor | Arruma as prateleiras e coloca na frente o que vence primeiro.
Açougueiro | Corta a carne do jeito que o cliente pede e embrulha.
Cliente apressado | Pega poucos itens e procura a fila mais rápida.
Mãe com filhos | Empurra o carrinho cheio enquanto as crianças pedem doce.
Gerente | Resolve troca de produto e abre mais um caixa quando a fila cresce.
Empacotador | Separa o pesado do que amassa e oferece ajuda até o carro.
Promotora de vendas | Oferece amostra de queijo para quem passa pelo corredor.
Aposentado | Compara todos os preços e leva só o que está na promoção.
Segurança | Fica perto da saída, de olho nas câmeras e no movimento.

Padaria | dia
Padeiro | Chega de madrugada para o pão sair quente às seis da manhã.
Confeiteira | Enfeita os bolos e escreve nomes com glacê.
Atendente do balcão | Coloca os pães no saquinho e pergunta se é mais clarinho.
Dono | Conhece os fregueses pelo nome e cuida do dinheiro.
Freguês de todo dia | Pede sempre a mesma coisa, no mesmo horário.
Chapeiro | Passa manteiga no pão e prepara o misto quente.
Cliente de dieta | Veio comprar pão integral e não tira o olho dos sonhos.
Entregador de farinha | Descarrega sacos pesados e sai com a roupa toda branca.
Estudante | Toma café correndo antes da aula e leva um salgado.
Noiva | Veio provar os recheios para escolher o bolo da festa.

Restaurante | passeio
Chef de cozinha | Prova o molho, grita os pedidos e confere cada prato.
Garçom | Anota os pedidos e equilibra três pratos de uma vez.
Lavador de pratos | Passa a noite com as mãos na água e a pilha nunca acaba.
Crítica de comida | Anota tudo escondida, sem dizer que vai escrever sobre o lugar.
Rapaz do pedido de casamento | Escondeu a aliança e combinou a surpresa com o garçom.
Cliente exigente | Mandou o prato voltar duas vezes porque estava frio.
Recepcionista | Confere as reservas e diz quanto tempo falta para vagar uma mesa.
Aniversariante | Ouviu os parabéns do lugar inteiro e ficou com vergonha.
Entregador | Espera na porta, de capacete, a comida ficar pronta.
Ajudante de cozinha | Descasca batatas, corta cebolas e chora todo dia.

Banco | dia
Gerente | Recebe clientes na mesa e oferece seguro para todo mundo.
Caixa | Conta as notas duas vezes e carimba os comprovantes.
Vigilante | Cuida da porta giratória e pede para tirar as chaves do bolso.
Cliente na fila | Pegou a senha há uma hora e olha o painel sem parar.
Dona de loja | Veio depositar o dinheiro da semana em uma sacola discreta.
Estagiário | Ajuda as pessoas nos caixas eletrônicos e aprende tudo correndo.
Aposentada | Só confia em resolver as coisas pessoalmente, no balcão.
Jovem do primeiro emprego | Veio abrir a conta para receber o primeiro salário.
Técnico | Abre o caixa eletrônico para consertar e pede que ninguém se aproxime.
Casal da casa própria | Trouxe uma pasta cheia de papéis para pedir o financiamento.

Delegacia | dia
Delegada | Comanda as investigações e decide o que fazer em cada caso.
Investigador | Junta pistas, faz perguntas e desconfia de tudo.
Escrivão | Digita o que cada pessoa conta, sem perder uma palavra.
Vítima de furto | Veio registrar que levaram a bicicleta dela.
Testemunha | Viu tudo pela janela e quer contar cada detalhe.
Suspeito | Jura que é inocente e que estava em casa naquela hora.
Advogado | Chegou às pressas e pediu para falar com o cliente.
Policial | Chega da rua com a viatura e traz a ocorrência.
Turista perdido | Ficou sem documentos e não fala bem a língua.
Perita | Analisa impressões digitais e fotos com uma lupa.

Quartel dos bombeiros | dia
Comandante | Dá as ordens e escolhe quantos caminhões vão sair.
Bombeira | Veste a roupa pesada em menos de um minuto.
Motorista do caminhão | Liga a sirene e abre caminho no trânsito.
Recruta | Está na primeira semana e treina subir a escada sem parar.
Atendente do telefone | Recebe os chamados e pede o endereço com calma.
Cão de resgate | Acha pessoas pelo faro e ganha petisco no fim do treino.
Mergulhador | Treina buscas em rios e cuida do cilindro de ar.
Cozinheiro | Prepara o almoço, que quase sempre é interrompido pelo alarme.
Criança visitante | Veio com a turma da escola e quer usar o capacete.
Dona do gato | Veio agradecer porque tiraram o gato dela da árvore.

Agência dos Correios | dia
Atendente | Pesa os pacotes, cola as etiquetas e diz o prazo.
Carteiro | Sai com a bolsa cheia e conhece todos os cachorros do bairro.
Vendedora pela internet | Traz dez caixas por dia para mandar aos clientes.
Avó | Manda doce de leite para o neto que mora longe.
Colecionador de selos | Pergunta toda semana se chegou um modelo novo.
Separador de cartas | Divide tudo por bairro antes de o dia clarear.
Cliente nervoso | Procura um pacote que deveria ter chegado há dez dias.
Motorista da entrega | Carrega o furgão amarelo e monta a rota do dia.
Gerente | Resolve os extravios e cobra o horário da coleta.
Rapaz apaixonado | Escreve cartas à mão e capricha no envelope.

Salão de beleza | dia
Cabeleireira | Corta, pinta e escuta a história de todo mundo.
Manicure | Lixa, pinta e avisa para não encostar em nada ainda.
Noiva | Fez três testes de penteado e chegou o grande dia.
Cliente arrependida | Pediu só as pontinhas e acha que cortaram demais.
Auxiliar | Lava os cabelos, varre o chão e traz café.
Dona | Cuida da agenda e encaixa quem chega sem marcar hora.
Maquiador | Testa cores na mão e pede para olhar para cima.
Marido à espera | Já leu a mesma revista quatro vezes.
Menino | Não quer cortar o cabelo e não para quieto na cadeira.
Vendedora de cosméticos | Mostra um xampu novo que promete fazer milagre.

Academia | dia
Instrutora | Corrige a postura e conta as repetições em voz alta.
Aluno iniciante | Pagou o plano de um ano e já está cansado no primeiro dia.
Fisiculturista | Levanta muito peso e confere os músculos no espelho.
Senhora da hidroginástica | Não falta a nenhuma aula e é a mais animada da turma.
Recepcionista | Libera a catraca e lembra quem está com a mensalidade atrasada.
Rapaz do celular | Ocupa o aparelho, mas passa mais tempo mandando mensagem.
Professor de dança | Aumenta a música e ensina os passos sem perder o fôlego.
Maratonista | Corre na esteira por duas horas sem olhar para os lados.
Nutricionista | Mede, pesa e pergunta o que a pessoa comeu no fim de semana.
Técnico de manutenção | Conserta a esteira e coloca o aviso de quebrada.

Biblioteca | dia
Bibliotecária | Sabe onde está cada livro e pede silêncio só com o olhar.
Estudante de concurso | Chega cedo, ocupa a mesma mesa e sai quando fecha.
Escritor | Procura uma ideia para o próximo romance entre as estantes.
Criança | Veio ouvir a contadora de histórias no tapete colorido.
Contadora de histórias | Faz uma voz diferente para cada personagem.
Leitor atrasado | Traz um livro que deveria ter devolvido há dois anos.
Pesquisadora | Usa luvas para folhear documentos antigos.
Senhor dos jornais | Lê as notícias todo dia, da primeira à última página.
Restaurador | Cola páginas soltas e salva livros quase perdidos.
Estagiária | Empurra o carrinho e devolve cada livro ao lugar certo.

Clínica veterinária | dia
Veterinária | Examina quem não sabe dizer onde dói.
Cachorro medroso | Treme desde a porta e se esconde embaixo da cadeira.
Gata brava | Arranhou dois funcionários e não sai da caixa de transporte.
Dono aflito | Não dormiu, porque o cachorro comeu uma meia.
Recepcionista | Anota o nome do bicho, a raça e a idade.
Banhista | Dá banho, seca e sai mais molhado do que os clientes.
Menina com coelho | Veio saber se ele pode comer cenoura todo dia.
Papagaio | Repete tudo o que ouve na sala de espera.
Auxiliar | Segura os animais na hora da vacina, com muito jeito.
Protetora de animais | Trouxe cinco filhotes que achou em uma caixa.

Oficina mecânica | dia
Mecânico | Descobre o problema só de ouvir o barulho do motor.
Aprendiz | Entrega as ferramentas e está aprendendo o nome de cada uma.
Dona do carro | Ouviu um barulho estranho e tem medo do preço.
Eletricista | Troca fios e faz a bateria voltar à vida.
Pintor | Apaga riscos e acerta o tom exato da cor.
Motorista de aplicativo | Cada hora com o carro parado é dinheiro perdido.
Borracheiro | Acha o furo do pneu com água e sabão.
Dono da oficina | Faz os orçamentos e promete entregar na sexta.
Vendedor de peças | Traz as encomendas e confere o modelo e o ano.
Colecionador | Cuida de um carro de 1960 e não deixa ninguém encostar.

Posto de gasolina | dia
Frentista | Pergunta se é para completar e confere o óleo.
Caminhoneiro | Parou para abastecer, tomar banho e dormir um pouco.
Atendente da loja | Vende café, salgado e carregador de celular.
Motociclista | Põe pouca gasolina e está sempre com pressa.
Família em viagem | Parou porque as crianças queriam ir ao banheiro.
Gerente | Confere as bombas e troca os preços da placa.
Lavador de carros | Joga espuma, seca e tira até a areia do tapete.
Motorista na reserva | Chegou com o ponteiro no vermelho e respirou aliviado.
Motorista do caminhão-tanque | Abastece o próprio lugar e cuida para não ter faísca.
Viajante perdida | Veio pedir informação sobre a estrada.

Feira livre | dia
Vendedor de frutas | Oferece um pedaço para provar e grita o preço.
Pasteleiro | Frita na hora e capricha no recheio de queijo.
Freguesa experiente | Aperta os tomates e pede desconto no fim da manhã.
Vendedor de caldo de cana | Passa a cana na moenda e serve com limão.
Peixeiro | Limpa o peixe na hora e jura que chegou fresquinho.
Agricultora | Trouxe as verduras da própria horta, colhidas de madrugada.
Menino do carrinho | Ajuda a levar as compras até em casa.
Turista | Tira foto de tudo e não conhece metade das frutas.
Fiscal | Confere as balanças e o lugar de cada barraca.
Vendedor de temperos | Mistura cheiros e sabe uma receita para cada um.

Condomínio | dia
Síndica | Marca reuniões, cola avisos no elevador e cobra o silêncio.
Porteiro | Conhece todo mundo e guarda as encomendas.
Vizinho barulhento | Toca bateria e acha que ninguém escuta.
Moradora do primeiro andar | Ouve tudo o que acontece no prédio e conta para todos.
Zelador | Troca lâmpada, conserta vazamento e rega as plantas.
Entregador de pizza | Esqueceu o número do apartamento e liga para o cliente.
Criança | Joga bola onde a placa diz que é proibido.
Morador novo | Está de mudança e prendeu o sofá no elevador.
Dona de cachorro | Sai para passear três vezes por dia com um cão enorme.
Técnico do elevador | Veio consertar de novo o que quebrou na semana passada.

Obra de um prédio | dia
Engenheira | Confere a planta e calcula se tudo vai ficar de pé.
Mestre de obras | Divide o trabalho e sabe o nome de cada um da equipe.
Pedreiro | Assenta os tijolos em linha reta, um por um.
Servente | Mistura o cimento e leva tudo no carrinho de mão.
Operador de guindaste | Trabalha lá no alto e vê a cidade inteira.
Arquiteto | Desenhou o projeto e se irrita quando mudam uma parede.
Eletricista | Passa os fios antes de fecharem as paredes.
Técnica de segurança | Não deixa ninguém entrar sem capacete.
Comprador | Veio ver se o apartamento dele já tem paredes.
Vizinha | Reclama do barulho, que começa às sete da manhã.

Tribunal | dia
Juíza | Ouve os dois lados, pede ordem e dá a sentença.
Advogado de defesa | Procura falhas na acusação e fala com confiança.
Promotora | Apresenta as provas e quer convencer todo mundo.
Réu | Espera a decisão com as mãos suando.
Testemunha | Prometeu dizer a verdade e está nervosa.
Jurado | Foi sorteado para decidir e não pode comentar o caso.
Escrivã | Registra cada palavra dita na sala.
Oficial de justiça | Chama as pessoas e entrega as intimações.
Jornalista | Anota tudo para contar no jornal da noite.
Intérprete | Traduz as perguntas para quem não fala a língua.

Shopping | passeio
Vendedora | Dobra as roupas de novo cada vez que alguém experimenta.
Segurança | Anda de um lado para o outro com um rádio na mão.
Adolescente | Veio passear com os amigos e não comprou nada.
Marido cansado | Espera no banco, cercado de sacolas.
Funcionária da limpeza | Limpa as mesas da praça de alimentação sem parar.
Criança perdida | Soltou a mão da mãe e está no balcão de informações.
Gerente de loja | Torce para bater a meta antes do fim do mês.
Atendente de lanchonete | Monta os lanches em um minuto e chama pela senha.
Vendedor de quiosque | Conserta celulares e coloca película na hora.
Motorista | Não lembra em que andar deixou o carro.

Igreja | dia
Pastor | Prepara a mensagem durante a semana e cumprimenta todos na porta.
Tecladista | Chegou cedo para ensaiar e acompanha o pastor no fim.
Operador de som | Ajusta os microfones e todo mundo olha para ele quando apita.
Professora das crianças | Conta histórias com fantoches e distribui desenhos.
Visitante | Veio pela primeira vez e sentou no último banco.
Recepcionista | Dá as boas-vindas e ajuda a achar lugar.
Cantora do coral | Aquece a voz e segue o sinal da regente.
Senhora da cantina | Faz o bolo que acaba antes de todos chegarem.
Jovem da projeção | Troca as letras das músicas na tela no tempo certo.
Bebê | Chora sempre na hora mais silenciosa.

Cinema | passeio
Bilheteira | Vende os ingressos e mostra os lugares livres na tela.
Pipoqueiro | Enche os baldes e pergunta se quer manteiga.
Espectador que fala alto | Comenta cada cena e já contou o final.
Casal no primeiro encontro | Não sabe se presta atenção no filme ou um no outro.
Lanterninha | Ajuda quem chega atrasado a achar o lugar no escuro.
Projecionista | Cuida para a imagem e o som não falharem.
Fã fantasiado | Veio à estreia vestido como o herói.
Criança com medo | Cobre os olhos e espia entre os dedos.
Crítica | Assiste a três filmes por dia e toma notas no escuro.
Faxineiro | Acha de tudo embaixo das poltronas quando a sessão acaba.

Teatro | passeio
Ator principal | Decorou duas horas de falas e ainda fica nervoso.
Diretora | Mandou repetir a mesma cena vinte vezes no ensaio.
Figurinista | Costura um botão segundos antes da entrada.
Iluminador | Sabe a hora exata de apagar e acender tudo.
Atriz substituta | Conhece todas as falas e espera uma chance.
Espectador que dormiu | Acordou com os aplausos e fingiu que gostou.
Maquiadora | Transforma um rapaz em um velho de oitenta anos.
Músico | Toca ao vivo no fosso e quase não vê a cena.
Contrarregra | Troca os cenários no escuro, sem fazer barulho.
Mãe do ator | Está na primeira fila e aplaude mais do que todos.

Circo | passeio
Palhaço | Tropeça de propósito e leva torta na cara.
Trapezista | Voa lá no alto e confia nas mãos do parceiro.
Ilusionista | Faz sumir um lenço e não conta o segredo a ninguém.
Malabarista | Mantém sete bolas no ar sem piscar.
Equilibrista | Atravessa a corda bamba com uma sombrinha.
Apresentador | Usa cartola e anuncia cada número com voz forte.
Vendedor de algodão-doce | Passa pela arquibancada com as nuvens cor-de-rosa.
Homem mais forte do mundo | Levanta uma pessoa em cada braço e sorri.
Contorcionista | Cabe inteira dentro de uma caixa pequena.
Criança da plateia | Foi chamada ao picadeiro e morre de vergonha.

Zoológico | passeio
Tratador | Leva a comida dos leões e sabe o nome de cada um.
Leão | Dorme quase o dia todo e decepciona quem quer ouvir o rugido.
Veterinária | Cuida do dente do hipopótamo com muita coragem.
Macaco | Rouba o boné de quem chega perto demais.
Guia | Conta curiosidades e pede para não bater no vidro.
Professora | Conta os alunos a cada cinco minutos.
Girafa | Olha por cima do muro e come folhas da mão das pessoas.
Fotógrafo | Espera horas pelo momento em que o tigre olha para ele.
Vendedor de balões | Tem um balão com a forma de cada bicho dali.
Menino curioso | Pergunta por que a zebra usa pijama.

Parque de diversões | passeio
Operador da montanha-russa | Confere as travas e aperta o botão verde.
Menina corajosa | Foi na montanha-russa cinco vezes seguidas.
Pai enjoado | Saiu do brinquedo que gira e precisa sentar.
Vendedor de maçã do amor | Mergulha as frutas na calda vermelha.
Ator do trem fantasma | Passa o dia assustando as pessoas no escuro.
Menino baixinho | Não tem altura para entrar e ficou inconformado.
Bilheteira | Vende os passaportes e coloca as pulseirinhas.
Mascote | Abraça todo mundo e passa muito calor dentro da fantasia.
Técnico | Testa todos os brinquedos antes de abrir os portões.
Casal na roda-gigante | Ficou parado lá no alto, vendo a cidade.

Estádio de futebol | passeio
Atacante | Promete um gol para a torcida e corre o jogo inteiro.
Goleiro | Grita com a defesa e se joga em todas as bolas.
Árbitra | Apita, corre e ouve reclamação dos dois lados.
Torcedor fanático | Pintou o rosto, perdeu a voz e veste a camisa da sorte.
Técnico | Anda na beira do campo e muda o time no intervalo.
Gandula | Devolve a bola depressa ou devagar, conforme o placar.
Narradora | Descreve cada lance e estica o grito de gol.
Vendedor de água | Sobe e desce a arquibancada com a caixa no ombro.
Massagista | Entra correndo com a maleta quando alguém cai.
Jogador reserva | Aquece há meia hora e espera ser chamado.

Museu | passeio
Guia | Explica as obras e pede para não encostar.
Vigia | Passa a noite sozinho com estátuas e armaduras.
Artista | Faz desenhos copiando os quadros famosos.
Restauradora | Limpa uma pintura antiga com um pincel minúsculo.
Turista | Fotografa tudo e só olha direito depois, em casa.
Aluno entediado | Veio com a escola e pergunta se já acabou.
Curadora | Escolhe o que entra na exposição e onde vai ficar.
Arqueólogo | Trouxe um vaso que ficou dois mil anos enterrado.
Visitante confuso | Achou que o extintor fosse uma obra de arte.
Vendedora da lojinha | Vende canecas, ímãs e cartões-postais.

Parque aquático | passeio
Salva-vidas | Apita para quem corre na borda da piscina.
Menino molhado | Já desceu no tobogã vinte vezes e quer ir de novo.
Mãe preocupada | Passa protetor solar nos filhos a cada meia hora.
Instrutor do tobogã | Diz a hora certa de descer e manda cruzar os braços.
Senhor na boia | Dá voltas no rio lento e quase dormiu.
Atendente do guarda-volumes | Entrega as chaves, que sempre voltam molhadas.
Vendedora de sorvete | Vende tudo antes das três da tarde.
Técnico da água | Mede o cloro e liga a máquina de ondas.
Moça do chapéu | Veio só tomar sol e reclama dos respingos.
Rapaz exibido | Pulou de barriga na frente de todo mundo.

Festa de aniversário | passeio
Aniversariante | Faz oito anos e quer abrir os presentes agora.
Mãe | Não sentou nem um minuto desde que a festa começou.
Animador | Inventa brincadeiras e faz bichos de balão.
Tio das piadas | Conta a mesma piada do pavê todo ano.
Convidado guloso | Já comeu brigadeiro antes dos parabéns.
Avó | Trouxe o bolo e guarda um pedaço para quem não veio.
Fotógrafa | Pede para todos olharem para cá e dizerem xis.
Vizinho | Apareceu para reclamar do som e ficou para o bolo.
Criança chorona | Perdeu na dança da cadeira e quer ir embora.
Cozinheira | Frita coxinhas sem parar na cozinha.

Praia | passeio
Salva-vidas | Observa o mar de uma cadeira alta e coloca a bandeira vermelha.
Surfista | Acordou cedo para pegar as melhores ondas.
Vendedor de queijo coalho | Assa na brasa enquanto anda pela areia.
Criança | Faz um castelo de areia e a onda sempre derruba.
Turista queimado | Esqueceu o protetor e está vermelho como um camarão.
Pescador | Puxa a rede de manhã e vende o que pegou.
Dona da barraca | Aluga cadeiras e guarda-sóis e prepara água de coco.
Jogadora de vôlei | Montou a rede e procura mais uma pessoa para o time.
Caranguejo | Anda de lado e assusta quem está deitado na toalha.
Rapaz do detector | Passa o aparelho na areia e procura moedas perdidas.

Aeroporto | passeio
Piloto | Anda pelo saguão de uniforme, puxando uma mala pequena.
Atendente da companhia | Pesa as malas e avisa que passou do limite.
Passageira atrasada | Corre até o portão que está quase fechando.
Agente da segurança | Manda tirar o cinto e passar a bolsa no raio X.
Controladora de voo | Organiza do alto da torre quem sobe e quem desce.
Família na chegada | Segura um cartaz e espera alguém que não vê há anos.
Carregador de malas | Coloca a bagagem no carrinho e leva até a pista.
Passageiro sem mala | Olha a esteira vazia e não acredita.
Cão farejador | Cheira as bagagens e trabalha muito sério.
Vendedora do café | Cobra caro por um pão de queijo e a fila não diminui.

Avião | passeio
Comandante | Avisa pelo alto-falante que o tempo está bom no destino.
Comissária | Mostra as saídas e serve água no corredor.
Passageiro com medo | Aperta os braços da poltrona em cada balanço.
Bebê | Chora na subida, chora na descida e dorme no fim.
Copilota | Confere os painéis e ajuda em todas as manobras.
Passageira da janela | Tira fotos das nuvens, da asa e do pôr do sol.
Homem do meio | Ficou sem apoio para nenhum dos dois braços.
Empresária | Trabalha no computador a viagem inteira.
Menino animado | É a primeira vez dele e chuta a poltrona da frente.
Passageiro que ronca | Dormiu antes de sair do chão e perdeu o lanche.

Hotel | passeio
Recepcionista | Entrega o cartão do quarto e explica o horário do café.
Camareira | Arruma as camas e dobra a toalha em forma de cisne.
Hóspede | Quer trocar de quarto porque o dele não tem vista.
Mensageiro | Leva as malas até o elevador e espera a gorjeta.
Gerente | Pede desculpas e oferece um café da manhã de presente.
Cozinheiro | Prepara trezentos ovos mexidos todas as manhãs.
Cantor famoso | Entrou pelos fundos para não ser reconhecido.
Casal em lua de mel | Ganhou pétalas na cama e não sai da piscina.
Mulher de negócios | Dorme cada noite em uma cidade e esquece o número do quarto.
Manobrista | Estaciona carros que nunca vai poder comprar.

Navio de cruzeiro | passeio
Capitã | Comanda do alto e janta com os convidados especiais.
Turista enjoado | Não sai da cabine desde que o mar ficou agitado.
Cozinheiro | Prepara comida para três mil pessoas por dia.
Animadora | Chama todo mundo para dançar na beira da piscina.
Maquinista | Trabalha lá embaixo, no calor e no barulho dos motores.
Casal de idosos | Comemora cinquenta anos de casamento.
Cantora | Faz dois shows por noite no salão principal.
Marinheiro | Amarra as cordas quando chegam ao porto.
Médico de bordo | Passa o dia dando remédio para enjoo.
Passageira perdida | Anda pelos corredores iguais e não acha a cabine.

Estação de metrô | dia
Condutora | Fecha as portas e anuncia a próxima parada.
Passageiro apressado | Desce a escada correndo e quase fica preso na porta.
Músico | Toca violão no corredor com o chapéu no chão.
Segurança | Pede para ninguém passar da faixa amarela.
Turista | Vira o mapa para todos os lados e não entende as cores.
Bilheteira | Carrega os cartões e troca dinheiro o dia todo.
Estudante | Lê de pé, encostada na porta, sem perder o equilíbrio.
Senhora com sacolas | Procura alguém que ofereça o lugar.
Técnico dos trilhos | Trabalha de madrugada, quando tudo está parado.
Vendedor de fones | Oferece os produtos entre uma parada e outra.

Acampamento | passeio
Monitor | Organiza as equipes e acorda todo mundo com um apito.
Menina da barraca | Montou tudo errado e a barraca caiu de noite.
Cozinheira | Faz uma panela enorme de macarrão para todos.
Escoteiro | Acende a fogueira e sabe fazer vinte tipos de nó.
Rapaz da cidade | Procura sinal de celular em cima de uma pedra.
Contador de histórias | Fala baixinho perto do fogo e assusta os menores.
Guia da trilha | Conhece o caminho e manda todos beberem água.
Menino sem repelente | Foi picado na primeira noite e se coça sem parar.
Coruja | Observa tudo do galho e faz barulho na hora de dormir.
Violeiro | Só sabe três músicas, mas todos cantam junto.

Fazenda | passeio
Fazendeira | Acorda antes do sol e conhece cada pedaço da terra.
Vaqueiro | Leva o gado para o pasto montado no cavalo.
Tratorista | Prepara a terra e faz linhas bem retas.
Galo | Canta às quatro da manhã e ninguém consegue desligar.
Veterinário | Veio ajudar uma vaca a ter o bezerro.
Neto da cidade | Veio passar as férias e tem medo das galinhas.
Ordenhadora | Tira o leite cedinho e faz queijo à tarde.
Espantalho | Fica de braços abertos e os pássaros já nem ligam.
Comprador | Veio negociar o preço da colheita de milho.
Cozinheira | Faz comida no fogão a lenha e chama todos pelo sino.

Estação espacial | passeio
Comandante | Cuida da equipe e fala com a Terra todos os dias.
Astronauta novato | Ainda não se acostumou a dormir flutuando.
Cientista | Planta alface sem terra e anota cada folha.
Engenheira | Saiu para consertar um painel do lado de fora.
Médico | Mede o coração de todos e exige duas horas de exercício.
Robô | Ajuda nos consertos e obedece a comandos de voz.
Turista milionário | Pagou uma fortuna para ver a Terra da janela.
Piloto da nave | Encaixou a nave na porta bem devagar.
Cozinheiro | Prepara comida em saquinhos e cuida para nada voar.
Pai com saudade | Liga para os filhos e mostra a cidade deles lá de cima.

Estúdio de TV | passeio
Apresentadora | Sorri para a câmera e lê o texto sem parecer que lê.
Diretor | Fala no fone de todo mundo e conta cinco, quatro, três.
Operador de câmera | Anda devagar para a imagem não tremer.
Maquiadora | Tira o brilho da testa no intervalo.
Convidado famoso | Veio falar do novo filme e faz mistério.
Moça do tempo | Aponta para um mapa que só aparece na tela.
Pessoa da plateia | Aplaude sempre que a plaquinha manda.
Repórter | Chegou correndo da rua com uma notícia urgente.
Técnico de som | Esconde o microfone na roupa e pede um teste.
Participante do jogo | Está a uma pergunta de ganhar o prêmio.
`;

/** Dicas do espia sem história da Bíblia, do mesmo tamanho das descrições. Servem para qualquer lugar. */
const DICAS_GERAIS = [
  'Responda como quem já esteve ali muitas vezes.',
  'Concorde com quem falou antes e mude de assunto.',
  'Escute as primeiras respostas. Alguém fala demais.',
  'Sem saber o que dizer, reclame do movimento do dia.',
  'Faça perguntas abertas e deixe os outros contarem.',
  'Desconfie de alguém com calma, sem parecer nervoso.',
  'Demore um segundo, como quem está se lembrando.',
  'Repare se falam de roupa, comida, cheiro ou barulho.',
  'Se todos rirem, ria também e pense no motivo depois.',
  'Não aposte cedo demais. Descarte o que não combina.',
];

/** As categorias que o grupo pode marcar. Os locais da Bíblia vêm de cartas.js e continuam com os mesmos números. */
const CATEGORIAS = [{ id: 'biblia', nome: 'Histórias da Bíblia' }, { id: 'dia', nome: 'Dia a dia' }, { id: 'passeio', nome: 'Passeio e viagem' }];
for (const l of LOCAIS) l.cat = 'biblia';
for (const bloco of LUGARES_HOJE.trim().split(/\n\s*\n/)) {
  const [[nome, cat], ...p] = bloco.split('\n').map((x) => x.split('|').map((y) => y.trim()));
  LOCAIS.push({ nome, ref: '', cat, p: p.map((x) => [...x, '']) });
}
DICAS.push(...DICAS_GERAIS.map((d) => [d, '']));
