// The window after the start: how to play in five short steps. Goes away for good with the tick box; the "?" at the top opens it again.
import { html, useState, tt } from './lib.js';

const WINDOWS = /Windows/.test(navigator.userAgent), MAC = /Macintosh/.test(navigator.userAgent) && !(navigator.maxTouchPoints > 1), seen = () => { try { return sessionStorage.getItem('gn-welcome') === '1'; } catch { return false; } };
// once per start, only before the evening, never when it was ticked away
export const welcomeFirst = s => !!s && s.role === 'host' && s.phase === 'lobby' && !s.settings.welcomeOff && !seen();
const Step = ({ icon, title, children }) => html`<div class="w-step"><span class="ico">${icon}</span><div><b>${tt(title)}</b><div class="small">${children}</div></div></div>`;
export function Welcome({ s, act, onClose, first }) {
  const [off, setOff] = useState(!!s.settings.welcomeOff);
  const close = () => { try { sessionStorage.setItem('gn-welcome', '1'); } catch { /* shown again after a reload */ } if (off !== !!s.settings.welcomeOff) act('settings.set', { welcomeOff: off }); onClose(); };
  return html`<div class=${'sheet welcome' + (first ? ' alone' : '')} role="dialog" aria-label=${tt('How it works')}><div class="card">
    <h2>${first ? '📶' : '👋'} <span>${tt(first ? 'First the Wi-Fi' : 'How it works')}</span></h2>
    <div class="w-steps">
      <${Step} icon="📶" title="Wi-Fi">
        <p>${tt('All phones and this computer in the same Wi-Fi.')}</p>
        ${!MAC && html`<p class="w-must">${tt('On this computer, the Wi-Fi must be set to "Private".')}</p>
          <p>${WINDOWS ? html`<a href="ms-settings:network-wifi" target="_blank">${tt('Open the Wi-Fi settings')}</a> → ` : html`<b>Windows:</b> ${tt('Settings → Network & internet → Wi-Fi')} → `}${tt('click your Wi-Fi → Private network')}</p>`}
        ${!WINDOWS && html`<p><b>Mac:</b> ${tt('Click "Allow" when the Mac asks.')}</p>`}
      <//>
      ${!first && html`<div class="w-then">👇 ${tt('And then:')}</div>
      <${Step} icon="📱" title="Everybody joins">${tt('Point the phone camera at the code and tap the link.')}<//>
      <${Step} icon="🎲" title="Choose the games">${tt('Switch on what you want to play.')}<//>
      <${Step} icon="▶️" title="Start">${tt('Press the big button at the bottom. It is always the next step. You answer on your phone.')}<//>
      <${Step} icon="➕" title="You like a game?">${tt('Tap +1, +3 or +5 while it is running for more rounds.')}<//>`}
    </div>
    <label class="inl w-off"><input type="checkbox" checked=${off} onChange=${e => setOff(e.target.checked)} /> <span>${tt('Do not show this again')}</span></label>
    <button type="button" class="block big good" onClick=${close}>${tt(first ? 'The Wi-Fi is ready' : "Let's play!")}</button></div></div>`;
}
