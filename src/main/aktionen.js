'use strict';
/* Postkontor – Aktionen an einer Mail, die auch auf dem Mailserver gelten:
   Papierkorb, Archiv, Spam, Markieren (Fähnchen), gelesen/ungelesen.
   So zeigen Handy und Webmail dasselbe wie Postkontor. Endgültig gelöscht wird hier nichts:
   „Löschen“ legt die Mail in den Papierkorb des Postfachs, dort kann man sie zurückholen. */

const ZIELE = {
  papierkorb: { use: '\\Trash', namen: ['Papierkorb', 'Trash', 'Deleted Items', 'Gelöschte Objekte', 'Deleted Messages', 'INBOX.Trash'] },
  archiv: { use: '\\Archive', namen: ['Archiv', 'Archive', 'INBOX.Archiv', 'INBOX.Archive'], gmail: '\\All', anlegen: 'Archiv' },
  spam: { use: '\\Junk', namen: ['Spam', 'Junk', 'Junk-E-Mail', 'Junk E-Mail', 'INBOX.Spam', 'INBOX.Junk'] }
};

/* Den passenden Ordner im Postfach finden (zuerst nach Sonderkennung, dann nach üblichen Namen) */
function zielOrdner(ordnerListe, art, gmail = false) {
  const z = ZIELE[art]; if (!z) return null;
  const use = gmail && z.gmail ? z.gmail : z.use;
  const nachUse = ordnerListe.find(o => o.specialUse === use);
  if (nachUse) return nachUse.path;
  const klein = (s) => String(s || '').toLowerCase();
  for (const n of z.namen) { const f = ordnerListe.find(o => klein(o.path) === klein(n) || klein(o.name) === klein(n)); if (f) return f.path; }
  return null;
}

/* Eine Aktion für alle Fundorte einer Mail ausführen. fundorte: [{ konto (mit Passwort entschlüsselt), ordner, uidvalidity, uid }] */
async function ausfuehren(verbindung, fundorte, art, wert) {
  const ergebnis = { ok: [], fehler: [] };
  for (const f of fundorte) {
    const c = verbindung(f.konto, f.passwort);
    try {
      await c.connect();
      const gmail = /gmail|googlemail/i.test(f.konto.imap_host || '');
      let ziel = null;
      if (art === 'verschieben') {
        const liste = await c.list();
        if (!liste.some(o => o.path === wert)) throw new Error(`Den Ordner „${wert}“ gibt es im Postfach ${f.konto.name} nicht.`);
        ziel = wert;
      } else if (ZIELE[art]) {
        const liste = await c.list();
        ziel = zielOrdner(liste, art, gmail);
        if (!ziel && ZIELE[art].anlegen) { await c.mailboxCreate(ZIELE[art].anlegen).catch(() => {}); ziel = ZIELE[art].anlegen; }
        if (!ziel) throw new Error(`Im Postfach ${f.konto.name} gibt es keinen Ordner für ${art === 'spam' ? 'Spam' : art === 'papierkorb' ? 'den Papierkorb' : 'das Archiv'}.`);
      }
      const lock = await c.getMailboxLock(f.ordner);
      try {
        if (Number(c.mailbox.uidValidity) !== Number(f.uidvalidity)) throw new Error(`Das Postfach ${f.konto.name} hat sich verändert. Bitte einmal abholen.`);
        const uid = String(f.uid);
        if (art === 'markieren') await (wert ? c.messageFlagsAdd(uid, ['\\Flagged'], { uid: true }) : c.messageFlagsRemove(uid, ['\\Flagged'], { uid: true }));
        else if (art === 'gelesen') await (wert ? c.messageFlagsAdd(uid, ['\\Seen'], { uid: true }) : c.messageFlagsRemove(uid, ['\\Seen'], { uid: true }));
        else if (ziel === f.ordner) { /* liegt schon dort */ }
        else {
          const r = await c.messageMove(uid, ziel, { uid: true });
          if (r === false) throw new Error('Der Server hat das Verschieben abgelehnt.');
          /* Neue UID im Zielordner merken (UIDPLUS), damit die Mail dort sofort auftaucht, ohne neu abzuholen */
          const neu = r && r.uidMap && r.uidMap.get(Number(f.uid));
          if (neu) { const st = await c.status(ziel, { uidValidity: true }).catch(() => null); if (st && st.uidValidity) f._neu = { ordner: ziel, uidvalidity: Number(st.uidValidity), uid: Number(neu) }; }
        }
      } finally { lock.release(); }
      ergebnis.ok.push({ konto_id: f.konto.id, ordner: f.ordner, uidvalidity: f.uidvalidity, uid: f.uid, ziel, neu: f._neu || null });
    } catch (e) {
      ergebnis.fehler.push(`${f.konto.name}: ${String(e.responseText || e.message || e).slice(0, 160)}`);
    } finally { await c.logout().catch(() => c.close()); }
  }
  return ergebnis;
}

module.exports = { ausfuehren, zielOrdner, ZIELE };
