import http from 'node:http'; import fs from 'node:fs'; import path from 'node:path';
const RAIZ=path.resolve(import.meta.dirname,'..');
const T={'.html':'text/html; charset=utf-8','.js':'text/javascript; charset=utf-8','.css':'text/css; charset=utf-8','.woff2':'font/woff2','.json':'application/json','.svg':'image/svg+xml','.png':'image/png'};
export const web=(porta)=>http.createServer((q,r)=>{let p=decodeURIComponent(q.url.split('?')[0]);if(p.endsWith('/'))p+='index.html';let f=path.join(RAIZ,p.replace(/^\/jogos\//,'/'));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream','cache-control':'no-store'});r.end(b)})}).listen(porta);
