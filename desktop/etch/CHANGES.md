# Etch: what changed

Newest first.

## 1.3.2 · 2026-12-31

- Ready for add-ons: an add-on such as Aero Bubble can restyle this script once it's installed. Nothing changes until then.

## 1.3.1 · 2026-12-10

- On Reddit, the Etch button opens its panel again.
- On Reddit, the Etch button is the same size as the buttons around it, sits level with them, and stays put next to Molten for Reddit's lava button.
- The line at the bottom of the panel is shorter, so it fits on one line on Windows too.

## 1.3.0 · 2026-12-03

- Sung and spoken lines are timed from the sound. Etch finds where each phrase starts and ends, so a replaced lyric lands on the phrase it replaces instead of about half a second early.
- Claude studies the clip first, writes a timed plan, and checks every caption against it before answering. No caption line is dropped: when there are more lines than moments, it joins or shortens them and says so, and Etch points out any line that came back empty.
- The Captions tab plays your clip with the captions drawn over it, sound and all. Drag along the timeline to scrub, or press Play from here on a caption.
- Pick several captions and sync them together, with one sheet of frames around each.
- The Create tab shows the steps in order: 1. Sync, 2. Check captions, 3. Render. After a download, Etch asks whether to start a new clip, and New clip clears everything after asking.
- Each Claude chat is named after Etch, the clip and which sync it was, and Etch deletes its own older chats for the same clip, keeping the newest. Turn this off in Settings.
- The button on Reddit's top bar opens the panel again; a part of the bar was covering it.
- The glow in Etch's alerts no longer shows a hard edge.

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
