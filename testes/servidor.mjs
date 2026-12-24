// Mini Realtime Database para testes: protocolo do SDK real + regras avaliadas pelo targaryen.
import { WebSocketServer } from 'ws';
import { createRequire } from 'node:module';
import fs from 'node:fs';
const targaryen = createRequire(import.meta.url)('targaryen');
export function iniciar(porta, arquivoRegras) {
  const regras = JSON.parse(fs.readFileSync(arquivoRegras, 'utf8'));
  let db = targaryen.database(regras, null);
  let arvore = null; const conexoes = new Set(); const negados = [], defeitos = []; let atraso = 0;
  const partes = (p) => p.split('/').filter(Boolean);
  const pega = (p, a = arvore) => { for (const k of partes(p)) { if (a === null || typeof a !== 'object') return null; a = a[k] ?? null; } return a ?? null; };
  const limpa = (v) => { if (v === null || v === undefined) return null; if (typeof v !== 'object') return v; const o = {}; for (const k of Object.keys(v)) { const x = limpa(v[k]); if (x !== null) o[k] = x; } return Object.keys(o).length ? o : null; };
  const poe = (p, v) => { const ks = partes(p); if (!ks.length) { arvore = limpa(v); return; } arvore = arvore && typeof arvore === 'object' ? arvore : {}; let a = arvore; for (const k of ks.slice(0, -1)) { if (!a[k] || typeof a[k] !== 'object') a[k] = {}; a = a[k]; } a[ks.at(-1)] = limpa(v); arvore = limpa(arvore); };
  const ts = (v, now) => (v && typeof v === 'object' ? (v['.sv'] === 'timestamp' ? now : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, ts(x, now)]))) : v);
  const cobre = (a, b) => (b + '/').startsWith(a + '/') || (a + '/').startsWith(b + '/');
  const norm = (p) => partes(p).join('/');
  function tenta(auth, tipo, p, v) {
    const now = Date.now(); v = ts(v, now); const d = db.as(auth);
    const r = tipo === 'm' ? d.update('/' + norm(p), v, now) : d.write('/' + norm(p), v, undefined, now);
    if (!r.allowed) { negados.push({ op: tipo, p, info: r.info }); return false; }
    db = r.newDatabase; const mud = [];
    if (tipo === 'm') for (const [k, x] of Object.entries(v)) { const q = norm(p + '/' + k); poe(q, x); mud.push(q); } else { poe(p, v); mud.push(norm(p)); }
    for (const c of conexoes) for (const q of c.escutas) if (mud.some((x) => cobre(q, x))) c.dados(q);
    return true;
  }
  const wss = new WebSocketServer({ port: porta });
  wss.on('connection', (ws) => {
    const c = { ws, auth: null, escutas: new Set(), aoSair: new Map() }; conexoes.add(c);
    const envia = (m) => { if (ws.readyState !== 1 || c.gelado) return; const s = JSON.stringify(m); const n = Math.ceil(s.length / 16000); if (n > 1) ws.send(String(n)); for (let i = 0; i < s.length; i += 16000) ws.send(s.slice(i, i + 16000)); };
    const defeito = (tipo, d) => { const i = defeitos.findIndex((f) => f.tipo === tipo && c.auth?.uid.startsWith(f.uid) && (!f.so || f.so(d))); if (i < 0) return null; const f = defeitos[i]; if (--f.vezes <= 0) defeitos.splice(i, 1); return f; };
    c.dados = (q) => envia({ t: 'd', d: { a: 'd', b: { p: q, d: pega(q) } } });
    envia({ t: 'c', d: { t: 'h', d: { ts: Date.now(), v: '5', h: `localhost:${porta}`, s: 's' + Math.random() } } });
    let falta = 0, buf = '';
    ws.on('message', (raw) => {
      const s = raw.toString(); if (s === '0' || c.gelado) return;
      if (!falta && /^\d+$/.test(s)) { falta = +s; buf = ''; return; }
      if (falta) { buf += s; if (--falta) return; } else buf = s;
      const msg = JSON.parse(buf); if (msg.t !== 'd') return;
      const { r, a, b } = msg.d; const ok = (d = '') => setTimeout(() => envia({ t: 'd', d: { r, b: { s: 'ok', d } } }), atraso); const nao = () => setTimeout(() => envia({ t: 'd', d: { r, b: { s: 'permission_denied', d: 'Permission denied' } } }), atraso);
      const leitura = (p) => { const x = db.as(c.auth).read('/' + norm(p)); if (!x.allowed) negados.push({ op: 'ler', p }); return x.allowed; };
      if (a === 'auth') { const pl = JSON.parse(Buffer.from(b.cred.split('.')[1], 'base64url')); c.auth = { uid: pl.user_id, token: pl }; ok({ auth: c.auth }); }
      else if (a === 'unauth') { c.auth = null; ok(); }
      else if (a === 'q') { if (!leitura(b.p)) return nao(); c.escutas.add(norm(b.p)); c.dados(norm(b.p)); ok({}); }
      else if (a === 'n') { c.escutas.delete(norm(b.p)); ok(); }
      else if (a === 'g') { const lento = defeito('leituraLenta'); if (lento) setTimeout(() => (leitura(b.p) ? ok(pega(b.p)) : nao()), lento.ms); else leitura(b.p) ? ok(pega(b.p)) : nao(); }
      else if (a === 'p' || a === 'm') {
        const f = a === 'm' && defeito('respostaPerdida', b.d), deu = tenta(c.auth, a, b.p, b.d);
        if (f && deu) { if (f.ms) setTimeout(ok, f.ms); else ws.terminate(); } // gravou, mas o celular não fica sabendo
        else deu ? ok() : nao();
      }
      else if (a === 'o') { c.aoSair.set(norm(b.p), b.d); ok(); }
      else if (a === 'oc') { c.aoSair.delete(norm(b.p)); ok(); }
      else ok();
    });
    ws.on('close', () => { conexoes.delete(c); for (const [p, v] of c.aoSair) tenta(c.auth, 'p', p, v); });
  });
  // Defeitos de rede para os testes. uid é o começo do uid, como 'uid-Ana'.
  const estragar = (tipo, uid, o = {}) => { defeitos.push({ tipo, uid, vezes: 1, ms: 0, ...o }); };
  const gelar = (uid) => { for (const c of conexoes) if (c.auth?.uid.startsWith(uid)) c.gelado = true; };       // a conexão morre sem avisar, como em um celular bloqueado
  return { estragar, gelar, negados, ver: () => arvore, como: (uid) => db.as(uid ? { uid } : null), derrubar: () => { for (const c of conexoes) c.ws.terminate(); }, poe: (p, v) => { poe(p, v); db = targaryen.database(regras, arvore); }, atrasar: (ms) => { atraso = ms; }, fechar: () => wss.close() };
}
