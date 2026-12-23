// Votação com gente sem celular: 5 celulares e 2 pessoas marcadas pelo narrador, uma delas o Servo.
import {montar} from './apoio.mjs';
const m=await montar(9100+Math.floor(Math.random()*200)*2,'joio'), pausa=(ms)=>new Promise(r=>setTimeout(r,ms)); let falhas=0; const ok=(c,t)=>{if(!c)falhas++;console.log((c?'ok  ':'FALHOU ')+t);};
try{
const n=await m.celular('narrador',{width:390,height:780}); await n.goto(m.url); await n.click('[data-a=sala]'); await n.fill('#s-nome','Narra'); await n.click('[data-j=abrir]'); await n.waitForSelector('.s-codigo'); const url=n.url(), ps=[];
for(const nm of ['Ana','Rui','Bia','Caio','Duda']){const p=await m.celular(nm); ps.push(p); await p.goto(url); await p.waitForSelector('#s-nome'); await p.fill('#s-nome',nm); await p.click('[data-j=entrar]'); await p.waitForSelector('.p-lista');}
await n.waitForFunction(()=>document.querySelectorAll('.s-roda li').length===5); for(const x of ['Eli','Fia']){await n.fill('#s-sem',x); await n.click('.s-sem button');}
const comp=await n.evaluate(()=>JOIO.COMPOSICOES.find(c=>c.jogadores===7&&c.papeis.includes('servo')).id); await n.click(`[data-j=comp][data-i="${comp}"]`); await n.click('[data-j=distribuir]'); await n.waitForSelector('.mesa');
// põe a mesa direto no dia 1, com a Fia (sem celular) de Servo seguindo a Ana
await n.evaluate(()=>{const s=JOIO_APP.sessao.estado,sv=s.players.find(p=>p.roleId==='servo'),f=s.players[6];[sv.roleId,f.roleId]=[f.roleId,sv.roleId];s.players.forEach(p=>{p.initialRoleId=p.roleId;p.apparentRoleId=null;});s.phase='day';s.round=1;s.servoTargetId=s.players[0].id;s.distractionTargetId=null;JOIO_APP.desenhar();});
await Promise.all(ps.map(p=>p.waitForFunction(()=>/Ninguém morreu/.test(document.body.innerText)))); const ids=await n.evaluate(()=>JOIO_APP.sessao.estado.players.map(p=>p.id));
const vota=async(por,alvo)=>{await n.evaluate(([a,b])=>{JOIO_APP.fazer('indicar',{por:a,alvo:b});JOIO_APP.desenhar();},[ids[por],ids[alvo]]); await n.click('[data-a=salaSeg][data-n="2"]'); await n.click('[data-a=abrirVotacao]'); await Promise.all(ps.map(p=>p.waitForSelector('.p-relogio')));};
const mesa=(i,t)=>Promise.all(ps.map(p=>p.waitForFunction(([i,t])=>(document.querySelectorAll('.disco-r .ini')[i].textContent==='SIM')===t,[i,t],{timeout:2500})));
await vota(1,2); const voto=(i)=>n.click(`.votos [data-id="${ids[i]}"]`);
await voto(5); await mesa(5,true); ok(true,'mão de quem está sem celular aparece em todos'); await voto(5); await mesa(5,false); ok(true,'e some quando o narrador retira'); await voto(5);
await voto(6); await mesa(6,true); ok(true,'mão do Servo sem celular aparece em todos'); const total=()=>n.evaluate(()=>JOIO_SALA.contagem()); ok((await total()).total===1,'mas ainda não conta, porque Ana não votou');
await ps[0].click('[data-j=votar]'); await mesa(0,true); ok((await total()).total===3,'Ana votou: conta Ana, Eli e o Servo'); await ps[0].click('[data-j=retirar]'); await mesa(0,false); await ps[0].click('[data-j=votar]'); await mesa(0,true);
// narrador recarrega no meio do relógio: nenhum voto se perde
await n.reload(); await n.waitForFunction(()=>/completou a volta/.test(document.body.innerText),null,{timeout:40000}); await pausa(300); const r=await n.evaluate(()=>JOIO.contarVotos(JOIO_APP.sessao.estado).votantes); ok(r.join()===[ids[0],ids[5],ids[6]].join(),'recarregou no meio do relógio e manteve os votos: '+r);
ok(!(await ps[1].evaluate(()=>/efeito de um/.test(document.body.innerText))),'sem diferença, sem aviso'); await voto(6); await pausa(200); ok(await n.evaluate(()=>/Só você vê isto/.test(document.body.innerText)),'narrador baixa a mão do Servo e vê a diferença'); await ps[1].waitForFunction(()=>/efeito de um/.test(document.body.innerText)); ok((await ps[1].evaluate(()=>document.querySelector('.p-grande').innerText)).startsWith('3'),'total continua 3');
await n.click('[data-a=confirmarVotacao]'); await ps[1].waitForFunction(()=>/Votações de hoje/.test(document.body.innerText)); const h=await ps[1].evaluate(()=>document.querySelector('.p-hist').innerText.replace(/\s+/g,' ')); ok(/Bia: 3 votos/.test(h)&&/Ana e Eli/.test(h)&&!/Fia/.test(h),h);
// celular cai com o relógio andando: o narrador pode marcar por ele
await vota(2,3); await ps[1].context().setOffline(true); m.bd.derrubar?.('Rui'); await ps[1].close(); await n.waitForFunction((id)=>!JOIO_SALA.tem(id),ids[1],{timeout:9000}); await voto(1); await Promise.all(ps.filter((_,i)=>i!==1).map(p=>p.waitForFunction(()=>document.querySelectorAll('.disco-r .ini')[1].textContent==='SIM'))); ok(true,'celular caiu: narrador marcou por ele e todos viram');
}catch(x){falhas++;console.log('FALHA',x.message.slice(0,700));}
console.log('erros',[...new Set(m.erros)].slice(0,6),'negados',JSON.stringify(m.bd.negados.slice(0,3)).slice(0,500),'falhas',falhas); await m.fechar(); process.exit(falhas?1:0);
