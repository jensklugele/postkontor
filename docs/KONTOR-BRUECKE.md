# Brücke Postkontor → Kontor

Postkontor kann aus einer Mail einen Auftrag herausziehen (Kunde, Ansprechpartner, Anschrift, Objekt, Auftrag, Frist)
und ihn als **Arbeitsnotiz** an Kontor geben. Die Notiz erscheint in Kontor unter „Arbeitsnotizen“ und kann dort
in einen Rechnungsentwurf verwandelt oder abgehakt werden. Es wird nichts berechnet und nichts versendet.

## Wege

1. **Über den eigenen Kontor-Server** (empfohlen): `POST https://<server>/kontor/notiz` mit Kopfzeile
   `X-Kontor-Token: <Zugangsschlüssel>` und JSON `{ text, kunde, objekt, quelle, erstellt, angaben }`.
   Der Server ruft die vorhandene Datenbankfunktion `rechnung.sprach_notiz(text, kunde, objekt, kdnr, material)` auf
   (dieselbe, die auch für Arbeitsnotizen von unterwegs genutzt wird).
2. **Ohne Server-Verbindung**: Postkontor legt die Notiz als Datei in `<Datenordner>/an-kontor/` ab und reicht sie
   automatisch nach, sobald die Verbindung eingerichtet ist. Nichts geht verloren.

## Server-Seite (Beispiel, Starlette/FastMCP custom route)

```python
@mcp.custom_route("/kontor/notiz", methods=["POST"])
async def kontor_notiz_http(req: Request):
    if not hmac.compare_digest(req.headers.get("x-kontor-token", ""), POSTKONTOR_TOKEN):
        return JSONResponse({"fehler": "nicht erlaubt"}, status_code=401)
    d = await req.json()
    text = str(d.get("text", "")).strip()[:4000]
    if not text:
        return JSONResponse({"fehler": "leer"}, status_code=400)
    r = kontor_sql("select rechnung.sprach_notiz(%s, %s, %s, %s, %s::numeric)",
                   text, str(d.get("kunde", ""))[:200], str(d.get("objekt", ""))[:200], "", None)
    return JSONResponse(r)
```

Der Zugangsschlüssel liegt nur auf dem Server (Umgebungsvariable) und verschlüsselt in Postkontor.
In Postkontor: unten links „Lokal gespeichert“ → „Verbindung zu Kontor …“.
