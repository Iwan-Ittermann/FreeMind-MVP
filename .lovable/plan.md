# „So funktioniert's": Kreis-Erklärung, die beim Scrollen abläuft

## Befund (neue Datei geprüft)

- Deine Datei `freemind-circle-ui.svg` enthält die originale Ansicht als ein einziges Bild (Handy, Frage, Ringe, Stern, 26 Gesichter, weißer Bogen, weiße Linie zur Mitte). Getrennt liegen nur die Überschrift mit Stern und die zwei gelben Hinweislinien mit Text.
- Eingebrannte Gesichter lassen sich nicht bewegen. Damit sich die Punkte bewegen, baue ich die Ansicht im selben Aussehen nach: Handyrahmen, dunkler Hintergrund, Ringe, Stern und die Gesichter, die der echte Kreis in der App schon verwendet. Dein Bild dient als Vorlage für Positionen, Größen und Farben.
- Der Abschnitt zeigt im Moment noch die nachgezeichnete Fassung aus der falschen Datei mit den zwei Antipp-Knöpfen. Die wird ersetzt.

## Was man sieht

Das Handy bleibt beim Scrollen stehen, während die Erklärung in vier Stationen durchläuft. Scrollt man zurück, läuft alles rückwärts. Es gibt keine Knöpfe und keine Abdunkel-Lösung mehr.

1. **Ausgangsbild:** Der volle Kreis wie in deiner Vorlage, mit Überschrift „Die besten Zuhörer stehen in der Mitte".
2. **Winkel:** Die übrigen Gesichter treten zurück, zwei bleiben: du und eine andere Person, zunächst direkt nebeneinander auf demselben Ring. Mit dem Scrollen wandert die andere Person auf dem Ring von dir weg, der weiße Bogen zwischen euch wächst mit. Text: „Winkel = Meinungsunterschied".
3. **Nähe zur Mitte:** Der Bogen bleibt stehen. Dein Gesicht wandert entlang der weißen Linie Richtung Stern, je mehr sich die andere Person verstanden fühlt. Text: „Verstanden gefühlt × Meinungsunterschied = Nähe zur Mitte".
4. **Auflösung:** Alle Gesichter kommen zurück, du stehst jetzt weiter innen. Danach scrollt die Seite normal weiter.

## Wo der Text Platz hat

```text
Desktop                                  Handy

 ┌──────────────┐  ┌────────┐            ┌──────────────────┐
 │ Text der     │  │ Handy  │            │ Handy mit Kreis  │
 │ aktuellen    │  │ mit    │            │ (bleibt stehen)  │
 │ Station      │  │ Kreis  │            └──────────────────┘
 └──────────────┘  └────────┘            ┌──────────────────┐
  Text links, Handy rechts,              │ Text der Station │
  beide bleiben stehen                   │ feste Höhe       │
                                         └──────────────────┘
```

- **Desktop:** Text links neben dem Handy, wechselt mit der Station.
- **Handy:** Das Handy-Bild nimmt etwa die oberen zwei Drittel des Bildschirms ein, direkt darunter steht der Text der aktuellen Station in einem Feld mit fester Höhe. Nichts springt, nichts wird abgeschnitten.
- Die gelben Hinweislinien aus der Vorlage entfallen, weil der Text jetzt direkt zur Bewegung gehört.

## Weitere Punkte

- Die Frage im Handy steht auf Deutsch bzw. Englisch, passend zur Seitensprache.
- Wer am Gerät „Bewegung reduzieren" eingestellt hat, sieht ein Standbild des vollen Kreises mit beiden Erklärtexten darunter.
- Die drei Bildschirm-Bilder (Meinung → Chat → Bewerten) darüber bleiben unverändert.
- `/2` bleibt unberührt.

## Reihenfolge

1. Handy-Ansicht nachbauen und als Standbild neben deine Vorlage legen, bis beides gleich aussieht.
2. Ablauf an das Scrollen koppeln: Stehenbleiben, vier Stationen, Bewegung der Gesichter, wachsender Bogen.
3. Texte je Station in Deutsch und Englisch, alte Knöpfe und nicht mehr gebrauchte Texte entfernen.
4. Im Browser prüfen bei 432 px und Desktop: vorwärts und rückwärts scrollen, nichts abgeschnitten, kein seitliches Scrollen, „Bewegung reduzieren", Sprachwechsel.

## Technische Details

- `src/components/landing/ExplainGraphic.tsx`: `ExplainCircle` neu als Abschnitt mit hohem Außencontainer (rund 320 svh) und innerem `sticky top-[Kopfzeilenhöhe]`-Bereich in Bildschirmhöhe. `AngleStage`, `PointsStage`, Schritt-Knöpfe und Timer entfallen.
- Fortschritt über Framer Motion `useScroll({ target, offset: ["start start", "end end"] })`; daraus per `useTransform` Winkel des Partners (ca. 15° → 150°), `pathLength` des Bogens, Radius des eigenen Knotens (Außenring → innerer Ring) und Opacity der übrigen Knoten. Kein Scroll-Hijacking, nur natives Scrollen.
- Kreis als SVG mit viewBox 1020×1920 wie das Bild: Mittelpunkt (510, 948), Ringe und Knotenpositionen aus der Vorlage abgelesen; Gesichter aus `src/lib/wedium-people.ts`, eigener Knoten zuletzt gezeichnet. Handyrahmen, Kopfzeile und untere Leiste als einfache SVG-Formen.
- Aktuelle Station aus dem Fortschritt (`useMotionValueEvent`) für den Textwechsel; Textfeld mit `aria-live="polite"`, alle Stationstexte übereinander im selben Grid-Feld für feste Höhe.
- `useReducedMotion`: kein Sticky, statisches SVG, beide Texte sichtbar.
- i18n `start.how.*` in `de.json`/`en.json`: Stationstexte und Beispiel-Frage neu, `stepAngle`/`stepCentre` und die Rechenbeispiel-Schlüssel entfernen; Paritäts-Test bleibt grün.
- Nicht mehr gebrauchte Assets `explain-avatar-*.asset.json` entfernen.

## Offen aus früheren Schritten

- Die 45 alten gespeicherten Beiträge in der Demo bleiben stehen, bis du sagst, ob sie gelöscht werden sollen.
