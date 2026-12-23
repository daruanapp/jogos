import fs from 'node:fs'; fs.mkdirSync('fotos',{recursive:true});
import {montar} from './apoio.mjs';
const m=await montar(8210); const a=await m.celular('ana',{width:390,height:760}), r=await m.celular('rui',{width:360,height:560}); const ps=[a,r]; let fotos=0;
const est=(p)=>p.evaluate(()=>({mer:[...document.querySelectorAll('[data-pos]')].map(c=>c.getAttribute('aria-label')),mao:[...document.querySelectorAll('[data-id]')].map(c=>c.getAttribute('aria-label')),vez:!!document.querySelector('.dica.vez'),fim:document.querySelector('#fim').open,dados:document.querySelector('.dados')?.textContent,pil:[...document.querySelectorAll('.pilha')].map(c=>c.getAttribute('aria-label')).join('|'),ult:document.querySelector('.ultima')?.textContent,cam:document.querySelector('.camelos')?.textContent,rola:document.documentElement.scrollWidth>innerWidth||document.querySelector('.mesa')?.scrollHeight>document.querySelector('.mesa')?.clientHeight+1}));
const sort=(l)=>l[Math.floor(Math.random()*l.length)];
async function vez(p,q){ // devolve true se jogou
  return p.evaluate(async()=>{const S=(l)=>l[Math.floor(Math.random()*l.length)],$=(s)=>[...document.querySelectorAll(s)],bt=()=>document.querySelector('[data-a=jogar]');const n=(c)=>c.getAttribute('aria-label').split(' n')[0];
    for(let t=0;t<60;t++){document.querySelector('[data-a=limpar]')?.click();const bens=$('[data-pos]').filter(c=>!/^Camelo/.test(n(c))),cam=$('[data-pos]').filter(c=>/^Camelo/.test(n(c))),mao=$('[data-id]');const x=Math.random();
      if(x<.12&&cam.length)cam[0].click();
      else if(x<.6&&mao.length){const g=Object.groupBy(mao,n);const k=S(Object.keys(g).filter(k=>g[k].length>1||t>20));if(!k)continue;g[k].forEach(c=>c.click());}
      else if(x<.8&&bens.length)S(bens).click();
      else{const k=Math.min(bens.length,2+Math.floor(Math.random()*2));bens.sort(()=>Math.random()-.5).slice(0,k).forEach(c=>c.click());const tipos=new Set(bens.slice(0,k).map(n));let f=k;for(const c of mao.sort(()=>Math.random()-.5)){if(f&&!tipos.has(n(c))&&Math.random()<.7){c.click();f--}}while(f-->0)document.querySelector('[data-a=mais]:not([disabled])')?.click();}
      if(bt()){const txt=bt().textContent;bt().click();return txt}}
    return null});
}
let turnos=0,rodadas=0,partidas=0;
try{
await a.goto(m.url); await a.fill('#nome','Ana'); await a.click('[data-a=abrir]'); await a.waitForSelector('.cod');
const cod=(await a.textContent('.cod')).trim();
await r.goto(m.url); await r.fill('#nome','Rui'); await r.click('[data-a=codigo]'); await r.fill('#codigo',cod.toLowerCase()); await r.click('[data-a=codigo]'); await r.waitForSelector('[data-a=dar]');
await r.click('[data-a=dar]'); await Promise.all(ps.map(p=>p.waitForSelector('.mesa')));
for(;partidas<2&&turnos<900;){
  const [ea,er]=[await est(a),await est(r)];
  if(ea.rola)console.log('ROLAGEM a');
  if(ea.fim&&er.fim){rodadas++;const ta=await a.textContent('#tit-fim'),tr=await r.textContent('#tit-fim');const na=(await a.locator('#fim .total').first().innerText()).replace(/\s+/g,' '),nr=(await r.locator('#fim .total').first().innerText()).replace(/\s+/g,' ');console.log(`rodada ${rodadas}: "${ta}" / "${tr}" | ${na} | ${nr} | turnos ${turnos}`);
    if(rodadas===1){await a.waitForTimeout(500);await a.screenshot({path:'fotos/7-fim.png'});await r.screenshot({path:'fotos/7-fim-r.png'});}
    if(/venceu a partida|mercador oficial/.test(ta)){partidas++;await a.screenshot({path:`fotos/8-partida${partidas}.png`});if(partidas===2)break;}
    await a.click('#fim .bt'); await a.waitForFunction(()=>!document.querySelector('#fim').open); await r.waitForFunction(()=>/Ir para a mesa/.test(document.querySelector('#fim .bt').textContent)); await r.click('#fim .bt'); continue;}
  if(JSON.stringify(ea.mer)!==JSON.stringify(er.mer)||ea.pil!==er.pil){await a.waitForTimeout(60);const [x,y]=[await est(a),await est(r)];if(!x.fim&&!y.fim&&x.vez===y.vez)continue;if(JSON.stringify(x.mer)!==JSON.stringify(y.mer))continue;}
  const p=ea.vez?a:er.vez?r:null; if(!p){await a.waitForTimeout(40);continue;}
  const outro=p===a?r:a; const antes=(await est(outro)).ult; const t=await vez(p); if(!t){console.log('SEM JOGADA',await est(p));break;} turnos++;
  await outro.waitForFunction((u)=>document.querySelector('.ultima').textContent!==u||document.querySelector('#fim').open||document.querySelector('.dica.vez'),antes,{timeout:8000}); await p.waitForFunction(()=>!document.querySelector('[data-a=jogar]'),null,{timeout:8000});
  const [x,y]=[await est(a),await est(r)]; const c=(d)=>+d.dados.split(' ')[0]; if(!x.fim&&(c(x)!==y.mao.length||c(y)!==x.mao.length))console.log('CONTAGEM',x,y);
  if(turnos===9){await a.waitForTimeout(500);await a.screenshot({path:'fotos/6-meio-a.png'});await r.screenshot({path:'fotos/6-meio-r.png'});}
  if(turnos===12){await r.reload();await r.waitForSelector('.mesa');console.log('recarregou e voltou:',(await est(r)).mao.length===y.mao.length);}
  if(turnos===16){m.bd.derrubar();await a.waitForTimeout(400);console.log('queda de rede derrubada');}
}
}catch(e){console.log('FALHA',e.message.slice(0,500));await a.screenshot({path:'fotos/erro-a.png'});await r.screenshot({path:'fotos/erro-r.png'});}
console.log({turnos,rodadas,partidas},'erros',[...new Set(m.erros)].slice(0,6),'negados',m.bd.negados.slice(0,5)); await m.fechar(); process.exit(0);
