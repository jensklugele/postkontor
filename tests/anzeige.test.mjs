import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createRequire } from 'node:module';
const require = createRequire(import.meta.url);
const A = require('../src/main/anzeige.js');

test('HTML-Mails werden gesäubert: keine Skripte, Formulare, Rahmen, Ereignisse oder javascript:-Links', () => {
  const s = A.saeubern('<p style="color:red" onclick="x()">Hallo</p><script>alert(1)</script><SCRIPT src=a.js></SCRIPT><form action="https://b"><input name=p></form>'
    + '<iframe src="https://b"></iframe><a href="javascript:alert(1)">x</a><a href="https://ok.example">ok</a><img src=x onerror=alert(1)><meta http-equiv="refresh" content="0;url=https://b"><svg onload=alert(1)></svg>');
  for (const boese of ['<script', 'SCRIPT', 'onclick', 'onerror', '<form', '<iframe', '<input', 'javascript:', '<meta', '<svg']) assert.equal(s.toLowerCase().includes(boese.toLowerCase()), false, boese);
  assert.match(s, /<p style="color:red">Hallo<\/p>/);
  assert.match(s, /href="https:\/\/ok.example"/);
});

test('Fremdbilder werden gezählt und erst nach Freigabe erlaubt', () => {
  const html = '<img src="https://a.example/1.png"><img src="data:image/png;base64,AAA"><div style="background:url(https://b.example/2.png)"></div>';
  assert.equal(A.zaehleFremdbilder(html), 2);
  assert.doesNotMatch(A.seite(html).csp, /https:/);
  assert.match(A.seite(html, { bilder: true }).csp, /img-src data: cid: https: http:/);
  assert.match(A.seite(html).csp, /default-src 'none'/);
  assert.doesNotMatch(A.seite(html).csp, /script-src/);
});
