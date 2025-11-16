# Stella Suche - Deutsche Installationsanleitung

## 📦 Installation

### 1. Abhängigkeiten installieren

```bash
npm install
```

### 2. Playwright Browser installieren

```bash
npx playwright install chromium
```

### 3. Umgebungsvariablen konfigurieren

Kopieren Sie die Beispieldatei:

```bash
cp .env.example .env
```

Bearbeiten Sie `.env` und passen Sie folgende Werte an:

```env
# Server Konfiguration
PORT=3000
NODE_ENV=development

# Datenbank
DATABASE_URL="file:./dev.db"

# Stella NRW Portal
# TODO: Aktualisieren Sie diese URLs nach der Untersuchung des echten Portals
STELLA_BASE_URL=https://www.schulministerium.nrw.de/BiPo/Stella/online
STELLA_JOBS_URL=https://www.schulministerium.nrw.de/BiPo/Stella/online

# Scraping Einstellungen
SCRAPER_HEADLESS=true          # false = Browser wird sichtbar (zum Debuggen)
SCRAPER_TIMEOUT=30000          # Timeout in Millisekunden

# E-Mail Konfiguration (SMTP)
# Beispiel für Gmail:
MAIL_HOST=smtp.gmail.com
MAIL_PORT=587
MAIL_SECURE=false
MAIL_USER=ihre-email@gmail.com
MAIL_PASS=ihr-app-passwort     # Für Gmail: App-Passwort erstellen!
MAIL_FROM=stella-alerts@example.com

# Zeitplan (Cron Format: Minute Stunde Tag Monat Wochentag)
SCRAPE_CRON_SCHEDULE=0 5 * * * # Täglich um 5:00 Uhr morgens
```

### 4. Datenbank initialisieren

```bash
npx prisma migrate dev --name init
npx prisma generate
```

## 🚀 Anwendung starten

### Entwicklungsmodus (mit Hot-Reload)

```bash
npm run dev
```

### Produktionsmodus

```bash
npm run build
npm start
```

## ⚙️ Wichtige Anpassungen

### 🎯 Stella Portal Selektoren anpassen

**WICHTIG**: Die Standard-Selektoren im Scraper sind generisch und müssen angepasst werden!

1. Öffnen Sie die echte Stella-Seite im Browser
2. Rechtsklick → "Element untersuchen" auf einem Stellenangebot
3. Notieren Sie die CSS-Klassen und Struktur
4. Öffnen Sie `src/scraper/stellaScraper.ts`
5. Suchen Sie nach `TODO` Kommentaren und passen Sie die Selektoren an:

```typescript
// Beispiel - ersetzen Sie durch echte Selektoren:
const jobCards = await page.$$('.stellenangebot-karte');
const title = await card.$eval('.titel', el => el.textContent);
const school = await card.$eval('.schule', el => el.textContent);
```

Wichtige Stellen zum Anpassen:

- [ ] Job-Card Container Selector (Zeile ~133)
- [ ] Titel Selector (Zeile ~145)
- [ ] Schule Selector (Zeile ~149)
- [ ] Ort/Stadt Selector (Zeile ~153)
- [ ] Fach Selector (Zeile ~158)
- [ ] Link/URL Selector (Zeile ~163)
- [ ] Cookie Banner Selektoren (Zeile ~58)
- [ ] Pagination/Nächste Seite (Zeile ~207, falls nötig)

### 📧 Gmail E-Mail Konfiguration

Für Gmail benötigen Sie ein **App-Passwort**:

1. Gehen Sie zu Ihrem Google-Konto
2. Aktivieren Sie 2-Faktor-Authentifizierung
3. Gehen Sie zu "Sicherheit" → "App-Passwörter"
4. Erstellen Sie ein neues App-Passwort für "Mail"
5. Kopieren Sie das generierte Passwort nach `MAIL_PASS` in `.env`

**Niemals** Ihr normales Gmail-Passwort verwenden!

### 🔍 Andere E-Mail-Anbieter

**Web.de / GMX:**
```env
MAIL_HOST=smtp.web.de  # oder smtp.gmx.net
MAIL_PORT=587
MAIL_SECURE=false
```

**1&1:**
```env
MAIL_HOST=smtp.1und1.de
MAIL_PORT=587
MAIL_SECURE=false
```

## 🧪 Testen

### Scraper einmalig ausführen

```bash
npm run scrape:once
```

### E-Mail-Versand testen

1. Erstellen Sie einen Test-Alert:

```bash
curl -X POST http://localhost:3000/api/alerts \
  -H "Content-Type: application/json" \
  -d '{
    "email": "ihre@email.de",
    "criteria": {
      "subject": "Mathematik"
    }
  }'
```

2. Lösen Sie die Alert-Verarbeitung manuell aus:

```bash
curl -X POST http://localhost:3000/api/alerts/process
```

### Datenbank ansehen

Öffnen Sie Prisma Studio (eine grafische Oberfläche für die Datenbank):

```bash
npm run prisma:studio
```

Öffnet sich automatisch im Browser auf `http://localhost:5555`

## 📊 API Endpunkte testen

### Jobs suchen

```bash
# Alle Jobs
curl http://localhost:3000/api/jobs

# Nach Fach suchen
curl "http://localhost:3000/api/jobs?subject=Deutsch"

# Nach Stadt suchen
curl "http://localhost:3000/api/jobs?city=Köln"

# Jobs der letzten 7 Tage
curl "http://localhost:3000/api/jobs?days=7"

# Kombinierte Suche
curl "http://localhost:3000/api/jobs?subject=Mathematik&city=Dortmund&days=14"
```

### Statistiken

```bash
curl http://localhost:3000/api/jobs/stats
```

### Alert erstellen

```bash
curl -X POST http://localhost:3000/api/alerts \
  -H "Content-Type: application/json" \
  -d '{
    "email": "lehrer@example.com",
    "criteria": {
      "subject": "Deutsch",
      "city": "Düsseldorf"
    }
  }'
```

### Alle Alerts anzeigen

```bash
curl http://localhost:3000/api/alerts
```

## ⏰ Zeitplan anpassen

Der Scraper läuft standardmäßig täglich um 5:00 Uhr.

Um den Zeitplan zu ändern, passen Sie `SCRAPE_CRON_SCHEDULE` in `.env` an:

**Cron Format**: `Minute Stunde Tag Monat Wochentag`

Beispiele:

```env
# Täglich um 8:00 Uhr
SCRAPE_CRON_SCHEDULE=0 8 * * *

# Jeden Montag um 9:00 Uhr
SCRAPE_CRON_SCHEDULE=0 9 * * 1

# Alle 6 Stunden
SCRAPE_CRON_SCHEDULE=0 */6 * * *

# Jeden Tag um 6:00 und 18:00 Uhr
SCRAPE_CRON_SCHEDULE=0 6,18 * * *
```

## 🐛 Fehlerbehebung

### Scraper findet keine Jobs

1. Überprüfen Sie `STELLA_JOBS_URL` in `.env`
2. Passen Sie die CSS-Selektoren in `src/scraper/stellaScraper.ts` an
3. Setzen Sie `SCRAPER_HEADLESS=false` um den Browser zu sehen
4. Führen Sie aus: `npm run scrape:once`

### E-Mails werden nicht versendet

1. Überprüfen Sie SMTP-Zugangsdaten in `.env`
2. Für Gmail: Verwenden Sie ein App-Passwort (nicht Ihr normales Passwort)
3. Überprüfen Sie, ob Ihre Firewall den SMTP-Port blockiert
4. Testen Sie mit: `curl -X POST http://localhost:3000/api/alerts/process`

### Datenbankfehler

Löschen Sie die Datenbank und erstellen Sie sie neu:

```bash
rm dev.db
npx prisma migrate dev --name init
npx prisma generate
```

## 📝 Checkliste vor Produktiveinsatz

- [ ] `STELLA_JOBS_URL` auf die echte URL aktualisiert
- [ ] Alle CSS-Selektoren im Scraper angepasst
- [ ] Scraper erfolgreich getestet (`npm run scrape:once`)
- [ ] E-Mail-Konfiguration getestet
- [ ] Test-Alert erstellt und E-Mail erhalten
- [ ] Zeitplan (`SCRAPE_CRON_SCHEDULE`) angepasst
- [ ] `NODE_ENV=production` in `.env` gesetzt
- [ ] CORS-Einstellungen in `src/server.ts` für Produktion konfiguriert

## 🎯 Nächste Schritte

1. **Scraper testen**: `npm run scrape:once`
2. **Selektoren anpassen**: Siehe Abschnitt "Stella Portal Selektoren anpassen"
3. **E-Mail testen**: Siehe Abschnitt "E-Mail-Versand testen"
4. **Produktiv gehen**: Alle Checklistenpunkte abhaken

---

**Viel Erfolg! 🚀**

Bei Fragen oder Problemen, schauen Sie in die Logs oder erstellen Sie ein Issue.
