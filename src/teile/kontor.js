// Was Postkontor von Kontor übernimmt: räumliches Zeichen, Startbild, Jahresuhr „In Time“, Hexe und Tresor
import { zeichenEinsetzen } from './zeichen3d.js';
import { jahresuhrAnbringen, uhrSetzen, uhrWahl, farbeSetzen, uhrFarbe, ANZEIGEN, FARBEN } from './jahresuhr.js';
import { hexeAnbringen, hexeRufen } from './hexe.js';
import { tresorOeffnen } from './tresor.js';
const $ = (s) => document.querySelector(s);
window.pkUhr = { uhrSetzen, uhrWahl, farbeSetzen, uhrFarbe, ANZEIGEN, FARBEN };
window.tresorOeffnen = tresorOeffnen;
zeichenEinsetzen($('.banner .marke img'), 'sanft');
hexeAnbringen(); window.hexeRufen = hexeRufen; jahresuhrAnbringen();
/* Startbild: steht mindestens gut zwei Sekunden, bis Konten und Mails da sind. Ein Klick überspringt es */
const sp = $('#splash');
if (sp) {
  zeichenEinsetzen(sp.querySelector('.sp-k'), 'start', sp.querySelector('.sp-orb-rahmen'));
  const li = [...sp.querySelectorAll('.sp-schritte li')], bar = sp.querySelector('.sp-bar'), ab = performance.now(); let jetzt = 0, ziel = 20, weg = false, da = false;
  const schritt = (n) => { li.forEach((l, i) => { l.className = i < n ? 'ok' : i === n ? 'akt' : ''; }); ziel = [20, 55, 85, 100][n] || 100; };
  const ende = () => { if (weg) return; weg = true; schritt(9); bar.style.width = '100%'; sp.classList.add('weg'); setTimeout(() => { clearInterval(takt); sp.remove(); }, 750); };
  const takt = setInterval(() => { jetzt += (ziel - jetzt) * .16; bar.style.width = jetzt.toFixed(1) + '%'; if (weg) return; const konten = !!$('.konten .konto, .konten p'), mails = !!$('#mails .mail'); if (konten) schritt(1); if (mails || (konten && performance.now() - ab > 4000)) { schritt(2); da = true; } if (da && performance.now() - ab > 2600) ende(); }, 60);
  sp.addEventListener('click', ende); addEventListener('keydown', ende, { once: true }); setTimeout(ende, 12000);
}
