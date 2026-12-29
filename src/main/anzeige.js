'use strict';
/* Postkontor – sichere Anzeige von HTML-Mails.
   Die Mail läuft in einem eigenen, abgeschotteten Rahmen (eigener Ursprung „postmail:“, keine Skripte,
   keine Formulare, keine fremden Rahmen). Bilder aus dem Internet werden erst geladen, wenn man es erlaubt:
   sonst erfährt der Absender, wann und wo die Mail geöffnet wurde. */

/* So lange putzen, bis sich nichts mehr ändert: Aus <me<meta>ta> entstünde sonst nach dem ersten Durchgang wieder ein <meta> */
function saeubern(html) {
  let s = String(html || ''), vorher, n = 0;
  do { vorher = s; s = einmal(s); } while (s !== vorher && ++n < 20);
  return s === vorher ? s : s.replace(/</g, '&lt;');
}
function einmal(s) {
  s = s.replace(/<!--[\s\S]*?-->/g, '')
       .replace(/<(script|iframe|frame|frameset|object|embed|applet|form|base|link|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '')
       .replace(/<(script|iframe|frame|object|embed|applet|base|link|meta|input|button|select|textarea)\b[^>]*>/gi, '')
       .replace(/[\s/]+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
       .replace(/[\s/]+(href|src|action|formaction|background|xlink:href)\s*=\s*("|')\s*(javascript|vbscript|data:text\/html)[^"']*\2/gi, '')
       .replace(/expression\s*\(/gi, 'x(')
       .replace(/@import[^;]+;/gi, '');
  return s;
}

/* ---------- Links, die sich verkleiden ---------- */
const GEFRAGT = new Map();   // Adresse → was im Text der Mail steht
const haupt = (h) => { const t = String(h || '').toLowerCase().replace(/^www\./, '').split('.'); return t.slice(/^(co|com|org|net|gov|ac)$/.test(t[t.length - 2] || '') && t.length > 2 ? -3 : -2).join('.'); };
const host = (u) => { try { return new URL(u).hostname; } catch { return ''; } };
const entwirrt = (s) => String(s).replace(/&amp;/gi, '&').replace(/&#x([0-9a-f]+);/gi, (m, h) => { try { return String.fromCodePoint(parseInt(h, 16)); } catch { return m; } }).replace(/&#(\d+);/g, (m, d) => { try { return String.fromCodePoint(Number(d)); } catch { return m; } });
/* Steht im sichtbaren Text eine andere Adresse als die, zu der der Link führt? Dann daneben schreiben, wohin er geht. */
function linksPruefen(html) {
  return html.replace(/<a\b([^>]*)>([\s\S]*?)<\/a\s*>/gi, (ganz, attr, innen) => {
    const m = /href\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s>]+))/i.exec(attr); if (!m) return ganz;
    const ziel = entwirrt(m[1] ?? m[2] ?? m[3]).trim(), zh = host(ziel); if (!/^https?:/i.test(ziel) || !zh) return ganz;
    const text = entwirrt(innen.replace(/<[^>]+>/g, '')).replace(/[\u200b-\u200f\u2060\ufeff]/g, '').trim();
    const t = /^(?:https?:\/\/)?((?:[\p{L}\d-]+\.)+[a-z]{2,})(?:[/:?#\s]|$)/iu.exec(text); if (!t || /@/.test(text.split(/\s/)[0])) return ganz;
    if (haupt(host('http://' + t[1])) === haupt(zh)) return ganz;
    try { GEFRAGT.set(new URL(ziel).href, t[1]); if (GEFRAGT.size > 500) GEFRAGT.delete(GEFRAGT.keys().next().value); } catch {}
    return `${ganz}<span style="color:#b91c1c;font-weight:600"> (führt zu ${zh.replace(/[^a-z0-9.\-:[\]]/gi, '')})</span>`;
  });
}
function linkVerdacht(url) {
  const h = host(url), text = GEFRAGT.get(url);
  if (text) return `In der Mail steht „${text}“, der Link geht aber zu „${h}“. Das ist ein häufiger Trick, um an Passwörter zu kommen.`;
  if (/(^|\.)xn--/i.test(h)) return `Die Adresse „${h}“ enthält Zeichen, die anderen Buchstaben zum Verwechseln ähnlich sehen.`;
  if (/^\[|^\d{1,3}(\.\d{1,3}){3}$/.test(h)) return `Der Link geht zu einer nackten Nummer (${h}) statt zu einem Namen. Seriöse Firmen machen das nicht.`;
  return null;
}

function zaehleFremdbilder(html) {
  const m = String(html || '').match(/<img\b[^>]*\bsrc\s*=\s*["']?https?:/gi);
  const bg = String(html || '').match(/url\(\s*["']?https?:/gi);
  return (m ? m.length : 0) + (bg ? bg.length : 0);
}

function seite(html, { bilder = false } = {}) {
  const csp = `default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data: cid:${bilder ? ' https: http:' : ''}; media-src 'none'; form-action 'none'; frame-src 'none'; base-uri 'none'`;
  const body = linksPruefen(saeubern(html));
  const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><base target="_blank">
<style>html,body{margin:0;padding:0;background:#fff;color:#1d1d1f;font:15px/1.5 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;word-wrap:break-word}
body{padding:18px;overflow-x:hidden} *{max-width:100%!important;box-sizing:border-box} img{max-width:100%!important;height:auto!important} table{width:auto!important;max-width:100%!important;table-layout:auto} td,th{word-break:break-word} pre{white-space:pre-wrap!important;word-break:break-word} a{color:#5b21b6;word-break:break-all}</style></head><body>${body}</body></html>`;
  return { doc, csp };
}

module.exports = { linksPruefen, linkVerdacht, saeubern, seite, zaehleFremdbilder };
