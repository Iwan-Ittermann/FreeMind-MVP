# Neue Startseite mit Wochenfrage und Abstimmung über die nächste Frage

## Ziel

`/` wird neu gestaltet: Idee erklären, aktuelle Frage zeigen, zum Mitmachen einladen, über die nächste Frage abstimmen lassen. Die Event-Logik bleibt unverändert, jedes Event behält seine eigene Adresse. Die Unterseiten behalten ihren Inhalt und bekommen nur das neue Aussehen.

## 1. Aufbau der neuen Startseite

```text
Kopfzeile: freemind · Menü · „Mitmachen“ · DE/EN
1  Einstieg        Headline + Einleitungstext (aus dem Konzept)
2  Die Idee        zwei Sätze, „belohnt moderates Verhalten“ betont
3  So geht's       Erklärgrafik + laufende Beispiel-Diskussion
4  Diskutiere mit  aktuelle Frage + „Mitmachen“
                   darunter: Abstimmung über die nächste Frage
5  Anwendungen     Kommunen · Organisationen · offenes Protokoll
                   darunter: Über mich (nur Text, kein Foto)
6  Archiv          bisherige Fragen mit Link zum jeweiligen Event
Fußzeile: freemind · Kontakt · Impressum · Fragen
```

- Texte der Abschnitte 1, 2, 4 und 5 kommen wörtlich aus dem Konzept, jeweils in Deutsch und Englisch.
- „Über mich“ steht als kurzer Textabschnitt mit dem Wortlaut aus dem Konzept auf der Seite und im Menü – ohne Foto.
- Die bestehenden Scrollstops bleiben; auf dem Handy wird normal gescrollt, nichts wird abgeschnitten.
- Die bisherige E-Mail-Anmeldung auf `/` entfällt. „Mitmachen“ führt zur Teilnahme des aktuellen Events (`/<event>/join`).

## Sicherung der heutigen Startseite

Bevor irgendetwas an `/` geändert wird, kommt die heutige Startseite unverändert unter `/2` – mit allen Texten, der Beispiel-Diskussion und der E-Mail-Anmeldung. Sie ist nirgends verlinkt und für Suchmaschinen ausgeblendet. Geht etwas schief, lässt sich `/` mit einer einzigen Änderung wieder auf diese Fassung stellen.

## 2. Erklärgrafik (Abschnitt 3)

Übernommen wird nur der Erklärteil der Folie:

- die drei Schritte „1 Meinung · 2 Chat · 3 Bewerten“ mit den drei Bildschirmfotos
- das Handy mit dem Kreis und den drei Beschriftungen: „Die besten Zuhörer stehen in der Mitte“, „Winkel = Meinungsunterschied“, „Verstanden gefühlt × Meinungsunterschied = Nähe zur Mitte“

Nicht übernommen: Pilotzahlen (Wedium, Berlin), Demo-Day-Titel, Aufruf zu Werbeeinblendungen.

Die Grafik wird als echtes Seitenlayout nachgebaut (scharfe Schrift, passt sich Handy und Desktop an, DE/EN), die vier Bilder werden aus der HTML-Datei entnommen. Die vier Schritte aus dem Konzept stehen als Text daneben. Darunter bleibt die bestehende Beispiel-Diskussion, klar als Beispiel gekennzeichnet.

## 3. Aktuelle Frage

- In `/admin` bekommt genau ein Event das Label „Aktuelle Frage“ (ein Klick, jederzeit umsetzbar).
- `/` zeigt dessen Frage groß und den Knopf „Mitmachen“; wer auf dem Gerät schon dabei ist, kommt direkt in die Diskussion.
- Hat kein Event das Label, zeigt der Abschnitt stattdessen „Die nächste Frage wird gerade gewählt“ und nur die Abstimmung.

## 4. Abstimmung über die nächste Frage

- Im Admin lege ich eine Runde mit 2–4 Fragen an (DE/EN). Sie läuft automatisch sieben Tage.
- Besucher klicken eine Frage an – ein Klick, keine Anmeldung. Pro Internetanschluss zählt eine Stimme je Runde; sie lässt sich nicht ändern.
- Nach dem Klick erscheinen die Balken mit Prozent und Stimmenzahl. Wer schon abgestimmt hat, sieht sie sofort, ebenso alle nach Ablauf der Woche. Vor der eigenen Stimme bleiben die Balken verborgen, damit niemand beeinflusst wird.
- Darunter steht, wie lange die Runde noch läuft.
- Nach Ablauf zeigt `/` die Gewinnerfrage. Im Admin erscheint „Gewinner als Event anlegen“: Das öffnet den bestehenden Event-Dialog mit der Frage vorausgefüllt. Label und Start setze ich selbst – nichts geht automatisch live.
- Kleiner Missbrauchs-Monitor im Admin: Stimmen pro Stunde je Runde und ein Warnhinweis, wenn auffällig viele Stimmen aus demselben Netzbereich kommen.

## 5. Archiv

Liste beendeter Events mit Frage, Zeitraum und Link zur jeweiligen Diskussion zum Nachlesen. Quelle ist die bestehende Event-Liste.

## 6. Unterseiten

Betroffen: `/sogehts`, `/faq`, `/legal`, `/passphrase-vergessen`, `/unsubscribe`, `/benachrichtigungen`, `/bericht` sowie die Event-Seiten zum Teilnehmen und Bestätigen. `/wedium` und `/gutefrage` behalten ihr eigenes Partner-Aussehen.

- Aussehen: gleiche Kopf- und Fußzeile, Schrift, Abstände und Knöpfe wie die neue Startseite. Inhalte bleiben.
- Inhaltsprüfung als erster Schritt, Ergebnis als kurze Liste zur Freigabe, bevor ich Texte ändere. Geprüft wird auf:
  - Dauer und Rhythmus („vier Tage“ gegen „jede Woche eine Frage“)
  - Reste der abgeschafften Einreichungsphase
  - Verweise auf ein festes Event statt auf die aktuelle Frage
  - das Wort „Hauptevent“
  - Schritte in `/sogehts` gegen die vier Schritte der Startseite
  - Aussagen zu Anonymität, Passphrase und E-Mail gegen den heutigen Ablauf

## Reihenfolge

1. Heutige Startseite unter `/2` sichern und dort prüfen
2. Inhaltsprüfung der Unterseiten, Liste zur Freigabe
3. Abstimmung: Speicherung, Stimmabgabe, Admin-Bereich, Monitor
4. Label „Aktuelle Frage“ im Admin
5. Neue Startseite mit Erklärgrafik, Abstimmung und Archiv
6. Aussehen der Unterseiten angleichen, freigegebene Textkorrekturen
7. Prüfung auf Handy und Desktop, DE/EN, Tests, Doku

## Technische Details

- Neue Tabellen: `question_vote_rounds` (starts_at, ends_at = +7 Tage), `question_vote_options` (round_id, text_de, text_en, position), `question_votes` (round_id, option_id, ip_hash, net_hash, created_at, unique auf round_id + ip_hash). Runden und Optionen öffentlich lesbar, Schreiben nur für Admins; Stimmen nur für den Dienst.
- Edge Function `question-vote`: liest die IP aus `x-forwarded-for`, speichert nur einen HMAC-Hash (kein Klartext), dazu einen Hash des /24-Netzes für den Monitor. `GET` liefert Runde, Optionen und – nach eigener Stimme oder Ablauf – die Zählung; `POST` gibt die Stimme ab, die Eindeutigkeit erzwingt die Datenbank. Runde offen/geschlossen wird serverseitig aus `ends_at` bestimmt, ohne Cron.
- `app_settings.featured_event_slug` für das Label; `/` löst darüber Frage und Teilnahme-Link auf. Kein Rückfall auf ein anderes Event.
- Sicherung: die heutige `Landing.tsx` wird unverändert als `LandingClassic.tsx` kopiert und unter der Route `/2` eingebunden (vor `/:slug/...`, mit `noindex`); die neue Seite entsteht in einer eigenen Datei, sodass ein Zurückstellen nur die Route `/` betrifft.
- Die neue `Landing.tsx` wird in Abschnitts-Komponenten unter `src/components/landing/` zerlegt; die Erklärgrafik als eigene Komponente, Bilder als Assets, Farben über die bestehenden Tokens.
- Admin: neuer Bereich „Wochenfrage“ in `/admin` (Runde anlegen, Ergebnis, Monitor, „Gewinner als Event anlegen“ über den bestehenden Erstellungsdialog).
- Tests: eine Stimme je IP und Runde, keine Stimme nach Ablauf, Balken erst nach eigener Stimme.
- Doku: `docs/DATA_MODEL.md`, `docs/EVENTS.md`, `docs/CURRENT_STATE.md`, Doku-Audit; `AGENTS.md`-Regel zur Abstimmung und zum Label.

## Annahmen

- Die Fragen für die Abstimmung gebe ich im Admin ein; es gibt keine Vorschläge von Besuchern.
- Die Wochenrunde und der Event-Wechsel werden von Hand ausgelöst, die Laufzeit von sieben Tagen ist automatisch.
- Mehrere Personen am selben Anschluss (WG, Büro, Mobilfunknetz) teilen sich eine Stimme.

## Optionale Ideen

- Gewinner-Event samt Label automatisch am Montag starten
- Besucher schlagen selbst Fragen vor (es gibt bereits eine Tabelle für eingereichte Fragen)
- Hinweis-Mail an bisherige Teilnehmende, wenn eine neue Frage startet
