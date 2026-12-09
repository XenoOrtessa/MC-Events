# WonderBuild Website

## Adminbereich

Der interne Verwaltungsbereich ist unter `/verwaltung` erreichbar und wird nicht in der öffentlichen Navigation verlinkt. Der Zugriff auf alle Verwaltungsfunktionen ist serverseitig durch Login geschützt.

Im Panel kannst du:
- News veröffentlichen, bearbeiten und löschen
- Startseiten-Texte für Unterzeile und nächstes Event ändern
- ein Ankündigungsbanner auf der Startseite ein- und ausblenden

## Einrichtung

1. Node.js 20 oder neuer installieren.
2. `npm install` ausführen.
3. Die Umgebungsvariablen aus `.env.example` im Hosting-Dashboard setzen:
   - `ADMIN_USERNAME`
   - `ADMIN_PASSWORD`
   - `SESSION_SECRET` (einen langen, zufälligen Wert verwenden)
   - `NODE_ENV=production`
4. Startbefehl: `npm start`.
5. Adminbereich öffnen: `https://DEINE-DOMAIN/verwaltung`.

Es gibt absichtlich keine Standard-Zugangsdaten. Ohne gesetzte Zugangsdaten startet der Server nicht. Zugangsdaten niemals in HTML- oder JavaScript-Dateien eintragen.

## Wichtiger Hinweis zum Hosting

News und Website-Texte werden aktuell in `data/news.json` und `data/site-content.json` gespeichert. Auf Render und anderen Hostern mit flüchtigem Dateisystem können diese Daten bei einem Neustart oder Redeploy verloren gehen. Für den dauerhaften Livebetrieb muss `DATA_DIR` auf einen persistenten Datenträger zeigen oder die Speicherung auf eine Datenbank umgestellt werden. Die Login-Sitzungen werden aktuell serverseitig im Arbeitsspeicher gehalten und enden spätestens nach acht Stunden.
