/* Postkontor – der Postweg: eine kleine, ruhige Zeichnung in der Leiste, im Stil der Datenreise aus Kontor.
   Links das Haus mit dem Rechner, rechts der Server, dazwischen Glasfaser und ein Satellit. Sie zeigt still, was gerade läuft. */
(() => {
  const box = document.querySelector('#postweg'); if (!box) return;
  const lauf = (weg, n, dauer, farbe, zurueck) => Array.from({ length: n }, (_, i) => `<circle r="1.7" fill="${farbe}"><animateMotion dur="${dauer}s" begin="${-(i * dauer / n).toFixed(2)}s" repeatCount="indefinite"${zurueck ? ' keyPoints="1;0" keyTimes="0;1" calcMode="linear"' : ''}><mpath href="#${weg}"/></animateMotion></circle>`).join('');
  const sterne = [[14, 12], [38, 24], [62, 9], [96, 18], [131, 7], [158, 22], [186, 11], [214, 20], [80, 30], [146, 33]].map(([x, y], i) => `<circle cx="${x}" cy="${y}" r="${i % 3 ? .5 : .8}" opacity="${.3 + i % 4 * .15}"/>`).join('');
  box.innerHTML = `<svg viewBox="0 0 232 92" aria-hidden="true" focusable="false">
    <defs><radialGradient id="pw-h" cx="50%" cy="105%" r="80%"><stop offset="0" stop-color="#4a2a9a" stop-opacity=".5"/><stop offset="1" stop-color="#0b0714" stop-opacity="0"/></radialGradient></defs>
    <rect width="232" height="92" fill="url(#pw-h)"/><g fill="#fff">${sterne}</g>
    <path d="M-4 78Q116 54 236 78V96H-4z" fill="#120b22" stroke="#8b6cf0" stroke-opacity=".55" stroke-width=".8"/>
    <path id="pw-glas" class="pw-l" d="M48 68Q116 88 184 62"/><path id="pw-luft" class="pw-l" stroke-dasharray="1.5 3" d="M40 50Q116 -6 192 46"/>
    <g class="pw-sat"><animateMotion dur="70s" repeatCount="indefinite" path="M-14 26Q116 4 246 26"/><path d="M-2.5 -3h5v6h-5zM-10 -2h7v4h-7zM3 -2h7v4H3zM0 3v3"/></g>
    <g class="pw-f"><path d="M18 72V52l14-10 14 10v20zM26 72V60h12v12"/></g><rect class="pw-fenster" x="28.5" y="50" width="7" height="5" rx="1"/>
    <g class="pw-f pw-server"><path d="M184 68V42h20v26zM184 50.7h20M184 59.4h20"/></g><g class="pw-led"><circle cx="188" cy="46.4" r="1"/><circle cx="188" cy="55" r="1"/><circle cx="188" cy="63.7" r="1"/></g>
    <g class="pz ruhe">${lauf('pw-glas', 1, 16, '#b79cff', true)}</g>
    <g class="pz holen">${lauf('pw-glas', 4, 6, '#62d99a', true)}</g>
    <g class="pz senden"><path d="M7 0-6 -5-3 0-6 5z" fill="#f5f5f7"><animateMotion dur="5s" repeatCount="indefinite" rotate="auto" keyPoints="0;1" keyTimes="0;1" calcMode="spline" keySplines=".4 0 .4 1"><mpath href="#pw-luft"/></animateMotion></path></g>
    <g class="pz sichern">${lauf('pw-glas', 3, 7, '#f2c94c')}<g class="pw-schloss" transform="translate(194 30)"><rect x="-4.5" y="0" width="9" height="7" rx="1.4"/><path d="M-2.7 0v-2.4a2.7 2.7 0 0 1 5.4 0V0"/></g></g>
    <g class="pz mistral">${[0, 1, 2].map(i => `<circle cx="32" cy="52.5" r="4" class="pw-ring"/>`).join('')}</g>
  </svg><span class="pw-text"></span>`;
  const TEXT = { ruhe: 'Alles ruhig', holen: 'Post kommt herein', senden: 'Mail ist unterwegs', sichern: 'Sichert verschlüsselt', mistral: 'Mistral liest' };
  const an = new Set(), svg = box.querySelector('svg'), text = box.querySelector('.pw-text'); let ruhetext = TEXT.ruhe, letzte = '';
  function zeigen() {
    const z = ['senden', 'holen', 'sichern', 'mistral'].find(x => an.has(x)) || 'ruhe', t = z === 'ruhe' ? ruhetext : TEXT[z];
    if (z + t === letzte) return; letzte = z + t; box.dataset.z = z; text.textContent = t; box.setAttribute('aria-label', 'Postkontor: ' + t);
  }
  /* Kurze Vorgänge bleiben ein paar Sekunden stehen, sonst flackert es nur */
  const seit = {}, melde = (z, wert) => { if (wert) { seit[z] = Date.now(); an.add(z); zeigen(); } else setTimeout(() => { if (Date.now() - (seit[z] || 0) >= 4900) { an.delete(z); zeigen(); } }, Math.max(0, 5000 - (Date.now() - (seit[z] || 0)))); };
  const wenig = matchMedia('(prefers-reduced-motion: reduce)');
  const bewegen = () => { (wenig.matches || document.hidden) ? svg.pauseAnimations() : svg.unpauseAnimations(); }; bewegen(); wenig.addEventListener('change', bewegen); document.addEventListener('visibilitychange', bewegen);
  window.postweg = { melde, ruhe: (t) => { ruhetext = t || TEXT.ruhe; zeigen(); } };
  const p = window.pkPost; zeigen(); if (!p) return;
  p.beimStart(() => melde('holen', true)); p.beimEnde(() => melde('holen', false));
  if (p.beimNeuenMails) p.beimNeuenMails((x) => { if (x && x.fertig && x.neu) { melde('holen', true); melde('holen', false); } });
  if (p.beimSortierStand) p.beimSortierStand((s) => melde('mistral', !!(s && s.laeuft)));
  const stand = (s) => { if (!s) return; melde('sichern', !!s.laeuft); window.postweg.ruhe(s.zuletzt ? 'Gesichert ' + (new Date(s.zuletzt).toDateString() === new Date().toDateString() ? 'heute, ' : new Date(s.zuletzt).toLocaleDateString('de-DE', { day: '2-digit', month: '2-digit' }) + ', ') + new Date(s.zuletzt).toLocaleTimeString('de-DE', { hour: '2-digit', minute: '2-digit' }) + ' Uhr' : ''); };
  if (p.sicherung) { p.sicherung({ art: 'stand' }).then(stand).catch(() => {}); p.beimSicherung(stand); }
})();
