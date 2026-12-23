import {web} from './web.mjs'; import {iniciar} from './servidor.mjs'; import fs from 'node:fs';
import { chromium } from 'playwright';
const b64=(o)=>Buffer.from(JSON.stringify(o)).toString('base64url');
export async function montar(P=8200,jogo='salomao'){
  const s=web(P), bd=iniciar(P+1,'../firebase/regras.json');
  const nav=await chromium.launch(process.env.CHROME ? { executablePath: process.env.CHROME } : {}); const erros=[];
  let n=0;
  async function celular(rotulo,vp={width:390,height:760}){
    const uid='uid-'+rotulo+'-'+(++n); const ctx=await nav.newContext({viewport:vp,deviceScaleFactor:2,isMobile:true,hasTouch:true,locale:'pt-BR'});
    const tok=()=>`${b64({alg:'none'})}.${b64({user_id:uid,sub:uid,iat:Math.floor(Date.now()/1000),exp:Math.floor(Date.now()/1000)+3600,firebase:{sign_in_provider:'anonymous'}})}.x`;
    await ctx.route('https://www.gstatic.com/firebasejs/**',(r)=>r.fulfill({contentType:'text/javascript',body:fs.readFileSync('node_modules/firebase/'+r.request().url().split('/').pop()),headers:{'access-control-allow-origin':'*'}}));
    await ctx.route('**/comum/firebase-config.js',(r)=>r.fulfill({contentType:'text/javascript',body:`export const firebaseConfig={apiKey:'teste',projectId:'t',appId:'x',databaseURL:'http://localhost:${P+1}?ns=t'}`}));
    await ctx.route('https://identitytoolkit.googleapis.com/**',(r)=>{const u=r.request().url(); const h={'access-control-allow-origin':'*','access-control-allow-headers':'*'}; if(r.request().method()==='OPTIONS')return r.fulfill({status:200,headers:h}); return r.fulfill({contentType:'application/json',headers:h,body:JSON.stringify(u.includes('signUp')?{idToken:tok(),refreshToken:'r',expiresIn:'3600',localId:uid}:{users:[{localId:uid,lastLoginAt:'1',createdAt:'1'}]})})});
    await ctx.route('https://securetoken.googleapis.com/**',(r)=>r.fulfill({contentType:'application/json',headers:{'access-control-allow-origin':'*'},body:JSON.stringify({id_token:tok(),access_token:tok(),refresh_token:'r',expires_in:'3600',user_id:uid})}));
    const p=await ctx.newPage(); p.on('pageerror',(e)=>erros.push(rotulo+': '+e.message)); p.on('console',(m)=>{if(m.type()==='error')erros.push(rotulo+' console: '+m.text())}); p.rotulo=rotulo; return p;
  }
  return {url:`http://localhost:${P}/jogos/${jogo}/`,bd,celular,erros,fechar:async()=>{await nav.close();s.close();bd.fechar();}};
}
