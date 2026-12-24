// Conversa da sala, igual em todos os jogos. O jogo põe <botao-conversa></botao-conversa> nas telas da sala e chama
// ligarConversa(sala) ao entrar e desligarConversa() ao sair. Fora de uma sala, o botão não aparece.
//
// As cores vêm do jogo, em variáveis CSS no :root:
//   --cv-fundo, --cv-tinta, --cv-fraca, --cv-campo, --cv-linha, --cv-forte e --cv-sobre (o texto em cima da --cv-forte)
import { limparFala } from './salas.js';

let sala = null, falas = [], novas = 0, relogio = 0, pausada = false;
const botoes = new Set();

const BALAO = '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 3.500c5.200 0 9 3.300 9 7.700s-3.800 7.700-9 7.700c-1 0-2-.1-2.900-.4L4.500 21l.9-4.100C3.900 15.500 3 13.500 3 11.200c0-4.400 3.800-7.700 9-7.700zM7.500 8.300v1.900h9V8.300zM7.500 12.100V14h5.500v-1.900z" fill-rule="evenodd"/></svg>';
const base = `:host{all:initial}*{box-sizing:border-box;font-family:var(--texto,var(--cv-fonte,system-ui)),sans-serif}`;

class BotaoConversa extends HTMLElement {
  connectedCallback() {
    if (!this.shadowRoot) {
      this.attachShadow({ mode: 'open' }).innerHTML = `<style>:host{display:inline-grid;flex:none}:host([hidden]){display:none!important}
        button{all:unset;box-sizing:border-box;width:44px;height:44px;display:grid;place-items:center;position:relative;cursor:pointer;color:inherit;border-radius:10px;-webkit-tap-highlight-color:transparent}
        button:focus-visible{outline:3px solid currentColor;outline-offset:-3px}
        svg{width:27px;height:27px;fill:currentColor}
        b{position:absolute;top:1px;right:0;min-width:20px;height:20px;padding:0 5px;border-radius:10px;background:var(--cv-forte);color:var(--cv-sobre);font:700 14px/20px var(--texto,system-ui),sans-serif;text-align:center}b:empty{display:none}</style>
        <button type="button">${BALAO}<b></b></button>`;
      this.shadowRoot.querySelector('button').onclick = (ev) => { ev.stopPropagation(); abrir(); };
    }
    botoes.add(this); this.pintar();
  }
  disconnectedCallback() { botoes.delete(this); }
  pintar() {
    this.hidden = !sala || pausada;
    const b = this.shadowRoot.querySelector('button');
    b.setAttribute('aria-label', novas ? `Conversa da sala, ${novas} ${novas === 1 ? 'mensagem nova' : 'mensagens novas'}` : 'Conversa da sala');
    b.querySelector('b').textContent = novas ? (novas > 99 ? '99+' : novas) : '';
  }
}
customElements.define('botao-conversa', BotaoConversa);
const pintar = () => botoes.forEach((b) => b.pintar());

let raiz = null, janela, lista, campo, aviso;
function montar() {
  if (raiz) return;
  const casa = document.createElement('div'); casa.id = 'conversa'; document.body.append(casa);
  raiz = casa.attachShadow({ mode: 'open' });
  raiz.innerHTML = `<style>${base}
    dialog{border:0;padding:0;margin:0 auto;inset:calc(var(--topo,0px) + 8px) 0 auto;width:min(calc(100vw - 16px),460px);max-width:none;height:min(calc(var(--alto,100dvh) - 16px),640px);max-height:none;background:var(--cv-fundo);color:var(--cv-tinta);border-radius:16px;box-shadow:0 0 0 2px var(--cv-linha),0 18px 50px rgba(0,0,0,.45);overflow:hidden}
    dialog[open]{display:grid;grid-template-rows:auto minmax(0,1fr) auto}
    dialog::backdrop{background:rgba(0,0,0,.45)}
    header{display:grid;grid-template-columns:minmax(0,1fr) 48px;align-items:center;padding:10px 6px 8px 16px;border-bottom:2px solid var(--cv-linha)}
    h2{margin:0;font:400 23px/1.15 var(--titulo,system-ui)}header p{margin:2px 0 0;font-size:15px;line-height:1.25;color:var(--cv-fraca)}
    button{all:unset;box-sizing:border-box;cursor:pointer;-webkit-tap-highlight-color:transparent}button:focus-visible{outline:3px solid var(--cv-forte);outline-offset:2px}
    .x{width:48px;height:48px;display:grid;place-items:center}.x svg{width:22px;height:22px;stroke:currentColor;stroke-width:2.600;stroke-linecap:round;fill:none}
    ol{list-style:none;margin:0;padding:12px 14px;overflow-y:auto;overscroll-behavior:contain;display:flex;flex-direction:column;gap:8px}
    ol:empty::before{content:"Nenhuma mensagem ainda.";margin:auto;color:var(--cv-fraca);font-size:17px}
    li{max-width:86%;align-self:flex-start;background:var(--cv-campo);border-radius:12px;padding:6px 12px 8px;font-size:17px;line-height:1.3;overflow-wrap:anywhere}
    li b{display:block;font-size:15px;color:var(--cv-fraca)}li.minha{align-self:flex-end;background:var(--cv-forte);color:var(--cv-sobre)}
    li.minha b,li.seguida b{display:none}li.seguida{margin-top:-4px}
    form{display:grid;grid-template-columns:minmax(0,1fr) auto;gap:8px;padding:10px;border-top:2px solid var(--cv-linha)}
    input{appearance:none;width:100%;height:48px;border:0;border-radius:10px;padding:0 14px;background:var(--cv-campo);color:var(--cv-tinta);font-size:17px;box-shadow:inset 0 0 0 2px var(--cv-linha)}
    input:focus-visible{outline:3px solid var(--cv-forte)}input::placeholder{color:var(--cv-fraca);opacity:1}
    .envia{height:48px;padding:0 18px;border-radius:10px;background:var(--cv-forte);color:var(--cv-sobre);font-weight:700;font-size:17px}
    .falha{grid-column:1/-1;margin:0;font-size:16px}.falha:empty{display:none}
    .aviso{all:unset;box-sizing:border-box;position:fixed;inset:calc(env(safe-area-inset-top) + 8px) 0 auto;margin:0 auto;width:fit-content;max-width:min(calc(100vw - 24px),420px);padding:10px 16px;border-radius:12px;background:var(--cv-fundo);color:var(--cv-tinta);box-shadow:0 0 0 2px var(--cv-linha),0 8px 24px rgba(0,0,0,.35);font-size:17px;line-height:1.3;cursor:pointer;z-index:99}
    .aviso:not(.vis){display:none}.aviso span{display:-webkit-box;-webkit-line-clamp:2;-webkit-box-orient:vertical;overflow:hidden;overflow-wrap:anywhere}.aviso b{margin-inline-end:6px}
  </style>
  <dialog aria-labelledby="t"><header><div><h2 id="t">Conversa</h2><p>As mensagens não ficam guardadas: somem quando a sala acaba.</p></div><button type="button" class="x" aria-label="Fechar a conversa"><svg viewBox="0 0 20 20"><path d="M3 3l14 14M17 3L3 17"/></svg></button></header>
    <ol role="log" aria-label="Mensagens" tabindex="0"></ol>
    <form novalidate><p class="falha" role="alert"></p><input maxlength="200" aria-label="Sua mensagem" placeholder="Escreva aqui" autocomplete="off" enterkeyhint="send"><button class="envia">Enviar</button></form></dialog>
  <button type="button" class="aviso" popover="manual"><span role="status"><b></b><i style="font-style:normal"></i></span></button>`;
  const $ = (q) => raiz.querySelector(q);
  janela = $('dialog'); lista = $('ol'); campo = $('input'); aviso = $('.aviso');
  $('.x').onclick = () => janela.close();
  janela.onclick = (ev) => { if (ev.target === janela) janela.close(); };
  aviso.onclick = () => { calarAviso(); abrir(); };
  $('form').onsubmit = async (ev) => {
    ev.preventDefault();
    const texto = limparFala(campo.value); if (!texto || !sala) return;
    campo.value = ''; $('.falha').textContent = ''; campo.focus();
    try { await sala.dizer(texto); }
    catch (e) { if (!campo.value) campo.value = texto; $('.falha').textContent = e?.tipo ? e.message : 'A mensagem não foi. Tente de novo.'; }
  };
  // o teclado do celular diminui a área visível: a janela acompanha, e o campo nunca fica atrás dele
  const medir = () => { const v = window.visualViewport; if (!v) return; casa.style.setProperty('--alto', `${v.height}px`); casa.style.setProperty('--topo', `${v.offsetTop}px`); };
  window.visualViewport?.addEventListener('resize', () => { medir(); if (janela.open) lista.scrollTop = lista.scrollHeight; }); window.visualViewport?.addEventListener('scroll', medir); medir();
}
function listar() {
  const noFim = lista.scrollHeight - lista.scrollTop - lista.clientHeight < 60;
  lista.replaceChildren(...falas.map((f, i) => {
    const li = document.createElement('li'), a = falas[i - 1], b = document.createElement('b');
    li.className = `${f.minha ? 'minha' : ''} ${a && a.lugar === f.lugar && f.quando - a.quando < 120000 ? 'seguida' : ''}`.trim();
    b.textContent = f.minha ? 'Você' : f.nome || 'Alguém'; li.append(b, f.texto); return li; // sempre como texto, nunca como HTML
  }));
  if (noFim) lista.scrollTop = lista.scrollHeight;
}
function abrir() {
  if (!sala) return; montar(); calarAviso(); novas = 0; pintar(); listar();
  if (!janela.open) janela.showModal();
  lista.scrollTop = lista.scrollHeight; campo.focus();
}
function calarAviso() { clearTimeout(relogio); if (!aviso) return; aviso.classList.remove('vis'); try { aviso.hidePopover?.(); } catch { /* já estava fechado */ } }
function mostrarAviso(f) {
  clearTimeout(relogio); aviso.querySelector('b').textContent = `${f.nome || 'Alguém'}:`; aviso.querySelector('i').textContent = f.texto;
  try { aviso.hidePopover?.(); } catch { /* estava fechado */ } aviso.classList.add('vis'); try { aviso.showPopover?.(); } catch { /* fica só fixo na tela */ }
  relogio = setTimeout(calarAviso, 4500);
}

export function ligarConversa(s) {
  desligarConversa(); montar(); sala = s; const entrei = Date.now(); pintar();
  s.aoConversar((todas, chegaram) => {
    if (sala !== s) return;
    falas = todas; const dosOutros = chegaram.filter((f) => !f.minha);
    if (janela.open) listar();
    else if (dosOutros.length) { novas += dosOutros.length; pintar(); if (Date.now() - entrei > 2500 && !pausada) mostrarAviso(dosOutros.at(-1)); }
  });
}
/** Em momentos de silêncio, como a noite do JOIO, a conversa se recolhe e volta depois, com o que chegou contado no botão. */
export function pausarConversa(sim) {
  if (pausada === sim) return; pausada = sim; if (sim && raiz) { calarAviso(); if (janela.open) janela.close(); } pintar();
}
export function desligarConversa() {
  sala = null; pausada = false; falas = []; novas = 0; if (raiz) { calarAviso(); lista.replaceChildren(); campo.value = ''; if (janela.open) janela.close(); } pintar();
}
