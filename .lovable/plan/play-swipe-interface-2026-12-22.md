# Play swipe interface

## Decisions

- Launch on `/play/go` first behind an admin-controlled switch for every event. Wedium, archives and the landing simulation keep the current interface until switched on.
- Swipe right = agree: the opinion flies to the right-hand community list. Swipe left = disagree: it flies to the left-hand list, where bridging points can be earned.
- A directional swipe above threshold (can be set in the admin panel) automatically sends a chat request. A neutral third-person AI writes its introduction, visibly labelled as AI rather than as either participant.
- Play currently has three opinions and no chats or chat requests, so the pilot needs no migration of existing Play conversations.

## Experience

```text
                 Opinion card
        Skip       opinion text       Collapse
        ← disagree  [slider]  agree →

Left arrow              Graph              Right arrow
Different views       sparkling       Kindred spirits
Mine | All             button            Mine | All
```

- The default card offers one opinion, the new slider, a small Skip button and a collapse control. Collapsing leaves a clear, compact Rate opinions button.
- The card is smotthly integrated in the graph view. It does NOT cover the graph when open. 
- Dragging horizontally tilts and tints the card. Releasing beyond the threshold sends it toward the matching arrow; that arrow pulses and its count updates. Springs handle release, return and panel changes, with a reduced-motion fade alternative.
- Vertical scrolling and graph gestures remain distinct from horizontal swiping. The slider also works by touch, keyboard and accessible controls.
- Neutral stays neutral: it records the middle rating and returns the opinion to the graph without entering either list or sending a request.
- Skip records no rating and no request. Skipped opinions return after the remaining eligible opinions.
- Tapping a graph face opens that opinion in the same card. This is the way to edit a previous rating. Tapping one's own face opens the own-opinion view for reading and editing; it cannot be rated.
- Visitors can read and explore before posting. Touching the rating control without an own opinion turns the card into the opinion composer; successful posting returns to the same opinion and restores the pending rating gesture.
- The card, bottom navigation, chat panels, tutorial and help stay inside the viewport without covering one another.

## Implementation steps

1. **Event switch**
  - Add `swipeInterface` to event features, defaulting to off.
  - Read the flag from native event configuration and expose it in `EventControlPanel` with Save.
  - Enable it for Play only after the new flow passes its checks. Registry events and simulations remain off unless explicitly enabled.
2. **Opinion queue and card**
  - Build a swipe-mode opinion selector: exclude own, hidden/deleted, already rated and opinions already reported by the viewer; prioritize opinions with few ratings; alternate likely agreement/disagreement where data allows; use stable random tie-breaking within a session.
  - Add the card, continuous 0–10 slider, Skip, collapse/restore and selected-node integration.
  - Reuse the existing opinion submission and event-join path in the inline composer. Preserve demo-session behavior if the switch is later enabled for a simulation.
  - Replace the five-icon control only in swipe mode; embedded chats and non-swipe events retain the current control.
3. **Rating and animation transaction**
  - Map right to the agreement end of the existing 0–10 scale and left to disagreement; retain the existing rating history, graph-animation events and bridging-score calculations.
  - Save the rating before creating the request. Only a confirmed save/request completes the flight; failures return the card with a retry state.
  - Changing a rating later moves that person between the viewer's two Mine lists without sending another request.
4. **Automatic AI-request flow**
  - Add a validated server request path that checks authentication, ownership, topic/event eligibility, existing requests, declines and both directions of blocking.
  - Store the request's original difference value and one introduction on `chat_requests`; enforce one swipe request per unordered opinion pair so retries and reverse swipes cannot duplicate it.
  - Generate a short introduction server-side with `@lovable.dev/ai-gateway` and the workspace default text model. Prompt for neutral third-person language, no personal identifiers, no invented participant intentions and no first-person message attributed to either user.
  - Display it as an AI introduction on the pending request and accepted chat, not as a participant's chat message. If generation fails, show a clearly labelled automatic fallback; never block the request or blindly repeat an ambiguous AI call.
  - Pending outgoing requests show Requested/Cancel; incoming ones show Accept/Decline. Declined or blocked pairs cannot be auto-requested again.
5. **Two chat lists and bottom bar**
  - Replace the opinion-list tab with left and right arrow destinations and a raised, sparkling circular Graph button in the centre.
  - Left Mine contains the viewer's disagreements; right Mine contains agreements, including pending and active conversations (filterable)
  - Each side keeps Mine/All and search. All contains public accepted conversations classified by the original request direction; pending requests remain private to the involved users.
  - Open chats retain the existing embedded/read-only views, notifications, drafts, unread badges and blocking behavior. Deep links and graph edge taps choose the matching side automatically.
  - Remove the opinion-list panel and its tab in swipe mode: graph tapping and the two chat lists replace it. Remove Stream and its entry points in swipe mode too, keeping the experience focused on the graph and chats.
6. **Guidance and small requested fixes**
  - Update Play's event tutorial and the global question-mark overlay for the card, two arrows and absence of an opinion list without making the overlay event-specific.
  - Remove Impressum from the gear menu only; keep `/legal` available.
  - Fade the square Cosmos artwork's outer edges into the resolved page background so its near-black frame cannot form bars above and below the graph on Play.

## Technical details

- Extend `EventConfig.features` and `rowToEvent`; keep neutral defaults for newly created events. Use an admin-only config update that does not overwrite the event's question or topic code.
- Add nullable swipe metadata to `chat_requests` plus a partial uniqueness rule for swipe-created unordered pairs; legacy requests and other events keep their current behavior.
- Keep AI credentials and opinion-text processing server-side. Generate SDK declarations for the Edge Function, validate JWT/body, consume the AI stream to completion and store the resulting introduction once.
- Extend chat queries/RPCs with request status, original difference and introduction so list filtering does not require exposing private requests publicly.
- Use Framer Motion already present in the project; keep graph controllers mounted and reuse the shared animation channel rather than introducing separate conversation state.
- Add focused tests for direction mapping, neutral/skip behavior, queue eligibility, Mine-list moves and duplicate-request prevention.
- Update `docs/EVENTS.md`, the data-model/current-state documentation and relevant architecture notes in the same change; run `bun scripts/docs-audit.ts`.

## Verification

- Unit/integration checks for the selector, rating mapping and request safeguards.
- Browser checks on Play at phone and desktop widths: browse before posting, inline opinion posting, slider/keyboard operation, both swipe directions, neutral, Skip, collapse/restore and graph-node selection.
- Use two test participants to verify automatic request, labelled AI introduction, Accept/Decline/Cancel, retry idempotency, block/decline suppression, both Mine/All lists and rating changes moving a conversation.
- Confirm animation and layout with reduced motion, long opinions and safe-area insets; no overlap or off-screen controls.
- Confirm the black bars and gear-menu Impressum link are gone.
- Regression-check Wedium, an archive and the landing simulation: their existing interface and five-icon rating remain unchanged.
