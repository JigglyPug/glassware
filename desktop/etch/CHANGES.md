# Etch: what changed

Newest first.

## 1.2.0 · 2026-12-02

- Write it like a message. Etch works out which lines are captions and which are context (a description, a header, a song credit, a link), and lists the context lines under the timeline. Given original and changed lyrics, only the changed ones go on screen, timed where the originals are.
- When it can't tell whether a line belongs on screen, the caption's card asks: Show it or Skip it. Answering doesn't need another sync, and Render waits until you have.
- Each card's preview shows only its own caption, and captions on screen at the same moment stack instead of drawing over each other.
- Sync this line sends one sheet of frames around that caption instead of the whole clip, so it costs much less.

## 1.1.1 · 2026-12-02

- Typing in the who's-who box no longer stops a moment after you pause. Before, the next key you pressed (often Shift for a capital) went nowhere.

## 1.1.0 · 2026-12-02

- No API key needed. Without one, Sync opens Claude in a background tab and uses your Claude account, free or paid. The captions come back on their own, and the chat stays in your recents.
- If the Claude tab is closed, blocked or hits your usage limit, the sync ends at once and says why. Signed out, it waits for you to sign in.
- An API key is now checked before it's saved. Model and "Ask first above" only show when a key is saved.

## 1.0.2 · 2026-12-02

- Etch starts again. In 1.0.1 it never loaded: no Open Etch in the Tampermonkey menu and no button.

## 1.0.1 · 2026-12-02

- Etch's video tools now come from Glassware itself instead of an outside site, so a blocked or slow site can't stop Etch from starting.

## 1.0.0 · 2026-12-01

- First release. Drop in a clip, write who's who in plain words, and Etch times each caption to when that person is on screen.
- Links and names of shows, songs or quotes in your lines are looked up to get the caption right.
- When two people match or someone never shows up, the button flashes and says so. Pick the right person and only that caption changes.
- Renders at 20 MB, 50 MB or 500 MB for Discord, or at the original size, with the frame rate and sound kept.
- Uses your own Claude API key, shows the tokens a sync will use first, and stops at your daily limit.
