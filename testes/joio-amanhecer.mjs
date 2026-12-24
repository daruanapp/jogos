// O dia chega a todos os celulares mesmo com rede ruim: node joio-amanhecer.mjs [caso]
import fs from 'node:fs'; fs.mkdirSync('fotos',{recursive:true}); import {montar} from './apoio.mjs';
const pausa=(ms)=>new Promise(r=>setTimeout(r,ms)); let falhas=0; const ok=(c,t)=>{if(!c)falhas++;console.log((c?'ok  ':'FALHOU ')+t);}; const quero=process.argv[2];
const nomes=['Ana','Rui','Bia','Caio','Duda','Eli','Fia'];
async function partida(rotulo,estragos){
  if(quero&&!rotulo.startsWith(quero))return; console.log('\n'+rotulo);
  const m=await montar(8700+Math.floor(Math.random()*400)*2,'joio'), ps=[]; const S=()=>n.evaluate(()=>JSON.parse(JSON.stringify(JOIO_APP.sessao.estado)));
  const n=await m.celular('narrador',{width:390,height:780}); try{
  await n.goto(m.url);await n.click('[data-a=sala]');await n.fill('#s-nome','Narra');await n.click('[data-j=abrir]');await n.waitForSelector('.s-codigo');const url=n.url();
  for(const nm of nomes){const p=await m.celular(nm);ps.push(p);await p.goto(url);await p.fill('#s-nome',nm);await p.click('[data-j=entrar]');await p.waitForSelector('.p-lista');}
  await n.waitForFunction(()=>document.querySelectorAll('.s-roda li').length===7);
  const comp=await n.evaluate(()=>JOIO.COMPOSICOES.find(c=>c.jogadores===7&&JSON.stringify(c).includes('"profecia"')).id);await n.click(`[data-j=comp][data-i="${comp}"]`);await n.click('[data-j=distribuir]');await n.waitForSelector('.mesa');await Promise.all(ps.map(p=>p.waitForSelector('button[data-segurar]')));
  await n.evaluate(()=>{const A=JOIO_APP,J=JOIO,S=()=>A.sessao.estado;A.fazer('blefes',{ids:J.blefesDisponiveis(S()).slice(0,3)});A.fazer('falsoPositivo',{id:S().players.find(p=>J.realAlignment(p)==='good').id});if(J.usaFalsosAliados(S())){const pers=J.comPapel(S(),'perseguidor'),q=J.qtdFalsosAliados(S()),dem=J.PERSONAGENS.filter(r=>r.categoria==='demonio');A.fazer('falsosAliados',{aliados:S().players.filter(p=>p.id!==pers.id).slice(0,q).map((p,i)=>({playerId:p.id,roleId:dem[i].id}))});}A.desenhar();});
  await n.click('[data-a=abrirInicio]');await n.click('.folha [data-a=iniciar]');if((await S()).phase==='setup')await n.click('.folha [data-a=iniciar]');
  // pula, pelo Grimório, os passos que não são da Profecia
  let prof;for(let g=0;g<40;g++){const a=await n.evaluate(()=>JOIO.passoAtual(JOIO_APP.sessao.estado));if(!a)break;const s=await S(),p=ps[s.players.findIndex(x=>x.id===a.playerId)];
    if(a.roleId!=='profecia'){await n.evaluate((a)=>{const s=JOIO_APP.sessao.estado;if(a.tipo==='alvo')JOIO_APP.ui.sel=[s.players.find(x=>x.id!==a.playerId&&JOIO.alvoPermitido(a,x)).id];JOIO_APP.desenhar();},a);
      if(a.tipo==='alvo'){await n.click('.papel [data-a=concluir]');}
      else{if(['numero'].includes(a.tipo)&&!a.ativo)await n.locator('.papel .chips .chip').first().click();if(a.tipo==='papel')await n.locator('.papel [data-a=respPapel]').first().click();
        if(a.tipo==='dupla'){if(!(await n.locator('.papel [data-a=respPapel]').count()))await n.click('.papel [data-a=respAusente]');else{await n.locator('.papel [data-a=respPapel]').first().click();for(let t=0;t<6&&(await n.evaluate(()=>JOIO_APP.ui.sel.length))<2;t++)await n.evaluate((t)=>{const s=JOIO_APP.sessao.estado,p=s.players.filter(x=>!JOIO_APP.ui.sel.includes(x.id))[t%2];JOIO_APP.A.ficha({id:p.id});JOIO_APP.desenhar();},t);}}
        if(await n.locator('.papel [data-a=mostrarPasso]').count()&&!(await n.locator('.papel [data-a=concluir]:not([disabled])').count()))await n.click('.papel [data-a=mostrarPasso]');await n.click('.papel [data-a=concluir]');}
      await pausa(60);continue;}
    prof=p;await p.waitForSelector('.p-ops button');await p.locator('.p-ops button').nth(0).click();await p.locator('.p-ops button').nth(1).click();await estragos.escolha?.({m,n,ps,prof});await p.click('[data-j=confirmar]');await n.waitForFunction(()=>JOIO_APP.ui.sel.length===2,null,{timeout:9000});
    if(!a.ativo)await n.locator('.papel .chips .chip').first().click();
    await prof.evaluate(()=>{window.passou=[];const f=()=>{const t=(document.body.dataset.fase+': '+document.querySelector('#sala h1')?.textContent).slice(0,40);if(window.passou.at(-1)?.[1]!==t)window.passou.push([Math.round(performance.now()),t]);};f();new MutationObserver(f).observe(document.body,{subtree:true,childList:true,attributes:true});});await estragos.resposta?.({m,n,ps,prof});await n.click('.papel [data-a=mostrarPasso]');if(!estragos.semEsperar){await p.waitForSelector('[data-j=visto]',{timeout:26000});await p.click('[data-j=visto]');}
    await n.click('.papel [data-a=concluir]');await pausa(estragos.semEsperar?0:60);}
  await estragos.amanhecer?.({m,n,ps,prof});await n.click('[data-a=amanhecer]');const t0=Date.now();ok((await S()).phase==='day','o narrador amanheceu');await estragos.depois?.({m,n,ps,prof});if(estragos.foto){await pausa(3300);await n.screenshot({path:'fotos/ja-atraso.png'});}
  const viram=await Promise.all(ps.map(p=>p.waitForFunction(()=>/Ninguém morreu|morreu nesta noite/.test(document.body.innerText),null,{timeout:estragos.prazo||12000}).then(()=>Date.now()-t0,()=>null)));
  ok(viram.every(x=>x!==null),`dia em ${viram.filter(x=>x!==null).length} de 7 celulares, em até ${Math.max(...viram)} ms`+(viram.some(x=>x===null)?`; ficaram de noite: ${nomes.filter((_,i)=>viram[i]===null)}`:''));
  await pausa(estragos.fica||1500);const fase=await Promise.all(ps.map(p=>p.evaluate(()=>document.body.dataset.fase)));ok(fase.every(x=>x==='dia'),'continua de dia: '+fase.join());
  const ps1=await prof.evaluate(()=>window.passou),t1=ps1[0][0],i=ps1.findIndex(x=>x[1].startsWith('dia'));ok(i>=0&&ps1.slice(i).every(x=>x[1].startsWith('dia')),'celular da Profecia: '+ps1.map(([t,x])=>`${t-t1} ms ${x}`).join(' > '));
  // e a mesa continua viva depois disso
  await n.evaluate(()=>{const v=JOIO_APP.sessao.estado.players;JOIO_APP.fazer('indicar',{por:v[0].id,alvo:v[1].id});JOIO_APP.ui.folha=null;JOIO_APP.desenhar();});const ind=await Promise.all(ps.map(p=>p.waitForFunction(()=>/indicou/.test(document.body.innerText),null,{timeout:8000}).then(()=>true,()=>false)));ok(ind.every(Boolean),`a indicação seguinte chegou a ${ind.filter(Boolean).length} de 7`);
  }catch(x){falhas++;console.log('FALHA',x.message.slice(0,500));await n.screenshot({path:'fotos/ja-n.png'});for(const p of ps)console.log('  ',p.rotulo,await p.evaluate(()=>document.body.dataset.fase+' | '+(window.passou||[]).map(x=>x.join(' ')).join(' > ')+' | '+document.querySelector('#sala').innerText.replace(/\s+/g,' ').slice(0,160)).catch(()=>''));}
  const er=[...new Set(m.erros)].filter(x=>!/ERR_|WebSocket/.test(x));if(er.length)console.log('erros',er.slice(0,4));if(m.bd.negados.length)console.log('negados',m.bd.negados.length);await m.fechar();
}
const acorda=(p)=>p.evaluate(()=>{for(const v of ['hidden','visible']){Object.defineProperty(document,'visibilityState',{value:v,configurable:true});Object.defineProperty(document,'hidden',{value:v==='hidden',configurable:true});document.dispatchEvent(new Event('visibilitychange'));}});
await partida('1 rede boa',{});
await partida('2 leitura lenta no celular da Profecia, com o narrador passando depressa',{semEsperar:true,resposta:({m})=>m.bd.estragar('leituraLenta','uid-',{ms:900,vezes:3}),fica:2500});
await partida('3 a rede do narrador cai na hora de responder à Profecia, depois de gravar',{resposta:({m})=>m.bd.estragar('respostaPerdida','uid-narrador',{so:(d)=>Object.keys(d).some(k=>k.startsWith('oculto'))})});
await partida('4 a rede do narrador cai na hora de amanhecer, depois de gravar',{amanhecer:({m})=>m.bd.estragar('respostaPerdida','uid-narrador')});
await partida('5 o servidor demora demais para confirmar a resposta',{resposta:({m})=>m.bd.estragar('respostaPerdida','uid-narrador',{ms:17000,so:(d)=>Object.keys(d).some(k=>k.startsWith('oculto'))}),prazo:30000,foto:true});
await partida('6 o celular da Profecia ficou bloqueado e a conexão morreu sem avisar',{amanhecer:async({m,prof})=>{m.bd.gelar('uid-'+prof.rotulo);},depois:async({prof})=>{await pausa(1500);await acorda(prof);},prazo:15000});
await partida('7 a escolha da Profecia grava, mas a confirmação se perde',{escolha:({m,prof})=>m.bd.estragar('respostaPerdida','uid-'+prof.rotulo)});
await partida('8 a conexão da Profecia morre com a tela acesa',{amanhecer:async({m,prof})=>{m.bd.gelar('uid-'+prof.rotulo);},prazo:26000});
await partida('9 a conexão do narrador morre sem avisar antes de amanhecer',{amanhecer:async({m})=>{m.bd.gelar('uid-narrador');},prazo:40000});
console.log('\nfalhas',falhas);process.exit(falhas?1:0);
