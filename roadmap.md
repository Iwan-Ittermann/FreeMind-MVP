# Roadmap

## Play swipe upgrade
- [ ] Event switch and admin threshold
- [ ] Graph-integrated card, selector, gestures and two chat lists
- [ ] Automatic labelled AI requests with server safeguards
- [ ] Guidance, background and gear-menu fixes
- [ ] Tests, browser checks, documentation and final commit

## Tutorial pro Event (19. Dezember 2026)
- [x] Tutorial mit Weiter-Button pro Event; Fragezeichen-Overlay bleibt global
- [x] Event-Verwaltung mit DE/EN, Texten und Sichtbarkeit erweitern
- [x] Tests und Browser-Gegenprobe: zwei Events, Deutsch/Englisch, Handy/Desktop, Ausblenden und Standard wiederherstellen
- [x] Temporäre Testevents, Themen und Admin-Rolle entfernt; Abschluss dokumentiert

## Fake Nodes für native Events (18. Dezember 2026)
- [x] Interne KI-Speicherung für zugehörige Fake-Meinungen erlauben; echte Teilnahme- und Zeitfenstersperren erhalten
- [x] Sechs Datenbank-Regressionsprüfungen mit zurückgerollten Testdaten bestanden
- [x] Zwei Fake Nodes für play im Admin erzeugt und auf /play/go im Browser bestätigt

## Kopfzeile und Tab-Ansichten modularisieren (8. Dezember 2026)
- [x] TTHeader in Steuerung, Benachrichtigungen und Einstellungen aufteilen
- [x] TTSideTabs in Steuerung, Meinungs-, Chat- und Streamansicht aufteilen
- [x] Desktop/Mobil mit angemeldetem Testzugang: 29 Meinungen, Suche, 53 öffentliche Chats, Chat öffnen/zurück, Filter speichern und Menüwechsel geprüft; 86 Tests bestanden, 1 bestehender Test übersprungen, Doku-Audit grün

## Diskussion/Graph/Sim an Config koppeln (8. Dezember 2026)
- [x] Diskussion und Graph lesen Darstellung, Graph und Partner-Link aus der Event-Config
- [x] Eigene Config für die Showcase-Sim (kein Hauptevent)
- [x] /go und /wedium/go übergeben nur noch den Event-Slug; Einbettungslinks bleiben gültig
- [x] Layout-Strategien mit Rückfall auf das heutige Layout
- [x] Graph zeichnet Ringzahl, Hintergrund und Node-Stil direkt aus der Config
- [ ] SPÄTER (Erinnerung am 10. Dezember 2026): Lesendes Playback abgeschlossener Events (zuerst August-Test) plus Dashboard-Schalter

## Gemeinsame User-Verwaltung (8. Dezember 2026)
- [x] Teilnehmer- und Mail-Verwaltung als gemeinsame Bausteine für historische und neue Events
- [x] Suche, Testfilter, Teilnahme-/Mailstatus, Einzel-Maildetails und erneutes Senden
- [x] Historische Passphrasen, IP-Schutz, Löschen und Sperren erhalten; native Zugänge admin-geschützt löschbar
- [x] Wedium-Anzeige und nativer Ablauf „ohne E-Mail anmelden → im Admin sehen → löschen“ im Browser geprüft; Testdaten entfernt

## Edge-Function-Refactoring (6. Dezember 2026)
- [x] Gemeinsame Event-Schreibwege mit stabilen alten IDs und getrennten Event-Abfragen
- [x] 16 Funktionen für Anmeldung, Bestätigung, Admin-Werkzeuge, Kampagnen und Tracking umgestellt; Reporting erhalten
- [x] Alte Leser während des Übergangs synchron gehalten; keine bestehenden Tabellen oder Konten gelöscht
- [x] 98 Tests bestanden (1 bestehender Test übersprungen), Live-Bestätigung/Login/Kampagne/Tracking mit Testperson geprüft, Testdaten entfernt, Dokumentationsaudit grün

## AT-Protocol-Konzept v2 (5. Dezember 2026)
- [x] Öffentliche Chats, getrennte Event-Identitäten und Interoperabilität dokumentieren
- [x] Spaces-Quellen prüfen; Grenzen von HMAC, PDS und absoluter Unverknüpfbarkeit korrigieren
- [x] Zufallsverzögerung, gemischte Freigabe und Firehose-/Text-Korrelation als Zielkonzept dokumentieren
- [x] Versioniertes Konzept in Files und englische Projektdokumentation aktualisieren

## Slide-Assets: Graph-Markierungen
- [x] Punktzahlen in beiden Graph-Bildern ausblenden
- [x] Radius ohne Node-Kollisionen
- [x] Neue Formeltexte direkt neben den erklärten Bereichen platzieren
- [x] Angle als Kreisbogen zwischen den beiden linken Nodes auf derselben Kreislinie darstellen
- [x] Beschriftete Folie und PNG-Export im Browser geprüft (1440×1440, keine Überschneidungen)
- [x] Zentrum als goldener Stern statt Personicon; Größe automatisch kollisionsfrei begrenzt, Export geprüft
- [x] Letzte Grafik als Handy-Ansicht mit mehr Nodes, Erklärungen außerhalb des Handys (wie Demo-Day-Slide), ohne Banner/Punktzahlen

## Wedium-Versand am 14. November
- [x] Zeitplan auf authentifizierte stündliche Aufrufe ohne 5-Sekunden-Abbruch umgestellt; Zugriff und Ablehnung unberechtigter Aufrufe live geprüft
- [x] Letzter-Tag-Mail deaktiviert; auch erzwungener Versand bleibt gesperrt
- [x] Persönliche Einzel-Erinnerung mit Admin-Vorlage und Tracking eingebaut; 11 Mails versandt, Doppelversand verhindert, 5 Tests und Admin-Browserprüfung bestanden

## Sichtbare Bewertungsreaktionen und sichere Nachrichtenflüge
- [x] Meinungsbewertungen beim Rater nacheinander anzeigen, ohne Gruppen abzuschneiden; Verbindung kurz aufblitzen lassen
- [x] Dieselben fünf Icons wie in der Bewertungsskala verwenden; alle fünf nacheinander im Browser geprüft
- [x] Nachrichtenblasen entlang des gesamten Flugwegs im sichtbaren Graphbereich halten; Desktop/Mobil geprüft, 24 Tests bestanden

## Meinungsbewertungen in Gruppen
- [x] 571 KI-Bewertungen deterministisch in 151 gleichzeitige Gruppen von 3–5 gelegt
- [x] Erste Bewertungsgruppe jeder Node vor deren Chats platziert; sichtbare Ziele und Grenzen getestet
- [x] 12 Tests bestanden, Replay aktualisiert und echte Bewertungsgruppen mit Badge im Browser geprüft; Chats, Werte und August unverändert

## Eigenständige Meinungsbewertungen
- [x] Timing und Verhältnis geprüft: KI 571 unabhängige Bewertungen / 26 Chats; August 88 / 47
- [x] Dis/agreement-Badges unabhängig von Chat-Respekt anzeigen; eigene Werte auch ohne Chat weitergeben
- [x] Keine KI-Ergänzung erforderlich: jede Node gibt bereits 10–20 Bewertungen, bei 0–5 Chats; echte August-Daten unverändert lassen
- [x] 14 Tests bestanden; Zustimmung/Widerspruch und automatische Badge aus echter Replay-Antwort im Browser geprüft; Build OK

## Respekt-Pfeile und Enter-Versand
- [x] Aktuelle Brückenpunkteberechnung anhand aktiver Datenbankfunktion und Graph-Pfad geprüft
- [x] Pfeilfarben nur aus gegebenem Respekt ableiten: bis 30 rot, bis 55 gelb, darüber grün; Grenzwerttests bestanden
- [x] Enter-Versand in Sim-Chats aktiviert; Enter und Shift+Enter auf Desktop und Mobil mit gesendeter Nachricht geprüft

## Sim-Anzeigen und Bewertungsreaktionen
- [x] Hinweisbanner mit kleinem X schließen können (Browser geprüft)
- [x] Eigene Sim-Node nur rot mit lokalisierter YOU/DU-Innenmarkierung; redundanten Ring und Label entfernen (Meinung mobil veröffentlicht)
- [x] Bewertende Node mit kompakter Icon-/Smiley-Reaktion anzeigen; Kantenwirkung dezenter machen
- [x] Farbskalenfehler bei dauerhaften Pfeilen korrigiert; positive Bewertungen in beiden Datensets bestätigt; Tests und Browserprüfung bestanden

## Wedium-Logo und Kopfzeile
- [x] Hochgeladenes Wedium-Logo prüfen: identisch mit dem bereits eingebundenen (kein Austausch nötig)
- [x] Sim-Kopfzeile: beide Wortmarken auf gemeinsame Grundlinie gesetzt, Logo-Proportion verkleinert; Desktop und Mobil nachgemessen
- [x] /wedium-Kopfzeile: „dium" war auf dem hellen Balken kaum lesbar — dunkle (navy) Variante dort eingesetzt; helles Logo bleibt auf /wedium/go und in der Sim

## Simulation testen und markieren
- [x] Eigene Meinung mit dauerhaftem Ring und DU-Markierung deutlicher hervorheben
- [x] Zehn wechselnde Dummy-Antworten nach Besuchernachrichten an Sim-Teilnehmer; Rotation und wiederholte Anfrage live getestet
- [x] Simulations-Pille oben links und neues Countdown-Banner
- [x] Hochauflösendes Wedium-PNG verwenden und Browser-Icon aktualisieren
- [x] Meinung, Chat, Dummy-Antwort und gespeicherte Respektbewertung im Browser auf Desktop und Mobil geprüft

## Eigenständige Wedium-Simulation
- [x] /wedium/go als Simulation mit bestehendem Wedium-Look wiederherstellen (bestehende Wedium-Bildreferenzen wiederverwendet)
- [x] /go mit normalem Auge anzeigen; beide Ansichten auf Desktop und Mobil geprüft (Wedium-Bilder werden lokal nicht ausgeliefert)

## Simulation besser integrieren
- [x] Übergang, Textfluss und Darstellung auf beiden Landingpages angleichen; Scroll-Snap beim Zuschauen erhalten
- [x] Simulation beim Scrollen nach dem Hero vorladen; Bedienelemente erst beim Interagieren zeigen
- [x] Spirale standardmäßig ausblenden und Alle Chats ohne eigene Meinung zugänglich machen
- [x] Link unter Simulation in neuem Tab öffnen; Popup durch Registrierungslink im Countdown-Banner ersetzen
- [x] Wedium-Tab-Zuordnung korrigieren und Interaktionen auf beiden Seiten prüfen

## Eingebettete Event-Simulation
- [x] Startseiten-Links auf Wedium-Test ausrichten und August-Hero-Link entfernen
- [x] Mitmachbare Simulation zwischen „Was passiert“ und „Über mich“ einbetten
- [x] Wedium-Creator-Platzhalter durch Simulation im Koop-Look ersetzen
- [x] Beide Anmeldebereiche auf Wedium-Event ausrichten und Wedium-Anmeldung nutzen
- [x] Einbettung, Sprachwechsel und Meinungseingabe ohne Verifizierung geprüft; Einbettungen bleiben auf dem Simulationsthema, Anmeldeformulare mit abgefangener Antwort geprüft

## /go Event-Vorschau und lesbare Simulation
- [x] Nachrichten vollständig und Meinungsblasen textnah darstellen (3 Zeilen: 52px, kurze Meinung: 24px)
- [x] Fortschrittslinie sofort und bestätigte Sim-Uhr anzeigen
- [x] /go zeigt vor dem Event dieselbe read-only Sim mit Countdown und Registrierungs-Popup nach 10 Sekunden
- [x] /wedium/go auf /go umleiten; Event- und Sim-Daten getrennt halten
- [x] Vorschau, Popup und Zugangsgrenzen prüfen (keine Eingabe/Bewertung, Event-Themenwechsel geprüft, Build OK)

## Graph-Feinschliff und natürlicher Nachrichtenrhythmus
- [x] Linien dünner und weißgrau darstellen
- [x] Rechteckiges Abschneiden der Nodes beseitigen; neue Nodes an Ort und Stelle aufploppen lassen
- [x] Deterministische Lese-/Verarbeitungszeiten ergänzen und Nachrichten desselben Chats nacheinander animieren
- [x] Datensatz und Live-Darstellung prüfen (26 Chats, mindestens 14 Sekunden Abstand, Replay deployed)

## Stream-Spirale und beschleunigte Simulation
- [x] Spiralen-Schalter ohne Neuladen synchronisieren
- [x] 72-Stunden-Simulation auf 60-fache Geschwindigkeit setzen
- [x] Simulationszeit durch dünne Fortschrittslinie mit rotem Punkt ersetzen
- [x] Desktop und Mobil live prüfen

## Stream, Wedium-Look und Simulationszeit
- [x] Stream auf Desktop wie auf Mobil darstellen
- [x] /wedium/go: Wedium-Farbverlauf, Freemind × Wedium-Logo, reduzierter schwarzer Kreis und hochgeladenes Node-Icon (16 × 25 px, Desktop/Mobil geprüft)
- [x] /sim: aktuell dargestellten Zeitstempel sichtbar anzeigen

## Stream-Design (aktuell)
- [x] Cosmic Post-Ansicht mit Live-Mini-Graph umsetzen
- [x] Eigenständige kompakte Read-only-Chats direkt an den Edges umsetzen
- [x] Desktop und Mobil ohne Überlappungen prüfen

## Stream-Spirale (aktuell)
- [x] Sechs archimedische Arme und armweise Innen-außen-Reihenfolge umsetzen
- [x] Darstellung, Tests und Live-Graph prüfen

## Simulation /sim
- [x] Bestehende Mechanismen prüfen (Demo-Accounts/is_demo, Topic-Routing, Ratings)
- [x] Migration: sim_state, sim_personas, RPCs (Limits serverseitig)
- [x] Edge Function sim-seed (40 Personas + Accounts + Meinungen)
- [x] Edge Function sim-control (start/stop, Tageslimit 4, Einzellauf-Sperre)
- [x] Edge Function sim-tick (90 s, 10-s-Takte, gebündelter KI-Aufruf, Self-Invocation mit Budget)
- [x] Frontend: /sim Route, Play-Button + Countdown, Banner, DE/EN
- [ ] Kosten aus Abrechnungsdaten verifizieren

## Offen (alt)
- [ ] PostHog-Events nach Publish verifizieren
- [ ] /gutefrage-Datum nach 100 Signups festlegen
- [ ] Tägliche Zusammenfassungen bleiben aus
- [x] Sim-Frage geändert: „Wie könnte Social Media wieder positiver werden?" (Topic-Titel in DB + SIM_TOPIC_TITLE)
- [x] Simulation /sim umgesetzt: sim_state/sim_personas, sim-control + sim-tick, Route, Play-Button, Banner, DE-Default; 3 Testläufe ok (Chats, Nachrichten, Bewertungen, neue Personas)

## Stream-Folding und Vorschau (aktuell)
- [x] Node-Graph und Chat unabhängig einklappbar machen
- [x] Drei kommende Stream-Ergebnisse als Vorschau ergänzen
- [x] Mobil und Desktop prüfen

## /sim 72h-Replay (Hybrid)
- [x] Timeline-Generator + Artefakt (src/data/sim-timeline.json)
- [x] Replay-Engine (Weltzeituhr, fester Loop-Start, Nachholen bei Seitenaufruf)
- [x] Landingpage-Button auf /sim
- [x] Nachrichten als lesbare Textblasen, aktive Kanten und bleibende Bewertungs-Pfeile
- [x] Wechselnde Dummy-Antworten statt Live-KI, wenn echte Besucher mit Sim-Teilnehmern chatten

## Stream-Navigation und lebendige Sim-Visualisierung
- [x] Untere Leiste auf Meinungen, Graph und Chats reduzieren
- [x] Stream und Impressum ins Zahnrad-Menü verlegen
- [x] Neue Meinungen 4–8 Sekunden als gekürzte Sprechblase zeigen
- [x] Sim-Nachrichten und Bewertungen mit gemeinsamer Ereignisspur animieren
- [x] Mobil und Desktop live prüfen

## Schnellere Simulation und Cluster-Bewertungen
- [x] Replay auf 120× erhöhen (eine Simulationsstunde in 30 Sekunden)
- [x] Neue Meinungsblasen innerhalb des sichtbaren Graphen halten
- [x] Nachrichten langsamer an einer Ecke entlang der sichtbaren Kante führen
- [x] Viele eigenständige Meinungsunterschied-Bewertungen für Cluster ergänzen
- [x] Datensatz neu erzeugen, Replay-Funktion veröffentlichen und live prüfen

## Später (während des Events)
- [ ] Push-Option: auf Desktop "im Browser" statt "aufs Handy" anzeigen
- [ ] Mobil: zuerst "Shortcut installieren" anbieten

## Sicherheitsbefund Umfrage-Antworten
- [ ] Entscheidung zu Einträgen in Umfrage-Antworten (test_diskussion_replies)

## Endspurt-Mail 15. November
- [x] Standard-Layout für wedium-Mails
- [x] Individuelle Endspurt-Mail mit Fokus-Hierarchie (Verständnis › Antworten › Chat › Meinung)
- [x] Im /wedium/admin: Vorlage, Spalte, Fokus-Badge, Einzel- und Sammelversand
- [ ] Versand durch Iwan aus dem Admin
- [x] P.S.-Reminder Verständnisbewertung in jeder wedium-Mail; Hinweis im Text bei wartender Nachricht
- [x] Sonderzeichen in Mails reparieren
- [x] Original-Skala (Screenshot /sogehts) in Mails
- [x] Fokus-Inhalte verschlanken (Fokus 1 nur letzte Nachricht + Frage)
- [x] Magic Link öffnet direkt den wartenden Chat

## Gemeinsame Anmeldung: Login getrennt von Kontakt (5. Dezember 2026)
- [x] Teilnahme ohne E-Mail für Dashboard-Events (/:slug/join), Entwurfs-Events gesperrt, Limit pro Netz
- [x] Freiwilliger Kontaktweg nach der Passphrase; E-Mail mit Bestätigung, danach Passphrase + 1-Klick-Zugang
- [x] Event-Dashboard zeigt Kontakt-Art (ohne Adressen) mit „Erneut senden"
- [ ] Telegram-Kanal — wartet auf Verbindung eines Telegram-Bots
- [ ] WhatsApp-Kanal — wartet auf WhatsApp-Business- oder Twilio-Konto

## Admin-Aufräumen (8. Dezember 2026)
- [x] /admin nur Events + Reporting; Fake/Theme/Tutorial nach /admin/:slug; Topics, Nodes, Danger entfernt
- [x] Theme und Graph-Hintergrund pro Event mit Standardvererbung; keine Aussehensauswahl im Zahnrad; Live-Update, Mobil und zwei Events geprüft
- [x] Tutorial pro Event speichern statt global; Fragezeichen-Hilfe bleibt global

## AT Protocol: eigener PDS und sicherer Testlauf (8. Dezember 2026)
- [x] Eigenen PDS erreichen und Version/Handle-Domain auslesen
- [x] Admin-only Statusfunktion mit Outbox-Zählern und unverändert deaktiviertem Hauptschalter
- [x] Explizite Test-Identität mit Einmal-Invite, zufälligem Handle und verifizierter Sitzung live erfolgreich; Handle-Längenregel korrigiert, fünf Deno-Tests bestanden, keine Beiträge oder Outbox-Einträge erzeugt
- [x] Testlauf repariert: UUID-Quell-IDs, elf Deno-Tests und Doku-Audit bestanden, Funktion ausgerollt; direkter Live-Test mit 403 vom Admin-Schutz abgewiesen
- [x] Testlauf von Iwan geprüft; Berlin-Exporter mit Vorschau, Outbox und Misch-/Delay-Regel gebaut, 200 Beiträge eingereiht
- [x] Stündliche automatische Freigabe (`atproto-release`) mit Schutz gegen doppelte Veröffentlichung und erneuter Sichtbarkeitsprüfung

## Neue Startseite mit Wochenfrage (12. Dezember 2026)
- [x] Heutige Startseite unverändert unter `/2` gesichert
- [x] Abstimmung über die nächste Frage: eine Stimme je Anschluss, sieben Tage, Balken nach eigener Stimme
- [x] Admin-Reiter „Wochenfrage": aktuelles Event wählen, Runde starten, Ergebnis, Monitor, Gewinner als Event anlegen
- [x] Neue Startseite mit Erklärgrafik, aktueller Frage, Abstimmung, Anwendungen, Über mich, Archiv (DE/EN)
- [x] Unterseiten im gleichen Rahmen (Kopf-/Fußzeile, Farben)
- [ ] Textkorrekturen auf Unterseiten — wartet auf Iwans Freigabe der Prüfliste
- [ ] Admin-Reiter „Wochenfrage" von Iwan mit Admin-Anmeldung prüfen
- [ ] Erste Abstimmungsrunde und aktuelles Event im Admin setzen — durch Iwan

## Offene Punkte
Siehe [docs/OPEN_POINTS.md](docs/OPEN_POINTS.md) (Rest-Aufräumen nur dokumentiert; AT-Voraussetzungen).

## Alte Weiterleitungen entfernen (16. Dezember 2026)
- [x] Legacy-Routen und main-Sonderweiterleitung entfernen; Wildcard/Slug-Fallbacks behalten
- [x] Demo-Link direkt auf gültige Event-URL richten und Dokumentation aktualisieren
- [x] Browser: sieben alte Aliase, unbekannter Pfad/Slug, /admin/main ohne Umleitung und gültige Berlin-Demo geprüft

## Archiv, Kontakt und alte Wiederherstellungsseite (16. Dezember 2026)
- [x] Archivfrage aus dem tatsächlich verknüpften Diskussionsthema übernehmen; Berlin-Thema per Abfrage und Browser bestätigt
- [x] Minimalistisches Kontaktformular mit freiwilliger Newsletter-Auswahl, privater Speicherung und Admin-Ansicht
- [x] Besitzer-Benachrichtigung erfolgreich versendet; echte Anfrage im Admin, Deutsch/Englisch und Handy/Desktop geprüft
- [x] /passphrase-vergessen samt Verweisen entfernt; Hinweise in FAQ behalten

## Newsletter-Fußbereich vereinfachen (16. Dezember 2026)
- [x] Nur schmales Newsletter-E-Mail-Feld mit privater Speicherung
- [x] Kontaktadresse im Fußbereich und Impressum als JPG
- [x] Deutsch/Englisch, Handy/Desktop und echte Newsletter-Einsendung geprüft; Testeintrag entfernt
- [ ] Besitzer-Benachrichtigung: jüngster Newsletter-Test vom Maildienst wegen früherem Bounce/Spam unterdrückt; Einträge bleiben im Admin gespeichert, keine Umgehung der Sperre

## Eigene Frage beim Event-Anlegen (16. Dezember 2026)
- [x] Event-Titel und Diskussionsfrage getrennt erfassen, gemeinsam speichern und Wochengewinner übernehmen
- [x] Neue Events mit eigener Frage an Diskussion, Fake-Werkzeug und Startseite anbinden; historische Abläufe erhalten
- [x] Dialog, zwei getrennte Diskussionen, atomare Speicherung, Fake-Werkzeug und Zugangssperren im Browser geprüft; Testdaten entfernt

## Event-Anmeldung und persönliche Themes
- [x] Event-Anmeldung, automatische Teilnahme beim ersten Schreiben und Zahnrad aufräumen
- [x] Testzugang und Wedium-Anmeldeverweise entfernen
- [x] Nebula, Signal, Gradient: Theme pro Event im Zahnrad und Erstellungsformular; alte Themes löschen
- [x] Tests, Browserprüfung, Dokumentation und Review
