'use strict';
/* Postkontor – sichere Anzeige von HTML-Mails.
   Die Mail läuft in einem eigenen, abgeschotteten Rahmen (eigener Ursprung „postmail:“, keine Skripte,
   keine Formulare, keine fremden Rahmen). Bilder aus dem Internet werden erst geladen, wenn man es erlaubt:
   sonst erfährt der Absender, wann und wo die Mail geöffnet wurde. */

function saeubern(html) {
  let s = String(html || '');
  s = s.replace(/<!--[\s\S]*?-->/g, '')
       .replace(/<(script|iframe|frame|frameset|object|embed|applet|form|base|link|noscript|template|svg|math)\b[\s\S]*?<\/\1\s*>/gi, '')
       .replace(/<(script|iframe|frame|object|embed|applet|base|link|meta|input|button|select|textarea)\b[^>]*>/gi, '')
       .replace(/\s+on[a-z]+\s*=\s*("[^"]*"|'[^']*'|[^\s>]+)/gi, '')
       .replace(/\s+(href|src|action|formaction|background|xlink:href)\s*=\s*("|')\s*(javascript|vbscript|data:text\/html)[^"']*\2/gi, '')
       .replace(/expression\s*\(/gi, 'x(')
       .replace(/@import[^;]+;/gi, '');
  return s;
}

function zaehleFremdbilder(html) {
  const m = String(html || '').match(/<img\b[^>]*\bsrc\s*=\s*["']?https?:/gi);
  const bg = String(html || '').match(/url\(\s*["']?https?:/gi);
  return (m ? m.length : 0) + (bg ? bg.length : 0);
}

function seite(html, { bilder = false } = {}) {
  const csp = `default-src 'none'; style-src 'unsafe-inline'; font-src data:; img-src data: cid:${bilder ? ' https: http:' : ''}; media-src 'none'; form-action 'none'; frame-src 'none'; base-uri 'none'`;
  const body = saeubern(html);
  const doc = `<!doctype html><html><head><meta charset="utf-8"><meta name="referrer" content="no-referrer"><base target="_blank">
<style>html,body{margin:0;padding:0;background:#fff;color:#1d1d1f;font:15px/1.5 -apple-system,'Segoe UI',Roboto,Arial,sans-serif;word-wrap:break-word}
body{padding:18px;overflow-x:hidden} *{max-width:100%!important;box-sizing:border-box} img{max-width:100%!important;height:auto!important} table{width:auto!important;max-width:100%!important;table-layout:auto} td,th{word-break:break-word} pre{white-space:pre-wrap!important;word-break:break-word} a{color:#5b21b6;word-break:break-all}</style></head><body>${body}</body></html>`;
  return { doc, csp };
}

module.exports = { saeubern, seite, zaehleFremdbilder };
