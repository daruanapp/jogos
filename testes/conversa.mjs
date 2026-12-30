// A conversa das salas, nos jogos com sala: chega a todos, não vira HTML, não atrapalha o jogo e não fica no banco.
import fs from 'node:fs'; fs.mkdirSync('fotos', { recursive: true }); import { montar } from './apoio.mjs';
const so = process.argv[2]; let falhas = 0; const ok = (c, t) => { if (!c) falhas++; console.log((c ? 'ok  ' : 'FALHOU ') + t); }, pausa = (ms) => new Promise((r) => setTimeout(r, ms));
const JOGOS = {
  salomao: { n: 2, comecar: async (ps) => { await ps[0].click('[data-a=dar]'); await Promise.all(ps.map((p) => p.waitForSelector('.mesa'))); } },
  babeles: { n: 3, comecar: async (ps) => { await ps[0].click('[data-a=comecar]'); await Promise.all(ps.map((p) => p.waitForSelector('.mesa'))); } },
  tempo: { n: 2, antes: '[data-a=comSala]', comecar: async (ps) => { await ps[0].click('[data-a=comecar]'); await Promise.all(ps.map((p) => p.waitForSelector('.mesa'))); } },
  semeador: { n: 3, comecar: async (ps) => { await ps[0].click('[data-a=comecar]'); await Promise.all(ps.map((p) => p.waitForSelector('.mesa'))); } },
  sonho: { n: 3, comecar: async (ps) => { await ps[0].waitForSelector('[data-a=comecar]:not([disabled])'); await ps[0].click('[data-a=comecar]'); await Promise.all(ps.map((p) => p.waitForSelector('.mesa'))); } },
  sabios: { n: 4, comecar: async (ps) => { await ps[0].waitForSelector('[data-a=comecar]:not([disabled])'); await ps[0].click('[data-a=comecar]'); await Promise.all(ps.map((p) => p.waitForSelector('.mesa'))); } },
  chibolete: { n: 3, antes: '[data-a=sala]', nome: '#s-nome', abrir: '#s-ok', aceitar: '#s-ok', cod: '.codigo', comecar: async (ps) => { await ps[0].click('[data-s=comecar]'); await Promise.all(ps.map((p) => p.waitForSelector('#s-rolo'))); } },
  joio: { n: 6, antes: '[data-a=sala]', nome: '#s-nome', abrir: '[data-j=abrir]', aceitar: '[data-j=entrar]', cod: '.s-codigo', comecar: async (ps) => { await ps[0].waitForSelector('[data-j=comp]'); await ps[0].click('[data-j=comp]'); await ps[0].click('[data-j=distribuir]'); await Promise.all(ps.slice(1).map((p) => p.waitForSelector('.p-carta'))); } },
};
const nomes = ['Ana', 'Rui', 'Beatriz', 'Caio', 'Duda', 'Eli'];
// o botão e a janela vivem em shadow DOM, que o Playwright atravessa sozinho
const abre = async (p) => { await p.click('botao-conversa button >> visible=true'); await p.waitForSelector('#conversa dialog[open]'); }, fecha = (p) => p.click('#conversa .x');
const diz = async (p, t) => { await p.fill('#conversa input', t); await p.press('#conversa input', 'Enter'); };
const lidas = (p) => p.$$eval('#conversa li', (l) => l.map((x) => x.textContent)), conta = (p) => p.locator('botao-conversa b').first().textContent();
let porta = 10900 + Math.floor(Math.random() * 100) * 2;
for (const [jogo, J] of Object.entries(JOGOS)) {
  if (so && so !== jogo) continue;
  const m = await montar(porta += 2, jogo), ps = [], nome = J.nome || '#nome', cod = J.cod || '.cod', no = () => m.bd.ver().salas?.[jogo]?.[sala], banco = () => JSON.stringify(no()?.individual || {}); let sala;
  try {
    for (let i = 0; i < J.n; i++) {
      const p = await m.celular(nomes[i], i % 2 ? { width: 360, height: 640 } : { width: 390, height: 780 }); ps.push(p); await p.goto(i ? `${m.url}#${sala}` : m.url);
      if (!i) { await pausa(500); if (!(await p.$('.conto'))) ok(false, `${jogo}: sem texto de contexto`); await p.screenshot({ path: `fotos/v-${jogo}-0.png`, fullPage: true }); ok(!(await p.$('botao-conversa button >> visible=true')), `${jogo}: fora da sala não há conversa`); if (J.antes) await p.click(J.antes); }
      await p.waitForSelector(nome); await p.fill(nome, nomes[i]); await p.click(i ? J.aceitar || '[data-a=aceitar]' : J.abrir || '[data-a=abrir]'); await p.waitForSelector(jogo === 'joio' && i ? '.p-lista' : cod);
      if (!i) sala = (await p.textContent(cod)).trim();
    }
    const [a, b] = ps; await pausa(2700); await a.screenshot({ path: `fotos/v-${jogo}-1.png` });
    await abre(a); await diz(a, '  Oi,   pessoal! '); await b.waitForFunction(() => document.querySelector('#conversa').shadowRoot.querySelector('.aviso.vis'));
    ok(/Ana:.*Oi, pessoal!/.test(await b.textContent('#conversa .aviso')) && (await conta(b)) === '1', `${jogo}: chega como aviso e conta no botão`); await b.screenshot({ path: `fotos/v-${jogo}-2.png` });
    await b.click('#conversa .aviso'); await b.waitForSelector('#conversa dialog[open]'); await diz(b, '<img src=x onerror=alert(1)><b>oi</b>'); await a.waitForFunction(() => document.querySelector('#conversa').shadowRoot.querySelectorAll('li').length === 2);
    ok(!(await a.$('#conversa li img')) && (await lidas(a))[1].includes('<img src=x'), `${jogo}: o que a pessoa escreve nunca vira HTML`); await diz(a, 'Vou plantar tudo em Jericó, quero ver quem me segura desta vez 😄'); await b.waitForFunction(() => document.querySelector('#conversa').shadowRoot.querySelectorAll('li').length === 3); await pausa(150); await a.screenshot({ path: `fotos/v-${jogo}-3.png` });
    ok((await conta(b)) === '', `${jogo}: abrir zera a contagem`); await fecha(a); await fecha(b);
    await J.comecar(ps); await pausa(500); ok(!!(await b.$('botao-conversa button >> visible=true')), `${jogo}: o botão está na partida`); await b.screenshot({ path: `fotos/v-${jogo}-4.png` });
    for (const p of ps.slice(0, 2)) { const l = await p.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth); if (l > 0) ok(false, `${jogo}: ${p.rotulo} passou da largura em ${l}`); }
    // o aviso do jogo convive com a conversa
    if (jogo === 'chibolete') { for (const p of ps) { const x = await p.locator('button[data-segurar]').boundingBox(); await p.mouse.move(x.x + 20, x.y + 20); await p.mouse.down(); await pausa(250); await p.mouse.up(); } await a.waitForFunction(() => /Todos já viram/.test(document.body.innerText)); ok(true, 'chibolete: quem viu o cartão conta, mesmo com mensagens no meio'); }
    // muitas mensagens: as antigas saem do banco, mas continuam na tela de quem está
    await abre(a); for (let k = 0; k < 45; k++) await diz(a, `mensagem número ${k} ${'x'.repeat(120)}`); await abre(b); await b.waitForFunction(() => /número 44/.test(document.querySelector('#conversa').shadowRoot.querySelector('ol').textContent)); ok((await lidas(b)).length === 48 && banco().length < 9000 && !m.bd.negados.some((x) => /individual/.test(x.p)), `${jogo}: 45 mensagens seguidas, sem passar do limite do banco`); await fecha(a); await fecha(b);
    // cai e volta: o servidor apaga, e o celular devolve
    ok(banco().includes('#conversa'), `${jogo}: durante a sala, as mensagens passam pelo banco`); let caido = 'nunca some #conversa'; const vigia = setInterval(() => { const x = banco(); if (!x.includes('#conversa')) caido = x; }, 2); m.bd.derrubar(); await pausa(1200); clearInterval(vigia); await a.waitForFunction(() => document.body.dataset.rede !== 'fora'); for (let k = 0; k < 40 && !banco().includes('número 44'); k++) await pausa(150);
    ok(!caido.includes('#conversa') && banco().includes('número 44'), `${jogo}: quem cai some do banco, e volta quando reconecta`);
    await b.reload(); await b.waitForSelector('botao-conversa button >> visible=true', { timeout: 9000 }); await b.waitForFunction(() => document.querySelector('botao-conversa').shadowRoot.querySelector('b').textContent !== ''); await abre(b); ok((await lidas(b)).some((t) => /número 44/.test(t)), `${jogo}: quem recarrega vê as mensagens de quem continua na sala`); await fecha(b);
    // um fecha a página, os outros também: não sobra nada
    const antes = no().individual?.[1] || ''; for (const p of ps) await p.goto('about:blank'); await pausa(500);
    ok(!JSON.stringify(m.bd.ver()).includes('conversa') && !JSON.stringify(m.bd.ver()).includes('pessoal'), `${jogo}: quando todos saem, não fica nenhuma mensagem no banco`); if (jogo === 'chibolete') ok(no().individual?.[1] === antes.split('\n')[0], 'chibolete: e o aviso do jogo continua certo');
    const guardado = await ps[0].goto(m.url).then(() => ps[0].evaluate(() => JSON.stringify([{ ...localStorage }, { ...sessionStorage }]))); ok(!/pessoal|número/.test(guardado), `${jogo}: nem no celular`);
  } catch (e) { falhas++; console.log('FALHA', jogo, e.stack.slice(0, 700)); for (const [i, p] of ps.entries()) await p.screenshot({ path: `fotos/v-erro-${i}.png` }).catch(() => {}); }
  const erros = [...new Set(m.erros)].filter((x) => !/Failed to load resource|WebSocket/.test(x)); if (erros.length) { falhas++; console.log('erros', erros.slice(0, 5)); }
  await m.fechar();
}
console.log('falhas', falhas); process.exit(falhas ? 1 : 0);
