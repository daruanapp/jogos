# Jogos Bíblicos

Jogos de mesa com histórias da Bíblia, para jogar com os celulares do grupo.

**Jogar:** https://daruanapp.github.io/jogos/

| Jogo | Jogadores | Celulares |
|---|---|---|
| Os Mercadores de Salomão | 2 | um para cada |
| Babelês | 2 a 5 | um para cada |
| Chibolete | 3 a 12 | um para todos ou um para cada |
| JOIO | 5 a 15, com ou sem narrador | só o do narrador ou um para cada |
| Tudo Tem Seu Tempo | 2 a 8 | um para todos ou um para cada |
| O Semeador | 2 a 5 | um para cada |
| Por Acenos | 4 a 12, em duplas | um para todos |
| O Sonho do Rei | 3 a 14, juntos ou em dois grupos | um para cada |
| Sábios da Babilônia | 4 a 12, em duas equipes | um para cada |

## Pastas

- `index.html`: menu com a lista de jogos.
- `comum/`: o que todos os jogos usam. `salas.js` cuida das salas (abrir, entrar, reconectar, segredos de cada jogador), `qrcode.js` desenha o QR code e `firebase-config.js` aponta para o projeto Firebase.
- `firebase/regras.json`: regras de acesso do Realtime Database. Se mudar, precisa ser colada de novo no console do Firebase.
- `salomao/`, `babeles/`, `chibolete/`, `joio/`, `tempo/`, `semeador/`, `acenos/`, `sonho/`, `sabios/`: um jogo por pasta. Em `tempo/eventos.js` ficam as 240 cartas da linha do tempo. As ilustrações delas estão em `tempo/ilustracoes.js`, montadas com as peças de `tempo/traco.js`, que as capas de O Semeador e Por Acenos também usam. Em `acenos/palavras.js` ficam as 300 palavras de Por Acenos.
- O Sonho do Rei usa as palavras curtas de `acenos/palavras.js` e as seis categorias de `sonho/palavras.js`. `sonho/texto.js` compara dicas e palpites, e `sonho/regras.js` conduz a partida.
- Em Chibolete, `chibolete/cartas.js` tem os 21 locais da Bíblia e `chibolete/hoje.js` tem os 40 de hoje, divididos em Dia a dia e Passeio e viagem. O grupo marca uma categoria ou mais.
- Em Sábios da Babilônia, `sabios/fragmentos.js` tem as 300 palavras e as 40 frases de sonho. As equipes jogam uma de cada vez, e a rodada sempre se completa. Desenho e pistas são ao vivo: o celular guarda as palavras, marca o tempo e completa a frase do sonho a cada acerto.
- No JOIO sem narrador, `joio/js/piloto.js` conduz a partida no celular de quem abriu a sala (ordem das chamadas, mentiras, votação) e `joio/js/voz.js` fala com a voz do aparelho.
- `testes/`: partidas automáticas entre celulares simulados.

## Criar um jogo novo

1. Crie uma pasta com o nome do jogo e um `index.html`.
2. Importe `../comum/salas.js` e chame `conectar({ config, jogo: 'nome-do-jogo', lugares: 4 })`. O começo do arquivo explica o uso.
3. Copie um bloco do menu em `index.html` e troque o endereço, a ilustração e os textos.

## Testes

Na pasta `testes`: `npm install`, `npx playwright install chromium` e depois `npm run regras`, `npm run salomao`, `npm run babeles`, `npm run chibolete`, `npm run joio`, `npm run tempo`, `npm run semeador`, `npm run acenos`, `npm run sonho`, `npm run sabios` ou `npm run menu`.

`npm run simular` joga centenas de partidas de O Semeador com jogadores automáticos e mostra quem vence, por qual caminho e em quantas rodadas.

## Conversa das salas

`comum/conversa.js` põe o mesmo chat em todos os jogos com sala. As mensagens passam pelo banco só enquanto quem escreveu está conectado: o servidor apaga tudo quando a pessoa sai, fecha a página ou cai. O que já chegou fica na memória das páginas abertas, e nada é gravado no celular. Na noite do JOIO, o chat se recolhe até o dia. `npm run conversa` confere isso em todos eles.

## Créditos

Fontes Rakkas, Changa, Marcellus, Caprasimo, Bagel Fat One, Suez One, Inknut Antiqua, Barlow, Grenze, Asap, Alegreya Sans, Playfair Display e Lato, sob a licença SIL Open Font. Gerador de QR code de Kazuhiko Arase, sob a licença MIT.
