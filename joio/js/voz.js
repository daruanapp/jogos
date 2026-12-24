// A voz que conduz a noite: a do próprio celular. Depende do aparelho, do volume e, no iPhone, de um toque na tela antes.
const S = globalThis.speechSynthesis;
export const temVoz = () => !!S && typeof SpeechSynthesisUtterance === 'function';
const melhor = () => { const l = S.getVoices().filter((v) => /^pt/i.test(v.lang)), br = l.filter((v) => /br/i.test(v.lang)); return br.find((v) => v.localService) || br[0] || l[0] || null; };
if (temVoz()) { S.getVoices(); S.addEventListener?.('voiceschanged', () => S.getVoices()); }
/** Existe voz em português neste aparelho? null: ainda não dá para saber. */
export const vozEmPortugues = () => { if (!temVoz()) return false; return S.getVoices().length ? !!melhor() : null; };
export function falar(texto) {
  if (!temVoz()) return;
  try {
    S.resume(); const u = new SpeechSynthesisUtterance(texto), v = melhor();
    u.lang = 'pt-BR'; if (v) u.voice = v; u.rate = .95; S.speak(u);
  } catch { /* sem voz: a tela continua mostrando tudo */ }
}
export const calarVoz = () => { try { S?.cancel(); } catch { /* sem voz */ } };
