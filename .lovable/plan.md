# „So funktioniert's": Kreis-Erklärung nach der HTML-Vorlage, animiert

## Befund (HTML-Datei und Vorschau geprüft)

- In deiner HTML-Datei ist der Kreis selbst ein Bild (Handy mit Punkten, weißem Winkelbogen und gelber Linie). Als Code liegen dort nur die beiden gelben Hinweislinien vom Handy zu den Beschriftungen und die Beschriftungen selbst.
- Beim Bau der Startseite habe ich das Bild übernommen, die beiden Hinweislinien aber weggelassen. Deshalb endet die gelbe Linie jetzt am Handyrand im Nichts, und die Texte stehen ohne Verbindung daneben (Desktop) oder weit darunter (Handy).
- Beide Erklärungen erscheinen gleichzeitig, obwohl sie aufeinander aufbauen.

## Lösung

Das Handy-Bild aus deiner Datei bleibt. Die Hinweislinien aus der Datei kommen zurück, mit denselben Ansatzpunkten (gelber Punkt auf dem Bogen, gelber Punkt auf der Linie zur Mitte), und werden nacheinander gezeichnet.

### Ablauf

1. **Winkel:** Der Rest des Kreises wird leicht abgedunkelt, der Winkelbogen bleibt hell. Der gelbe Punkt auf dem Bogen pulsiert, die Hinweislinie zeichnet sich von dort zum Text, der Text „Winkel = Meinungsunterschied" blendet ein.
2. **Nähe zur Mitte:** Die Hervorhebung wandert auf die Linie zum Stern. Der zweite gelbe Punkt pulsiert, die zweite Hinweislinie zeichnet sich, der Text „Verstanden gefühlt × Meinungsunterschied = Nähe zur Mitte" blendet ein.
3. Kurze Pause, dann von vorn.

### Wo der Text Platz hat

```text
Desktop (wie in deiner Vorlage)        Handy

  Winkel =  ───┐                        ┌────────────┐
  Meinungs-    │  ┌────────┐            │   Handy    │──┐
  unterschied  └──│ Handy  │            │  mit Kreis │  │  Linie läuft am
                  │  mit   │──┐         └────────────┘  │  Rand nach unten
                  │ Kreis  │  │ Verstanden            ┌─┘
                  └────────┘  └ gefühlt × …           ▼
                                                 ● 1 Winkel  ○ 2 Mitte
                                                ┌──────────────────────┐
                                                │ Text des aktuellen   │
                                                │ Schritts, feste Höhe │
                                                └──────────────────────┘
```

- **Desktop:** Texte links und rechts neben dem Handy, genau wie in der Vorlage. Nach dem zweiten Schritt stehen beide.
- **Handy:** Neben dem Bild ist kein Platz (je rund 60 px). Der Text steht deshalb in einem festen Feld direkt unter dem Handy, und es ist immer nur der Text des aktuellen Schritts zu sehen. Die Hinweislinie führt vom gelben Punkt am rechten Rand entlang nach unten in dieses Feld. Das Feld behält seine Höhe, damit beim Wechsel nichts springt.

### Bedienung

- Startet erst, wenn die Grafik sichtbar ist; läuft dann als Schleife (rund 5 Sekunden pro Schritt).
- Zwei kleine Schritt-Marken („1 Winkel", „2 Mitte") sind antippbar; Antippen hält die Schleife an und zeigt diesen Schritt.
- Wer am Gerät „Bewegung reduzieren" eingestellt hat, sieht ein ruhiges Standbild mit beiden Linien und beiden Texten.
- Deutsch und Englisch wie auf der übrigen Seite.

### Aufräumen im selben Abschnitt

- Überschrift „Die besten Zuhörer stehen in der Mitte" bleibt über dem Handy.
- Die zwei Absätze unter der Grafik entfallen, sie wiederholen die Beschriftungen.
- Die drei Bildschirm-Bilder (Meinung → Chat → Bewerten) bleiben unverändert.

## Grenze dieser Lösung

Bogen, Linie zur Mitte und die Frage („Which party do you vote for") sind Teil des Bildes. Sie lassen sich hervorheben und abdunkeln, aber nicht selbst bewegen (kein wachsender Winkel, kein Punkt, der zur Mitte wandert), und die Frage bleibt auch auf der deutschen Seite englisch. Wenn du das möchtest, müsste der Kreis neu gezeichnet werden statt das Bild zu nutzen; das ist hier nicht eingeplant.

## Reihenfolge

1. Hinweislinien aus der Vorlage über das Handy-Bild legen, als Standbild auf Handy (432 px) und Desktop prüfen: nichts abgeschnitten, nichts überlappt, Linien treffen die gelben Punkte.
2. Zwei-Schritt-Animation, Hervorhebung, Schritt-Marken, „Bewegung reduzieren".
3. Doppelte Absätze entfernen, Texte der Schritt-Marken in Deutsch und Englisch.
4. Im Browser prüfen: Ablauf, Antippen, Sprachwechsel, kein seitliches Scrollen.

## Technische Details

- `src/components/landing/ExplainGraphic.tsx`, `ExplainCircle`: Bild in einem `relative` Container, darüber ein SVG mit der viewBox der Vorlage (Handy 420×790). Ansatzpunkte aus der HTML-Datei umgerechnet: Bogenpunkt (307, 281), Punkt Richtung Mitte (419, 461). Die Pfade enden an gemessenen Positionen der Textfelder (`ResizeObserver`), damit sie bei jeder Breite ankommen.
- Hervorhebung: halbtransparente dunkle Fläche über dem Bild mit SVG-Maske, die Bogen bzw. Linie ausspart.
- Animation mit dem vorhandenen Framer Motion (`pathLength` für die Linien, Opacity für Text und Maske), Schritt per `useState` + Timer, Start über `useInView`, `useReducedMotion` für das Standbild.
- Textfeld auf dem Handy mit `aria-live="polite"` und fester Mindesthöhe; Schritt-Marken als Buttons mit `aria-pressed`.
- `src/pages/Landing.tsx`: Absätze `start.how.graph1/graph2` aus dem Abschnitt entfernen; neue Schlüssel `start.how.stepAngle`, `start.how.stepCentre` in `de.json`/`en.json`.
- `/2` bleibt unberührt.

## Offen aus dem letzten Schritt

- Die 45 alten gespeicherten Beiträge in der Demo bleiben stehen, bis du sagst, ob sie gelöscht werden sollen.
