# Graph themes (preserved for future events)

All visual themes stay in the codebase for future event selection via `graph.visuals` in `src/config/events/registry.ts` (full config-driven selection is still target). Nothing here is dead code; keep it when cleaning up.

| Theme | Code | Assets | Notes |
|---|---|---|---|
| Signal & Noise (default) | `src/themes/signal` | `src/assets/tt-cosmos-bg.jpg` | Cyan glow dots, chat arrows coloured by respect, flying text bubbles, cosmic-eye background. |
| City | `src/themes/city` | `src/assets/city` | Isometric buildings, sandy roads as edges; zones as districts. |
| Arcane | `src/themes/arcane` | `src/assets/arcane` | Transparent PNG towers/runes; fantasy metaphor. |
| Wedium | presentation context + `src/assets/wedium-people` | `src/assets/wedium-graph-disc.webp.asset.json` | 20 rings, hashed person icons per node, own node painted last. |

Current selection: `active_theme` app setting via `src/components/admin/ThemePanel.tsx` (main topic); registry-wide `graph.visuals` selection remains a refactoring step.

Learnings worth keeping:
- Shared features (YOU/online badges, speech bubbles) live in the shared layer, not per theme, so a new theme only draws nodes, edges and zones.
- Measure text bubbles from rendered text before sizing their SVG box.
- Respect (chat arrows) and opinion difference (badges) are separate visual channels in every theme.
- Nothing may overlap or leave the screen; labels hidden on mobile.
