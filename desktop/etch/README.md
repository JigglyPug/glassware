<div align="center">

<img src="../../assets/icons/etch.png" alt="Etch icon" width="112">

<img src="images/banner.svg" alt="Etch: Captions timed to who's on screen." width="100%">

[![Install](https://img.shields.io/badge/Install-v1.0.2-e8457f?style=for-the-badge)](https://raw.githubusercontent.com/JigglyPug/glassware/main/desktop/etch/etch.user.js) [![Website](https://img.shields.io/badge/Website-product%20page-222?style=for-the-badge)](https://jigglypug.github.io/glassware/desktop/etch/)

![Runs on](https://img.shields.io/badge/runs%20on-Discord%2C%20Reddit%20and%20web%20chat%20apps-555?style=flat-square) ![Platform](https://img.shields.io/badge/platform-Desktop-555?style=flat-square)

<img src="images/main-cut.webp" alt="Etch in light and dark" width="620">

</div>

Drop in a clip and write who's who in plain words. Etch finds each person in the video, times your captions to them and renders a copy sized for Discord.

## Features

- **Say who's who in plain words**: One line per caption: who to look for, a colon, then the caption. "Girl in the green shirt: me at the party."
- **Timed to the moment they show up**: Each caption appears when its person or moment is on screen and makes way for the next one.
- **Links and quotes looked up**: Paste a link or name a show, song or release, and Etch looks it up to get the caption right.
- **Says what it wasn't sure about**: When two people match or someone never shows up, the button flashes and says so. Pick the right person and only that caption syncs again.
- **Sized for where it's going**: Export at 20 MB, 50 MB or 500 MB for Discord, or at the original size. The frame rate and the sound stay as they were.
- **Your key, your limits**: Etch uses your own API key, shows the tokens a sync will use before it runs and stops at the daily limit you set.

## A closer look

<table>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/captions-light.webp"><img src="images/captions.webp" width="400"></picture><br><sub><b>Captions</b></sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/settings-light.webp"><img src="images/settings.webp" width="400"></picture><br><sub><b>Settings</b></sub></td></tr>
</table>

## What's new

- **1.0.2** (2026-12-02): Etch starts again. In 1.0.1 it never loaded: no Open Etch in the Tampermonkey menu and no button.
- **1.0.1** (2026-12-02): Etch's video tools now come from Glassware itself instead of an outside site, so a blocked or slow site can't stop Etch from starting.
- **1.0.0** (2026-12-01): First release. Drop in a clip, write who's who in plain words, and Etch times each caption to when that person is on screen. Links and names of shows, songs or quotes in your lines are looked up to get the caption right. When two people match or someone never shows up, the button flashes and says so. Pick the right person and only that caption changes. Renders at 20 MB, 50 MB or 500 MB for Discord, or at the original size, with the frame rate and sound kept. Uses your own Claude API key, shows the tokens a sync will use first, and stops at your daily limit.

[Every change](CHANGES.md)
