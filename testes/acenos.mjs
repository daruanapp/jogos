// Partidas completas de Por Acenos em um celular: node acenos.mjs [duplas] [partidas] [fotos]
import fs from 'node:fs'; fs.mkdirSync('fotos',{recursive:true}); import {montar} from './apoio.mjs'; import * as R from '../acenos/regras.js'; import {PALAVRAS} from '../acenos/palavras.js';
const D=Number(process.argv[2]||2), PARTIDAS=Number(process.argv[3]||1), FOTOS=process.argv[4]==='fotos';
const m=await montar(9300+Math.floor(Math.random()*200)*2,'acenos'); let falhas=0; const ok=(c,t)=>{if(!c)falhas++;if(!c||!/^\./.test(t))console.log((c?'ok  ':'FALHOU ')+t);}; const pausa=(ms)=>new Promise(r=>setTimeout(r,ms));
const nomes=['Ana','Rui','Beatriz','Guilherme','Caio','Duda','Elias','Fernanda','Gabriel','Helena','Isa','João'].slice(0,D*2);
const p=await m.celular('Mesa',D>3?{width:320,height:568}:{width:390,height:760}); const tiradas=new Set();
// o relógio do navegador adianta quando o teste pede, para não esperar 30 segundos por vez
await p.addInitScript(()=>{let s=0;const o=performance.now.bind(performance);performance.now=()=>o()+s;window.adianta=(ms)=>{s+=ms;};});
const foto=async(n,x={})=>{if(FOTOS&&!tiradas.has(n)){tiradas.add(n);await pausa(350);await p.screenshot({path:`fotos/a-${n}.png`,...x});}};
const est=()=>p.evaluate(()=>JSON.parse(localStorage.getItem('acenos.partida')||'null')?.estado||null);
const larg=async(t)=>{const d=await p.evaluate(()=>{const c=document.documentElement.clientWidth;return document.documentElement.scrollWidth>c?[...document.querySelectorAll('#tela *')].filter(x=>x.getBoundingClientRect().right>c+1).map(x=>x.className).slice(0,3):null;});if(d)ok(false,`${t} passa da largura: ${d}`);};
const toca=(a)=>p.click(`#tela [data-a=${a}]`);
const desliza=async(dx)=>{const b=await p.locator('.palco .tabua').boundingBox(),x=b.x+b.width/2,y=b.y+b.height/2;await p.mouse.move(x,y);await p.mouse.down();await p.mouse.move(x+dx/2,y+3,{steps:3});await p.mouse.move(x+dx,y+5,{steps:3});await p.mouse.up();};
const muda=async(n)=>{await p.waitForFunction((n)=>document.body.dataset.n!==n,n,{timeout:4000});await pausa(270);};
async function curadoria(){let e=await est();ok(e.maos.length===D*2,`curadoria com ${e.maos.map(x=>x.length).join('+')} cartas`);const saiu=[];
  for(let q=0;q<D*2;q++){await p.waitForSelector(`[data-a=ver]`);ok((await p.textContent('.nomao'))===nomes[q],'.passa para '+nomes[q]);ok(!(await p.locator('.mao').count()),'.cartas escondidas');await larg('passe');await toca('ver');await p.waitForSelector('.mao');await larg('cartas');await foto('02cartas');
    e=await est();const tela=await p.$$eval('.mao b',l=>l.map(x=>x.textContent));ok(tela.join()===e.maos[q].map(c=>PALAVRAS[c].palavra).join(),'.cartas de quem está com o celular');
    for(let i=0;i<(q%3)*2;i++){const c=e.maos[q][i%2];saiu.push(c);await p.click(`[data-a=trocar][data-i="${c}"]`);e=await est();ok(!e.maos.flat().includes(c),'.trocou');}
    if(q===1){await p.reload();await toca('retomar');ok((await p.$$eval('.mao b',l=>l.length))===e.maos[1].length,'recarregou na curadoria');}
    await toca('pronto');}
  e=await est();ok(e.fase==='jogo'&&!e.baralho.some(c=>saiu.includes(c))&&new Set(e.baralho).size===40,`baralho de 40, ${saiu.length} trocadas ficaram fora`);return e;}
async function partida(k){let e=await curadoria(),vezes=0,ult={},deslizes=0;const base=await p.$('#tela');
  for(let g=0;g<400&&e?.fase==='jogo';g++){
    if(e.abre){ok(/Rodada/.test(await p.textContent('.faixa p')),`rodada ${e.rodada+1}: ${await p.textContent('.rodada h2')}`);await larg('rodada');await foto('03rodada'+(e.rodada+1),{fullPage:true});await toca('abrirRodada');e=await est();}
    if(e.maoDe[e.vez]===null){ok(ult[e.vez]===undefined,'.só pergunta na primeira vez');await larg('escolha');await foto('04escolha');await p.click(`#tela [data-a=escolher][data-i="${g%2}"]`);e=await est();if(g===1){await toca('desescolher');await p.click(`#tela [data-a=escolher][data-i="0"]`);e=await est();}}
    else ok(ult[e.vez]!==undefined,'.já tinha escolhido');
    const q=R.comBaralho(e);ok((await p.textContent('.nomao'))===nomes[q]&&q!==ult[e.vez],'.o baralho alterna na dupla');ult[e.vez]=q;await larg('preparo');await foto('05preparo'+(e.rodada+1));await toca('comecar');await p.waitForSelector('.vez');e=await est();vezes++;
    const alto=await p.evaluate(()=>[document.documentElement.scrollHeight,innerHeight]);if(alto[0]>alto[1]+1)ok(false,'a tela da vez rola: '+alto);
    ok((await p.locator('.vez [data-a=pulo]').count())===(e.rodada?1:0)&&(await p.locator('.vez [data-a=erro]').count())===(e.rodada?1:0),'.botões certos na rodada '+(e.rodada+1));
    const quantas=3+R.acaso(9);
    for(let i=0;i<quantas;i++){ if(!e.turno||e.turno.fim)break; const n=await p.evaluate(()=>document.body.dataset.n);ok((await p.textContent('.palco .palavra'))===PALAVRAS[e.turno.carta].palavra,'.palavra certa');await larg('vez');if(i===2)await foto('06vez'+(e.rodada+1));
      const s=R.acaso(10),t=e.rodada===0||s<7?'acerto':s<9?'erro':'pulo',antes=e; if(i%2&&t!=='pulo'){if(e.rodada===0&&i===3){await desliza(-150);await pausa(60);ok((await est()).n===e.n,'.na rodada 1, deslizar para a esquerda não faz nada');}await desliza(t==='acerto'?140:-140);deslizes++;}else await toca(t);
      await muda(n);e=await est();const h=e.turno.hist.at(-1);ok(h[0]===antes.turno.carta&&h[1]===t,`.marcou ${t} (${h[1]})`);
      if(i===4&&!e.turno.fim){await toca('desfazer');await pausa(280);e=await est();ok(e.turno.carta===antes.turno.carta,'.desfazer trouxe a carta');}
      if(i===2&&vezes===2&&!e.turno.fim){const c=e.turno.carta;await p.reload();await toca('retomar');await p.waitForSelector('[data-a=continuar]');ok(!(await p.locator('.palavra').count()),'recarregou no meio da vez: tempo parado e carta escondida');e=await est();ok(e.turno.carta===c&&e.turno.resta<30000,'mesma carta, com '+Math.round(e.turno.resta/1000)+' s');await foto('07pausa');await toca('continuar');await p.waitForSelector('.vez');await p.click('.vez [data-a=menu]');await foto('08menu');await p.click('#janela [data-a=regras]');await p.waitForSelector('.tres');await foto('09regras');await p.click('#janela [data-a=fecha]');await toca('continuar');await p.waitForSelector('.vez');}
    }
    if(!e.turno.fim){await p.evaluate(()=>adianta(26000));await p.waitForTimeout(150);if((await p.locator('.vez.acaba').count()))await foto('10acaba');await p.evaluate(()=>adianta(6000));await p.waitForSelector('.resumo');e=await est();ok(e.turno.fim==='tempo'&&e.turno.carta===null,'.o tempo acabou');
      if(e.turno.hist.length&&g%3===0){const a=e.turno.acertos.length;await toca('corrigir');e=await est();ok(Math.abs(e.turno.acertos.length-a)===1,'.corrigiu a última');if(g%2)await toca('corrigir');e=await est();}}
    else{await p.waitForSelector('.resumo');console.log('     monte acabou antes do tempo:',e.turno.fim,'na rodada',e.rodada+1);}
    await larg('resumo');await foto('11resumo'+(e.rodada+1),{fullPage:true});ok((await p.$$eval('.acertos li',l=>l.length))===e.turno.acertos.length,'.acertos na tela');
    const vez=e.vez,rod=e.rodada;await toca('seguir');const x=await est();if(x&&x.fase==='jogo'){ok(x.vez===(vez+1)%D,'.passou para a próxima dupla');if(x.rodada!==rod)ok(x.abre&&x.monte.length===40,`fim da rodada ${rod+1} em ${vezes} vezes: ${x.pontos.map(l=>l[rod]).join(' a ')}`);}e=x;}
  await p.waitForSelector('.pergunta');const t=await p.$$eval('.placar tbody tr',l=>l.map(r=>[...r.children].map(x=>x.textContent)));ok(t.reduce((a,r)=>a+Number(r[4]),0)===120,`fim em ${vezes} vezes, ${deslizes} deslizes: ${await p.textContent('.centro h2')} ${t.map(r=>r[4]).join(', ')}`);ok(t.every((r,i)=>!i||Number(t[i-1][4])>=Number(r[4])),'.placar em ordem');await larg('fim');await foto('12fim',{fullPage:true});
  ok((await p.locator('.lista li').count())===40,'lista das 40 palavras');}
try{
  await p.goto(m.url);await p.waitForSelector('.conto');await larg('início');await foto('00inicio',{fullPage:true});await toca('duplas');for(let i=2;i<D;i++)await toca('maisDupla');for(const [i,n] of nomes.entries())await p.fill(`[data-q="${i}"]`,n);
  await toca('maisDupla').catch(()=>{});if(D<6){await p.click(`[data-a=tira][data-i="${D}"]`);}ok((await p.locator('.duplas li').count())===D,D+' duplas');await p.click('[data-a=nivel][data-i="2"]');if(D>2)await p.click('[data-a=nivel][data-i="3"]');await larg('duplas');await foto('01duplas',{fullPage:true});
  await toca('preparar');let antes;
  for(let k=0;k<PARTIDAS;k++){await partida(k);if(k<PARTIDAS-1){antes=await p.evaluate(()=>JSON.parse(localStorage.getItem('acenos.recentes')).slice(0,40));await toca('deNovo');ok((await p.$$eval('[data-q]',l=>l.map(x=>x.value).join()))===nomes.join()&&(await p.locator('.chip[aria-pressed=true]').count())===(D>2?3:2),'jogar de novo traz as duplas e os níveis');await foto('13denovo',{fullPage:true});await toca('resultado');await toca('deNovo');await toca('preparar');const e=await est();ok(!e.maos.flat().some(c=>antes.includes(c)),'cartas diferentes da partida anterior');}}
  // todas as palavras cabem na tábua, até no celular pequeno
  await toca('deNovo');await toca('preparar');for(let i=0;i<D*2;i++){await toca('ver');await toca('pronto');}await toca('abrirRodada');await p.click('#tela [data-a=escolher]');await toca('comecar');
  for(const v of [{width:320,height:568},{width:390,height:760}]){await p.setViewportSize(v);const ruins=await p.evaluate(async()=>{const {PALAVRAS}=await import('./palavras.js');const r=[];const t=document.querySelector('.tabua'),b=document.querySelector('.palavra');for(const x of PALAVRAS){b.textContent=x.palavra;let a=t.querySelector('.alt');if(!a){a=document.createElement('p');a.className='alt';b.after(a);}a.textContent=x.alt?'também vale: '+x.alt:'';dispatchEvent(new Event('resize'));const c=t.querySelector('.cat').getBoundingClientRect(),q=(x.alt?a:b).getBoundingClientRect(),u=b.getBoundingClientRect(),k=t.getBoundingClientRect();if(b.scrollWidth>b.clientWidth||q.bottom>c.top+1||u.top<k.top)r.push(x.palavra+' '+b.style.fontSize);}return r;});ok(!ruins.length,`as 300 palavras cabem em ${v.width}×${v.height} ${ruins.slice(0,6)}`);}
}catch(x){falhas++;console.log('FALHA',x.stack.slice(0,900));await p.screenshot({path:'fotos/a-erro.png'}).catch(()=>{});}
console.log({D},'erros',[...new Set(m.erros)].slice(0,6),'falhas',falhas);await m.fechar();process.exit(falhas?1:0);
