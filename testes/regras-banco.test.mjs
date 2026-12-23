import assert from 'node:assert/strict'; import test from 'node:test'; import { createRequire } from 'node:module'; import fs from 'node:fs';
const T = createRequire(import.meta.url)('targaryen');
const regras = JSON.parse(fs.readFileSync('../firebase/regras.json', 'utf8'));
const B = '/salas/salomao/BCDF'; const agora = Date.now();
let db = T.database(regras, null);
const faz = (uid, m, now = agora) => { const r = db.as(uid ? { uid } : null).update(B, m, now); if (r.allowed) db = r.newDatabase; return r.allowed; };
const le = (uid, p) => db.as(uid ? { uid } : null).read(B + p).allowed;
const cria = (uid) => ({ info: { criada: agora, lugares: { 0: true, 1: true } }, 'jogadores/0': { uid, nome: 'Ana' }, [`membros/${uid}`]: '0' });
const pub = (seq, por) => ({ publico: { seq, por, j: '{}' } });
test('sala: criar, entrar e lotar', () => {
  assert(!faz(null, cria('a'))); assert(faz('a', cria('a'))); assert(!faz('x', cria('x')), 'não recria por cima');
  assert(!faz('b', { 'jogadores/0': { uid: 'b', nome: 'B' }, 'membros/b': '0' }), 'lugar ocupado');
  assert(!faz('b', { 'membros/b': '1' }), 'membro sem lugar');
  assert(!faz('b', { 'jogadores/2': { uid: 'b', nome: 'B' }, 'membros/b': '2' }), 'lugar que não existe');
  assert(!faz('b', { 'jogadores/1': { uid: 'b', nome: 'x'.repeat(21) }, 'membros/b': '1' }), 'nome longo');
  assert(!faz('a', { 'jogadores/1': { uid: 'a', nome: 'A' } }), 'mesma pessoa em dois lugares');
  assert(faz('b', { 'jogadores/1': { uid: 'b', nome: 'Rui' }, 'membros/b': '1' }));
  assert(!faz('c', { 'jogadores/1': { uid: 'c', nome: 'C' }, 'membros/c': '1' }), 'sala cheia');
});
test('estado público: só membros, na ordem certa', () => {
  assert(!faz('c', pub(1, '0'))); assert(!faz('a', pub(2, '0'))); assert(!faz('a', pub(1, '1')));
  assert(faz('a', { ...pub(1, '0'), 'oculto/bar/0': 'ouro', 'oculto/bar/1': 'prata', 'oculto/bar/2': 'cedro', 'revelado/bar/0': '0', 'revelado/bar/1': 'todos' }));
  assert(!faz('b', pub(1, '1'))); assert(faz('b', pub(2, '1'))); assert(!le('c', '/publico')); assert(le('b', '/publico'));
});
test('segredos: só quem pode vê', () => {
  assert(le('a', '/oculto/bar/0')); assert(!le('b', '/oculto/bar/0')); assert(!le('c', '/oculto/bar/0'));
  assert(le('a', '/oculto/bar/1')); assert(le('b', '/oculto/bar/1')); assert(!le('c', '/oculto/bar/1'));
  for (const u of ['a', 'b', 'c', null]) { assert(!le(u, '/oculto/bar/2')); assert(!le(u, '/oculto')); assert(!le(u, '/oculto/bar')); assert(!le(u, '')); }
  assert(!faz('a', { 'oculto/bar/2': 'ouro' }), 'segredo não muda'); assert(!faz('b', { 'revelado/bar/0': '1' }), 'não toma a carta do outro');
  assert(faz('b', { 'revelado/bar/0': 'todos' })); assert(!faz('b', { 'revelado/bar/0': '0' }), 'não esconde de novo');
});
test('presença e limpeza', () => {
  assert(faz('a', { 'presenca/0': true })); assert(!faz('a', { 'presenca/1': true }));
  const apaga = (u, now) => db.as({ uid: u }).write(B, null, undefined, now).allowed;
  assert(!apaga('c', agora)); assert(apaga('c', agora + 9e7)); assert(apaga('a', agora));
  assert(!db.as({ uid: 'a' }).read('/').allowed); assert(!db.as({ uid: 'a' }).read('/salas/salomao').allowed);
});

test('12 lugares, sair e canal individual', () => {
  let d = T.database(regras, null); const f = (uid, m) => { const r = d.as({ uid }).update(B, m, agora); if (r.allowed) d = r.newDatabase; return r.allowed; };
  assert(f('u0', { info: { criada: agora, lugares: Object.fromEntries(Array.from({ length: 12 }, (_, i) => [i, true])) }, 'jogadores/0': { uid: 'u0', nome: 'A' }, 'membros/u0': '0' }));
  for (let i = 1; i < 12; i++) assert(f('u' + i, { [`jogadores/${i}`]: { uid: 'u' + i, nome: 'N' + i }, [`membros/u${i}`]: String(i) }));
  assert(!f('u12', { 'jogadores/12': { uid: 'u12', nome: 'X' }, 'membros/u12': '12' }));
  assert(f('u0', { publico: { seq: 1, por: '0', j: '{}' }, 'oculto/c/11': 'segredo', 'revelado/c/11': '11' }));
  assert(d.as({ uid: 'u11' }).read(B + '/oculto/c/11').allowed); assert(!d.as({ uid: 'u1' }).read(B + '/oculto/c/11').allowed);
  assert(f('u3', { 'individual/3': 'pronto' })); assert(!f('u3', { 'individual/4': 'x' })); assert(d.as({ uid: 'u5' }).read(B + '/individual').allowed); assert(!d.as({ uid: 'zz' }).read(B + '/individual').allowed);
  assert(!f('u4', { 'jogadores/3': null }), 'não tira o outro'); assert(f('u3', { 'jogadores/3': null, 'membros/u3': null })); assert(f('novo', { 'jogadores/3': { uid: 'novo', nome: 'Z' }, 'membros/novo': '3' }));
});
