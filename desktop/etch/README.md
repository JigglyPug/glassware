<div align="center">

<img src="../../assets/icons/etch.png" alt="Etch icon" width="112">

<img src="images/banner.svg" alt="Etch: Captions timed to who's on screen." width="100%">

[![Install](https://img.shields.io/badge/Install-v1.2.0-e8457f?style=for-the-badge)](https://raw.githubusercontent.com/JigglyPug/glassware/main/desktop/etch/etch.user.js) [![Website](https://img.shields.io/badge/Website-product%20page-222?style=for-the-badge)](https://jigglypug.github.io/glassware/desktop/etch/)

![Runs on](https://img.shields.io/badge/runs%20on-Discord%2C%20Reddit%20and%20web%20chat%20apps-555?style=flat-square) ![Platform](https://img.shields.io/badge/platform-Desktop-555?style=flat-square)

<img src="images/main-cut.webp" alt="Etch in light and dark" width="620">

</div>

Drop in a clip and say what the captions are in your own words. Etch finds each person in the video, times your captions to them and renders a copy sized for Discord. It syncs through your Claude account, or your own API key.

## Features

- **Write it like a message**: Say what each caption is and who or when it goes with, the way you'd tell a friend. Descriptions, credits and links are used as context, and only the captions go on the video.
- **Timed to the moment they show up**: Each caption appears when its person or moment is on screen and makes way for the next one.
- **Links and quotes looked up**: Paste a link or name a show, song or release, and Etch looks it up to get the caption right.
- **Asks instead of guessing**: When two people match, or a line might not be meant for the screen, the caption's card asks. Answering takes a click and no new sync. If someone never shows up, the button flashes and says so.
- **Sized for where it's going**: Export at 20 MB, 50 MB or 500 MB for Discord, or at the original size. The frame rate and the sound stay as they were.
- **Works with your Claude account**: With no API key, Sync opens Claude in a background tab and uses your own account, free or paid. The captions come back on their own, and the chat stays in your recents.
- **An API key if you want one**: A key syncs without a tab and is billed to your API account. Etch shows the tokens a sync will use before it runs and stops at the daily limit you set.

## A closer look

<table>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/captions-light.webp"><img src="images/captions.webp" width="400"></picture><br><sub><b>Captions</b></sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/settings-light.webp"><img src="images/settings.webp" width="400"></picture><br><sub><b>Settings</b></sub></td></tr>
</table>

## What's new

- **1.2.0** (2026-12-02): Write it like a message. Etch works out which lines are captions and which are context (a description, a header, a song credit, a link), and lists the context lines under the timeline. Given original and changed lyrics, only the changed ones go on screen, timed where the originals are. When it can't tell whether a line belongs on screen, the caption's card asks: Show it or Skip it. Answering doesn't need another sync, and Render waits until you have. Each card's preview shows only its own caption, and captions on screen at the same moment stack instead of drawing over each other. Sync this line sends one sheet of frames around that caption instead of the whole clip, so it costs much less.
- **1.1.1** (2026-12-02): Typing in the who's-who box no longer stops a moment after you pause. Before, the next key you pressed (often Shift for a capital) went nowhere.
- **1.1.0** (2026-12-02): No API key needed. Without one, Sync opens Claude in a background tab and uses your Claude account, free or paid. The captions come back on their own, and the chat stays in your recents. If the Claude tab is closed, blocked or hits your usage limit, the sync ends at once and says why. Signed out, it waits for you to sign in. An API key is now checked before it's saved. Model and "Ask first above" only show when a key is saved.

[Every change](CHANGES.md)
