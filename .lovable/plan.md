# Event-Dashboard: Kennzahlen oben, KI-Fake-Nodes, Endspurt ausgegraut

## 1. Kennzahlen immer sichtbar
- Der Tab „Übersicht" entfällt.
- Seine Zahlen (Anmeldungen → Bestätigt → Teilnehmer mit Prozent, Mails gesendet/geöffnet) stehen als kompakte, kleine Zeile direkt über der Tab-Leiste auf jeder `/admin/:slug`-Seite. Auf schmalen Bildschirmen brechen sie sauber um, nichts ragt über den Rand.

## 2. Fake-Tab neu
- Bezieht sich nur auf das eine Thema des Events. Das Thema wird über die bestehende Zuordnung des Events ermittelt (Einstellung `<scope>_topic_short_code`). Gibt es kein Thema, erscheint ein Hinweis statt des Formulars.
- Eingabe: „Anzahl" (1–50) + Knopf „Generieren". Die KI schreibt passend zur Eventfrage so viele unterschiedliche, kurze Meinungen und legt sie als Fake-Nodes an.
- Darunter steht eine Liste aller Fake-Nodes des Themas mit Text und einem Löschknopf pro Eintrag (mit Rückfrage). Die Einzeleingabe bleibt zusätzlich erhalten; Bearbeitung und Themenauswahl entfallen. Der vorhandene Schalter „Fake-Nodes ausblenden" bleibt.

## 3. Endspurt-Fokus ausgegraut
- Der Endspurt-Block im Werkzeuge-Tab bleibt sichtbar, ist aber deaktiviert (ausgegraut, nicht klickbar) und trägt den Hinweis „vorerst deaktiviert". Die Endspurt-Mailvorlage selbst bleibt unverändert.

## Technisches
- `EventAdmin.tsx`: Funnel-Grid in eine kompakte `EventStatsBar` über `TabsList` verschieben; `overview`-Tab entfernen.
- Neue Edge Function `generate-fake-nodes` (nur für Admins, über `_shared/admin-role.ts`): lädt Thema und Frage, ruft Lovable AI Gateway mit strukturierter Ausgabe (Liste von Texten) auf, fügt sie in `fake_nodes` (`topic_id`, `opinion_text`) ein und begrenzt die Anzahl serverseitig. Fehler bei Rate-Limits oder Guthaben werden als verständliche Meldung angezeigt.
- `FakeNodesPanel` neu: Props `topicId`; nutzt `useFakeNodes` + Delete-Mutation; neuer Hook für das Thema des Events aus der Event-Konfiguration bzw. `app_settings`.
- `EventToolsPanel`: Endspurt in `fieldset disabled` mit `opacity-50`.
- i18n DE/EN, Doku (`docs/EVENTS.md`, `CURRENT_STATE.md`, Edge-Function-Liste), Doku-Audit, Test für die serverseitige Mengenbegrenzung, Browsertest (Zahlen oben, 3 Fakes generieren, einen löschen, danach Testdaten entfernen).
