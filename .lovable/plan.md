# „So funktioniert's": animierte Kreis-Erklärung

## Was heute stört (geprüft in der Vorschau, Handy 432 px und Desktop)

- Die gelbe Linie und der Winkelbogen sind fest ins Bild eingebrannt. Die Linie endet am Bildrand im Nichts, die Texte stehen ohne Verbindung daneben (Desktop) bzw. weit darunter (Handy).
- Beide Erklärungen erscheinen gleichzeitig, obwohl sie aufeinander aufbauen.
- Das Bild zeigt eine englische Frage („Which party do you vote for") und ändert sich nicht mit der Sprache.
- Unter der Grafik wiederholen zwei Absätze fast dasselbe wie die Beschriftungen.

## Lösung: eine gezeichnete, animierte Grafik in zwei Schritten

Statt des Screenshots wird der Kreis direkt auf der Seite gezeichnet (Ringe, Punkte, Stern in der Mitte, im Look der Seite). So kann nichts mehr abgeschnitten werden, und jede Linie lässt sich einzeln ein- und ausblenden.

```text
        ┌──────────────────────────┐
        │                          │
        │        Kreis mit         │
        │    Punkten und Ringen    │   ← Animation spielt hier
        │                          │
        └──────────────────────────┘
          ●  1 Winkel   ○  2 Mitte      ← Schritt-Anzeige, antippbar
        ┌──────────────────────────┐
        │ Je weiter zwei Meinungen │   ← fester Textplatz, immer
        │ auseinanderliegen, desto │     gleich hoch, Text wechselt
        │ größer der Winkel.       │     pro Schritt
        └──────────────────────────┘
```

### Wo der Text Platz hat

Ein fester Textbereich direkt unter dem Kreis, auf Handy und Desktop gleich. Er zeigt immer nur den Satz des aktuellen Schritts und behält seine Höhe, damit beim Wechsel nichts springt. Auf breiten Bildschirmen steht derselbe Bereich rechts neben dem Kreis. Im Kreis selbst stehen nur zwei kurze Marken („A", „B", „Du"), keine Sätze.

### Ablauf

1. **Schritt 1 – Winkel:** Zwei Punkte leuchten auf, vom Mittelpunkt wachsen zwei Linien zu ihnen, der Bogen dazwischen zeichnet sich. Dann rückt einer der Punkte auf dem Ring weiter weg, der Bogen wächst mit. Text: „Winkel = Meinungsunterschied. Je stärker zwei Meinungen auseinanderliegen, desto weiter stehen sie auseinander."
2. **Schritt 2 – Nähe zur Mitte:** Der Bogen bleibt blass stehen. Zwischen beiden Punkten fliegt eine Sprechblase hin und zurück, ein Smiley erscheint, und der eine Punkt wandert auf der gelben Linie Richtung Stern. Text: „Verstanden gefühlt × Meinungsunterschied = Nähe zur Mitte. Wer Andersdenkende versteht, rückt nach innen."
3. Kurze Pause, dann von vorn.

### Bedienung

- Startet erst, wenn die Grafik sichtbar ist; läuft dann als Schleife (ca. 6 Sekunden pro Schritt).
- Die zwei Schritt-Marken sind antippbar; Antippen hält die Schleife an und zeigt diesen Schritt.
- Wer in seinem Gerät „Bewegung reduzieren" eingestellt hat, sieht beide Schritte als ruhige Standbilder mit beiden Texten untereinander.
- Deutsch und Englisch wie auf der übrigen Seite.

### Aufräumen im selben Abschnitt

- Überschrift „Die besten Zuhörer stehen in der Mitte" bleibt über der Grafik.
- Die zwei Absätze darunter entfallen; ihr Inhalt steckt in den beiden Schritt-Texten.
- Die drei Bildschirm-Bilder (Meinung → Chat → Bewerten) im Abschnitt davor bleiben unverändert.

## Reihenfolge

1. Neue gezeichnete Kreisgrafik mit beiden Schritten als Standbild bauen, auf Handy (432 px) und Desktop prüfen: nichts abgeschnitten, nichts überlappt.
2. Animation und Schleife ergänzen, Schritt-Marken, „Bewegung reduzieren".
3. Texte Deutsch/Englisch, doppelte Absätze entfernen.
4. Im Browser prüfen: Ablauf, Antippen, Sprachwechsel, kein seitliches Scrollen.

## Technische Details

- `src/components/landing/ExplainGraphic.tsx`: `ExplainCircle` wird durch eine SVG-Komponente ersetzt (viewBox quadratisch, feste Koordinaten für ca. 18 Punkte, Ringe, Stern); `explain-circle.png` wird nicht mehr verwendet. `ExplainSteps` bleibt.
- Animation mit dem vorhandenen Framer Motion (`pathLength` für Linien und Bogen, `animate` für Punktpositionen), Schrittzustand per `useState` + Timer, Start über `IntersectionObserver`, `useReducedMotion` für die Standbild-Variante.
- Winkel- und Bogen-Geometrie als kleine reine Funktion (`src/lib/landing/explain-geometry.ts`) mit Test: Bogen bleibt innerhalb der viewBox.
- Textbereich mit `aria-live="polite"` und fester Mindesthöhe; Schritt-Marken als Buttons mit `aria-pressed`.
- `src/pages/Landing.tsx`: Absätze `start.how.graph1/graph2` aus dem Abschnitt entfernen; i18n-Schlüssel `start.how.angleText`, `start.how.centreText`, `start.how.stepAngle`, `start.how.stepCentre` in `de.json`/`en.json`.
- `/2` (`LandingClassic`) bleibt unberührt.

## Annahmen

- Der gezeichnete Kreis ersetzt den Handy-Screenshot samt Handy-Rahmen; die echte Ansicht sieht man direkt darunter in der Demo.
- Die englischen und die ausformulierten deutschen Schritt-Texte stammen von mir und können geändert werden.

## Offen aus dem letzten Schritt

- Die 45 alten gespeicherten Beiträge in der Demo bleiben stehen, bis du sagst, ob sie gelöscht werden sollen.
