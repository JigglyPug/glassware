<div align="center">

<img src="../../assets/icons/kaleidoscope.png" alt="Kaleidoscope icon" width="112">

<img src="images/banner.svg" alt="Kaleidoscope: Recommendations from your AniList list." width="100%">

[![Install](https://img.shields.io/badge/Install-v2.10.17-3db4f2?style=for-the-badge)](https://raw.githubusercontent.com/JigglyPug/glassware/main/desktop/kaleidoscope/kaleidoscope.user.js) [![Website](https://img.shields.io/badge/Website-product%20page-222?style=for-the-badge)](https://jigglypug.github.io/glassware/desktop/kaleidoscope/)

![Runs on](https://img.shields.io/badge/runs%20on-anilist.co%2C%20claude.ai-555?style=flat-square) ![Platform](https://img.shields.io/badge/platform-Desktop-555?style=flat-square)

<img src="images/main-cut.webp" alt="Kaleidoscope in light and dark" width="620">

</div>

Click the ✦ button on AniList and pick a mode. Kaleidoscope has Claude build a recommendation board from your list in the background, then opens it for you.

## Features

- **Five ways to find your next show**: More like my recent, more like my top rated, wildcard, what's airing now and clear my backlog. For anime and manga.
- **Built from your actual list**: Your AniList history drives every recommendation, with an optional mood like "short" or "no isekai".
- **Hands it to Claude**: Claude builds a recommendation board in the background and Kaleidoscope opens it for you. Or just copy the prompt.
- **Follow-ups land on the board**: Talk the board over in its Claude chat. When Claude changes it there, your saved board changes too.
- **Sequel finder**: Finds sequels to things you've finished but haven't started, straight from AniList.
- **Your standing preferences**: Taste notes added to every prompt, if you want them.

**Requires:** a claude.ai account, signed in in the same browser, for the Claude features. Clipboard mode works without one.

## A closer look

<table>
<tr><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/sequels-light.webp"><img src="images/sequels.webp" width="400"></picture><br><sub><b>Sequels</b></sub></td><td align="center" valign="top"><picture><source media="(prefers-color-scheme: light)" srcset="images/settings-light.webp"><img src="images/settings.webp" width="400"></picture><br><sub><b>Settings</b></sub></td></tr>
</table>

## What's new

- **2.10.17** (2026-12-10): In a narrow window, where AniList moves its menu button to the bottom-right corner, the ✦ button now sits just above it instead of covering it. The line at the bottom of the panel is shorter, so it fits on one line on Windows too. Nothing is written to the console unless you turn on Log to the console, in a new Troubleshooting section at the end of Settings.
- **2.10.16** (2026-12-03): A new board's Claude chat is named after Kaleidoscope, the mode you used and the date, so it's easy to find in your recents.
- **2.10.15** (2026-11-21): Follow-up now keeps your board in step. Ask Claude for changes in the board's chat, and when it edits the board or sends a new one, your saved board updates and the open board page shows it. Plain answers leave it alone. Claude's tab says when the board was updated, with a button to open it, or that the changes didn't fit and the board is unchanged.

[Every change](CHANGES.md)
