import { html, render, useState, useEffect } from './lib.js';
function Home() {
  const [info, setInfo] = useState(null);
  useEffect(() => { fetch('/api/info').then(r => r.json()).then(setInfo).catch(() => {}); }, []);
  return html`<div class="wrap nonav">
    <div class="top"><div class="grow"><b style="font-size:1.4rem">Game Night</b><span class="muted small">Local game server is running</span></div></div>
    <div class="card stack">
      <a class="btn block" href="/?view=join">Join as a player</a>
      <a class="btn sec block" href="/?view=host">Host controls (phone)</a>
      <a class="btn sec block" href="/?view=display">TV display</a>
    </div>
    ${info && html`<div class="card center">
      <h3>Players scan to join</h3>
      <img class="qr" src=${'/api/qr.png?u=' + encodeURIComponent(info.joinUrl)} alt="QR code" />
      <p class="mt"><b>${info.joinUrl}</b></p>
      <p class="muted small">Everyone must be on the same Wi-Fi.</p></div>`}
  </div>`;
}
export function start() { render(html`<${Home} />`, document.getElementById('app')); }
