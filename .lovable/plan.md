# /admin aufräumen: nur Events + Reporting bleiben oben

## Ergebnis der Prüfung

| Tab heute | Bezieht sich auf | Vorschlag |
|---|---|---|
| Events | alle Events | bleibt oben (Einstieg zu `/admin/:slug`) |
| Reporting | alle Events | bleibt oben, unverändert |
| Topics | Phase + Frage/Datum nur für den August-Test (`main_*`) und alte Themenliste | **überflüssig** oben: Phase und Texte gibt es schon in `/admin/:slug` → Werkzeuge. Themenliste (archivieren/löschen) wandert nach `/admin/:slug` |
| Nodes | Meinungen löschen, quer über alle Themen | **überflüssig**: Löschen läuft über Reporting (Soft-Delete) und die Teilnehmerverwaltung. Wird pro Event als „Meinungen" nach `/admin/:slug` verschoben, gefiltert aufs Event-Thema |
| Fake | Fake-Meinungen je Thema | nach `/admin/:slug` (nur das Thema des Events) |
| Theme | eine globale Einstellung `active_theme` | nach `/admin/:slug` als „Darstellung"; zunächst weiterhin dieselbe Einstellung, Hinweis „gilt für alle Events", bis Themes pro Event in der Event-Konfiguration liegen |
| Tutorials | Tutorial-Schritte, nicht eventbezogen gespeichert | nach `/admin/:slug`; gleiche Einschränkung wie Theme |
| Danger | Löscht ALLE Meinungen/Chats aller Events | **ganz entfernen** (Knopf + Funktion `reset-database`). Ein Klick, der alle Events gleichzeitig zerstört, passt nicht zum modularen Ansatz. Löschen bleibt pro Person möglich |

Hinweis: KI-Bot ist bereits entfernt.

## Neues `/admin`

```text
/admin            Events | Reporting
/admin/:slug      Übersicht | Anmeldungen | Mails | Werkzeuge | Inhalte (Meinungen, Fake) | Darstellung (Theme, Tutorial)
```

## Technisches

- `Admin.tsx`: Tabs Topics/Nodes/Fake/Theme/Tutorials/Danger und deren Imports entfernen.
- `EventAdmin.tsx`: neue Tabs „Inhalte" und „Darstellung"; `NodeManagementPanel` und `FakeNodesPanel` bekommen eine optionale `topicId` aus der Event-Konfiguration; `TopicPanel` ins Werkzeuge-Tab.
- `reset-database` Edge Function löschen, Doku (`docs/`, Audit) aktualisieren, i18n-Keys bereinigen.
- Browsertest: `/admin` zeigt nur zwei Tabs, `/admin/wedium` zeigt die neuen Tabs mit Wedium-Meinungen.
