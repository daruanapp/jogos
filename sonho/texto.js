// O Sonho do Rei: comparar palavras. Serve para cortar dicas repetidas e para reconhecer o palpite.
const MIUDAS = new Set(['a', 'o', 'as', 'os', 'um', 'uma', 'de', 'do', 'da', 'dos', 'das', 'e', 'em', 'no', 'na', 'nos', 'nas', 'ao', 'aos', 'com', 'para', 'por', 'pelo', 'pela', 'que']);
export const semAcento = (t) => String(t ?? '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
/** Minúsculas, sem acento e sem pontuação. Um símbolo sozinho ("$") continua valendo. */
export const normal = (t) => { const s = semAcento(t).trim(), l = s.replace(/[^a-z0-9 ]+/g, ' ').replace(/\s+/g, ' ').trim(); return l || s; };
export const partes = (t) => { const l = normal(t).split(' '), f = l.filter((p) => !MIUDAS.has(p)); return f.length ? f : l; };
const colada = (t) => partes(t).join('');

const FIM_PLURAL = [['oes', 'ao'], ['aes', 'ao'], ['aos', 'ao'], ['ais', 'al'], ['eis', 'el'], ['ois', 'ol'], ['uis', 'ul'], ['ns', 'm'], ['res', 'r'], ['zes', 'z'], ['ses', 's'], ['s', '']];
const SEM_PLURAL = new Set(['deus', 'jesus', 'reis', 'tres', 'dois', 'seis', 'mais', 'menos', 'lapis', 'atlas', 'jonas', 'moises', 'tomas', 'lucas', 'judas', 'pilatos', 'herodes', 'elias', 'isaias', 'jeremias', 'zacarias', 'ezequias', 'josias', 'neemias', 'golias', 'esdras', 'nicodemos', 'barrabas', 'dorcas', 'simeao']);
// Terminações que mudam a forma, mas não a família: pescador, pescaria e pescar vêm de pesc-.
const FINAIS = ['amentos', 'imentos', 'amento', 'imento', 'aria', 'eria', 'acao', 'icao', 'adora', 'edora', 'idora', 'ador', 'edor', 'idor', 'mente', 'zinho', 'zinha', 'inho', 'inha', 'agem', 'eiro', 'eira', 'ista', 'ismo', 'ando', 'endo', 'indo', 'osa', 'oso', 'ada', 'ado', 'ida', 'ido', 'eza', 'ear', 'ou', 'eu', 'iu', 'ar', 'er', 'ir'];
export function singular(p) {
  if (p === 'reis') return 'rei';
  if (p.length < 3 || SEM_PLURAL.has(p) || !p.endsWith('s') || p.endsWith('ss')) return p;
  for (const [a, b] of FIM_PLURAL) if (p.endsWith(a) && p.length - a.length + b.length >= (a === 's' ? 2 : 3)) return p.slice(0, -a.length) + b;
  return p;
}
const EM_AO = { irma: 'irmao', crista: 'cristao', ancia: 'anciao', orfa: 'orfao', campea: 'campeao' };
/** O miolo da palavra, igual para plural, feminino e parentes próximos. */
export function raiz(palavra) {
  let p = singular(normal(palavra).replace(/ /g, ''));
  if (/\d/.test(p)) return p;
  if (EM_AO[p]) return EM_AO[p];
  for (const f of FINAIS) if (p.endsWith(f) && p.length - f.length >= 4) { p = p.slice(0, -f.length); break; }
  if (p.length >= 4 && /[ao]$/.test(p) && !/ao$/.test(p)) p = p.slice(0, -1);
  return p;
}
/** Quantas letras é preciso trocar, pôr ou tirar para ir de a até b. Duas letras vizinhas invertidas contam como uma troca. */
export function distancia(a, b) {
  const m = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) m[0][j] = j;
  for (let i = 1; i <= a.length; i++) for (let j = 1; j <= b.length; j++) {
    m[i][j] = Math.min(m[i - 1][j] + 1, m[i][j - 1] + 1, m[i - 1][j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
    if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) m[i][j] = Math.min(m[i][j], m[i - 2][j - 2] + 1);
  }
  return m[a.length][b.length];
}
/** 'igual': a mesma palavra, tirando acento, hífen e maiúscula. 'familia': plural, feminino, parente ou erro de escrita. '' se são diferentes. */
export function compara(a, b) {
  const x = colada(a), y = colada(b);
  if (x === y) return 'igual';
  if (/\d/.test(x) || /\d/.test(y) || !/[a-z]/.test(x) || !/[a-z]/.test(y)) return '';
  const rx = raiz(x), ry = raiz(y);
  if (rx === ry || (x.length !== y.length && rx.length > 3 && rx.replace(/e$/, '') === ry.replace(/e$/, ''))) return 'familia';
  return Math.min(x.length, y.length) >= 6 && x[0] === y[0] && distancia(x, y) <= 1 ? 'familia' : '';
}
// Arca e arco, Pedro e pedra: só muda a última letra, e podem não ter nada a ver. O app deixa passar, e o grupo confere.
const soTrocaFim = (a, b) => a !== b && a.length === b.length && a.slice(0, -1) === b.slice(0, -1);
/** Uma dica só não pode ter espaço. Hífen e apóstrofo valem: guarda-chuva é uma palavra. */
export function problemaDaDica(dica, palavra, minhas = []) {
  const t = String(dica ?? '').trim();
  if (!t) return 'Escreva uma dica.';
  if (/\s/.test(t)) return 'A dica é uma palavra só, sem espaço.';
  if (t.length > 24) return 'A dica pode ter até 24 letras.';
  const nomes = [palavra.palavra, ...String(palavra.alt || '').split(',')].map((x) => x.trim()).filter(Boolean);
  if (nomes.some((n) => compara(t, n) && !soTrocaFim(colada(t), colada(n)))) return 'Essa dica é a própria palavra.';
  if (partes(palavra.palavra).some((q) => q.length > 2 && (normal(t) === q || (raiz(t) === raiz(q) && !soTrocaFim(normal(t), q))))) return `Essa dica é da mesma família de “${palavra.palavra}”.`;
  if (minhas.some((m) => String(m).trim() && compara(t, m))) return 'Suas duas dicas precisam ser diferentes.';
  return '';
}
/** O app reconhece o palpite sem acento, sem artigo, com outros nomes da lista e com um erro pequeno de escrita. */
export function reconhece(palpite, palavra, lista = []) {
  const nomes = (w) => [w.palavra, ...String(w.alt || '').split(',')].map((x) => x.trim()).filter(Boolean), g = colada(palpite);
  if (!g) return false;
  if (nomes(palavra).some((n) => colada(n) === g || partes(n).map(singular).join('') === partes(palpite).map(singular).join(''))) return true;
  if (lista.some((w) => w.palavra !== palavra.palavra && nomes(w).some((n) => colada(n) === g))) return false; // Adão não é erro de escrita de Arão
  return nomes(palavra).some((n) => { const c = colada(n); return c.length >= 5 && distancia(c, g) <= (c.length >= 9 ? 2 : 1); });
}

// ---------- segredo das dicas ----------
// As dicas passam pelo banco embaralhadas com uma chave que quem adivinha não recebe. Não é cofre: é para ninguém ver sem querer.
const embaralhador = (chave) => { let h = 2166136261; for (const c of chave) h = Math.imul(h ^ c.charCodeAt(0), 16777619); return () => { h = Math.imul(h ^ (h >>> 15), 2246822507) + 1831565813 | 0; return (h ^ (h >>> 13)) & 255; }; };
export function fechar(texto, chave) { const r = embaralhador(chave); return btoa(String.fromCharCode(...[...new TextEncoder().encode(texto)].map((b) => b ^ r()))); }
export function abrir(cod, chave) { const r = embaralhador(chave); return new TextDecoder().decode(Uint8Array.from(atob(cod), (c) => c.charCodeAt(0) ^ r())); }
export const novaChave = () => { const a = new Uint8Array(12); crypto.getRandomValues(a); return btoa(String.fromCharCode(...a)).replace(/[^A-Za-z0-9]/g, 'x'); };
