import assert from 'node:assert/strict'; import test from 'node:test'; import * as R from '../salomao/regras.js';
const {MERC,ORDEM}=R; const base=(vaz)=>{const b=R.montarBaralho();const d=R.distribuir({partida:1,rodada:1,selos:[0,0],primeiro:0,baralho:b});for(const m of vaz)d.estado.tiradas[m]=MERC[m].fichas.length;return d.estado;};
test('toda combinação de 3 mercadorias, com qualquer uma sendo a última e qualquer sobra de fichas',()=>{let n=0;
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++)for(let k=j+1;k<6;k++)for(const ult of [ORDEM[i],ORDEM[j],ORDEM[k]]){const outras=[ORDEM[i],ORDEM[j],ORDEM[k]].filter(x=>x!==ult);
  for(let sobra=1;sobra<=Math.min(7,MERC[ult].fichas.length);sobra++)for(let vende=MERC[ult].minimo;vende<=7&&vende<=MERC[ult].cartas;vende++){const e=base(outras);e.tiradas[ult]=MERC[ult].fichas.length-sobra;e.maos[0]=[100,101,102,103,104,105,106].slice(0,vende);
   const r=R.aplicar(e,0,{t:'vender',ids:[...e.maos[0]]},(id)=>id>=100?ult:'camelo').estado; const deve=vende>=sobra; assert.equal(r.fase,deve?'fim':'jogando',`${outras}+${ult} sobra ${sobra} vende ${vende}`); assert.equal(r.motivo,deve?'fichas':null); n++;}}
 console.log('casos conferidos:',n);});
test('com 1 ou 2 vazias continua',()=>{for(const v of [[],['ouro']]){const e=base(v);e.tiradas.prata=4;e.maos[0]=[100,101];const r=R.aplicar(e,0,{t:'vender',ids:[100,101]},()=> 'prata').estado;assert.equal(r.fase,'jogando');}});
test('pilhas de bônus vazias não encerram',()=>{const e=base([]);e.bonusTopo={3:7,4:6,5:5};e.maos[0]=[100,101,102];const r=R.aplicar(e,0,{t:'vender',ids:[100,101,102]},()=>'cedro').estado;assert.equal(r.fase,'jogando');});
