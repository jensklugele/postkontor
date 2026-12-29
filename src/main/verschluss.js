'use strict';
/* Postkontor – die Mail-Datenbank liegt verschlüsselt auf der Festplatte.
   PGlite fragt sein Dateisystem nach Stücken von Dateien. Dieses hier verschlüsselt jedes Stück, bevor es geschrieben wird, und
   entschlüsselt es erst im Arbeitsspeicher. Verfahren: AES-256-XTS, dasselbe, das auch BitLocker und FileVault für Laufwerke nehmen.
   Das Chrome-Krypto in Electron bietet XTS nicht fertig an, wohl aber AES-256. XTS ist darum nach IEEE 1619 daraus aufgebaut;
   tests/verschluss.test.mjs vergleicht es Byte für Byte mit OpenSSL.
   Was es kann: Wer die Platte, den Ordner oder eine Kopie davon hat, liest nichts. Was es nicht kann: einen angemeldeten Benutzer
   oder ein Schadprogramm in dessen Sitzung aufhalten, und Veränderungen an den Dateien bemerken.

   Aufbau einer Datei: 4096 Byte Kopf (Kennung, Dateikennung, Rest), danach Blöcke zu 4096 Byte. „Rest“ ist die Länge des letzten,
   nicht vollen Blocks. Datenbankdateien wachsen in ganzen Blöcken, der Kopf muss also fast nie angefasst werden. */
const crypto = require('node:crypto'), fs = require('node:fs'), path = require('node:path');
const BLOCK = 4096, KENNUNG = Buffer.from('PKVERSCHL1\n');

function xts(schluessel) {
  if (!Buffer.isBuffer(schluessel) || schluessel.length !== 64 || schluessel.subarray(0, 32).equals(schluessel.subarray(32))) throw new Error('Der Schlüssel der Datenbank ist unbrauchbar.');
  const bau = (f, k) => { const c = f('aes-256-ecb', k, null); c.setAutoPadding(false); return c; };
  const hin = bau(crypto.createCipheriv, schluessel.subarray(0, 32)), her = bau(crypto.createDecipheriv, schluessel.subarray(0, 32)), dreh = bau(crypto.createCipheriv, schluessel.subarray(32));
  /* Feste Arbeitsspeicher statt neuer bei jedem Zugriff: Beim Suchen laufen hier Zehntausende Blöcke durch */
  const VIELE = 64, WORTE = BLOCK / 4, maske = new Int32Array(VIELE * WORTE), w = new Int32Array(VIELE * WORTE), wb = Buffer.from(w.buffer), marken = new Int32Array(VIELE * 4), mb = Buffer.from(marken.buffer);
  function stueck(daten, id0, id1, ab, zu) {
    const n = daten.length / BLOCK, worte = n * WORTE;
    for (let i = 0; i < n; i++) { const nr = ab + i; marken[i * 4] = id0; marken[i * 4 + 1] = id1; marken[i * 4 + 2] = nr | 0; marken[i * 4 + 3] = Math.floor(nr / 4294967296); }
    const t0 = dreh.update(mb.subarray(0, n * 16)); wb.set(daten);
    for (let i = 0, m = 0; i < n; i++) {
      let a = t0.readInt32LE(i * 16), b = t0.readInt32LE(i * 16 + 4), c = t0.readInt32LE(i * 16 + 8), d = t0.readInt32LE(i * 16 + 12);
      for (const e = m + WORTE; m < e; m += 4) {
        maske[m] = a; maske[m + 1] = b; maske[m + 2] = c; maske[m + 3] = d; w[m] ^= a; w[m + 1] ^= b; w[m + 2] ^= c; w[m + 3] ^= d;
        const u = d >> 31; d = (d << 1) | (c >>> 31); c = (c << 1) | (b >>> 31); b = (b << 1) | (a >>> 31); a = (a << 1) ^ (u & 0x87);
      }
    }
    const r = (zu ? hin : her).update(wb.subarray(0, worte * 4)); if (r.length !== worte * 4) throw new Error('Verschlüsselung unvollständig');
    wb.set(r); for (let i = 0; i < worte; i++) w[i] ^= maske[i];
    daten.set(wb.subarray(0, worte * 4));
  }
  /* daten: ganze Blöcke, wird an Ort und Stelle umgewandelt. id: 8 Byte Dateikennung, ab: Nummer des ersten Blocks */
  return function wandeln(daten, id, ab, zu) {
    if (daten.length % BLOCK) throw new Error('Unvollständiger Block');
    const id0 = id.readInt32LE(0), id1 = id.readInt32LE(4);
    for (let p = 0; p < daten.length; p += VIELE * BLOCK) stueck(daten.subarray(p, p + VIELE * BLOCK), id0, id1, ab + p / BLOCK, zu);
    return daten;
  };
}

/* Eine verschlüsselte Datei, ansprechbar wie eine gewöhnliche */
function lager(schluessel) {
  const wandeln = xts(schluessel), offen = new Map(), griffe = new Map(); let naechster = 1;
  const kopfLesen = (fd, ort) => {
    const k = Buffer.alloc(32), n = fs.readSync(fd, k, 0, 32, 0);
    if (n < 32 || !k.subarray(0, KENNUNG.length).equals(KENNUNG)) throw Object.assign(new Error('Keine verschlüsselte Datei: ' + path.basename(ort)), { code: 'EINVAL' });
    const rest = k.readUInt32LE(24), bloecke = Math.max(0, Math.ceil((fs.fstatSync(fd).size - BLOCK) / BLOCK)); if (rest >= BLOCK) throw Object.assign(new Error('Beschädigter Dateikopf'), { code: 'EINVAL' });
    return { id: Buffer.from(k.subarray(16, 24)), rest, groesse: bloecke * BLOCK - (rest && bloecke ? BLOCK - rest : 0) };
  };
  const kopfNeu = (fd) => { const k = Buffer.alloc(BLOCK); KENNUNG.copy(k); crypto.randomBytes(8).copy(k, 16); fs.writeSync(fd, k, 0, BLOCK, 0); };
  const alles = (fd, b, pos) => { let n = 0; while (n < b.length) { const x = fs.readSync(fd, b, n, b.length - n, pos + n); if (!x) break; n += x; } return n; };
  const schreib = (fd, b, pos) => { let n = 0; while (n < b.length) n += fs.writeSync(fd, b, n, b.length - n, pos + n); };
  function auf(ort) {
    const p = path.resolve(ort); let d = offen.get(p);
    if (!d) { const fd = fs.openSync(p, 'r+'); try { d = { fd, p, zaehler: 0, ...kopfLesen(fd, p) }; } catch (e) { fs.closeSync(fd); throw e; } offen.set(p, d); }
    d.zaehler++; return d;
  }
  function ab(d) { if (--d.zaehler === 0) { fs.closeSync(d.fd); if (offen.get(d.p) === d) offen.delete(d.p); } }
  const mit = (ort, tu) => { const d = auf(ort); try { return tu(d); } finally { ab(d); } };
  function lesen(d, ziel, zAb, laenge, pos) {
    const n = Math.min(laenge, d.groesse - pos); if (n <= 0) return 0;
    const von = Math.floor(pos / BLOCK), bis = Math.ceil((pos + n) / BLOCK), b = Buffer.alloc((bis - von) * BLOCK);
    if (alles(d.fd, b, BLOCK + von * BLOCK) < b.length) throw Object.assign(new Error('Datei ist kürzer als erwartet'), { code: 'EIO' });
    wandeln(b, d.id, von, false); b.copy(ziel, zAb, pos - von * BLOCK, pos - von * BLOCK + n); return n;
  }
  function restMerken(d) { const r = d.groesse % BLOCK; if (r !== d.rest) { const b = Buffer.alloc(4); b.writeUInt32LE(r); schreib(d.fd, b, 24); d.rest = r; } }
  function schreiben(d, quelle, qAb, laenge, pos) {
    if (!laenge) return 0; if (pos > d.groesse) laengen(d, pos);          // Lücke mit Nullen füllen
    const von = Math.floor(pos / BLOCK), bis = Math.ceil((pos + laenge) / BLOCK), b = Buffer.alloc((bis - von) * BLOCK), links = pos - von * BLOCK, ende = pos + laenge;
    /* Angebrochene Blöcke am Rand erst holen */
    if (links) lesen(d, b, 0, BLOCK, von * BLOCK); if (ende % BLOCK && ende < d.groesse && (bis - 1 > von || !links)) lesen(d, b, (bis - 1 - von) * BLOCK, BLOCK, (bis - 1) * BLOCK);
    Buffer.from(quelle.buffer, quelle.byteOffset + qAb, laenge).copy(b, links); wandeln(b, d.id, von, true); schreib(d.fd, b, BLOCK + von * BLOCK);
    if (ende > d.groesse) { d.groesse = ende; restMerken(d); } return laenge;
  }
  function laengen(d, neu) {
    if (neu > d.groesse) {
      const rand = Math.min(neu, Math.ceil(d.groesse / BLOCK) * BLOCK); if (rand > d.groesse) { const alt = d.groesse; d.groesse = rand; restMerken(d); schreiben(d, Buffer.alloc(rand - alt), 0, rand - alt, alt); }
      while (d.groesse < neu) { const n = Math.min(256 * BLOCK, neu - d.groesse); schreiben(d, Buffer.alloc(n), 0, n, d.groesse); }
    } else if (neu < d.groesse) {
      const r = neu % BLOCK; let b = null; if (r) { b = Buffer.alloc(BLOCK); lesen(d, b, 0, r, neu - r); }
      fs.ftruncateSync(d.fd, BLOCK + Math.ceil(neu / BLOCK) * BLOCK); d.groesse = neu; restMerken(d); if (b) { wandeln(b, d.id, (neu - r) / BLOCK, true); schreib(d.fd, b, BLOCK + neu - r); }
    }
  }
  const groesse = (ort) => { const d = offen.get(path.resolve(ort)); if (d) return d.groesse; const fd = fs.openSync(ort, 'r'); try { return kopfLesen(fd, ort).groesse; } finally { fs.closeSync(fd); } };
  /* Rechte immer gleich melden: Windows kennt sie nicht, und die Datenbank besteht auf einem privaten Ordner */
  const stand = (s, g) => ({ dev: 0, ino: Number(s.ino) || 0, mode: s.isDirectory() ? 0o40700 : 0o100600, nlink: 1, uid: 0, gid: 0, rdev: 0, size: s.isDirectory() ? 4096 : g, blksize: BLOCK, blocks: Math.ceil(g / 512), atime: s.atimeMs, mtime: s.mtimeMs, ctime: s.ctimeMs });
  return {
    chmod() {}, utimes: (o, a, m) => fs.utimesSync(o, a / 1000, m / 1000),
    open: (o) => { const d = auf(o); griffe.set(naechster, d); return naechster++; },
    close: (g) => { const d = griffe.get(g); if (d) { griffe.delete(g); ab(d); } },
    fstat: (g) => { const d = griffe.get(g); return stand(fs.fstatSync(d.fd), d.groesse); },
    lstat: (o) => { const s = fs.lstatSync(o); return stand(s, s.isDirectory() ? 0 : groesse(o)); },
    mkdir: (o, w) => { fs.mkdirSync(o, { recursive: !!(w && w.recursive) }); }, readdir: (o) => fs.readdirSync(o), rmdir: (o) => fs.rmdirSync(o),
    read: (g, b, ab0, n, pos) => lesen(griffe.get(g), b, ab0, n, pos),
    write: (g, b, ab0, n, pos) => schreiben(griffe.get(g), b instanceof ArrayBuffer || (typeof SharedArrayBuffer !== 'undefined' && b instanceof SharedArrayBuffer) ? new Uint8Array(b) : b, ab0, n, pos),
    rename: (a, b) => { const x = path.resolve(a), y = path.resolve(b); fs.renameSync(x, y); const d = offen.get(x), z = offen.get(y); if (z) offen.delete(y); if (d) { offen.delete(x); d.p = y; offen.set(y, d); } },
    truncate: (o, n) => mit(o, (d) => laengen(d, n)),
    unlink: (o) => { fs.unlinkSync(o); offen.delete(path.resolve(o)); },
    writeFile: (o, inhalt) => { const p = path.resolve(o), d0 = offen.get(p), b = Buffer.from(inhalt); if (!d0) { const fd = fs.openSync(p, 'w'); try { kopfNeu(fd); } finally { fs.closeSync(fd); } } mit(p, (d) => { laengen(d, 0); schreiben(d, b, 0, b.length, 0); }); },
    groesse, alleSchliessen() { for (const d of offen.values()) { try { fs.closeSync(d.fd); } catch {} } offen.clear(); griffe.clear(); }
  };
}

/* Das Dateisystem, das PGlite benutzt */
async function dateisystem(ordner, schluessel) {
  const { BaseFilesystem, ERRNO_CODES } = await import('@electric-sql/pglite/basefs'), L = lager(schluessel);
  const NR = { ...ERRNO_CODES, EIO: 29, EACCES: 2, EPERM: 63, EBUSY: 10, ENOSPC: 51, EMFILE: 33 };
  class Verschluss extends BaseFilesystem {
    /* PGlite hängt das Dateisystem ohne Angabe eines Ordners ein. Der echte Ordner wird hier ergänzt. */
    async init(pg, opt) {
      const r = await super.init(pg, opt), vor = r.emscriptenOpts.preRun, letzte = vor.pop();
      vor.push((m) => { const M = m.FS.mount; m.FS.mount = (t, o, p) => M.call(m.FS, t, { ...o, root: path.resolve(ordner) }, p); try { letzte(m); } finally { m.FS.mount = M; } });
      return r;
    }
    async closeFs() { try { this.pg.Module.FS.quit(); } finally { L.alleSchliessen(); } }
  }
  for (const n of ['chmod', 'close', 'fstat', 'lstat', 'mkdir', 'open', 'readdir', 'read', 'rename', 'rmdir', 'truncate', 'unlink', 'utimes', 'writeFile', 'write'])
    Verschluss.prototype[n] = function (...a) { try { return L[n](...a); } catch (e) { throw Object.assign(new Error(e.message), { code: typeof e.code === 'number' ? e.code : NR[e.code] || 29 }); } };
  return new Verschluss(ordner);
}

/* offen = gewöhnliche Datenbank, zu = verschlüsselt, leer = noch nichts da */
function zustand(ordner) {
  let b; try { const fd = fs.openSync(path.join(ordner, 'PG_VERSION'), 'r'); try { b = Buffer.alloc(KENNUNG.length); fs.readSync(fd, b, 0, b.length, 0); } finally { fs.closeSync(fd); } } catch { return 'leer'; }
  return b.equals(KENNUNG) ? 'zu' : 'offen';
}

/* Eine Kopie des ganzen Ordners verschlüsselt anlegen und jede Datei zurücklesen und vergleichen */
async function uebertragen(von, nach, schluessel) {
  const L = lager(schluessel), STUECK = 256 * BLOCK; let dateien = 0, bytes = 0;
  async function gehe(a, b) {
    fs.mkdirSync(b, { recursive: true });
    for (const e of fs.readdirSync(a, { withFileTypes: true })) {
      const x = path.join(a, e.name), y = path.join(b, e.name);
      if (e.isDirectory()) { await gehe(x, y); continue; } if (!e.isFile() || e.name === 'postmaster.pid') continue;
      const fd = fs.openSync(x, 'r'), h1 = crypto.createHash('sha256'), h2 = crypto.createHash('sha256'), puffer = Buffer.alloc(STUECK);
      try {
        L.writeFile(y, ''); const g = L.open(y); let pos = 0, n;
        try {
          while ((n = fs.readSync(fd, puffer, 0, STUECK, pos)) > 0) { h1.update(puffer.subarray(0, n)); L.write(g, puffer, 0, n, pos); pos += n; }
          const laenge = pos; pos = 0; while ((n = L.read(g, puffer, 0, STUECK, pos)) > 0) { h2.update(puffer.subarray(0, n)); pos += n; }
          if (pos !== laenge || h1.digest('hex') !== h2.digest('hex')) throw new Error('Die Probe ist fehlgeschlagen: ' + e.name);
          bytes += laenge; dateien++;
        } finally { L.close(g); }
        const p = fs.openSync(y, 'r+'); try { fs.fsyncSync(p); } finally { fs.closeSync(p); }
      } finally { fs.closeSync(fd); }
      await new Promise(setImmediate);
    }
  }
  try { await gehe(von, nach); } finally { L.alleSchliessen(); }
  return { dateien, bytes };
}

/* Der Schlüssel der Datenbank liegt zweimal verpackt neben den Daten: einmal für diesen Benutzer auf diesem Rechner (Schlüsselbund),
   einmal für den Notfallcode. So lässt sich der Datenordner auch auf einem neuen Rechner öffnen. */
const SCHLUESSELDATEI = 'datenbank-schluessel.json';
const ausCode = (code) => Buffer.from(crypto.hkdfSync('sha256', Buffer.from(code), Buffer.from('postkontor-datenbank'), Buffer.from('schluesselhuelle'), 32));
function huelle(schluessel, code) { const iv = crypto.randomBytes(12), c = crypto.createCipheriv('aes-256-gcm', ausCode(code), iv); return Buffer.concat([iv, c.update(schluessel), c.final(), c.getAuthTag()]).toString('base64'); }
function enthuellen(b64, code) { const b = Buffer.from(b64, 'base64'), d = crypto.createDecipheriv('aes-256-gcm', ausCode(code), b.subarray(0, 12)); d.setAuthTag(b.subarray(-16)); return Buffer.concat([d.update(b.subarray(12, -16)), d.final()]); }

module.exports = { xts, lager, dateisystem, zustand, uebertragen, huelle, enthuellen, neuerSchluessel: () => crypto.randomBytes(64), SCHLUESSELDATEI, BLOCK };
