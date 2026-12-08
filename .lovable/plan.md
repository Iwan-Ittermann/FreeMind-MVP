# AT-Protocol-Switch – mit Rückweg

## Grundidee: "Daneben bauen, nicht umbauen"
Freemind bleibt exakt wie heute die führende Quelle. AT Protocol kommt als **zusätzlicher, abschaltbarer Ausgang** dazu. Zurück zur heutigen Version = Schalter aus. Nichts Bestehendes wird gelöscht oder umgeschrieben.

```text
Freemind (wie heute) --> private Warteschlange --> Batch/Mix --> eigener PDS --> Firehose
                          ^ Schalter pro Event (Standard: AUS)
```

## Rückweg-Garantien
1. **Schalter**: globaler Not-Aus + Schalter pro Event im Admin (`/admin/:slug`). Standard AUS.
2. **Nur neue Tabellen/Funktionen**, keine Änderung an bestehenden Tabellen, Logins, Mails oder Diskussion.
3. **Git-Marker**: vor dem Start Commit-Stand "pre-atproto" notieren; jede Phase ein eigener Commit, einzeln rückgängig machbar.
4. **Rückbau-Anleitung** in `docs/ATPROTO.md`: Schalter aus, Funktionen entfernen, neue Tabellen ins Archiv.
5. Hinweis: Was einmal auf der Firehose veröffentlicht wurde, lässt sich nicht vollständig zurückholen (nur Löschanfragen). Darum zuerst nur mit Test-Event.

## Phasen (jede einzeln stopp-fähig)
1. **Sicherheitsprüfung (nur Doku/Tests)**: Kann man eine Person über Events verknüpfen (IDs, Text, Zeit, DID-Daten)? Simulation mit wenig und viel Verkehr. Ergebnis entscheidet, ob wir weitergehen.
2. **Private Warteschlange**: neue Tabelle für zu veröffentlichende Beiträge mit Zufallsverzögerung; füllt sich nur bei eingeschaltetem Event. Noch keine Veröffentlichung.
3. **Batch-Regel**: mind. 10 Beiträge von mind. 5 Identitäten, frühestens 6 h, spätestens 48 h, zufällige Reihenfolge, Zeitstempel gerundet; pro Event einstellbar. Trockenlauf-Ansicht im Admin ("was würde veröffentlicht").
4. **Eigener PDS + eventlokale Identitäten**: pro Event und Person eine eigene öffentliche Kennung, nie mit Login verknüpft.
5. **Veröffentlichung**: zuerst nur Test-Event, dann Klimawandel-Space. Wiederholungen ohne Doppelposts.
6. **Interoperabilitätstest** mit einer zweiten App; Doku, Audit, Tests.

## Offene Fragen vor Phase 4
- Wer betreibt den eigenen PDS (Server außerhalb dieser App nötig)?
- Name/Domain für die Kennungen.

## Technische Details
- Neue Tabellen z.B. `at_outbox`, `at_batches`, `at_identities`, Setting `atproto_enabled_<slug>` + global `atproto_kill_switch`; nur service_role.
- Edge Function `at-publish` prüft Not-Aus bei jedem Lauf; stündlicher Zeitplan (24 Läufe/Tag).
- Eigenes Lexicon; keine Opinion-Texte vor Batch-Freigabe außerhalb der Warteschlange.
- Docs: `ATPROTO.md`, `DATA_MODEL.md`, `OPEN_POINTS.md`; `docs-audit` grün pro Phase.
