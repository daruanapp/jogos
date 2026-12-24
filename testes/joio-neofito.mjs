// O Neófito escolhe a ficha virada, vê um Membro falso e nada no celular dele entrega a verdade: node joio-neofito.mjs
import fs from 'node:fs'; fs.mkdirSync('fotos',{recursive:true}); import {montar} from './apoio.mjs';
const pausa=(ms)=>new Promise(r=>setTimeout(r,ms)); let falhas=0; const ok=(c,t)=>{if(!c)falhas++;console.log((c?'ok  ':'FALHOU ')+t);};
for(const [N,MODO] of [[5,'escolha'],[6,'escolha'],[9,'escolha'],[6,'sorteio']]){ console.log(`\n${N} jogadores, modo ${MODO}`); const nomes=['Ana','Rui','Bia','Caio','Duda','Eli','Fia','Gil','Hugo'].slice(0,N);
  const m=await montar(9100+Math.floor(Math.random()*300)*2,'joio'), ps=[], chegou=nomes.map(()=>[]); const n=await m.celular('narrador',{width:390,height:780}); try{
  await n.goto(m.url);await n.click('[data-a=sala]');await n.fill('#s-nome','Narra');await n.click('[data-j=abrir]');await n.waitForSelector('.s-codigo');const url=n.url();
  for(const [i,nm] of nomes.entries()){const p=await m.celular(nm);ps.push(p);p.on('websocket',ws=>ws.on('framereceived',f=>chegou[i].push(String(f.payload))));await p.goto(url);await p.fill('#s-nome',nm);await p.click('[data-j=entrar]');await p.waitForSelector('.p-lista');}
  await n.waitForFunction((k)=>document.querySelectorAll('.s-roda li').length===k,N);
  const comps=await n.evaluate((k)=>JOIO.COMPOSICOES.filter(c=>c.jogadores===k&&c.papeis.includes('neofito')).map(c=>[c.id,c.nome]),N);if(!comps.length)throw new Error('sem composição com Neófito');const [id,nomeC]=comps[Math.floor(Math.random()*comps.length)];
  await n.click(`[data-j=comp][data-i="${id}"]`);await n.click(`[data-j=modo][data-i="${MODO}"]`);await n.click('[data-j=distribuir]');
  const carta=async(p)=>{await p.locator('button[data-segurar]').scrollIntoViewIfNeeded();const b=await p.locator('button[data-segurar]').boundingBox();await p.mouse.move(b.x+40,b.y+20);await p.mouse.down();await pausa(120);const t=await p.evaluate(()=>document.querySelector('.p-aberta')?.innerText||'');return t;};
  const vistas=[];
  if(MODO==='escolha'){await Promise.all(ps.map(p=>p.waitForSelector('.s-viradas')));for(const [i,p] of ps.entries()){await p.locator('[data-j=ficha]:not([disabled])').first().click();
    if(i<N-1){await p.waitForFunction(()=>/sua ficha/.test(document.body.innerText));vistas[i]=await carta(p);await p.mouse.up();}}}   // a carta é vista logo ao virar a ficha
  await n.waitForSelector('.mesa');await Promise.all(ps.map(p=>p.waitForFunction(()=>/Conheça seu personagem/.test(document.body.innerText))));
  const s=await n.evaluate(()=>JSON.parse(JSON.stringify(JOIO_APP.sessao.estado))), P=await n.evaluate(()=>Object.fromEntries(JOIO.PERSONAGENS.map(p=>[p.id,{nome:p.nome,cat:p.categoria}])));
  const i=s.players.findIndex(p=>p.roleId==='neofito'), neo=s.players[i], t=await carta(ps[i]); await ps[i].screenshot({path:`fotos/neo-${MODO}.png`});await ps[i].mouse.up(); await n.evaluate((id)=>{JOIO_APP.A.ficha({id});JOIO_APP.desenhar();},neo.id);await n.screenshot({path:'fotos/neo-narrador.png'});await n.evaluate(()=>{JOIO_APP.ui.folha=null;JOIO_APP.desenhar();});
  ok(neo.apparentRoleId&&neo.apparentRoleId!=='neofito'&&P[neo.apparentRoleId].cat==='membro',`${nomeC}: ${neo.name} é o Neófito e acredita ser ${P[neo.apparentRoleId].nome}`);
  ok(!s.players.some(p=>p!==neo&&(p.roleId===neo.apparentRoleId||p.apparentRoleId===neo.apparentRoleId)),'ninguém mais tem essa ficha');
  if(vistas[i]!==undefined)ok(vistas[i].includes(P[neo.apparentRoleId].nome)&&!/ne[óo]fito/i.test(vistas[i]),'ao virar a ficha, viu: '+vistas[i].split('\n').filter(Boolean).slice(0,2).join(' / '));else console.log('     (foi a última ficha: vista já na tela seguinte)');
  ok(t.includes(P[neo.apparentRoleId].nome)&&!/ne[óo]fito/i.test(t),'na preparação, continua vendo: '+t.split('\n').filter(Boolean).slice(0,2).join(' / '));
  // outro Membro de verdade vê a carta com o mesmo formato
  const k=s.players.findIndex(p=>p!==neo&&P[p.roleId].cat==='membro'), t2=await carta(ps[k]);await ps[k].mouse.up();ok(t2.split('\n').filter(Boolean)[1]===t.split('\n').filter(Boolean)[1],'a carta tem o mesmo formato da de um Membro de verdade');
  // o jogo inteiro até o primeiro dia
  await n.evaluate(()=>{const A=JOIO_APP,J=JOIO,S=()=>A.sessao.estado;A.fazer('blefes',{ids:J.blefesDisponiveis(S()).slice(0,3)});if(J.comPapel(S(),'profecia'))A.fazer('falsoPositivo',{id:S().players.find(p=>J.realAlignment(p)==='good').id});if(J.usaFalsosAliados(S())){const pers=J.comPapel(S(),'perseguidor'),q=J.qtdFalsosAliados(S()),dem=J.PERSONAGENS.filter(r=>r.categoria==='demonio');A.fazer('falsosAliados',{aliados:S().players.filter(p=>p.id!==pers.id).slice(0,q).map((p,i)=>({playerId:p.id,roleId:dem[i].id}))});}A.desenhar();});
  await n.click('[data-a=abrirInicio]');await n.click('.folha [data-a=iniciar]');if(await n.evaluate(()=>JOIO_APP.sessao.estado.phase==='setup'))await n.click('.folha [data-a=iniciar]');
  const passos=await n.evaluate(()=>JOIO.passosDaNoite(JOIO_APP.sessao.estado).map(a=>[a.playerId,a.roleId,a.aparente]));const dele=passos.filter(x=>x[0]===neo.id);
  ok(dele.every(x=>x[1]===neo.apparentRoleId),dele.length?`à noite, é chamado como ${P[neo.apparentRoleId].nome}`:`${P[neo.apparentRoleId].nome} não age na primeira noite`);
  const outros=ps.map((_,q)=>q).filter(q=>chegou[q].some(f=>/neofito|Ne[óo]fito/.test(f)));ok(!outros.length,'a palavra Neófito não chegou a nenhum celular de jogador, nem escondida'+(outros.length?': '+outros.map(q=>nomes[q]):''));ok(chegou[i].some(f=>f.includes(neo.apparentRoleId)),`ao celular dele só chegou "${neo.apparentRoleId}"`);
  }catch(x){falhas++;console.log('FALHA',x.message.slice(0,400));await n.screenshot({path:'fotos/neo-erro.png'});}
  const er=[...new Set(m.erros)];if(er.length)console.log('erros',er.slice(0,3));await m.fechar();
}
console.log('\nfalhas',falhas);process.exit(falhas?1:0);
