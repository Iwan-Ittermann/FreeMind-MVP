# Graph themes

Three themes share the Signal renderer: Nebula (default), Signal, and Gradient.
Gradient preserves the former Wedium discussion look: screen/disc artwork, twenty rings,
hashed person icons and its palette. It does not include the Wedium logo. City, Arcane and
Classic have been removed; stored invalid values inherit the standard.

`FreeMindThemeProvider` resolves visitor choice > event setting > default. Visitors choose
in the gear menu; the configured theme is preselected, with no extra inherit option.
Visitor choices are stored on the device per event slug (`event-themes`); switching events
restores each choice. Admin pages ignore visitor overrides.

Admins edit `active_theme`/`active_background` in `/admin` and `<slug>_theme`/
`<slug>_background` in `/admin/<slug>`. The event creation dialog also stores the chosen
theme. Empty settings inherit. Wedium defaults to Gradient. Settings refresh through the
existing realtime channel. Eye/Cosmos background remains admin-controlled; Gradient
uses its own ring artwork instead.

The shared presentation hooks derive visuals from the resolved theme, not event branding;
the Wedium logo stays event-specific. Native event configurations inherit neutral defaults,
never the showcase simulation or Wedium links.

Learnings worth keeping:
- Shared features (YOU/online badges, speech bubbles) live in the shared layer, not per theme, so a new theme only draws nodes, edges and zones.
- Measure text bubbles from rendered text before sizing their SVG box.
- Respect (chat arrows) and opinion difference (badges) are separate visual channels in every theme.
- Nothing may overlap or leave the screen; labels hidden on mobile.
