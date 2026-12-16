# Theme-Schalter pro Event

## Ausgangslage (geprüft)

- Der Theme-Tab in `/admin/<slug>` schreibt in eine einzige globale Einstellung (`active_theme`, aktuell „Nebula"). Deshalb steht dort die rote Warnung „gilt für ALLE Events".
- Die App liest das Theme an genau einer Stelle (`FreeMindThemeProvider`) und setzt daraus die Farbklasse der ganzen Seite. Diese Stelle kennt das aktuelle Event nicht.
- Der Schalter selbst hat feste englische Texte („Global Theme", „Active Theme").

## Ziel

Jedes Event bekommt sein eigenes Theme. Der Schalter in `/admin/<slug>` ändert nur dieses Event; die Warnung entfällt. Events ohne eigene Wahl folgen einem Standard-Theme.

## Verhalten

```text
Seite gehört zu Event X  ->  Theme von X, falls gesetzt
                         ->  sonst Standard-Theme
Seite ohne Event (/, /legal, /admin)  ->  Standard-Theme
```

- `/admin/<slug>` → Tab „Theme": Auswahl „Standard übernehmen" plus die fünf Themes, gilt nur für dieses Event.
- `/admin` (Übersicht): ein Schalter „Standard-Theme" für alles ohne eigene Wahl. Startwert ist das heutige „Nebula", sichtbar ändert sich also zunächst nichts.
- Eingebettete Demo auf `/` und Archivansichten zeigen das Theme ihres Events.
- Änderungen wirken wie bisher live bei allen offenen Besuchern.

## Schritte

1. Theme-Auflösung als kleine, getestete Funktion: Event-Theme vor Standard, ungültige Werte fallen auf den Standard zurück.
2. `FreeMindThemeProvider` ermittelt das Event aus der Adresse und nutzt diese Funktion.
3. `ThemePanel` in einen wiederverwendbaren Schalter umbauen (Event-Variante und Standard-Variante), Texte zweisprachig.
4. `/admin/<slug>`: Warnung im Theme-Tab entfernen; `/admin`: Standard-Schalter ergänzen.
5. Prüfen in der Vorschau: zwei Events mit verschiedenen Themes, Wechsel zwischen ihnen, Rückfall auf Standard, `/` unverändert, Handybreite. Danach Testwerte zurücksetzen.
6. Doku (`docs/EVENTS.md`, `docs/DATA_MODEL.md`) und Architekturregel ergänzen, Doku-Audit laufen lassen.

## Technische Details

- Speicherung ohne Schemaänderung in `app_settings`: Schlüssel `<slug>_theme` pro Event (gleiches Muster wie `<slug>_question_de`), `active_theme` bleibt der Standard. Gilt einheitlich für Registry-Events und im Dashboard angelegte Events; beim Löschen eines Events bleibt der Schlüssel wirkungslos liegen.
- Slug-Ermittlung über das vorhandene `eventSlugForPath`; der Provider sitzt heute außerhalb des Routers und wird dafür in `AppContent` unter den Router verschoben (oder liest die Adresse über `useLocation` in einer dünnen inneren Komponente). Pfade ohne Event-Segment nutzen den Standard, nicht den Berlin-Rückfall.
- Der Realtime-Abgleich lädt bei Änderungen an `app_settings` beide Schlüssel neu.
- Schreibrechte bleiben die bestehenden Admin-Regeln von `app_settings`; vor dem Bau per Abfrage bestätigen, dass neue Schlüssel von Admins angelegt werden dürfen (Löschen ist gesperrt, „Standard übernehmen" speichert daher einen leeren Wert).
- Test: `resolveTheme(eventValue, defaultValue)` mit den Fällen Event gesetzt, leer, ungültig, kein Standard.

## Festlegungen

- Der Tutorial-Tab bleibt vorerst global (eigene Warnung bleibt stehen).
- Keine Theme- oder Hintergrundauswahl im Zahnrad-Menü: Der Auge/Kosmos-Schalter entfällt. Theme und Hintergrund legst du pro Event im Admin fest; Auflösung, Speicherung, Realtime-Abgleich und Vorschau-Prüfung aus den Schritten oben gelten entsprechend auch für Auge/Kosmos.

## Optionale Ideen

- Tutorial-Texte später nach demselben Muster pro Event trennen.
