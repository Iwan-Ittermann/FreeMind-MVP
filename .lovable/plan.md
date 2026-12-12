# Inhalte konsistent machen: Anmeldung, Erklärung, Deutsch/Englisch

## Ziel

Startseite, Unterseiten und der echte Teilnahmeablauf sagen überall dasselbe: Anmeldung nur mit Passphrase, Kontaktweg freiwillig, vier Schritte, alles auf Deutsch und Englisch. Am Aussehen und an der Technik dahinter ändert sich nichts.

## Was die Prüfung ergeben hat

| Seite | Befund |
|---|---|
| `/sogehts` | Erklärt zwei Schritte, die Startseite vier. Schreibfehler „ERHÄLST“, doppeltes Leerzeichen. Nur Deutsch, Sprachumschalter abgeschaltet. Rechenbeispiel „10 × 5 = 50“ passt nicht zur Formulierung der Startseite („Verstanden gefühlt × Meinungsunterschied“). |
| `/passphrase-vergessen` | Setzt eine registrierte E-Mail voraus. Sucht nur in Berlin, Wedium und Gutefrage; für neue Events findet sie nichts. Verlinkt fest auf die Berlin-Diskussion. Nur Deutsch. Ist nirgends in der App verlinkt. |
| `/faq` | Die Fragenliste ist leer (0 Einträge), der frühere Editor wurde entfernt. Besucher sehen nur das Frageformular. Nur Deutsch. |
| `/bericht`, Abmeldeseite, `/legal` | Inhaltlich ohne Widerspruch, aber nur Deutsch. |
| Anmelde- und Bestätigungsseite | Bereits zweisprachig und passend zum Passphrase-Ablauf. |

## Änderungen

### 1. „So geht's“ an die Startseite angleichen
- Vier Schritte in derselben Reihenfolge und mit denselben Worten wie auf der Startseite: Meinung teilen → Unterschied bewerten → chatten → Verständnis bewerten.
- Kreis-Erklärung mit denselben drei Aussagen wie in der Erklärgrafik (Mitte, Winkel, Formel).
- Rechenbeispiel bleibt, mit denselben Begriffen wie die Formel.
- Schreibfehler korrigieren, „ZURÜCK“ durch „Zur aktuellen Frage“ ersetzen.
- Die drei vorhandenen Bildschirmfotos bleiben.

### 2. „Passphrase vergessen?“ ehrlich machen
- Neuer Text: Die Passphrase ist der einzige Schlüssel und liegt nicht im Klartext bei uns. Drei Wege zurück:
  1. Dein Gerät merkt sie sich – im Zahnrad-Menü der Diskussion nachsehen.
  2. Du hast dir beim Mitmachen einen Kontaktweg eingerichtet – dort steht sie in der ersten Nachricht.
  3. Du warst mit E-Mail bei Berlin, Wedium oder Gutefrage dabei – hier erneut zusenden lassen (das bestehende Formular).
- Klarer Hinweis: Ohne einen dieser Wege gibt es keine Wiederherstellung; man macht mit einer neuen Passphrase neu mit.
- Link „Zur Diskussion“ führt zur aktuellen Frage statt fest nach Berlin; ohne aktuelle Frage zur Startseite.
- Seite im Fußbereich und im Zahnrad-Menü neben „Mit Passphrase anmelden“ verlinken.

### 3. Häufige Fragen füllen
- Feste, zweisprachige Fragenliste direkt in den Sprachdateien statt der leeren Tabelle (für die es keinen Editor mehr gibt). Das Frageformular bleibt.
- Entwurf von mir, zur Durchsicht – ca. acht Fragen: Brauche ich eine E-Mail? Was ist die Passphrase? Bin ich anonym? Sind Chats öffentlich? Gilt meine Passphrase für mehrere Fragen? Wie entstehen Punkte? Was passiert nach der Woche? Wer steckt dahinter?
- Antworten nur aus Dingen, die heute wirklich so funktionieren. Der Hinweis zur Veröffentlichung im offenen Protokoll wird als eigene Frage aufgenommen.

### 4. Deutsch/Englisch durchgängig
- `/sogehts`, `/passphrase-vergessen`, `/faq`, `/bericht`, Abmeldeseite: alle festen Texte, Fehlermeldungen, Seitentitel in beide Sprachen; Sprachumschalter einschalten.
- `/legal` bleibt Deutsch (Impressum ist rechtlich deutsch), bekommt einen englischen Hinweissatz.
- Tagesberichte selbst (aus der Datenbank) bleiben deutsch; nur der Rahmen wird übersetzt.

### 5. Begriffe vereinheitlichen
Überall dieselben Wörter: „Passphrase“ (nicht Passwort/Zugangscode), „Frage“ bzw. „Diskussion“, „Meinungsunterschied“, „Verständnis“, „Mitmachen“. Kein „Hauptevent“.

## Nicht Teil dieses Schritts
- Verfeinerung der Startseite auf dem Handy, Einrichten der Wochenfrage im Dashboard (folgt danach).
- Zusenden der Passphrase für neue Events über gespeicherte Kontaktwege (wäre eine neue Funktion).
- Benachrichtigungsseite, August-Playback, AT-Protocol.

## Technische Details
- Neue Übersetzungsschlüssel `howto.*`, `recall.*`, `faq.*`, `report.*`, `unsubscribe.*` in `de.json`/`en.json`; `/sogehts` verwendet für die vier Schritte und die Kreis-Aussagen die vorhandenen `start.how.*`-Schlüssel wieder, damit beide Seiten nie auseinanderlaufen.
- `PassphraseRecall`: Ziel-Link über `useFeaturedEvent` + `joinTarget`; Aufruf von `passphrase-recall` unverändert.
- `Fragen`: Abfrage von `faq_items` entfällt, Tabelle bleibt unangetastet; Eintrag in `docs/OPEN_POINTS.md`.
- `languageSwitch={false}` auf den betroffenen Seiten entfernen; `lang`-Attribut aus der aktiven Sprache.
- Kleiner Test: beide Sprachdateien enthalten dieselben Schlüssel für die neuen Bereiche; `joinTarget`-Rückfall ohne aktuelle Frage.
- Doku (`docs/CURRENT_STATE.md`), Doku-Audit, Browserprüfung jeder Seite in DE und EN bei 432 px Breite.
